<?php

namespace App\Controllers;

use CodeIgniter\Controller;
use CodeIgniter\API\ResponseTrait;

class IotController extends Controller
{
    use ResponseTrait;

    public function receiveData()
    {
        try {
            // 1. Tangkap data Base64 dari IoT device (GET, POST, atau JSON)
            $raw_data = $this->request->getVar('data') ?: $this->request->getVar('qr_data');
            if (!$raw_data) {
                try {
                    $json = $this->request->getJSON(true);
                    $raw_data = $json['data'] ?? $json['qr_data'] ?? null;
                } catch (\Throwable $e) {
                    $raw_data = null;
                }
            }
            // Also check raw body
            if (!$raw_data) {
                $body = trim((string)$this->request->getBody());
                if (!empty($body)) {
                    if (strpos($body, '{') !== false) {
                        $jsonBody = json_decode($body, true);
                        if (is_array($jsonBody)) {
                            $raw_data = $jsonBody['data'] ?? $jsonBody['qr_data'] ?? null;
                        }
                    }
                    if (!$raw_data) {
                        $raw_data = $body;
                    }
                }
            }

            if (!$raw_data) {
                return $this->fail('Data parameter is required', 400);
            }

            // 2. Dekripsi Data (AES-256)
            $encrypter = \Config\Services::encrypter();
            $decrypted_json = null;

            try {
                $decoded = base64_decode($raw_data, true);
                if ($decoded !== false) {
                    $decrypted_json = $encrypter->decrypt($decoded);
                }
            } catch (\Throwable $e) {
                $decrypted_json = null;
            }

            $payload = $decrypted_json ? json_decode($decrypted_json, true) : json_decode($raw_data, true);

            $userId = is_array($payload) ? ($payload['id_user'] ?? $payload['user_id'] ?? $payload['id'] ?? null) : null;
            $username = is_array($payload) ? ($payload['username'] ?? null) : null;

            if (!$userId && !$username) {
                if (is_numeric(trim($raw_data))) {
                    $userId = (int)trim($raw_data);
                } else {
                    $delimiter = (strpos($raw_data, ':') !== false) ? ':' : '|';
                    $parts = explode($delimiter, trim($raw_data));
                    if (isset($parts[0]) && is_numeric(trim($parts[0]))) {
                        $userId = (int)trim($parts[0]);
                    }
                }
            }

            if (!$userId && !$username) {
                return $this->fail('Invalid payload structure', 400);
            }

            // 3. Ambil data User dari Database
            $db = \Config\Database::connect();
            $builder = $db->table('users');
            if ($userId) {
                $builder->where('id', $userId);
            } else {
                $builder->where('username', $username);
            }
            $user = $builder->get()->getRow();

            if (!$user) {
                return $this->fail('User not found', 404);
            }

            // 4. Verifikasi Password jika disertakan
            if (isset($payload['password']) && !empty($payload['password'])) {
                if (!password_verify($payload['password'], $user->password)) {
                    return $this->fail('Invalid credentials', 401);
                }
            }

            // ============================================================
            // LOGIKA ABSENSI IDEMPOTEN:
            // - IoT selalu bisa scan kapan saja tanpa ditolak
            // - Jika sudah ada record hari ini → tetap sukses, gunakan waktu pertama
            // - Selalu log setiap scan di iot_attendance sebagai riwayat
            // - Backend menjaga data PALING AWAL sebagai acuan waktu masuk
            // ============================================================
            $today = date('Y-m-d');

            // Ambil record pertama (paling awal) hari ini
            $existing = $db->table('iot_attendance')
                ->where('user_id', $user->id)
                ->where('status', 'masuk')
                ->where('DATE(scan_time)', $today)
                ->orderBy('scan_time', 'ASC')
                ->get()->getRow();

            // Selalu log scan baru (riwayat lengkap)
            $attendanceData = [
                'user_id'    => $user->id,
                'status'     => 'masuk',
                'scan_time'  => date('Y-m-d H:i:s'),
                'device_id'  => $this->request->getIPAddress(),
                'qr_content' => substr($raw_data, 0, 255),
                'is_valid'   => 1
            ];
            $db->table('iot_attendance')->insert($attendanceData);

            if ($existing) {
                // Sudah ada record sebelumnya → kembalikan waktu pertama
                $firstScanTime = date('H:i', strtotime($existing->scan_time));
                $firstScanFull = date('d/m/Y H:i', strtotime($existing->scan_time));

                return $this->respond([
                    'status'     => 'success',
                    'success'    => true,
                    'user'       => $user->username,
                    'first_scan' => $firstScanTime,
                    'message'    => "Absensi {$user->username} tercatat. Waktu masuk pertama: {$firstScanFull}",
                    'user_id'    => $user->id,
                    'timestamp'  => date('Y-m-d H:i:s')
                ]);
            }

            // Record pertama hari ini → sync ke kehadiran
            try {
                $kehadiranExists = $db->table('kehadiran')
                    ->where('user_id', $user->id)
                    ->where('tanggal', $today)
                    ->get()->getRow();

                if (!$kehadiranExists) {
                    $db->table('kehadiran')->insert([
                        'user_id' => $user->id,
                        'tanggal' => $today,
                        'status'  => 'hadir',
                    ]);
                }
            } catch (\Throwable $e) {
                log_message('warning', 'Kehadiran insert skipped: ' . $e->getMessage());
            }

            return $this->respond([
                'status'    => 'success',
                'success'   => true,
                'user'      => $user->username,
                'message'   => 'Absensi IoT berhasil untuk ' . $user->username . ' pada ' . date('d/m/Y H:i'),
                'user_id'   => $user->id,
                'timestamp' => date('Y-m-d H:i:s')
            ]);

        } catch (\Exception $e) {
            log_message('error', 'IoT API Error: ' . $e->getMessage());
            return $this->fail('Server error: ' . $e->getMessage(), 500);
        }
    }

    // Method untuk testing - generate QR code terenkripsi
    public function generateQr($userId = null)
    {
        if (!$userId) {
            return $this->fail('User ID is required', 400);
        }

        try {
            $db = \Config\Database::connect();
            $user = $db->table('users')->where('id', $userId)->get()->getRow();

            if (!$user) {
                return $this->fail('User not found', 404);
            }

            $tempPassword = bin2hex(random_bytes(8));
            $encrypter = \Config\Services::encrypter();

            $data = [
                "id_user"   => (string)$user->id,
                "username"  => $user->username,
                "password"  => $tempPassword
            ];

            $ciphertext = base64_encode($encrypter->encrypt(json_encode($data)));

            return $this->respond([
                'status'        => 'success',
                'qr_data'       => $ciphertext,
                'temp_password' => $tempPassword,
                'user'          => $user->username
            ]);

        } catch (\Exception $e) {
            log_message('error', 'QR Generation Error: ' . $e->getMessage());
            return $this->fail('Failed to generate QR code', 500);
        }
    }

    // Method untuk generate string terenkripsi untuk QR code
    public function generateString()
    {
        try {
            $userId   = session()->get('id') ?: session()->get('user_id');
            $username = session()->get('username');

            if (!$userId || !$username) {
                return $this->fail('User not authenticated', 401);
            }

            $encrypter = \Config\Services::encrypter();

            $data = [
                "id_user"   => $userId,
                "username"  => $username,
                "timestamp" => time()
            ];

            $ciphertext = base64_encode($encrypter->encrypt(json_encode($data)));

            return $this->respond([
                'status'           => 'success',
                'encrypted_string' => $ciphertext,
                'user'             => $data['username']
            ]);

        } catch (\Exception $e) {
            log_message('error', 'String Generation Error: ' . $e->getMessage());
            return $this->fail('Failed to generate encrypted string', 500);
        }
    }
}