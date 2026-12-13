<?php

if (!function_exists('nextcloud_normalize_value')) {
    function nextcloud_normalize_value(string $value): string
    {
        return trim(trim($value), "\"' \t\n\r\0\x0B");
    }
}

if (!function_exists('nextcloud_credentials')) {
    function nextcloud_credentials(): array
    {
        $baseUrl = nextcloud_normalize_value(env('nextcloud.url', ''));
        $baseUrl = rtrim($baseUrl, '/');
        if (empty($baseUrl)) {
            $baseUrl = 'http://192.168.100.20:8080';
        }

        $username = nextcloud_normalize_value(env('nextcloud.username', ''));
        $password = nextcloud_normalize_value(env('nextcloud.password', ''));

        if (empty($username)) {
            $username = 'masterraden';
        }

        if (empty($password)) {
            $password = 'masterraden';
        }

        return [
            'base_url' => $baseUrl,
            'username' => $username,
            'password' => $password,
            'ssl_verify' => (bool) env('nextcloud.ssl_verify', false),
        ];
    }
}

if (!function_exists('nextcloud_build_url')) {
    function nextcloud_build_url(string $folderPath, string $filename): string
    {
        $credentials = nextcloud_credentials();
        $segments = array_filter(explode('/', trim($folderPath, '/')), static fn ($segment) => $segment !== '');
        $segments[] = $filename;

        $encodedSegments = array_map(static fn ($segment) => rawurlencode($segment), $segments);
        $encodedUser = rawurlencode($credentials['username']);

        return $credentials['base_url'] . '/remote.php/dav/files/' . $encodedUser . '/' . implode('/', $encodedSegments);
    }
}

if (!function_exists('nextcloud_upload_file')) {
    function nextcloud_upload_file(string $sourcePath, string $folderPath, string $filename, ?string $contentType = null): array
    {
        if (!is_file($sourcePath)) {
            return [
                'success' => false,
                'http_code' => 0,
                'message' => 'File source tidak ditemukan',
            ];
        }

        $credentials = nextcloud_credentials();
        $url = nextcloud_build_url($folderPath, $filename);

        $handle = fopen($sourcePath, 'rb');
        if ($handle === false) {
            return [
                'success' => false,
                'http_code' => 0,
                'message' => 'Gagal membuka file untuk upload',
            ];
        }

        $ch = curl_init($url);
        curl_setopt($ch, CURLOPT_USERPWD, $credentials['username'] . ':' . $credentials['password']);
        curl_setopt($ch, CURLOPT_PUT, true);
        curl_setopt($ch, CURLOPT_INFILE, $handle);
        curl_setopt($ch, CURLOPT_INFILESIZE, filesize($sourcePath));
        curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
        curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, $credentials['ssl_verify']);
        curl_setopt($ch, CURLOPT_SSL_VERIFYHOST, $credentials['ssl_verify'] ? 2 : 0);
        curl_setopt($ch, CURLOPT_TIMEOUT, 60);

        if (!empty($contentType)) {
            curl_setopt($ch, CURLOPT_HTTPHEADER, ['Content-Type: ' . $contentType]);
        }

        $response = curl_exec($ch);
        $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $curlError = curl_error($ch);
        curl_close($ch);
        fclose($handle);

        return [
            'success' => $httpCode >= 200 && $httpCode < 300,
            'http_code' => $httpCode,
            'curl_error' => $curlError,
            'response' => $response,
            'url' => $url,
        ];
    }
}

if (!function_exists('nextcloud_download_file')) {
    function nextcloud_download_file(string $folderPath, string $filename): array
    {
        $credentials = nextcloud_credentials();
        $url = nextcloud_build_url($folderPath, $filename);

        $ch = curl_init($url);
        curl_setopt($ch, CURLOPT_USERPWD, $credentials['username'] . ':' . $credentials['password']);
        curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
        curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, $credentials['ssl_verify']);
        curl_setopt($ch, CURLOPT_SSL_VERIFYHOST, $credentials['ssl_verify'] ? 2 : 0);
        curl_setopt($ch, CURLOPT_CONNECTTIMEOUT, 5);
        curl_setopt($ch, CURLOPT_TIMEOUT, 20);

        $response = curl_exec($ch);
        $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $contentType = curl_getinfo($ch, CURLINFO_CONTENT_TYPE);
        curl_close($ch);

        return [
            'success' => $httpCode === 200,
            'http_code' => $httpCode,
            'content_type' => $contentType,
            'data' => $response,
        ];
    }
}

if (!function_exists('nextcloud_delete_file')) {
    function nextcloud_delete_file(string $folderPath, string $filename): array
    {
        $credentials = nextcloud_credentials();
        $url = nextcloud_build_url($folderPath, $filename);

        $ch = curl_init($url);
        curl_setopt($ch, CURLOPT_USERPWD, $credentials['username'] . ':' . $credentials['password']);
        curl_setopt($ch, CURLOPT_CUSTOMREQUEST, 'DELETE');
        curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
        curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, $credentials['ssl_verify']);
        curl_setopt($ch, CURLOPT_SSL_VERIFYHOST, $credentials['ssl_verify'] ? 2 : 0);
        curl_setopt($ch, CURLOPT_TIMEOUT, 20);

        $response = curl_exec($ch);
        $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);

        return [
            'success' => $httpCode >= 200 && $httpCode < 300,
            'http_code' => $httpCode,
            'response' => $response,
        ];
    }
}

if (!function_exists('save_local_upload_copy')) {
    function save_local_upload_copy(string $sourcePath, string $relativeDir, string $filename): string
    {
        $baseDir = WRITEPATH . 'uploads/' . trim($relativeDir, '/');
        if (!is_dir($baseDir)) {
            mkdir($baseDir, 0755, true);
        }

        $destinationPath = $baseDir . '/' . basename($filename);
        copy($sourcePath, $destinationPath);

        return $destinationPath;
    }
}

if (!function_exists('get_local_upload_path')) {
    function get_local_upload_path(string $relativeDir, string $filename): string
    {
        return WRITEPATH . 'uploads/' . trim($relativeDir, '/') . '/' . basename($filename);
    }
}

if (!function_exists('save_local_upload_bytes')) {
    function save_local_upload_bytes(string $content, string $relativeDir, string $filename): string
    {
        $baseDir = WRITEPATH . 'uploads/' . trim($relativeDir, '/');
        if (!is_dir($baseDir)) {
            mkdir($baseDir, 0755, true);
        }

        $destinationPath = $baseDir . '/' . basename($filename);
        file_put_contents($destinationPath, $content);

        return $destinationPath;
    }
}
