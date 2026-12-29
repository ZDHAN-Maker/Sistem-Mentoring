<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('subscription_plans', function (Blueprint $table) {
            if (!Schema::hasColumn('subscription_plans', 'max_storage_mb')) {
                $table->unsignedInteger('max_storage_mb')->nullable()->after('max_classes');
            }
            if (!Schema::hasColumn('subscription_plans', 'max_file_size_mb')) {
                $table->unsignedInteger('max_file_size_mb')->nullable()->after('max_storage_mb');
            }
            if (!Schema::hasColumn('subscription_plans', 'max_live_participants')) {
                $table->unsignedInteger('max_live_participants')->nullable()->after('max_file_size_mb');
            }
            if (!Schema::hasColumn('subscription_plans', 'max_live_duration_minutes')) {
                $table->unsignedInteger('max_live_duration_minutes')->nullable()->after('max_live_participants');
            }
            if (!Schema::hasColumn('subscription_plans', 'max_concurrent_live_rooms')) {
                $table->unsignedInteger('max_concurrent_live_rooms')->nullable()->after('max_live_duration_minutes');
            }
        });
    }

    public function down(): void
    {
        Schema::table('subscription_plans', function (Blueprint $table) {
            $cols = array_filter([
                'max_storage_mb',
                'max_file_size_mb',
                'max_live_participants',
                'max_live_duration_minutes',
                'max_concurrent_live_rooms',
            ], fn (string $col) => Schema::hasColumn('subscription_plans', $col));

            if (!empty($cols)) {
                $table->dropColumn($cols);
            }
        });
    }
};
