<?php

namespace App\Controllers;

use CodeIgniter\RESTful\ResourceController;

class Health extends ResourceController
{
    protected $format = 'json';

    public function index()
    {
        return $this->respond([
            'status' => 'UP',
            'timestamp' => date('c'),
            'service' => 'CI4 Backend API',
            'environment' => ENVIRONMENT,
        ]);
    }
}
