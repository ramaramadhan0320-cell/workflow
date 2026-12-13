<?php

namespace App\Database\Migrations;

use CodeIgniter\Database\Migration;

class CreateIotDevicesTable extends Migration
{
    public function up()
    {
        $this->forge->addField([
            'id' => [
                'type' => 'INT',
                'constraint' => 11,
                'unsigned' => true,
                'auto_increment' => true,
            ],
            'device_name' => [
                'type' => 'VARCHAR',
                'constraint' => 255,
                'null' => false,
            ],
            'device_ip' => [
                'type' => 'VARCHAR',
                'constraint' => 45,
                'null' => false,
            ],
            'device_port' => [
                'type' => 'INT',
                'constraint' => 5,
                'null' => false,
                'default' => 80,
            ],
            'stream_path' => [
                'type' => 'VARCHAR',
                'constraint' => 255,
                'null' => true,
            ],
            'status' => [
                'type' => 'VARCHAR',
                'constraint' => 20,
                'default' => 'offline'
            ],
            'last_seen' => [
                'type' => 'DATETIME',
                'null' => true,
            ],
            'location' => [
                'type' => 'VARCHAR',
                'constraint' => 255,
                'null' => true,
            ],
            'created_at' => [
                'type' => 'DATETIME',
                'null' => true,
            ],
            'updated_at' => [
                'type' => 'DATETIME',
                'null' => true,
            ],
        ]);

        $this->forge->addKey('id', true);
        $this->forge->createTable('iot_devices', true);
    }

    public function down()
    {
        $this->forge->dropTable('iot_devices', true);
    }
}
