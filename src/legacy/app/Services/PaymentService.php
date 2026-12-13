<?php

namespace App\Services;

use App\Models\SlipGajiModel;
use App\Models\WithdrawalBypassModel;

/**
 * Shared Service for Payment & Withdrawal Business Logic
 * Centralizes withdrawal date calculation, bypass checks, and ACC folder validation.
 */
class PaymentService
{
    /**
     * Calculate allowed withdrawal date (25th of current or next month based on cutoff)
     */
    public function calculateWithdrawalDate(string $today = null): string
    {
        $todayTime = $today ? strtotime($today) : time();
        $day = (int) date('d', $todayTime);
        $month = (int) date('m', $todayTime);
        $year = (int) date('Y', $todayTime);

        if ($day >= 25) {
            $month += 1;
            if ($month > 12) {
                $month = 1;
                $year += 1;
            }
        }

        return sprintf('%04d-%02d-25', $year, $month);
    }

    /**
     * Check if user is eligible for withdrawal based on date, bypass status, and slip ACC status
     */
    public function canUserWithdraw($userId, string $withdrawalDate, bool $slipInAcc = false): array
    {
        $bypassModel = new WithdrawalBypassModel();
        $activeBypass = $bypassModel->getActiveBypass($userId);

        if ($activeBypass) {
            return [
                'allowed' => true,
                'reason'  => 'Withdrawal allowed via active bypass',
                'bypass'  => true
            ];
        }

        $today = date('Y-m-d');
        if ($today < $withdrawalDate && !$slipInAcc) {
            return [
                'allowed' => false,
                'reason'  => 'Pengambilan saldo hanya dapat dilakukan pada tanggal ' . date('d F Y', strtotime($withdrawalDate)),
                'bypass'  => false
            ];
        }

        return [
            'allowed' => true,
            'reason'  => 'Withdrawal allowed',
            'bypass'  => false
        ];
    }

    /**
     * Check if slip file exists in ACC folder on Nextcloud
     */
    public function isFileInAccFolder(string $filename): bool
    {
        $nc = new NextcloudService();
        $safeName = urlencode(basename($filename));
        $accUrl = $nc->getDavUrl("workflow/Report/acc/{$safeName}");
        
        $res = $nc->request('PROPFIND', $accUrl);
        return in_array($res['status'], [200, 207]);
    }
}
