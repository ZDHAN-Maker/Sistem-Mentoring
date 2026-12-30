<?php

namespace Tests\Feature;

use App\Models\PaymentTransaction;
use App\Models\Role;
use App\Models\User;
use Database\Seeders\SubscriptionPlanSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class BillingGatewayTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->assertSame('sqlite', config('database.default'));
        $this->assertSame(':memory:', config('database.connections.sqlite.database'));
    }

    public function test_mentor_cannot_self_upgrade_for_free_via_register_or_workspace_endpoint(): void
    {
        $this->seed(SubscriptionPlanSeeder::class);
        Role::create(['name' => 'Mentor']);

        $reg = $this->postJson('/api/register', [
            'name'                  => 'Mentor Gratis',
            'email'                 => 'mentor-free@maccalos.test',
            'password'              => 'password123',
            'password_confirmation' => 'password123',
            'role'                  => 'Mentor',
            'plan_code'             => 'studio',
            'billing_cycle'         => 'yearly',
        ])->assertCreated();

        $this->assertSame('studio', $reg->json('data.pending_checkout.plan_code'));

        $mentor = User::where('email', 'mentor-free@maccalos.test')->firstOrFail();
        Sanctum::actingAs($mentor);

        // Workspace only gets the short Starter trial until a payment is verified
        $this->getJson('/api/workspace/me')
            ->assertOk()
            ->assertJsonPath('data.subscription.is_trial', true)
            ->assertJsonPath('data.subscription.plan_code', 'starter')
            ->assertJsonPath('data.limits.max_mentees', 15);

        // Direct self-upgrade endpoint is blocked for Mentors (403 role middleware)
        $this->postJson('/api/workspace/subscription', [
            'plan_code'     => 'studio',
            'billing_cycle' => 'yearly',
        ])->assertStatus(403);
    }

    public function test_midtrans_checkout_and_signed_webhook_activate_workspace_idempotently(): void
    {
        $this->seed(SubscriptionPlanSeeder::class);
        $mentorRole = Role::create(['name' => 'Mentor']);

        config([
            'services.midtrans.server_key'    => 'SB-Mid-server-test-key',
            'services.midtrans.client_key'    => 'SB-Mid-client-test-key',
            'services.midtrans.is_production' => false,
        ]);

        Http::fake([
            'https://app.sandbox.midtrans.com/snap/v1/transactions' => Http::response([
                'token'        => 'snap-tok-xyz-123',
                'redirect_url' => 'https://app.sandbox.midtrans.com/snap/v2/vtweb/snap-tok-xyz-123',
            ], 201),
        ]);

        $mentor = User::create([
            'name'      => 'Mentor Midtrans',
            'email'     => 'mentor-snap@maccalos.test',
            'password'  => bcrypt('password123'),
            'is_active' => true,
        ]);
        $mentor->roles()->attach($mentorRole->id);
        Sanctum::actingAs($mentor);

        // Ensure workspace provisioned
        $this->getJson('/api/workspace/me')->assertOk();

        // 1. Checkout Pro Yearly (10 months = 990000)
        $checkout = $this->postJson('/api/billing/checkout', [
            'plan_code'     => 'pro',
            'billing_cycle' => 'yearly',
        ])->assertCreated();

        $invoiceNumber = $checkout->json('data.invoice_number');
        $this->assertSame(990000, $checkout->json('data.amount'));
        $this->assertSame('midtrans', $checkout->json('data.gateway'));
        $this->assertSame('snap-tok-xyz-123', $checkout->json('data.snap_token'));

        // 2. Tampered Midtrans signature must return 401
        $this->postJson('/api/webhooks/midtrans', [
            'order_id'           => $invoiceNumber,
            'status_code'        => '200',
            'gross_amount'       => '990000.00',
            'transaction_status' => 'settlement',
            'signature_key'      => 'invalid-signature',
        ])->assertStatus(401);

        // 3. Valid Midtrans settlement webhook activates Pro workspace
        $sig = hash('sha512', $invoiceNumber . '200' . '990000.00' . 'SB-Mid-server-test-key');
        $this->postJson('/api/webhooks/midtrans', [
            'order_id'           => $invoiceNumber,
            'status_code'        => '200',
            'gross_amount'       => '990000.00',
            'transaction_status' => 'settlement',
            'payment_type'       => 'qris',
            'transaction_id'     => 'mid-trx-001',
            'signature_key'      => $sig,
        ])->assertOk()->assertJsonPath('data.status', 'paid');

        // Re-sending webhook is safe & idempotent
        $this->postJson('/api/webhooks/midtrans', [
            'order_id'           => $invoiceNumber,
            'status_code'        => '200',
            'gross_amount'       => '990000.00',
            'transaction_status' => 'settlement',
            'payment_type'       => 'qris',
            'transaction_id'     => 'mid-trx-001',
            'signature_key'      => $sig,
        ])->assertOk()->assertJsonPath('data.status', 'paid');

        Sanctum::actingAs($mentor);
        $this->getJson('/api/workspace/me')
            ->assertOk()
            ->assertJsonPath('data.subscription.plan_code', 'pro')
            ->assertJsonPath('data.limits.max_mentees', 75)
            ->assertJsonPath('data.limits.max_storage_mb', 1024);
    }

    public function test_manual_fallback_invoice_and_admin_approval(): void
    {
        $this->seed(SubscriptionPlanSeeder::class);
        $adminRole  = Role::create(['name' => 'Admin']);
        $mentorRole = Role::create(['name' => 'Mentor']);

        config(['services.midtrans.server_key' => '']);

        $admin = User::create([
            'name'      => 'Admin Maccalos',
            'email'     => 'admin-billing@maccalos.test',
            'password'  => bcrypt('password123'),
            'is_active' => true,
        ]);
        $admin->roles()->attach($adminRole->id);

        $mentor = User::create([
            'name'      => 'Mentor Manual',
            'email'     => 'mentor-manual@maccalos.test',
            'password'  => bcrypt('password123'),
            'is_active' => true,
        ]);
        $mentor->roles()->attach($mentorRole->id);

        Sanctum::actingAs($mentor);
        $this->getJson('/api/workspace/me')->assertOk();

        $checkout = $this->postJson('/api/billing/checkout', [
            'plan_code'     => 'studio',
            'billing_cycle' => 'monthly',
        ])->assertCreated();

        $txId = $checkout->json('data.id');
        $this->assertSame('manual', $checkout->json('data.gateway'));
        $this->assertSame(299000, $checkout->json('data.amount'));

        // Admin approves manual invoice -> Studio activated
        Sanctum::actingAs($admin);
        $this->postJson("/api/admin/billing/invoices/{$txId}/approve")
            ->assertOk()
            ->assertJsonPath('data.status', 'paid');

        $tx = PaymentTransaction::findOrFail($txId);
        $this->assertSame($admin->id, $tx->approved_by);

        Sanctum::actingAs($mentor);
        $this->getJson('/api/workspace/me')
            ->assertOk()
            ->assertJsonPath('data.subscription.plan_code', 'studio')
            ->assertJsonPath('data.limits.max_mentees', 250)
            ->assertJsonPath('data.limits.max_concurrent_live_rooms', 3);
    }
}
