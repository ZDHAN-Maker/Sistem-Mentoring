<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class WorkspaceSubscription extends Model
{
    protected $fillable = [
        'workspace_id',
        'subscription_plan_id',
        'billing_cycle',
        'status',
        'is_trial',
        'starts_at',
        'ends_at',
        'limits_snapshot',
        'external_subscription_id',
    ];

    protected $casts = [
        'is_trial'        => 'boolean',
        'starts_at'       => 'datetime',
        'ends_at'         => 'datetime',
        'limits_snapshot' => 'array',
    ];

    public function workspace(): BelongsTo
    {
        return $this->belongsTo(Workspace::class);
    }

    public function plan(): BelongsTo
    {
        return $this->belongsTo(SubscriptionPlan::class, 'subscription_plan_id');
    }
}
