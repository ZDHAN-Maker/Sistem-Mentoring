<?php

namespace Tests\Feature;

use App\Events\ScheduleCreated;
use App\Jobs\SendWebPushJob;
use App\Models\ChatMessage;
use App\Models\LiveRoom;
use App\Models\LiveRoomParticipant;
use App\Models\MentoringClass;
use App\Models\Notification;
use App\Models\Pairing;
use App\Models\PushSubscription;
use App\Models\Role;
use App\Models\Schedule;
use App\Models\SubscriptionPlan;
use App\Models\Task;
use App\Models\TwoFactorChallenge;
use App\Models\User;
use App\Models\Workspace;
use App\Models\WorkspaceMember;
use App\Services\QuotaService;
use Database\Seeders\DatabaseSeeder;
use Database\Seeders\SubscriptionPlanSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Queue;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/**
 * Regresi untuk temuan audit pra-peluncuran.
 */
class LaunchHardeningTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        foreach (['Admin', 'Mentor', 'Mentee'] as $name) {
            Role::firstOrCreate(['name' => $name]);
        }
        $this->seed(SubscriptionPlanSeeder::class);
    }

    private function makeUser(string $role, array $attributes = []): User
    {
        $user = User::create(array_merge([
            'name'      => "{$role} Uji",
            'email'     => strtolower($role) . uniqid() . '@test.id',
            'password'  => Hash::make('RahasiaKuat123'),
            'is_active' => true,
        ], $attributes));
        $user->roles()->attach(Role::where('name', $role)->value('id'));

        return $user;
    }

    private function makeMentorWithPlan(string $plan = 'pro'): array
    {
        $mentor = $this->makeUser('Mentor');
        $workspace = app(QuotaService::class)->provisionWorkspaceForMentor($mentor, $plan);

        return [$mentor, $workspace];
    }

    private function pair(User $mentor, User $mentee, ?Workspace $workspace = null): Pairing
    {
        return Pairing::create([
            'workspace_id'    => $workspace?->id,
            'mentor_id'       => $mentor->id,
            'mentee_id'       => $mentee->id,
            'duration_months' => 1,
            'status'          => 'active',
            'started_at'      => now()->toDateString(),
            'ended_at'        => now()->addMonth()->toDateString(),
        ]);
    }

    private function makeRoom(User $host, Workspace $workspace, array $attributes = []): LiveRoom
    {
        return LiveRoom::create(array_merge([
            'workspace_id'           => $workspace->id,
            'host_id'                => $host->id,
            'room_code'              => 'MCLS-' . strtoupper(substr(uniqid(), -4)) . '-XYZ',
            'title'                  => 'Sesi Uji',
            'status'                 => 'live',
            'is_locked'              => false,
            'max_participants'       => 6,
            'duration_limit_minutes' => 45,
            'started_at'             => now(),
        ], $attributes));
    }

    // ------------------------------------------------------------------ Notifikasi

    public function test_pengingat_sesi_dikirim_sekali_dan_menghormati_preferensi(): void
    {
        [$mentor, $workspace] = $this->makeMentorWithPlan();
        $mentee = $this->makeUser('Mentee');
        $pairing = $this->pair($mentor, $mentee, $workspace);
        $schedule = Schedule::create([
            'pairing_id' => $pairing->id, 'title' => 'Sesi 1', 'status' => 'planned',
            'start_time' => now()->addMinutes(40), 'end_time' => now()->addMinutes(100),
        ]);
        Sanctum::actingAs($mentee);
        $this->putJson('/api/user/profile', ['muted_notifications' => ['schedule']])
            ->assertOk()
            ->assertJsonPath('data.muted_notifications', ['schedule']);
        $this->putJson('/api/user/profile', ['muted_notifications' => ['ngawur']])->assertStatus(422);

        $reminders = fn (User $user) => Notification::where('user_id', $user->id)->where('type', 'schedule_reminder')->count();
        $this->artisan('maccalos:remind-schedules')->assertSuccessful();
        $this->artisan('maccalos:remind-schedules')->assertSuccessful();
        $this->assertSame([1, 0], [$reminders($mentor), $reminders($mentee)]);

        // Sesi digeser: diingatkan lagi
        $schedule->fresh()->update(['start_time' => now()->addMinutes(50)]);
        $this->artisan('maccalos:remind-schedules')->assertSuccessful();
        $this->assertSame(2, $reminders($mentor));
    }

    public function test_satu_event_hanya_menghasilkan_satu_notifikasi(): void
    {
        [$mentor, $workspace] = $this->makeMentorWithPlan();
        $mentee = $this->makeUser('Mentee');
        $pairing = $this->pair($mentor, $mentee, $workspace);
        $schedule = Schedule::create([
            'pairing_id' => $pairing->id,
            'title'      => 'Sesi 1',
            'start_time' => now()->addDay(),
            'end_time'   => now()->addDay()->addHour(),
        ]);

        event(new ScheduleCreated($schedule));

        $this->assertSame(1, Notification::where('user_id', $mentee->id)->count());
    }

    public function test_web_push_dikirim_lewat_antrean_bukan_di_dalam_request(): void
    {
        config(['services.webpush.public_key' => 'pub', 'services.webpush.private_key' => 'priv']);
        Queue::fake([SendWebPushJob::class]);
        $admin = $this->makeUser('Admin');
        $mentee = $this->makeUser('Mentee');
        PushSubscription::create([
            'user_id'    => $mentee->id,
            'endpoint'   => 'https://push.example.test/abc',
            'public_key' => 'k',
            'auth_token' => 't',
        ]);
        Sanctum::actingAs($admin);

        $this->postJson('/api/notifications/broadcast', [
            'title' => 'Info', 'message' => 'Halo', 'target_role' => 'Mentee',
        ])->assertCreated();

        $this->assertSame(1, Notification::where('user_id', $mentee->id)->count());
        Queue::assertPushed(SendWebPushJob::class, 1);
    }

    // ------------------------------------------------------------------ Zona waktu jadwal

    public function test_jam_jadwal_tanpa_zona_waktu_dianggap_wib_dan_disimpan_utc(): void
    {
        [$mentor, $workspace] = $this->makeMentorWithPlan();
        $pairing = $this->pair($mentor, $this->makeUser('Mentee'), $workspace);
        $day = now()->addDays(3)->format('Y-m-d');
        Sanctum::actingAs($mentor);

        $this->postJson('/api/schedules', [
            'pairing_id' => $pairing->id,
            'title'      => 'Sesi sore',
            'start_time' => "{$day}T15:00",
            'end_time'   => "{$day}T16:00",
        ])->assertCreated()->assertJsonPath('data.start_time', "{$day}T08:00:00.000000Z");

        $this->assertStringContainsString('15:00 WIB', Notification::latest('id')->value('message'));
    }

    public function test_jam_jadwal_iso_dengan_offset_tersimpan_tepat(): void
    {
        [$mentor, $workspace] = $this->makeMentorWithPlan();
        $pairing = $this->pair($mentor, $this->makeUser('Mentee'), $workspace);
        $day = now()->addDays(3)->format('Y-m-d');
        Sanctum::actingAs($mentor);

        $this->postJson('/api/schedules', [
            'pairing_id' => $pairing->id,
            'title'      => 'Sesi',
            'start_time' => "{$day}T15:00:00+08:00",
            'end_time'   => "{$day}T08:00:00.000Z",
        ])->assertCreated()->assertJsonPath('data.start_time', "{$day}T07:00:00.000000Z");
    }

    // ------------------------------------------------------------------ Maccalos Live

    public function test_sdp_webrtc_diteruskan_utuh_ke_peserta_lain(): void
    {
        [$mentor, $workspace] = $this->makeMentorWithPlan();
        $mentee = $this->makeUser('Mentee');
        $this->pair($mentor, $mentee, $workspace);
        $room = $this->makeRoom($mentor, $workspace);
        $sdp = "v=0\r\na=max-message-size:262144\r\n";

        Sanctum::actingAs($mentee);
        $this->postJson("/api/live-rooms/{$room->room_code}/join")->assertOk();

        Sanctum::actingAs($mentor);
        $this->postJson("/api/live-rooms/{$room->room_code}/signal", [
            'receiver_id' => $mentee->id,
            'type'        => 'offer',
            'payload'     => ['type' => 'offer', 'sdp' => $sdp],
        ])->assertCreated();

        // Browser menolak SDP yang kehilangan baris baru di akhir
        Sanctum::actingAs($mentee);
        $this->getJson("/api/live-rooms/{$room->room_code}/sync")
            ->assertOk()
            ->assertJsonPath('data.signals.0.payload.sdp', $sdp);
    }

    public function test_pesan_chat_di_detik_yang_sama_tetap_berurutan(): void
    {
        [$mentor, $workspace] = $this->makeMentorWithPlan();
        $mentee = $this->makeUser('Mentee');
        $this->pair($mentor, $mentee, $workspace);
        foreach (['satu', 'dua', 'tiga'] as $message) {
            \App\Models\ChatMessage::create([
                'sender_id' => $mentor->id, 'receiver_id' => $mentee->id, 'message' => $message, 'is_read' => false,
            ]);
        }
        Sanctum::actingAs($mentee);

        $this->assertSame(
            ['satu', 'dua', 'tiga'],
            $this->getJson("/api/chat/messages/{$mentor->id}")->assertOk()->json('data.*.message')
        );
    }

    public function test_mentor_tetap_bisa_melihat_daftar_room_saat_kuota_live_penuh(): void
    {
        [$mentor, $workspace] = $this->makeMentorWithPlan('starter');
        $room = $this->makeRoom($mentor, $workspace);
        Sanctum::actingAs($mentor);

        $this->getJson('/api/live-rooms')
            ->assertOk()
            ->assertJsonPath('data.0.room_code', $room->room_code);
    }

    public function test_room_yang_melewati_batas_durasi_ditutup_otomatis_dan_kuota_kembali(): void
    {
        [$mentor, $workspace] = $this->makeMentorWithPlan('starter');
        $room = $this->makeRoom($mentor, $workspace, ['started_at' => now()->subMinutes(120)]);
        Sanctum::actingAs($mentor);

        $this->postJson('/api/live-rooms', ['title' => 'Sesi baru'])->assertCreated();
        $this->assertSame('ended', $room->fresh()->status);
    }

    public function test_room_yang_ditinggalkan_semua_peserta_ditutup_oleh_scheduler(): void
    {
        [$mentor, $workspace] = $this->makeMentorWithPlan('studio');
        $abandoned = $this->makeRoom($mentor, $workspace, ['started_at' => now()->subMinutes(30), 'duration_limit_minutes' => 240]);
        $active = $this->makeRoom($mentor, $workspace, ['room_code' => 'MCLS-AKTF-001', 'started_at' => now()->subMinutes(30), 'duration_limit_minutes' => 240]);
        LiveRoomParticipant::create([
            'live_room_id' => $active->id, 'user_id' => $mentor->id, 'role' => 'host',
            'joined_at' => now()->subMinutes(30), 'last_seen_at' => now(),
        ]);

        $this->artisan('maccalos:close-stale-live-rooms')->assertSuccessful();

        $this->assertSame('ended', $abandoned->fresh()->status);
        $this->assertSame('live', $active->fresh()->status);
    }

    public function test_orang_luar_tidak_bisa_sync_room(): void
    {
        [$mentor, $workspace] = $this->makeMentorWithPlan();
        $room = $this->makeRoom($mentor, $workspace, ['host_notes' => 'rahasia']);
        Sanctum::actingAs($this->makeUser('Mentee'));

        $this->getJson("/api/live-rooms/{$room->room_code}/sync")->assertForbidden();
    }

    // ------------------------------------------------------------------ Autentikasi

    public function test_token_login_punya_masa_berlaku_dan_ingat_saya_lebih_lama(): void
    {
        $user = $this->makeUser('Mentee');

        $this->postJson('/api/login', ['email' => $user->email, 'password' => 'RahasiaKuat123'])->assertOk();
        $short = $user->tokens()->latest('id')->first()->expires_at;
        $this->postJson('/api/login', ['email' => $user->email, 'password' => 'RahasiaKuat123', 'remember' => true])->assertOk();
        $long = $user->tokens()->latest('id')->first()->expires_at;

        $this->assertNotNull($short);
        $this->assertTrue($short->lte(now()->addDay()));
        $this->assertTrue($long->gt(now()->addDays(7)));
    }

    public function test_token_kedaluwarsa_ditolak(): void
    {
        $user = $this->makeUser('Mentee');
        $token = $this->postJson('/api/login', ['email' => $user->email, 'password' => 'RahasiaKuat123'])->json('data.token');
        $this->withToken($token)->getJson('/api/user')->assertOk();

        $this->app['auth']->forgetGuards();
        $this->travel(3)->days();
        $this->withToken($token)->getJson('/api/user')->assertUnauthorized();
    }

    public function test_password_lemah_ditolak_saat_registrasi_reset_dan_ganti_password(): void
    {
        $this->postJson('/api/register', [
            'name' => 'Budi', 'email' => 'budi@test.id', 'role' => 'Mentee',
            'password' => 'passwordaja', 'password_confirmation' => 'passwordaja',
        ])->assertStatus(422)->assertJsonValidationErrors('password');

        $user = $this->makeUser('Mentee');
        Sanctum::actingAs($user);
        $this->putJson('/api/user/change-password', [
            'old_password' => 'RahasiaKuat123', 'new_password' => 'abcdefgh',
        ])->assertStatus(422);
    }

    public function test_email_dinormalisasi_saat_registrasi_sehingga_bisa_login(): void
    {
        $this->postJson('/api/register', [
            'name' => 'Budi', 'email' => ' Budi.Santoso@Test.ID ', 'role' => 'Mentee',
            'password' => 'RahasiaKuat123', 'password_confirmation' => 'RahasiaKuat123',
        ])->assertCreated();

        $this->assertDatabaseHas('users', ['email' => 'budi.santoso@test.id']);
        $this->postJson('/api/login', ['email' => 'BUDI.santoso@test.id', 'password' => 'RahasiaKuat123'])->assertOk();
    }

    public function test_registrasi_ditolak_bila_dimatikan_admin(): void
    {
        Sanctum::actingAs($this->makeUser('Admin'));
        $this->putJson('/api/admin/settings', [
            'platform_name' => 'Maccalos', 'support_email' => 'a@b.id',
            'max_mentees_per_mentor' => 10, 'allow_registration' => false,
        ])->assertOk();

        $this->postJson('/api/register', [
            'name' => 'Budi', 'email' => 'budi@test.id', 'role' => 'Mentee',
            'password' => 'RahasiaKuat123', 'password_confirmation' => 'RahasiaKuat123',
        ])->assertForbidden();
    }

    public function test_ganti_password_mencabut_sesi_lain_tetapi_bukan_sesi_ini(): void
    {
        $user = $this->makeUser('Mentee');
        $user->createToken('perangkat-lain');
        $token = $user->createToken('perangkat-ini')->plainTextToken;

        $this->withToken($token)->putJson('/api/user/change-password', [
            'old_password' => 'RahasiaKuat123', 'new_password' => 'SandiBaru456',
        ])->assertOk();

        $this->assertSame(['perangkat-ini'], $user->tokens()->pluck('name')->all());
    }

    public function test_ganti_email_wajib_konfirmasi_password(): void
    {
        $user = $this->makeUser('Mentee');
        Sanctum::actingAs($user);

        $this->putJson('/api/user/profile', ['name' => 'Nama Baru', 'email' => $user->email])->assertOk();
        $this->putJson('/api/user/profile', ['email' => 'baru@test.id'])->assertStatus(422);
        $this->putJson('/api/user/profile', ['email' => 'baru@test.id', 'current_password' => 'RahasiaKuat123'])->assertOk();
        $this->assertSame('baru@test.id', $user->fresh()->email);
    }

    public function test_2fa_dikunci_setelah_gagal_berulang_walau_minta_tantangan_baru(): void
    {
        Mail::fake();
        $user = $this->makeUser('Mentee', ['two_factor_enabled' => true, 'two_factor_method' => 'email']);

        for ($i = 0; $i < 10; $i++) {
            $res = $this->postJson('/api/login', ['email' => $user->email, 'password' => 'RahasiaKuat123']);
            if ($res->status() === 429) {
                break;
            }
            $challenge = $res->json('data.challenge_token');
            $this->withServerVariables(['REMOTE_ADDR' => "10.0.0.{$i}"])
                ->postJson('/api/login/verify-2fa', ['challenge_token' => $challenge, 'code' => 'salah'])
                ->assertStatus(422);
        }

        $this->postJson('/api/login', ['email' => $user->email, 'password' => 'RahasiaKuat123'])->assertStatus(429);
    }

    public function test_2fa_menolak_akun_yang_dinonaktifkan_di_tengah_proses(): void
    {
        $user = $this->makeUser('Mentee', ['two_factor_enabled' => true, 'two_factor_method' => 'email']);
        TwoFactorChallenge::create([
            'user_id' => $user->id, 'challenge_token' => str_repeat('a', 64), 'purpose' => 'login',
            'method' => 'email', 'code_hash' => Hash::make('123456'), 'attempts' => 0, 'expires_at' => now()->addMinutes(10),
        ]);
        $user->update(['is_active' => false]);

        $this->postJson('/api/login/verify-2fa', ['challenge_token' => str_repeat('a', 64), 'code' => '123456'])
            ->assertStatus(422);
        $this->assertSame(0, $user->tokens()->count());
    }

    public function test_setup_ulang_2fa_yang_sudah_aktif_wajib_password(): void
    {
        $user = $this->makeUser('Mentee', ['two_factor_enabled' => true, 'two_factor_method' => 'email']);
        Sanctum::actingAs($user);

        $this->postJson('/api/user/two-factor/setup', ['method' => 'totp'])->assertStatus(422);
        $this->assertNull($user->fresh()->two_factor_pending_secret);
    }

    public function test_user_nonaktif_tidak_bisa_memakai_token_lama(): void
    {
        $user = $this->makeUser('Mentee');
        $token = $user->createToken('x')->plainTextToken;
        User::whereKey($user->id)->update(['is_active' => false]);

        $this->withToken($token)->getJson('/api/user')->assertStatus(401);
    }

    // ------------------------------------------------------------------ Workspace

    public function test_mentor_baru_tidak_pernah_mendapat_password_bawaan(): void
    {
        Mail::fake();
        [$owner] = $this->makeMentorWithPlan('studio');
        Sanctum::actingAs($owner);

        $this->postJson('/api/workspace/mentors', ['name' => 'Rekan', 'email' => 'rekan@test.id'])->assertCreated();

        $this->assertFalse(Hash::check('password123', User::where('email', 'rekan@test.id')->first()->password));
        Mail::assertSent(\App\Mail\ResetPasswordMail::class);
    }

    public function test_mentor_tidak_bisa_menarik_akun_non_mentor_ke_workspace(): void
    {
        [$owner, $workspace] = $this->makeMentorWithPlan('studio');
        $mentee = $this->makeUser('Mentee');
        Sanctum::actingAs($owner);

        $this->postJson('/api/workspace/mentors', ['name' => 'X', 'email' => $mentee->email])->assertStatus(422);
        $this->assertFalse(WorkspaceMember::where('workspace_id', $workspace->id)->where('user_id', $mentee->id)->exists());
    }

    public function test_upload_tugas_mentee_menghormati_kuota_storage_mentor(): void
    {
        \Illuminate\Support\Facades\Storage::fake('public');
        [$mentor, $workspace] = $this->makeMentorWithPlan('starter');
        $mentee = $this->makeUser('Mentee');
        $pairing = $this->pair($mentor, $mentee, $workspace);
        $task = Task::create([
            'pairing_id' => $pairing->id, 'mentor_id' => $mentor->id, 'title' => 'T',
            'type' => 'file', 'status' => 'published',
        ]);
        Sanctum::actingAs($mentee);

        $this->postJson('/api/submissions', [
            'task_id' => $task->id,
            'file'    => \Illuminate\Http\UploadedFile::fake()->create('besar.pdf', 6 * 1024, 'application/pdf'),
        ])->assertStatus(403)->assertJsonPath('code', 'QUOTA_EXCEEDED');
    }

    // ------------------------------------------------------------------ Validasi input

    public function test_url_berbahaya_ditolak(): void
    {
        [$mentor, $workspace] = $this->makeMentorWithPlan();
        $pairing = $this->pair($mentor, $this->makeUser('Mentee'), $workspace);
        Sanctum::actingAs($mentor);

        $this->postJson('/api/materials', [
            'title' => 'X', 'type' => 'link', 'external_url' => 'javascript:alert(document.cookie)',
        ])->assertStatus(422)->assertJsonValidationErrors('external_url');

        $this->postJson('/api/schedules', [
            'pairing_id' => $pairing->id, 'title' => 'X', 'meeting_link' => 'javascript://x.com/%0aalert(1)',
            'start_time' => now()->addDay()->toIso8601String(), 'end_time' => now()->addDay()->addHour()->toIso8601String(),
        ])->assertStatus(422)->assertJsonValidationErrors('meeting_link');

        $this->postJson('/api/materials', [
            'title' => 'X', 'type' => 'link', 'external_url' => 'https://example.com/materi',
        ])->assertCreated();
    }

    public function test_per_page_dibatasi(): void
    {
        [$mentor] = $this->makeMentorWithPlan();
        Sanctum::actingAs($mentor);

        foreach (['tasks', 'submissions', 'progress-reports', 'notifications'] as $path) {
            $this->getJson("/api/{$path}?per_page=100000")->assertOk()->assertJsonPath('meta.per_page', 200);
            $this->getJson("/api/{$path}?per_page=0")->assertOk()->assertJsonPath('meta.per_page', 1);
        }
    }

    public function test_tugas_yang_lewat_tenggat_masih_bisa_diedit(): void
    {
        [$mentor, $workspace] = $this->makeMentorWithPlan();
        $pairing = $this->pair($mentor, $this->makeUser('Mentee'), $workspace);
        $task = Task::create([
            'pairing_id' => $pairing->id, 'mentor_id' => $mentor->id, 'title' => 'Lama',
            'type' => 'file', 'status' => 'published', 'due_date' => now()->subWeek(),
        ]);
        Sanctum::actingAs($mentor);

        $this->putJson("/api/tasks/{$task->id}", [
            'title' => 'Baru', 'due_date' => now()->subWeek()->toDateString(),
        ])->assertOk();
        $this->assertSame('Baru', $task->fresh()->title);
    }

    public function test_admin_tanpa_workspace_mendapat_pesan_jelas_saat_membuat_kelas(): void
    {
        Sanctum::actingAs($this->makeUser('Admin'));
        $res = $this->postJson('/api/classes', ['title' => 'Kelas']);
        $this->assertContains($res->status(), [403, 404, 422]);
    }

    // ------------------------------------------------------------------ Chat, cache, seed

    public function test_kontak_chat_hanya_memuat_pesan_terakhir(): void
    {
        [$mentor, $workspace] = $this->makeMentorWithPlan();
        $mentee = $this->makeUser('Mentee');
        $this->pair($mentor, $mentee, $workspace);
        foreach (range(1, 40) as $i) {
            ChatMessage::create([
                'sender_id'   => $i % 2 ? $mentor->id : $mentee->id,
                'receiver_id' => $i % 2 ? $mentee->id : $mentor->id,
                'message'     => "Pesan {$i}",
                'is_read'     => true,
            ]);
        }
        Sanctum::actingAs($mentor);
        $loaded = 0;
        ChatMessage::retrieved(function () use (&$loaded) { $loaded++; });

        $this->getJson('/api/chat/contacts')->assertOk()->assertJsonPath('data.0.last_message', 'Pesan 40');
        $this->assertLessThanOrEqual(1, $loaded);
    }

    public function test_paket_langganan_di_cache_dan_langsung_segar_setelah_diubah_admin(): void
    {
        $this->getJson('/api/subscription-plans')->assertOk();
        DB::enableQueryLog();
        $this->getJson('/api/subscription-plans')->assertOk();
        $this->assertCount(0, DB::getQueryLog());

        Sanctum::actingAs($this->makeUser('Admin'));
        $plan = SubscriptionPlan::where('code', 'pro')->first();
        $this->putJson("/api/subscription-plans/{$plan->id}", ['title' => 'Pro Plus'])->assertOk();

        $this->app['auth']->forgetGuards();
        $titles = collect($this->getJson('/api/subscription-plans')->json('data'))->pluck('title');
        $this->assertContains('Pro Plus', $titles);
    }

    public function test_seeder_tidak_membuat_akun_demo_di_production(): void
    {
        $this->app['env'] = 'production';
        $this->app->make(DatabaseSeeder::class)->setContainer($this->app)->run();

        $this->assertSame(0, User::where('email', 'like', '%@example.com')->count());
        $this->assertNotNull(SubscriptionPlan::where('code', 'starter')->first());
    }

    public function test_perintah_membuat_admin(): void
    {
        $this->artisan('maccalos:create-admin', ['email' => 'Boss@Test.id', '--name' => 'Boss'])
            ->expectsQuestion('Kata sandi admin', 'RahasiaKuat123')
            ->assertSuccessful();

        $admin = User::where('email', 'boss@test.id')->firstOrFail();
        $this->assertTrue($admin->hasRole('Admin'));
        $this->assertTrue(Hash::check('RahasiaKuat123', $admin->password));
    }

    public function test_header_keamanan_terpasang_pada_api(): void
    {
        $this->getJson('/api/subscription-plans')
            ->assertHeader('X-Content-Type-Options', 'nosniff')
            ->assertHeader('X-Frame-Options', 'DENY');
    }

    public function test_pesan_error_internal_tidak_bocor_ke_pengguna(): void
    {
        DB::statement('DROP TABLE user_roles');
        $res = $this->postJson('/api/register', [
            'name' => 'Budi', 'email' => 'budi@test.id', 'role' => 'Mentee',
            'password' => 'RahasiaKuat123', 'password_confirmation' => 'RahasiaKuat123',
        ]);
        $this->assertStringNotContainsString('SQLSTATE', $res->getContent());
    }
}
