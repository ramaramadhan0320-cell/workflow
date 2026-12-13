<?php

namespace App\Controllers\ApiAndroid;

use CodeIgniter\RESTful\ResourceController;
use App\Models\PaymentModel;
use App\Models\WithdrawalBypassModel;
use App\Models\SlipGajiModel;
use App\Models\KehadiranModel;
use App\Models\UserModel;
use App\Models\CashbonModel;
use App\Models\BonusModel;
use App\Models\TaskModel;
use App\Services\PaymentService;
use App\Services\NextcloudService;
use App\Services\AuditLogger;

class Payment extends ResourceController
{
    private PaymentService $paymentService;
    private NextcloudService $nextcloudService;

    public function __construct()
    {
        $this->paymentService = new PaymentService();
        $this->nextcloudService = new NextcloudService();
    }

    private function getAuthUserId()
    {
        return $this->request->userId ?? null;
    }

    public function store()
    {
        $userId = $this->getAuthUserId();
        if (!$userId) {
            return $this->respond(['status' => 401, 'message' => 'Unauthorized'], 401);
        }

        try {
            $db = \Config\Database::connect();
            $taskModel = new TaskModel();

            $input = $this->request->getPost();
            $taskId = $input['task_id'] ?? null;
            $amount = $input['amount'] ?? 0;
            $paymentMethod = $input['payment_method'] ?? 'transfer';
            $status = $input['status'] ?? 'unpaid';
            $paymentDate = $input['payment_date'] ?? null;

            if (!$taskId) {
                return $this->respond(['status' => 400, 'message' => 'Task ID tidak ditemukan'], 400);
            }

            if ($amount <= 0) {
                return $this->respond(['status' => 400, 'message' => 'Amount harus lebih besar dari 0'], 400);
            }

            $existingPayment = $db->table('payments')->where('task_id', $taskId)->get()->getRowArray();

            if ($existingPayment) {
                if ($existingPayment['status'] === 'paid') {
                    return $this->respond(['status' => 400, 'message' => 'Data sudah dibayar, tidak bisa diedit'], 400);
                }

                $db->table('payments')->where('task_id', $taskId)->update([
                    'amount' => $amount,
                    'payment_method' => $paymentMethod,
                    'status' => $status,
                    'payment_date' => $paymentDate ?: null,
                ]);
            } else {
                $db->table('payments')->insert([
                    'task_id' => $taskId,
                    'amount' => $amount,
                    'payment_method' => $paymentMethod,
                    'status' => $status,
                    'payment_date' => $paymentDate ?: null,
                    'created_at' => date('Y-m-d H:i:s'),
                ]);
            }

            $task = $taskModel->find($taskId);
            if ($task && in_array(strtolower($task['status']), ['pending', 'payment pending'])) {
                $newTaskStatus = ($status === 'paid') ? 'process' : 'payment pending';
                $taskModel->update($taskId, ['status' => $newTaskStatus]);
            }

            return $this->respond(['status' => 200, 'message' => 'Payment berhasil disimpan']);

        } catch (\Exception $e) {
            log_message('error', 'Payment store error: ' . $e->getMessage());
            return $this->respond(['status' => 500, 'message' => 'Terjadi kesalahan internal server'], 500);
        }
    }

    public function detail($taskId = null)
    {
        $userId = $this->getAuthUserId();
        if (!$userId) {
            return $this->respond(['status' => 401, 'message' => 'Unauthorized'], 401);
        }

        if (!$taskId) {
            return $this->respond(['status' => 400, 'message' => 'Task ID required'], 400);
        }

        try {
            $db = \Config\Database::connect();
            $payment = $db->table('payments')->where('task_id', $taskId)->get()->getRowArray();

            return $this->respond([
                'status' => 200,
                'data' => $payment ? [$payment] : []
            ]);

        } catch (\Exception $e) {
            log_message('error', 'Payment detail error: ' . $e->getMessage());
            return $this->respond(['status' => 500, 'message' => 'Terjadi kesalahan internal server'], 500);
        }
    }

    public function history()
    {
        $userId = $this->getAuthUserId();
        if (!$userId) {
            return $this->respond(['status' => 401, 'message' => 'Unauthorized'], 401);
        }

        try {
            $userModel = new UserModel();
            $user = $userModel->find($userId);
            if (!$user) {
                return $this->respond(['status' => 404, 'message' => 'User tidak ditemukan'], 404);
            }

            $kehadiranModel = new KehadiranModel();
            $kehadiran = $kehadiranModel->where('user_id', $userId)
                                       ->orderBy('tanggal', 'DESC')
                                       ->findAll();

            $cashbonModel = new CashbonModel();
            $cashbon = $cashbonModel->where('user_id', $userId)
                                   ->orderBy('tanggal', 'DESC')
                                   ->findAll();
            $total_cashbon = $cashbonModel->getTotalCashbon($userId);

            $bonusModel = new BonusModel();
            $bonus = $bonusModel->where('user_id', $userId)
                               ->orderBy('tanggal', 'DESC')
                               ->findAll();
            $total_bonus = $bonusModel->getTotalBonus($userId);

            $total_potongan = 0;
            $gaji_total = $user['gaji_total'] ?? 0;
            $gaji_per_hari = $gaji_total / 30;

            foreach ($kehadiran as $k) {
                $status_lower = strtolower($k['status']);
                if ($status_lower === 'sakit') {
                    $total_potongan += ($gaji_per_hari / 2);
                } elseif ($status_lower === 'izin' || $status_lower === 'alfa') {
                    $total_potongan += $gaji_per_hari;
                }
            }

            $gaji_bersih = $gaji_total + $total_bonus - $total_cashbon - $total_potongan;

            $slipGajiModel = new SlipGajiModel();
            $slip = $slipGajiModel->getSentSlip($userId);
            $slip_in_acc = false;
            if ($slip && isset($slip['filename'])) {
                $slip_in_acc = $this->paymentService->isFileInAccFolder($slip['filename']);
            }

            $withdrawal_date = $this->paymentService->calculateWithdrawalDate();
            $can_withdraw_res = $this->paymentService->canUserWithdraw($userId, $withdrawal_date, $slip_in_acc);

            return $this->respond([
                'status' => 200,
                'data' => [
                    'user' => [
                        'username' => $user['username'],
                        'bank_tujuan' => $user['bank_tujuan'] ?? 'N/A',
                        'nomor_rekening' => $user['nomor_rekening'] ?? '0',
                    ],
                    'total_gaji' => (int)$gaji_total,
                    'total_cashbon' => (int)$total_cashbon,
                    'total_bonus' => (int)$total_bonus,
                    'cashbon' => $cashbon ?: [],
                    'bonus' => $bonus ?: [],
                    'total_potongan' => round($total_potongan),
                    'gaji_bersih' => round($gaji_bersih),
                    'date' => date('d/m/Y'),
                    'estimasi_cair' => $withdrawal_date,
                    'can_withdraw' => $can_withdraw_res['allowed'],
                    'can_withdraw_detail' => $can_withdraw_res,
                    'slip_sent' => ($slip !== null),
                    'slip_filename' => $slip['filename'] ?? null,
                    'slip_sent_at' => $slip['created_at'] ?? null,
                    'kehadiran' => $kehadiran
                ]
            ]);

        } catch (\Exception $e) {
            log_message('error', 'Payment history error: ' . $e->getMessage());
            return $this->respond(['status' => 500, 'message' => 'Terjadi kesalahan internal server'], 500);
        }
    }

    public function getSlip()
    {
        $userId = $this->getAuthUserId();
        if (!$userId) {
            return $this->respond(['status' => 401, 'message' => 'Unauthorized'], 401);
        }

        try {
            $slipGajiModel = new SlipGajiModel();
            $slip = $slipGajiModel->getSentSlip($userId);

            if (!$slip) {
                return $this->respond(['status' => 404, 'message' => 'Slip gaji tidak ditemukan'], 404);
            }

            $filename = basename($slip['filename']);
            $davUrl = $this->nextcloudService->getDavUrl('workflow/Report/' . urlencode($filename));
            $downloadResult = $this->nextcloudService->request('GET', $davUrl);

            if ($downloadResult['status'] !== 200) {
                return $this->respond([
                    'status' => 500,
                    'message' => 'Gagal memuat slip dari cloud storage'
                ], 500);
            }

            return $this->respond([
                'status' => 200,
                'data' => [
                    'base64' => base64_encode($downloadResult['response']),
                    'filename' => $filename
                ]
            ]);

        } catch (\Exception $e) {
            log_message('error', 'Get slip error: ' . $e->getMessage());
            return $this->respond(['status' => 500, 'message' => 'Terjadi kesalahan internal server'], 500);
        }
    }

    public function withdraw()
    {
        $userId = $this->getAuthUserId();
        if (!$userId) {
            return $this->respond(['status' => 401, 'message' => 'Unauthorized'], 401);
        }

        try {
            $slipGajiModel = new SlipGajiModel();
            $slip = $slipGajiModel->getSentSlip($userId);
            $slip_in_acc = false;
            if ($slip && isset($slip['filename'])) {
                $slip_in_acc = $this->paymentService->isFileInAccFolder($slip['filename']);
            }

            $withdrawal_date = $this->paymentService->calculateWithdrawalDate();
            $can_withdraw = $this->paymentService->canUserWithdraw($userId, $withdrawal_date, $slip_in_acc);

            if (!$can_withdraw['allowed']) {
                return $this->respond([
                    'status' => 403,
                    'message' => $can_withdraw['reason']
                ], 403);
            }

            AuditLogger::log('PAYMENT_WITHDRAW', $userId, ['date' => date('Y-m-d H:i:s')]);
            return $this->respond([
                'status' => 200,
                'message' => 'Permintaan penarikan gaji telah dikirim ke Admin. Silakan tunggu konfirmasi.'
            ]);
        } catch (\Exception $e) {
            log_message('error', 'Withdraw error: ' . $e->getMessage());
            return $this->respond(['status' => 500, 'message' => 'Terjadi kesalahan internal server'], 500);
        }
    }

    public function sendSlip()
    {
        $userId = $this->getAuthUserId();
        if (!$userId) {
            return $this->respond(['status' => 401, 'message' => 'Unauthorized'], 401);
        }

        try {
            $userModel = new UserModel();
            $user = $userModel->find($userId);

            if (!$user) {
                return $this->respond(['status' => 404, 'message' => 'User not found'], 404);
            }

            $jsonData = $this->request->getJSON();
            if (!$jsonData || !isset($jsonData->pdfData)) {
                return $this->respond(['status' => 400, 'message' => 'No PDF data provided'], 400);
            }
            
            $pdfData = $jsonData->pdfData;
            $pdfBinary = null;
            
            if (strpos($pdfData, 'data:') === 0) {
                $commaPos = strpos($pdfData, ',');
                if ($commaPos !== false) {
                    $base64Data = substr($pdfData, $commaPos + 1);
                    $base64Data = preg_replace('/\s+/', '', $base64Data);
                    $pdfBinary = base64_decode($base64Data, true);
                }
            } else {
                $base64Data = preg_replace('/\s+/', '', $pdfData);
                $pdfBinary = base64_decode($base64Data, true);
            }

            if ($pdfBinary === false || empty($pdfBinary)) {
                return $this->respond(['status' => 400, 'message' => 'Invalid or corrupted PDF data'], 400);
            }

            if (substr($pdfBinary, 0, 4) !== '%PDF') {
                return $this->respond(['status' => 400, 'message' => 'Invalid PDF file signature'], 400);
            }

            $filename = 'SLIP_GAJI_' . strtoupper($user['username']) . '_' . date('Ymd_His') . '.pdf';
            
            $subpath = 'workflow/Report/' . urlencode($filename);
            $res = $this->nextcloudService->uploadFile($subpath, $pdfBinary, 'application/pdf');

            if (!in_array($res['status'], [200, 201, 204])) {
                return $this->respond(['status' => 500, 'message' => 'Failed to save slip to cloud storage'], 500);
            }

            $slipGajiModel = new SlipGajiModel();
            $slipGajiModel->insert([
                'user_id' => $userId,
                'filename' => $filename,
                'created_at' => date('Y-m-d H:i:s'),
                'status' => 'sent'
            ]);

            return $this->respond([
                'status' => 200,
                'message' => 'Slip gaji berhasil dikirim ke Admin',
                'filename' => $filename
            ]);

        } catch (\Exception $e) {
            log_message('error', 'Send slip error: ' . $e->getMessage());
            return $this->respond(['status' => 500, 'message' => 'Terjadi kesalahan internal server'], 500);
        }
    }
}
