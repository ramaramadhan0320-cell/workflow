<?php

namespace App\Controllers\ApiAndroid;

use CodeIgniter\RESTful\ResourceController;
use App\Models\UserModel;
use App\Models\KehadiranModel;
use App\Models\CashbonModel;
use App\Models\BonusModel;
use App\Models\SlipGajiModel;
use App\Models\WithdrawalBypassModel;
use App\Services\NextcloudService;
use App\Services\PaymentService;
use App\Services\AuditLogger;

class PaymentManagement extends ResourceController
{
    private NextcloudService $nextcloud;
    private PaymentService $paymentService;

    public function __construct()
    {
        $this->nextcloud = new NextcloudService();
        $this->paymentService = new PaymentService();
    }

    private function getAdminId()
    {
        return $this->request->userId ?? null;
    }

    public function list()
    {
        $adminId = $this->getAdminId();
        if (!$adminId) {
            return $this->respond(['status' => 401, 'message' => 'Unauthorized'], 401);
        }

        try {
            $userModel = new UserModel();
            $admin = $userModel->find($adminId);
            if (!$admin || ($admin['role'] ?? '') !== 'admin') {
                return $this->respond(['status' => 403, 'message' => 'Access denied. Admin only.'], 403);
            }

            $users = $userModel->findAll();
            $paymentData = [];

            foreach ($users as $u) {
                $uId = $u['id'];

                $kehadiranModel = new KehadiranModel();
                $kehadiran = $kehadiranModel->where('user_id', $uId)->findAll();

                $totalPotongan = 0;
                $gajiTotal = $u['gaji_total'] ?? 0;
                $gajiPerHari = $gajiTotal / 30;

                foreach ($kehadiran as $k) {
                    $statusLower = strtolower($k['status']);
                    if ($statusLower === 'sakit') {
                        $totalPotongan += ($gajiPerHari / 2);
                    } elseif ($statusLower === 'izin' || $statusLower === 'alfa') {
                        $totalPotongan += $gajiPerHari;
                    }
                }

                $cashbonModel = new CashbonModel();
                $bonusModel = new BonusModel();
                $totalCashbon = $cashbonModel->getTotalCashbon($uId) ?? 0;
                $totalBonus = $bonusModel->getTotalBonus($uId) ?? 0;

                $gajiBersih = $gajiTotal - $totalPotongan - $totalCashbon + $totalBonus;

                $bypassModel = new WithdrawalBypassModel();
                $bypass = $bypassModel->where('user_id', $uId)->where('expires_at >', date('Y-m-d H:i:s'))->first();

                $isInAcc = false;
                $slipFilename = null;
                $slipSent = false;
                try {
                    $slipGajiModel = new SlipGajiModel();
                    $slip = $slipGajiModel->getSentSlip($uId);
                    if ($slip) {
                        $slipSent = true;
                        $slipFilename = $slip['filename'];
                        $isInAcc = $this->paymentService->isFileInAccFolder($slip['filename']);
                    }
                } catch (\Exception $e) {
                    $isInAcc = false;
                }

                $paymentData[] = [
                    'user_id' => $uId,
                    'username' => $u['username'],
                    'full_name' => $u['full_name'] ?? $u['username'],
                    'profile' => $u['profile'],
                    'gaji_total' => (int)$gajiTotal,
                    'total_potongan' => round($totalPotongan),
                    'total_cashbon' => (int)$totalCashbon,
                    'total_bonus' => (int)$totalBonus,
                    'gaji_bersih' => round($gajiBersih),
                    'is_in_acc' => $isInAcc,
                    'slip_sent' => $slipSent,
                    'slip_filename' => $slipFilename,
                    'has_bypass' => ($bypass != null)
                ];
            }

            return $this->respond([
                'status' => 200,
                'data' => $paymentData,
                'withdrawal_date' => $this->paymentService->calculateWithdrawalDate()
            ]);
        } catch (\Exception $e) {
            log_message('error', 'PaymentManagement list error: ' . $e->getMessage());
            return $this->respond(['status' => 500, 'message' => 'Terjadi kesalahan internal server'], 500);
        }
    }

    public function moveToAcc()
    {
        $adminId = $this->getAdminId();
        if (!$adminId) return $this->respond(['status' => 401, 'message' => 'Unauthorized'], 401);
        $targetUserId = $this->request->getVar('user_id');

        if (!$targetUserId) {
            return $this->respond(['status' => 400, 'message' => 'User ID required'], 400);
        }

        try {
            $slipGajiModel = new SlipGajiModel();
            $slip = $slipGajiModel->getSentSlip($targetUserId);

            if (!$slip) {
                return $this->respond(['status' => 404, 'message' => 'No slip found for user'], 404);
            }

            $filename = basename($slip['filename']);
            $sourceUrl = $this->nextcloud->getDavUrl("workflow/Report/" . urlencode($filename));
            $destUrl = $this->nextcloud->getDavUrl("workflow/Report/acc/" . urlencode($filename));

            $res = $this->nextcloud->request('MOVE', $sourceUrl, null, ["Destination: $destUrl"]);

            if (in_array($res['status'], [201, 204])) {
                AuditLogger::log('PAYMENT_MOVE_ACC', $adminId, ['target_user_id' => $targetUserId, 'filename' => $filename]);
                return $this->respond(['status' => 200, 'message' => 'Slip moved to ACC folder']);
            } else {
                return $this->respond(['status' => 500, 'message' => 'Gagal memindahkan file ke folder ACC'], 500);
            }
        } catch (\Exception $e) {
            log_message('error', 'PaymentManagement moveToAcc error: ' . $e->getMessage());
            return $this->respond(['status' => 500, 'message' => 'Terjadi kesalahan internal server'], 500);
        }
    }

    public function moveFromAcc()
    {
        $adminId = $this->getAdminId();
        if (!$adminId) return $this->respond(['status' => 401, 'message' => 'Unauthorized'], 401);
        $targetUserId = $this->request->getVar('user_id');

        if (!$targetUserId) {
            return $this->respond(['status' => 400, 'message' => 'User ID required'], 400);
        }

        try {
            $slipGajiModel = new SlipGajiModel();
            $slip = $slipGajiModel->getSentSlip($targetUserId);

            if (!$slip) {
                return $this->respond(['status' => 404, 'message' => 'No slip found for user'], 404);
            }

            $filename = basename($slip['filename']);
            $sourceUrl = $this->nextcloud->getDavUrl("workflow/Report/acc/" . urlencode($filename));
            $destUrl = $this->nextcloud->getDavUrl("workflow/Report/" . urlencode($filename));

            $res = $this->nextcloud->request('MOVE', $sourceUrl, null, ["Destination: $destUrl"]);

            if (in_array($res['status'], [201, 204])) {
                AuditLogger::log('PAYMENT_MOVE_FROM_ACC', $adminId, ['target_user_id' => $targetUserId, 'filename' => $filename]);
                return $this->respond(['status' => 200, 'message' => 'Slip moved back to Report folder']);
            } else {
                return $this->respond(['status' => 500, 'message' => 'Gagal memindahkan file dari folder ACC'], 500);
            }
        } catch (\Exception $e) {
            log_message('error', 'PaymentManagement moveFromAcc error: ' . $e->getMessage());
            return $this->respond(['status' => 500, 'message' => 'Terjadi kesalahan internal server'], 500);
        }
    }

    public function flushSlipData()
    {
        $adminId = $this->getAdminId();
        if (!$adminId) return $this->respond(['status' => 401, 'message' => 'Unauthorized'], 401);
        $targetUserId = $this->request->getVar('user_id');
        if (!$targetUserId) {
            return $this->respond(['status' => 400, 'message' => 'User ID required'], 400);
        }

        try {
            $slipGajiModel = new SlipGajiModel();
            $slip = $slipGajiModel->getSentSlip($targetUserId);
            if (!$slip) {
                return $this->respond(['status' => 404, 'message' => 'No slip found for user'], 404);
            }

            $adminId = $this->getAdminId();
            $slipGajiModel->where('user_id', $targetUserId)->where('status', 'sent')->delete();
            AuditLogger::log('PAYMENT_FLUSH_SLIP', $adminId, ['target_user_id' => $targetUserId]);
            return $this->respond(['status' => 200, 'message' => 'Data slip berhasil di-flush. PDF tetap tersimpan di cloud.']);
        } catch (\Exception $e) {
            log_message('error', 'PaymentManagement flushSlipData error: ' . $e->getMessage());
            return $this->respond(['status' => 500, 'message' => 'Terjadi kesalahan internal server'], 500);
        }
    }

    public function bypassWithdrawal()
    {
        $adminId = $this->getAdminId();
        if (!$adminId) return $this->respond(['status' => 401, 'message' => 'Unauthorized'], 401);
        $targetUserId = $this->request->getVar('user_id');
        if (!$targetUserId) {
            return $this->respond(['status' => 400, 'message' => 'User ID required'], 400);
        }

        try {
            $userModel = new UserModel();
            $admin = $userModel->find($adminId);
            $bypassModel = new WithdrawalBypassModel();
            $bypassModel->createBypass($targetUserId, $adminId, $admin['username'] ?? 'admin', 10);
            AuditLogger::log('PAYMENT_BYPASS_WITHDRAWAL', $adminId, ['target_user_id' => $targetUserId]);
            return $this->respond(['status' => 200, 'message' => "Bypass activated untuk 10 menit"]);
        } catch (\Exception $e) {
            log_message('error', 'PaymentManagement bypassWithdrawal error: ' . $e->getMessage());
            return $this->respond(['status' => 500, 'message' => 'Terjadi kesalahan internal server'], 500);
        }
    }

    public function resetBypass()
    {
        $adminId = $this->getAdminId();
        if (!$adminId) return $this->respond(['status' => 401, 'message' => 'Unauthorized'], 401);
        $targetUserId = $this->request->getVar('user_id');
        if (!$targetUserId) {
            return $this->respond(['status' => 400, 'message' => 'User ID required'], 400);
        }

        try {
            $bypassModel = new WithdrawalBypassModel();
            $bypassModel->deactivateBypass($targetUserId);
            AuditLogger::log('PAYMENT_RESET_BYPASS', $adminId, ['target_user_id' => $targetUserId]);
            return $this->respond(['status' => 200, 'message' => 'Bypass telah direset']);
        } catch (\Exception $e) {
            log_message('error', 'PaymentManagement resetBypass error: ' . $e->getMessage());
            return $this->respond(['status' => 500, 'message' => 'Terjadi kesalahan internal server'], 500);
        }
    }

    public function getSlipPreview()
    {
        $targetUserId = $this->request->getVar('user_id');
        $filename = basename((string)$this->request->getVar('filename'));

        if (!$targetUserId || !$filename) {
            return $this->respond(['status' => 400, 'message' => 'User ID and filename required'], 400);
        }

        try {
            $urlReport = $this->nextcloud->getDavUrl("workflow/Report/" . urlencode($filename));
            $res = $this->nextcloud->request('GET', $urlReport);

            if ($res['status'] !== 200) {
                $urlAcc = $this->nextcloud->getDavUrl("workflow/Report/acc/" . urlencode($filename));
                $res = $this->nextcloud->request('GET', $urlAcc);
            }

            if ($res['status'] !== 200) {
                return $this->respond(['status' => 404, 'message' => 'Gagal memuat preview slip'], 404);
            }

            return $this->respond([
                'status' => 200,
                'data' => [
                    'base64' => base64_encode($res['response']),
                    'filename' => $filename
                ]
            ]);
        } catch (\Exception $e) {
            log_message('error', 'PaymentManagement getSlipPreview error: ' . $e->getMessage());
            return $this->respond(['status' => 500, 'message' => 'Terjadi kesalahan internal server'], 500);
        }
    }
}
