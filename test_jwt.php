<?php
define('FCPATH', __DIR__ . '/public/');
chdir(FCPATH);
require FCPATH . '../app/Config/Paths.php';
$paths = new Config\Paths();
require $paths->systemDirectory . '/Boot.php';
CodeIgniter\Boot::bootSpark($paths);

$jwtConfig = config('JWT');
echo "\n--- JWT Configuration Check ---\n";
echo "Class: " . get_class($jwtConfig) . "\n";
echo "Secret: " . substr($jwtConfig['secret'], 0, 10) . "... (len: " . strlen($jwtConfig['secret']) . ")\n";
echo "TTL: " . $jwtConfig['ttl'] . " seconds\n";