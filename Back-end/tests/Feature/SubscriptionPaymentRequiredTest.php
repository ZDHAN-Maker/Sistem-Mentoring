<?php

namespace Tests\Feature;

use App\Models\MentoringClass;
use App\Models\Role;
use App\Models\User;
use App\Models\Workspace;
use App\Models\WorkspaceMember;
use App\Models\WorkspaceSubscription;
use App\Services\QuotaService;
use Database\Seeders\SubscriptionPlanSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/**
 * Masa coba 3 hari, wajib bayar setelahnya, dan sisa masa aktif tidak hangus saat ganti paket.
 */
class SubscriptionPaymentRequiredTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        foreach (['Admin', 'Mentor', 'Mentee'] as $name) {
            Role::firstOrCreate(['name' => $name]);
        }
        $this->seed(SubscriptionPlanSeeder::class);
        config(['services.midtrans.server_key' => '']);
    }

    private function makeUser(string $role): User
    {
        $user = User::create([
            'name'      => "{$role} Uji",
            'email'     => strtolower($role) . uniqid() . '@test.id',
            'password'  => Hash::make('RahasiaKuat123'),
            'is_active' => true,
        ]);
        $user->roles()->attach(Role::where('name', $role)->value('id'));

        return $user;
    }

    private function registerMentor(string $plan = 'starter'): User
    {
        $email = 'daftar' . uniqid() . '@test.id';
        $this->postJson('/api/register', [
            'name'                  => 'Mentor Baru',
            'email'                 => $email,
            'password'              => 'RahasiaKuat123',
            'password_confirmation' => 'RahasiaKuat123',
            'role'                  => 'Mentor',
            'plan_code'             => $plan,
            'billing_cycle'         => 'monthly',
        ])->assertCreated()
            ->assertJsonPath('data.pending_checkout.plan_code', $plan === 'starter' ? null : $plan);

        return User::where('email', $email)->firstOrFail();
    }

    private function pay(User $mentor, string $plan, string $cycle): void
    {
        Sanctum::actingAs($mentor);
        $invoiceId = $this->postJson('/api/billing/checkout', ['plan_code' => $plan, 'billing_cycle' => $cycle])
            ->assertCreated()
            ->json('data.id');

        Sanctum::actingAs($this->makeUser('Admin'));
        $this->postJson("/api/admin/billing/invoices/{$invoiceId}/approve")->assertOk();
        // Persetujuan ganda tidak boleh menambah masa aktif dua kali
        $this->postJson("/api/admin/billing/invoices/{$invoiceId}/approve")->assertOk();

        Sanctum::actingAs($mentor);
    }

    private function activeSubscription(User $mentor): ?WorkspaceSubscription
    {
        return Workspace::where('owner_id', $mentor->id)->firstOrFail()->activeSubscription()->first();
    }

    public function test_masa_coba_tiga_hari_lalu_wajib_bayar(): void
    {
        $mentor = $this->registerMentor('starter');
        Sanctum::actingAs($mentor);
        $this->getJson('/api/workspace/me')
            ->assertJsonPath('data.subscription.is_trial', true)
            ->assertJsonPath('data.subscription.plan_code', 'starter')
            ->assertJsonPath('data.subscription.days_remaining', 3);
        $this->postJson('/api/classes', ['title' => 'Kelas Coba'])->assertCreated();

        $this->travel(3)->days();
        $this->travel(1)->minutes();
        $this->getJson('/api/workspace/me')
            ->assertOk()
            ->assertJsonPath('data.subscription.is_active', false)
            ->assertJsonPath('data.subscription.ends_at', null)
            ->assertJsonPath('data.is_owner', true);

        foreach (['/api/classes', '/api/tasks', '/api/materials', '/api/schedules', '/api/questions', '/api/exams', '/api/live-rooms', '/api/progress-reports', '/api/certificates', '/api/chat/messages', '/api/workspace/mentors'] as $url) {
            $this->postJson($url, ['title' => 'Coba'])
                ->assertStatus(402)
                ->assertJsonPath('code', 'SUBSCRIPTION_INACTIVE');
        }
        $this->putJson('/api/user/profile', ['name' => 'Nama Baru'])->assertOk();

        $this->pay($mentor, 'starter', 'monthly');

        $this->getJson('/api/workspace/me')
            ->assertJsonPath('data.subscription.is_active', true)
            ->assertJsonPath('data.subscription.is_trial', false)
            ->assertJsonPath('data.subscription.plan_code', 'starter');
        $this->postJson('/api/classes', ['title' => 'Kelas Pertama'])->assertCreated();
    }

    public function test_paket_habis_menjadi_baca_saja_tanpa_starter_gratis(): void
    {
        $mentor = $this->makeUser('Mentor');
        $workspace = app(QuotaService::class)->provisionWorkspaceForMentor($mentor, 'pro');
        $class = MentoringClass::create([
            'workspace_id' => $workspace->id,
            'mentor_id'    => $mentor->id,
            'title'        => 'Kelas Lama',
            'invite_code'  => 'MCLS-LAMA01',
            'status'       => 'active',
        ]);
        $this->activeSubscription($mentor)->update(['ends_at' => now()->subMinute()]);

        Sanctum::actingAs($mentor);
        $this->postJson('/api/classes', ['title' => 'Kelas Baru'])->assertStatus(402);
        $this->putJson("/api/classes/{$class->id}", ['title' => 'Ganti'])->assertStatus(402);

        $me = $this->getJson('/api/workspace/me')->assertOk()->assertJsonPath('data.subscription.is_active', false);
        $this->assertStringContainsString('Pro', $me->json('data.subscription.expired_notice'));
        $this->assertNull($this->activeSubscription($mentor));

        // Data tetap bisa dibaca
        $this->getJson('/api/classes')->assertOk()->assertSee('Kelas Lama');

        // Mentee tidak bisa menambah beban workspace yang tidak dibayar
        Sanctum::actingAs($this->makeUser('Mentee'));
        $this->postJson('/api/classes/join', ['invite_code' => 'MCLS-LAMA01'])
            ->assertStatus(402)
            ->assertJsonPath('code', 'WORKSPACE_INACTIVE');

        $this->pay($mentor, 'pro', 'monthly');
        $this->postJson('/api/classes', ['title' => 'Kelas Baru'])->assertCreated();
    }

    public function test_perpanjangan_menambah_masa_aktif_dari_tanggal_berakhir(): void
    {
        $this->freezeSecond();
        $mentor = $this->makeUser('Mentor');
        app(QuotaService::class)->provisionWorkspaceForMentor($mentor, 'pro');
        $endsAt = now()->addDays(3);
        $this->activeSubscription($mentor)->update(['ends_at' => $endsAt]);

        $this->pay($mentor, 'pro', 'yearly');
        $this->assertEquals($endsAt->copy()->addYear(), $this->activeSubscription($mentor)->ends_at);

        $this->pay($mentor, 'pro', 'monthly');
        $this->assertEquals($endsAt->copy()->addYear()->addMonth(), $this->activeSubscription($mentor)->ends_at);
        $this->assertSame(1, WorkspaceSubscription::where('status', 'active')->count());

        // Yang sudah habis dihitung dari tanggal bayar
        $this->activeSubscription($mentor)->update(['ends_at' => now()->subDays(10)]);
        $this->pay($mentor, 'pro', 'monthly');
        $this->assertEquals(now()->addMonth(), $this->activeSubscription($mentor)->ends_at);
    }

    public function test_mentor_undangan_studio_tidak_perlu_membayar_sendiri(): void
    {
        $studio = app(QuotaService::class)->provisionWorkspaceForMentor($this->makeUser('Mentor'), 'studio');
        $mentor = $this->registerMentor('starter');
        WorkspaceMember::create([
            'workspace_id' => $studio->id, 'user_id' => $mentor->id, 'role' => 'mentor', 'status' => 'active',
        ]);

        Sanctum::actingAs($mentor);
        $this->postJson('/api/classes', ['title' => 'Kelas Tim'])
            ->assertCreated()
            ->assertJsonPath('data.workspace_id', $studio->id);
        $this->getJson('/api/workspace/me')->assertJsonPath('data.is_owner', false);
    }

    public function test_membayar_saat_masa_coba_langsung_aktif_dan_sisa_coba_ditambahkan(): void
    {
        $this->freezeSecond();
        $mentor = $this->registerMentor('pro');
        $this->travel(1)->days();
        $this->pay($mentor, 'pro', 'monthly');

        $sub = $this->activeSubscription($mentor);
        $this->assertSame('pro', $sub->plan->code);
        $this->assertFalse($sub->is_trial);
        $this->assertEquals(now()->addDays(2)->addMonth(), $sub->ends_at);
    }

    public function test_naik_paket_langsung_aktif_dan_sisa_hari_dikonversi(): void
    {
        $this->freezeSecond();
        $mentor = $this->makeUser('Mentor');
        app(QuotaService::class)->provisionWorkspaceForMentor($mentor, 'pro', 'yearly');
        $this->activeSubscription($mentor)->update(['ends_at' => now()->addDays(299)]);

        // 299 hari Pro (99.000) = 99 hari Studio (299.000)
        Sanctum::actingAs($mentor);
        $this->getJson('/api/workspace/me')
            ->assertJsonPath('data.plan_changes.studio.mode', 'upgrade')
            ->assertJsonPath('data.plan_changes.studio.bonus_days', 99)
            ->assertJsonPath('data.plan_changes.pro.mode', 'renew')
            ->assertJsonPath('data.plan_changes.starter.mode', 'downgrade');

        $this->pay($mentor, 'studio', 'monthly');
        $sub = $this->activeSubscription($mentor);
        $this->assertSame('studio', $sub->plan->code);
        $this->assertEquals(now()->addDays(99)->addMonth(), $sub->ends_at);
    }

    public function test_turun_paket_dijadwalkan_setelah_paket_sekarang_berakhir(): void
    {
        $this->freezeSecond();
        $mentor = $this->makeUser('Mentor');
        $workspace = app(QuotaService::class)->provisionWorkspaceForMentor($mentor, 'studio');
        $studioEnds = now()->addDays(20);
        $this->activeSubscription($mentor)->update(['ends_at' => $studioEnds]);

        $this->pay($mentor, 'starter', 'monthly');
        $this->pay($mentor, 'pro', 'monthly');

        $starter = WorkspaceSubscription::where('status', 'scheduled')->orderBy('starts_at')->firstOrFail();
        $pro = WorkspaceSubscription::where('status', 'scheduled')->latest('starts_at')->firstOrFail();
        $this->assertEquals([$studioEnds, $studioEnds->copy()->addMonth()], [$starter->starts_at, $starter->ends_at]);
        $this->assertEquals($starter->ends_at, $pro->starts_at);
        $this->getJson('/api/workspace/me')
            ->assertJsonPath('data.subscription.plan_code', 'studio')
            ->assertJsonPath('data.subscription.next_plan.plan_title', 'Starter');

        // Memperpanjang Studio menggeser jadwal tanpa memotong lamanya
        $starterSeconds = $starter->starts_at->diffInSeconds($starter->ends_at);
        $this->pay($mentor, 'studio', 'monthly');
        $newStudioEnds = $studioEnds->copy()->addMonth();
        $this->assertEquals($newStudioEnds, $starter->fresh()->starts_at);
        $this->assertEquals($starterSeconds, $starter->starts_at->diffInSeconds($starter->fresh()->ends_at) - $starter->starts_at->diffInSeconds($starter->fresh()->starts_at));
        $this->assertEquals($starter->fresh()->ends_at, $pro->fresh()->starts_at);

        // Studio berakhir: mentor tetap bisa bekerja dan Starter otomatis aktif
        $this->travelTo($newStudioEnds->copy()->addMinute());
        Sanctum::actingAs($mentor);
        $this->postJson('/api/classes', ['title' => 'Kelas Starter'])->assertCreated();
        $this->assertSame('starter', $this->activeSubscription($mentor)->plan->code);

        // Perintah harian juga memindahkan ke paket terakhir, lalu akhirnya tidak aktif
        $this->travelTo($pro->fresh()->starts_at->copy()->addMinute());
        $this->artisan('maccalos:expire-subscriptions')->assertSuccessful();
        $this->assertSame('pro', $this->activeSubscription($mentor)->plan->code);
        $this->travelTo($pro->fresh()->ends_at->copy()->addMinute());
        $this->artisan('maccalos:expire-subscriptions')->assertSuccessful();
        $this->assertFalse(app(QuotaService::class)->hasActiveSubscription($workspace));
    }
}
