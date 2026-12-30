<?php

namespace App\Services;

use App\Jobs\SendWebPushJob;
use App\Models\ChatMessage;
use App\Models\Notification;
use App\Models\PaymentTransaction;
use App\Models\PushSubscription;
use App\Models\Submission;
use App\Models\Task;
use App\Models\User;
use App\Services\WebPushService;
use App\Support\PerPage;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Auth\Access\AuthorizationException;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;
use Illuminate\Database\Eloquent\Model;

class NotificationService
{
    // Kelompok notifikasi yang bisa dimatikan pengguna => jenis notifikasi di dalamnya
    public const MUTABLE_GROUPS = [
        'task'       => ['new_task'],
        'grade'      => ['submission_reviewed', 'progress_report_created'],
        'submission' => ['submission_submitted'],
        'schedule'   => ['schedule_created', 'schedule_updated', 'schedule_reminder'],
    ];

    protected $webPushService;

    public function __construct(WebPushService $webPushService, protected QuotaService $quotaService)
    {
        $this->webPushService = $webPushService;
    }

    /**
     * FUNGSI INTERNAL: Mengirim notifikasi ke database & Web Push VAPID browser.
     * Mengembalikan null bila penerima mematikan jenis notifikasi ini.
     */
    public function sendNotification(User $user, string $title, string $message, string $type, ?Model $reference = null): ?Notification
    {
        foreach ($user->muted_notifications ?? [] as $group) {
            if (in_array($type, self::MUTABLE_GROUPS[$group] ?? [], true)) {
                return null;
            }
        }

        $notification = Notification::create([
            'user_id'        => $user->id,
            'title'          => $title,
            'message'        => $message,
            'type'           => $type,
            'reference_type' => $reference ? get_class($reference) : null,
            'reference_id'   => $reference ? $reference->getKey() : null,
            'is_read'        => false,
        ]);

        // Kirim Web Push VAPID ke perangkat penerima lewat antrean
        try {
            if (!$this->webPushService->isConfigured()
                || !PushSubscription::where('user_id', $user->id)->exists()
                || !$this->quotaService->canExportAndPush($user)) {
                return $notification;
            }

            $roleSlug = strtolower($user->roles()->value('name') ?? 'mentee');
            $url = "/{$roleSlug}-dashboard";
            $t = strtolower($type);

            if (str_contains($t, 'task')) {
                $url = $roleSlug === 'mentor' ? '/mentor-dashboard/tasks' : '/mentee-dashboard/tasks';
            } elseif (str_contains($t, 'schedule')) {
                $url = $roleSlug === 'mentor' ? '/mentor-dashboard/schedules' : ($roleSlug === 'admin' ? '/admin-dashboard/schedules' : '/mentee-dashboard/schedule');
            } elseif (str_contains($t, 'submission_reviewed')) {
                $url = '/mentee-dashboard/tasks';
            } elseif (str_contains($t, 'submission')) {
                $url = '/mentor-dashboard/reports';
            } elseif (str_contains($t, 'progress_report')) {
                $url = $roleSlug === 'mentor' ? '/mentor-dashboard/reports' : '/mentee-dashboard/reports';
            } elseif (str_contains($t, 'material')) {
                $url = $roleSlug === 'mentor' ? '/mentor-dashboard/materials' : '/mentee-dashboard/learning-activities';
            } elseif (str_contains($t, 'message') || str_contains($t, 'chat')) {
                $url = "/{$roleSlug}-dashboard/chat";
            } elseif (str_contains($t, 'announcement')) {
                $url = "/{$roleSlug}-dashboard/announcements";
            }

            SendWebPushJob::dispatch($user->id, $title, $message, [
                'type' => $type,
                'url'  => $url,
            ]);
        } catch (\Exception $e) {
            // Lanjut jika web push gagal
        }

        return $notification;
    }

    /**
     * API: Mengambil daftar notifikasi milik user yang sedang login
     */
    public function getUserNotifications(User $user, array $filters = []): LengthAwarePaginator
    {
        $query = Notification::where('user_id', $user->id)
                             ->with('reference'); // Otomatis me-load entitas terkait (Task/Schedule/dll)

        // Filter: Hanya tampilkan yang belum dibaca jika diminta
        if (isset($filters['unread_only']) && filter_var($filters['unread_only'], FILTER_VALIDATE_BOOLEAN)) {
            $query->where('is_read', false);
        }

        return $query->latest()->latest('id')->paginate(PerPage::from($filters));
    }

    /**
     * API: Menandai satu notifikasi spesifik sebagai telah dibaca
     */
    public function markAsRead(int $id, User $user): Notification
    {
        $notification = Notification::find($id);

        if (!$notification) {
            throw new NotFoundHttpException('Notifikasi tidak ditemukan.');
        }

        if ($notification->user_id !== $user->id) {
            throw new AuthorizationException('Anda tidak memiliki akses untuk notifikasi ini.');
        }

        if (!$notification->is_read) {
            $notification->update([
                'is_read' => true,
                'read_at' => now(),
            ]);
        }

        return $notification;
    }

    /**
     * API: Menandai SEMUA notifikasi milik user sebagai telah dibaca
     */
    public function markAllAsRead(User $user): int
    {
        // Mengembalikan jumlah baris (notifikasi) yang diupdate
        return Notification::where('user_id', $user->id)
            ->where('is_read', false)
            ->update([
                'is_read' => true,
                'read_at' => now(),
            ]);
    }

    /**
     * API: Menghapus satu notifikasi (opsional, jika user ingin membersihkan riwayat)
     */
    public function deleteNotification(int $id, User $user): void
    {
        $notification = Notification::find($id);

        if (!$notification) {
            throw new NotFoundHttpException('Notifikasi tidak ditemukan.');
        }

        if ($notification->user_id !== $user->id) {
            throw new AuthorizationException('Anda tidak memiliki akses untuk notifikasi ini.');
        }

        $notification->delete();
    }

    /**
     * Ringkasan angka badge menu Sidebar & Lonceng Navbar untuk semua role.
     */
    public function getBadgeSummary(User $user): array
    {
        $unreadNotifications = Notification::where('user_id', $user->id)
            ->where('is_read', false)
            ->count();

        $unreadChats = ChatMessage::where('receiver_id', $user->id)
            ->where('is_read', false)
            ->count();

        $pendingReviews = $user->hasRole('Mentor')
            ? Submission::where('status', 'submitted')
                ->whereHas('task', fn ($q) => $q->where('mentor_id', $user->id))
                ->count()
            : 0;

        $pendingTasks = $user->hasRole('Mentee')
            ? Task::where('status', 'published')
                ->whereHas('pairing', fn ($q) => $q->where('mentee_id', $user->id)->where('status', 'active'))
                ->whereDoesntHave('submissions', fn ($q) => $q->where('mentee_id', $user->id))
                ->count()
            : 0;

        $pendingInvoices = $user->hasRole('Admin')
            ? PaymentTransaction::where('status', 'pending')->count()
            : 0;

        return [
            'unread_notifications' => $unreadNotifications,
            'unread_chats'         => $unreadChats,
            'pending_reviews'      => $pendingReviews,
            'pending_tasks'        => $pendingTasks,
            'pending_invoices'     => $pendingInvoices,
        ];
    }
}