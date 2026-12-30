<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('workspaces', function (Blueprint $table) {
            // Disimpan di workspace, bukan di langganan, supaya bertahan saat paket diperpanjang atau diganti
            $table->unsignedSmallInteger('extra_mentees')->default(0)->after('status');
        });
    }

    public function down(): void
    {
        Schema::table('workspaces', function (Blueprint $table) {
            $table->dropColumn('extra_mentees');
        });
    }
};
