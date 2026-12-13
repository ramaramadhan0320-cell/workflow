<?php

namespace App\Controllers\ApiAndroid;

use CodeIgniter\RESTful\ResourceController;
use App\Models\TaskModel;

class Task extends ResourceController
{
    private function checkAuth()
    {
        return $this->request->userId ?? false;
    }

    public function list()
    {
        if (!$this->checkAuth()) {
            return $this->respond(['status' => 401, 'message' => 'Unauthorized'], 401);
        }

        $model = new TaskModel();
        // Return all tasks for now, ordered by newest
        $tasks = $model->orderBy('id', 'DESC')->findAll();

        return $this->respond([
            'status' => 200,
            'message' => 'Berhasil mengambil daftar tugas',
            'data' => $tasks
        ]);
    }

    public function detail($id)
    {
        if (!$this->checkAuth()) {
            return $this->respond(['status' => 401, 'message' => 'Unauthorized'], 401);
        }

        $model = new TaskModel();
        $task = $model->find($id);

        if ($task) {
            return $this->respond([
                'status' => 200,
                'message' => 'Berhasil mengambil detail tugas',
                'data' => $task
            ]);
        }

        return $this->respond(['status' => 404, 'message' => 'Tugas tidak ditemukan'], 404);
    }

    public function store()
    {
        $userId = $this->checkAuth();
        if (!$userId) {
            return $this->respond(['status' => 401, 'message' => 'Unauthorized'], 401);
        }

        $taskName = $this->request->getPost('task_name');
        $consumer = $this->request->getPost('consumer');

        if (empty($taskName) || empty($consumer)) {
            return $this->respond(['status' => 400, 'message' => 'Task name dan consumer wajib diisi'], 400);
        }

        $model = new TaskModel();

        $data = [
            'task_name'  => $taskName,
            'consumer'   => $consumer,
            'status'     => $this->request->getPost('status') ?? 'Pendataan',
            'date_entry' => $this->request->getPost('date_entry') ?? date('Y-m-d'),
            'note'       => $this->request->getPost('note') ?? '',
            'created_by' => $userId,
        ];

        $file = $this->request->getFile('image');
        if ($file && $file->isValid() && !$file->hasMoved()) {
            $uploadedName = $this->uploadToNextcloud($file);
            if ($uploadedName) {
                $data['image'] = $uploadedName;
            }
        }

        if ($model->insert($data)) {
            $insertId = $model->getInsertID();
            \App\Services\AuditLogger::log('TASK_CREATE', $userId, ['task_id' => $insertId, 'task_name' => $data['task_name']]);
            return $this->respond([
                'status' => 200,
                'message' => 'Task berhasil ditambahkan',
                'task_id' => $insertId
            ]);
        }

        return $this->respond(['status' => 500, 'message' => 'Gagal menambahkan task'], 500);
    }

    public function update($id = null)
    {
        $userId = $this->checkAuth();
        if (!$userId) {
            return $this->respond(['status' => 401, 'message' => 'Unauthorized'], 401);
        }

        if (!$id) $id = $this->request->getPost('id');

        $model = new TaskModel();
        $task = $model->find($id);

        if (!$task) {
            return $this->respond(['status' => 404, 'message' => 'Tugas tidak ditemukan'], 404);
        }

        $data = [
            'task_name'  => $this->request->getPost('task_name') ?? $task['task_name'],
            'consumer'   => $this->request->getPost('consumer') ?? $task['consumer'],
            'status'     => $this->request->getPost('status') ?? $task['status'],
            'date_entry' => $this->request->getPost('date_entry') ?? $task['date_entry'],
            'note'       => $this->request->getPost('note') ?? $task['note'],
        ];

        $file = $this->request->getFile('image');
        if ($file && $file->isValid() && !$file->hasMoved()) {
            $uploadedName = $this->uploadToNextcloud($file);
            if ($uploadedName) {
                $data['image'] = $uploadedName;
            }
        }

        if ($model->update($id, $data)) {
            \App\Services\AuditLogger::log('TASK_UPDATE', $userId, ['task_id' => $id]);
            return $this->respond([
                'status' => 200,
                'message' => 'Tugas berhasil diperbarui',
                'data' => $data
            ]);
        }

        return $this->respond(['status' => 500, 'message' => 'Gagal memperbarui tugas'], 500);
    }

    public function delete($id = null)
    {
        $userId = $this->checkAuth();
        if (!$userId) {
            return $this->respond(['status' => 401, 'message' => 'Unauthorized'], 401);
        }

        $model = new TaskModel();
        $task = $model->find($id);

        if (!$task) {
            return $this->respond(['status' => 404, 'message' => 'Tugas tidak ditemukan'], 404);
        }

        if ($model->delete($id)) {
            \App\Services\AuditLogger::log('TASK_DELETE', $userId, ['task_id' => $id]);
            if (!empty($task['image'])) {
                $this->deleteFromNextcloud($task['image']);
            }
            return $this->respond([
                'status' => 200,
                'message' => 'Tugas berhasil dihapus'
            ]);
        }

        return $this->respond(['status' => 500, 'message' => 'Gagal menghapus tugas'], 500);
    }

    private function uploadToNextcloud($file)
    {
        $fileName = time() . '_' . preg_replace('/[^A-Za-z0-9\.\-_]/', '_', $file->getClientName());
        $nc = new \App\Services\NextcloudService();
        $contents = file_get_contents($file->getTempName());
        $res = $nc->uploadFile('workflow/' . $fileName, $contents, $file->getClientMimeType());
        return in_array($res['status'], [200, 201, 204]) ? $fileName : null;
    }

    private function deleteFromNextcloud($fileName)
    {
        $nc = new \App\Services\NextcloudService();
        $nc->deleteFile('workflow/' . basename($fileName));
    }

    public function getImage($filename = null)
    {
        if (!$filename) return $this->response->setStatusCode(400)->setBody("Filename required");
        
        $nc = new \App\Services\NextcloudService();
        $davUrl = $nc->getDavUrl('workflow/' . urlencode(basename($filename)));
        $res = $nc->request('GET', $davUrl);

        if ($res['status'] != 200) {
            return $this->response->setStatusCode(404)->setBody("Image not found");
        }

        return $this->response
            ->setHeader('Content-Type', 'image/jpeg')
            ->setBody($res['response']);
    }
}
