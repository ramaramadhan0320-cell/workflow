<?php

namespace App\Controllers\ApiAndroid;

use CodeIgniter\RESTful\ResourceController;
use App\Models\UserModel;
use Lcobucci\JWT\Configuration;
use Lcobucci\JWT\Signer\Hmac\Sha256;
use Lcobucci\JWT\Signer\Key\InMemory;

class Auth extends ResourceController
{
    protected $format = 'json';

    public function login()
    {
        // Rate Limiting: max 5 login attempts per minute per IP
        $throttler = service('throttler');
        $ip = $this->request->getIPAddress();
        if ($throttler->check(md5($ip . '_login'), 5, MINUTE) === false) {
            return $this->respond([
                'status' => 429,
                'message' => 'Terlalu banyak percobaan login. Silakan coba lagi nanti.'
            ], 429);
        }

        $model = new UserModel();
        $input = $this->request->getJSON(true) ?? $this->request->getPost();

        $username = $input['username'] ?? null;
        $password = $input['password'] ?? null;

        if (!$username || !$password) {
            return $this->respond([
                'status' => 400,
                'message' => 'Username dan password wajib diisi'
            ], 400);
        }

        $user = $model->where('username', $username)->first();

        if ($user && password_verify($password, $user['password'])) {
            // Ensure secret_key exists for JWT binding
            if (empty($user['secret_key'])) {
                $newSecretKey = bin2hex(random_bytes(16));
                $model->update($user['id'], ['secret_key' => $newSecretKey]);
                $user['secret_key'] = $newSecretKey;
            }

            // Audit Trail
            \App\Services\AuditLogger::log('LOGIN_SUCCESS', $user['id'], ['username' => $username]);

            // Generate JWT Token
            $token = $this->issueJwt($user);
            $refreshToken = $this->issueRefreshToken($user);

            // Hilangkan field sensitive
            unset($user['password']);
            unset($user['secret_key']);

            return $this->respond([
                'status' => 200,
                'message' => 'Login berhasil',
                'token' => $token,
                'refresh_token' => $refreshToken,
                'user' => $user,
                'data' => $user
            ]);
        }

        \App\Services\AuditLogger::log('LOGIN_FAILED', null, ['username' => $username]);
        return $this->respond([
            'status' => 401,
            'message' => 'Username atau password salah'
        ], 401);
    }

    public function refresh()
    {
        // Rate Limiting: max 10 token refresh requests per minute per IP
        $throttler = service('throttler');
        $ip = $this->request->getIPAddress();
        if ($throttler->check(md5($ip . '_refresh'), 10, MINUTE) === false) {
            return $this->respond([
                'status' => 429,
                'message' => 'Terlalu banyak permintaan refresh token. Silakan coba lagi nanti.'
            ], 429);
        }

        // Get user from JWT filter (already validated)
        $userId = $this->request->userId ?? null;
        $user = $this->request->user ?? null;

        if (!$userId || !$user) {
            return $this->respond([
                'status' => 401,
                'message' => 'Invalid refresh request'
            ], 401);
        }

        // Issue new access token
        $token = $this->issueJwt($user);
        $refreshToken = $this->issueRefreshToken($user);

        return $this->respond([
            'status' => 200,
            'message' => 'Token refreshed',
            'token' => $token,
            'refresh_token' => $refreshToken,
            'token_type' => 'Bearer',
            'expires_in' => (int)(new \Config\JWT())->ttl,
        ]);
    }

    public function profile()
    {
        // User already attached by JWT filter
        $user = $this->request->user ?? null;

        if (!$user) {
            return $this->respond([
                'status' => 401,
                'message' => 'Unauthorized'
            ], 401);
        }

        unset($user['password']);
        unset($user['secret_key']);

        return $this->respond([
            'status' => 200,
            'message' => 'Profile retrieved successfully',
            'data' => $user
        ]);
    }

    public function updateProfile()
    {
        $userId = $this->request->userId ?? null;
        if (!$userId) return $this->respond(['status' => 401, 'message' => 'Unauthorized'], 401);

        $model = new UserModel();
        $data = [
            'alamat' => $this->request->getPost('alamat'),
            'tempat_lahir' => $this->request->getPost('tempat_lahir'),
            'tanggal_lahir' => $this->request->getPost('tanggal_lahir'),
            'pendidikan_terakhir' => $this->request->getPost('pendidikan_terakhir'),
            'tahun_mulai_bekerja' => $this->request->getPost('tahun_mulai_bekerja'),
            'email' => $this->request->getPost('email'),
        ];

        // Filter null values
        $data = array_filter($data, fn($v) => $v !== null && $v !== '');

        // Handle Profile Photo Upload
        $file = $this->request->getFile('profile');
        if ($file && $file->isValid() && !$file->hasMoved()) {
            $mime = $file->getMimeType();
            $allowedMimes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
            if (!in_array($mime, $allowedMimes) || $file->getSize() > 2 * 1024 * 1024) {
                return $this->respond(['status' => 400, 'message' => 'File foto harus berupa gambar (JPG, PNG, WEBP) maks 2MB'], 400);
            }

            $fileName = time() . '_' . $file->getRandomName();
            $fileName = preg_replace('/[^a-zA-Z0-9_\-\.]/', '_', $fileName);
            
            $nc = new \App\Services\NextcloudService();
            $uploaded = false;

            // 1. Primary storage: Nextcloud
            if ($nc->isConfigured()) {
                $contents = file_get_contents($file->getTempName());
                $res = $nc->uploadFile('workflow/profile/' . $fileName, $contents, $mime);
                if (in_array($res['status'], [200, 201, 204])) {
                    $uploaded = true;
                }
            }

            // 2. Fallback storage if Nextcloud is not configured or fails
            if (!$uploaded) {
                $uploadDir = WRITEPATH . 'uploads/profile/';
                if (!is_dir($uploadDir)) {
                    @mkdir($uploadDir, 0755, true);
                }
                $file->move($uploadDir, $fileName);
            }

            $data['profile'] = $fileName;
        }

        if ($model->update($userId, $data)) {
            return $this->respond(['status' => 200, 'message' => 'Profil berhasil diperbarui']);
        }

        return $this->respond(['status' => 500, 'message' => 'Gagal memperbarui profil'], 500);
    }

    public function resetPassword()
    {
        $userId = $this->request->userId ?? null;
        if (!$userId) return $this->respond(['status' => 401, 'message' => 'Unauthorized'], 401);

        $input = $this->request->getJSON(true) ?? $this->request->getPost();
        $newPassword = $input['new_password'] ?? null;

        if (!$newPassword || strlen($newPassword) < 8) {
            return $this->respond(['status' => 400, 'message' => 'Password baru minimal 8 karakter'], 400);
        }

        $model = new UserModel();
        if ($model->update($userId, ['password' => password_hash($newPassword, PASSWORD_DEFAULT)])) {
            return $this->respond(['status' => 200, 'message' => 'Password berhasil direset']);
        }

        return $this->respond(['status' => 500, 'message' => 'Gagal meriset password'], 500);
    }

    public function getProfileImage($filename = null)
    {
        if (empty($filename) || $filename === 'null') {
            return $this->response->setStatusCode(404)->setBody('File not found');
        }

        $filename = basename($filename);
        $nc = new \App\Services\NextcloudService();

        // 1. Primary source: Nextcloud WebDAV
        if ($nc->isConfigured()) {
            $davUrl = $nc->getDavUrl('workflow/profile/' . urlencode($filename));
            $res = $nc->request('GET', $davUrl);

            if ($res['status'] == 200 && !empty($res['response'])) {
                return $this->response
                    ->setHeader('Content-Type', 'image/jpeg')
                    ->setBody($res['response']);
            }
        }

        // 2. Fallback source: Local disk storage
        $localPath = WRITEPATH . 'uploads/profile/' . $filename;
        if (file_exists($localPath)) {
            $mime = mime_content_type($localPath) ?: 'image/jpeg';
            return $this->response
                ->setHeader('Content-Type', $mime)
                ->setBody(file_get_contents($localPath));
        }

        return $this->response->setStatusCode(404)->setBody('File not found');
    }

    /**
     * Issue JWT Access Token
     */
    private function issueJwt(array $user): string
    {
        $jwtConfig = new \Config\JWT();
        if (!$jwtConfig || !isset($jwtConfig['secret']) || empty($jwtConfig['secret'])) {
            log_message('error', 'JWT_SECRET not configured');
            throw new \RuntimeException('JWT_SECRET not configured in .env');
        }
        log_message('debug', 'JWT Config secret: ' . substr($jwtConfig['secret'], 0, 10) . '... len=' . strlen($jwtConfig['secret']));
        $now = new \DateTimeImmutable();

        $config = Configuration::forSymmetricSigner(
            new Sha256(),
            InMemory::plainText($jwtConfig['secret'])
        );

        $builder = $config->builder();
        $token = $builder
            ->issuedBy($jwtConfig['issuer'])
            ->permittedFor($jwtConfig['audience'])
            ->identifiedBy($jwtConfig['use_jti'] ? bin2hex(random_bytes(16)) : null, true)
            ->relatedTo((string)$user['id'])  // 'sub' claim
            ->withClaim('sk', $user['secret_key'] ?? bin2hex(random_bytes(16)))  // Secret key binding
            ->issuedAt($now)
            ->expiresAt($now->modify('+' . $jwtConfig['ttl'] . ' seconds'))
            ->canOnlyBeUsedAfter($now)
            ->getToken($config->signer(), $config->signingKey());

        if ($jwtConfig['kid']) {
            $token = $token->withHeader('kid', $jwtConfig['kid']);
        }

        return $token->toString();
    }

    /**
     * Issue Refresh Token (longer expiry, minimal claims)
     */
    private function issueRefreshToken(array $user): string
    {
        $jwtConfig = new \Config\JWT();
        if (!$jwtConfig || !isset($jwtConfig['secret']) || empty($jwtConfig['secret'])) {
            log_message('error', 'JWT_SECRET not configured');
            throw new \RuntimeException('JWT_SECRET not configured in .env');
        }
        log_message('debug', 'JWT Config secret: ' . substr($jwtConfig['secret'], 0, 10) . '... len=' . strlen($jwtConfig['secret']));
        $now = new \DateTimeImmutable();

        $config = Configuration::forSymmetricSigner(
            new Sha256(),
            InMemory::plainText($jwtConfig['secret'])
        );

        $builder = $config->builder();
        $token = $builder
            ->issuedBy($jwtConfig['issuer'])
            ->permittedFor($jwtConfig['audience'])
            ->relatedTo((string)$user['id'])  // 'sub' claim
            ->withClaim('sk', $user['secret_key'] ?? bin2hex(random_bytes(16)))
            ->withClaim('type', 'refresh')
            ->issuedAt($now)
            ->expiresAt($now->modify('+' . $jwtConfig['refresh_ttl'] . 'seconds'))
            ->getToken($config->signer(), $config->signingKey());

        return $token->toString();
    }
}