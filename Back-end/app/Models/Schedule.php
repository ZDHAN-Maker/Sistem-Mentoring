<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Schedule extends Model
{
    protected $fillable = [
        'pairing_id', 'title', 'description', 'session_notes', 'location', 'meeting_link', 'start_time', 'end_time', 'status', 'attendance_status', 'reminder_sent_at'
    ];

    protected $casts = [
        'start_time' => 'datetime',
        'end_time' => 'datetime',
        'reminder_sent_at' => 'datetime',
    ];

    protected static function booted(): void
    {
        // Sesi yang digeser perlu diingatkan lagi pada jam barunya
        static::updating(function (Schedule $schedule) {
            if ($schedule->isDirty('start_time')) {
                $schedule->reminder_sent_at = null;
            }
        });
    }

    public function pairing(): BelongsTo
    {
        return $this->belongsTo(Pairing::class);
    }
}