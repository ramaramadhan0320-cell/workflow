<?php

namespace App\Controllers;

class Integration extends BaseController
{
    public function index()
    {
        if (!session()->get('isLoggedIn')) {
            return redirect()->to('/');
        }

        // Get current user untuk check role
        $userModel = new \App\Models\UserModel();
        $userId = session()->get('id');
        $data['user'] = $userModel->find($userId);
        $data['username'] = session()->get('username');

        return view('integration', $data);
    }

    /**
     * Handle CORS preflight OPTIONS request dari browser webcam scanner.
     * Browser mengirim OPTIONS sebelum POST (CORS preflight).
     * Tanpa ini, browser akan gagal dan tidak pernah mengirim POST.
     */
    public function optionsPreflight()
    {
        return $this->response
            ->setStatusCode(200)
            ->setHeader('Access-Control-Allow-Origin', '*')
            ->setHeader('Access-Control-Allow-Methods', 'POST, GET, OPTIONS')
            ->setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With')
            ->setHeader('Access-Control-Max-Age', '86400')
            ->setBody('');
    }

    public function processAbsensi()

    {
        // Allow IoT device scanner requests without requiring web browser session cookie
        $uriPath = $this->request->getUri()->getPath();
        $isIotRequest = (strpos($uriPath, 'api/iot') !== false) || (strpos($uriPath, 'process-scan') !== false);
        if (!$isIotRequest && !session()->get('isLoggedIn')) {
            return $this->response->setJSON(['status' => 'error', 'success' => false, 'message' => 'Not logged in']);
        }

        if (strtolower($this->request->getMethod()) !== 'post' && strtolower($this->request->getMethod()) !== 'get') {
            return $this->response->setJSON(['success' => false, 'message' => 'Invalid method']);
        }

        // Safely extract input payload without throwing CodeIgniter HTTPException on non-JSON input
        $json = null;
        try {
            $json = $this->request->getJSON(true);
        } catch (\Throwable $e) {
            $json = null;
        }

        $post = $this->request->getPost() ?: [];
        $get  = $this->request->getGet() ?: [];

        $qrData = '';
        if (is_array($json) && !empty($json)) {
            $qrData = $json['qr_data'] ?? $json['data'] ?? $json['qr'] ?? $json['code'] ?? $json['payload'] ?? '';
        }
        if (empty($qrData) && !empty($post)) {
            $qrData = $post['qr_data'] ?? $post['data'] ?? $post['qr'] ?? $post['code'] ?? $post['payload'] ?? '';
        }
        if (empty($qrData) && !empty($get)) {
            $qrData = $get['qr_data'] ?? $get['data'] ?? $get['qr'] ?? $get['code'] ?? $get['payload'] ?? '';
        }
        if (empty($qrData)) {
            $rawBody = trim((string)$this->request->getBody());
            if (!empty($rawBody)) {
                if (strpos($rawBody, '{') !== false) {
                    $jsonBody = json_decode($rawBody, true);
                    if (is_array($jsonBody)) {
                        $qrData = $jsonBody['qr_data'] ?? $jsonBody['data'] ?? $jsonBody['qr'] ?? $jsonBody['code'] ?? '';
                    }
                }
                if (empty($qrData)) {
                    $qrData = $rawBody;
                }
            }
        }

        $deviceIp = is_array($json) ? ($json['device_ip'] ?? '') : '';
        if (empty($deviceIp)) {
            $deviceIp = $post['device_ip'] ?? $get['device_ip'] ?? $this->request->getIPAddress();
        }

        if (empty($qrData)) {
            return $this->response->setJSON(['success' => false, 'message' => 'QR data is required']);
        }

        try {
            // Parse QR data (supports encrypted Base64 JSON, raw JSON, USER_ID:TIMESTAMP:HMAC, USER_ID|TIMESTAMP|LOCATION, or plain USER_ID)
            $parsedUserId = null;

            // 1. Check if encrypted Base64 string
            if (!is_numeric($qrData) && strpos($qrData, ':') === false && strpos($qrData, '|') === false && strpos($qrData, '{') === false) {
                try {
                    $encrypter = \Config\Services::encrypter();
                    $decoded = base64_decode($qrData, true);
                    if ($decoded !== false) {
                        $decrypted = $encrypter->decrypt($decoded);
                        $jsonPayload = json_decode($decrypted, true);
                        if (is_array($jsonPayload)) {
                            $parsedUserId = $jsonPayload['id_user'] ?? $jsonPayload['user_id'] ?? $jsonPayload['id'] ?? null;
                        }
                    }
                } catch (\Throwable $e) {
                    // Not encrypted payload
                }
            }

            // 2. Check if raw JSON string
            if (!$parsedUserId && strpos($qrData, '{') !== false) {
                $jsonPayload = json_decode($qrData, true);
                if (is_array($jsonPayload)) {
                    $parsedUserId = $jsonPayload['id_user'] ?? $jsonPayload['user_id'] ?? $jsonPayload['id'] ?? null;
                }
            }

            // 3. Check if delimited string (e.g. 15:timestamp:hmac or 15|timestamp|loc)
            if (!$parsedUserId) {
                $delimiter = (strpos($qrData, ':') !== false) ? ':' : '|';
                $qrParts = explode($delimiter, trim($qrData));
                if (isset($qrParts[0]) && is_numeric(trim($qrParts[0]))) {
                    $parsedUserId = trim($qrParts[0]);
                }
            }

            // 4. Plain numeric string fallback
            if (!$parsedUserId && is_numeric(trim($qrData))) {
                $parsedUserId = trim($qrData);
            }

            // STRICT VALIDATION: Must be numeric and > 0
            if (empty($parsedUserId) || !is_numeric($parsedUserId) || (int)$parsedUserId <= 0) {
                return $this->response->setJSON(['status' => 'error', 'success' => false, 'message' => 'Format QR Code tidak valid atau ID User tidak ditemukan.']);
            }

            $userId = (int)$parsedUserId;

            // Get user data
            $userModel = new \App\Models\UserModel();
            $user = $userModel->find($userId);

            if (!$user) {
                return $this->response->setJSON(['status' => 'error', 'success' => false, 'message' => 'User not found']);
            }

            // ============================================================
            // LOGIKA ABSENSI IDEMPOTEN:
            // - IoT selalu bisa scan kapan saja tanpa ditolak
            // - Jika sudah ada record hari ini → tetap sukses, gunakan waktu pertama
            // - Jika belum ada record → insert baru
            // - Backend mengambil data yang PALING AWAL pada hari yang sama
            // ============================================================
            $iotAttendanceModel = new \App\Models\IotAttendanceModel();
            $today = date('Y-m-d');

            // Cek record absensi pertama hari ini
            $existing = $iotAttendanceModel
                ->where('user_id', $userId)
                ->where('status', 'masuk')
                ->where('DATE(scan_time)', $today)
                ->orderBy('scan_time', 'ASC')
                ->first();

            if ($existing) {
                // Sudah ada record → kembalikan data pertama, tidak insert duplikat
                $firstScanTime = date('H:i', strtotime($existing['scan_time']));
                $firstScanFull = date('d/m/Y H:i', strtotime($existing['scan_time']));

                // Tetap log scan baru di iot_attendance agar riwayat lengkap
                $iotAttendanceModel->insert([
                    'user_id'    => $userId,
                    'status'     => 'masuk',
                    'scan_time'  => date('Y-m-d H:i:s'),
                    'device_id'  => $deviceIp ?: 'STB_OpenWrt',
                    'qr_content' => $qrData,
                    'is_valid'   => 1
                ]);

                // Sync ke kehadiran — juga dilakukan di sini
                // (user mungkin hapus data kehadiran untuk testing, harus tetap tercatat)
                $kehadiranModel = new \App\Models\KehadiranModel();
                $kehadiranExists = $kehadiranModel
                    ->where('user_id', $userId)
                    ->where('tanggal', $today)
                    ->first();

                if (!$kehadiranExists) {
                    $kehadiranModel->insert([
                        'user_id' => $userId,
                        'tanggal' => $today,
                        'status'  => 'hadir',
                    ]);
                }

                return $this->response->setJSON([
                    'status'       => 'success',
                    'success'      => true,
                    'user'         => $user['username'],
                    'first_scan'   => $firstScanTime,
                    'message'      => "Absensi {$user['username']} tercatat. Waktu masuk pertama: {$firstScanFull}"
                ]);
            }


            // Insert absensi baru (pertama kali hari ini)
            $data = [
                'user_id'    => $userId,
                'status'     => 'masuk',
                'scan_time'  => date('Y-m-d H:i:s'),
                'device_id'  => $deviceIp ?: 'STB_OpenWrt',
                'qr_content' => $qrData,
                'is_valid'   => 1
            ];

            if ($iotAttendanceModel->insert($data)) {
                // Sync ke tabel kehadiran agar tampil di halaman /absensi
                // kehadiran.status = enum('hadir','sakit','alfa')
                // kehadiran.tanggal = DATE column
                $kehadiranModel = new \App\Models\KehadiranModel();
                $kehadiranExists = $kehadiranModel
                    ->where('user_id', $userId)
                    ->where('tanggal', $today)
                    ->first();

                if (!$kehadiranExists) {
                    $kehadiranModel->insert([
                        'user_id' => $userId,
                        'tanggal' => $today,
                        'status'  => 'hadir',
                    ]);
                }

                return $this->response->setJSON([
                    'status'  => 'success',
                    'success' => true,
                    'user'    => $user['username'],
                    'message' => "Absensi IoT berhasil untuk {$user['username']} pada " . date('d/m/Y H:i')
                ]);
            } else {
                return $this->response->setJSON(['status' => 'error', 'success' => false, 'message' => 'Failed to save IoT absensi']);
            }

        } catch (\Exception $e) {
            log_message('error', 'Absensi processing error: ' . $e->getMessage());
            return $this->response->setJSON(['success' => false, 'message' => 'Server error']);
        }
    }

    /**
     * Get all IoT devices
     */
    public function getDevices()
    {
        if (!session()->get('isLoggedIn')) {
            return $this->response->setJSON(['success' => false, 'message' => 'Not logged in']);
        }

        $iotDeviceModel = new \App\Models\IotDeviceModel();
        $devices = $iotDeviceModel->getAllDevices();

        $devices = array_map(function ($device) use ($iotDeviceModel) {
            $device['stream_url'] = $iotDeviceModel->getStreamUrl($device['id']);
            $device['page_url'] = $iotDeviceModel->getDevicePageUrl($device['id']);
            return $device;
        }, $devices);

        return $this->response->setJSON([
            'success' => true,
            'data' => $devices,
            'count' => count($devices)
        ]);
    }

    /**
     * Add new IoT device
     */
    public function addDevice()
    {
        if (!session()->get('isLoggedIn')) {
            return $this->response->setJSON(['success' => false, 'message' => 'Not logged in']);
        }

        if (strtolower($this->request->getMethod()) !== 'post') {
            return $this->response->setJSON(['success' => false, 'message' => 'Invalid method']);
        }

        $json = $this->request->getJSON(true) ?: $this->request->getPost();
        $deviceIp = $json['device_ip'] ?? '';
        $deviceName = $json['device_name'] ?? 'IoT Device';
        $devicePort = !empty($json['device_port']) ? intval($json['device_port']) : 80;
        $streamPath = trim($json['stream_path'] ?? '/stream');
        $location = $json['location'] ?? 'Unknown';

        if ($streamPath === '') {
            $streamPath = '/stream';
        }
        if ($streamPath[0] !== '/') {
            $streamPath = '/' . $streamPath;
        }

        if (empty($deviceIp)) {
            return $this->response->setJSON(['success' => false, 'message' => 'Device IP is required']);
        }

        try {
            $iotDeviceModel = new \App\Models\IotDeviceModel();

            // Check if device already exists on same IP and port
            $existing = $iotDeviceModel->getDeviceByIpPort($deviceIp, $devicePort);
            if ($existing) {
                return $this->response->setJSON([
                    'success' => false,
                    'message' => 'Device dengan IP dan port ini sudah terdaftar'
                ]);
            }

            // Check if device is reachable
            $isReachable = $iotDeviceModel->checkDeviceStatus($deviceIp, $devicePort);
            $status = $isReachable ? 'online' : 'offline';

            // Insert device
            $deviceData = [
                'device_name' => $deviceName,
                'device_ip' => $deviceIp,
                'device_port' => $devicePort,
                'stream_path' => $streamPath,
                'status' => $status,
                'location' => $location,
                'last_seen' => date('Y-m-d H:i:s')
            ];

            if ($iotDeviceModel->insert($deviceData)) {
                return $this->response->setJSON([
                    'success' => true,
                    'message' => 'Device added successfully',
                    'status' => $status,
                    'device' => $iotDeviceModel->getDeviceByIp($deviceIp)
                ]);
            } else {
                return $this->response->setJSON([
                    'success' => false,
                    'message' => 'Failed to add device'
                ]);
            }

        } catch (\Exception $e) {
            log_message('error', 'Add device error: ' . $e->getMessage());
            return $this->response->setJSON(['success' => false, 'message' => 'Server error']);
        }
    }

    /**
     * Remove IoT device
     */
    public function removeDevice()
    {
        if (!session()->get('isLoggedIn')) {
            return $this->response->setJSON(['success' => false, 'message' => 'Not logged in']);
        }

        if (strtolower($this->request->getMethod()) !== 'post') {
            return $this->response->setJSON(['success' => false, 'message' => 'Invalid method']);
        }

        $json = $this->request->getJSON(true) ?: $this->request->getPost();
        $deviceId = $json['device_id'] ?? '';

        if (empty($deviceId)) {
            return $this->response->setJSON(['success' => false, 'message' => 'Device ID is required']);
        }

        try {
            $iotDeviceModel = new \App\Models\IotDeviceModel();
            $device = $iotDeviceModel->find($deviceId);

            if (!$device) {
                return $this->response->setJSON(['success' => false, 'message' => 'Device not found']);
            }

            if ($iotDeviceModel->removeDevice($deviceId)) {
                return $this->response->setJSON([
                    'success' => true,
                    'message' => 'Device removed successfully'
                ]);
            } else {
                return $this->response->setJSON(['success' => false, 'message' => 'Failed to remove device']);
            }

        } catch (\Exception $e) {
            log_message('error', 'Remove device error: ' . $e->getMessage());
            return $this->response->setJSON(['success' => false, 'message' => 'Server error']);
        }
    }

    /**
     * Check device status
     */
    public function checkDeviceStatus()
    {
        if (!session()->get('isLoggedIn')) {
            return $this->response->setJSON(['success' => false, 'message' => 'Not logged in']);
        }

        if (strtolower($this->request->getMethod()) !== 'post') {
            return $this->response->setJSON(['success' => false, 'message' => 'Invalid method']);
        }

        $json = $this->request->getJSON(true) ?: $this->request->getPost();
        $deviceId = $json['device_id'] ?? '';

        if (empty($deviceId)) {
            return $this->response->setJSON(['success' => false, 'message' => 'Device ID is required']);
        }

        try {
            $iotDeviceModel = new \App\Models\IotDeviceModel();
            $device = $iotDeviceModel->find($deviceId);

            if (!$device) {
                return $this->response->setJSON(['success' => false, 'message' => 'Device not found']);
            }

            // Check if device is reachable
            $isOnline = $iotDeviceModel->checkDeviceStatus($device['device_ip'], $device['device_port']);
            $status = $isOnline ? 'online' : 'offline';

            // Update device status
            $iotDeviceModel->updateDeviceStatus($deviceId, $status);

            return $this->response->setJSON([
                'success' => true,
                'status' => $status,
                'device' => $iotDeviceModel->find($deviceId)
            ]);

        } catch (\Exception $e) {
            log_message('error', 'Check device status error: ' . $e->getMessage());
            return $this->response->setJSON(['success' => false, 'message' => 'Server error']);
        }
    }

    /**
     * Get dashboard summary
     */
    public function getSummary()
    {
        if (!session()->get('isLoggedIn')) {
            return $this->response->setJSON(['success' => false, 'message' => 'Not logged in']);
        }

        try {
            $iotDeviceModel = new \App\Models\IotDeviceModel();
            $iotAttendanceModel = new \App\Models\IotAttendanceModel();

            $devices = $iotDeviceModel->getAllDevices();
            $totalDevices = count($devices);
            $onlineDevices = count(array_filter($devices, function($device) {
                return $device['status'] === 'online';
            }));

            $todayAttendance = $iotAttendanceModel->where('DATE(scan_time)', date('Y-m-d'))->countAllResults();

            return $this->response->setJSON([
                'success' => true,
                'data' => [
                    'total_devices' => $totalDevices,
                    'online_devices' => $onlineDevices,
                    'today_attendance' => $todayAttendance
                ]
            ]);

        } catch (\Exception $e) {
            log_message('error', 'Get summary error: ' . $e->getMessage());
            return $this->response->setJSON(['success' => false, 'message' => 'Server error']);
        }
    }

    /**
     * Get recent activities
     */
    public function getRecentActivities()
    {
        if (!session()->get('isLoggedIn')) {
            return $this->response->setJSON(['success' => false, 'message' => 'Not logged in']);
        }

        try {
            $iotAttendanceModel = new \App\Models\IotAttendanceModel();
            $iotDeviceModel = new \App\Models\IotDeviceModel();

            // Get recent attendance activities
            $recentAttendance = $iotAttendanceModel->select('iot_attendance.*, users.username, iot_devices.device_name')
                ->join('users', 'users.id = iot_attendance.user_id')
                ->join('iot_devices', 'iot_devices.id = iot_attendance.device_id', 'left')
                ->orderBy('scan_time', 'DESC')
                ->limit(10)
                ->find();

            $activities = [];

            foreach ($recentAttendance as $attendance) {
                $activities[] = [
                    'type' => 'attendance',
                    'message' => "Absensi IoT: {$attendance['username']} - " . ucfirst($attendance['status']),
                    'time' => $attendance['scan_time'],
                    'device' => $attendance['device_name'] ?: 'Unknown Device',
                    'color' => 'green'
                ];
            }

            // Get recent device activities (connections, disconnections)
            $recentDevices = $iotDeviceModel->orderBy('updated_at', 'DESC')->limit(5)->find();

            foreach ($recentDevices as $device) {
                if ($device['status'] === 'online') {
                    $activities[] = [
                        'type' => 'device',
                        'message' => "Device connected: {$device['device_name']}",
                        'time' => $device['last_seen'],
                        'device' => $device['device_ip'] . ':' . $device['device_port'],
                        'color' => 'blue'
                    ];
                }
            }

            // Sort activities by time
            usort($activities, function($a, $b) {
                return strtotime($b['time']) - strtotime($a['time']);
            });

            // Take only first 10
            $activities = array_slice($activities, 0, 10);

            return $this->response->setJSON([
                'success' => true,
                'data' => $activities
            ]);

        } catch (\Exception $e) {
            log_message('error', 'Get recent activities error: ' . $e->getMessage());
            return $this->response->setJSON(['success' => false, 'message' => 'Server error']);
        }
    }

    /**
     * Refresh all device status - Check connectivity and update database
     */
    public function refreshAllDeviceStatus()
    {
        if (!session()->get('isLoggedIn')) {
            return $this->response->setJSON(['success' => false, 'message' => 'Not logged in']);
        }

        try {
            $iotDeviceModel = new \App\Models\IotDeviceModel();
            $devices = $iotDeviceModel->getAllDevices();
            
            $updates = [
                'online' => 0,
                'offline' => 0,
                'checked' => 0
            ];

            foreach ($devices as $device) {
                // Check if device is reachable
                $isOnline = $iotDeviceModel->checkDeviceStatus($device['device_ip'], $device['device_port']);
                $newStatus = $isOnline ? 'online' : 'offline';
                
                // Update device status in database
                $iotDeviceModel->updateDeviceStatus($device['id'], $newStatus);
                
                // Count statistics
                $updates['checked']++;
                if ($newStatus === 'online') {
                    $updates['online']++;
                } else {
                    $updates['offline']++;
                }
            }

            return $this->response->setJSON([
                'success' => true,
                'message' => 'All device status refreshed',
                'data' => $updates
            ]);

        } catch (\Exception $e) {
            log_message('error', 'Refresh device status error: ' . $e->getMessage());
            return $this->response->setJSON(['success' => false, 'message' => 'Server error']);
        }
    }
}
