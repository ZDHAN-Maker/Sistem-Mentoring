<?php

namespace App\Http\Controllers;

use App\Exceptions\QuotaExceededException;
use App\Models\MentoringClass;
use App\Models\Pairing;
use App\Models\Workspace;
use App\Models\WorkspaceMember;
use App\Services\QuotaService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class MentoringClassController extends Controller
{
    public function __construct(protected QuotaService $quotaService)
    {
    }

    private function generateUniqueInviteCode(): string
    {
        do {
            $code = 'MCLS-' . strtoupper(Str::random(5));
        } while (MentoringClass::where('invite_code', $code)->exists());

        return $code;
    }

    /**
     * GET /api/classes
     * Mentor: melihat kelas di workspace miliknya. Mentee: melihat kelas yang diikuti. Admin: semua kelas.
     */
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();

        if ($user->hasRole('Admin')) {
            $classes = MentoringClass::with(['mentor:id,name,email', 'workspace:id,name'])
                ->withCount(['pairings as active_mentees_count' => fn($q) => $q->where('status', 'active')])
                ->latest()
                ->get();
        } elseif ($user->hasRole('Mentor')) {
            $workspace = $this->quotaService->resolveWorkspaceForUser($user);
            $classes = MentoringClass::where('workspace_id', $workspace?->id)
                ->withCount(['pairings as active_mentees_count' => fn($q) => $q->where('status', 'active')])
                ->latest()
                ->get();
        } else {
            $classes = MentoringClass::whereHas('pairings', function ($q) use ($user) {
                $q->where('mentee_id', $user->id)->where('status', 'active');
            })->with('mentor:id,name,email')->latest()->get();
        }

        return response()->json([
            'status' => 'success',
            'data'   => $classes,
        ]);
    }

    /**
     * POST /api/classes
     * Mentor membuat kelas baru (dibatasi kuota max_classes paket).
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'title'       => 'required|string|max:150',
            'description' => 'nullable|string|max:1000',
        ]);

        $mentor = $request->user();
        $workspace = $this->quotaService->resolveWorkspaceForUser($mentor);
        if (!$workspace) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Kelas hanya bisa dibuat oleh akun yang memiliki workspace mentor.',
            ], 422);
        }

        try {
            $class = DB::transaction(function () use ($workspace, $mentor, $validated) {
                $lockedWorkspace = Workspace::where('id', $workspace->id)->lockForUpdate()->firstOrFail();
                $this->quotaService->assertCanCreateClass($lockedWorkspace);

                return MentoringClass::create([
                    'workspace_id' => $lockedWorkspace->id,
                    'mentor_id'    => $mentor->id,
                    'title'        => trim($validated['title']),
                    'description'  => $validated['description'] ?? null,
                    'invite_code'  => $this->generateUniqueInviteCode(),
                    'status'       => 'active',
                ]);
            });

            return response()->json([
                'status'  => 'success',
                'message' => 'Kelas mentoring berhasil dibuat.',
                'data'    => $class,
            ], 201);
        } catch (QuotaExceededException $e) {
            return $e->toResponse();
        }
    }

    /**
     * PUT /api/classes/{mentoringClass}
     * Mentor memperbarui nama/deskripsi/status kelas miliknya.
     */
    public function update(Request $request, MentoringClass $mentoringClass): JsonResponse
    {
        $user = $request->user();
        if ((int) $mentoringClass->mentor_id !== (int) $user->id && !$user->hasRole('Admin')) {
            return response()->json([
                'status'  => 'forbidden',
                'message' => 'Anda tidak berhak mengubah kelas ini.',
            ], 403);
        }

        $validated = $request->validate([
            'title'       => 'sometimes|required|string|max:150',
            'description' => 'nullable|string|max:1000',
            'status'      => 'sometimes|required|in:active,archived',
        ]);

        // Jika mengaktifkan kembali kelas yang diarsipkan, cek kuota dulu
        if (isset($validated['status']) && $validated['status'] === 'active' && $mentoringClass->status !== 'active') {
            try {
                $this->quotaService->assertCanCreateClass($mentoringClass->workspace);
            } catch (QuotaExceededException $e) {
                return $e->toResponse();
            }
        }

        $mentoringClass->update($validated);

        return response()->json([
            'status'  => 'success',
            'message' => 'Data kelas berhasil diperbarui.',
            'data'    => $mentoringClass,
        ]);
    }

    /**
     * POST /api/classes/{mentoringClass}/regenerate-code
     */
    public function regenerateCode(Request $request, MentoringClass $mentoringClass): JsonResponse
    {
        $user = $request->user();
        if ((int) $mentoringClass->mentor_id !== (int) $user->id && !$user->hasRole('Admin')) {
            return response()->json([
                'status'  => 'forbidden',
                'message' => 'Akses ditolak.',
            ], 403);
        }

        $mentoringClass->update([
            'invite_code' => $this->generateUniqueInviteCode(),
        ]);

        return response()->json([
            'status'  => 'success',
            'message' => 'Kode undangan baru berhasil dibuat.',
            'data'    => $mentoringClass,
        ]);
    }

    /**
     * POST /api/classes/join
     * Mentee bergabung ke kelas mentor menggunakan invite_code (dengan pengecekan kuota mentee).
     */
    public function joinByCode(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'invite_code' => 'required|string|max:32',
        ]);

        $mentee = $request->user();
        $code = strtoupper(trim($validated['invite_code']));

        $class = MentoringClass::where('invite_code', $code)
            ->where('status', 'active')
            ->first();

        if (!$class) {
            return response()->json([
                'status'  => 'error',
                'message' => "Kode kelas '{$code}' tidak ditemukan atau sudah tidak aktif.",
            ], 404);
        }

        $existingActive = Pairing::where('mentee_id', $mentee->id)
            ->where('status', 'active')
            ->first();

        if ($existingActive) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Anda sudah terdaftar dalam sesi mentoring aktif. Selesaikan sesi sebelumnya terlebih dahulu.',
            ], 422);
        }

        try {
            $pairing = DB::transaction(function () use ($class, $mentee) {
                $lockedWorkspace = Workspace::where('id', $class->workspace_id)->lockForUpdate()->firstOrFail();
                $this->quotaService->assertCanAddMentee($lockedWorkspace, $mentee->id);

                WorkspaceMember::firstOrCreate(
                    ['workspace_id' => $lockedWorkspace->id, 'user_id' => $mentee->id],
                    ['role' => 'mentee', 'status' => 'active', 'joined_at' => now()]
                );

                return Pairing::create([
                    'workspace_id'    => $lockedWorkspace->id,
                    'class_id'        => $class->id,
                    'mentor_id'       => $class->mentor_id,
                    'mentee_id'       => $mentee->id,
                    'duration_months' => 1,
                    'status'          => 'active',
                    'started_at'      => now()->toDateString(),
                    'ended_at'        => now()->addMonth()->toDateString(),
                    'notes'           => "Bergabung melalui kelas: {$class->title}",
                ]);
            });

            return response()->json([
                'status'  => 'success',
                'message' => "Berhasil bergabung ke kelas '{$class->title}'!",
                'data'    => $pairing->load(['mentor:id,name,email', 'mentoringClass:id,title,invite_code']),
            ], 201);
        } catch (QuotaExceededException $e) {
            return $e->toResponse();
        }
    }
}
