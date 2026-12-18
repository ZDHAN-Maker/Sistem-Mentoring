<?php

namespace App\Services;

use App\Models\Exam;
use App\Models\ExamAnswer;
use App\Models\ExamAttempt;
use App\Models\ExamQuestion;
use App\Models\Pairing;
use App\Models\User;
use Exception;
use Illuminate\Support\Facades\DB;

class ExamService
{
    /**
     * Pastikan mentee berhak mengakses ujian ini (berdasarkan pairing aktif dengan workspace/mentor/kelas).
     */
    public function assertMenteeCanAccessExam(Exam $exam, User $mentee): void
    {
        if ($exam->status !== 'published') {
            throw new Exception('Ujian ini belum dibuka atau sudah ditutup oleh mentor.');
        }

        if ($exam->starts_at && $exam->starts_at->isFuture()) {
            throw new Exception('Jadwal pengerjaan ujian belum dimulai.');
        }

        if ($exam->ends_at && $exam->ends_at->isPast()) {
            throw new Exception('Batas waktu ujian telah berakhir.');
        }

        $query = Pairing::where('mentee_id', $mentee->id)
            ->where('status', 'active')
            ->where(function ($q) use ($exam) {
                $q->where('workspace_id', $exam->workspace_id)
                  ->orWhere('mentor_id', $exam->mentor_id);
            });

        if ($exam->class_id) {
            $query->where('class_id', $exam->class_id);
        }

        if (!$query->exists()) {
            throw new Exception('Anda tidak terdaftar pada kelas atau workspace ujian ini.');
        }
    }

    /**
     * Mulai atau lanjutkan sesi ujian (CBT) bagi mentee.
     */
    public function startOrResumeAttempt(Exam $exam, User $mentee): ExamAttempt
    {
        $this->assertMenteeCanAccessExam($exam, $mentee);

        // Cek apakah ada attempt yang sedang berlangsung
        $inProgress = ExamAttempt::where('exam_id', $exam->id)
            ->where('mentee_id', $mentee->id)
            ->where('status', 'in_progress')
            ->latest('id')
            ->first();

        if ($inProgress) {
            if ($inProgress->expires_at->isPast()) {
                $this->submitAttempt($inProgress);
            } else {
                return $inProgress;
            }
        }

        $usedAttempts = ExamAttempt::where('exam_id', $exam->id)
            ->where('mentee_id', $mentee->id)
            ->count();

        if ($usedAttempts >= $exam->max_attempts) {
            throw new Exception("Kesempatan pengerjaan ujian sudah habis (maks. {$exam->max_attempts}x percobaan).");
        }

        $examQuestionIds = ExamQuestion::where('exam_id', $exam->id)
            ->orderBy('sort_order')
            ->pluck('question_id')
            ->map(fn ($id) => (int) $id)
            ->all();

        if (empty($examQuestionIds)) {
            throw new Exception('Ujian ini belum memiliki butir soal.');
        }

        if ($exam->shuffle_questions) {
            shuffle($examQuestionIds);
        }

        return ExamAttempt::create([
            'exam_id'        => $exam->id,
            'mentee_id'      => $mentee->id,
            'attempt_number' => $usedAttempts + 1,
            'question_order' => array_values($examQuestionIds),
            'started_at'     => now(),
            'expires_at'     => now()->addMinutes(max(1, (int) $exam->duration_minutes)),
            'status'         => 'in_progress',
        ]);
    }

    /**
     * Auto-save satu jawaban soal atau status tandai ragu-ragu (flag).
     */
    public function saveAnswer(
        ExamAttempt $attempt,
        int $questionId,
        ?string $answerText,
        ?bool $isFlagged = null
    ): ExamAnswer {
        if ($attempt->status !== 'in_progress') {
            throw new Exception('Ujian telah dikumpulkan dan tidak dapat diubah lagi.');
        }

        // Toleransi keterlambatan jaringan 15 detik
        if ($attempt->expires_at->copy()->addSeconds(15)->isPast()) {
            $this->submitAttempt($attempt);
            throw new Exception('Waktu ujian telah habis. Jawaban Anda telah dikumpulkan otomatis.');
        }

        $belongsToExam = ExamQuestion::where('exam_id', $attempt->exam_id)
            ->where('question_id', $questionId)
            ->exists();

        if (!$belongsToExam) {
            throw new Exception('Butir soal tidak terdaftar dalam ujian ini.');
        }

        $existing = ExamAnswer::where('attempt_id', $attempt->id)
            ->where('question_id', $questionId)
            ->first();

        $payload = [];
        if ($answerText !== null) {
            $payload['answer_text'] = $answerText;
        }
        if ($isFlagged !== null) {
            $payload['is_flagged'] = $isFlagged;
        }

        if ($existing) {
            $existing->update($payload);
            return $existing->fresh();
        }

        return ExamAnswer::create([
            'attempt_id'  => $attempt->id,
            'question_id' => $questionId,
            'answer_text' => $answerText,
            'is_flagged'  => (bool) $isFlagged,
        ]);
    }

    /**
     * Kumpulkan ujian & lakukan penilaian otomatis (Pilihan Ganda & Benar/Salah).
     * Jika terdapat soal Esai, tandai needs_manual_grading = true.
     */
    public function submitAttempt(ExamAttempt $attempt): ExamAttempt
    {
        if (in_array($attempt->status, ['submitted', 'graded'], true)) {
            return $attempt;
        }

        return DB::transaction(function () use ($attempt) {
            $exam = Exam::with(['examQuestions.question'])->findOrFail($attempt->exam_id);
            $existingAnswers = ExamAnswer::where('attempt_id', $attempt->id)
                ->get()
                ->keyBy('question_id');

            $maxPoints    = 0.0;
            $earnedPoints = 0.0;
            $hasEssay     = false;

            foreach ($exam->examQuestions as $eq) {
                $question = $eq->question;
                if (!$question) {
                    continue;
                }

                $points = (float) $eq->points;
                $maxPoints += $points;

                /** @var ExamAnswer|null $ans */
                $ans = $existingAnswers->get($question->id);
                if (!$ans) {
                    $ans = ExamAnswer::create([
                        'attempt_id'  => $attempt->id,
                        'question_id' => $question->id,
                        'answer_text' => null,
                        'is_flagged'  => false,
                    ]);
                }

                if (in_array($question->type, ['multiple_choice', 'true_false'], true)) {
                    $given    = strtoupper(trim((string) $ans->answer_text));
                    $expected = strtoupper(trim((string) $question->correct_answer));
                    $correct  = ($given !== '' && $expected !== '' && $given === $expected);
                    $awarded  = $correct ? $points : 0.0;

                    $ans->update([
                        'is_correct'     => $correct,
                        'points_awarded' => $awarded,
                    ]);

                    $earnedPoints += $awarded;
                } else {
                    // Soal Esai membutuhkan penilaian manual dari Mentor
                    $hasEssay = true;
                }
            }

            $totalScore = $maxPoints > 0 ? round(($earnedPoints / $maxPoints) * 100, 2) : 0.0;
            $isPassed   = !$hasEssay && ($totalScore >= (float) $exam->passing_score);

            $attempt->update([
                'submitted_at'         => now(),
                'earned_points'        => $earnedPoints,
                'max_points'           => $maxPoints,
                'total_score'          => $totalScore,
                'is_passed'            => $isPassed,
                'needs_manual_grading' => $hasEssay,
                'status'               => $hasEssay ? 'submitted' : 'graded',
            ]);

            return $attempt->fresh(['answers', 'exam']);
        });
    }

    /**
     * Mentor menilai jawaban Esai (atau memberi penyesuaian poin) dan memfinalisasi skor akhir.
     */
    public function gradeAttemptByMentor(
        ExamAttempt $attempt,
        array $grades,
        ?string $mentorNotes = null
    ): ExamAttempt {
        return DB::transaction(function () use ($attempt, $grades, $mentorNotes) {
            $exam = Exam::with(['examQuestions.question'])->findOrFail($attempt->exam_id);
            $examQuestionsByQId = $exam->examQuestions->keyBy('question_id');

            foreach ($grades as $item) {
                $qId = (int) ($item['question_id'] ?? 0);
                if (!$examQuestionsByQId->has($qId)) {
                    continue;
                }
                $maxForQ = (float) $examQuestionsByQId->get($qId)->points;
                $awarded = max(0.0, min($maxForQ, (float) ($item['points_awarded'] ?? 0)));

                ExamAnswer::updateOrCreate(
                    [
                        'attempt_id'  => $attempt->id,
                        'question_id' => $qId,
                    ],
                    [
                        'points_awarded'  => $awarded,
                        'is_correct'      => $awarded >= ($maxForQ * 0.6),
                        'mentor_feedback' => $item['mentor_feedback'] ?? null,
                    ]
                );
            }

            // Hitung ulang total poin seluruh jawaban
            $allAnswers = ExamAnswer::where('attempt_id', $attempt->id)->get()->keyBy('question_id');
            $maxPoints    = 0.0;
            $earnedPoints = 0.0;

            foreach ($exam->examQuestions as $eq) {
                $maxPoints += (float) $eq->points;
                $earnedPoints += (float) ($allAnswers->get($eq->question_id)?->points_awarded ?? 0);
            }

            $totalScore = $maxPoints > 0 ? round(($earnedPoints / $maxPoints) * 100, 2) : 0.0;

            $attempt->update([
                'earned_points'        => $earnedPoints,
                'max_points'           => $maxPoints,
                'total_score'          => $totalScore,
                'is_passed'            => $totalScore >= (float) $exam->passing_score,
                'needs_manual_grading' => false,
                'status'               => 'graded',
                'mentor_notes'         => $mentorNotes,
            ]);

            return $attempt->fresh(['mentee', 'answers.question', 'exam']);
        });
    }

    /**
     * Format payload detail sesi ujian untuk Mentee (menyembunyikan kunci jawaban selama in_progress).
     */
    public function formatAttemptForMentee(ExamAttempt $attempt): array
    {
        if ($attempt->status === 'in_progress' && $attempt->expires_at->isPast()) {
            $attempt = $this->submitAttempt($attempt);
        }

        $exam = Exam::with(['examQuestions.question.category', 'mentor:id,name'])->findOrFail($attempt->exam_id);
        $answersByQId = ExamAnswer::where('attempt_id', $attempt->id)->get()->keyBy('question_id');
        $eqByQId = $exam->examQuestions->keyBy('question_id');

        $orderedQIds = !empty($attempt->question_order)
            ? $attempt->question_order
            : $exam->examQuestions->pluck('question_id')->all();

        $inProgress = $attempt->status === 'in_progress';
        $revealSolution = !$inProgress && (bool) $exam->show_explanation;

        $items = [];
        foreach ($orderedQIds as $idx => $qId) {
            $eq = $eqByQId->get((int) $qId);
            if (!$eq || !$eq->question) {
                continue;
            }
            $q   = $eq->question;
            $ans = $answersByQId->get($q->id);

            $options = $q->options ?? [];
            if ($q->type === 'true_false' && empty($options)) {
                $options = [
                    ['key' => 'TRUE', 'text' => 'Benar'],
                    ['key' => 'FALSE', 'text' => 'Salah'],
                ];
            }

            if ($inProgress && $exam->shuffle_options && $q->type === 'multiple_choice' && count($options) > 1) {
                // Deterministic shuffle per attempt + question so option order doesn't jump on refresh
                $seed = crc32($attempt->id . '-' . $q->id);
                usort($options, function ($a, $b) use ($seed) {
                    return crc32($seed . ($a['key'] ?? '')) <=> crc32($seed . ($b['key'] ?? ''));
                });
            }

            $row = [
                'number'         => $idx + 1,
                'question_id'    => $q->id,
                'type'           => $q->type,
                'difficulty'     => $q->difficulty,
                'points'         => (int) $eq->points,
                'question_text'  => $q->question_text,
                'options'        => $options,
                'saved_answer'   => $ans?->answer_text,
                'is_flagged'     => (bool) ($ans?->is_flagged ?? false),
            ];

            if (!$inProgress) {
                $row['is_correct']      = $ans?->is_correct;
                $row['points_awarded']  = $ans?->points_awarded;
                $row['mentor_feedback'] = $ans?->mentor_feedback;
                if ($revealSolution) {
                    $row['correct_answer'] = $q->correct_answer;
                    $row['explanation']    = $q->explanation;
                }
            }

            $items[] = $row;
        }

        return [
            'attempt' => [
                'id'                   => $attempt->id,
                'attempt_number'       => $attempt->attempt_number,
                'status'               => $attempt->status,
                'started_at'           => $attempt->started_at?->toIso8601String(),
                'expires_at'           => $attempt->expires_at?->toIso8601String(),
                'remaining_seconds'    => $inProgress ? max(0, (int) now()->diffInSeconds($attempt->expires_at, false)) : 0,
                'submitted_at'         => $attempt->submitted_at?->toIso8601String(),
                'earned_points'        => $attempt->earned_points,
                'max_points'           => $attempt->max_points,
                'total_score'          => $attempt->total_score,
                'is_passed'            => $attempt->is_passed,
                'needs_manual_grading' => $attempt->needs_manual_grading,
                'mentor_notes'         => $attempt->mentor_notes,
            ],
            'exam' => [
                'id'               => $exam->id,
                'title'            => $exam->title,
                'description'      => $exam->description,
                'duration_minutes' => $exam->duration_minutes,
                'passing_score'    => $exam->passing_score,
                'show_explanation' => $exam->show_explanation,
                'mentor_name'      => $exam->mentor?->name,
            ],
            'questions' => $items,
        ];
    }
}
