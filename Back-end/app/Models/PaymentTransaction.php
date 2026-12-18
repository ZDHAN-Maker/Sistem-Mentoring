<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class PaymentTransaction extends Model
{
    use HasFactory;

    protected $fillable = [
        'invoice_number',
        'workspace_id',
        'user_id',
        'subscription_plan_id',
        'plan_code',
        'billing_cycle',
        'amount',
        'status',
        'gateway',
        'payment_method',
        'snap_token',
        'payment_url',
        'external_transaction_id',
        'metadata',
        'raw_webhook',
        'paid_at',
        'expires_at',
        'approved_by',
    ];

    protected $casts = [
        'amount'      => 'integer',
        'metadata'    => 'array',
        'raw_webhook' => 'array',
        'paid_at'     => 'datetime',
        'expires_at'  => 'datetime',
    ];

    public function workspace()
    {
        return $this->belongsTo(Workspace::class);
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function plan()
    {
        return $this->belongsTo(SubscriptionPlan::class, 'subscription_plan_id');
    }

    public function approver()
    {
        return $this->belongsTo(User::class, 'approved_by');
    }
}
