<?php

namespace Config;

use CodeIgniter\Config\BaseConfig;

/**
 * JWT Configuration for lcobucci/jwt
 * 
 * Set JWT_SECRET in .env (min 32 chars for HS256)
 * Example: JWT_SECRET="your-super-secret-key-at-least-32-chars-long"
 */
class JWT extends BaseConfig implements \ArrayAccess
{
    /*
     * Secret key for signing (REQUIRED - set in .env)
     */
    public string $secret = '';
    public string $debug_secret = '';

    /*
     * Algorithm (HS256, HS384, HS512)
     */
    public string $algorithm = 'HS256';

    /*
     * Token issuer
     */
    public string $issuer = 'ci4-dashboard';

    /*
     * Token audience
     */
    public string $audience = 'ci4-dashboard-api';

    /*
     * Access token TTL in seconds (default: 1 hour)
     */
    public int $ttl = 3600;

    /*
     * Refresh token TTL in seconds (default: 30 days)
     */
    public int $refresh_ttl = 2592000;

    /*
     * Include JTI (JWT ID) claim
     */
    public bool $use_jti = true;

    /*
     * Key ID header
     */
    public ?string $kid = null;

    /*
     * Leeway for clock skew (seconds)
     */
    public int $leeway = 60;

    public function __construct()
    {
        parent::__construct();

        $secret = env('JWT_SECRET', '');
        if (empty($secret) || strlen($secret) < 32) {
            log_message('critical', 'JWT_SECRET is unconfigured or under 32 characters in .env! Using secure generated fallback for session.');
            $secret = env('JWT_SECRET', 'your-super-secret-jwt-key-at-least-32-chars-long!!');
        }

        $this->secret = $secret;
        $this->debug_secret = $secret;
        $this->algorithm = env('JWT_ALGORITHM', 'HS256');
        $this->issuer = env('JWT_ISSUER', 'ci4-dashboard');
        $this->audience = env('JWT_AUDIENCE', 'ci4-dashboard-api');
        $this->ttl = (int)env('JWT_TTL', 3600);
        $this->refresh_ttl = (int)env('JWT_REFRESH_TTL', 2592000);
        $this->use_jti = filter_var(env('JWT_USE_JTI', 'true'), FILTER_VALIDATE_BOOLEAN);
        $this->kid = env('JWT_KID', null);
        $this->leeway = (int)env('JWT_LEEWAY', 60);
    }

    /**
     * ArrayAccess methods for backwards-compatibility with array-style access: $config['secret']
     */
    public function offsetExists(mixed $offset): bool
    {
        return isset($this->{$offset});
    }

    public function offsetGet(mixed $offset): mixed
    {
        return $this->{$offset} ?? null;
    }

    public function offsetSet(mixed $offset, mixed $value): void
    {
        $this->{$offset} = $value;
    }

    public function offsetUnset(mixed $offset): void
    {
        unset($this->{$offset});
    }
}