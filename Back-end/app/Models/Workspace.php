<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Workspace extends Model
{
    protected $fillable = [
        'owner_id',
        'name',
        'slug',
        'status',
        'extra_mentees',
        'external_tenant_id',
        'settings',
    ];

    protected $casts = [
        'settings'      => 'array',
        'extra_mentees' => 'integer',
    ];

    public function owner(): BelongsTo
    {
        return $this->belongsTo(User::class, 'owner_id');
    }

    public function members(): HasMany
    {
        return $this->hasMany(WorkspaceMember::class);
    }

    public function subscriptions(): HasMany
    {
        return $this->hasMany(WorkspaceSubscription::class);
    }

    public function activeSubscription(): HasOne
    {
        return $this->hasOne(WorkspaceSubscription::class)
            ->ofMany(['id' => 'max'], fn ($query) => $query->where('status', 'active'));
    }

    public function classes(): HasMany
    {
        return $this->hasMany(MentoringClass::class);
    }

    public function pairings(): HasMany
    {
        return $this->hasMany(Pairing::class);
    }
}
