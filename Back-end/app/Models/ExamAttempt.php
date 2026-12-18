<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ExamAttempt extends Model
{
    protected $fillable = [
        'exam_id',
        'mentee_id',
        'attempt_number',
        'question_order',
        'started_at',
        'expires_at',
        'submitted_at',
        'earned_points',
        'max_points',
        'total_score',
        'is_passed',
        'needs_manual_grading',
        'status',
        'mentor_notes',
    ];

    protected $casts = [
        'attempt_number'       => 'integer',
        'question_order'       => 'array',
        'started_at'           => 'datetime',
        'expires_at'           => 'datetime',
        'submitted_at'         => 'datetime',
        'earned_points'        => 'float',
        'max_points'           => 'float',
        'total_score'          => 'float',
        'is_passed'            => 'boolean',
        'needs_manual_grading' => 'boolean',
    ];

    public function exam(): BelongsTo
    {
        return $this->belongsTo(Exam::class);
    }

    public function mentee(): BelongsTo
    {
        return $this->belongsTo(User::class, 'mentee_id');
    }

    public function answers(): HasMany
    {
        return $this->hasMany(ExamAnswer::class, 'attempt_id');
    }
}
