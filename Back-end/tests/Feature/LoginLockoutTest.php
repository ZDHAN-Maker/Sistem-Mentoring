<?php

namespace Tests\Feature;

use App\Http\Controllers\AuthController;
use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class LoginLockoutTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->assertSame('sqlite', config('database.default'));
        $this->assertSame(':memory:', config('database.connections.sqlite.database'));
    }

    public function test_per_email_lockout_triggers_after_five_failed_attempts_without_affecting_other_users(): void
    {
        $mentorRole = Role::create(['name' => 'Mentor']);

        $targetUser = User::create([
            'name'      => 'Target User',
            'email'     => 'target@maccalos.test',
            'password'  => Hash::make('SecretPass123!'),
            'is_active' => true,
        ]);
        $targetUser->roles()->attach($mentorRole->id);

        $otherUser = User::create([
            'name'      => 'Other User',
            'email'     => 'other@maccalos.test',
            'password'  => Hash::make('OtherPass123!'),
            'is_active' => true,
        ]);
        $otherUser->roles()->attach($mentorRole->id);

        AuthController::clearLoginLockout('target@maccalos.test');
        AuthController::clearLoginLockout('other@maccalos.test');

        // 1..4 failed attempts return 401 with decrementing remaining_attempts
        for ($attempt = 1; $attempt <= 4; $attempt++) {
            $this->postJson('/api/login', [
                'email'    => 'Target@Maccalos.test',
                'password' => 'wrong-password',
            ])
                ->assertStatus(401)
                ->assertJsonPath('remaining_attempts', 5 - $attempt);
        }

        // 5th failed attempt locks that email (HTTP 429)
        $lockRes = $this->postJson('/api/login', [
            'email'    => 'target@maccalos.test',
            'password' => 'wrong-password',
        ])->assertStatus(429);

        $this->assertGreaterThan(0, $lockRes->json('retry_after'));

        // Even correct password is blocked while the email is locked
        $this->postJson('/api/login', [
            'email'    => 'target@maccalos.test',
            'password' => 'SecretPass123!',
        ])->assertStatus(429);

        // Other email from the same IP can still log in normally
        $this->postJson('/api/login', [
            'email'    => 'other@maccalos.test',
            'password' => 'OtherPass123!',
        ])
            ->assertOk()
            ->assertJsonPath('status', 'success');

        // After 16 minutes, lock expires and correct password succeeds
        $this->travel(16)->minutes();

        $this->postJson('/api/login', [
            'email'    => 'target@maccalos.test',
            'password' => 'SecretPass123!',
        ])
            ->assertOk()
            ->assertJsonPath('status', 'success');
    }

    public function test_password_reset_clears_active_email_lockout(): void
    {
        $mentorRole = Role::create(['name' => 'Mentor']);

        $user = User::create([
            'name'      => 'Locked Reset User',
            'email'     => 'locked-reset@maccalos.test',
            'password'  => Hash::make('OldPass123!'),
            'is_active' => true,
        ]);
        $user->roles()->attach($mentorRole->id);

        AuthController::clearLoginLockout('locked-reset@maccalos.test');

        for ($i = 0; $i < 5; $i++) {
            $this->postJson('/api/login', [
                'email'    => 'locked-reset@maccalos.test',
                'password' => 'bad-pass',
            ]);
        }

        $this->postJson('/api/login', [
            'email'    => 'locked-reset@maccalos.test',
            'password' => 'OldPass123!',
        ])->assertStatus(429);

        $token = 'reset_token_abcdefghijklmnopqrstuvwxyz';
        DB::table('password_reset_tokens')->insert([
            'email'      => 'locked-reset@maccalos.test',
            'token'      => Hash::make($token),
            'created_at' => now(),
        ]);

        $this->postJson('/api/reset-password', [
            'email'                 => 'locked-reset@maccalos.test',
            'token'                 => $token,
            'password'              => 'NewSecurePass123!',
            'password_confirmation' => 'NewSecurePass123!',
        ])->assertOk();

        // User can log in immediately after password reset
        $this->postJson('/api/login', [
            'email'    => 'locked-reset@maccalos.test',
            'password' => 'NewSecurePass123!',
        ])
            ->assertOk()
            ->assertJsonPath('status', 'success');
    }
}
