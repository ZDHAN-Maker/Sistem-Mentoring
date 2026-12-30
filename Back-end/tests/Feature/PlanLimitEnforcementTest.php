<?php

namespace Tests\Feature;

use App\Jobs\SendWebPushJob;
use App\Models\LiveRoom;
use App\Models\Notification;
use App\Models\Pairing;
use App\Models\PushSubscription;
use App\Models\Role;
use App\Models\Task;
use App\Models\User;
use App\Models\Workspace;
use App\Models\WorkspaceSubscription;
use App\Services\NotificationService;
use App\Services\QuotaService;
use Database\Seeders\SubscriptionPlanSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/**
 * Batas yang dijual di halaman harga benar-benar berlaku di aplikasi, dan Admin bisa
 * menambah kuota mentee untuk satu pelanggan.
 */
class PlanLimitEnforcementTest extends TestCase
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

    private function makeUser(string $role): User
    {
        $user = User::factory()->create(['is_active' => true]);
        $user->roles()->attach(Role::where('name', $role)->value('id'));

        return $user;
    }

    /** @return array{0: User, 1: User, 2: Workspace, 3: Pairing} */
    private function makeClassroom(string $plan): array
    {
        $mentor = $this->makeUser('Mentor');
        $mentee = $this->makeUser('Mentee');
        $workspace = app(QuotaService::class)->provisionWorkspaceForMentor($mentor, $plan);
        app(QuotaService::class)->addMentee($workspace, $mentee->id);
        $pairing = Pairing::create(['workspace_id' => $workspace->id, 'mentor_id' => $mentor->id, 'mentee_id' => $mentee->id, 'duration_months' => 1, 'status' => 'active', 'started_at' => now(), 'ended_at' => now()->addMonth()]);

        return [$mentor, $mentee, $workspace, $pairing];
    }

    private function canExport(User $user): bool
    {
        Sanctum::actingAs($user);

        return $this->getJson('/api/workspace/me')->assertOk()->json('access.export_reports');
    }

    public function test_ekspor_hanya_terbuka_mulai_paket_pro(): void
    {
        foreach (['starter' => false, 'pro' => true, 'studio' => true] as $plan => $allowed) {
            [$mentor, $mentee] = $this->makeClassroom($plan);
            $this->assertSame($allowed, $this->canExport($mentor), "mentor {$plan}");
            $this->assertSame($allowed, $this->canExport($mentee), "mentee {$plan}");
        }
        $this->assertTrue($this->canExport($this->makeUser('Admin')));
    }

    public function test_langganan_lama_tanpa_penanda_fitur_mengikuti_kode_paket(): void
    {
        [$mentor, , $workspace] = $this->makeClassroom('pro');
        $sub = WorkspaceSubscription::where('workspace_id', $workspace->id)->firstOrFail();
        $sub->update(['limits_snapshot' => array_merge($sub->limits_snapshot, ['feature_flags' => []])]);

        $this->assertTrue($this->canExport($mentor));
    }

    public function test_mentee_yang_sudah_lulus_tetap_bisa_mengunduh_transkrip_paket_pro(): void
    {
        [$mentor, $mentee, , $pairing] = $this->makeClassroom('pro');
        Sanctum::actingAs($mentor);
        $this->patchJson("/api/pairings/{$pairing->id}/complete")->assertOk();

        $this->assertTrue($this->canExport($mentee));
    }

    public function test_starter_tetap_dapat_notifikasi_di_aplikasi_tetapi_tanpa_web_push(): void
    {
        config(['services.webpush.public_key' => 'pub', 'services.webpush.private_key' => 'priv']);
        $this->app->forgetInstance(\App\Services\WebPushService::class);
        Queue::fake([SendWebPushJob::class]);

        foreach (['starter' => 0, 'pro' => 1] as $plan => $pushed) {
            [, $mentee] = $this->makeClassroom($plan);
            PushSubscription::create(['user_id' => $mentee->id, 'endpoint' => "https://push.example/{$plan}", 'public_key' => 'k', 'auth_token' => 't']);

            app(NotificationService::class)->sendNotification($mentee, 'Tugas Baru', 'Isi', 'new_task');

            $this->assertSame(1, Notification::where('user_id', $mentee->id)->count(), $plan);
            Queue::assertPushed(SendWebPushJob::class, $pushed);
        }

        [$starterMentor] = $this->makeClassroom('starter');
        Sanctum::actingAs($starterMentor);
        $this->postJson('/api/push-subscriptions/test')->assertForbidden()->assertJsonPath('code', 'QUOTA_EXCEEDED');
    }

    public function test_batas_berkas_tugas_mentee_mengikuti_paket_mentor(): void
    {
        Storage::fake('public');

        foreach (['pro' => [10, 403], 'studio' => [15, 201]] as $plan => [$limitMb, $status]) {
            [$mentor, $mentee, $workspace, $pairing] = $this->makeClassroom($plan);
            $task = Task::create(['mentor_id' => $mentor->id, 'pairing_id' => $pairing->id, 'title' => 'Tugas', 'description' => '-', 'due_date' => now()->addWeek(), 'status' => 'published']);

            Sanctum::actingAs($mentee);
            $this->getJson('/api/workspace/me')->assertJsonPath('data.limits.max_file_size_mb', $limitMb);
            $response = $this->postJson('/api/submissions', ['task_id' => $task->id, 'file' => UploadedFile::fake()->create('laporan.pdf', 12 * 1024, 'application/pdf')])
                ->assertStatus($status);

            if ($status === 403) {
                // Mentee tidak bisa membeli paket, jadi pesannya tidak boleh menyuruh upgrade
                $this->assertStringContainsString('10 MB', $response->json('message'));
                $this->assertStringNotContainsStringIgnoringCase('upgrade', $response->json('message'));
            } else {
                $this->postJson('/api/submissions', ['task_id' => $task->id, 'file' => UploadedFile::fake()->create('besar.pdf', 16 * 1024, 'application/pdf')])
                    ->assertUnprocessable();
            }
        }
    }

    private function startRoom(User $mentor): string
    {
        Sanctum::actingAs($mentor);

        return $this->postJson('/api/live-rooms', ['title' => 'Sesi Uji'])->assertCreated()->json('data.room_code');
    }

    public function test_sesi_live_berakhir_otomatis_saat_batas_durasi_habis(): void
    {
        [$mentor, $mentee] = $this->makeClassroom('starter');
        $code = $this->startRoom($mentor);
        $this->postJson("/api/live-rooms/{$code}/join")->assertOk();
        Sanctum::actingAs($mentee);
        $this->postJson("/api/live-rooms/{$code}/join")->assertOk();

        $this->travel(44)->minutes();
        $this->getJson("/api/live-rooms/{$code}/sync")->assertOk()
            ->assertJsonPath('data.room.status', 'live')
            ->assertJsonPath('data.room.remaining_seconds', 60);

        $this->travel(1)->minutes();
        $this->getJson("/api/live-rooms/{$code}/sync")->assertOk()
            ->assertJsonPath('data.room.status', 'ended')
            ->assertJsonPath('data.room.ended_by_limit', true)
            ->assertJsonPath('data.participants', []);
        $this->postJson("/api/live-rooms/{$code}/join")->assertUnprocessable();

        // Kuota ruang langsung bebas lagi untuk sesi berikutnya
        $this->startRoom($mentor);
    }

    public function test_ruang_lewat_batas_ditutup_walau_langsung_dimasuki_atau_oleh_jadwal(): void
    {
        [$mentor, $mentee] = $this->makeClassroom('starter');
        $code = $this->startRoom($mentor);
        $this->travel(46)->minutes();

        Sanctum::actingAs($mentee);
        $this->assertSame([], $this->getJson('/api/live-rooms')->assertOk()->json('data'));
        $this->postJson("/api/live-rooms/{$code}/join")->assertUnprocessable();

        [$proMentor] = $this->makeClassroom('pro');
        $proCode = $this->startRoom($proMentor);
        $room = LiveRoom::where('room_code', $proCode)->firstOrFail();
        $this->travel(179)->minutes();
        $this->postJson("/api/live-rooms/{$proCode}/join")->assertOk();
        $this->artisan('maccalos:close-stale-live-rooms');
        $this->assertSame('live', $room->fresh()->status);

        $this->travel(2)->minutes();
        $this->artisan('maccalos:close-stale-live-rooms');
        $this->assertSame('ended', $room->fresh()->status);
        $this->assertSame(180, (int) $room->fresh()->started_at->diffInMinutes($room->fresh()->ended_at));
    }

    public function test_sesi_yang_diakhiri_host_tidak_dianggap_habis_waktu(): void
    {
        [$mentor] = $this->makeClassroom('starter');
        $code = $this->startRoom($mentor);
        $this->travel(5)->minutes();
        $this->postJson("/api/live-rooms/{$code}/host-action", ['action' => 'end_room'])->assertOk();

        $this->travel(2)->hours();
        $this->getJson("/api/live-rooms/{$code}/sync")->assertOk()
            ->assertJsonPath('data.room.status', 'ended')
            ->assertJsonPath('data.room.ended_by_limit', false);
    }

    public function test_satu_kursi_live_selalu_disisakan_untuk_mentor(): void
    {
        foreach (['starter' => 2, 'pro' => 6] as $plan => $capacity) {
            [$mentor, $first, $workspace, $pairing] = $this->makeClassroom($plan);
            $code = $this->startRoom($mentor);

            // Semua mentee masuk lebih dulu, mentor paling akhir
            $mentees = [$first];
            while (count($mentees) < $capacity) {
                $mentee = $this->makeUser('Mentee');
                app(QuotaService::class)->addMentee($workspace, $mentee->id);
                $pairing->replicate()->fill(['mentee_id' => $mentee->id])->save();
                $mentees[] = $mentee;
            }
            $late = array_pop($mentees);
            foreach ($mentees as $mentee) {
                Sanctum::actingAs($mentee);
                $this->postJson("/api/live-rooms/{$code}/join")->assertOk();
            }
            Sanctum::actingAs($late);
            $this->postJson("/api/live-rooms/{$code}/join")->assertForbidden();

            Sanctum::actingAs($mentor);
            $this->postJson("/api/live-rooms/{$code}/join")->assertOk()->assertJsonCount($capacity, 'data.participants');

            // Peserta yang sudah di dalam bisa memuat ulang halaman, dan kursi yang ditinggalkan bisa dipakai
            Sanctum::actingAs($first);
            $this->postJson("/api/live-rooms/{$code}/join")->assertOk();
            $this->postJson("/api/live-rooms/{$code}/leave")->assertOk();
            Sanctum::actingAs($late);
            $this->postJson("/api/live-rooms/{$code}/join")->assertOk()->assertJsonCount($capacity, 'data.participants');
        }
    }

    public function test_mentee_yang_terputus_tidak_kembali_ke_kursi_yang_sudah_dipakai(): void
    {
        [$mentor, $first, $workspace, $pairing] = $this->makeClassroom('starter');
        $second = $this->makeUser('Mentee');
        app(QuotaService::class)->addMentee($workspace, $second->id);
        $pairing->replicate()->fill(['mentee_id' => $second->id])->save();
        $code = $this->startRoom($mentor);
        Sanctum::actingAs($first);
        $this->postJson("/api/live-rooms/{$code}/join")->assertOk();

        // Terputus sebentar tanpa ada yang menggantikan: lanjut seperti biasa
        $this->travel(40)->seconds();
        $this->getJson("/api/live-rooms/{$code}/sync")->assertOk()->assertJsonPath('data.seat_lost', false)->assertJsonCount(1, 'data.participants');

        $this->travel(40)->seconds();
        Sanctum::actingAs($second);
        $this->postJson("/api/live-rooms/{$code}/join")->assertOk();
        Sanctum::actingAs($mentor);
        $this->postJson("/api/live-rooms/{$code}/join")->assertOk();

        Sanctum::actingAs($first);
        $this->getJson("/api/live-rooms/{$code}/sync")->assertOk()->assertJsonPath('data.seat_lost', true)->assertJsonCount(2, 'data.participants');
    }

    public function test_admin_menambah_kuota_mentee_untuk_satu_pelanggan(): void
    {
        [$mentor, , $workspace] = $this->makeClassroom('starter');
        [, , $other] = $this->makeClassroom('starter');
        $quota = app(QuotaService::class);
        for ($i = 0; $i < 14; $i++) {
            $quota->addMentee($workspace, $this->makeUser('Mentee')->id);
        }

        Sanctum::actingAs($this->makeUser('Admin'));
        $this->getJson('/api/admin/workspaces?search=' . urlencode($mentor->email))->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $workspace->id)
            ->assertJsonPath('data.0.owner.email', $mentor->email)
            ->assertJsonPath('data.0.plan_title', 'Starter')
            ->assertJsonPath('data.0.mentees', 15)
            ->assertJsonPath('data.0.max_mentees', 15)
            ->assertJsonPath('data.0.extra_mentees', 0);

        $this->patchJson("/api/admin/workspaces/{$workspace->id}/extra-mentees", ['extra_mentees' => 2])->assertOk()
            ->assertJsonPath('data.max_mentees', 17)
            ->assertJsonPath('data.extra_mentees', 2);

        $quota->addMentee($workspace->fresh(), $this->makeUser('Mentee')->id);
        $quota->addMentee($workspace->fresh(), $this->makeUser('Mentee')->id);
        try {
            $quota->addMentee($workspace->fresh(), $this->makeUser('Mentee')->id);
            $this->fail('Mentee ke-18 seharusnya ditolak.');
        } catch (\App\Exceptions\QuotaExceededException $e) {
            $this->assertSame(17, $e->limit);
        }

        // Pelanggan lain tidak terpengaruh, dan tambahan bertahan saat paket diganti
        $this->assertSame(15, $quota->getUsageAndLimits($other)['limits']['max_mentees']);
        $quota->assignSubscription($workspace, \App\Models\SubscriptionPlan::where('code', 'pro')->firstOrFail());
        $this->assertSame(77, $quota->getUsageAndLimits($workspace->fresh())['limits']['max_mentees']);
    }

    public function test_tambahan_kuota_hanya_bisa_diatur_admin_dengan_angka_yang_wajar(): void
    {
        [$mentor, $mentee, $workspace] = $this->makeClassroom('studio');

        foreach ([$mentor, $mentee] as $user) {
            Sanctum::actingAs($user);
            $this->getJson('/api/admin/workspaces')->assertForbidden();
            $this->patchJson("/api/admin/workspaces/{$workspace->id}/extra-mentees", ['extra_mentees' => 5])->assertForbidden();
        }

        Sanctum::actingAs($this->makeUser('Admin'));
        foreach ([-1, 1001, 'banyak', null] as $invalid) {
            $this->patchJson("/api/admin/workspaces/{$workspace->id}/extra-mentees", ['extra_mentees' => $invalid])->assertUnprocessable();
        }
        $this->assertSame(0, (int) $workspace->fresh()->extra_mentees);
    }

    public function test_akun_admin_tidak_bisa_dibuat_dari_pendaftaran(): void
    {
        $this->postJson('/api/register', ['name' => 'X', 'email' => 'x@contoh.test', 'password' => 'Rahasia123!', 'password_confirmation' => 'Rahasia123!', 'role' => 'Admin'])
            ->assertUnprocessable()->assertJsonValidationErrors('role');
        $this->assertSame(0, User::whereHas('roles', fn ($q) => $q->where('name', 'Admin'))->count());
    }
}
