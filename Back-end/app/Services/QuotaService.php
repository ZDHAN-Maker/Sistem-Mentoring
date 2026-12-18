<?php

namespace App\Services;

use App\Exceptions\QuotaExceededException;
use App\Models\Exam;
use App\Models\MentoringClass;
use App\Models\Pairing;
use App\Models\Question;
use App\Models\SubscriptionPlan;
use App\Models\User;
use App\Models\Workspace;
use App\Models\WorkspaceMember;
use App\Models\WorkspaceSubscription;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class QuotaService
{
    /**
     * Normalisasi kode paket dari URL/Landing Page (misal 'mentorship' -> 'studio').
     */
    public function normalizePlanCode(?string $planCode): string
    {
        $code = strtolower(trim((string) $planCode));
        if ($code === 'mentorship') {
            return 'studio';
        }
        return in_array($code, ['starter', 'pro', 'studio'], true) ? $code : 'starter';
    }

    /**
     * Membuat workspace default untuk Mentor jika belum memilikinya.
     */
    public function provisionWorkspaceForMentor(
        User $mentor,
        ?string $planCode = 'starter',
        string $billingCycle = 'monthly',
        ?string $workspaceName = null
    ): Workspace {
        return DB::transaction(function () use ($mentor, $planCode, $billingCycle, $workspaceName) {
            $existing = Workspace::where('owner_id', $mentor->id)->first();
            if ($existing) {
                return $existing;
            }

            $baseName = $workspaceName ?: ($mentor->name . ' Mentoring');
            $slug = Str::slug($baseName) ?: 'workspace';
            if (Workspace::where('slug', $slug)->exists()) {
                $slug .= '-' . strtolower(Str::random(4));
            }

            $workspace = Workspace::create([
                'owner_id' => $mentor->id,
                'name'     => $baseName,
                'slug'     => $slug,
                'status'   => 'active',
            ]);

            WorkspaceMember::create([
                'workspace_id' => $workspace->id,
                'user_id'      => $mentor->id,
                'role'         => 'owner',
                'status'       => 'active',
                'joined_at'    => now(),
            ]);

            $normalizedCode = $this->normalizePlanCode($planCode);
            $plan = SubscriptionPlan::where('code', $normalizedCode)->first()
                ?? SubscriptionPlan::orderBy('sort_order')->first();

            if ($plan) {
                $this->assignSubscription($workspace, $plan, $billingCycle);
            }

            // Kaitkan pairing lama milik mentor yang belum punya workspace_id
            Pairing::where('mentor_id', $mentor->id)
                ->whereNull('workspace_id')
                ->update(['workspace_id' => $workspace->id]);

            return $workspace;
        });
    }

    /**
     * Mengaktifkan atau mengganti paket langganan workspace beserta snapshot kuota.
     */
    public function assignSubscription(
        Workspace $workspace,
        SubscriptionPlan $plan,
        string $billingCycle = 'monthly',
        ?string $externalSubscriptionId = null
    ): WorkspaceSubscription {
        // Nonaktifkan subscription aktif sebelumnya
        WorkspaceSubscription::where('workspace_id', $workspace->id)
            ->where('status', 'active')
            ->update(['status' => 'cancelled']);

        $cycle = $billingCycle === 'yearly' ? 'yearly' : 'monthly';
        $endsAt = $cycle === 'yearly' ? now()->addYear() : now()->addMonth();

        return WorkspaceSubscription::create([
            'workspace_id'             => $workspace->id,
            'subscription_plan_id'     => $plan->id,
            'billing_cycle'            => $cycle,
            'status'                   => 'active',
            'starts_at'                => now(),
            'ends_at'                  => $endsAt,
            'external_subscription_id' => $externalSubscriptionId,
            'limits_snapshot'          => [
                'plan_code'     => $plan->code ?? strtolower($plan->title),
                'plan_title'    => $plan->title,
                'max_mentees'   => $plan->max_mentees,
                'max_mentors'   => $plan->max_mentors ?? 1,
                'max_classes'   => $plan->max_classes,
                'max_questions' => $plan->max_questions,
                'max_exams'     => $plan->max_exams,
                'feature_flags' => $plan->feature_flags ?? [],
            ],
        ]);
    }

    /**
     * Resolve workspace aktif milik user (owner, mentor anggota, atau mentee).
     */
    public function resolveWorkspaceForUser(User $user): ?Workspace
    {
        $owned = Workspace::where('owner_id', $user->id)->first();
        if ($owned) {
            return $owned;
        }

        $membership = WorkspaceMember::where('user_id', $user->id)
            ->where('status', 'active')
            ->with('workspace')
            ->first();

        if ($membership?->workspace) {
            return $membership->workspace;
        }

        // Lazy provision jika user adalah Mentor lama yang dibuat via seeder
        if ($user->hasRole('Mentor')) {
            return $this->provisionWorkspaceForMentor($user, 'starter', 'monthly');
        }

        return null;
    }

    /**
     * Mengambil konfigurasi kuota efektif + penggunaan aktual saat ini.
     */
    public function getUsageAndLimits(Workspace $workspace): array
    {
        $sub = WorkspaceSubscription::with('plan')
            ->where('workspace_id', $workspace->id)
            ->where('status', 'active')
            ->latest('id')
            ->first();

        $plan = $sub?->plan;
        $snapshot = $sub?->limits_snapshot ?? [];

        $planCode = $snapshot['plan_code'] ?? $plan?->code ?? 'starter';
        $planTitle = $snapshot['plan_title'] ?? $plan?->title ?? 'Starter';
        $defaultMaxQuestions = $planCode === 'starter' ? 30 : null;
        $defaultMaxExams     = $planCode === 'starter' ? 3 : null;

        $maxMentees   = array_key_exists('max_mentees', $snapshot) ? $snapshot['max_mentees'] : ($plan?->max_mentees ?? 10);
        $maxMentors   = array_key_exists('max_mentors', $snapshot) ? $snapshot['max_mentors'] : ($plan?->max_mentors ?? 1);
        $maxClasses   = array_key_exists('max_classes', $snapshot) ? $snapshot['max_classes'] : ($plan?->max_classes ?? 2);
        $maxQuestions = array_key_exists('max_questions', $snapshot) ? $snapshot['max_questions'] : ($plan?->max_questions ?? $defaultMaxQuestions);
        $maxExams     = array_key_exists('max_exams', $snapshot) ? $snapshot['max_exams'] : ($plan?->max_exams ?? $defaultMaxExams);
        $features     = $snapshot['feature_flags'] ?? $plan?->feature_flags ?? [];

        // Hitung penggunaan aktual
        $mentorsCount = WorkspaceMember::where('workspace_id', $workspace->id)
            ->whereIn('role', ['owner', 'mentor'])
            ->where('status', 'active')
            ->count();

        // Hitung mentee unik aktif (baik di workspace_members maupun pairing aktif milik mentor workspace)
        $memberMenteeIds = WorkspaceMember::where('workspace_id', $workspace->id)
            ->where('role', 'mentee')
            ->where('status', 'active')
            ->pluck('user_id');

        $pairingMenteeIds = Pairing::where('workspace_id', $workspace->id)
            ->where('status', 'active')
            ->pluck('mentee_id');

        $menteesCount = $memberMenteeIds->merge($pairingMenteeIds)->unique()->count();

        $classesCount = MentoringClass::where('workspace_id', $workspace->id)
            ->where('status', 'active')
            ->count();

        $questionsCount = Question::where('workspace_id', $workspace->id)->count();
        $examsCount     = Exam::where('workspace_id', $workspace->id)->count();

        return [
            'workspace' => [
                'id'     => $workspace->id,
                'name'   => $workspace->name,
                'slug'   => $workspace->slug,
                'status' => $workspace->status,
            ],
            'subscription' => [
                'plan_code'     => $planCode,
                'plan_title'    => $planTitle,
                'billing_cycle' => $sub?->billing_cycle ?? 'monthly',
                'status'        => $sub?->status ?? 'active',
                'starts_at'     => $sub?->starts_at?->toIso8601String(),
                'ends_at'       => $sub?->ends_at?->toIso8601String(),
            ],
            'limits' => [
                'max_mentees'   => $maxMentees,
                'max_mentors'   => $maxMentors,
                'max_classes'   => $maxClasses,
                'max_questions' => $maxQuestions,
                'max_exams'     => $maxExams,
                'features'      => $features,
            ],
            'usage' => [
                'mentees'   => $menteesCount,
                'mentors'   => max($mentorsCount, 1),
                'classes'   => $classesCount,
                'questions' => $questionsCount,
                'exams'     => $examsCount,
            ],
        ];
    }

    /**
     * Cek apakah workspace masih boleh menambah Mentor baru.
     */
    public function assertCanAddMentor(Workspace $workspace): void
    {
        $info = $this->getUsageAndLimits($workspace);
        $limit = $info['limits']['max_mentors'];
        $used = $info['usage']['mentors'];

        if ($limit !== null && $used >= $limit) {
            throw new QuotaExceededException(
                'mentors',
                $used,
                $limit,
                $info['subscription']['plan_code'],
                "Kuota akun mentor paket {$info['subscription']['plan_title']} sudah penuh ({$used}/{$limit}). Upgrade ke paket Studio untuk menambah hingga 10 mentor."
            );
        }
    }

    /**
     * Cek apakah workspace masih boleh menerima Mentee baru.
     */
    public function assertCanAddMentee(Workspace $workspace, ?int $menteeUserId = null): void
    {
        $info = $this->getUsageAndLimits($workspace);
        $limit = $info['limits']['max_mentees'];
        $used = $info['usage']['mentees'];

        // Jika mentee tersebut sudah aktif di workspace ini, jangan hitung ulang
        if ($menteeUserId !== null) {
            $alreadyInWorkspace = WorkspaceMember::where('workspace_id', $workspace->id)
                ->where('user_id', $menteeUserId)
                ->where('role', 'mentee')
                ->where('status', 'active')
                ->exists();
            if ($alreadyInWorkspace) {
                return;
            }
        }

        if ($limit !== null && $used >= $limit) {
            throw new QuotaExceededException(
                'mentees',
                $used,
                $limit,
                $info['subscription']['plan_code'],
                "Kuota mentee paket {$info['subscription']['plan_title']} sudah penuh ({$used}/{$limit}). Upgrade paket Anda untuk menampung lebih banyak mentee."
            );
        }
    }

    /**
     * Cek apakah workspace masih boleh membuat Kelas baru.
     */
    public function assertCanCreateClass(Workspace $workspace): void
    {
        $info = $this->getUsageAndLimits($workspace);
        $limit = $info['limits']['max_classes'];
        $used = $info['usage']['classes'];

        if ($limit !== null && $used >= $limit) {
            throw new QuotaExceededException(
                'classes',
                $used,
                $limit,
                $info['subscription']['plan_code'],
                "Kuota kelas paket {$info['subscription']['plan_title']} sudah penuh ({$used}/{$limit}). Upgrade ke paket Pro atau Studio untuk membuat kelas tanpa batas."
            );
        }
    }

    /**
     * Cek apakah workspace masih boleh menambah soal ke Bank Soal.
     */
    public function assertCanCreateQuestion(Workspace $workspace, int $addingCount = 1): void
    {
        $info  = $this->getUsageAndLimits($workspace);
        $limit = $info['limits']['max_questions'];
        $used  = $info['usage']['questions'];

        if ($limit !== null && ($used + $addingCount) > $limit) {
            throw new QuotaExceededException(
                'questions',
                $used,
                $limit,
                $info['subscription']['plan_code'],
                "Kuota Bank Soal paket {$info['subscription']['plan_title']} sudah mencapai batas ({$used}/{$limit} soal). Upgrade ke paket Pro atau Studio untuk Bank Soal tanpa batas."
            );
        }
    }

    /**
     * Cek apakah workspace masih boleh membuat Paket Ujian baru.
     */
    public function assertCanCreateExam(Workspace $workspace): void
    {
        $info  = $this->getUsageAndLimits($workspace);
        $limit = $info['limits']['max_exams'];
        $used  = $info['usage']['exams'];

        if ($limit !== null && $used >= $limit) {
            throw new QuotaExceededException(
                'exams',
                $used,
                $limit,
                $info['subscription']['plan_code'],
                "Kuota Ujian paket {$info['subscription']['plan_title']} sudah penuh ({$used}/{$limit} ujian). Upgrade ke paket Pro atau Studio untuk membuat ujian tanpa batas."
            );
        }
    }

    /**
     * Cek akses fitur berbasis paket (misal 'schedule_1on1', 'export_reports', 'broadcast_push').
     */
    public function assertHasFeature(Workspace $workspace, string $featureKey, string $humanLabel): void
    {
        $info = $this->getUsageAndLimits($workspace);
        $features = $info['limits']['features'] ?? [];

        if (empty($features[$featureKey])) {
            throw new QuotaExceededException(
                $featureKey,
                0,
                0,
                $info['subscription']['plan_code'],
                "Fitur {$humanLabel} tidak tersedia di paket {$info['subscription']['plan_title']}. Silakan upgrade paket Anda."
            );
        }
    }
}
