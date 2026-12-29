<?php

namespace App\Services;

use App\Models\MentoringClass;
use App\Models\Pairing;
use App\Models\Role;
use App\Models\User;
use App\Models\Workspace;
use App\Models\WorkspaceMember;
use Exception;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class AuthService
{
    public function __construct(protected QuotaService $quotaService)
    {
    }

    /**
     * Terbitkan token API dengan masa berlaku ("Ingat saya" memakai masa berlaku lebih panjang).
     */
    public function issueToken(User $user, bool $remember = false): string
    {
        $expiresAt = $remember
            ? now()->addDays((int) config('sanctum.remember_days', 30))
            : now()->addHours((int) config('sanctum.session_hours', 12));

        return $user->createToken('auth_token', ['*'], $expiresAt)->plainTextToken;
    }

    /**
     * Menangani proses registrasi user, penetapan role, dan provisioning Workspace / Join Kelas.
     */
    public function registerUser(array $data): array
    {
        return DB::transaction(function () use ($data) {
            $user = User::create([
                'name'      => $data['name'],
                'email'     => $data['email'],
                'password'  => Hash::make($data['password']),
                'is_active' => true,
            ]);

            $role = Role::where('name', $data['role'])->first();
            if (!$role) {
                throw new Exception("Role '{$data['role']}' tidak ditemukan di sistem.");
            }

            $user->roles()->attach($role->id);

            $workspace = null;
            $joinedClass = null;
            $pendingCheckout = null;

            if ($data['role'] === 'Mentor') {
                $requestedPlan = $this->quotaService->normalizePlanCode($data['plan_code'] ?? 'starter');
                $requestedCycle = ($data['billing_cycle'] ?? 'yearly') === 'monthly' ? 'monthly' : 'yearly';

                // Workspace baru selalu dimulai aman di kuota Starter sampai pembayaran terverifikasi
                $workspace = $this->quotaService->provisionWorkspaceForMentor(
                    $user,
                    'starter',
                    $requestedCycle,
                    $data['workspace_name'] ?? null
                );

                if (in_array($requestedPlan, ['pro', 'studio'], true)) {
                    $pendingCheckout = [
                        'plan_code'     => $requestedPlan,
                        'billing_cycle' => $requestedCycle,
                    ];
                }
            } elseif ($data['role'] === 'Mentee' && !empty($data['invite_code'])) {
                $code = strtoupper(trim($data['invite_code']));
                $class = MentoringClass::where('invite_code', $code)
                    ->where('status', 'active')
                    ->first();

                if (!$class) {
                    throw new Exception("Kode kelas '{$code}' tidak ditemukan atau sudah tidak aktif.");
                }

                $workspace = Workspace::where('id', $class->workspace_id)->lockForUpdate()->firstOrFail();
                $this->quotaService->assertCanAddMentee($workspace, $user->id);

                WorkspaceMember::firstOrCreate(
                    ['workspace_id' => $workspace->id, 'user_id' => $user->id],
                    ['role' => 'mentee', 'status' => 'active', 'joined_at' => now()]
                );

                Pairing::create([
                    'workspace_id'    => $workspace->id,
                    'class_id'        => $class->id,
                    'mentor_id'       => $class->mentor_id,
                    'mentee_id'       => $user->id,
                    'duration_months' => 1,
                    'status'          => 'active',
                    'started_at'      => now()->toDateString(),
                    'ended_at'        => now()->addMonth()->toDateString(),
                    'notes'           => "Bergabung melalui kelas: {$class->title}",
                ]);

                $joinedClass = $class;
            }

            $token = $this->issueToken($user);

            return [
                'user'             => $user,
                'token'            => $token,
                'workspace'        => $workspace,
                'joined_class'     => $joinedClass,
                'pending_checkout' => $pendingCheckout,
            ];
        });
    }
}
