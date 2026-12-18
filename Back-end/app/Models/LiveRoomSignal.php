<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class LiveRoomSignal extends Model
{
    protected $fillable = [
        'live_room_id',
        'sender_id',
        'receiver_id',
        'type',
        'payload',
        'consumed_at',
    ];

    protected $casts = [
        'payload'     => 'array',
        'consumed_at' => 'datetime',
    ];

    public function room(): BelongsTo
    {
        return $this->belongsTo(LiveRoom::class, 'live_room_id');
    }

    public function sender(): BelongsTo
    {
        return $this->belongsTo(User::class, 'sender_id');
    }
}
