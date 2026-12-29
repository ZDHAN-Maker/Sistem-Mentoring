<?php

namespace App\Http\Controllers;

use App\Exceptions\QuotaExceededException;
use App\Models\Exam;
use App\Models\ExamAttempt;
use App\Models\ExamQuestion;
use App\Models\MentoringClass;
use App\Models\Question;
use App\Services\ExamService;
use App\Services\QuotaService;
use Exception;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ExamController extends Controller
{
    public function __construct(
        protected QuotaService $quotaService,
        protected ExamService $examService
    ) {
    }

    /**
     * GET /api/exams
     */
    public function index(Request $request): JsonResponse
    {
        $workspace = $this->quotaService->resolveWorkspaceForUser($request->user());
        if (!$workspace) {
            return response()->json(['status' => 'success', 'data' => [], 'quota' => null]);
        }

        $exams = Exam::with(['mentoringClass:id,title,invite_code'])
            ->withCount([
                'examQuestions as questions_count',
                'attempts as attempts_count',
                'attempts as pending_grading_count' => function ($q) {
                    $q->where('needs_manual_grading', true)->where('status', 'submitted');
                },
            ])
            ->where('workspace_id', $workspace->id)
            ->latest('id')
            ->get();

        $quota = $this->quotaService->getUsageAndLimits($workspace);

        return response()->json([
            'status' => 'success',
            'data'   => $exams,
            'quota'  => [
                'used'  => $quota['usage']['exams'],
                'limit' => $quota['limits']['max_exams'],
                'plan'  => $quota['subscription']['plan_title'],
            ],
        ]);
    }

    /**
     * GET /api/exams/{id}
     */
    public function show(Request $request, int $id): JsonResponse
    {
        $workspace = $this->quotaService->resolveWorkspaceForUser($request->user());
        $exam = Exam::with([
            'mentoringClass:id,title',
            'examQuestions.question.category:id,name',
        ])
            ->withCount(['attempts'])
            ->where('id', $id)
            ->where('workspace_id', $workspace?->id)
            ->firstOrFail();

        return response()->json([
            'status' => 'success',
            'data'   => $exam,
        ]);
    }

    /**
     * POST /api/exams
     */
    public function store(Request $request): JsonResponse
    {
        $workspace = $this->quotaService->resolveWorkspaceForUser($request->user());
        if (!$workspace) {
            return response()->json(['status' => 'error', 'message' => 'Workspace tidak ditemukan.'], 404);
        }

        try {
            $this->quotaService->assertCanCreateExam($workspace);
        } catch (QuotaExceededException $e) {
            return $e->toResponse();
        }

        $validated = $this->validateExamPayload($request, $workspace->id);

        $exam = DB::transaction(function () use ($request, $workspace, $validated) {
            $exam = Exam::create([
                'workspace_id'      => $workspace->id,
                'mentor_id'         => $request->user()->id,
                'class_id'          => $validated['class_id'] ?? null,
                'title'             => trim($validated['title']),
                'description'       => $validated['description'] ?? null,
                'duration_minutes'  => $validated['duration_minutes'] ?? 30,
                'passing_score'     => $validated['passing_score'] ?? 75,
                'shuffle_questions' => (bool) ($validated['shuffle_questions'] ?? false),
                'shuffle_options'   => (bool) ($validated['shuffle_options'] ?? false),
                'show_explanation'  => (bool) ($validated['show_explanation'] ?? true),
                'max_attempts'      => $validated['max_attempts'] ?? 1,
                'starts_at'         => $validated['starts_at'] ?? null,
                'ends_at'           => $validated['ends_at'] ?? null,
                'status'            => $validated['status'] ?? 'draft',
            ]);

            $this->syncExamQuestions($exam, $workspace->id, $validated);

            // Cegah publish ujian jika belum ada soal sama sekali
            if ($exam->status === 'published' && $exam->examQuestions()->count() === 0) {
                $exam->update(['status' => 'draft']);
            }

            return $exam;
        });

        return response()->json([
            'status'  => 'success',
            'message' => 'Paket ujian berhasil dibuat.',
            'data'    => $exam->load(['mentoringClass:id,title', 'examQuestions.question']),
        ], 201);
    }

    /**
     * PUT /api/exams/{id}
     */
    public function update(Request $request, int $id): JsonResponse
    {
        $workspace = $this->quotaService->resolveWorkspaceForUser($request->user());
        $exam = Exam::where('id', $id)
            ->where('workspace_id', $workspace?->id)
            ->firstOrFail();

        $validated = $this->validateExamPayload($request, $workspace->id);

        DB::transaction(function () use ($exam, $workspace, $validated) {
            $exam->update([
                'class_id'          => $validated['class_id'] ?? null,
                'title'             => trim($validated['title']),
                'description'       => $validated['description'] ?? null,
                'duration_minutes'  => $validated['duration_minutes'] ?? $exam->duration_minutes,
                'passing_score'     => $validated['passing_score'] ?? $exam->passing_score,
                'shuffle_questions' => (bool) ($validated['shuffle_questions'] ?? $exam->shuffle_questions),
                'shuffle_options'   => (bool) ($validated['shuffle_options'] ?? $exam->shuffle_options),
                'show_explanation'  => (bool) ($validated['show_explanation'] ?? $exam->show_explanation),
                'max_attempts'      => $validated['max_attempts'] ?? $exam->max_attempts,
                'starts_at'         => array_key_exists('starts_at', $validated) ? $validated['starts_at'] : $exam->starts_at,
                'ends_at'           => array_key_exists('ends_at', $validated) ? $validated['ends_at'] : $exam->ends_at,
                'status'            => $validated['status'] ?? $exam->status,
            ]);

            if (array_key_exists('question_ids', $validated) || !empty($validated['auto_pick'])) {
                $this->syncExamQuestions($exam, $workspace->id, $validated);
            }

            if ($exam->status === 'published' && $exam->examQuestions()->count() === 0) {
                $exam->update(['status' => 'draft']);
            }
        });

        return response()->json([
            'status'  => 'success',
            'message' => 'Paket ujian berhasil diperbarui.',
            'data'    => $exam->fresh(['mentoringClass:id,title', 'examQuestions.question']),
        ]);
    }

    /**
     * PATCH /api/exams/{id}/status
     */
    public function updateStatus(Request $request, int $id): JsonResponse
    {
        $workspace = $this->quotaService->resolveWorkspaceForUser($request->user());
        $exam = Exam::where('id', $id)
            ->where('workspace_id', $workspace?->id)
            ->firstOrFail();

        $validated = $request->validate([
            'status' => 'required|string|in:draft,published,closed',
        ]);

        if ($validated['status'] === 'published' && $exam->examQuestions()->count() === 0) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Tambahkan minimal 1 butir soal ke dalam ujian sebelum menerbitkannya.',
            ], 422);
        }

        $exam->update(['status' => $validated['status']]);

        return response()->json([
            'status'  => 'success',
            'message' => $validated['status'] === 'published'
                ? 'Ujian berhasil diterbitkan untuk mentee.'
                : ($validated['status'] === 'closed' ? 'Ujian berhasil ditutup.' : 'Ujian dikembalikan ke draf.'),
            'data'    => $exam,
        ]);
    }

    /**
     * DELETE /api/exams/{id}
     */
    public function destroy(Request $request, int $id): JsonResponse
    {
        $workspace = $this->quotaService->resolveWorkspaceForUser($request->user());
        $exam = Exam::where('id', $id)
            ->where('workspace_id', $workspace?->id)
            ->firstOrFail();

        $exam->delete();

        return response()->json([
            'status'  => 'success',
            'message' => 'Paket ujian berhasil dihapus.',
        ]);
    }

    /**
     * GET /api/exams/{id}/attempts
     */
    public function attempts(Request $request, int $id): JsonResponse
    {
        $workspace = $this->quotaService->resolveWorkspaceForUser($request->user());
        $exam = Exam::where('id', $id)
            ->where('workspace_id', $workspace?->id)
            ->firstOrFail();

        $attempts = ExamAttempt::with(['mentee:id,name,email'])
            ->where('exam_id', $exam->id)
            ->latest('id')
            ->get();

        return response()->json([
            'status' => 'success',
            'exam'   => $exam->only(['id', 'title', 'passing_score', 'duration_minutes', 'status']),
            'data'   => $attempts,
        ]);
    }

    /**
     * GET /api/exam-attempts/{attemptId}
     */
    public function showAttempt(Request $request, int $attemptId): JsonResponse
    {
        $workspace = $this->quotaService->resolveWorkspaceForUser($request->user());
        $attempt = ExamAttempt::with([
            'mentee:id,name,email',
            'exam.examQuestions.question',
            'answers.question',
        ])->findOrFail($attemptId);

        if ((int) $attempt->exam->workspace_id !== (int) $workspace?->id) {
            abort(403, 'Akses ditolak.');
        }

        return response()->json([
            'status' => 'success',
            'data'   => $attempt,
        ]);
    }

    /**
     * POST /api/exam-attempts/{attemptId}/grade
     */
    public function gradeAttempt(Request $request, int $attemptId): JsonResponse
    {
        $workspace = $this->quotaService->resolveWorkspaceForUser($request->user());
        $attempt = ExamAttempt::with('exam')->findOrFail($attemptId);

        if ((int) $attempt->exam->workspace_id !== (int) $workspace?->id) {
            abort(403, 'Akses ditolak.');
        }

        $validated = $request->validate([
            'grades'                   => 'required|array',
            'grades.*.question_id'     => 'required|integer',
            'grades.*.points_awarded'  => 'required|numeric|min:0',
            'grades.*.mentor_feedback' => 'nullable|string|max:2000',
            'mentor_notes'             => 'nullable|string|max:2000',
        ]);

        try {
            $graded = $this->examService->gradeAttemptByMentor(
                $attempt,
                $validated['grades'],
                $validated['mentor_notes'] ?? null
            );

            return response()->json([
                'status'  => 'success',
                'message' => 'Penilaian ujian berhasil disimpan dan skor akhir mentee telah diperbarui.',
                'data'    => $graded,
            ]);
        } catch (Exception $e) {
            return response()->json([
                'status'  => 'error',
                'message' => \App\Support\SafeError::message($e),
            ], 422);
        }
    }

    protected function validateExamPayload(Request $request, int $workspaceId): array
    {
        $validated = $request->validate([
            'class_id'                => 'nullable|integer',
            'title'                   => 'required|string|max:200',
            'description'             => 'nullable|string|max:2000',
            'duration_minutes'        => 'nullable|integer|min:1|max:360',
            'passing_score'           => 'nullable|integer|min:0|max:100',
            'shuffle_questions'       => 'nullable|boolean',
            'shuffle_options'         => 'nullable|boolean',
            'show_explanation'        => 'nullable|boolean',
            'max_attempts'            => 'nullable|integer|min:1|max:10',
            'starts_at'               => 'nullable|date',
            'ends_at'                 => 'nullable|date|after_or_equal:starts_at',
            'status'                  => 'nullable|string|in:draft,published,closed',
            'question_ids'            => 'nullable|array',
            'question_ids.*'          => 'integer',
            'auto_pick'               => 'nullable|array',
            'auto_pick.count'         => 'required_with:auto_pick|integer|min:1|max:100',
            'auto_pick.category_id'   => 'nullable|integer',
        ]);

        if (!empty($validated['class_id'])) {
            $validClass = MentoringClass::where('id', $validated['class_id'])
                ->where('workspace_id', $workspaceId)
                ->exists();
            if (!$validClass) {
                $validated['class_id'] = null;
            }
        }

        return $validated;
    }

    protected function syncExamQuestions(Exam $exam, int $workspaceId, array $validated): void
    {
        $selectedQuestions = collect();

        if (!empty($validated['auto_pick']['count'])) {
            $q = Question::where('workspace_id', $workspaceId);
            if (!empty($validated['auto_pick']['category_id'])) {
                $q->where('category_id', (int) $validated['auto_pick']['category_id']);
            }
            $selectedQuestions = $q->inRandomOrder()
                ->limit((int) $validated['auto_pick']['count'])
                ->get();
        } elseif (isset($validated['question_ids']) && is_array($validated['question_ids'])) {
            $ids = array_values(array_unique(array_map('intval', $validated['question_ids'])));
            if (!empty($ids)) {
                $byId = Question::where('workspace_id', $workspaceId)
                    ->whereIn('id', $ids)
                    ->get()
                    ->keyBy('id');
                foreach ($ids as $qid) {
                    if ($byId->has($qid)) {
                        $selectedQuestions->push($byId->get($qid));
                    }
                }
            }
        } else {
            return;
        }

        ExamQuestion::where('exam_id', $exam->id)->delete();

        foreach ($selectedQuestions->values() as $idx => $question) {
            ExamQuestion::create([
                'exam_id'     => $exam->id,
                'question_id' => $question->id,
                'points'      => $question->default_points ?: 10,
                'sort_order'  => $idx + 1,
            ]);
        }
    }
}
