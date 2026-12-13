<?php

namespace App\Services;

/**
 * Dedicated Audit Logger for Sensitive Actions
 * Logs authentication, role modifications, password resets, file uploads, and sensitive transactions.
 */
class AuditLogger
{
    /**
     * Log an audit event to dedicated audit log
     *
     * @param string $action Action name (e.g., LOGIN_SUCCESS, RESET_PASSWORD, UPLOAD_FILE)
     * @param string|int|null $userId User ID associated with the action
     * @param array $details Additional contextual details
     */
    public static function log(string $action, $userId = null, array $details = []): void
    {
        $timestamp = date('Y-m-d H:i:s');
        $ip = service('request')->getIPAddress() ?? 'UNKNOWN';
        $userAgent = service('request')->getUserAgent()->getAgentString() ?? 'UNKNOWN';
        
        $entry = sprintf(
            "[%s] ACTION: %s | USER_ID: %s | IP: %s | DETAILS: %s | UA: %s",
            $timestamp,
            strtoupper($action),
            $userId ?? 'GUEST',
            $ip,
            json_encode($details, JSON_UNESCAPED_SLASHES),
            $userAgent
        );

        // Write to dedicated audit log file
        $logPath = WRITEPATH . 'logs/audit-' . date('Y-m-d') . '.log';
        @file_put_contents($logPath, $entry . PHP_EOL, FILE_APPEND | LOCK_EX);

        // Also output to standard CI log for error level events
        if (str_contains($action, 'FAILED') || str_contains($action, 'DELETE') || str_contains($action, 'RESET')) {
            log_message('notice', "AUDIT: " . $entry);
        }
    }
}
