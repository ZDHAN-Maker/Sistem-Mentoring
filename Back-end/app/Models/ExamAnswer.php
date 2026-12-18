<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ExamAnswer extends Model
{
    protected $fillable = [
        'attempt_id',
        'question_id',
        'answer_text',
        'is_flagged',
        'is_correct',
        'points_awarded',
        'mentor_feedback',
    ];

    protected $casts = [
        'is_flagged'     => 'boolean',
        'is_correct'     => 'boolean',
        'points_awarded' => 'float',
    ];

    public function attempt(): BelongsTo
    {
        return $this->belongsTo(ExamAttempt::class, 'attempt_id');
    }

    public function question(): BelongsTo
    {
        return $this->belongsTo(Question::class);
    }
}
