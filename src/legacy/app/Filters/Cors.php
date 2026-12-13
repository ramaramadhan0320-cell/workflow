<?php 

namespace App\Filters;

use CodeIgniter\HTTP\RequestInterface;
use CodeIgniter\HTTP\ResponseInterface;
use CodeIgniter\Filters\FilterInterface;

class Cors implements FilterInterface
{
    public function before(RequestInterface $request, $arguments = null)
    {
        $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
        if (empty($origin)) {
            $origin = '*';
        }

        header("Access-Control-Allow-Origin: $origin");
        header("Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With, X-User-Id, X-Platform, X-App-Version, Accept, Origin, Access-Control-Allow-Private-Network, *");
        header("Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS");
        header("Access-Control-Allow-Private-Network: true");
        if ($origin !== '*') {
            header("Access-Control-Allow-Credentials: true");
        }
        header("Access-Control-Max-Age: 86400");

        if (isset($_SERVER['REQUEST_METHOD']) && strtoupper($_SERVER['REQUEST_METHOD']) === 'OPTIONS') {
            header("HTTP/1.1 200 OK");
            exit(0);
        }
    }

    public function after(RequestInterface $request, ResponseInterface $response, $arguments = null)
    {
        $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
        if (empty($origin)) {
            $origin = '*';
        }

        $response->setHeader('Access-Control-Allow-Origin', $origin);
        $response->setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With, X-User-Id, X-Platform, X-App-Version, Accept, Origin, Access-Control-Allow-Private-Network, *');
        $response->setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
        $response->setHeader('Access-Control-Allow-Private-Network', 'true');
        if ($origin !== '*') {
            $response->setHeader('Access-Control-Allow-Credentials', 'true');
        }
        return $response;
    }
}
