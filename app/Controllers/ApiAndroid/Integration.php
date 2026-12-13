<?php

namespace App\Controllers\ApiAndroid;

use CodeIgniter\RESTful\ResourceController;
use App\Models\IotDeviceModel;
use App\Models\IotAttendanceModel;
use App\Models\UserModel;
use App\Models\KehadiranModel;

class Integration extends ResourceController
{
    protected $format = 'json';

    public function getSummary()
    {
        try {
            $iotDeviceModel = new IotDeviceModel();
            $iotAttendanceModel = new IotAttendanceModel();

            $devices = $iotDeviceModel->findAll();
            $totalDevices = count($devices);
            $onlineDevices = count(array_filter($devices, function($device) {
                return $device['status'] === 'online';
            }));

            $todayAttendance = $iotAttendanceModel->where('DATE(scan_time)', date('Y-m-d'))->countAllResults();

            return $this->respond([
                'status' => 200,
                'data' => [
                    'total_devices' => $totalDevices,
                    'online_devices' => $onlineDevices,
                    'today_attendance' => $todayAttendance
                ]
            ]);
        } catch (\Exception $e) {
            log_message('error', 'Integration error: ' . $e->getMessage());
            return $this->respond(['status' => 500, 'message' => 'Terjadi kesalahan internal server'], 500);
        }
    }

    public function getDevices()
    {
        try {
            $iotDeviceModel = new IotDeviceModel();
            $devices = $iotDeviceModel->findAll();

            $formattedDevices = array_map(function ($device) use ($iotDeviceModel) {
                $device['stream_url'] = "http://{$device['device_ip']}:{$device['device_port']}{$device['stream_path']}";
                return $device;
            }, $devices);

            return $this->respond([
                'status' => 200,
                'data' => $formattedDevices
            ]);
        } catch (\Exception $e) {
            log_message('error', 'Integration error: ' . $e->getMessage());
            return $this->respond(['status' => 500, 'message' => 'Terjadi kesalahan internal server'], 500);
        }
    }

    public function addDevice()
    {
        try {
            $deviceIp = $this->request->getVar('device_ip');
            $deviceName = $this->request->getVar('device_name') ?: 'IoT Device';
            $devicePort = $this->request->getVar('device_port') ?: 80;
            $streamPath = $this->request->getVar('stream_path') ?: '/stream';
            $location = $this->request->getVar('location') ?: 'Unknown';

            if (!$deviceIp) {
                return $this->respond(['status' => 400, 'message' => 'Device IP is required'], 400);
            }

            $iotDeviceModel = new IotDeviceModel();
            
            // Check reachable
            $isOnline = $this->pingDevice($deviceIp, $devicePort);
            $status = $isOnline ? 'online' : 'offline';

            $data = [
                'device_name' => $deviceName,
                'device_ip' => $deviceIp,
                'device_port' => $devicePort,
                'stream_path' => $streamPath,
                'status' => $status,
                'location' => $location,
                'last_seen' => date('Y-m-d H:i:s')
            ];

            $userId = $this->request->userId ?? null;
            if (!$userId) return $this->respond(['status' => 401, 'message' => 'Unauthorized'], 401);

            if ($iotDeviceModel->insert($data)) {
                \App\Services\AuditLogger::log('IOT_ADD_DEVICE', $userId, ['device_name' => $deviceName, 'ip' => $deviceIp]);
                return $this->respond(['status' => 200, 'message' => 'Device added successfully', 'data' => $data]);
            }
            return $this->respond(['status' => 500, 'message' => 'Failed to save device'], 500);
        } catch (\Exception $e) {
            log_message('error', 'Integration error: ' . $e->getMessage());
            return $this->respond(['status' => 500, 'message' => 'Terjadi kesalahan internal server'], 500);
        }
    }

    public function removeDevice()
    {
        try {
            $userId = $this->request->userId ?? null;
            if (!$userId) return $this->respond(['status' => 401, 'message' => 'Unauthorized'], 401);

            $deviceId = $this->request->getVar('device_id');
            if (!$deviceId) return $this->respond(['status' => 400, 'message' => 'Device ID required'], 400);

            $iotDeviceModel = new IotDeviceModel();
            if ($iotDeviceModel->delete($deviceId)) {
                \App\Services\AuditLogger::log('IOT_REMOVE_DEVICE', $userId, ['device_id' => $deviceId]);
                return $this->respond(['status' => 200, 'message' => 'Device removed successfully']);
            }
            return $this->respond(['status' => 500, 'message' => 'Failed to remove device'], 500);
        } catch (\Exception $e) {
            log_message('error', 'Integration error: ' . $e->getMessage());
            return $this->respond(['status' => 500, 'message' => 'Terjadi kesalahan internal server'], 500);
        }
    }

    public function refreshDevices()
    {
        try {
            $iotDeviceModel = new IotDeviceModel();
            $devices = $iotDeviceModel->findAll();
            $stats = ['online' => 0, 'offline' => 0];

            foreach ($devices as $device) {
                $isOnline = $this->pingDevice($device['device_ip'], $device['device_port']);
                $status = $isOnline ? 'online' : 'offline';
                $iotDeviceModel->update($device['id'], [
                    'status' => $status,
                    'last_seen' => $isOnline ? date('Y-m-d H:i:s') : $device['last_seen']
                ]);
                $stats[$status]++;
            }

            return $this->respond(['status' => 200, 'message' => 'Refreshed successfully', 'data' => $stats]);
        } catch (\Exception $e) {
            log_message('error', 'Integration error: ' . $e->getMessage());
            return $this->respond(['status' => 500, 'message' => 'Terjadi kesalahan internal server'], 500);
        }
    }

    public function getRecentActivities()
    {
        try {
            $iotAttendanceModel = new IotAttendanceModel();
            $recentAttendance = $iotAttendanceModel->select('iot_attendance.*, users.username, iot_devices.device_name')
                ->join('users', 'users.id = iot_attendance.user_id')
                ->join('iot_devices', 'iot_devices.id = iot_attendance.device_id', 'left')
                ->orderBy('scan_time', 'DESC')
                ->limit(15)
                ->find();

            return $this->respond(['status' => 200, 'data' => $recentAttendance]);
        } catch (\Exception $e) {
            log_message('error', 'Integration error: ' . $e->getMessage());
            return $this->respond(['status' => 500, 'message' => 'Terjadi kesalahan internal server'], 500);
        }
    }

    /**
     * Endpoint untuk IoT Device mengirimkan Heartbeat (Pesan Hidup)
     * URL: /api-android/integration/heartbeat
     */
    public function heartbeat()
    {
        try {
            $deviceIp = $this->request->getVar('device_ip');
            
            if (!$deviceIp) {
                return $this->respond(['status' => 400, 'message' => 'Device IP required'], 400);
            }

            $iotDeviceModel = new IotDeviceModel();
            $device = $iotDeviceModel->where('device_ip', $deviceIp)->first();

            if (!$device) {
                return $this->respond(['status' => 404, 'message' => 'Device not registered'], 404);
            }

            $iotDeviceModel->update($device['id'], [
                'status' => 'online',
                'last_seen' => date('Y-m-d H:i:s')
            ]);

            return $this->respond(['status' => 200, 'message' => 'Heartbeat received']);

        } catch (\Exception $e) {
            log_message('error', 'Integration error: ' . $e->getMessage());
            return $this->respond(['status' => 500, 'message' => 'Terjadi kesalahan internal server'], 500);
        }
    }

    /**
     * Endpoint untuk IoT Device mengirimkan data (Push Model)
     * URL: /api-android/integration/push
     */
    public function push()
    {
        try {
            $deviceIp = $this->request->getVar('device_ip');
            $qrData = $this->request->getVar('qr_data'); // Data mentah dari scanner (ID User)
            
            if (!$deviceIp || !$qrData) {
                return $this->respond(['status' => 400, 'message' => 'Missing device_ip or qr_data'], 400);
            }

            $iotDeviceModel = new IotDeviceModel();
            $device = $iotDeviceModel->where('device_ip', $deviceIp)->first();

            if (!$device) {
                return $this->respond(['status' => 404, 'message' => 'Device not registered'], 404);
            }

            // Update status device
            $iotDeviceModel->update($device['id'], [
                'status' => 'online',
                'last_seen' => date('Y-m-d H:i:s')
            ]);

            // Parse QR data to extract numeric User ID safely
            $parsedUserId = null;
            if (is_numeric(trim($qrData))) {
                $parsedUserId = trim($qrData);
            } else {
                $delimiter = (strpos($qrData, ':') !== false) ? ':' : '|';
                $qrParts = explode($delimiter, trim($qrData));
                if (isset($qrParts[0]) && is_numeric(trim($qrParts[0]))) {
                    $parsedUserId = trim($qrParts[0]);
                }
            }

            if (!$parsedUserId || !is_numeric($parsedUserId) || (int)$parsedUserId <= 0) {
                return $this->respond(['status' => 400, 'message' => 'Invalid QR Code user ID'], 400);
            }

            $userModel = new UserModel();
            $user = $userModel->find((int)$parsedUserId);

            if (!$user) {
                return $this->respond(['status' => 404, 'message' => 'User ID ' . $parsedUserId . ' not found'], 404);
            }

            // Simpan ke log aktivitas IoT
            $iotAttendanceModel = new IotAttendanceModel();
            $iotAttendanceModel->insert([
                'device_id' => $device['id'],
                'user_id' => $user['id'],
                'scan_time' => date('Y-m-d H:i:s'),
                'raw_data' => $qrData
            ]);

            // Simpan ke tabel kehadiran utama
            $kehadiranModel = new KehadiranModel();
            $kehadiranModel->insert([
                'user_id' => $user['id'],
                'status' => 'masuk',
                'keterangan' => 'Absensi IoT: ' . $device['device_name'],
                'tanggal' => date('Y-m-d'),
                'jam' => date('H:i:s')
            ]);

            return $this->respond([
                'status' => 200, 
                'message' => 'Attendance recorded: ' . $user['username'],
                'user' => $user['username']
            ]);

        } catch (\Exception $e) {
            log_message('error', 'Integration error: ' . $e->getMessage());
            return $this->respond(['status' => 500, 'message' => 'Terjadi kesalahan internal server'], 500);
        }
    }

    private function pingDevice($ip, $port)
    {
        $timeout = 2;
        $fp = @fsockopen($ip, $port, $errno, $errstr, $timeout);
        if ($fp) {
            fclose($fp);
            return true;
        }
        return false;
    }
}
