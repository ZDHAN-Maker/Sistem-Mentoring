<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Services\NotificationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Auth\Access\AuthorizationException;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;
use Exception;

class NotificationController extends Controller
{
    protected $notificationService;

    public function __construct(NotificationService $notificationService)
    {
        $this->notificationService = $notificationService;
    }

    /**
     * GET /api/notifications
     * Mengambil daftar notifikasi
     */
    public function index(Request $request): JsonResponse
    {
        try {
            $filters = $request->only(['unread_only', 'per_page']);
            $notifications = $this->notificationService->getUserNotifications($request->user(), $filters);

            $badges = $this->notificationService->getBadgeSummary($request->user());

            return response()->json([
                'status'  => 'success',
                'message' => 'Daftar notifikasi berhasil diambil.',
                'data'    => $notifications->items(),
                'meta'    => [
                    'current_page' => $notifications->currentPage(),
                    'last_page'    => $notifications->lastPage(),
                    'per_page'     => $notifications->perPage(),
                    'total'        => $notifications->total(),
                    'unread_count' => $badges['unread_notifications'],
                    'badges'       => $badges,
                ]
            ], 200);
        } catch (Exception $e) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Terjadi kesalahan saat mengambil notifikasi.'
            ], 500);
        }
    }

    /**
     * GET /api/notifications/badges
     * Ringkasan angka badge menu Sidebar untuk semua role.
     */
    public function badges(Request $request): JsonResponse
    {
        return response()->json([
            'status' => 'success',
            'data'   => $this->notificationService->getBadgeSummary($request->user()),
        ]);
    }

    /**
     * PATCH /api/notifications/{id}/read
     * Menandai satu notifikasi telah dibaca
     */
    public function markAsRead(Request $request, int $id): JsonResponse
    {
        try {
            $notification = $this->notificationService->markAsRead($id, $request->user());

            return response()->json([
                'status'  => 'success',
                'message' => 'Notifikasi ditandai telah dibaca.',
                'data'    => $notification,
                'badges'  => $this->notificationService->getBadgeSummary($request->user()),
            ], 200);
        } catch (NotFoundHttpException $e) {
            return response()->json(['status' => 'error', 'message' => \App\Support\SafeError::message($e)], 404);
        } catch (AuthorizationException $e) {
            return response()->json(['status' => 'forbidden', 'message' => \App\Support\SafeError::message($e)], 403);
        }
    }

    /**
     * PATCH /api/notifications/read-all
     * Menandai semua notifikasi telah dibaca
     */
    public function markAllAsRead(Request $request): JsonResponse
    {
        try {
            $updatedCount = $this->notificationService->markAllAsRead($request->user());

            return response()->json([
                'status'  => 'success',
                'message' => "Berhasil menandai $updatedCount notifikasi sebagai telah dibaca.",
                'badges'  => $this->notificationService->getBadgeSummary($request->user()),
            ], 200);
        } catch (Exception $e) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Terjadi kesalahan sistem.'
            ], 500);
        }
    }

    /**
     * POST /api/notifications/broadcast
     * Admin: menyiarkan pengumuman ke seluruh user atau role tertentu
     */
    public function broadcast(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'title'       => 'required|string|max:150',
            'message'     => 'required|string|max:1000',
            'target_role' => 'nullable|string|in:all,Mentor,Mentee,Admin',
        ]);

        try {
            $query = \App\Models\User::query()->where('is_active', true);
            if (!empty($validated['target_role']) && $validated['target_role'] !== 'all') {
                $query->whereHas('roles', fn($q) => $q->where('name', $validated['target_role']));
            }

            $sent = 0;
            foreach ($query->lazyById(200) as $targetUser) {
                $this->notificationService->sendNotification(
                    $targetUser,
                    $validated['title'],
                    $validated['message'],
                    'announcement'
                );
                $sent++;
            }

            return response()->json([
                'status'  => 'success',
                'message' => 'Pengumuman berhasil disiarkan ke ' . $sent . ' pengguna.',
            ], 201);
        } catch (Exception $e) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Gagal menyiarkan pengumuman: ' . \App\Support\SafeError::message($e)
            ], 500);
        }
    }

    /**
     * DELETE /api/notifications/{id}
     * Menghapus notifikasi
     */
    public function destroy(Request $request, int $id): JsonResponse
    {
        try {
            $this->notificationService->deleteNotification($id, $request->user());

            return response()->json([
                'status'  => 'success',
                'message' => 'Notifikasi berhasil dihapus.',
                'badges'  => $this->notificationService->getBadgeSummary($request->user()),
            ], 200);
        } catch (NotFoundHttpException $e) {
            return response()->json(['status' => 'error', 'message' => \App\Support\SafeError::message($e)], 404);
        } catch (AuthorizationException $e) {
            return response()->json(['status' => 'forbidden', 'message' => \App\Support\SafeError::message($e)], 403);
        }
    }
}
