<?php

namespace Config;

use CodeIgniter\Config\Filters as BaseFilters;
use CodeIgniter\Filters\CSRF;
use CodeIgniter\Filters\DebugToolbar;
use CodeIgniter\Filters\ForceHTTPS;
use CodeIgniter\Filters\Honeypot;
use CodeIgniter\Filters\InvalidChars;
use CodeIgniter\Filters\PageCache;
use CodeIgniter\Filters\PerformanceMetrics;
use CodeIgniter\Filters\SecureHeaders;

class Filters extends BaseFilters
{
    public array $aliases = [
        'csrf'          => CSRF::class,
        'toolbar'       => DebugToolbar::class,
        'honeypot'      => Honeypot::class,
        'invalidchars'  => InvalidChars::class,
        'secureheaders' => SecureHeaders::class,
        'cors'          => \App\Filters\Cors::class,
        'forcehttps'    => ForceHTTPS::class,
        'pagecache'     => PageCache::class,
        'performance'   => PerformanceMetrics::class,

        // 🔥 AUTH & RATE LIMIT FILTERS
        'auth'          => \App\Filters\AuthFilter::class,
        'jwtAuth'       => \App\Filters\JwtAuthFilter::class,
        'throttler'     => \App\Filters\Throttle::class,
    ];

    public array $required = [
        'before' => [
            'forcehttps',
            'pagecache',
        ],
        'after' => [
            'pagecache',
            'performance',
            'toolbar',
        ],
    ];

    /**
     * ❌ JANGAN TARUH AUTH DI GLOBAL (penyebab redirect loop)
     * ✅ AKTIFKAN CORS DI GLOBAL UNTUK MENANGANI PREFLIGHT
     */
    public array $globals = [
        'before' => [
            'cors',
        ],
        'after' => [
            // optional
        ],
    ];

    /**
     * 🔥 FILTER BERDASARKAN ROUTE (AMAN & CLEAN)
     */
    public array $filters = [
        'throttler' => [
            'before' => [
                'api-android/*',
            ],
        ],
        'auth' => [
            'before' => [
                'dashboard',
                'detail',
                'task/*',
                'image/*',
            ],
            'except' => [
                'api/*',
                'api-android/*',
            ],
        ],
        'jwtAuth' => [
            'before' => [
                'api-android/*',
                'api-android/v1/*',
            ],
            'except' => [
                'api-android/auth/login',
                'api-android/auth/refresh',
                'api-android/health',
                'api-android/profile-photo/*',
                'api-android/task-photo/*',
                'api-android/integration/heartbeat',
                'api-android/integration/push',
                'api-android/v1/auth/login',
                'api-android/v1/auth/refresh',
                'api-android/v1/health',
                'api-android/v1/profile-photo/*',
                'api-android/v1/task-photo/*',
                'api-android/v1/integration/heartbeat',
                'api-android/v1/integration/push',
            ],
        ],
        'csrf' => [
            'except' => [
                'api/*',
                'api-android/*',
            ],
        ],
    ];
}