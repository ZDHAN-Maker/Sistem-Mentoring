<?php

namespace App\Http\Controllers;

use App\Models\ChatMessage;
use App\Models\Pairing;
use App\Models\User;
use App\Services\NotificationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class ChatController extends Controller
{
    protected $notificationService;

    public function __construct(NotificationService $notificationService)
    {
        $this->notificationService = $notificationService;
    }

    /**
     * Pastikan pengirim hanya dapat berinteraksi dengan kontak yang memiliki relasi pairing (kecuali Admin).
     */
    private function canChatWith(User $user, User $target): bool
    {
        if ($user->id === $target->id) {
            return false;
        }

        if ($user->hasRole('Admin') || $target->hasRole('Admin')) {
            return true;
        }

        if ($user->hasRole('Mentor')) {
            return Pairing::where('mentor_id', $user->id)
                ->where('mentee_id', $target->id)
                ->exists();
        }

        if ($user->hasRole('Mentee')) {
            return Pairing::where('mentee_id', $user->id)
                ->where('mentor_id', $target->id)
                ->exists();
        }

        return false;
    }

    /**
     * GET /api/chat/contacts
     * Mendapatkan daftar kontak chat yang berelasi (pairing) beserta preview pesan terakhir tanpa N+1 query.
     */
    public function getContacts(Request $request): JsonResponse
    {
        $user = $request->user();
        $isMentee = $user->hasRole('Mentee');
        $isMentor = $user->hasRole('Mentor');
        $isAdmin  = $user->hasRole('Admin');

        $pairedIds = [];
        if ($isAdmin) {
            $contactUsers = User::with('roles:id,name')
                ->where('id', '!=', $user->id)
                ->where('is_active', true)
                ->get();
        } elseif ($isMentee) {
            $pairedIds = Pairing::where('mentee_id', $user->id)->pluck('mentor_id')->unique()->values()->toArray();
            $contactUsers = User::with('roles:id,name')
                ->whereIn('id', $pairedIds)
                ->where('is_active', true)
                ->get();
        } elseif ($isMentor) {
            $pairedIds = Pairing::where('mentor_id', $user->id)->pluck('mentee_id')->unique()->values()->toArray();
            $contactUsers = User::with('roles:id,name')
                ->whereIn('id', $pairedIds)
                ->where('is_active', true)
                ->get();
        } else {
            $contactUsers = collect();
        }

        $contactIds = $contactUsers->pluck('id')->all();
        if (empty($contactIds)) {
            return response()->json(['status' => 'success', 'data' => []]);
        }

        // Batch query jumlah unread per kontak (1 query)
        $unreadCounts = ChatMessage::selectRaw('sender_id, COUNT(*) as cnt')
            ->whereIn('sender_id', $contactIds)
            ->where('receiver_id', $user->id)
            ->where('is_read', false)
            ->groupBy('sender_id')
            ->toBase()
            ->pluck('cnt', 'sender_id');

        // Ambil hanya id pesan terbaru per arah percakapan, lalu muat baris itu saja. Endpoint ini
        // dipanggil berkala, jadi jangan memuat seluruh riwayat.
        $lastSentIds = ChatMessage::selectRaw('receiver_id as contact_id, MAX(id) as last_id')
            ->where('sender_id', $user->id)->whereIn('receiver_id', $contactIds)
            ->groupBy('receiver_id')->toBase()->pluck('last_id', 'contact_id');
        $lastReceivedIds = ChatMessage::selectRaw('sender_id as contact_id, MAX(id) as last_id')
            ->where('receiver_id', $user->id)->whereIn('sender_id', $contactIds)
            ->groupBy('sender_id')->toBase()->pluck('last_id', 'contact_id');
        $lastIds = collect($contactIds)
            ->map(fn ($id) => max((int) ($lastSentIds[$id] ?? 0), (int) ($lastReceivedIds[$id] ?? 0)))
            ->filter();

        $recentMessages = ChatMessage::whereIn('id', $lastIds)->get();

        $lastMessageByContact = [];
        foreach ($recentMessages as $msg) {
            $otherId = (int) $msg->sender_id === (int) $user->id ? (int) $msg->receiver_id : (int) $msg->sender_id;
            if (!isset($lastMessageByContact[$otherId])) {
                $lastMessageByContact[$otherId] = $msg;
            }
        }

        $formattedContacts = $contactUsers->map(function ($contact) use ($pairedIds, $isMentee, $isMentor, $unreadCounts, $lastMessageByContact) {
            $lastMessage = $lastMessageByContact[$contact->id] ?? null;
            $unreadCount = (int) ($unreadCounts[$contact->id] ?? 0);

            $isPaired = in_array($contact->id, $pairedIds);
            $pairedLabel = $isPaired
                ? ($isMentee ? 'Mentor Pembimbing' : ($isMentor ? 'Mentee Bimbingan' : 'Bimbingan'))
                : null;

            return [
                'id'           => $contact->id,
                'name'         => $contact->name,
                'role'         => $contact->roles->first()->name ?? 'User',
                'avatar'       => $contact->name ? strtoupper(substr($contact->name, 0, 1)) : 'U',
                'is_paired'    => $isPaired,
                'paired_label' => $pairedLabel,
                'last_message' => $lastMessage ? $lastMessage->message : 'Belum ada percakapan.',
                'last_time'    => $lastMessage ? $lastMessage->created_at->toISOString() : null,
                'unread_count' => $unreadCount,
            ];
        });

        $sortedContacts = $formattedContacts->sort(function ($a, $b) {
            if ($a['unread_count'] > 0 && $b['unread_count'] === 0) return -1;
            if ($a['unread_count'] === 0 && $b['unread_count'] > 0) return 1;

            if ($a['last_time'] && $b['last_time']) {
                return strcmp($b['last_time'], $a['last_time']);
            }
            if ($a['last_time'] && !$b['last_time']) return -1;
            if (!$a['last_time'] && $b['last_time']) return 1;

            if ($a['is_paired'] && !$b['is_paired']) return -1;
            if (!$a['is_paired'] && $b['is_paired']) return 1;

            return strcasecmp($a['name'], $b['name']);
        })->values();

        return response()->json([
            'status' => 'success',
            'data'   => $sortedContacts,
        ]);
    }

    /**
     * GET /api/chat/messages/{contactId}
     * Mengambil riwayat percakapan dengan kontak terkait
     */
    public function getMessages(Request $request, int $contactId): JsonResponse
    {
        $user = $request->user();
        $contact = User::findOrFail($contactId);

        if (!$this->canChatWith($user, $contact)) {
            return response()->json([
                'status'  => 'forbidden',
                'message' => 'Anda tidak memiliki akses percakapan dengan pengguna ini.',
            ], 403);
        }

        $limit = min(max((int) $request->input('limit', 150), 1), 300);

        $messages = ChatMessage::where(function ($q) use ($user, $contactId) {
            $q->where('sender_id', $user->id)->where('receiver_id', $contactId);
        })->orWhere(function ($q) use ($user, $contactId) {
            $q->where('sender_id', $contactId)->where('receiver_id', $user->id);
        })
        ->orderBy('created_at', 'desc')
        ->take($limit)
        ->get()
        ->reverse()
        ->values();

        ChatMessage::where('sender_id', $contactId)
            ->where('receiver_id', $user->id)
            ->where('is_read', false)
            ->update([
                'is_read' => true,
                'read_at' => now(),
            ]);

        return response()->json([
            'status' => 'success',
            'data'   => $messages,
        ]);
    }

    /**
     * POST /api/chat/messages
     * Mengirim pesan baru
     */
    public function sendMessage(Request $request): JsonResponse
    {
        $request->validate([
            'receiver_id' => 'required|integer|exists:users,id',
            'message'     => 'required|string|max:2000',
        ]);

        $sender = $request->user();
        $receiver = User::findOrFail($request->receiver_id);

        if (!$this->canChatWith($sender, $receiver)) {
            return response()->json([
                'status'  => 'forbidden',
                'message' => 'Anda hanya dapat mengirim pesan kepada pasangan mentoring Anda.',
            ], 403);
        }

        $chatMessage = ChatMessage::create([
            'sender_id'   => $sender->id,
            'receiver_id' => $receiver->id,
            'message'     => trim($request->message),
            'is_read'     => false,
        ]);

        try {
            $this->notificationService->sendNotification(
                $receiver,
                "Pesan Baru dari {$sender->name}",
                Str::limit($request->message, 80),
                'direct_message'
            );
        } catch (\Exception $e) {
            // Lanjut meskipun notifikasi gagal
        }

        return response()->json([
            'status'  => 'success',
            'message' => 'Pesan berhasil dikirim.',
            'data'    => $chatMessage,
        ], 201);
    }

    /**
     * PATCH /api/chat/messages/{contactId}/read
     * Menandai semua pesan dari kontak tertentu sebagai dibaca
     */
    public function markAsRead(Request $request, int $contactId): JsonResponse
    {
        $user = $request->user();
        $contact = User::findOrFail($contactId);

        if (!$this->canChatWith($user, $contact)) {
            return response()->json([
                'status'  => 'forbidden',
                'message' => 'Akses ditolak.',
            ], 403);
        }

        ChatMessage::where('sender_id', $contactId)
            ->where('receiver_id', $user->id)
            ->where('is_read', false)
            ->update([
                'is_read' => true,
                'read_at' => now(),
            ]);

        return response()->json([
            'status'  => 'success',
            'message' => 'Pesan ditandai telah dibaca.',
        ]);
    }
}
