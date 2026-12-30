<?php

namespace App\Http\Controllers;

use App\Exceptions\QuotaExceededException;
use App\Models\Role;
use App\Models\SubscriptionPlan;
use App\Models\User;
use App\Models\Workspace;
use App\Models\WorkspaceMember;
use App\Services\PasswordResetLinkService;
use App\Services\QuotaService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\ValidationException;

class WorkspaceController extends Controller
{
    public function __construct(
        protected QuotaService $quotaService,
        protected PasswordResetLinkService $passwordResetLinks
    ) {
    }

    /**
     * GET /api/workspace/me
     * Mengembalikan informasi workspace aktif, paket langganan, kuota batas & pemakaian saat ini.
     */
    public function me(Request $request): JsonResponse
    {
        $user = $request->user();
        $workspace = $this->quotaService->resolveWorkspaceForUser($user);
        // Di luar 'data' karena mentee yang sudah lulus tidak punya workspace aktif
        $canExportAndPush = $this->quotaService->canExportAndPush($user);
        $access = ['export_reports' => $canExportAndPush, 'web_push' => $canExportAndPush];

        if (!$workspace) {
            return response()->json([
                'status' => 'success',
                'data'   => null,
                'access' => $access,
            ]);
        }

        $info = $this->quotaService->getUsageAndLimits($workspace);
        // Hanya tim mentor. Mentee juga membuka endpoint ini, jadi data mentee lain tidak boleh ikut.
        $members = WorkspaceMember::with('user:id,name,email,is_active')
            ->where('workspace_id', $workspace->id)
            ->whereIn('role', ['owner', 'mentor'])
            ->where('status', 'active')
            ->get();

        return response()->json([
            'status' => 'success',
            'data'   => array_merge($info, [
                'members'  => $members,
                'is_owner' => (int) $workspace->owner_id === (int) $user->id,
                'plan_changes' => $this->quotaService->previewPlanChanges($workspace),
            ]),
            'access' => $access,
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
            'password' => ['nullable', 'string', Password::defaults()],
        ]);
        $validated['email'] = Str::lower(trim($validated['email']));

        $owner = $request->user();
        $workspace = $this->quotaService->resolveWorkspaceForUser($owner);

        if (!$workspace || ((int) $workspace->owner_id !== (int) $owner->id && !$owner->hasRole('Admin'))) {
            return response()->json([
                'status'  => 'forbidden',
                'message' => 'Hanya pemilik workspace yang dapat menambahkan mentor.',
            ], 403);
        }

        try {
            $newMentor = null;
            $member = DB::transaction(function () use ($workspace, $validated, &$newMentor) {
                $lockedWorkspace = Workspace::where('id', $workspace->id)->lockForUpdate()->firstOrFail();
                $this->quotaService->assertCanAddMentor($lockedWorkspace);

                $mentorUser = User::where('email', $validated['email'])->first();
                if (!$mentorUser) {
                    $mentorUser = User::create([
                        'name'      => $validated['name'],
                        'email'     => $validated['email'],
                        'password'  => Hash::make($validated['password'] ?? Str::random(40)),
                        'is_active' => true,
                    ]);
                    $mentorRole = Role::where('name', 'Mentor')->first();
                    if ($mentorRole) {
                        $mentorUser->roles()->syncWithoutDetaching([$mentorRole->id]);
                    }
                    $newMentor = $mentorUser;
                } elseif (!$mentorUser->hasRole('Mentor')) {
                    throw ValidationException::withMessages([
                        'email' => 'Email ini sudah dipakai akun yang bukan Mentor. Gunakan email lain.',
                    ]);
                }

                return WorkspaceMember::updateOrCreate(
                    ['workspace_id' => $lockedWorkspace->id, 'user_id' => $mentorUser->id],
                    ['role' => 'mentor', 'status' => 'active', 'joined_at' => now()]
                )->load('user:id,name,email,is_active');
            });

            $message = 'Mentor berhasil ditambahkan ke workspace.';
            if ($newMentor && empty($validated['password'])) {
                $message = $this->passwordResetLinks->send($newMentor)
                    ? "Akun mentor dibuat. Tautan untuk membuat kata sandi dikirim ke {$newMentor->email} (berlaku 60 menit)."
                    : 'Akun mentor dibuat, tetapi email gagal terkirim. Minta mentor memakai menu "Lupa kata sandi" di halaman masuk.';
            }

            return response()->json([
                'status'  => 'success',
                'message' => $message,
                'data'    => $member,
            ], 201);
        } catch (QuotaExceededException $e) {
            return $e->toResponse();
        }
    }
}
