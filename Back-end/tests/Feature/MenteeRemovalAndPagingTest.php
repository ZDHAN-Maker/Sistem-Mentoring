<?php

namespace Tests\Feature;

use App\Models\MentoringClass;
use App\Models\Pairing;
use App\Models\ProgressReport;
use App\Models\Role;
use App\Models\Schedule;
use App\Models\Submission;
use App\Models\Task;
use App\Models\User;
use App\Models\Workspace;
use App\Models\WorkspaceMember;
use App\Models\WorkspaceSubscription;
use App\Services\QuotaService;
use Database\Seeders\SubscriptionPlanSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/**
 * Mengakhiri bimbingan membebaskan kuota mentee, dan daftar panjang bisa dimuat utuh per halaman.
 */
class MenteeRemovalAndPagingTest extends TestCase
{
    use RefreshDatabase;

    private User $mentor;
    private Workspace $workspace;
    private MentoringClass $class;

    protected function setUp(): void
    {
        parent::setUp();
        foreach (['Admin', 'Mentor', 'Mentee'] as $name) {
            Role::firstOrCreate(['name' => $name]);
        }
        $this->seed(SubscriptionPlanSeeder::class);

        $this->mentor = $this->makeUser('Mentor');
        $this->workspace = app(QuotaService::class)->provisionWorkspaceForMentor($this->mentor, 'starter');
        $this->class = $this->makeClass($this->mentor, $this->workspace);
        $this->setMenteeLimit(2);
    }

    private function makeUser(string $role): User
    {
        $user = User::factory()->create(['is_active' => true]);
        $user->roles()->attach(Role::where('name', $role)->value('id'));

        return $user;
    }

    private function makeClass(User $mentor, Workspace $workspace): MentoringClass
    {
        return MentoringClass::create([
            'workspace_id' => $workspace->id,
            'mentor_id'    => $mentor->id,
            'title'        => 'Kelas Uji',
            'invite_code'  => strtoupper(substr(uniqid(), -8)),
            'status'       => 'active',
        ]);
    }

    private function setMenteeLimit(int $limit): void
    {
        $sub = WorkspaceSubscription::where('workspace_id', $this->workspace->id)->firstOrFail();
        $sub->update(['limits_snapshot' => array_merge($sub->limits_snapshot, ['max_mentees' => $limit])]);
    }

    private function join(User $mentee)
    {
        Sanctum::actingAs($mentee);

        return $this->postJson('/api/classes/join', ['invite_code' => $this->class->invite_code]);
    }

    private function pairingOf(User $mentee): Pairing
    {
        return Pairing::where('mentee_id', $mentee->id)->latest('id')->firstOrFail();
    }

    private function usedMentees(): int
    {
        return app(QuotaService::class)->getUsageAndLimits($this->workspace->fresh())['usage']['mentees'];
    }

    public function test_mentor_mengeluarkan_mentee_dan_kuota_langsung_lega(): void
    {
        [$a, $b, $c] = [$this->makeUser('Mentee'), $this->makeUser('Mentee'), $this->makeUser('Mentee')];
        $this->join($a)->assertCreated();
        $this->join($b)->assertCreated();
        $this->join($c)->assertForbidden()->assertJsonPath('code', 'QUOTA_EXCEEDED');

        $pairing = $this->pairingOf($a);
        $future = Schedule::create(['pairing_id' => $pairing->id, 'title' => 'Nanti', 'start_time' => now()->addDay(), 'end_time' => now()->addDay()->addHour(), 'status' => 'planned']);
        $past = Schedule::create(['pairing_id' => $pairing->id, 'title' => 'Lalu', 'start_time' => now()->subDay(), 'end_time' => now()->subDay()->addHour(), 'status' => 'completed']);

        Sanctum::actingAs($this->mentor);
        $this->patchJson("/api/pairings/{$pairing->id}/complete", ['completion_status' => 'berhenti_awal', 'completion_notes' => 'Pindah kota'])
            ->assertOk()
            ->assertJsonPath('data.status', 'completed')
            ->assertJsonPath('data.completion_status', 'berhenti_awal');
        $this->assertSame(1, $this->usedMentees());
        $this->assertSame('cancelled', $future->fresh()->status);
        $this->assertSame('completed', $past->fresh()->status);
        $this->patchJson("/api/pairings/{$pairing->id}/complete")->assertStatus(400);

        $this->join($c)->assertCreated();
        $this->assertSame(2, $this->usedMentees());

        // Mentee lama ditolak saat penuh, dan tepat dihitung lagi begitu ada tempat
        $this->join($a)->assertForbidden()->assertJsonPath('code', 'QUOTA_EXCEEDED');
        Sanctum::actingAs($this->mentor);
        $this->patchJson("/api/pairings/{$this->pairingOf($b)->id}/complete")->assertOk();
        $this->join($a)->assertCreated();
        $this->assertSame(2, $this->usedMentees());
        $this->assertSame('active', WorkspaceMember::where('user_id', $a->id)->value('status'));
    }

    public function test_admin_menyelesaikan_dan_memperpanjang_mengikuti_kuota(): void
    {
        [$a, $b, $c] = [$this->makeUser('Mentee'), $this->makeUser('Mentee'), $this->makeUser('Mentee')];
        $this->join($a)->assertCreated();
        $this->join($b)->assertCreated();
        $pairing = $this->pairingOf($a);

        Sanctum::actingAs($this->makeUser('Admin'));
        $admin = auth()->user();
        $this->patchJson("/api/pairings/{$pairing->id}/complete", ['certificate_eligible' => true])->assertOk();
        $this->assertSame(1, $this->usedMentees());

        $this->join($c)->assertCreated();
        Sanctum::actingAs($admin);
        // Menghidupkan lagi bimbingan lama tidak boleh menembus kuota
        $this->patchJson("/api/pairings/{$pairing->id}/extend", ['additional_months' => 1])->assertForbidden()->assertJsonPath('code', 'QUOTA_EXCEEDED');
        $this->assertSame('completed', $pairing->fresh()->status);

        $this->patchJson("/api/pairings/{$this->pairingOf($c)->id}/complete")->assertOk();
        $this->patchJson("/api/pairings/{$pairing->id}/extend", ['additional_months' => 1])->assertOk();
        $this->assertSame('active', $pairing->fresh()->status);
        $this->assertSame(2, $this->usedMentees());
    }

    public function test_mentor_lain_dan_mentee_tidak_bisa_mengeluarkan(): void
    {
        $mentee = $this->makeUser('Mentee');
        $this->join($mentee)->assertCreated();
        $pairing = $this->pairingOf($mentee);

        $this->patchJson("/api/pairings/{$pairing->id}/complete")->assertForbidden();
        Sanctum::actingAs($this->makeUser('Mentor'));
        $this->patchJson("/api/pairings/{$pairing->id}/complete")->assertForbidden();
        $this->getJson('/api/pairings')->assertForbidden();
        $this->patchJson("/api/pairings/{$pairing->id}/extend", ['additional_months' => 1])->assertForbidden();
        $this->assertSame('active', $pairing->fresh()->status);
    }

    public function test_mentor_tanpa_paket_aktif_tetap_bisa_mengeluarkan_mentee(): void
    {
        $mentee = $this->makeUser('Mentee');
        $this->join($mentee)->assertCreated();
        WorkspaceSubscription::where('workspace_id', $this->workspace->id)->update(['status' => 'expired', 'ends_at' => now()->subDay()]);

        Sanctum::actingAs($this->mentor);
        $this->patchJson("/api/pairings/{$this->pairingOf($mentee)->id}/complete")->assertOk();
    }

    public function test_mentee_yang_sudah_selesai_tidak_menerima_atau_mengirim_tugas(): void
    {
        $mentee = $this->makeUser('Mentee');
        $this->join($mentee)->assertCreated();
        $pairing = $this->pairingOf($mentee);
        $task = Task::create(['pairing_id' => $pairing->id, 'mentor_id' => $this->mentor->id, 'title' => 'Lama', 'type' => 'text', 'status' => 'published']);

        Sanctum::actingAs($this->mentor);
        $this->patchJson("/api/pairings/{$pairing->id}/complete")->assertOk();
        $this->postJson('/api/tasks', ['pairing_ids' => [$pairing->id], 'title' => 'Baru', 'type' => 'text', 'status' => 'published'])->assertForbidden();
        $this->assertSame(1, Task::count());

        Sanctum::actingAs($mentee);
        $this->postJson('/api/submissions', ['task_id' => $task->id, 'answer' => 'Telat']);
        $this->assertSame(0, Submission::count());
        $this->getJson('/api/tasks')->assertOk()->assertJsonPath('meta.total', 1);
    }

    public function test_migrasi_membebaskan_kuota_dari_bimbingan_yang_selesai_sebelumnya(): void
    {
        [$a, $b] = [$this->makeUser('Mentee'), $this->makeUser('Mentee')];
        $this->join($a)->assertCreated();
        $this->join($b)->assertCreated();
        $this->pairingOf($a)->update(['status' => 'completed']);
        $this->assertSame(2, $this->usedMentees());

        (require database_path('migrations/2026_12_30_000002_release_quota_of_finished_mentees.php'))->up();

        $this->assertSame(1, $this->usedMentees());
        $this->assertSame('active', WorkspaceMember::where('user_id', $b->id)->value('status'));
        $this->assertSame('active', WorkspaceMember::where('user_id', $this->mentor->id)->value('status'));
    }

    public function test_daftar_lebih_dari_200_baris_bisa_dimuat_utuh(): void
    {
        $mentee = $this->makeUser('Mentee');
        $this->join($mentee)->assertCreated();
        $pairing = $this->pairingOf($mentee);
        for ($i = 0; $i < 240; $i++) {
            $task = Task::create(['pairing_id' => $pairing->id, 'mentor_id' => $this->mentor->id, 'title' => "Tugas {$i}", 'type' => 'text', 'status' => 'published']);
            Submission::create(['task_id' => $task->id, 'mentee_id' => $mentee->id, 'answer' => 'x', 'status' => 'submitted']);
            // Semua bertanggal sama: urutan antarhalaman harus tetap pasti
            ProgressReport::create(['pairing_id' => $pairing->id, 'mentor_id' => $this->mentor->id, 'report_date' => '2026-12-30', 'note' => "Catatan {$i}"]);
        }

        Sanctum::actingAs($this->mentor);
        foreach (['tasks', 'submissions', 'progress-reports'] as $list) {
            $first = $this->getJson("/api/{$list}?per_page=200&page=1")->assertOk()->assertJsonPath('meta.last_page', 2);
            $second = $this->getJson("/api/{$list}?per_page=200&page=2")->assertOk();
            $ids = array_merge(array_column($first->json('data'), 'id'), array_column($second->json('data'), 'id'));
            $this->assertCount(240, array_unique($ids), $list);
            $sorted = $ids;
            rsort($sorted);
            $this->assertSame($sorted, $ids, $list);
        }
    }
}
