<?php
require 'public/index.php';
$model = new \App\Models\TaskModel();
echo 'Tasks Count: ' . $model->countAllResults() . PHP_EOL;
$tasks = $model->findAll(5);
print_r($tasks);
