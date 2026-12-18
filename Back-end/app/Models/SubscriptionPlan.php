<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class SubscriptionPlan extends Model
{
    use HasFactory;

    protected $fillable = [
        'code',
        'title',
        'price',
        'numeric_price',
        'max_mentees',
        'max_mentors',
        'max_classes',
        'max_questions',
        'max_exams',
        'max_storage_mb',
        'max_file_size_mb',
        'max_live_participants',
        'max_live_duration_minutes',
        'max_concurrent_live_rooms',
        'period',
        'icon',
        'features',
        'feature_flags',
        'button_text',
        'button_style',
        'card_style',
        'is_popular',
        'is_active',
        'sort_order',
    ];

    protected $casts = [
        'features'                  => 'array',
        'feature_flags'             => 'array',
        'is_popular'                => 'boolean',
        'is_active'                 => 'boolean',
        'numeric_price'             => 'integer',
        'max_mentees'               => 'integer',
        'max_mentors'               => 'integer',
        'max_classes'               => 'integer',
        'max_questions'             => 'integer',
        'max_exams'                 => 'integer',
        'max_storage_mb'            => 'integer',
        'max_file_size_mb'          => 'integer',
        'max_live_participants'     => 'integer',
        'max_live_duration_minutes' => 'integer',
        'max_concurrent_live_rooms' => 'integer',
        'sort_order'                => 'integer',
    ];
}
