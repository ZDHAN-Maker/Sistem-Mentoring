<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('live_rooms', function (Blueprint $table) {
            $table->id();
            $table->foreignId('workspace_id')->constrained('workspaces')->cascadeOnDelete();
            $table->foreignId('host_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('class_id')->nullable()->constrained('mentoring_classes')->nullOnDelete();
            $table->foreignId('schedule_id')->nullable()->constrained('schedules')->nullOnDelete();
            $table->string('room_code', 32)->unique();
            $table->string('title', 200);
            $table->text('description')->nullable();
            $table->enum('status', ['scheduled', 'live', 'ended'])->default('scheduled');
            $table->boolean('is_locked')->default(false);
            $table->unsignedInteger('max_participants')->default(6);
            $table->unsignedInteger('duration_limit_minutes')->nullable();
            $table->text('host_notes')->nullable();
            $table->timestamp('started_at')->nullable();
            $table->timestamp('ended_at')->nullable();
            $table->timestamps();

            $table->index(['workspace_id', 'status']);
        });

        Schema::create('live_room_participants', function (Blueprint $table) {
            $table->id();
            $table->foreignId('live_room_id')->constrained('live_rooms')->cascadeOnDelete();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->enum('role', ['host', 'participant'])->default('participant');
            $table->boolean('is_mic_on')->default(true);
            $table->boolean('is_cam_on')->default(true);
            $table->boolean('is_screen_sharing')->default(false);
            $table->boolean('is_hand_raised')->default(false);
            $table->timestamp('mute_requested_at')->nullable();
            $table->timestamp('joined_at')->nullable();
            $table->timestamp('left_at')->nullable();
            $table->timestamp('last_seen_at')->nullable();
            $table->timestamps();

            $table->unique(['live_room_id', 'user_id']);
            $table->index(['live_room_id', 'left_at', 'last_seen_at']);
        });

        Schema::create('live_room_signals', function (Blueprint $table) {
            $table->id();
            $table->foreignId('live_room_id')->constrained('live_rooms')->cascadeOnDelete();
            $table->foreignId('sender_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('receiver_id')->nullable()->constrained('users')->cascadeOnDelete();
            $table->enum('type', ['offer', 'answer', 'ice-candidate', 'reaction'])->default('offer');
            $table->json('payload');
            $table->timestamp('consumed_at')->nullable();
            $table->timestamps();

            $table->index(['live_room_id', 'receiver_id', 'consumed_at']);
        });

        Schema::create('live_room_messages', function (Blueprint $table) {
            $table->id();
            $table->foreignId('live_room_id')->constrained('live_rooms')->cascadeOnDelete();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->text('message');
            $table->timestamps();

            $table->index(['live_room_id', 'id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('live_room_messages');
        Schema::dropIfExists('live_room_signals');
        Schema::dropIfExists('live_room_participants');
        Schema::dropIfExists('live_rooms');
    }
};
