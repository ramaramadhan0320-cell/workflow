<?php

namespace App\Controllers;

use App\Models\UserModel;

helper('nextcloud_helper');

class Profile extends BaseController
{
    protected $userModel;

    public function __construct()
    {
        $this->userModel = new UserModel();
    }

    public function index()
    {
        if (!session()->get('isLoggedIn')) {
            return redirect()->to('/');
        }

        $userId = session()->get('id');
        $data['user'] = $this->userModel->find($userId);

        return view('profile', $data);
    }

    public function update()
    {
        $userId = session()->get('id');

        // ❗ HANDLE SESSION HABIS
        if (!$userId) {
            if ($this->request->isAJAX() || $this->request->getHeaderLine('X-Requested-With')) {
                return $this->response->setJSON([
                    'status' => 401,
                    'message' => 'Session habis'
                ]);
            } else {
                return redirect()->to('/login')->with('error', 'Session habis');
            }
        }

        // ✅ Ambil data form
        $data = [
            'alamat'              => $this->request->getPost('alamat'),
            'tempat_lahir'        => $this->request->getPost('tempat_lahir'),
            'tanggal_lahir'       => $this->request->getPost('tanggal_lahir'),
            'pendidikan_terakhir' => $this->request->getPost('pendidikan_terakhir'),
            'tahun_mulai_bekerja' => $this->request->getPost('tahun_mulai_bekerja'),
            'email'               => $this->request->getPost('email'),
            'bank_tujuan'         => $this->request->getPost('bank_tujuan'),
            'nomor_rekening'      => $this->request->getPost('nomor_rekening'),
        ];

        // 🔥 buang field kosong
        $data = array_filter($data, fn($v) => $v !== null && $v !== '');

        // ❗ VALIDASI EMAIL
        if (isset($data['email']) && !filter_var($data['email'], FILTER_VALIDATE_EMAIL)) {
            if ($this->request->isAJAX() || $this->request->getHeaderLine('X-Requested-With')) {
                return $this->response->setJSON([
                    'status' => 400,
                    'message' => 'Format email tidak valid'
                ]);
            } else {
                return redirect()->back()->with('error', 'Format email tidak valid');
            }
        }

        // ❗ VALIDASI NOMOR REKENING
        if (isset($data['bank_tujuan']) && isset($data['nomor_rekening'])) {
            $bank = $data['bank_tujuan'];
            $rekening = $data['nomor_rekening'];
            
            $validationRules = [
                'DANA' => ['min' => 10, 'max' => 13, 'pattern' => '/^(08|\+62)/'],
                'SeaBank' => ['min' => 12, 'max' => 12, 'pattern' => '/^\d{12}$/'],
                'BCA' => ['min' => 10, 'max' => 10, 'pattern' => '/^\d{10}$/'],
                'Mandiri' => ['min' => 13, 'max' => 13, 'pattern' => '/^\d{13}$/'],
                'BNI' => ['min' => 10, 'max' => 10, 'pattern' => '/^\d{10}$/'],
                'BRI' => ['min' => 15, 'max' => 15, 'pattern' => '/^\d{15}$/'],
            ];
            
            if (isset($validationRules[$bank])) {
                $rule = $validationRules[$bank];
                $digitsOnly = preg_replace('/\D/', '', $rekening);
                $digitCount = strlen($digitsOnly);
                
                if ($digitCount < $rule['min'] || $digitCount > $rule['max']) {
                    $errorMsg = "Format nomor rekening {$bank} tidak valid. ";
                    if ($rule['min'] === $rule['max']) {
                        $errorMsg .= "Harus {$rule['min']} digit, Anda {$digitCount} digit";
                    } else {
                        $errorMsg .= "Harus {$rule['min']}-{$rule['max']} digit, Anda {$digitCount} digit";
                    }
                    
                    if ($this->request->isAJAX() || $this->request->getHeaderLine('X-Requested-With')) {
                        return $this->response->setJSON([
                            'status' => 400,
                            'message' => $errorMsg
                        ]);
                    } else {
                        return redirect()->back()->with('error', $errorMsg);
                    }
                }
                
                if (!preg_match($rule['pattern'], $rekening)) {
                    $errorMsg = "Format nomor rekening {$bank} tidak sesuai dengan standar";
                    if ($this->request->isAJAX() || $this->request->getHeaderLine('X-Requested-With')) {
                        return $this->response->setJSON([
                            'status' => 400,
                            'message' => $errorMsg
                        ]);
                    } else {
                        return redirect()->back()->with('error', $errorMsg);
                    }
                }
            }
        }

        // =========================
        // UPLOAD FOTO KE NEXTCLOUD
        // =========================
        $file = $this->request->getFile('profile');

        if ($file && $file->isValid() && !$file->hasMoved()) {

            // ❗ VALIDASI FILE
            $allowedTypes = ['image/jpg', 'image/jpeg', 'image/png'];
            if (!in_array($file->getMimeType(), $allowedTypes)) {
                if ($this->request->isAJAX() || $this->request->getHeaderLine('X-Requested-With')) {
                    return $this->response->setJSON([
                        'status' => 400,
                        'message' => 'Format gambar tidak valid (jpg/png)'
                    ]);
                } else {
                    return redirect()->back()->with('error', 'Format gambar tidak valid (jpg/png)');
                }
            }

            if ($file->getSize() > 2 * 1024 * 1024) {
                if ($this->request->isAJAX() || $this->request->getHeaderLine('X-Requested-With')) {
                    return $this->response->setJSON([
                        'status' => 400,
                        'message' => 'Ukuran gambar maksimal 2MB'
                    ]);
                } else {
                    return redirect()->back()->with('error', 'Ukuran gambar maksimal 2MB');
                }
            }

            // 🔥 Nama file unik
            $fileName = time() . '_' . preg_replace('/[^A-Za-z0-9\.\-_]/', '_', $file->getClientName());

            $localPath = $file->getTempName();
            $localSavedPath = save_local_upload_copy($localPath, 'profile', $fileName);

            $uploadResult = nextcloud_upload_file($localSavedPath, 'workflow/profile', $fileName, $file->getMimeType());

            if ($uploadResult['success']) {
                $data['profile'] = $fileName;
            } else {
                $errorMsg = "Upload ke Nextcloud gagal (HTTP: {$uploadResult['http_code']})";
                if (!empty($uploadResult['curl_error'])) {
                    $errorMsg .= " - " . $uploadResult['curl_error'];
                }

                if ($this->request->isAJAX() || $this->request->getHeaderLine('X-Requested-With')) {
                    return $this->response->setJSON([
                        'status' => 500,
                        'message' => $errorMsg,
                        'http_code' => $uploadResult['http_code'],
                        'curl_error' => $uploadResult['curl_error'],
                        'url' => $uploadResult['url'] ?? null
                    ]);
                } else {
                    return redirect()->back()->with('error', $errorMsg);
                }
            }
        }

        // =========================
        // UPDATE DATABASE
        // =========================
        if (empty($data)) {
            if ($this->request->isAJAX() || $this->request->getHeaderLine('X-Requested-With')) {
                return $this->response->setJSON([
                    'status' => 200,
                    'message' => 'Tidak ada data profil yang diubah'
                ]);
            } else {
                return redirect()->to('/absensi')->with('success', 'Tidak ada data profil yang diubah');
            }
        }

        if ($this->userModel->update($userId, $data)) {
            // Cek apakah dari AJAX request
            if ($this->request->isAJAX() || $this->request->getHeaderLine('X-Requested-With')) {
                return $this->response->setJSON([
                    'status' => 200,
                    'message' => 'Profil berhasil diperbarui'
                ]);
            } else {
                // Regular form submission - redirect ke absensi
                return redirect()->to('/absensi')->with('success', 'Profil berhasil diperbarui');
            }
        }

        $modelErrors = $this->userModel->errors();
        $errorMsg = !empty($modelErrors) ? implode(', ', $modelErrors) : 'Gagal update profil';

        if ($this->request->isAJAX() || $this->request->getHeaderLine('X-Requested-With')) {
            return $this->response->setJSON([
                'status' => 500,
                'message' => $errorMsg,
                'errors'  => $modelErrors
            ]);
        } else {
            return redirect()->back()->with('error', $errorMsg);
        }
    }

    public function resetPassword()
    {
        $userId = session()->get('id');

        if (!$userId) {
            return redirect()->to('/login')->with('error', 'Session habis');
        }

        $newPassword = $this->request->getPost('new_password');

        if (!$newPassword) {
            return redirect()->to('/absensi')->with('error', 'Password tidak boleh kosong');
        }

        $this->userModel->update($userId, [
            'password' => password_hash($newPassword, PASSWORD_DEFAULT),
        ]);

        return redirect()->to('/absensi')->with('success', 'Password berhasil direset');
    }

    public function getProfileImage($filename)
    {
        $defaultSvg = '<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 24 24"><rect width="24" height="24" fill="#1f2937"/><path fill="#9ca3af" d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg>';

        // Check if filename is empty
        if (empty($filename)) {
            return $this->response
                ->setHeader('Content-Type', 'image/svg+xml')
                ->setBody($defaultSvg);
        }

        $filename = basename($filename); // Path traversal protection

        $localPath = get_local_upload_path('profile', $filename);
        if (is_file($localPath)) {
            $imageData = file_get_contents($localPath);
            $finfo = new \finfo(FILEINFO_MIME_TYPE);
            $contentType = $finfo->buffer($imageData) ?: 'image/jpeg';

            return $this->response
                ->setHeader('Content-Type', $contentType)
                ->setBody($imageData);
        }

        $downloadResult = nextcloud_download_file('workflow/profile', $filename);

        if ($downloadResult['success'] && !empty($downloadResult['data'])) {
            save_local_upload_bytes($downloadResult['data'], 'profile', $filename);

            return $this->response
                ->setHeader('Content-Type', $downloadResult['content_type'] ?: 'image/jpeg')
                ->setBody($downloadResult['data']);
        }

        return $this->response
            ->setHeader('Content-Type', 'image/svg+xml')
            ->setBody($defaultSvg);
    }
}