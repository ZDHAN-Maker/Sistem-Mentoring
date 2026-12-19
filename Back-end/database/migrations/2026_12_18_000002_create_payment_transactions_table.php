<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('payment_transactions', function (Blueprint $table) {
            $table->id();
            $table->string('invoice_number', 64)->unique();
            $table->foreignId('workspace_id')->nullable()->constrained('workspaces')->nullOnDelete();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('subscription_plan_id')->constrained('subscription_plans')->cascadeOnDelete();
            $table->string('plan_code', 40);
            $table->string('billing_cycle', 20)->default('monthly');
            $table->unsignedBigInteger('amount');
            $table->string('status', 30)->default('pending'); // pending, paid, expired, failed, cancelled
            $table->string('gateway', 30)->default('midtrans'); // midtrans, manual, parent_saas
            $table->string('payment_method', 60)->nullable();
            $table->string('snap_token', 255)->nullable();
            $table->text('payment_url')->nullable();
            $table->string('external_transaction_id', 120)->nullable();
            $table->json('metadata')->nullable();
            $table->json('raw_webhook')->nullable();
            $table->timestamp('paid_at')->nullable();
            $table->timestamp('expires_at')->nullable();
            $table->foreignId('approved_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->index(['workspace_id', 'status']);
            $table->index(['user_id', 'status']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('payment_transactions');
    }
};
