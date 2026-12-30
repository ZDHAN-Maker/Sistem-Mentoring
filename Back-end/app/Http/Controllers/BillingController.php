<?php

namespace App\Http\Controllers;

use App\Models\PaymentTransaction;
use App\Models\SubscriptionPlan;
use App\Services\MidtransService;
use App\Services\QuotaService;
use Exception;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class BillingController extends Controller
{
    public function __construct(
        protected QuotaService $quotaService,
        protected MidtransService $midtransService
    ) {
    }

    /**
     * GET /api/billing/config
     * Konfigurasi Midtrans Snap Client (tanpa server_key) untuk frontend.
     */
    public function config(): JsonResponse
    {
        return response()->json([
            'status' => 'success',
            'data'   => $this->midtransService->getClientConfig(),
        ]);
    }

    /**
     * GET /api/billing/invoices
     * Daftar invoice pembayaran workspace milik user saat ini.
     */
    public function myInvoices(Request $request): JsonResponse
    {
        $user = $request->user();
        $workspace = $this->quotaService->resolveWorkspaceForUser($user);

        $query = PaymentTransaction::with('plan:id,code,title')
            ->orderByDesc('id');

        if ($workspace) {
            $query->where('workspace_id', $workspace->id);
        } else {
            $query->where('user_id', $user->id);
        }

        return response()->json([
            'status' => 'success',
            'data'   => $query->limit(25)->get(),
            'config' => $this->midtransService->getClientConfig(),
        ]);
    }

    /**
     * POST /api/billing/checkout
     * Membuat invoice checkout & Snap token Midtrans (atau fallback invoice manual jika API key kosong).
     */
    public function checkout(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'plan_code'     => 'required|string|in:starter,pro,studio,mentorship',
            'billing_cycle' => 'nullable|string|in:monthly,yearly',
        ]);

        $user = $request->user();
        $workspace = $this->quotaService->resolveWorkspaceForUser($user);

        if (!$workspace || ((int) $workspace->owner_id !== (int) $user->id && !$user->hasRole('Admin'))) {
            return response()->json([
                'status'  => 'forbidden',
                'message' => 'Hanya pemilik workspace yang dapat melakukan pembayaran langganan.',
            ], 403);
        }

        $planCode = $this->quotaService->normalizePlanCode($validated['plan_code']);
        $billingCycle = ($validated['billing_cycle'] ?? 'yearly') === 'yearly' ? 'yearly' : 'monthly';
        $plan = SubscriptionPlan::where('code', $planCode)->firstOrFail();
        $amount = $this->midtransService->calculateAmount($plan, $billingCycle);

        // Reuse invoice pending yang sama dalam 30 menit terakhir agar tidak menumpuk
        $existingPending = PaymentTransaction::where('workspace_id', $workspace->id)
            ->where('plan_code', $planCode)
            ->where('billing_cycle', $billingCycle)
            ->where('status', 'pending')
            ->where('created_at', '>=', now()->subMinutes(30))
            ->latest('id')
            ->first();

        $gatewayMode = $this->midtransService->isConfigured() ? 'midtrans' : 'manual';

        if ($existingPending && $existingPending->gateway === $gatewayMode && (int) $existingPending->amount === $amount) {
            return response()->json([
                'status'  => 'success',
                'message' => $gatewayMode === 'midtrans'
                    ? 'Melanjutkan invoice pembayaran yang masih aktif.'
                    : 'Invoice pembayaran menunggu konfirmasi Admin.',
                'data'    => $existingPending->load('plan:id,code,title'),
                'config'  => $this->midtransService->getClientConfig(),
            ]);
        }

        $tx = PaymentTransaction::create([
            'invoice_number'       => $this->generateInvoiceNumber(),
            'workspace_id'         => $workspace->id,
            'user_id'              => $user->id,
            'subscription_plan_id' => $plan->id,
            'plan_code'            => $planCode,
            'billing_cycle'        => $billingCycle,
            'amount'               => $amount,
            'status'               => 'pending',
            'gateway'              => $gatewayMode,
            'expires_at'           => now()->addDay(),
            'metadata'             => [
                'workspace_name' => $workspace->name,
                'plan_title'     => $plan->title,
            ],
        ]);

        if ($gatewayMode === 'midtrans') {
            try {
                $snap = $this->midtransService->createSnapTransaction($tx, $user, $plan);
                $tx->update([
                    'snap_token'  => $snap['snap_token'],
                    'payment_url' => $snap['redirect_url'],
                ]);
            } catch (Exception $e) {
                $tx->update(['status' => 'failed', 'metadata' => ['error' => $e->getMessage()]]);

                return response()->json([
                    'status'  => 'error',
                    'message' => 'Gagal membuat sesi pembayaran Midtrans: ' . \App\Support\SafeError::message($e),
                ], 502);
            }
        }

        return response()->json([
            'status'  => 'success',
            'message' => $gatewayMode === 'midtrans'
                ? 'Sesi pembayaran Midtrans siap dibuka (QRIS, DANA, e-wallet & VA).'
                : 'Invoice berhasil dibuat. Selesaikan pembayaran & konfirmasi melalui Admin Maccalos.',
            'data'    => $tx->fresh()->load('plan:id,code,title'),
            'config'  => $this->midtransService->getClientConfig(),
        ], 201);
    }

    /**
     * POST /api/billing/invoices/{invoice}/refresh-status
     * Sinkronisasi manual status transaksi ke API Midtrans setelah user menyelesaikan Snap.
     */
    public function refreshStatus(Request $request, PaymentTransaction $invoice): JsonResponse
    {
        $user = $request->user();
        $workspace = $this->quotaService->resolveWorkspaceForUser($user);

        if (!$user->hasRole('Admin') && (int) $invoice->user_id !== (int) $user->id && (!$workspace || (int) $invoice->workspace_id !== (int) $workspace->id)) {
            return response()->json(['status' => 'forbidden', 'message' => 'Akses invoice ditolak.'], 403);
        }

        if ($invoice->status === 'paid') {
            return response()->json([
                'status'  => 'success',
                'message' => 'Invoice sudah lunas dan paket telah aktif.',
                'data'    => $invoice->load('plan:id,code,title'),
            ]);
        }

        if ($invoice->gateway !== 'midtrans' || !$this->midtransService->isConfigured()) {
            return response()->json([
                'status'  => 'success',
                'message' => 'Invoice manual sedang menunggu verifikasi Admin.',
                'data'    => $invoice->load('plan:id,code,title'),
            ]);
        }

        try {
            $remote = $this->midtransService->fetchMidtransStatus($invoice->invoice_number);
            $updated = $this->midtransService->syncTransactionFromMidtransPayload($invoice, $remote);

            return response()->json([
                'status'  => 'success',
                'message' => $updated->status === 'paid'
                    ? 'Pembayaran terkonfirmasi lunas! Masa aktif paket Anda sudah diperbarui.'
                    : 'Status invoice diperbarui (' . $updated->status . ').',
                'data'    => $updated->load('plan:id,code,title'),
            ]);
        } catch (Exception $e) {
            return response()->json([
                'status'  => 'error',
                'message' => \App\Support\SafeError::message($e),
            ], 400);
        }
    }

    /**
     * POST /api/webhooks/midtrans
     * Endpoint publik penerima notifikasi pembayaran resmi dari server Midtrans.
     */
    public function handleMidtransWebhook(Request $request): JsonResponse
    {
        if (!$this->midtransService->isConfigured()) {
            return response()->json([
                'status'  => 'error',
                'message' => 'MIDTRANS_SERVER_KEY belum dikonfigurasi.',
            ], 503);
        }

        $payload = $request->all();
        if (!$this->midtransService->verifyWebhookSignature($payload)) {
            return response()->json([
                'status'  => 'unauthorized',
                'message' => 'Invalid Midtrans webhook signature.',
            ], 401);
        }

        $orderId = (string) ($payload['order_id'] ?? '');
        $tx = PaymentTransaction::where('invoice_number', $orderId)->first();
        if (!$tx) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Invoice tidak ditemukan.',
            ], 404);
        }

        // Guard nominal agar amount webhook sesuai invoice di DB
        $grossAmount = (int) round((float) ($payload['gross_amount'] ?? 0));
        if ($grossAmount > 0 && (int) $tx->amount !== $grossAmount) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Nominal transaksi webhook tidak sesuai invoice.',
            ], 422);
        }

        $updated = $this->midtransService->syncTransactionFromMidtransPayload($tx, $payload);

        return response()->json([
            'status'  => 'success',
            'message' => 'Webhook Midtrans diproses.',
            'data'    => [
                'invoice_number' => $updated->invoice_number,
                'status'         => $updated->status,
            ],
        ]);
    }

    /**
     * GET /api/admin/billing/invoices
     */
    public function adminIndex(Request $request): JsonResponse
    {
        $status = $request->query('status');
        $query = PaymentTransaction::with([
            'user:id,name,email,phone',
            'workspace:id,name,slug,status',
            'plan:id,code,title',
            'approver:id,name',
        ])->orderByDesc('id');

        if ($status && in_array($status, ['pending', 'paid', 'expired', 'failed', 'cancelled'], true)) {
            $query->where('status', $status);
        }

        return response()->json([
            'status' => 'success',
            'data'   => $query->limit(100)->get(),
        ]);
    }

    /**
     * POST /api/admin/billing/invoices/{invoice}/approve
     */
    public function adminApprove(Request $request, PaymentTransaction $invoice): JsonResponse
    {
        if ($invoice->status === 'paid') {
            return response()->json([
                'status'  => 'success',
                'message' => 'Invoice ini sudah berstatus lunas.',
                'data'    => $invoice->load(['user:id,name,email', 'workspace:id,name', 'plan:id,code,title']),
            ]);
        }

        $updated = $this->midtransService->activateTransaction(
            $invoice,
            $invoice->gateway === 'midtrans' ? 'midtrans' : 'manual',
            $invoice->payment_method ?: 'manual_admin_approval',
            $invoice->external_transaction_id,
            [],
            (int) $request->user()->id
        );

        return response()->json([
            'status'  => 'success',
            'message' => "Invoice {$updated->invoice_number} disetujui. Masa aktif paket workspace sudah diperbarui.",
            'data'    => $updated->load(['user:id,name,email', 'workspace:id,name', 'plan:id,code,title']),
        ]);
    }

    /**
     * POST /api/admin/billing/invoices/{invoice}/reject
     */
    public function adminReject(PaymentTransaction $invoice): JsonResponse
    {
        if ($invoice->status === 'paid') {
            return response()->json([
                'status'  => 'error',
                'message' => 'Invoice yang sudah lunas tidak dapat dibatalkan.',
            ], 422);
        }

        $invoice->update(['status' => 'cancelled']);

        return response()->json([
            'status'  => 'success',
            'message' => "Invoice {$invoice->invoice_number} dibatalkan.",
            'data'    => $invoice->fresh()->load(['user:id,name,email', 'workspace:id,name', 'plan:id,code,title']),
        ]);
    }

    protected function generateInvoiceNumber(): string
    {
        do {
            $code = 'MCLS-INV-' . now()->format('Ymd') . '-' . strtoupper(Str::random(5));
        } while (PaymentTransaction::where('invoice_number', $code)->exists());

        return $code;
    }
}
