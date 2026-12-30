<?php

namespace App\Http\Controllers;

use App\Exceptions\QuotaExceededException;
use App\Models\PushSubscription;
use App\Services\QuotaService;
use App\Services\WebPushService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PushSubscriptionController extends Controller
{
    protected $webPushService;

    public function __construct(WebPushService $webPushService, protected QuotaService $quotaService)
    {
        $this->webPushService = $webPushService;
    }

    /**
     * GET /api/push-subscriptions/vapid-key
     * Mengambil VAPID Public Key untuk pendaftaran Service Worker browser
     */
    public function getVapidPublicKey(): JsonResponse
    {
        return response()->json([
            'status'     => 'success',
            'public_key' => $this->webPushService->getPublicKey(),
        ]);
    }

    /**
     * POST /api/push-subscriptions
     * Mendaftarkan langganan Push Browser (Endpoint & Keys) milik user
     */
    public function store(Request $request): JsonResponse
    {
        $request->validate([
            'endpoint'    => ['required', 'url:https', 'max:1000'],
            'keys.p256dh' => ['required', 'string', 'max:500'],
            'keys.auth'   => ['required', 'string', 'max:500'],
        ]);

        // Blokir host lokal / private IP untuk mencegah SSRF
        $host = parse_url($request->endpoint, PHP_URL_HOST);
        if (!$host || in_array(strtolower($host), ['localhost', '127.0.0.1', '::1'])) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Endpoint push tidak valid.',
            ], 422);
        }

        $ip = filter_var($host, FILTER_VALIDATE_IP) ? $host : gethostbyname($host);
        if (filter_var($ip, FILTER_VALIDATE_IP, FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE) === false) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Endpoint push tidak diizinkan.',
            ], 422);
        }

        $user = $request->user();

        $existing = PushSubscription::where('endpoint', $request->endpoint)->first();
        if ($existing && (int) $existing->user_id !== (int) $user->id) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Endpoint push ini sudah terdaftar pada akun lain.',
            ], 409);
        }

        $subscription = PushSubscription::updateOrCreate(
            [
                'endpoint' => $request->endpoint,
                'user_id'  => $user->id,
            ],
            [
                'public_key'       => $request->input('keys.p256dh'),
                'auth_token'       => $request->input('keys.auth'),
                'content_encoding' => $request->input('content_encoding', 'aesgcm'),
            ]
        );

        return response()->json([
            'status'  => 'success',
            'message' => 'Langganan notifikasi web push berhasil didaftarkan.',
            'data'    => $subscription,
        ], 201);
    }

    /**
     * DELETE /api/push-subscriptions
     * Menghapus langganan Push Browser
     */
    public function destroy(Request $request): JsonResponse
    {
        $request->validate([
            'endpoint' => 'required|string',
        ]);

        PushSubscription::where('endpoint', $request->endpoint)
            ->where('user_id', $request->user()->id)
            ->delete();

        return response()->json([
            'status'  => 'success',
            'message' => 'Langganan notifikasi push berhasil dihapus.',
        ]);
    }

    /**
     * POST /api/push-subscriptions/test
     * Mengirim notifikasi uji coba langsung ke browser
     */
    public function sendTestPush(Request $request): JsonResponse
    {
        $user = $request->user();
        if (!$this->quotaService->canExportAndPush($user)) {
            return (new QuotaExceededException('web_push', 0, 0, 'starter', 'Notifikasi Web Push tersedia mulai paket Pro.'))->toResponse();
        }

        $roleSlug = strtolower($user->roles->first()->name ?? 'mentee');

        $sentCount = $this->webPushService->sendToUser(
            $user,
            "🎉 Uji Coba Notifikasi VAPID Maccalos",
            "Notifikasi push desktop aktif! Anda akan menerima update tugas, materi baru, dan jadwal bimbingan secara instan.",
            [
                'url'  => "/{$roleSlug}-dashboard",
                'type' => 'test_push',
            ]
        );

        return response()->json([
            'status'  => 'success',
            'message' => "Notifikasi uji coba dikirim ke {$sentCount} perangkat browser aktif.",
            'sent_devices' => $sentCount,
        ]);
    }
}
