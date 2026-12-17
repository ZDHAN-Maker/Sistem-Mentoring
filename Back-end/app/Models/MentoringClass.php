<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class MentoringClass extends Model
{
    protected $table = 'mentoring_classes';

    protected $fillable = [
        'workspace_id',
        'mentor_id',
        'title',
        'description',
        'invite_code',
        'status',
    ];

    public function workspace(): BelongsTo
    {
        return $this->belongsTo(Workspace::class);
    }

    public function mentor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'mentor_id');
    }

    public function pairings(): HasMany
    {
        return $this->hasMany(Pairing::class, 'class_id');
    }
}
