<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class TwoFactorChallenge extends Model
{
    protected $fillable = [
        'user_id',
        'challenge_token',
        'purpose',
        'method',
        'code_hash',
        'remember',
        'attempts',
        'resend_available_at',
        'expires_at',
    ];

    protected $casts = [
        'remember'            => 'boolean',
        'attempts'            => 'integer',
        'resend_available_at' => 'datetime',
        'expires_at'          => 'datetime',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
