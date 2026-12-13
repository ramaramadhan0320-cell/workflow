<?php

namespace App\Controllers\ApiAndroid;

use App\Controllers\BaseController;
use App\Models\UserModel;
use App\Services\NextcloudService;
use App\Services\AuditLogger;

class BankFile extends BaseController
{
    protected $userModel;
    protected $nextcloud;

    public function __construct()
    {
        $this->userModel = new UserModel();
        $this->nextcloud = new NextcloudService();
    }

    private function validateUser()
    {
        $userId = $this->request->userId ?? null;
        if (empty($userId)) {
            return $this->response->setStatusCode(401)->setJSON([
                'status' => 401,
                'message' => 'Unauthorized: Missing User ID'
            ]);
        }

        $user = $this->userModel->find($userId);
        if (!$user) {
            return $this->response->setStatusCode(401)->setJSON([
                'status' => 401,
                'message' => 'Unauthorized: Invalid User'
            ]);
        }

        return $user;
    }

    public function list()
    {
        $user = $this->validateUser();
        if ($user instanceof \CodeIgniter\HTTP\Response) return $user;

        $files = $this->getFilesFromNextCloud();

        return $this->response->setJSON([
            'status' => 200,
            'message' => 'Success',
            'data' => $files,
            'is_admin' => (($user['role'] ?? '') === 'admin')
        ]);
    }

    private function getFilesFromNextCloud()
    {
        $files = [];

        // 1. Fetch from Nextcloud if configured
        if ($this->nextcloud->isConfigured()) {
            try {
                $davUrl = $this->nextcloud->getDavUrl("workflow/Bank%20file/");
                $body = '<?xml version="1.0" encoding="UTF-8"?><d:propfind xmlns:d="DAV:"><d:prop><d:displayname/><d:getcontentlength/><d:getlastmodified/><d:resourcetype/></d:prop></d:propfind>';
                $res = $this->nextcloud->request('PROPFIND', $davUrl, $body, [
                    'Depth: 1',
                    'Content-Type: application/xml'
                ]);

                if ($res['status'] === 207) {
                    $xml = simplexml_load_string($res['response']);
                    if ($xml !== false) {
                        foreach ($xml->children('d', true)->response as $entry) {
                            $href = (string)$entry->children('d', true)->href;
                            $propstat = $entry->children('d', true)->propstat;

                            if ($propstat) {
                                $prop = $propstat->children('d', true)->prop;
                                $displayname = (string)$prop->children('d', true)->displayname;
                                $size = (string)$prop->children('d', true)->getcontentlength;
                                $modified = (string)$prop->children('d', true)->getlastmodified;
                                $resourcetype = $prop->children('d', true)->resourcetype;

                                if (substr($href, -1) === '/' || empty($displayname) || isset($resourcetype->collection)) continue;

                                $modifiedTime = strtotime($modified);

                                $files[$displayname] = [
                                    'name' => $displayname,
                                    'size' => (int)$size,
                                    'modified' => $modifiedTime,
                                    'modified_formatted' => date('d/m/Y H:i', $modifiedTime),
                                    'href' => $href,
                                    'source' => 'nextcloud'
                                ];
                            }
                        }
                    }
                }
            } catch (\Exception $e) {
                log_message('error', 'BankFile Nextcloud list error: ' . $e->getMessage());
            }
        }

        // 2. Fetch from Local Storage Fallback
        $localDir = WRITEPATH . 'uploads/bank_files/';
        if (is_dir($localDir)) {
            $localFiles = scandir($localDir);
            foreach ($localFiles as $file) {
                if ($file === '.' || $file === '..') continue;
                if (!isset($files[$file])) {
                    $filePath = $localDir . $file;
                    $mtime = filemtime($filePath);
                    $files[$file] = [
                        'name' => $file,
                        'size' => filesize($filePath),
                        'modified' => $mtime,
                        'modified_formatted' => date('d/m/Y H:i', $mtime),
                        'href' => $file,
                        'source' => 'local'
                    ];
                }
            }
        }

        $resultList = array_values($files);
        usort($resultList, function($a, $b) { return $b['modified'] - $a['modified']; });
        return $resultList;
    }

    public function upload()
    {
        $user = $this->validateUser();
        if ($user instanceof \CodeIgniter\HTTP\Response) return $user;

        $file = $this->request->getFile('file');
        if (!$file || $file->getError() != UPLOAD_ERR_OK) {
            $errCode = $file ? $file->getError() : 'NO_FILE';
            return $this->response->setStatusCode(400)->setJSON([
                'status' => 400, 
                'message' => 'File upload error (Code: ' . $errCode . ')'
            ]);
        }

        $allowedExtensions = ['csv', 'xlsx', 'xls', 'pdf', 'doc', 'docx', 'png', 'jpg', 'jpeg', 'cdr', 'ai', 'psd', 'eps', 'zip', 'rar', 'txt'];
        $fileExtension = strtolower($file->getClientExtension());
        $mimeType = strtolower($file->getMimeType());
        $forbiddenMimes = ['text/x-php', 'application/x-php', 'application/x-httpd-php', 'text/html', 'application/javascript', 'text/javascript', 'application/x-sh', 'application/x-executable', 'application/x-msdownload', 'application/x-msdos-program'];

        if (!in_array($fileExtension, $allowedExtensions) || in_array($mimeType, $forbiddenMimes)) {
            return $this->response->setStatusCode(400)->setJSON([
                'status' => 400, 
                'message' => 'Tipe file atau MIME type tidak diizinkan demi keamanan'
            ]);
        }

        if ($file->getSize() > 50 * 1024 * 1024) {
            return $this->response->setStatusCode(400)->setJSON(['status' => 400, 'message' => 'File terlalu besar (max 50MB)']);
        }

        try {
            $fileName = time() . '_' . preg_replace('/[^a-zA-Z0-9_.-]/', '_', $file->getClientName());
            $fileContent = file_get_contents($file->getTempName());
            $uploadedToNc = false;

            if ($this->nextcloud->isConfigured()) {
                $res = $this->nextcloud->uploadFile('workflow/Bank file/' . $fileName, $fileContent, $file->getMimeType());
                log_message('info', 'Nextcloud upload attempt: URL=' . ($res['url'] ?? 'n/a') . ', HTTP=' . ($res['status'] ?? 'n/a') . ', Error=' . ($res['message'] ?? 'none'));
                if (in_array($res['status'], [200, 201, 204])) {
                    $uploadedToNc = true;
                }
            }

            // Always save copy to local fallback folder (writable/uploads/bank_files/)
            $localDir = WRITEPATH . 'uploads/bank_files/';
            if (!is_dir($localDir)) {
                @mkdir($localDir, 0755, true);
            }
            file_put_contents($localDir . $fileName, $fileContent);

            AuditLogger::log('BANK_FILE_UPLOAD', $user['id'], ['filename' => $fileName]);
            return $this->response->setJSON([
                'status' => 200, 
                'message' => 'File berhasil diunggah' . ($uploadedToNc ? ' ke Nextcloud & Lokal' : ' ke Penyimpanan Lokal'), 
                'filename' => $fileName
            ]);
        } catch (\Exception $e) {
            log_message('error', 'BankFile upload error: ' . $e->getMessage());
            return $this->response->setStatusCode(500)->setJSON(['status' => 500, 'message' => 'Terjadi kesalahan internal server']);
        }
    }

    public function download($filename = null)
    {
        $user = $this->validateUser();
        if ($user instanceof \CodeIgniter\HTTP\Response) return $user;

        if (!$filename) {
            return $this->response->setStatusCode(400)->setJSON(['status' => 400, 'message' => 'Filename required']);
        }

        try {
            $filename = basename($filename);
            $localPath = WRITEPATH . 'uploads/bank_files/' . $filename;
            if (file_exists($localPath)) {
                $mime = mime_content_type($localPath) ?: 'application/octet-stream';
                return $this->response
                    ->setHeader('Content-Type', $mime)
                    ->setHeader('Content-Disposition', 'attachment; filename="' . $filename . '"')
                    ->setBody(file_get_contents($localPath));
            }

            if ($this->nextcloud->isConfigured()) {
                $davUrl = $this->nextcloud->getDavUrl("workflow/Bank file/" . urlencode($filename));
                $res = $this->nextcloud->request('GET', $davUrl);

                if ($res['status'] === 200) {
                    return $this->response
                        ->setHeader('Content-Type', 'application/octet-stream')
                        ->setHeader('Content-Disposition', 'attachment; filename="' . $filename . '"')
                        ->setBody($res['response']);
                }
            }

            return $this->response->setStatusCode(404)->setJSON(['status' => 404, 'message' => 'File tidak ditemukan']);
        } catch (\Exception $e) {
            log_message('error', 'BankFile download error: ' . $e->getMessage());
            return $this->response->setStatusCode(500)->setJSON(['status' => 500, 'message' => 'Download gagal']);
        }
    }

    public function delete($filename = null)
    {
        $user = $this->validateUser();
        if ($user instanceof \CodeIgniter\HTTP\Response) return $user;

        if (!$filename) {
            return $this->response->setStatusCode(400)->setJSON(['status' => 400, 'message' => 'Filename required']);
        }

        if (($user['role'] ?? '') !== 'admin') {
            return $this->response->setStatusCode(403)->setJSON(['status' => 403, 'message' => 'Hanya admin yang dapat menghapus file']);
        }

        try {
            $filename = basename($filename);
            $deleted = false;

            $localPath = WRITEPATH . 'uploads/bank_files/' . $filename;
            if (file_exists($localPath)) {
                @unlink($localPath);
                $deleted = true;
            }

            if ($this->nextcloud->isConfigured()) {
                $res = $this->nextcloud->deleteFile("workflow/Bank file/" . $filename);
                if (in_array($res['status'], [200, 204])) {
                    $deleted = true;
                }
            }

            if ($deleted) {
                AuditLogger::log('BANK_FILE_DELETE', $user['id'], ['filename' => $filename]);
                return $this->response->setJSON(['status' => 200, 'message' => 'File berhasil dihapus']);
            } else {
                return $this->response->setStatusCode(500)->setJSON(['status' => 500, 'message' => 'Hapus gagal']);
            }
        } catch (\Exception $e) {
            log_message('error', 'BankFile delete error: ' . $e->getMessage());
            return $this->response->setStatusCode(500)->setJSON(['status' => 500, 'message' => 'Delete gagal']);
        }
    }
}
