<?php

namespace App\Http\Controllers;

use App\Models\Exam;
use App\Models\ExamAttempt;
use App\Models\Pairing;
use App\Services\ExamService;
use Exception;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class MenteeExamController extends Controller
{
    public function __construct(protected ExamService $examService)
    {
    }

    /**
     * GET /api/mentee/exams
     * Daftar ujian yang tersedia bagi mentee berdasarkan pairing aktifnya + riwayat percobaan.
     */
    public function index(Request $request): JsonResponse
    {
        $mentee = $request->user();

        $activePairings = Pairing::where('mentee_id', $mentee->id)
            ->where('status', 'active')
            ->get(['workspace_id', 'mentor_id', 'class_id']);

        if ($activePairings->isEmpty()) {
            return response()->json(['status' => 'success', 'data' => []]);
        }

        $workspaceIds = $activePairings->pluck('workspace_id')->filter()->unique()->values()->all();
        $mentorIds    = $activePairings->pluck('mentor_id')->filter()->unique()->values()->all();
        $classIds     = $activePairings->pluck('class_id')->filter()->unique()->values()->all();

        $exams = Exam::with(['mentor:id,name', 'mentoringClass:id,title'])
            ->withCount(['examQuestions as questions_count'])
            ->where('status', 'published')
            ->where(function ($q) use ($workspaceIds, $mentorIds) {
                if (!empty($workspaceIds)) {
                    $q->whereIn('workspace_id', $workspaceIds);
                }
                if (!empty($mentorIds)) {
                    $q->orWhereIn('mentor_id', $mentorIds);
                }
            })
            ->where(function ($q) use ($classIds) {
                $q->whereNull('class_id');
                if (!empty($classIds)) {
                    $q->orWhereIn('class_id', $classIds);
                }
            })
            ->latest('id')
            ->get();

        $myAttempts = ExamAttempt::where('mentee_id', $mentee->id)
            ->orderByDesc('id')
            ->get()
            ->groupBy('exam_id');

        $result = $exams->map(function (Exam $exam) use ($myAttempts) {
            $attempts = $myAttempts->get($exam->id, collect());
            $inProgress = $attempts->firstWhere('status', 'in_progress');
            if ($inProgress && $inProgress->expires_at->isPast()) {
                $inProgress = $this->examService->submitAttempt($inProgress);
                $inProgress = null;
            }

            $finished = $attempts->whereIn('status', ['submitted', 'graded']);
            $bestScore = $finished->isEmpty() ? null : $finished->max('total_score');
            $latestAttempt = $attempts->first();

            return [
                'id'               => $exam->id,
                'title'            => $exam->title,
                'description'      => $exam->description,
                'duration_minutes' => $exam->duration_minutes,
                'passing_score'    => $exam->passing_score,
                'max_attempts'     => $exam->max_attempts,
                'questions_count'  => $exam->questions_count,
                'starts_at'        => $exam->starts_at?->toIso8601String(),
                'ends_at'          => $exam->ends_at?->toIso8601String(),
                'mentor_name'      => $exam->mentor?->name,
                'class_title'      => $exam->mentoringClass?->title,
                'attempts_used'    => $attempts->count(),
                'in_progress_id'   => $inProgress?->id,
                'latest_attempt'   => $latestAttempt ? [
                    'id'                   => $latestAttempt->id,
                    'status'               => $latestAttempt->status,
                    'total_score'          => $latestAttempt->total_score,
                    'is_passed'            => $latestAttempt->is_passed,
                    'needs_manual_grading' => $latestAttempt->needs_manual_grading,
                    'submitted_at'         => $latestAttempt->submitted_at?->toIso8601String(),
                ] : null,
                'best_score'       => $bestScore,
            ];
        });

        return response()->json([
            'status' => 'success',
            'data'   => $result,
        ]);
    }

    /**
     * POST /api/mentee/exams/{examId}/start
     */
    public function start(Request $request, int $examId): JsonResponse
    {
        $exam = Exam::findOrFail($examId);

        try {
            $attempt = $this->examService->startOrResumeAttempt($exam, $request->user());

            return response()->json([
                'status'  => 'success',
                'message' => 'Sesi ujian siap dimulai.',
                'data'    => $this->examService->formatAttemptForMentee($attempt),
            ]);
        } catch (Exception $e) {
            return response()->json([
                'status'  => 'error',
                'message' => \App\Support\SafeError::message($e),
            ], 422);
        }
    }

    /**
     * GET /api/mentee/exam-attempts/{attemptId}
     */
    public function showAttempt(Request $request, int $attemptId): JsonResponse
    {
        $attempt = ExamAttempt::where('id', $attemptId)
            ->where('mentee_id', $request->user()->id)
            ->firstOrFail();

        return response()->json([
            'status' => 'success',
            'data'   => $this->examService->formatAttemptForMentee($attempt),
        ]);
    }

    /**
     * POST /api/mentee/exam-attempts/{attemptId}/answer
     */
    public function saveAnswer(Request $request, int $attemptId): JsonResponse
    {
        $attempt = ExamAttempt::where('id', $attemptId)
            ->where('mentee_id', $request->user()->id)
            ->firstOrFail();

        $validated = $request->validate([
            'question_id' => 'required|integer',
            'answer_text' => 'nullable|string|max:10000',
            'is_flagged'  => 'nullable|boolean',
        ]);

        try {
            $ans = $this->examService->saveAnswer(
                $attempt,
                (int) $validated['question_id'],
                array_key_exists('answer_text', $validated) ? ($validated['answer_text'] ?? '') : null,
                $validated['is_flagged'] ?? null
            );

            return response()->json([
                'status' => 'success',
                'data'   => $ans,
            ]);
        } catch (Exception $e) {
            return response()->json([
                'status'  => 'error',
                'message' => \App\Support\SafeError::message($e),
            ], 422);
        }
    }

    /**
     * POST /api/mentee/exam-attempts/{attemptId}/submit
     */
    public function submit(Request $request, int $attemptId): JsonResponse
    {
        $attempt = ExamAttempt::where('id', $attemptId)
            ->where('mentee_id', $request->user()->id)
            ->firstOrFail();

        try {
            $submitted = $this->examService->submitAttempt($attempt);

            return response()->json([
                'status'  => 'success',
                'message' => $submitted->needs_manual_grading
                    ? 'Ujian berhasil dikumpulkan! Soal pilihan ganda telah dinilai otomatis, sedangkan jawaban esai menunggu penilaian Mentor.'
                    : 'Ujian berhasil dikumpulkan dan seluruh nilai Anda sudah keluar!',
                'data'    => $this->examService->formatAttemptForMentee($submitted),
            ]);
        } catch (Exception $e) {
            return response()->json([
                'status'  => 'error',
                'message' => \App\Support\SafeError::message($e),
            ], 422);
        }
    }
}
