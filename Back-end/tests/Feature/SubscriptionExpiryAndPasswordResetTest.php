<?php

namespace Tests\Feature;

use App\Mail\ResetPasswordMail;
use App\Models\Role;
use App\Models\SubscriptionPlan;
use App\Models\User;
use App\Models\Workspace;
use App\Models\WorkspaceMember;
use App\Models\WorkspaceSubscription;
use Database\Seeders\SubscriptionPlanSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class SubscriptionExpiryAndPasswordResetTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->assertSame('sqlite', config('database.default'));
        $this->assertSame(':memory:', config('database.connections.sqlite.database'));
    }

    public function test_expired_pro_subscription_becomes_inactive_while_expiring_soon_flags_warning(): void
    {
        $this->seed(SubscriptionPlanSeeder::class);
        $mentorRole = Role::create(['name' => 'Mentor']);
        $proPlan = SubscriptionPlan::where('code', 'pro')->firstOrFail();

        $mentor = User::create([
            'name'      => 'Mentor Expiring',
            'email'     => 'mentor-exp@maccalos.test',
            'password'  => bcrypt('password123'),
            'is_active' => true,
        ]);
        $mentor->roles()->attach($mentorRole->id);

        $workspace = Workspace::create([
            'owner_id' => $mentor->id,
            'name'     => 'Workspace Expire',
            'slug'     => 'workspace-expire',
            'status'   => 'active',
        ]);

        WorkspaceMember::create([
            'workspace_id' => $workspace->id,
            'user_id'      => $mentor->id,
            'role'         => 'owner',
            'status'       => 'active',
        ]);

        // 1. Active Pro with 5 days remaining -> keeps Pro + flags is_expiring_soon
        $sub = WorkspaceSubscription::create([
            'workspace_id'         => $workspace->id,
            'subscription_plan_id' => $proPlan->id,
            'billing_cycle'        => 'monthly',
            'status'               => 'active',
            'starts_at'            => now()->subDays(25),
            'ends_at'              => now()->addDays(5),
            'limits_snapshot'      => [
                'plan_code'      => 'pro',
                'plan_title'     => 'Pro',
                'max_mentees'    => 75,
                'max_classes'    => 15,
                'max_storage_mb' => 1024,
            ],
        ]);

        Sanctum::actingAs($mentor);
        $this->getJson('/api/workspace/me')
            ->assertOk()
            ->assertJsonPath('data.subscription.plan_code', 'pro')
            ->assertJsonPath('data.subscription.is_expiring_soon', true);

        // 2. Simulate past ends_at -> workspace/me reports an inactive plan, without a free Starter fallback
        $sub->update(['ends_at' => now()->subDay()]);

        $res = $this->getJson('/api/workspace/me')
            ->assertOk()
            ->assertJsonPath('data.subscription.is_active', false)
            ->assertJsonPath('data.subscription.is_expiring_soon', false);

        $this->assertNotEmpty($res->json('data.subscription.expired_notice'));
        $this->assertSame('expired', $sub->fresh()->status);
        $this->assertSame(0, WorkspaceSubscription::where('status', 'active')->count());

        // Console command runs cleanly too
        $this->artisan('maccalos:expire-subscriptions')->assertSuccessful();
    }

    public function test_self_service_forgot_and_reset_password_flow(): void
    {
        Mail::fake();

        $user = User::create([
            'name'      => 'Mentor Lupa',
            'email'     => 'mentor-reset@maccalos.test',
            'password'  => bcrypt('oldpassword123'),
            'is_active' => true,
        ]);
        $user->createToken('existing_session');

        // Unknown email still returns neutral 200 without sending email
        $this->postJson('/api/forgot-password', [
            'email' => 'tidak-ada@maccalos.test',
        ])->assertOk();
        Mail::assertNothingSent();

        // Capture real token & verify mail queued/sent
        $this->postJson('/api/forgot-password', [
            'email' => 'mentor-reset@maccalos.test',
        ])->assertOk();

        $capturedUrl = '';
        Mail::assertSent(ResetPasswordMail::class, function (ResetPasswordMail $mail) use (&$capturedUrl, $user) {
            $capturedUrl = $mail->resetUrl;
            return $mail->hasTo($user->email);
        });

        parse_str(parse_url($capturedUrl, PHP_URL_QUERY), $query);
        $plainToken = $query['token'] ?? '';
        $this->assertNotEmpty($plainToken);

        // Reject invalid token
        $this->postJson('/api/reset-password', [
            'email'                 => $user->email,
            'token'                 => str_repeat('x', 32),
            'password'              => 'newpassword123',
            'password_confirmation' => 'newpassword123',
        ])->assertStatus(422);

        // Valid token updates password & clears active tokens
        $this->postJson('/api/reset-password', [
            'email'                 => $user->email,
            'token'                 => $plainToken,
            'password'              => 'newpassword123',
            'password_confirmation' => 'newpassword123',
        ])->assertOk();

        $this->assertTrue(Hash::check('newpassword123', $user->fresh()->password));
        $this->assertSame(0, $user->fresh()->tokens()->count());
        $this->assertNull(DB::table('password_reset_tokens')->where('email', $user->email)->first());

        // Login works with new password
        $this->postJson('/api/login', [
            'email'    => $user->email,
            'password' => 'newpassword123',
        ])->assertOk();
    }
}
