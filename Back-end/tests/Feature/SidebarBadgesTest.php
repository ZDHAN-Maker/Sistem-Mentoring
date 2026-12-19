<?php

namespace Tests\Feature;

use App\Models\ChatMessage;
use App\Models\Notification;
use App\Models\Pairing;
use App\Models\PaymentTransaction;
use App\Models\Role;
use App\Models\SubscriptionPlan;
use App\Models\Submission;
use App\Models\Task;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class SidebarBadgesTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->assertSame('sqlite', config('database.default'));
        $this->assertSame(':memory:', config('database.connections.sqlite.database'));
    }

    public function test_badge_summary_returns_role_specific_counts_and_clears_when_marked_read(): void
    {
        $adminRole  = Role::create(['name' => 'Admin']);
        $mentorRole = Role::create(['name' => 'Mentor']);
        $menteeRole = Role::create(['name' => 'Mentee']);

        $admin = User::create([
            'name' => 'Admin Badge', 'email' => 'admin-badge@maccalos.test',
            'password' => bcrypt('password123'), 'is_active' => true,
        ]);
        $admin->roles()->attach($adminRole->id);

        $mentor = User::create([
            'name' => 'Mentor Badge', 'email' => 'mentor-badge@maccalos.test',
            'password' => bcrypt('password123'), 'is_active' => true,
        ]);
        $mentor->roles()->attach($mentorRole->id);

        $mentee = User::create([
            'name' => 'Mentee Badge', 'email' => 'mentee-badge@maccalos.test',
            'password' => bcrypt('password123'), 'is_active' => true,
        ]);
        $mentee->roles()->attach($menteeRole->id);

        $pairing = Pairing::create([
            'mentor_id'  => $mentor->id,
            'mentee_id'  => $mentee->id,
            'status'     => 'active',
            'started_at' => now()->toDateString(),
            'ended_at'   => now()->addMonth()->toDateString(),
        ]);

        $plan = SubscriptionPlan::create([
            'code' => 'pro', 'title' => 'Pro', 'price' => 'Rp 99.000', 'numeric_price' => 99000,
        ]);

        PaymentTransaction::create([
            'invoice_number'       => 'MCLS-INV-TEST-01',
            'user_id'              => $mentor->id,
            'subscription_plan_id' => $plan->id,
            'plan_code'            => 'pro',
            'billing_cycle'        => 'monthly',
            'amount'               => 99000,
            'status'               => 'pending',
            'gateway'              => 'manual',
        ]);

        Notification::create([
            'user_id' => $mentor->id,
            'title'   => 'Notif Mentor',
            'message' => 'Pesan uji',
            'type'    => 'announcement',
            'is_read' => false,
        ]);

        ChatMessage::create([
            'sender_id'   => $mentee->id,
            'receiver_id' => $mentor->id,
            'pairing_id'  => $pairing->id,
            'message'     => 'Halo mentor',
            'is_read'     => false,
        ]);

        $taskToReview = Task::create([
            'mentor_id'  => $mentor->id,
            'pairing_id' => $pairing->id,
            'title'      => 'Tugas Review',
            'type'       => 'text',
            'status'     => 'published',
        ]);
        Submission::create([
            'task_id'   => $taskToReview->id,
            'mentee_id' => $mentee->id,
            'answer'    => 'Jawaban saya',
            'status'    => 'submitted',
        ]);

        Task::create([
            'mentor_id'  => $mentor->id,
            'pairing_id' => $pairing->id,
            'title'      => 'Tugas Belum Dikerjakan',
            'type'       => 'text',
            'status'     => 'published',
        ]);

        // Mentor badges
        Sanctum::actingAs($mentor);
        $this->getJson('/api/notifications/badges')
            ->assertOk()
            ->assertJsonPath('data.unread_notifications', 1)
            ->assertJsonPath('data.unread_chats', 1)
            ->assertJsonPath('data.pending_reviews', 1)
            ->assertJsonPath('data.pending_tasks', 0)
            ->assertJsonPath('data.pending_invoices', 0);

        // Clicking Pengumuman marks all read -> unread_notifications becomes 0
        $this->patchJson('/api/notifications/read-all')
            ->assertOk()
            ->assertJsonPath('badges.unread_notifications', 0);

        // Mentee badges (1 unsubmitted task)
        Sanctum::actingAs($mentee);
        $this->getJson('/api/notifications/badges')
            ->assertOk()
            ->assertJsonPath('data.pending_tasks', 1);

        // Admin badges (1 pending invoice)
        Sanctum::actingAs($admin);
        $this->getJson('/api/notifications/badges')
            ->assertOk()
            ->assertJsonPath('data.pending_invoices', 1);
    }
}
