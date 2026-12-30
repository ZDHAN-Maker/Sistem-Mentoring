<?php

namespace Tests\Feature;

use App\Models\MentoringClass;
use App\Models\Notification;
use App\Models\Pairing;
use App\Models\Role;
use App\Models\Submission;
use App\Models\Task;
use App\Models\User;
use App\Models\Workspace;
use App\Models\WorkspaceMember;
use App\Services\QuotaService;
use Database\Seeders\SubscriptionPlanSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/**
 * Panel Studio: pemilik mengelola timnya sendiri tanpa bisa menyentuh pelanggan lain.
 */
class WorkspacePanelTest extends TestCase
{
    use RefreshDatabase;

    private User $owner;
    private User $colleague;
    private User $mentee;
    private Workspace $workspace;
    private Pairing $pairing;

    protected function setUp(): void
    {
        parent::setUp();
        foreach (['Admin', 'Mentor', 'Mentee'] as $name) {
            Role::firstOrCreate(['name' => $name]);
        }
        $this->seed(SubscriptionPlanSeeder::class);

        [$this->owner, $this->workspace] = $this->makeOwner('studio');
        $this->colleague = $this->addToTeam($this->workspace);
        $this->mentee = $this->makeUser('Mentee');
        $this->pairing = $this->pair($this->workspace, $this->owner, $this->mentee);
    }

    private function makeUser(string $role): User
    {
        $user = User::factory()->create(['is_active' => true]);
        $user->roles()->attach(Role::where('name', $role)->value('id'));

        return $user;
    }

    private function makeOwner(string $plan): array
    {
        $owner = $this->makeUser('Mentor');

        return [$owner, app(QuotaService::class)->provisionWorkspaceForMentor($owner, $plan)];
    }

    private function addToTeam(Workspace $workspace): User
    {
        $mentor = $this->makeUser('Mentor');
        WorkspaceMember::create(['workspace_id' => $workspace->id, 'user_id' => $mentor->id, 'role' => 'mentor', 'status' => 'active', 'joined_at' => now()]);

        return $mentor;
    }

    private function pair(Workspace $workspace, User $mentor, User $mentee): Pairing
    {
        app(QuotaService::class)->addMentee($workspace, $mentee->id);

        return Pairing::create(['workspace_id' => $workspace->id, 'mentor_id' => $mentor->id, 'mentee_id' => $mentee->id, 'duration_months' => 1, 'status' => 'active', 'started_at' => now(), 'ended_at' => now()->addMonth()]);
    }

    private function makeClass(Workspace $workspace, User $mentor): MentoringClass
    {
        return MentoringClass::create(['workspace_id' => $workspace->id, 'mentor_id' => $mentor->id, 'title' => 'Kelas Uji', 'invite_code' => strtoupper(uniqid()), 'status' => 'active']);
    }

    private function submit(Pairing $pairing, array $attributes = []): Submission
    {
        $task = Task::create(['pairing_id' => $pairing->id, 'mentor_id' => $pairing->mentor_id, 'title' => 'Tugas', 'type' => 'text', 'status' => 'published']);

        return Submission::create(array_merge(['task_id' => $task->id, 'mentee_id' => $pairing->mentee_id, 'answer' => 'x', 'status' => 'submitted'], $attributes));
    }

    public function test_panel_hanya_berisi_workspace_sendiri(): void
    {
        [$other, $otherWorkspace] = $this->makeOwner('studio');
        $otherPairing = $this->pair($otherWorkspace, $other, $this->makeUser('Mentee'));
        $this->submit($otherPairing, ['status' => 'graded', 'grade' => 10]);
        $this->submit($this->pairing, ['status' => 'graded', 'grade' => 80, 'reviewed_by' => $this->owner->id]);
        $this->submit($this->pairing, ['status' => 'reviewed', 'grade' => 91]);
        $this->submit($this->pairing);

        Sanctum::actingAs($this->owner);
        $this->getJson('/api/workspace/panel')->assertOk()
            ->assertJsonCount(2, 'data.mentors')
            ->assertJsonCount(1, 'data.mentees')
            ->assertJsonPath('data.mentors.0.active_mentees', 1)
            ->assertJsonPath('data.mentors.0.pending_reviews', 1)
            ->assertJsonPath('data.mentees.0.mentee.id', $this->mentee->id)
            ->assertJsonPath('data.mentees.0.average_grade', 85.5);
        $this->getJson('/api/workspace/submissions?per_page=200')->assertOk()
            ->assertJsonPath('meta.total', 3)
            ->assertJsonPath('data.0.is_graded', false)
            ->assertJsonPath('data.2.reviewer', $this->owner->name);

        // Data pelanggan lain ditolak di setiap aksi
        $this->postJson('/api/workspace/pairings', ['mentee_id' => $otherPairing->mentee_id, 'mentor_id' => $this->owner->id])->assertStatus(422);
        $this->postJson('/api/workspace/pairings', ['mentee_id' => $this->mentee->id, 'mentor_id' => $other->id])->assertStatus(422);
        $this->postJson('/api/workspace/pairings', ['mentee_id' => $this->mentee->id, 'mentor_id' => $this->colleague->id, 'class_id' => $this->makeClass($otherWorkspace, $other)->id])->assertStatus(422);
        $this->patchJson("/api/pairings/{$otherPairing->id}/complete")->assertForbidden();
        $foreign = $this->addToTeam($otherWorkspace);
        $this->deleteJson('/api/workspace/mentors/' . WorkspaceMember::where('user_id', $foreign->id)->value('id'))->assertNotFound();
        $this->getJson('/api/pairings')->assertForbidden();
        $this->assertSame($this->owner->id, $this->pairing->fresh()->mentor_id);
    }

    public function test_anggota_tim_dan_mentee_tidak_bisa_membuka_panel(): void
    {
        foreach ([$this->colleague, $this->mentee] as $user) {
            Sanctum::actingAs($user);
            $this->getJson('/api/workspace/panel')->assertForbidden();
            $this->getJson('/api/workspace/submissions')->assertForbidden();
            $this->postJson('/api/workspace/broadcast', ['title' => 'a', 'message' => 'b', 'target' => 'all'])->assertForbidden();
            $this->postJson('/api/workspace/pairings', ['mentee_id' => $this->mentee->id, 'mentor_id' => $this->colleague->id])->assertForbidden();
        }
    }

    public function test_memindahkan_mentee_membawa_tugas_dan_penilaian(): void
    {
        $submission = $this->submit($this->pairing);
        $class = $this->makeClass($this->workspace, $this->colleague);

        Sanctum::actingAs($this->owner);
        $this->postJson('/api/workspace/pairings', ['mentee_id' => $this->mentee->id, 'mentor_id' => $this->colleague->id, 'class_id' => $class->id])
            ->assertOk()
            ->assertJsonPath('message', "{$this->mentee->name} sekarang dibimbing oleh {$this->colleague->name}.");

        $this->assertSame(1, Pairing::count());
        $this->assertSame($class->id, $this->pairing->fresh()->class_id);
        $this->assertSame(1, Notification::where('user_id', $this->mentee->id)->count());
        $this->assertSame(1, Notification::where('user_id', $this->colleague->id)->count());

        Sanctum::actingAs($this->colleague);
        $this->patchJson("/api/submissions/{$submission->id}/review", ['grade' => 88, 'feedback' => 'Bagus', 'status' => 'completed'])->assertOk();
        $this->assertSame('graded', $submission->fresh()->status);
    }

    public function test_mentee_yang_sudah_selesai_bisa_dipasangkan_lagi(): void
    {
        Sanctum::actingAs($this->owner);
        // Mentor tim yang punya workspace berbayar sendiri tetap membimbing di workspace tim
        app(QuotaService::class)->provisionWorkspaceForMentor($this->colleague, 'pro');
        $this->patchJson("/api/pairings/{$this->pairing->id}/complete")->assertOk();
        $this->postJson('/api/workspace/pairings', ['mentee_id' => $this->mentee->id, 'mentor_id' => $this->colleague->id])->assertOk();

        $new = Pairing::latest('id')->first();
        $this->assertSame([$this->workspace->id, $this->colleague->id, 'active'], [$new->workspace_id, $new->mentor_id, $new->status]);
        $this->getJson('/api/workspace/panel')->assertJsonCount(1, 'data.mentees')->assertJsonPath('data.mentees.0.pairing_id', $new->id);

        // Pemilik boleh mengakhiri bimbingan mentor lain di timnya
        $this->patchJson("/api/pairings/{$new->id}/complete")->assertOk();
    }

    public function test_mengeluarkan_mentor_setelah_menteenya_dipindahkan(): void
    {
        $this->pairing->update(['mentor_id' => $this->colleague->id]);
        $class = $this->makeClass($this->workspace, $this->colleague);
        $member = WorkspaceMember::where('user_id', $this->colleague->id)->first();
        $ownerMember = WorkspaceMember::where('user_id', $this->owner->id)->first();

        Sanctum::actingAs($this->owner);
        $this->deleteJson("/api/workspace/mentors/{$ownerMember->id}")->assertNotFound();
        $this->deleteJson("/api/workspace/mentors/{$member->id}")->assertStatus(422);
        $this->postJson('/api/workspace/pairings', ['mentee_id' => $this->mentee->id, 'mentor_id' => $this->owner->id])->assertOk();
        $this->deleteJson("/api/workspace/mentors/{$member->id}")->assertOk();

        $this->assertSame($this->owner->id, $class->fresh()->mentor_id);
        $this->getJson('/api/workspace/me')->assertJsonPath('data.usage.mentors', 1)->assertJsonCount(1, 'data.members');
        Sanctum::actingAs($this->colleague);
        $this->getJson('/api/workspace/me')->assertJsonPath('data.is_owner', true)->assertJsonPath('data.subscription.is_active', false);
    }

    public function test_broadcast_hanya_ke_anggota_workspace(): void
    {
        [$other, $otherWorkspace] = $this->makeOwner('studio');
        $this->pair($otherWorkspace, $other, $this->makeUser('Mentee'));
        $finished = $this->makeUser('Mentee');
        $this->pair($this->workspace, $this->owner, $finished)->update(['status' => 'completed']);

        Sanctum::actingAs($this->owner);
        $send = fn (string $target) => $this->postJson('/api/workspace/broadcast', ['title' => 'Libur', 'message' => 'Besok libur', 'target' => $target]);
        $send('all')->assertOk()->assertJsonPath('message', 'Pengumuman terkirim ke 2 orang.');
        $this->assertEqualsCanonicalizing([$this->colleague->id, $this->mentee->id], Notification::pluck('user_id')->all());
        $this->assertSame("{$this->workspace->name}: Libur", Notification::first()->title);

        $send('mentees')->assertOk();
        $this->assertSame(2, Notification::where('user_id', $this->mentee->id)->count());
        $this->assertSame(1, Notification::where('user_id', $this->colleague->id)->count());
    }

    public function test_fitur_studio_ditolak_di_paket_pro(): void
    {
        [$pro, $workspace] = $this->makeOwner('pro');
        $pairing = $this->pair($workspace, $pro, $this->makeUser('Mentee'));

        Sanctum::actingAs($pro);
        $this->postJson('/api/workspace/broadcast', ['title' => 'a', 'message' => 'b', 'target' => 'all'])->assertForbidden()->assertJsonPath('code', 'QUOTA_EXCEEDED');
        $this->getJson('/api/workspace/submissions')->assertForbidden();

        // Sisa tim dari paket Studio lama masih bisa dibereskan
        $pairing->update(['mentor_id' => $this->addToTeam($workspace)->id]);
        $this->postJson('/api/workspace/pairings', ['mentee_id' => $pairing->mentee_id, 'mentor_id' => $pro->id])->assertOk();
    }

    public function test_mentee_tidak_melihat_data_mentee_lain(): void
    {
        $friend = $this->makeUser('Mentee');
        $this->pair($this->workspace, $this->owner, $friend);

        Sanctum::actingAs($this->mentee);
        $this->assertStringNotContainsString($friend->email, $this->getJson('/api/workspace/me')->assertOk()->getContent());
    }
}
