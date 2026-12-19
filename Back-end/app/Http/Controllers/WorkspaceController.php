<?php

namespace App\Http\Controllers;

use App\Exceptions\QuotaExceededException;
use App\Models\Role;
use App\Models\SubscriptionPlan;
use App\Models\User;
use App\Models\Workspace;
use App\Models\WorkspaceMember;
use App\Services\QuotaService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class WorkspaceController extends Controller
{
    public function __construct(protected QuotaService $quotaService)
    {
    }

    /**
     * GET /api/workspace/me
     * Mengembalikan informasi workspace aktif, paket langganan, kuota batas & pemakaian saat ini.
     */
    public function me(Request $request): JsonResponse
    {
        $user = $request->user();
        $workspace = $this->quotaService->resolveWorkspaceForUser($user);

        if (!$workspace) {
            return response()->json([
                'status' => 'success',
                'data'   => null,
            ]);
        }

        $info = $this->quotaService->getUsageAndLimits($workspace);
        $members = WorkspaceMember::with('user:id,name,email,is_active')
            ->where('workspace_id', $workspace->id)
            ->get();

        return response()->json([
            'status' => 'success',
            'data'   => array_merge($info, [
                'members' => $members,
            ]),
        ]);
    }

    /**
     * POST /api/workspace/subscription
     * Override paket langganan secara langsung (terbatas khusus Admin; Mentor wajib via /api/billing/checkout).
     */
    public function updateSubscription(Request $request): JsonResponse
    {
        $user = $request->user();
        if (!$user->hasRole('Admin')) {
            return response()->json([
                'status'  => 'payment_required',
                'message' => 'Perubahan paket wajib melalui checkout pembayaran (/api/billing/checkout).',
            ], 402);
        }

        $validated = $request->validate([
            'plan_code'     => 'required|string|in:starter,pro,studio,mentorship',
            'billing_cycle' => 'nullable|string|in:monthly,yearly',
        ]);

        $workspace = $this->quotaService->resolveWorkspaceForUser($user);
        if (!$workspace) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Workspace tidak ditemukan.',
            ], 404);
        }

        $code = $this->quotaService->normalizePlanCode($validated['plan_code']);
        $plan = SubscriptionPlan::where('code', $code)->firstOrFail();

        $this->quotaService->assignSubscription(
            $workspace,
            $plan,
            $validated['billing_cycle'] ?? 'monthly'
        );

        return response()->json([
            'status'  => 'success',
            'message' => "Paket workspace berhasil diperbarui ke {$plan->title}.",
            'data'    => $this->quotaService->getUsageAndLimits($workspace),
        ]);
    }

    /**
     * POST /api/workspace/mentors
     * Menambahkan akun mentor tambahan ke dalam workspace (dibatasi max_mentors paket).
     */
    public function addMentor(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name'     => 'required|string|max:255',
            'email'    => 'required|email|max:255',
            'password' => 'nullable|string|min:8',
        ]);

        $owner = $request->user();
        $workspace = $this->quotaService->resolveWorkspaceForUser($owner);

        if (!$workspace || ((int) $workspace->owner_id !== (int) $owner->id && !$owner->hasRole('Admin'))) {
            return response()->json([
                'status'  => 'forbidden',
                'message' => 'Hanya pemilik workspace yang dapat menambahkan mentor.',
            ], 403);
        }

        try {
            $member = DB::transaction(function () use ($workspace, $validated) {
                $lockedWorkspace = Workspace::where('id', $workspace->id)->lockForUpdate()->firstOrFail();
                $this->quotaService->assertCanAddMentor($lockedWorkspace);

                $mentorUser = User::where('email', $validated['email'])->first();
                if (!$mentorUser) {
                    $mentorUser = User::create([
                        'name'      => $validated['name'],
                        'email'     => $validated['email'],
                        'password'  => Hash::make($validated['password'] ?? 'password123'),
                        'is_active' => true,
                    ]);
                    $mentorRole = Role::where('name', 'Mentor')->first();
                    if ($mentorRole) {
                        $mentorUser->roles()->syncWithoutDetaching([$mentorRole->id]);
                    }
                }

                return WorkspaceMember::updateOrCreate(
                    ['workspace_id' => $lockedWorkspace->id, 'user_id' => $mentorUser->id],
                    ['role' => 'mentor', 'status' => 'active', 'joined_at' => now()]
                )->load('user:id,name,email,is_active');
            });

            return response()->json([
                'status'  => 'success',
                'message' => 'Mentor berhasil ditambahkan ke workspace.',
                'data'    => $member,
            ], 201);
        } catch (QuotaExceededException $e) {
            return $e->toResponse();
        }
    }
}
