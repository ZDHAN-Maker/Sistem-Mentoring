<?php

namespace App\Http\Controllers;

use App\Models\SubscriptionPlan;
use App\Models\Workspace;
use App\Services\QuotaService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class InternalWebhookController extends Controller
{
    public function __construct(protected QuotaService $quotaService)
    {
    }

    /**
     * POST /api/internal/webhooks/subscription
     * Endpoint penerima sinkronisasi langganan dari Induk SaaS (Parent Control Plane).
     */
    public function handleSubscription(Request $request): JsonResponse
    {
        $secret = (string) config('services.parent_saas.webhook_secret', '');
        if (empty($secret)) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Webhook secret Induk SaaS belum dikonfigurasi.',
            ], 503);
        }

        $signature = (string) $request->header('X-Maccalos-Signature', '');
        $expected  = hash_hmac('sha256', $request->getContent(), $secret);
        if (!hash_equals($expected, $signature)) {
            return response()->json([
                'status'  => 'unauthorized',
                'message' => 'Invalid webhook signature.',
            ], 401);
        }

        $validated = $request->validate([
            'event'                    => 'required|string|in:subscription.activated,subscription.upgraded,workspace.suspended,workspace.reactivated',
            'external_tenant_id'       => 'required|string|max:120',
            'plan_code'                => 'nullable|string|in:starter,pro,studio',
            'billing_cycle'            => 'nullable|string|in:monthly,yearly',
            'external_subscription_id' => 'nullable|string|max:120',
        ]);

        $workspace = Workspace::where('external_tenant_id', $validated['external_tenant_id'])->first();
        if (!$workspace) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Workspace dengan external_tenant_id tersebut tidak ditemukan.',
            ], 404);
        }

        if ($validated['event'] === 'workspace.suspended') {
            $workspace->update(['status' => 'suspended']);
        } elseif ($validated['event'] === 'workspace.reactivated') {
            $workspace->update(['status' => 'active']);
        } elseif (!empty($validated['plan_code'])) {
            $plan = SubscriptionPlan::where('code', $validated['plan_code'])->firstOrFail();
            $this->quotaService->assignSubscription(
                $workspace,
                $plan,
                $validated['billing_cycle'] ?? 'monthly',
                $validated['external_subscription_id'] ?? null
            );
            $workspace->update(['status' => 'active']);
        }

        return response()->json([
            'status'  => 'success',
            'message' => 'Webhook Induk SaaS berhasil diproses.',
        ]);
    }
}
