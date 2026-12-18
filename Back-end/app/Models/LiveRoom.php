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
