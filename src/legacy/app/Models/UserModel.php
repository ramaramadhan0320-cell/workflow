<?php

namespace App\Models;

use CodeIgniter\Model;

class UserModel extends Model
{
    protected $table = 'users';
    protected $primaryKey = 'id';
    protected $returnType = 'array';
    protected $useSoftDeletes = true;
    protected $deletedField   = 'deleted_at';
    protected $allowedFields = [
        'username', 
        'password', 
        'profile', 
        'alamat', 
        'tempat_lahir', 
        'tanggal_lahir', 
        'pendidikan_terakhir', 
        'tahun_mulai_bekerja', 
        'email',
        'gaji_total',
        'bank_tujuan',
        'nomor_rekening',
        'role',
        'secret_key',
        'can_announce'
    ];

    protected $validationRules = [
        'username' => 'required|alpha_numeric_space|min_length[3]|max_length[100]|is_unique[users.username,id,{id}]',
        'email'    => 'permit_empty|valid_email|is_unique[users.email,id,{id}]',
    ];

    protected $validationMessages = [
        'username' => [
            'is_unique' => 'Username sudah digunakan, silakan pilih username lain.',
        ],
        'email' => [
            'is_unique' => 'Email sudah digunakan oleh akun lain.',
        ],
    ];

    protected $beforeInsert = ['generateSecretKey'];

    protected function generateSecretKey(array $data)
    {
        if (!isset($data['data']['secret_key']) || empty($data['data']['secret_key'])) {
            $data['data']['secret_key'] = bin2hex(random_bytes(16));
        }
        return $data;
    }
}
