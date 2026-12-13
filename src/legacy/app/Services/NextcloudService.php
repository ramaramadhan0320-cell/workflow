<?php

namespace App\Services;

/**
 * Centralized Service for Nextcloud WebDAV File Operations
 * Eliminates duplicate WebDAV logic across controllers.
 */
class NextcloudService
{
    private string $url;
    private string $username;
    private string $password;
    private bool $sslVerify;

    public function __construct()
    {
        $this->url = $this->normalizeValue(env('nextcloud.url', ''));
        $this->url = rtrim($this->url, '/');
        $this->username = $this->normalizeValue(env('nextcloud.username', ''));
        $this->password = $this->normalizeValue(env('nextcloud.password', ''));
        $this->sslVerify = (bool) env('nextcloud.ssl_verify', false);
    }

    private function normalizeValue(string $value): string
    {
        return trim(trim($value), "\"' \t\n\r\0\x0B");
    }

    /**
     * Check if Nextcloud configuration is complete
     */
    public function isConfigured(): bool
    {
        return !empty($this->url) && !empty($this->username) && !empty($this->password);
    }

    /**
     * Get base DAV URL for current user
     */
    private function encodeSubpath(string $subpath): string
    {
        $subpath = str_replace('\\', '/', trim($subpath, '/'));
        $subpath = rawurldecode($subpath);

        $segments = array_filter(explode('/', $subpath), static fn($segment) => $segment !== '');
        $encodedSegments = array_map(static fn($segment) => rawurlencode($segment), $segments);

        return implode('/', $encodedSegments);
    }

    public function getDavUrl(string $subpath = ''): string
    {
        $path = sprintf('/remote.php/dav/files/%s', rawurlencode($this->username));
        $encodedSubpath = $this->encodeSubpath($subpath);

        if ($encodedSubpath !== '') {
            $path .= '/' . $encodedSubpath;
        }

        return $this->url . $path;
    }

    /**
     * Perform HTTP WebDAV request using cURL
     */
    public function request(string $method, string $targetUrl, string $body = '', array $headers = []): array
    {
        if (!$this->isConfigured()) {
            return ['status' => 500, 'message' => 'Nextcloud credentials not configured in environment'];
        }

        $targetUrl = trim($targetUrl);
        $ch = curl_init($targetUrl);
        curl_setopt($ch, CURLOPT_CUSTOMREQUEST, strtoupper($method));
        curl_setopt($ch, CURLOPT_USERPWD, $this->username . ':' . $this->password);
        curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
        curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, $this->sslVerify);
        curl_setopt($ch, CURLOPT_SSL_VERIFYHOST, $this->sslVerify ? 2 : 0);
        curl_setopt($ch, CURLOPT_TIMEOUT, 30);

        if (!empty($body)) {
            curl_setopt($ch, CURLOPT_POSTFIELDS, $body);
        }

        $reqHeaders = array_merge(['User-Agent: CodeIgniter4-Nextcloud-Client'], $headers);
        curl_setopt($ch, CURLOPT_HTTPHEADER, $reqHeaders);

        $response = curl_exec($ch);
        $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $error = curl_error($ch);
        $effectiveUrl = curl_getinfo($ch, CURLINFO_EFFECTIVE_URL);
        curl_close($ch);

        if ($error) {
            log_message('error', "Nextcloud cURL Error: {$error} - URL: {$effectiveUrl}");
            return ['status' => 500, 'message' => "Nextcloud connection error: {$error}", 'url' => $effectiveUrl];
        }

        return ['status' => $httpCode, 'response' => $response, 'url' => $effectiveUrl];
    }

    /**
     * Upload raw file contents to Nextcloud DAV path
     */
    public function uploadFile(string $subpath, string $contents, string $mimeType = 'application/octet-stream'): array
    {
        $targetUrl = $this->getDavUrl($subpath);
        return $this->request('PUT', $targetUrl, $contents, ["Content-Type: {$mimeType}"]);
    }

    /**
     * Delete file from Nextcloud DAV path
     */
    public function deleteFile(string $subpath): array
    {
        $targetUrl = $this->getDavUrl($subpath);
        return $this->request('DELETE', $targetUrl);
    }
}
