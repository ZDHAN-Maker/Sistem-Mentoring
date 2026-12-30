<?php

namespace App\Http\Controllers;

use App\Exceptions\QuotaExceededException;
use App\Models\LiveRoom;
use App\Models\LiveRoomMessage;
use App\Models\LiveRoomParticipant;
use App\Models\LiveRoomSignal;
use App\Models\MentoringClass;
use App\Models\Pairing;
use App\Models\User;
use App\Services\QuotaService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class LiveRoomController extends Controller
{
    public function __construct(protected QuotaService $quotaService)
    {
    }

    /**
     * GET /api/live-rooms
     * Daftar ruang Maccalos Live (Mentor: seluruh room workspace; Mentee: room dari mentor/kelas aktif).
     */
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $isMentorOrAdmin = $user->roles()->whereIn('name', ['Mentor', 'Admin'])->exists();

        if ($isMentorOrAdmin) {
            $workspace = $this->quotaService->resolveWorkspaceForUser($user);
            if (!$workspace) {
                return response()->json(['status' => 'success', 'data' => [], 'plan_limits' => null]);
            }

            LiveRoom::closeStale($workspace->id);

            $planLimits = $this->resolveLivePlanLimits($workspace);
            $rooms = LiveRoom::with(['host:id,name,email', 'mentoringClass:id,title'])
                ->where('workspace_id', $workspace->id)
                ->latest('id')
                ->get()
                ->map(fn (LiveRoom $room) => $this->serializeRoomSummary($room));

            return response()->json([
                'status'      => 'success',
                'data'        => $rooms,
                'plan_limits' => $planLimits,
            ]);
        }

        // Mentee view
        $activePairings = Pairing::where('mentee_id', $user->id)
            ->where('status', 'active')
            ->get(['workspace_id', 'mentor_id', 'class_id']);

        if ($activePairings->isEmpty()) {
            return response()->json(['status' => 'success', 'data' => []]);
        }

        $workspaceIds = $activePairings->pluck('workspace_id')->filter()->unique()->values()->all();
        $mentorIds    = $activePairings->pluck('mentor_id')->filter()->unique()->values()->all();
        $classIds     = $activePairings->pluck('class_id')->filter()->unique()->values()->all();

        $rooms = LiveRoom::with(['host:id,name,email', 'mentoringClass:id,title'])
            ->whereIn('status', ['scheduled', 'live'])
            ->where(function ($q) use ($workspaceIds, $mentorIds) {
                if (!empty($workspaceIds)) {
                    $q->whereIn('workspace_id', $workspaceIds);
                }
                if (!empty($mentorIds)) {
                    $q->orWhereIn('host_id', $mentorIds);
                }
            })
            ->where(function ($q) use ($classIds) {
                $q->whereNull('class_id');
                if (!empty($classIds)) {
                    $q->orWhereIn('class_id', $classIds);
                }
            })
            ->latest('id')
            ->get()
            ->reject(fn (LiveRoom $room) => $room->isOvertime())
            ->map(fn (LiveRoom $room) => $this->serializeRoomSummary($room))
            ->values();

        return response()->json([
            'status' => 'success',
            'data'   => $rooms,
        ]);
    }

    /**
     * POST /api/live-rooms
     * Mentor / Admin membuat ruang Maccalos Live baru.
     */
    public function store(Request $request): JsonResponse
    {
        $user = $request->user();
        $workspace = $this->quotaService->resolveWorkspaceForUser($user);
        if (!$workspace) {
            return response()->json(['status' => 'error', 'message' => 'Workspace tidak ditemukan.'], 404);
        }

        $validated = $request->validate([
            'title'       => 'required|string|max:200',
            'description' => 'nullable|string|max:1000',
            'class_id'    => 'nullable|integer',
            'schedule_id' => 'nullable|integer',
        ]);

        $classId = null;
        if (!empty($validated['class_id'])) {
            $validClass = MentoringClass::where('id', $validated['class_id'])
                ->where('workspace_id', $workspace->id)
                ->exists();
            if ($validClass) {
                $classId = (int) $validated['class_id'];
            }
        }

        try {
            $this->quotaService->assertCanStartLiveRoom($workspace);
        } catch (QuotaExceededException $e) {
            return $e->toResponse();
        }

        $planLimits = $this->resolveLivePlanLimits($workspace);

        $room = LiveRoom::create([
            'workspace_id'           => $workspace->id,
            'host_id'                => $user->id,
            'class_id'               => $classId,
            'schedule_id'            => $validated['schedule_id'] ?? null,
            'room_code'              => $this->generateUniqueRoomCode(),
            'title'                  => trim($validated['title']),
            'description'            => $validated['description'] ?? null,
            'status'                 => 'live',
            'is_locked'              => false,
            'max_participants'       => $planLimits['max_participants'],
            'duration_limit_minutes' => $planLimits['duration_limit_minutes'],
            'started_at'             => now(),
        ]);

        return response()->json([
            'status'  => 'success',
            'message' => 'Ruang Maccalos Live berhasil dibuat.',
            'data'    => $this->serializeRoomSummary($room->load(['host:id,name,email', 'mentoringClass:id,title'])),
        ], 201);
    }

    /**
     * GET /api/live-rooms/{roomCode}
     */
    public function show(Request $request, string $roomCode): JsonResponse
    {
        $room = $this->findRoomByCodeOrFail($roomCode);
        $this->assertCanAccessRoom($request->user(), $room);

        $planLimits = $this->resolveLivePlanLimits($room->workspace);

        return response()->json([
            'status'      => 'success',
            'data'        => $this->serializeRoomSummary($room->load(['host:id,name,email', 'mentoringClass:id,title'])),
            'plan_limits' => $planLimits,
            'is_host'     => (int) $room->host_id === (int) $request->user()->id,
        ]);
    }

    /**
     * POST /api/live-rooms/{roomCode}/join
     */
    public function join(Request $request, string $roomCode): JsonResponse
    {
        $user = $request->user();
        $room = $this->findRoomByCodeOrFail($roomCode);
        $this->assertCanAccessRoom($user, $room);

        if ($room->status === 'ended') {
            return response()->json([
                'status'  => 'error',
                'message' => $room->endedByLimit()
                    ? "Sesi ini sudah berakhir karena batas {$room->duration_limit_minutes} menit per sesi telah habis."
                    : 'Sesi Maccalos Live ini sudah berakhir.',
            ], 422);
        }

        $isHost = (int) $room->host_id === (int) $user->id;
        if ($room->is_locked && !$isHost) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Ruang rapat sedang dikunci oleh Mentor (Host).',
            ], 403);
        }

        $validated = $request->validate([
            'is_mic_on' => 'nullable|boolean',
            'is_cam_on' => 'nullable|boolean',
        ]);

        if ($room->status === 'scheduled' && $isHost) {
            $room->update([
                'status'     => 'live',
                'started_at' => $room->started_at ?? now(),
            ]);
        }

        // Bersihkan sinyal usang yang tertuju pada user ini dari sesi sebelumnya
        LiveRoomSignal::where('live_room_id', $room->id)
            ->where('receiver_id', $user->id)
            ->whereNull('consumed_at')
            ->update(['consumed_at' => now()]);

        $participant = DB::transaction(function () use ($room, $user, $isHost, $validated) {
            // Kunci baris room agar dua peserta yang masuk bersamaan tidak mengisi kursi yang sama
            LiveRoom::whereKey($room->id)->lockForUpdate()->first();
            if (!$isHost && !$this->hasSeatFor($room, $user)) {
                return null;
            }

            return LiveRoomParticipant::updateOrCreate(
                [
                    'live_room_id' => $room->id,
                    'user_id'      => $user->id,
                ],
                [
                    'role'              => $isHost ? 'host' : 'participant',
                    'is_mic_on'         => (bool) ($validated['is_mic_on'] ?? true),
                    'is_cam_on'         => (bool) ($validated['is_cam_on'] ?? true),
                    'is_screen_sharing' => false,
                    'is_hand_raised'    => false,
                    'joined_at'         => now(),
                    'left_at'           => null,
                    'last_seen_at'      => now(),
                ]
            );
        });

        if (!$participant) {
            return response()->json([
                'status'  => 'error',
                'message' => "Ruangan penuh (maks. {$room->max_participants} orang termasuk mentor).",
            ], 403);
        }

        $planLimits = $this->resolveLivePlanLimits($room->workspace);

        return response()->json([
            'status'      => 'success',
            'message'     => 'Berhasil bergabung ke Maccalos Live.',
            'data'        => [
                'room'         => $this->serializeRoomSummary($room->fresh(['host:id,name,email', 'mentoringClass:id,title'])),
                'participant'  => $participant,
                'participants' => $this->getActiveParticipantsPayload($room->id),
                'messages'     => $this->getRecentMessagesPayload($room->id, 0),
                'plan_limits'  => $planLimits,
                'is_host'      => $isHost,
            ],
        ]);
    }

    /**
     * POST /api/live-rooms/{roomCode}/leave
     */
    public function leave(Request $request, string $roomCode): JsonResponse
    {
        $room = $this->findRoomByCodeOrFail($roomCode);

        LiveRoomParticipant::where('live_room_id', $room->id)
            ->where('user_id', $request->user()->id)
            ->update([
                'left_at'           => now(),
                'is_screen_sharing' => false,
                'is_hand_raised'    => false,
            ]);

        return response()->json([
            'status'  => 'success',
            'message' => 'Anda telah meninggalkan ruangan.',
        ]);
    }

    /**
     * POST /api/live-rooms/{roomCode}/state
     */
    public function updateState(Request $request, string $roomCode): JsonResponse
    {
        $room = $this->findRoomByCodeOrFail($roomCode);
        $participant = LiveRoomParticipant::where('live_room_id', $room->id)
            ->where('user_id', $request->user()->id)
            ->firstOrFail();

        $validated = $request->validate([
            'is_mic_on'         => 'nullable|boolean',
            'is_cam_on'         => 'nullable|boolean',
            'is_screen_sharing' => 'nullable|boolean',
            'is_hand_raised'    => 'nullable|boolean',
        ]);

        $updates = ['last_seen_at' => now()];
        foreach (['is_mic_on', 'is_cam_on', 'is_screen_sharing', 'is_hand_raised'] as $field) {
            if (array_key_exists($field, $validated)) {
                $updates[$field] = (bool) $validated[$field];
            }
        }

        $participant->update($updates);

        return response()->json([
            'status' => 'success',
            'data'   => $participant->fresh(),
        ]);
    }

    /**
     * POST /api/live-rooms/{roomCode}/signal
     */
    public function sendSignal(Request $request, string $roomCode): JsonResponse
    {
        $user = $request->user();
        $room = $this->findRoomByCodeOrFail($roomCode);
        $this->assertCanAccessRoom($user, $room);

        $validated = $request->validate([
            'receiver_id' => 'nullable|integer',
            'type'        => 'required|string|in:offer,answer,ice-candidate,reaction',
            'payload'     => 'required|array',
        ]);

        $signal = LiveRoomSignal::create([
            'live_room_id' => $room->id,
            'sender_id'    => $user->id,
            'receiver_id'  => $validated['type'] === 'reaction' ? null : ($validated['receiver_id'] ?? null),
            'type'         => $validated['type'],
            'payload'      => $validated['payload'],
        ]);

        return response()->json([
            'status' => 'success',
            'data'   => ['id' => $signal->id],
        ], 201);
    }

    /**
     * GET /api/live-rooms/{roomCode}/sync
     * Polling sinkronisasi real-time (participants heartbeat, WebRTC signals, chat, reactions, host status).
     */
    public function sync(Request $request, string $roomCode): JsonResponse
    {
        $user = $request->user();
        $room = $this->findRoomByCodeOrFail($roomCode);

        // Update heartbeat peserta aktif
        $myParticipant = LiveRoomParticipant::where('live_room_id', $room->id)
            ->where('user_id', $user->id)
            ->first();

        // Peserta aktif sudah lolos pemeriksaan akses saat join; selain itu periksa ulang
        if (!$myParticipant || $myParticipant->left_at !== null) {
            $this->assertCanAccessRoom($user, $room);
        }

        $seatLost = false;
        if ($myParticipant && $myParticipant->left_at === null) {
            // Koneksi sempat putus cukup lama: kursinya bisa saja sudah dipakai peserta lain
            $seatLost = (int) $room->host_id !== (int) $user->id
                && !$this->activeParticipantsQuery($room->id)->where('user_id', $user->id)->exists()
                && !$this->hasSeatFor($room, $user);
            $myParticipant->update($seatLost ? ['left_at' => now()] : ['last_seen_at' => now()]);
        }

        // Ambil & tandai sinyal WebRTC yang ditujukan ke user ini
        $pendingSignals = LiveRoomSignal::where('live_room_id', $room->id)
            ->where('receiver_id', $user->id)
            ->whereNull('consumed_at')
            ->orderBy('id')
            ->get();

        if ($pendingSignals->isNotEmpty()) {
            LiveRoomSignal::whereIn('id', $pendingSignals->pluck('id'))
                ->update(['consumed_at' => now()]);
        }

        // Ambil reaksi broadcast 6 detik terakhir
        $lastReactionId = (int) $request->query('last_reaction_id', 0);
        $reactions = LiveRoomSignal::with('sender:id,name')
            ->where('live_room_id', $room->id)
            ->where('type', 'reaction')
            ->where('id', '>', $lastReactionId)
            ->where('created_at', '>=', now()->subSeconds(8))
            ->orderBy('id')
            ->get()
            ->map(fn (LiveRoomSignal $s) => [
                'id'          => $s->id,
                'sender_id'   => $s->sender_id,
                'sender_name' => $s->sender?->name ?? 'Peserta',
                'emoji'       => $s->payload['emoji'] ?? '👍',
            ]);

        $lastMessageId = (int) $request->query('last_message_id', 0);
        $messages = $this->getRecentMessagesPayload($room->id, $lastMessageId);

        $muteRequestedAt = $myParticipant?->mute_requested_at?->toIso8601String();
        if ($myParticipant && $myParticipant->mute_requested_at !== null) {
            $myParticipant->update(['mute_requested_at' => null, 'is_mic_on' => false]);
        }

        return response()->json([
            'status' => 'success',
            'data'   => [
                'room' => [
                    'id'                     => $room->id,
                    'room_code'              => $room->room_code,
                    'status'                 => $room->status,
                    'is_locked'              => $room->is_locked,
                    'host_notes'             => $room->host_notes,
                    'started_at'             => $room->started_at?->toIso8601String(),
                    'duration_limit_minutes' => $room->duration_limit_minutes,
                    'remaining_seconds'      => $room->remainingSeconds(),
                    'ended_by_limit'         => $room->endedByLimit(),
                ],
                'participants'      => $this->getActiveParticipantsPayload($room->id),
                'signals'           => $pendingSignals->map(fn (LiveRoomSignal $s) => [
                    'id'        => $s->id,
                    'sender_id' => $s->sender_id,
                    'type'      => $s->type,
                    'payload'   => $s->payload,
                ])->values(),
                'reactions'         => $reactions->values(),
                'messages'          => $messages,
                'mute_requested_at' => $muteRequestedAt,
                'seat_lost'         => $seatLost,
            ],
        ]);
    }

    /**
     * POST /api/live-rooms/{roomCode}/messages
     */
    public function sendMessage(Request $request, string $roomCode): JsonResponse
    {
        $user = $request->user();
        $room = $this->findRoomByCodeOrFail($roomCode);
        $this->assertCanAccessRoom($user, $room);

        $validated = $request->validate([
            'message' => 'required|string|max:2000',
        ]);

        $msg = LiveRoomMessage::create([
            'live_room_id' => $room->id,
            'user_id'      => $user->id,
            'message'      => trim($validated['message']),
        ])->load('user:id,name');

        return response()->json([
            'status' => 'success',
            'data'   => [
                'id'         => $msg->id,
                'user_id'    => $msg->user_id,
                'user_name'  => $msg->user?->name ?? 'Peserta',
                'message'    => $msg->message,
                'created_at' => $msg->created_at?->toIso8601String(),
            ],
        ], 201);
    }

    /**
     * POST /api/live-rooms/{roomCode}/host-action
     */
    public function hostAction(Request $request, string $roomCode): JsonResponse
    {
        $user = $request->user();
        $room = $this->findRoomByCodeOrFail($roomCode);

        if ((int) $room->host_id !== (int) $user->id) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Hanya Host (Mentor) yang dapat melakukan tindakan ini.',
            ], 403);
        }

        $validated = $request->validate([
            'action'         => 'required|string|in:toggle_lock,mute_participant,end_room,save_notes',
            'target_user_id' => 'nullable|integer',
            'host_notes'     => 'nullable|string|max:10000',
        ]);

        switch ($validated['action']) {
            case 'toggle_lock':
                $room->update(['is_locked' => !$room->is_locked]);
                return response()->json([
                    'status'  => 'success',
                    'message' => $room->is_locked ? 'Ruangan dikunci.' : 'Kunci ruangan dibuka.',
                    'data'    => ['is_locked' => $room->is_locked],
                ]);

            case 'mute_participant':
                if (!empty($validated['target_user_id'])) {
                    LiveRoomParticipant::where('live_room_id', $room->id)
                        ->where('user_id', (int) $validated['target_user_id'])
                        ->update(['mute_requested_at' => now(), 'is_mic_on' => false]);
                }
                return response()->json([
                    'status'  => 'success',
                    'message' => 'Permintaan mute dikirim ke peserta.',
                ]);

            case 'save_notes':
                $room->update(['host_notes' => $validated['host_notes'] ?? '']);
                return response()->json([
                    'status'  => 'success',
                    'message' => 'Notulensi sesi berhasil disimpan.',
                    'data'    => ['host_notes' => $room->host_notes],
                ]);

            case 'end_room':
                $room->finish();
                return response()->json([
                    'status'  => 'success',
                    'message' => 'Sesi Maccalos Live telah diakhiri untuk semua peserta.',
                ]);
        }

        return response()->json(['status' => 'error', 'message' => 'Aksi tidak valid.'], 422);
    }

    /**
     * DELETE /api/live-rooms/{roomCode}
     */
    public function destroy(Request $request, string $roomCode): JsonResponse
    {
        $user = $request->user();
        $workspace = $this->quotaService->resolveWorkspaceForUser($user);
        $room = $this->findRoomByCodeOrFail($roomCode);

        if ((int) $room->host_id !== (int) $user->id && (int) $room->workspace_id !== (int) $workspace?->id) {
            return response()->json(['status' => 'error', 'message' => 'Akses ditolak.'], 403);
        }

        $room->delete();

        return response()->json([
            'status'  => 'success',
            'message' => 'Ruang Maccalos Live berhasil dihapus.',
        ]);
    }

    protected function findRoomByCodeOrFail(string $roomCode): LiveRoom
    {
        $room = LiveRoom::where('room_code', strtoupper(trim($roomCode)))->firstOrFail();
        $room->finishIfOvertime();

        return $room;
    }

    protected function assertCanAccessRoom(User $user, LiveRoom $room): void
    {
        if ((int) $room->host_id === (int) $user->id) {
            return;
        }

        // Mentor / Admin di workspace yang sama
        $workspace = $this->quotaService->resolveWorkspaceForUser($user);
        if ($workspace && (int) $workspace->id === (int) $room->workspace_id) {
            return;
        }

        // Mentee yang terhubung lewat pairing aktif dengan workspace atau host
        $hasPairing = Pairing::where('mentee_id', $user->id)
            ->where('status', 'active')
            ->where(function ($q) use ($room) {
                $q->where('workspace_id', $room->workspace_id)
                  ->orWhere('mentor_id', $room->host_id);
            })
            ->exists();

        if (!$hasPairing) {
            abort(403, 'Anda tidak terdaftar pada kelas/workspace untuk ruang Maccalos Live ini.');
        }
    }

    protected function activeParticipantsQuery(int $roomId)
    {
        return LiveRoomParticipant::where('live_room_id', $roomId)
            ->whereNull('left_at')
            ->where('last_seen_at', '>=', now()->subSeconds(25));
    }

    /** Kursi untuk peserta selain host. Satu kursi selalu disisakan untuk host, termasuk saat ia belum masuk. */
    protected function hasSeatFor(LiveRoom $room, User $user): bool
    {
        $others = $this->activeParticipantsQuery($room->id)
            ->whereNotIn('user_id', [$user->id, $room->host_id])
            ->count();

        return $others < $room->max_participants - 1;
    }

    protected function getActiveParticipantsPayload(int $roomId): array
    {
        return $this->activeParticipantsQuery($roomId)
            ->with('user:id,name,email')
            ->orderBy('id')
            ->get()
            ->map(fn (LiveRoomParticipant $p) => [
                'user_id'           => $p->user_id,
                'name'              => $p->user?->name ?? 'Peserta',
                'email'             => $p->user?->email ?? '',
                'role'              => $p->role,
                'is_mic_on'         => $p->is_mic_on,
                'is_cam_on'         => $p->is_cam_on,
                'is_screen_sharing' => $p->is_screen_sharing,
                'is_hand_raised'    => $p->is_hand_raised,
                'joined_at'         => $p->joined_at?->toIso8601String(),
            ])
            ->values()
            ->all();
    }

    protected function getRecentMessagesPayload(int $roomId, int $afterId): array
    {
        $query = LiveRoomMessage::with('user:id,name')
            ->where('live_room_id', $roomId);

        if ($afterId > 0) {
            $query->where('id', '>', $afterId)->orderBy('id');
        } else {
            $query->orderByDesc('id')->limit(50);
        }

        $items = $query->get();
        if ($afterId === 0) {
            $items = $items->reverse()->values();
        }

        return $items->map(fn (LiveRoomMessage $m) => [
            'id'         => $m->id,
            'user_id'    => $m->user_id,
            'user_name'  => $m->user?->name ?? 'Peserta',
            'message'    => $m->message,
            'created_at' => $m->created_at?->toIso8601String(),
        ])->all();
    }

    protected function serializeRoomSummary(LiveRoom $room): array
    {
        $activeCount = $this->activeParticipantsQuery($room->id)->count();

        return [
            'id'                     => $room->id,
            'room_code'              => $room->room_code,
            'title'                  => $room->title,
            'description'            => $room->description,
            'status'                 => $room->status,
            'is_locked'              => $room->is_locked,
            'max_participants'       => $room->max_participants,
            'duration_limit_minutes' => $room->duration_limit_minutes,
            'remaining_seconds'      => $room->remainingSeconds(),
            'host_notes'             => $room->host_notes,
            'host_id'                => $room->host_id,
            'host_name'              => $room->host?->name ?? 'Mentor',
            'class_id'               => $room->class_id,
            'class_title'            => $room->mentoringClass?->title,
            'active_participants'    => $activeCount,
            'started_at'             => $room->started_at?->toIso8601String(),
            'ended_at'               => $room->ended_at?->toIso8601String(),
            'created_at'             => $room->created_at?->toIso8601String(),
        ];
    }

    protected function resolveLivePlanLimits($workspace): array
    {
        $quota = $workspace ? $this->quotaService->getUsageAndLimits($workspace) : null;
        $planCode = $quota['subscription']['plan_code'] ?? 'starter';
        $defaults = $this->quotaService->getPlanDefaults($planCode);
        $limits = $quota['limits'] ?? [];
        $usage = $quota['usage'] ?? [];
        $isStarter = $planCode === 'starter';

        return [
            'plan_code'                 => $planCode,
            'plan_title'                => $quota['subscription']['plan_title'] ?? ucfirst($planCode),
            'max_participants'          => $limits['max_live_participants'] ?? $defaults['max_live_participants'],
            'duration_limit_minutes'    => $limits['max_live_duration_minutes'] ?? $defaults['max_live_duration_minutes'],
            'max_concurrent_live_rooms' => $limits['max_concurrent_live_rooms'] ?? $defaults['max_concurrent_live_rooms'],
            'active_live_rooms'         => $usage['active_live_rooms'] ?? 0,
            'allow_recording'           => !$isStarter,
        ];
    }

    protected function generateUniqueRoomCode(): string
    {
        do {
            $code = 'MCLS-' . strtoupper(Str::random(4)) . '-' . strtoupper(Str::random(3));
        } while (LiveRoom::where('room_code', $code)->exists());

        return $code;
    }
}
