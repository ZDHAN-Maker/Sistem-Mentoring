<?php

namespace App\Http\Controllers;

use App\Models\Workspace;
use App\Services\QuotaService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Admin (pemilik platform) melihat kuota tiap pelanggan dan memberi tambahan mentee per workspace.
 */
class AdminWorkspaceController extends Controller
{
    public function __construct(protected QuotaService $quotaService)
    {
    }

    /**
     * GET /api/admin/workspaces?search=
     */
    public function index(Request $request): JsonResponse
    {
        $search = trim((string) $request->query('search', ''));
        $page = Workspace::with('owner:id,name,email')
            ->when($search !== '', fn ($query) => $query->where(
                fn ($q) => $q->where('name', 'like', "%{$search}%")
                    ->orWhereHas('owner', fn ($o) => $o->where('name', 'like', "%{$search}%")->orWhere('email', 'like', "%{$search}%"))
            ))
            ->latest('id')
            ->paginate(10);

        return response()->json([
            'status' => 'success',
            'data'   => collect($page->items())->map(fn (Workspace $workspace) => $this->summary($workspace)),
            'meta'   => [
                'current_page' => $page->currentPage(),
                'last_page'    => $page->lastPage(),
                'total'        => $page->total(),
            ],
        ]);
    }

    /**
     * PATCH /api/admin/workspaces/{workspace}/extra-mentees
     */
    public function updateExtraMentees(Request $request, Workspace $workspace): JsonResponse
    {
        $validated = $request->validate([
            'extra_mentees' => 'required|integer|min:0|max:1000',
        ]);

        $workspace->update($validated);
        $summary = $this->summary($workspace->load('owner:id,name,email'));

        return response()->json([
            'status'  => 'success',
            'message' => "Kuota mentee {$workspace->name} sekarang " . ($summary['max_mentees'] ?? 'tanpa batas') . '.',
            'data'    => $summary,
        ]);
    }

    private function summary(Workspace $workspace): array
    {
        $info = $this->quotaService->getUsageAndLimits($workspace);

        return [
            'id'            => $workspace->id,
            'name'          => $workspace->name,
            'owner'         => $workspace->owner?->only(['id', 'name', 'email']),
            'plan_title'    => $info['subscription']['plan_title'],
            'mentees'       => $info['usage']['mentees'],
            'max_mentees'   => $info['limits']['max_mentees'],
            'extra_mentees' => (int) $workspace->extra_mentees,
        ];
    }
}
