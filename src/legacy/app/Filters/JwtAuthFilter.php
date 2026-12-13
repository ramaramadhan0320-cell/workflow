<?php

namespace App\Filters;

use CodeIgniter\Filters\FilterInterface;
use CodeIgniter\HTTP\RequestInterface;
use CodeIgniter\HTTP\ResponseInterface;
use Lcobucci\JWT\Configuration;
use Lcobucci\JWT\Signer\Hmac\Sha256;
use Lcobucci\JWT\Signer\Key\InMemory;
use Lcobucci\JWT\Token\InvalidTokenStructure;
use Lcobucci\Clock\SystemClock;
use Lcobucci\JWT\Validation\Constraint\LooseValidAt;
use Lcobucci\JWT\Validation\Constraint\SignedWith;
use Lcobucci\JWT\Validation\Constraint\IdentifiedBy;
use Lcobucci\JWT\Validation\Constraint\IssuedBy;
use App\Models\UserModel;

class JwtAuthFilter implements FilterInterface
{
    public function before(RequestInterface $request, $arguments = null)
    {
        // Skip preflight OPTIONS requests and public auth routes
        if ($request->getMethod() === 'options') {
            return;
        }

        $path = ltrim($request->getUri()->getPath(), '/');
        $path = preg_replace('#^index\.php/#i', '', $path);

        $excludedPaths = [
            'api-android/auth/login',
            'api-android/auth/refresh',
            'api-android/profile-photo',
            'api-android/task-photo',
            'api-android/integration/heartbeat',
            'api-android/integration/push',
        ];

        foreach ($excludedPaths as $excluded) {
            if (strpos($path, $excluded) !== false) {
                return;
            }
        }

        $authHeader = $request->getHeaderLine('Authorization');

        if (!$authHeader || !str_starts_with($authHeader, 'Bearer ')) {
            return $this->unauthorized('Missing or invalid Authorization header');
        }

        $token = substr($authHeader, 7); // Remove 'Bearer '
        $jwtConfig = config('JWT');
        $secret = $jwtConfig['secret'] ?? env('JWT_SECRET', '');

        if (empty($secret) || strlen($secret) < 32) {
            log_message('critical', 'JWT_SECRET is missing or under 32 characters. Request blocked.');
            return $this->unauthorized('Server misconfiguration: JWT secret key insecure', 500, 'SERVER_ERROR');
        }

        try {
            $config = Configuration::forSymmetricSigner(
                new Sha256(),
                InMemory::plainText($secret)
            );

            $parser = $config->parser();
            $validator = $config->validator();

            $parsedToken = $parser->parse($token);

            // Validate signature
            $clock = SystemClock::fromSystemTimezone();
            $constraints = [
                new SignedWith(new Sha256(), InMemory::plainText($secret)),
                new LooseValidAt($clock),
            ];

            if (!$validator->validate($parsedToken, ...$constraints)) {
                return $this->unauthorized('Invalid token signature', 401, 'INVALID_SIGNATURE');
            }

            // Extract user ID from token
            $claims = $parsedToken->claims();
            $userId = $claims->get('sub') ?? $claims->get('user_id') ?? null;

            if (!$userId) {
                return $this->unauthorized('Invalid token payload: missing user identifier');
            }

            // Verify user exists and secret_key matches
            $userModel = new UserModel();
            $user = $userModel->find($userId);

            if (!$user) {
                return $this->unauthorized('User not found');
            }

            // Verify secret_key claim matches user's current secret_key
            $tokenSecretKey = $claims->get('sk') ?? $claims->get('secret_key') ?? null;
            if (!$tokenSecretKey || $user['secret_key'] !== $tokenSecretKey) {
                return $this->unauthorized('Token revoked or invalid');
            }

            // Attach user to request for controllers to use
            $request->userId = (int)$userId;
            $request->user = $user;

        } catch (InvalidTokenStructure $e) {
            return $this->unauthorized('Invalid token structure', 401, 'INVALID_TOKEN');
        } catch (\Exception $e) {
            log_message('error', 'JWT Auth Filter Error: ' . $e->getMessage());
            return $this->unauthorized('Invalid token: ' . $e->getMessage(), 401, 'INVALID_TOKEN');
        }
    }

    public function after(RequestInterface $request, ResponseInterface $response, $arguments = null)
    {
        // Nothing needed
    }

    private function unauthorized(string $message, int $code = 401, string $errorCode = 'UNAUTHORIZED')
    {
        return service('response')
            ->setStatusCode($code)
            ->setJSON([
                'status' => $code,
                'message' => $message,
                'error_code' => $errorCode,
            ]);
    }
}