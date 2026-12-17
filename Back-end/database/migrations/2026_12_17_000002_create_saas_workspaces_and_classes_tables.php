<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('workspaces', function (Blueprint $table) {
            $table->id();
            $table->foreignId('owner_id')->constrained('users')->cascadeOnDelete();
            $table->string('name');
            $table->string('slug')->unique();
            $table->enum('status', ['active', 'suspended'])->default('active');
            $table->string('external_tenant_id')->nullable()->index();
            $table->json('settings')->nullable();
            $table->timestamps();
        });

        Schema::create('workspace_members', function (Blueprint $table) {
            $table->id();
            $table->foreignId('workspace_id')->constrained('workspaces')->cascadeOnDelete();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->enum('role', ['owner', 'admin', 'mentor', 'mentee'])->default('mentee');
            $table->enum('status', ['active', 'inactive'])->default('active');
            $table->timestamp('joined_at')->nullable();
            $table->timestamps();

            $table->unique(['workspace_id', 'user_id']);
            $table->index(['workspace_id', 'role', 'status']);
        });

        Schema::create('workspace_subscriptions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('workspace_id')->constrained('workspaces')->cascadeOnDelete();
            $table->foreignId('subscription_plan_id')->constrained('subscription_plans')->restrictOnDelete();
            $table->enum('billing_cycle', ['monthly', 'yearly'])->default('monthly');
            $table->enum('status', ['active', 'grace', 'expired', 'cancelled'])->default('active');
            $table->timestamp('starts_at')->nullable();
            $table->timestamp('ends_at')->nullable();
            $table->json('limits_snapshot')->nullable();
            $table->string('external_subscription_id')->nullable()->index();
            $table->timestamps();

            $table->index(['workspace_id', 'status']);
        });

        Schema::create('mentoring_classes', function (Blueprint $table) {
            $table->id();
            $table->foreignId('workspace_id')->constrained('workspaces')->cascadeOnDelete();
            $table->foreignId('mentor_id')->constrained('users')->cascadeOnDelete();
            $table->string('title');
            $table->text('description')->nullable();
            $table->string('invite_code', 32)->unique();
            $table->enum('status', ['active', 'archived'])->default('active');
            $table->timestamps();

            $table->index(['workspace_id', 'status']);
        });

        Schema::create('system_settings', function (Blueprint $table) {
            $table->id();
            $table->foreignId('workspace_id')->nullable()->constrained('workspaces')->cascadeOnDelete();
            $table->string('key');
            $table->text('value')->nullable();
            $table->timestamps();

            $table->unique(['workspace_id', 'key']);
        });

        Schema::table('pairings', function (Blueprint $table) {
            if (!Schema::hasColumn('pairings', 'workspace_id')) {
                $table->foreignId('workspace_id')->nullable()->after('id')->constrained('workspaces')->nullOnDelete();
            }
            if (!Schema::hasColumn('pairings', 'class_id')) {
                $table->foreignId('class_id')->nullable()->after('workspace_id')->constrained('mentoring_classes')->nullOnDelete();
            }
        });
    }

    public function down(): void
    {
        Schema::table('pairings', function (Blueprint $table) {
            $table->dropConstrainedForeignId('class_id');
            $table->dropConstrainedForeignId('workspace_id');
        });

        Schema::dropIfExists('system_settings');
        Schema::dropIfExists('mentoring_classes');
        Schema::dropIfExists('workspace_subscriptions');
        Schema::dropIfExists('workspace_members');
        Schema::dropIfExists('workspaces');
    }
};
