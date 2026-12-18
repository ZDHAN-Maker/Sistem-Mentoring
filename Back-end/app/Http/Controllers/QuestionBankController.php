<?php

namespace App\Http\Controllers;

use App\Exceptions\QuotaExceededException;
use App\Models\Question;
use App\Models\QuestionCategory;
use App\Services\QuotaService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class QuestionBankController extends Controller
{
    public function __construct(protected QuotaService $quotaService)
    {
    }

    /**
     * GET /api/question-categories
     */
    public function categories(Request $request): JsonResponse
    {
        $workspace = $this->quotaService->resolveWorkspaceForUser($request->user());
        if (!$workspace) {
            return response()->json(['status' => 'success', 'data' => []]);
        }

        $categories = QuestionCategory::withCount('questions')
            ->where('workspace_id', $workspace->id)
            ->orderBy('name')
            ->get();

        return response()->json([
            'status' => 'success',
            'data'   => $categories,
        ]);
    }

    /**
     * POST /api/question-categories
     */
    public function storeCategory(Request $request): JsonResponse
    {
        $workspace = $this->quotaService->resolveWorkspaceForUser($request->user());
        if (!$workspace) {
            return response()->json(['status' => 'error', 'message' => 'Workspace tidak ditemukan.'], 404);
        }

        $validated = $request->validate([
            'name'        => 'required|string|max:120',
            'description' => 'nullable|string|max:300',
        ]);

        $category = QuestionCategory::create([
            'workspace_id' => $workspace->id,
            'mentor_id'    => $request->user()->id,
            'name'         => trim($validated['name']),
            'description'  => $validated['description'] ?? null,
        ]);

        return response()->json([
            'status'  => 'success',
            'message' => 'Kategori soal berhasil dibuat.',
            'data'    => $category->loadCount('questions'),
        ], 201);
    }

    /**
     * DELETE /api/question-categories/{id}
     */
    public function destroyCategory(Request $request, int $id): JsonResponse
    {
        $workspace = $this->quotaService->resolveWorkspaceForUser($request->user());
        $category = QuestionCategory::where('id', $id)
            ->where('workspace_id', $workspace?->id)
            ->firstOrFail();

        $category->delete();

        return response()->json([
            'status'  => 'success',
            'message' => 'Kategori soal berhasil dihapus.',
        ]);
    }

    /**
     * GET /api/questions
     */
    public function index(Request $request): JsonResponse
    {
        $workspace = $this->quotaService->resolveWorkspaceForUser($request->user());
        if (!$workspace) {
            return response()->json(['status' => 'success', 'data' => [], 'quota' => null]);
        }

        $query = Question::with('category:id,name')
            ->where('workspace_id', $workspace->id);

        if ($request->filled('category_id')) {
            $query->where('category_id', (int) $request->input('category_id'));
        }
        if ($request->filled('type')) {
            $query->where('type', $request->input('type'));
        }
        if ($request->filled('difficulty')) {
            $query->where('difficulty', $request->input('difficulty'));
        }
        if ($request->filled('search')) {
            $kw = trim((string) $request->input('search'));
            $query->where('question_text', 'like', "%{$kw}%");
        }

        $questions = $query->latest('id')->get();
        $quota = $this->quotaService->getUsageAndLimits($workspace);

        return response()->json([
            'status' => 'success',
            'data'   => $questions,
            'quota'  => [
                'used'  => $quota['usage']['questions'],
                'limit' => $quota['limits']['max_questions'],
                'plan'  => $quota['subscription']['plan_title'],
            ],
        ]);
    }

    /**
     * POST /api/questions
     */
    public function store(Request $request): JsonResponse
    {
        $workspace = $this->quotaService->resolveWorkspaceForUser($request->user());
        if (!$workspace) {
            return response()->json(['status' => 'error', 'message' => 'Workspace tidak ditemukan.'], 404);
        }

        try {
            $this->quotaService->assertCanCreateQuestion($workspace, 1);
        } catch (QuotaExceededException $e) {
            return $e->toResponse();
        }

        $validated = $this->validateQuestionPayload($request, $workspace->id);

        $question = Question::create([
            'workspace_id'   => $workspace->id,
            'mentor_id'      => $request->user()->id,
            'category_id'    => $validated['category_id'] ?? null,
            'type'           => $validated['type'],
            'difficulty'     => $validated['difficulty'] ?? 'medium',
            'question_text'  => $validated['question_text'],
            'options'        => $validated['options'],
            'correct_answer' => $validated['correct_answer'],
            'explanation'    => $validated['explanation'] ?? null,
            'default_points' => $validated['default_points'] ?? 10,
        ]);

        return response()->json([
            'status'  => 'success',
            'message' => 'Butir soal berhasil ditambahkan ke Bank Soal.',
            'data'    => $question->load('category:id,name'),
        ], 201);
    }

    /**
     * PUT /api/questions/{id}
     */
    public function update(Request $request, int $id): JsonResponse
    {
        $workspace = $this->quotaService->resolveWorkspaceForUser($request->user());
        $question = Question::where('id', $id)
            ->where('workspace_id', $workspace?->id)
            ->firstOrFail();

        $validated = $this->validateQuestionPayload($request, $workspace->id);

        $question->update([
            'category_id'    => $validated['category_id'] ?? null,
            'type'           => $validated['type'],
            'difficulty'     => $validated['difficulty'] ?? 'medium',
            'question_text'  => $validated['question_text'],
            'options'        => $validated['options'],
            'correct_answer' => $validated['correct_answer'],
            'explanation'    => $validated['explanation'] ?? null,
            'default_points' => $validated['default_points'] ?? 10,
        ]);

        return response()->json([
            'status'  => 'success',
            'message' => 'Butir soal berhasil diperbarui.',
            'data'    => $question->fresh('category:id,name'),
        ]);
    }

    /**
     * DELETE /api/questions/{id}
     */
    public function destroy(Request $request, int $id): JsonResponse
    {
        $workspace = $this->quotaService->resolveWorkspaceForUser($request->user());
        $question = Question::where('id', $id)
            ->where('workspace_id', $workspace?->id)
            ->firstOrFail();

        $question->delete();

        return response()->json([
            'status'  => 'success',
            'message' => 'Butir soal berhasil dihapus dari Bank Soal.',
        ]);
    }

    protected function validateQuestionPayload(Request $request, int $workspaceId): array
    {
        $validated = $request->validate([
            'category_id'        => 'nullable|integer',
            'type'               => 'required|string|in:multiple_choice,true_false,essay',
            'difficulty'         => 'nullable|string|in:easy,medium,hard',
            'question_text'      => 'required|string|max:5000',
            'options'            => 'nullable|array',
            'options.*.key'      => 'required_with:options|string|max:16',
            'options.*.text'     => 'required_with:options|string|max:1000',
            'correct_answer'     => 'nullable|string|max:50',
            'explanation'        => 'nullable|string|max:3000',
            'default_points'     => 'nullable|integer|min:1|max:100',
        ]);

        if (!empty($validated['category_id'])) {
            $validCat = QuestionCategory::where('id', $validated['category_id'])
                ->where('workspace_id', $workspaceId)
                ->exists();
            if (!$validCat) {
                $validated['category_id'] = null;
            }
        }

        if ($validated['type'] === 'multiple_choice') {
            $options = array_values(array_filter(
                $validated['options'] ?? [],
                fn ($opt) => !empty(trim((string) ($opt['text'] ?? '')))
            ));
            if (count($options) < 2) {
                abort(response()->json([
                    'status'  => 'error',
                    'message' => 'Soal pilihan ganda wajib memiliki minimal 2 opsi jawaban.',
                ], 422));
            }
            $keys = array_map(fn ($o) => strtoupper(trim($o['key'])), $options);
            $correct = strtoupper(trim((string) ($validated['correct_answer'] ?? '')));
            if (!in_array($correct, $keys, true)) {
                abort(response()->json([
                    'status'  => 'error',
                    'message' => 'Pilih salah satu opsi sebagai kunci jawaban yang benar.',
                ], 422));
            }
            $validated['options'] = array_map(fn ($o) => [
                'key'  => strtoupper(trim($o['key'])),
                'text' => trim($o['text']),
            ], $options);
            $validated['correct_answer'] = $correct;
        } elseif ($validated['type'] === 'true_false') {
            $validated['options'] = [
                ['key' => 'TRUE', 'text' => 'Benar'],
                ['key' => 'FALSE', 'text' => 'Salah'],
            ];
            $correct = strtoupper(trim((string) ($validated['correct_answer'] ?? 'TRUE')));
            $validated['correct_answer'] = in_array($correct, ['TRUE', 'FALSE'], true) ? $correct : 'TRUE';
        } else {
            // Essay
            $validated['options']        = null;
            $validated['correct_answer'] = null;
        }

        return $validated;
    }
}
