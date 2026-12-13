<?php

namespace App\Filters;

use CodeIgniter\Filters\FilterInterface;
use CodeIgniter\HTTP\RequestInterface;
use CodeIgniter\HTTP\ResponseInterface;

class Throttle implements FilterInterface
{
    public function before(RequestInterface $request, $arguments = null)
    {
        $throttler = \Config\Services::throttler();

        // Throttle 60 requests per minute per IP address
        $ip = $request->getIPAddress();
        if ($throttler->check(md5($ip), 60, MINUTE) === false) {
            return service('response')
                ->setStatusCode(429)
                ->setJSON([
                    'status'  => 429,
                    'message' => 'Terlalu banyak permintaan (Too Many Requests). Silakan coba beberapa saat lagi.'
                ]);
        }
    }

    public function after(RequestInterface $request, ResponseInterface $response, $arguments = null)
    {
    }
}
