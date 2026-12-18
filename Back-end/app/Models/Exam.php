<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Exam extends Model
{
    protected $fillable = [
        'workspace_id',
        'mentor_id',
        'class_id',
        'title',
        'description',
        'duration_minutes',
        'passing_score',
        'shuffle_questions',
        'shuffle_options',
        'show_explanation',
        'max_attempts',
        'starts_at',
        'ends_at',
        'status',
    ];

    protected $casts = [
        'duration_minutes'  => 'integer',
        'passing_score'     => 'integer',
        'shuffle_questions' => 'boolean',
        'shuffle_options'   => 'boolean',
        'show_explanation'  => 'boolean',
        'max_attempts'      => 'integer',
        'starts_at'         => 'datetime',
        'ends_at'           => 'datetime',
    ];

    public function workspace(): BelongsTo
    {
        return $this->belongsTo(Workspace::class);
    }

    public function mentor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'mentor_id');
    }

    public function mentoringClass(): BelongsTo
    {
        return $this->belongsTo(MentoringClass::class, 'class_id');
    }

    public function examQuestions(): HasMany
    {
        return $this->hasMany(ExamQuestion::class)->orderBy('sort_order');
    }

    public function questions(): BelongsToMany
    {
        return $this->belongsToMany(Question::class, 'exam_questions')
            ->withPivot(['id', 'points', 'sort_order'])
            ->orderBy('exam_questions.sort_order')
            ->withTimestamps();
    }

    public function attempts(): HasMany
    {
        return $this->hasMany(ExamAttempt::class);
    }
}
