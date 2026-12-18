<?php

namespace Tests\Feature;

use App\Models\Pairing;
use App\Models\Role;
use App\Models\SubscriptionPlan;
use App\Models\User;
use App\Models\Workspace;
use App\Models\WorkspaceMember;
use App\Models\WorkspaceSubscription;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class LiveRoomTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->assertSame('sqlite', config('database.default'));
        $this->assertSame(':memory:', config('database.connections.sqlite.database'));
    }

    private function bootstrapContext(string $planCode = 'pro'): array
    {
        $mentorRole = Role::create(['name' => 'Mentor']);
        $menteeRole = Role::create(['name' => 'Mentee']);

        $plan = SubscriptionPlan::create([
            'code'          => $planCode,
            'title'         => strtoupper($planCode),
            'price'         => $planCode === 'starter' ? 'Rp 50.000' : 'Rp 99.000',
            'numeric_price' => $planCode === 'starter' ? 50000 : 99000,
            'period'        => '/ bulan',
            'max_mentees'   => $planCode === 'starter' ? 10 : 100,
            'max_classes'   => $planCode === 'starter' ? 2 : null,
            'max_mentors'   => 1,
            'features'      => ['Maccalos Live'],
            'is_active'     => true,
        ]);

        $mentor = User::create([
            'name'      => 'Mentor Live',
            'email'     => 'mentor-live@maccalos.test',
            'password'  => bcrypt('password123'),
            'is_active' => true,
        ]);
        $mentor->roles()->attach($mentorRole->id);

        $mentee = User::create([
            'name'      => 'Mentee Live',
            'email'     => 'mentee-live@maccalos.test',
            'password'  => bcrypt('password123'),
            'is_active' => true,
        ]);
        $mentee->roles()->attach($menteeRole->id);

        $workspace = Workspace::create([
            'owner_id' => $mentor->id,
            'name'     => 'Workspace Live Uji',
            'slug'     => 'workspace-live-uji',
            'status'   => 'active',
        ]);

        WorkspaceMember::create([
            'workspace_id' => $workspace->id,
            'user_id'      => $mentor->id,
            'role'         => 'owner',
            'status'       => 'active',
        ]);

        WorkspaceSubscription::create([
            'workspace_id'         => $workspace->id,
            'subscription_plan_id' => $plan->id,
            'billing_cycle'        => 'monthly',
            'status'               => 'active',
            'starts_at'            => now(),
            'ends_at'              => now()->addMonth(),
        ]);

        Pairing::create([
            'workspace_id' => $workspace->id,
            'mentor_id'    => $mentor->id,
            'mentee_id'    => $mentee->id,
            'topic'        => 'Product Design',
            'start_date'   => now()->toDateString(),
            'end_date'     => now()->addMonths(3)->toDateString(),
            'status'       => 'active',
        ]);

        return compact('mentor', 'mentee', 'workspace');
    }

    public function test_maccalos_live_full_signaling_chat_and_host_controls(): void
    {
        ['mentor' => $mentor, 'mentee' => $mentee] = $this->bootstrapContext('pro');

        // 1. Mentor creates Maccalos Live room (Pro -> max 6 participants, 180 min FUP, 1 concurrent room)
        Sanctum::actingAs($mentor);
        $createRes = $this->postJson('/api/live-rooms', [
            'title'       => 'Sesi Review Portfolio UI/UX',
            'description' => 'Bedah studi kasus & wireframe',
        ])->assertCreated();

        $roomCode = $createRes->json('data.room_code');
        $this->assertStringStartsWith('MCLS-', $roomCode);
        $this->assertSame(6, $createRes->json('data.max_participants'));
        $this->assertSame(180, $createRes->json('data.duration_limit_minutes'));

        // Pro allows only 1 concurrent active room at a time
        $this->postJson('/api/live-rooms', [
            'title' => 'Ruang Live Kedua (Harus Ditolak)',
        ])->assertStatus(403)->assertJsonPath('code', 'QUOTA_EXCEEDED');

        // Mentor joins as Host
        $this->postJson("/api/live-rooms/{$roomCode}/join", [
            'is_mic_on' => true,
            'is_cam_on' => true,
        ])->assertOk()->assertJsonPath('data.is_host', true);

        // 2. Mentee sees room in list and joins
        Sanctum::actingAs($mentee);
        $this->getJson('/api/live-rooms')
            ->assertOk()
            ->assertJsonCount(1, 'data');

        $this->postJson("/api/live-rooms/{$roomCode}/join", [
            'is_mic_on' => true,
            'is_cam_on' => false,
        ])->assertOk()->assertJsonPath('data.is_host', false);

        // 3. Mentee sends WebRTC SDP offer to Mentor & chat message
        $this->postJson("/api/live-rooms/{$roomCode}/signal", [
            'receiver_id' => $mentor->id,
            'type'        => 'offer',
            'payload'     => ['sdp' => 'v=0 mock-offer', 'type' => 'offer'],
        ])->assertCreated();

        $this->postJson("/api/live-rooms/{$roomCode}/messages", [
            'message' => 'Halo Kak Mentor, suara saya terdengar jelas?',
        ])->assertCreated();

        // 4. Mentor syncs -> receives WebRTC offer (consumed once) & chat message
        Sanctum::actingAs($mentor);
        $syncRes = $this->getJson("/api/live-rooms/{$roomCode}/sync")->assertOk();
        $this->assertCount(2, $syncRes->json('data.participants'));
        $this->assertCount(1, $syncRes->json('data.signals'));
        $this->assertSame('offer', $syncRes->json('data.signals.0.type'));
        $this->assertCount(1, $syncRes->json('data.messages'));

        // Second sync should NOT re-deliver consumed signal
        $syncRes2 = $this->getJson("/api/live-rooms/{$roomCode}/sync")->assertOk();
        $this->assertCount(0, $syncRes2->json('data.signals'));

        // 5. Mentor locks room, saves meeting notes, and ends room
        $this->postJson("/api/live-rooms/{$roomCode}/host-action", [
            'action' => 'toggle_lock',
        ])->assertOk()->assertJsonPath('data.is_locked', true);

        $this->postJson("/api/live-rooms/{$roomCode}/host-action", [
            'action'     => 'save_notes',
            'host_notes' => 'Perbaiki hirarki tipografi pada landing page.',
        ])->assertOk();

        $this->postJson("/api/live-rooms/{$roomCode}/host-action", [
            'action' => 'end_room',
        ])->assertOk();

        // Mentee cannot join ended room
        Sanctum::actingAs($mentee);
        $this->postJson("/api/live-rooms/{$roomCode}/join")->assertStatus(422);
    }

    public function test_starter_plan_enforces_2_participants_and_45_min_limit(): void
    {
        ['mentor' => $mentor] = $this->bootstrapContext('starter');
        Sanctum::actingAs($mentor);

        $createRes = $this->postJson('/api/live-rooms', [
            'title' => 'Sesi 1-on-1 Starter',
        ])->assertCreated();

        $this->assertSame(2, $createRes->json('data.max_participants'));
        $this->assertSame(45, $createRes->json('data.duration_limit_minutes'));
    }

    public function test_studio_plan_allows_8_participants_240_min_and_3_concurrent_rooms(): void
    {
        ['mentor' => $mentor] = $this->bootstrapContext('studio');
        Sanctum::actingAs($mentor);

        for ($i = 1; $i <= 3; $i++) {
            $res = $this->postJson('/api/live-rooms', [
                'title' => "Ruang Studio #{$i}",
            ])->assertCreated();

            $this->assertSame(8, $res->json('data.max_participants'));
            $this->assertSame(240, $res->json('data.duration_limit_minutes'));
        }

        // 4th concurrent room must hit quota
        $this->postJson('/api/live-rooms', [
            'title' => 'Ruang Studio #4 (Melebihi Batas)',
        ])->assertStatus(403)->assertJsonPath('resource', 'live_rooms');
    }
}
