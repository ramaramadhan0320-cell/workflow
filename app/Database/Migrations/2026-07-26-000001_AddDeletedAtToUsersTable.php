<?php

namespace App\Database\Migrations;

use CodeIgniter\Database\Migration;

class AddDeletedAtToUsersTable extends Migration
{
    public function up()
    {
        if (!$this->db->fieldExists('deleted_at', 'users')) {
            $fields = [
                'deleted_at' => [
                    'type'       => 'DATETIME',
                    'null'       => true,
                    'default'    => null,
                    'after'      => 'can_announce'
                ],
            ];
            $this->forge->addColumn('users', $fields);
        }
    }

    public function down()
    {
        if ($this->db->fieldExists('deleted_at', 'users')) {
            $this->forge->dropColumn('users', 'deleted_at');
        }
    }
}
