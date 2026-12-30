<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('workspace_subscriptions', function (Blueprint $table) {
            $table->boolean('is_trial')->default(false)->after('status');
            // 'scheduled': paket lebih rendah yang sudah dibayar dan menunggu paket sekarang berakhir
            $table->enum('status', ['active', 'grace', 'expired', 'cancelled', 'scheduled'])->default('active')->change();
        });
    }

    public function down(): void
    {
        DB::table('workspace_subscriptions')->where('status', 'scheduled')->update(['status' => 'cancelled']);

        Schema::table('workspace_subscriptions', function (Blueprint $table) {
            $table->enum('status', ['active', 'grace', 'expired', 'cancelled'])->default('active')->change();
            $table->dropColumn('is_trial');
        });
    }
};
