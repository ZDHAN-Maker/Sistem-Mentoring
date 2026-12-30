<?php

namespace App\Services;

use App\Models\PaymentTransaction;
use App\Models\SubscriptionPlan;
use App\Models\User;
use App\Models\Workspace;
use Exception;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;

class MidtransService
{
    public function __construct(
        protected QuotaService $quotaService,
        protected NotificationService $notificationService
    ) {
    }

    public function isConfigured(): bool
    {
        return trim((string) config('services.midtrans.server_key', '')) !== '';
    }

    public function isProduction(): bool
    {
        return (bool) config('services.midtrans.is_production', false);
    }

    public function getClientConfig(): array
    {
        $configured = $this->isConfigured();
        $isProd = $this->isProduction();

        return [
            'gateway_mode'        => $configured ? 'midtrans' : 'manual',
            'client_key'          => $configured ? (string) config('services.midtrans.client_key', '') : '',
            'is_production'       => $isProd,
            'snap_js_url'         => $isProd
                ? 'https://app.midtrans.com/snap/snap.js'
                : 'https://app.sandbox.midtrans.com/snap/snap.js',
            'manual_payment_note' => (string) config('services.midtrans.manual_payment_note'),
        ];
    }

    /**
     * Hitung nominal harga resmi di server (Tahunan = 10 bulan untuk 12 bulan / gratis 2 bulan).
     */
    public function calculateAmount(SubscriptionPlan $plan, string $billingCycle): int
    {
        $base = (int) $plan->numeric_price;
        if ($base <= 0) {
            return 0;
        }

        return $billingCycle === 'yearly' ? ($base * 10) : $base;
    }

    /**
     * Membuat transaksi Snap Midtrans (mendukung QRIS, DANA, e-wallet & VA).
     */
    public function createSnapTransaction(
        PaymentTransaction $tx,
        User $user,
        SubscriptionPlan $plan
    ): array {
        $serverKey = trim((string) config('services.midtrans.server_key', ''));
        if ($serverKey === '') {
            throw new Exception('MIDTRANS_SERVER_KEY belum dikonfigurasi.');
        }

        $endpoint = $this->isProduction()
            ? 'https://app.midtrans.com/snap/v1/transactions'
            : 'https://app.sandbox.midtrans.com/snap/v1/transactions';

        $frontendUrl = config('app.frontend_url');
        $cycleLabel = $tx->billing_cycle === 'yearly' ? 'Tahunan (Gratis 2 Bln)' : 'Bulanan';

        $payload = [
            'transaction_details' => [
                'order_id'     => $tx->invoice_number,
                'gross_amount' => (int) $tx->amount,
            ],
            'item_details' => [
                [
                    'id'       => "maccalos-{$tx->plan_code}-{$tx->billing_cycle}",
                    'price'    => (int) $tx->amount,
                    'quantity' => 1,
                    'name'     => mb_substr("Maccalos {$plan->title} - {$cycleLabel}", 0, 50),
                ],
            ],
            'customer_details' => [
                'first_name' => $user->name,
                'email'      => $user->email,
                'phone'      => $user->phone ?: '',
            ],
            'callbacks' => [
                'finish' => "{$frontendUrl}/mentor-dashboard/settings?tab=workspace&invoice={$tx->invoice_number}",
            ],
        ];

        $response = Http::withBasicAuth($serverKey, '')
            ->acceptJson()
            ->timeout(20)
            ->post($endpoint, $payload);

        if (!$response->successful()) {
            $body = $response->json();
            $msg = is_array($body['error_messages'] ?? null)
                ? implode('; ', $body['error_messages'])
                : ($body['status_message'] ?? 'Gagal menghubungi API Midtrans.');
            throw new Exception($msg);
        }

        $data = $response->json();

        return [
            'snap_token'   => $data['token'] ?? null,
            'redirect_url' => $data['redirect_url'] ?? null,
            'raw'          => $data,
        ];
    }

    /**
     * Cek status transaksi langsung ke Midtrans Core API v2.
     */
    public function fetchMidtransStatus(string $orderId): array
    {
        $serverKey = trim((string) config('services.midtrans.server_key', ''));
        if ($serverKey === '') {
            throw new Exception('MIDTRANS_SERVER_KEY belum dikonfigurasi.');
        }

        $endpoint = $this->isProduction()
            ? "https://api.midtrans.com/v2/{$orderId}/status"
            : "https://api.sandbox.midtrans.com/v2/{$orderId}/status";

        $response = Http::withBasicAuth($serverKey, '')
            ->acceptJson()
            ->timeout(15)
            ->get($endpoint);

        if (!$response->successful()) {
            throw new Exception('Status transaksi Midtrans belum tersedia atau gagal diambil.');
        }

        return $response->json();
    }

    /**
     * Verifikasi signature webhook resmi Midtrans (SHA-512).
     */
    public function verifyWebhookSignature(array $payload): bool
    {
        $serverKey = trim((string) config('services.midtrans.server_key', ''));
        if ($serverKey === '') {
            return false;
        }

        $orderId     = (string) ($payload['order_id'] ?? '');
        $statusCode  = (string) ($payload['status_code'] ?? '');
        $grossAmount = (string) ($payload['gross_amount'] ?? '');
        $signature   = (string) ($payload['signature_key'] ?? '');

        if ($orderId === '' || $statusCode === '' || $grossAmount === '' || $signature === '') {
            return false;
        }

        $expected = hash('sha512', $orderId . $statusCode . $grossAmount . $serverKey);

        return hash_equals($expected, $signature);
    }

    /**
     * Terjemahkan payload status Midtrans dan perbarui status + aktivasi paket workspace secara idempoten.
     */
    public function syncTransactionFromMidtransPayload(PaymentTransaction $tx, array $payload): PaymentTransaction
    {
        $trxStatus   = strtolower((string) ($payload['transaction_status'] ?? ''));
        $fraudStatus = strtolower((string) ($payload['fraud_status'] ?? ''));
        $paymentType = $payload['payment_type'] ?? null;
        $externalId  = $payload['transaction_id'] ?? null;

        $isPaid = ($trxStatus === 'settlement')
            || ($trxStatus === 'capture' && ($fraudStatus === '' || $fraudStatus === 'accept'));

        if ($isPaid) {
            return $this->activateTransaction($tx, 'midtrans', $paymentType, $externalId, $payload);
        }

        if ($trxStatus === 'expire') {
            if ($tx->status === 'pending') {
                $tx->update([
                    'status'         => 'expired',
                    'payment_method' => $paymentType ?? $tx->payment_method,
                    'raw_webhook'    => $payload,
                ]);
            }
        } elseif (in_array($trxStatus, ['deny', 'cancel', 'failure'], true)) {
            if ($tx->status === 'pending') {
                $tx->update([
                    'status'         => $trxStatus === 'cancel' ? 'cancelled' : 'failed',
                    'payment_method' => $paymentType ?? $tx->payment_method,
                    'raw_webhook'    => $payload,
                ]);
            }
        } elseif ($trxStatus === 'pending') {
            $tx->update([
                'payment_method'          => $paymentType ?? $tx->payment_method,
                'external_transaction_id' => $externalId ?? $tx->external_transaction_id,
                'raw_webhook'             => $payload,
            ]);
        }

        return $tx->fresh();
    }

    /**
     * Mengaktifkan transaksi lunas + upgrade paket workspace secara atomik dan idempoten.
     */
    public function activateTransaction(
        PaymentTransaction $tx,
        string $gateway,
        ?string $paymentMethod = null,
        ?string $externalId = null,
        array $rawWebhook = [],
        ?int $approvedBy = null
    ): PaymentTransaction {
        return DB::transaction(function () use ($tx, $gateway, $paymentMethod, $externalId, $rawWebhook, $approvedBy) {
            $locked = PaymentTransaction::where('id', $tx->id)->lockForUpdate()->firstOrFail();

            if ($locked->status === 'paid') {
                return $locked;
            }

            $plan = SubscriptionPlan::findOrFail($locked->subscription_plan_id);
            $workspace = $locked->workspace_id
                ? Workspace::where('id', $locked->workspace_id)->lockForUpdate()->first()
                : $this->quotaService->resolveWorkspaceForUser($locked->user);

            $subscription = null;
            if ($workspace) {
                $subscription = $this->quotaService->assignSubscription(
                    $workspace,
                    $plan,
                    $locked->billing_cycle,
                    $externalId ?: $locked->invoice_number,
                    preserveRemaining: true
                );
                $workspace->update(['status' => 'active']);
            }

            $locked->update([
                'workspace_id'            => $workspace?->id ?? $locked->workspace_id,
                'status'                  => 'paid',
                'gateway'                 => $gateway,
                'payment_method'          => $paymentMethod ?? $locked->payment_method,
                'external_transaction_id' => $externalId ?? $locked->external_transaction_id,
                'raw_webhook'             => !empty($rawWebhook) ? $rawWebhook : $locked->raw_webhook,
                'paid_at'                 => now(),
                'approved_by'             => $approvedBy ?? $locked->approved_by,
            ]);

            if ($locked->user) {
                try {
                    $cycleLabel = $locked->billing_cycle === 'yearly' ? 'Tahunan' : 'Bulanan';
                    $this->notificationService->sendNotification(
                        $locked->user,
                        "Pembayaran Berhasil: Paket {$plan->title}",
                        "Invoice {$locked->invoice_number} senilai Rp " . number_format($locked->amount, 0, ',', '.') . " telah lunas. Paket {$plan->title} ({$cycleLabel}) " . match ($subscription?->status) {
                            'scheduled' => "akan aktif mulai {$subscription->starts_at->format('d M Y')} sampai {$subscription->ends_at->format('d M Y')}.",
                            'active'    => "aktif di workspace Anda sampai {$subscription->ends_at->format('d M Y')}.",
                            default     => 'tercatat.',
                        },
                        'billing_paid',
                        $locked
                    );
                } catch (Exception) {
                    // Do not fail payment activation if notification delivery fails
                }
            }

            return $locked->fresh();
        });
    }
}
