<?php

namespace App\Http\Middleware;

use App\Services\QuotaService;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Mentor tanpa paket aktif hanya bisa melihat dan menghapus data. Mentee dan Admin tidak dibatasi.
 */
class EnsureActiveSubscription
{
    public function __construct(protected QuotaService $quotaService)
    {
    }

    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();
        if ($request->isMethodSafe() || $request->isMethod('DELETE') || !$user->hasRole('Mentor') || $user->hasRole('Admin')) {
            return $next($request);
        }

        $workspace = $this->quotaService->resolveWorkspaceForUser($user);
        if (!$workspace || $this->quotaService->hasActiveSubscription($workspace)) {
            return $next($request);
        }

        return response()->json([
            'status'  => 'payment_required',
            'code'    => 'SUBSCRIPTION_INACTIVE',
            'message' => (int) $workspace->owner_id === (int) $user->id
                ? 'Paket workspace Anda belum aktif. Selesaikan pembayaran di Pengaturan > Paket & Kuota untuk melanjutkan. Data Anda tetap tersimpan.'
                : 'Paket workspace ini sedang tidak aktif. Minta pemilik workspace menyelesaikan pembayaran.',
        ], 402);
    }
}
