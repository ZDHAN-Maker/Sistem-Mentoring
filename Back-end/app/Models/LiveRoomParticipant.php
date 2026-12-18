<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class LiveRoomParticipant extends Model
{
    protected $fillable = [
        'live_room_id',
        'user_id',
        'role',
        'is_mic_on',
        'is_cam_on',
        'is_screen_sharing',
        'is_hand_raised',
        'mute_requested_at',
        'joined_at',
        'left_at',
        'last_seen_at',
    ];

    protected $casts = [
        'is_mic_on'         => 'boolean',
        'is_cam_on'         => 'boolean',
        'is_screen_sharing' => 'boolean',
        'is_hand_raised'    => 'boolean',
        'mute_requested_at' => 'datetime',
        'joined_at'         => 'datetime',
        'left_at'           => 'datetime',
        'last_seen_at'      => 'datetime',
    ];

    public function room(): BelongsTo
    {
        return $this->belongsTo(LiveRoom::class, 'live_room_id');
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
