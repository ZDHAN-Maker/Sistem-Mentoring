<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Cache;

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

    private const ACTIVE_CACHE_KEY = 'subscription-plans:active';

    protected static function booted(): void
    {
        static::saved(fn () => Cache::forget(self::ACTIVE_CACHE_KEY));
        static::deleted(fn () => Cache::forget(self::ACTIVE_CACHE_KEY));
    }

    /**
     * Paket aktif untuk halaman publik. Cache dibuang otomatis saat admin mengubah paket.
     */
    public static function cachedActivePlans(): array
    {
        return Cache::remember(self::ACTIVE_CACHE_KEY, now()->addHour(), fn () => static::where('is_active', true)
            ->orderBy('sort_order')
            ->orderBy('numeric_price')
            ->get()
            ->toArray());
    }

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
