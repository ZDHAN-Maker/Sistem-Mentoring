<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class LiveRoom extends Model
{
    use HasFactory;

    protected $fillable = [
        'workspace_id',
        'host_id',
        'class_id',
        'schedule_id',
        'room_code',
        'title',
        'description',
        'status',
        'is_locked',
        'max_participants',
        'duration_limit_minutes',
        'host_notes',
        'started_at',
        'ended_at',
    ];

    protected $casts = [
        'is_locked'              => 'boolean',
        'max_participants'       => 'integer',
        'duration_limit_minutes' => 'integer',
        'started_at'             => 'datetime',
        'ended_at'               => 'datetime',
    ];

    /**
     * Tutup room 'live' yang sudah tidak berpenghuni (tab ditutup tanpa menekan "Akhiri Sesi").
     * Tanpa ini room menggantung selamanya dan menghabiskan kuota room bersamaan.
     */
    public static function closeAbandoned(?int $workspaceId = null, int $idleMinutes = 10): int
    {
        $threshold = now()->subMinutes($idleMinutes);

        return static::query()
            ->where('status', 'live')
            ->when($workspaceId, fn ($q) => $q->where('workspace_id', $workspaceId))
            ->where(fn ($q) => $q->whereNull('started_at')->orWhere('started_at', '<', $threshold))
            ->whereDoesntHave('participants', fn ($q) => $q->where('last_seen_at', '>=', $threshold))
            ->update(['status' => 'ended', 'ended_at' => now()]);
    }

    public function workspace(): BelongsTo
    {
        return $this->belongsTo(Workspace::class);
    }

    public function host(): BelongsTo
    {
        return $this->belongsTo(User::class, 'host_id');
    }

    public function mentoringClass(): BelongsTo
    {
        return $this->belongsTo(MentoringClass::class, 'class_id');
    }

    public function schedule(): BelongsTo
    {
        return $this->belongsTo(Schedule::class, 'schedule_id');
    }

    public function participants(): HasMany
    {
        return $this->hasMany(LiveRoomParticipant::class);
    }

    public function signals(): HasMany
    {
        return $this->hasMany(LiveRoomSignal::class);
    }

    public function messages(): HasMany
    {
        return $this->hasMany(LiveRoomMessage::class);
    }
}
