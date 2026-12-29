<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    private array $indexes = [
        'notifications_user_read_index'     => ['notifications', ['user_id', 'is_read']],
        'schedules_pairing_start_index'     => ['schedules', ['pairing_id', 'start_time']],
        'tasks_mentor_status_index'         => ['tasks', ['mentor_id', 'status']],
        'pairings_mentor_status_index'      => ['pairings', ['mentor_id', 'status']],
        'pairings_mentee_status_index'      => ['pairings', ['mentee_id', 'status']],
    ];

    public function up(): void
    {
        foreach (['materials', 'submissions'] as $name) {
            Schema::table($name, function (Blueprint $table) {
                $table->unsignedBigInteger('file_size')->nullable()->after('file_path');
            });
        }

        foreach ($this->indexes as $index => [$name, $columns]) {
            Schema::table($name, fn (Blueprint $table) => $table->index($columns, $index));
        }
    }

    public function down(): void
    {
        foreach ($this->indexes as $index => [$name, $columns]) {
            // Foreign key MySQL butuh indeks pada kolom pertama; pastikan ada sebelum yang gabungan dihapus
            if (!Schema::hasIndex($name, [$columns[0]])) {
                Schema::table($name, fn (Blueprint $table) => $table->index($columns[0]));
            }
            Schema::table($name, fn (Blueprint $table) => $table->dropIndex($index));
        }

        foreach (['materials', 'submissions'] as $name) {
            Schema::table($name, fn (Blueprint $table) => $table->dropColumn('file_size'));
        }
    }
};
