<?php

namespace App\Services;

use App\Exceptions\QuotaExceededException;
use App\Exceptions\WorkspaceInactiveException;
use App\Models\Exam;
use App\Models\LiveRoom;
use App\Models\Material;
use App\Models\MentoringClass;
use App\Models\Pairing;
use App\Models\Question;
use App\Models\Submission;
use App\Models\SubscriptionPlan;
use App\Models\User;
use App\Models\Workspace;
use App\Models\WorkspaceMember;
use App\Models\WorkspaceSubscription;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class QuotaService
{
    public const TRIAL_DAYS = 3;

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
     * Tanpa $planCode, workspace dibuat belum aktif sampai paketnya dibayar.
     */
    public function provisionWorkspaceForMentor(
        User $mentor,
        ?string $planCode = null,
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

            if ($planCode !== null) {
                $plan = SubscriptionPlan::where('code', $this->normalizePlanCode($planCode))->firstOrFail();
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
     * Default Fair Usage Cap per paket agar resource server tetap stabil.
     */
    public function getPlanDefaults(string $planCode): array
    {
        return match ($this->normalizePlanCode($planCode)) {
            'studio' => [
                'max_mentees'               => 250,
                'max_mentors'               => 5,
                'max_classes'               => 50,
                'max_questions'             => 1500,
                'max_exams'                 => 100,
                'max_storage_mb'            => 4096,
                'max_file_size_mb'          => 15,
                'max_live_participants'     => 8,
                'max_live_duration_minutes' => 240,
                'max_concurrent_live_rooms' => 3,
            ],
            'pro' => [
                'max_mentees'               => 75,
                'max_mentors'               => 1,
                'max_classes'               => 15,
                'max_questions'             => 300,
                'max_exams'                 => 20,
                'max_storage_mb'            => 1024,
                'max_file_size_mb'          => 10,
                'max_live_participants'     => 6,
                'max_live_duration_minutes' => 180,
                'max_concurrent_live_rooms' => 1,
            ],
            default => [
                'max_mentees'               => 15,
                'max_mentors'               => 1,
                'max_classes'               => 2,
                'max_questions'             => 40,
                'max_exams'                 => 3,
                'max_storage_mb'            => 250,
                'max_file_size_mb'          => 5,
                'max_live_participants'     => 2,
                'max_live_duration_minutes' => 45,
                'max_concurrent_live_rooms' => 1,
            ],
        };
    }

    /**
     * Mengaktifkan atau mengganti paket langganan workspace beserta snapshot kuota.
     * Dengan $preserveRemaining (pembayaran pelanggan), sisa masa aktif tidak hangus: lihat planChange().
     */
    public function assignSubscription(
        Workspace $workspace,
        SubscriptionPlan $plan,
        string $billingCycle = 'monthly',
        ?string $externalSubscriptionId = null,
        bool $preserveRemaining = false
    ): WorkspaceSubscription {
        $change = $preserveRemaining
            ? $this->planChange($workspace, $plan)
            : ['mode' => 'new', 'paid_from' => now()];
        $isScheduled = $change['mode'] === 'downgrade';

        $cycle = $billingCycle === 'yearly' ? 'yearly' : 'monthly';
        $endsAt = $cycle === 'yearly' ? $change['paid_from']->copy()->addYear() : $change['paid_from']->copy()->addMonth();

        if (!$isScheduled) {
            // Nonaktifkan subscription aktif sebelumnya
            WorkspaceSubscription::where('workspace_id', $workspace->id)
                ->where('status', 'active')
                ->update(['status' => 'cancelled']);
            $this->shiftScheduledSubscriptions($workspace, $endsAt);
        }

        $planCode = $this->normalizePlanCode($plan->code ?? strtolower($plan->title));
        $defaults = $this->getPlanDefaults($planCode);

        return WorkspaceSubscription::create([
            'workspace_id'             => $workspace->id,
            'subscription_plan_id'     => $plan->id,
            'billing_cycle'            => $cycle,
            'status'                   => $isScheduled ? 'scheduled' : 'active',
            'starts_at'                => $isScheduled ? $change['paid_from'] : now(),
            'ends_at'                  => $endsAt,
            'external_subscription_id' => $externalSubscriptionId,
            'limits_snapshot'          => [
                'plan_code'                 => $planCode,
                'plan_title'                => $plan->title,
                'max_mentees'               => $plan->max_mentees ?? $defaults['max_mentees'],
                'max_mentors'               => $plan->max_mentors ?? $defaults['max_mentors'],
                'max_classes'               => $plan->max_classes ?? $defaults['max_classes'],
                'max_questions'             => $plan->max_questions ?? $defaults['max_questions'],
                'max_exams'                 => $plan->max_exams ?? $defaults['max_exams'],
                'max_storage_mb'            => $plan->max_storage_mb ?? $defaults['max_storage_mb'],
                'max_file_size_mb'          => $plan->max_file_size_mb ?? $defaults['max_file_size_mb'],
                'max_live_participants'     => $plan->max_live_participants ?? $defaults['max_live_participants'],
                'max_live_duration_minutes' => $plan->max_live_duration_minutes ?? $defaults['max_live_duration_minutes'],
                'max_concurrent_live_rooms' => $plan->max_concurrent_live_rooms ?? $defaults['max_concurrent_live_rooms'],
                'feature_flags'             => $plan->feature_flags ?? [],
            ],
        ]);
    }

    /**
     * Masa coba gratis dengan kuota Starter, hanya diberikan sekali saat mentor mendaftar.
     */
    public function startTrial(Workspace $workspace): void
    {
        $plan = SubscriptionPlan::where('code', 'starter')->first();
        if ($plan) {
            $this->assignSubscription($workspace, $plan)->update([
                'is_trial' => true,
                'ends_at'  => now()->addDays(self::TRIAL_DAYS),
            ]);
        }
    }

    /**
     * Menentukan mulai kapan masa yang dibayar dihitung bila workspace membeli $plan sekarang:
     * - renew: paket sama, dihitung dari tanggal berakhir yang sekarang
     * - upgrade: aktif langsung, sisa hari paket lama dikonversi menurut perbandingan harga bulanan
     * - downgrade: dijadwalkan setelah semua masa aktif yang sudah dibayar selesai
     * - new: belum ada paket aktif, atau masih masa coba (sisa hari coba tetap ditambahkan)
     *
     * @return array{mode: string, paid_from: \Illuminate\Support\Carbon}
     */
    public function planChange(Workspace $workspace, SubscriptionPlan $plan): array
    {
        $current = $this->currentSubscription($workspace);
        if (!$current?->ends_at) {
            return ['mode' => 'new', 'paid_from' => now()];
        }
        if ($current->is_trial) {
            return ['mode' => 'new', 'paid_from' => $current->ends_at];
        }
        if ((int) $current->subscription_plan_id === (int) $plan->id) {
            return ['mode' => 'renew', 'paid_from' => $current->ends_at];
        }

        $oldPrice = (int) $current->plan?->numeric_price;
        $newPrice = (int) $plan->numeric_price;
        if ($newPrice < $oldPrice) {
            return [
                'mode'      => 'downgrade',
                'paid_from' => $this->scheduledQuery($workspace)->latest('ends_at')->first()?->ends_at ?? $current->ends_at,
            ];
        }

        $remainingSeconds = now()->diffInSeconds($current->ends_at);
        $ratio = $newPrice > 0 ? $oldPrice / $newPrice : 1;

        return ['mode' => 'upgrade', 'paid_from' => now()->addSeconds((int) round($remainingSeconds * $ratio))];
    }

    /**
     * Ringkasan akibat membeli tiap paket, untuk ditampilkan sebelum pelanggan membayar.
     */
    public function previewPlanChanges(Workspace $workspace): array
    {
        return SubscriptionPlan::whereIn('code', ['starter', 'pro', 'studio'])->get()
            ->mapWithKeys(function (SubscriptionPlan $plan) use ($workspace) {
                $change = $this->planChange($workspace, $plan);

                return [$plan->code => [
                    'mode'       => $change['mode'],
                    'paid_from'  => $change['paid_from']->toIso8601String(),
                    'bonus_days' => (int) round(now()->diffInDays($change['paid_from'])),
                ]];
            })
            ->all();
    }

    protected function scheduledQuery(Workspace $workspace): Builder
    {
        return WorkspaceSubscription::where('workspace_id', $workspace->id)->where('status', 'scheduled');
    }

    /**
     * Geser paket terjadwal supaya tetap mulai tepat setelah paket aktif berakhir, tanpa mengubah lamanya.
     */
    protected function shiftScheduledSubscriptions(Workspace $workspace, Carbon $startsAt): void
    {
        foreach ($this->scheduledQuery($workspace)->with('plan')->orderBy('starts_at')->get() as $next) {
            $seconds = (int) round($next->starts_at->diffInSeconds($next->ends_at));
            $endsAt = $startsAt->copy()->addSeconds($seconds);
            $next->update(['starts_at' => $startsAt, 'ends_at' => $endsAt]);
            $startsAt = $endsAt;
        }
    }

    /**
     * Resolve workspace aktif milik user (owner, mentor anggota, atau mentee).
     */
    public function resolveWorkspaceForUser(User $user): ?Workspace
    {
        $owned = Workspace::where('owner_id', $user->id)->first();
        if ($owned && $this->hasActiveSubscription($owned, paidOnly: true)) {
            return $owned;
        }
        if ($owned) {
            // Mentor yang diundang ke tim Studio bekerja di workspace tim selama workspace-nya sendiri belum dibayar
            $team = WorkspaceMember::where('user_id', $user->id)
                ->where('workspace_id', '!=', $owned->id)
                ->where('role', 'mentor')
                ->where('status', 'active')
                ->with('workspace')
                ->first()?->workspace;

            return $team && $this->hasActiveSubscription($team) ? $team : $owned;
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
            return $this->provisionWorkspaceForMentor($user);
        }

        return null;
    }

    protected function activeSubscriptionQuery(Workspace $workspace): Builder
    {
        return WorkspaceSubscription::where('workspace_id', $workspace->id)
            ->where('status', 'active')
            ->where(fn ($q) => $q->whereNull('ends_at')->orWhere('ends_at', '>', now()));
    }

    public function hasActiveSubscription(Workspace $workspace, bool $paidOnly = false): bool
    {
        // Paket terjadwal yang waktunya sudah tiba dihitung aktif; statusnya diganti saat kuota dibaca
        return $this->activeSubscriptionQuery($workspace)
                ->when($paidOnly, fn ($q) => $q->where('is_trial', false))
                ->exists()
            || $this->scheduledQuery($workspace)
                ->where('starts_at', '<=', now())
                ->where('ends_at', '>', now())
                ->exists();
    }

    /**
     * Paket yang berlaku saat ini, setelah masa aktif yang lewat dan paket terjadwal diproses.
     */
    public function currentSubscription(Workspace $workspace): ?WorkspaceSubscription
    {
        return $this->enforceSubscriptionLifecycle(
            $workspace,
            WorkspaceSubscription::with('plan')
                ->where('workspace_id', $workspace->id)
                ->where('status', 'active')
                ->latest('id')
                ->first()
        );
    }

    /**
     * Mengambil konfigurasi kuota efektif + penggunaan aktual saat ini.
     */
    public function getUsageAndLimits(Workspace $workspace): array
    {
        $sub = $this->currentSubscription($workspace);
        $next = $this->scheduledQuery($workspace)->with('plan')->orderBy('starts_at')->first();

        // Tanpa paket aktif, batas paket terakhir tetap ditampilkan. Mentor sendiri ditahan
        // oleh middleware EnsureActiveSubscription dan mentee baru oleh assertCanAddMentee.
        $lastExpired = $sub ? null : $this->lastExpiredSubscription($workspace);

        $plan = ($sub ?? $lastExpired)?->plan;
        $snapshot = ($sub ?? $lastExpired)?->limits_snapshot ?? [];

        $planCode = $this->normalizePlanCode($snapshot['plan_code'] ?? $plan?->code ?? 'starter');
        $planTitle = $sub ? ($snapshot['plan_title'] ?? $plan?->title ?? ucfirst($planCode)) : 'Belum Aktif';
        if ($sub?->is_trial) {
            $planTitle .= ' (Masa Coba)';
        }
        $defaults = $this->getPlanDefaults($planCode);

        $maxMentees           = array_key_exists('max_mentees', $snapshot) ? $snapshot['max_mentees'] : ($plan?->max_mentees ?? $defaults['max_mentees']);
        if ($maxMentees !== null) {
            $maxMentees += (int) $workspace->extra_mentees; // tambahan khusus pelanggan ini dari Admin
        }
        $maxMentors           = array_key_exists('max_mentors', $snapshot) ? $snapshot['max_mentors'] : ($plan?->max_mentors ?? $defaults['max_mentors']);
        $maxClasses           = array_key_exists('max_classes', $snapshot) ? $snapshot['max_classes'] : ($plan?->max_classes ?? $defaults['max_classes']);
        $maxQuestions         = array_key_exists('max_questions', $snapshot) ? $snapshot['max_questions'] : ($plan?->max_questions ?? $defaults['max_questions']);
        $maxExams             = array_key_exists('max_exams', $snapshot) ? $snapshot['max_exams'] : ($plan?->max_exams ?? $defaults['max_exams']);
        $maxStorageMb         = array_key_exists('max_storage_mb', $snapshot) ? $snapshot['max_storage_mb'] : ($plan?->max_storage_mb ?? $defaults['max_storage_mb']);
        $maxFileSizeMb        = array_key_exists('max_file_size_mb', $snapshot) ? $snapshot['max_file_size_mb'] : ($plan?->max_file_size_mb ?? $defaults['max_file_size_mb']);
        $maxLiveParticipants  = array_key_exists('max_live_participants', $snapshot) ? $snapshot['max_live_participants'] : ($plan?->max_live_participants ?? $defaults['max_live_participants']);
        $maxLiveDurationMin   = array_key_exists('max_live_duration_minutes', $snapshot) ? $snapshot['max_live_duration_minutes'] : ($plan?->max_live_duration_minutes ?? $defaults['max_live_duration_minutes']);
        $maxConcurrentRooms   = array_key_exists('max_concurrent_live_rooms', $snapshot) ? $snapshot['max_concurrent_live_rooms'] : ($plan?->max_concurrent_live_rooms ?? $defaults['max_concurrent_live_rooms']);
        $features             = $this->planFeatures($sub ?? $lastExpired);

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
        $activeLiveRooms = LiveRoom::where('workspace_id', $workspace->id)
            ->where('status', 'live')
            ->count();
        $storageUsedBytes = $this->calculateWorkspaceStorageBytes($workspace);
        $storageUsedMb    = round($storageUsedBytes / (1024 * 1024), 2);

        return [
            'workspace' => [
                'id'     => $workspace->id,
                'name'   => $workspace->name,
                'slug'   => $workspace->slug,
                'status' => $workspace->status,
            ],
            'subscription' => [
                'plan_code'        => $planCode,
                'plan_title'       => $planTitle,
                'billing_cycle'    => $sub?->billing_cycle ?? 'monthly',
                'status'           => $sub?->status ?? 'inactive',
                'is_active'        => $sub !== null,
                'is_trial'         => (bool) $sub?->is_trial,
                'starts_at'        => $sub?->starts_at?->toIso8601String(),
                'ends_at'          => $sub?->ends_at?->toIso8601String(),
                'days_remaining'   => $sub?->ends_at && $sub->ends_at->isFuture()
                    ? (int) ceil(now()->diffInHours($sub->ends_at) / 24)
                    : null,
                // Paket berikutnya yang sudah dibayar dan menunggu paket ini berakhir
                'next_plan'        => $next ? [
                    'plan_title' => $next->plan?->title,
                    'starts_at'  => $next->starts_at?->toIso8601String(),
                    'ends_at'    => $next->ends_at?->toIso8601String(),
                ] : null,
                'is_expiring_soon' => $sub?->ends_at && !$next
                    ? ($sub->ends_at->isFuture() && $sub->ends_at->lte(now()->addDays(7)))
                    : false,
                'expired_notice'   => $lastExpired
                    ? ($lastExpired->is_trial ? 'Masa coba gratis' : 'Masa aktif paket ' . ($lastExpired->limits_snapshot['plan_title'] ?? 'berbayar'))
                        . ' Anda telah berakhir pada ' . $lastExpired->ends_at?->format('d M Y')
                        . '. Data Anda tetap tersimpan dan bisa dilihat. '
                        . ($lastExpired->is_trial ? 'Bayar' : 'Perpanjang') . ' paket untuk mengelola mentoring lagi.'
                    : null,
            ],
            'limits' => [
                'max_mentees'               => $maxMentees,
                'max_mentors'               => $maxMentors,
                'max_classes'               => $maxClasses,
                'max_questions'             => $maxQuestions,
                'max_exams'                 => $maxExams,
                'max_storage_mb'            => $maxStorageMb,
                'max_file_size_mb'          => $maxFileSizeMb,
                'max_live_participants'     => $maxLiveParticipants,
                'max_live_duration_minutes' => $maxLiveDurationMin,
                'max_concurrent_live_rooms' => $maxConcurrentRooms,
                'features'                  => $features,
            ],
            'usage' => [
                'mentees'           => $menteesCount,
                'mentors'           => max($mentorsCount, 1),
                'classes'           => $classesCount,
                'questions'         => $questionsCount,
                'exams'             => $examsCount,
                'storage_mb'        => $storageUsedMb,
                'active_live_rooms' => $activeLiveRooms,
            ],
        ];
    }

    /**
     * Akhiri langganan yang sudah melewati ends_at lalu aktifkan paket terjadwal berikutnya bila ada.
     * Mengembalikan null bila tidak ada paket aktif lagi.
     */
    public function enforceSubscriptionLifecycle(
        Workspace $workspace,
        ?WorkspaceSubscription $sub
    ): ?WorkspaceSubscription {
        if (!$sub || $sub->status !== 'active' || !$sub->ends_at || $sub->ends_at->isFuture()) {
            return $sub;
        }

        return DB::transaction(function () use ($workspace, $sub) {
            $locked = WorkspaceSubscription::with('plan')
                ->where('id', $sub->id)
                ->lockForUpdate()
                ->first();

            if (!$locked || $locked->status !== 'active' || !$locked->ends_at || $locked->ends_at->isFuture()) {
                return $locked?->status === 'active' ? $locked : null;
            }

            $expiredTitle = $locked->limits_snapshot['plan_title'] ?? $locked->plan?->title ?? 'Langganan';
            $expiredLabel = $locked->is_trial ? 'Masa Coba Gratis' : "Masa Aktif Paket {$expiredTitle}";
            $locked->update(['status' => 'expired']);

            $this->scheduledQuery($workspace)->where('ends_at', '<=', now())->update(['status' => 'expired']);
            $next = $this->scheduledQuery($workspace)->with('plan')->orderBy('starts_at')->first();
            $next?->update(['status' => 'active']);

            if ($workspace->owner) {
                try {
                    app(NotificationService::class)->sendNotification(
                        $workspace->owner,
                        "{$expiredLabel} Berakhir",
                        "{$expiredLabel} telah berakhir pada {$locked->ends_at->format('d M Y')}. " . ($next
                            ? "Paket {$next->plan?->title} yang sudah Anda bayar kini aktif sampai {$next->ends_at->format('d M Y')}."
                            : 'Data Anda tetap tersimpan. Bayar paket di Pengaturan untuk mengelola mentoring lagi.'),
                        'subscription_expired',
                        $locked
                    );
                } catch (\Throwable) {
                    // Do not break lifecycle enforcement if notification fails
                }
            }

            return $next;
        });
    }

    /**
     * Menghitung total ukuran berkas (bytes) yang dipakai workspace di storage publik.
     */
    public function calculateWorkspaceStorageBytes(Workspace $workspace): int
    {
        $mentorIds = WorkspaceMember::where('workspace_id', $workspace->id)
            ->whereIn('role', ['owner', 'mentor'])
            ->pluck('user_id')
            ->push($workspace->owner_id)
            ->filter()
            ->unique()
            ->values();

        $materialFiles = Material::whereIn('mentor_id', $mentorIds)
            ->whereNotNull('file_path')
            ->get(['id', 'file_path', 'file_size']);

        $pairingIds = Pairing::where('workspace_id', $workspace->id)->pluck('id');
        $submissionFiles = $pairingIds->isNotEmpty()
            ? Submission::whereHas('task', fn ($q) => $q->whereIn('pairing_id', $pairingIds))
                ->whereNotNull('file_path')
                ->get(['id', 'file_path', 'file_size'])
            : collect();

        // Ukuran dibaca dari kolom file_size; disk hanya disentuh sekali untuk berkas lama
        return (int) $materialFiles->toBase()
            ->merge($submissionFiles->toBase())
            ->each(fn ($file) => $file->file_size === null ? $file->refreshFileSize() : null)
            ->unique('file_path')
            ->sum('file_size');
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
                "Kuota akun mentor paket {$info['subscription']['plan_title']} sudah penuh ({$used}/{$limit}). Upgrade ke paket Studio untuk mengelola hingga 5 mentor."
            );
        }
    }

    /**
     * Cek apakah workspace masih boleh menerima Mentee baru.
     */
    public function assertCanAddMentee(Workspace $workspace, ?int $menteeUserId = null): void
    {
        $info = $this->getUsageAndLimits($workspace);
        if (!$info['subscription']['is_active']) {
            throw new WorkspaceInactiveException($info['subscription']['plan_code']);
        }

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
     * Daftarkan mentee ke workspace setelah lolos kuota. Mentee lama yang sudah dikeluarkan diaktifkan lagi.
     */
    public function addMentee(Workspace $workspace, int $menteeUserId): void
    {
        $this->assertCanAddMentee($workspace, $menteeUserId);

        $member = WorkspaceMember::firstOrNew(['workspace_id' => $workspace->id, 'user_id' => $menteeUserId]);
        if (!$member->exists || ($member->role === 'mentee' && $member->status !== 'active')) {
            $member->fill(['role' => 'mentee', 'status' => 'active', 'joined_at' => now()])->save();
        }
    }

    /**
     * Bebaskan kuota mentee bila tidak ada lagi bimbingan aktifnya di workspace. Riwayatnya tetap tersimpan.
     */
    public function releaseMentee(int $workspaceId, int $menteeUserId): void
    {
        $stillActive = Pairing::where('workspace_id', $workspaceId)
            ->where('mentee_id', $menteeUserId)
            ->where('status', 'active')
            ->exists();

        if (!$stillActive) {
            WorkspaceMember::where('workspace_id', $workspaceId)
                ->where('user_id', $menteeUserId)
                ->where('role', 'mentee')
                ->update(['status' => 'inactive']);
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
                "Kuota kelas paket {$info['subscription']['plan_title']} sudah penuh ({$used}/{$limit}). Upgrade ke paket Pro atau Studio untuk kapasitas kelas lebih besar."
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
                "Kuota Bank Soal paket {$info['subscription']['plan_title']} sudah mencapai batas ({$used}/{$limit} soal). Upgrade paket Anda untuk kapasitas Bank Soal lebih besar."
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
                "Kuota Ujian paket {$info['subscription']['plan_title']} sudah penuh ({$used}/{$limit} ujian). Upgrade paket Anda untuk kapasitas paket ujian lebih besar."
            );
        }
    }

    /**
     * Cek batas ukuran file tunggal & total kuota storage dokumen workspace.
     */
    public function assertCanUploadFile(Workspace $workspace, int $fileSizeBytes): void
    {
        $info = $this->getUsageAndLimits($workspace);
        $maxFileMb = $info['limits']['max_file_size_mb'] ?? 5;
        $maxStorageMb = $info['limits']['max_storage_mb'] ?? 250;

        $fileMb = round($fileSizeBytes / (1024 * 1024), 2);
        if ($maxFileMb !== null && $fileSizeBytes > ($maxFileMb * 1024 * 1024)) {
            throw new QuotaExceededException(
                'file_size',
                (int) ceil($fileMb),
                $maxFileMb,
                $info['subscription']['plan_code'],
                "Ukuran file ({$fileMb} MB) melebihi batas per berkas paket {$info['subscription']['plan_title']} (maks. {$maxFileMb} MB/file). Kompres file Anda atau upgrade paket."
            );
        }

        $usedBytes = $this->calculateWorkspaceStorageBytes($workspace);
        if ($maxStorageMb !== null && ($usedBytes + $fileSizeBytes) > ($maxStorageMb * 1024 * 1024)) {
            $usedMb = round($usedBytes / (1024 * 1024), 1);
            throw new QuotaExceededException(
                'storage',
                (int) ceil($usedMb),
                $maxStorageMb,
                $info['subscription']['plan_code'],
                "Kuota penyimpanan dokumen paket {$info['subscription']['plan_title']} sudah penuh ({$usedMb} MB / {$maxStorageMb} MB). Hapus file lama atau upgrade paket Anda."
            );
        }
    }

    /**
     * Cek batas jumlah ruang Maccalos Live aktif bersamaan per workspace.
     */
    public function assertCanStartLiveRoom(Workspace $workspace): void
    {
        LiveRoom::closeStale($workspace->id);

        $info = $this->getUsageAndLimits($workspace);
        $limit = $info['limits']['max_concurrent_live_rooms'] ?? 1;
        $active = $info['usage']['active_live_rooms'] ?? 0;

        if ($limit !== null && $active >= $limit) {
            throw new QuotaExceededException(
                'live_rooms',
                $active,
                $limit,
                $info['subscription']['plan_code'],
                "Batas ruang Maccalos Live aktif bersamaan paket {$info['subscription']['plan_title']} sudah penuh ({$active}/{$limit} room). Akhiri sesi yang masih terbuka atau upgrade ke Studio (hingga 3 room bersamaan)."
            );
        }
    }

    protected function lastExpiredSubscription(Workspace $workspace): ?WorkspaceSubscription
    {
        return WorkspaceSubscription::with('plan')
            ->where('workspace_id', $workspace->id)
            ->where('status', 'expired')
            ->latest('id')
            ->first();
    }

    protected function planFeatures(?WorkspaceSubscription $sub): array
    {
        $flags = $sub?->limits_snapshot['feature_flags'] ?? $sub?->plan?->feature_flags ?? [];
        $planCode = $this->normalizePlanCode($sub?->limits_snapshot['plan_code'] ?? $sub?->plan?->code ?? 'starter');

        // Langganan lama bisa belum menyimpan penanda fitur; ekspor terbuka mulai paket Pro
        $flags['export_reports'] ??= $planCode !== 'starter';

        return $flags;
    }

    /**
     * Ekspor laporan dan Web Push dijual bersama mulai paket Pro. Mentee mengikuti paket mentornya,
     * termasuk setelah bimbingannya selesai agar transkripnya tetap bisa diunduh.
     */
    public function canExportAndPush(User $user): bool
    {
        if ($user->hasRole('Admin')) {
            return true;
        }

        $workspaces = $user->hasRole('Mentor')
            ? collect([$this->resolveWorkspaceForUser($user)])->filter()
            : Workspace::whereIn('id', WorkspaceMember::where('user_id', $user->id)->select('workspace_id'))
                ->orWhereIn('id', Pairing::where('mentee_id', $user->id)->whereNotNull('workspace_id')->select('workspace_id'))
                ->get();

        // Akun yang belum tergabung ke kelas mana pun tidak terikat paket
        return $workspaces->isEmpty() || $workspaces->contains(
            fn (Workspace $workspace) => $this->planFeatures(
                $this->currentSubscription($workspace) ?? $this->lastExpiredSubscription($workspace)
            )['export_reports']
        );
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
