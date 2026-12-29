<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', fn (Blueprint $table) => $table->json('muted_notifications')->nullable());
        Schema::table('schedules', fn (Blueprint $table) => $table->timestamp('reminder_sent_at')->nullable());
    }

    public function down(): void
    {
        Schema::table('users', fn (Blueprint $table) => $table->dropColumn('muted_notifications'));
        Schema::table('schedules', fn (Blueprint $table) => $table->dropColumn('reminder_sent_at'));
    }
};
