<?php

namespace App\Http\Controllers;

use App\Exceptions\QuotaExceededException;
use App\Models\Workspace;
use App\Models\WorkspaceMember;
use App\Services\QuotaService;
use App\Services\WorkspaceTeamService;
use App\Support\PerPage;
use App\Support\SafeError;
use Exception;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Panel Studio: pemilik workspace mengelola tim, pasangan mentor-mentee, pengumuman, dan rekap nilai.
 */
class WorkspacePanelController extends Controller
{
    public function __construct(
        protected QuotaService $quotaService,
        protected WorkspaceTeamService $team
    ) {
    }

    /**
     * GET /api/workspace/panel
     */
    public function show(Request $request): JsonResponse
    {
        return response()->json([
            'status' => 'success',
            'data'   => $this->team->overview($this->ownedWorkspace($request)),
        ]);
    }

    /**
     * POST /api/workspace/pairings
     */
    public function assignMentor(Request $request): JsonResponse
    {
        $workspace = $this->ownedWorkspace($request);
        $validated = $request->validate([
            'mentee_id' => 'required|integer',
            'mentor_id' => 'required|integer',
            'class_id'  => 'nullable|integer',
        ]);

        return $this->attempt(function () use ($workspace, $validated) {
            // Tidak dikunci per paket: pemilik yang turun dari Studio tetap harus bisa menarik mentee dari timnya
            $pairing = $this->team->assignMentor(
                $workspace,
                (int) $validated['mentee_id'],
                (int) $validated['mentor_id'],
                isset($validated['class_id']) ? (int) $validated['class_id'] : null
            );

            return "{$pairing->mentee->name} sekarang dibimbing oleh {$pairing->mentor()->value('name')}.";
        });
    }

    /**
     * DELETE /api/workspace/mentors/{member}
     */
    public function removeMentor(Request $request, WorkspaceMember $member): JsonResponse
    {
        $workspace = $this->ownedWorkspace($request);
        abort_unless(
            (int) $member->workspace_id === (int) $workspace->id && $member->role === 'mentor' && $member->status === 'active',
            404,
            'Mentor tidak ditemukan di workspace Anda.'
        );

        return $this->attempt(function () use ($workspace, $member) {
            $this->team->removeMentor($workspace, $member);

            return "{$member->user?->name} sudah dikeluarkan dari tim. Kelasnya sekarang menjadi milik Anda.";
        });
    }

    /**
     * POST /api/workspace/broadcast
     */
    public function broadcast(Request $request): JsonResponse
    {
        $workspace = $this->ownedWorkspace($request);
        $validated = $request->validate([
            'title'   => 'required|string|max:150',
            'message' => 'required|string|max:1000',
            'target'  => 'required|in:all,mentors,mentees',
        ]);

        return $this->attempt(function () use ($workspace, $validated) {
            $this->quotaService->assertHasFeature($workspace, 'broadcast_push', 'Broadcast Pengumuman');
            $sent = $this->team->broadcast($workspace, $validated['title'], $validated['message'], $validated['target']);
            if ($sent === 0) {
                throw new Exception('Belum ada penerima untuk pilihan ini.');
            }

            return "Pengumuman terkirim ke {$sent} orang.";
        });
    }

    /**
     * GET /api/workspace/submissions
     */
    public function gradeRecap(Request $request): JsonResponse
    {
        $workspace = $this->ownedWorkspace($request);
        try {
            $this->quotaService->assertHasFeature($workspace, 'admin_panel', 'Rekap Nilai Massal');
        } catch (QuotaExceededException $e) {
            return $e->toResponse();
        }
        $rows = $this->team->gradeRecap($workspace, PerPage::from($request->only('per_page')));

        return response()->json([
            'status' => 'success',
            'data'   => $rows->items(),
            'meta'   => [
                'current_page' => $rows->currentPage(),
                'last_page'    => $rows->lastPage(),
                'per_page'     => $rows->perPage(),
                'total'        => $rows->total(),
            ],
        ]);
    }

    private function ownedWorkspace(Request $request): Workspace
    {
        $workspace = $this->quotaService->resolveWorkspaceForUser($request->user());
        if (!$workspace || (int) $workspace->owner_id !== (int) $request->user()->id) {
            throw new HttpResponseException(response()->json([
                'status'  => 'forbidden',
                'message' => 'Hanya pemilik workspace yang bisa membuka Panel Studio.',
            ], 403));
        }

        return $workspace;
    }

    private function attempt(callable $action): JsonResponse
    {
        try {
            return response()->json(['status' => 'success', 'message' => $action()]);
        } catch (QuotaExceededException $e) {
            return $e->toResponse();
        } catch (Exception $e) {
            return response()->json(['status' => 'error', 'message' => SafeError::message($e)], 422);
        }
    }
}
