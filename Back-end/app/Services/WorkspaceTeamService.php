<?php

namespace App\Services;

use App\Models\Material;
use App\Models\MentoringClass;
use App\Models\Pairing;
use App\Models\Submission;
use App\Models\Task;
use App\Models\User;
use App\Models\Workspace;
use App\Models\WorkspaceMember;
use Exception;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/**
 * Pengelolaan tim oleh pemilik workspace (Panel Studio). Semua query dibatasi ke satu workspace,
 * jadi pemilik tidak membutuhkan peran Admin yang bisa melihat semua pelanggan.
 */
class WorkspaceTeamService
{
    private const GRADED = ['reviewed', 'graded'];

    public function __construct(
        protected PairingService $pairingService,
        protected NotificationService $notificationService
    ) {
    }

    /**
     * Mentor aktif beserta beban kerjanya, dan bimbingan terakhir setiap mentee di workspace.
     */
    public function overview(Workspace $workspace): array
    {
        $classes = MentoringClass::where('workspace_id', $workspace->id)
            ->where('status', 'active')
            ->orderBy('title')
            ->get(['id', 'mentor_id', 'title', 'invite_code'])
            ->groupBy('mentor_id');

        $latestPairings = Pairing::where('workspace_id', $workspace->id)->selectRaw('MAX(id)')->groupBy('mentee_id');
        $pairings = Pairing::whereIn('id', $latestPairings)
            ->with(['mentor:id,name', 'mentee:id,name,email', 'mentoringClass:id,title'])
            ->withCount('tasks')
            ->latest('id')
            ->get();

        $grades = $this->submissions($workspace)
            ->join('tasks', 'tasks.id', '=', 'submissions.task_id')
            ->groupBy('tasks.pairing_id')
            ->selectRaw(
                "tasks.pairing_id, SUM(CASE WHEN submissions.status = 'submitted' THEN 1 ELSE 0 END) AS pending,"
                . " AVG(CASE WHEN submissions.status IN ('" . implode("','", self::GRADED) . "') THEN submissions.grade END) AS average"
            )
            ->get()
            ->keyBy('pairing_id');

        $active = $pairings->where('status', 'active')->groupBy('mentor_id');

        return [
            'mentors' => $this->activeMentors($workspace)->map(fn (WorkspaceMember $member) => [
                'member_id'       => $member->id,
                'user_id'         => $member->user_id,
                'name'            => $member->user?->name,
                'email'           => $member->user?->email,
                'role'            => $member->role,
                'active_mentees'  => $active->get($member->user_id)?->count() ?? 0,
                'pending_reviews' => (int) ($active->get($member->user_id)?->sum(fn ($p) => $grades->get($p->id)?->pending ?? 0) ?? 0),
                'classes'         => $classes->get($member->user_id)?->values() ?? [],
            ])->values(),
            'mentees' => $pairings->map(fn (Pairing $pairing) => [
                'pairing_id'    => $pairing->id,
                'status'        => $pairing->status,
                'mentee'        => $pairing->mentee,
                'mentor'        => $pairing->mentor,
                'class'         => $pairing->mentoringClass,
                'started_at'    => $pairing->started_at?->toDateString(),
                'total_tasks'   => $pairing->tasks_count,
                'average_grade' => isset($grades->get($pairing->id)?->average) ? round((float) $grades->get($pairing->id)->average, 1) : null,
            ])->values(),
        ];
    }

    /**
     * Pasangkan mentee workspace dengan mentor tim. Bimbingan yang masih berjalan dipindahkan
     * beserta tugas dan jadwalnya; mentee yang sudah selesai mendapat bimbingan baru.
     */
    public function assignMentor(Workspace $workspace, int $menteeId, int $mentorId, ?int $classId): Pairing
    {
        $mentor = $this->activeMentors($workspace)->firstWhere('user_id', $mentorId)?->user;
        if (!$mentor) {
            throw new Exception('Mentor ini bukan anggota aktif workspace Anda.');
        }

        if ($classId !== null && !MentoringClass::where('id', $classId)
            ->where('workspace_id', $workspace->id)
            ->where('mentor_id', $mentorId)
            ->where('status', 'active')
            ->exists()) {
            throw new Exception('Kelas ini bukan kelas aktif milik mentor yang dipilih.');
        }

        // Pemilik hanya bisa memasangkan mentee yang pernah bergabung lewat kode kelas workspace-nya
        if (!Pairing::where('workspace_id', $workspace->id)->where('mentee_id', $menteeId)->exists()) {
            throw new Exception('Mentee ini belum pernah bergabung di workspace Anda.');
        }

        $pairing = DB::transaction(function () use ($workspace, $menteeId, $mentorId, $classId) {
            $active = Pairing::where('workspace_id', $workspace->id)
                ->where('mentee_id', $menteeId)
                ->where('status', 'active')
                ->lockForUpdate()
                ->first();

            if (!$active) {
                return $this->pairingService->createPairing([
                    'mentor_id' => $mentorId,
                    'mentee_id' => $menteeId,
                    'class_id'  => $classId,
                ], $workspace);
            }

            $active->update(['mentor_id' => $mentorId, 'class_id' => $classId]);
            if ($active->wasChanged('mentor_id')) {
                // Mentor baru meneruskan penilaian dan materi khusus mentee ini
                Task::where('pairing_id', $active->id)->update(['mentor_id' => $mentorId]);
                Material::where('pairing_id', $active->id)->update(['mentor_id' => $mentorId]);
            }

            return $active;
        });

        if ($pairing->wasRecentlyCreated || $pairing->wasChanged('mentor_id')) {
            $mentee = $pairing->mentee;
            $this->notificationService->sendNotification($mentee, 'Mentor Baru', "Mulai sekarang Anda dibimbing oleh {$mentor->name}.", 'mentor_assigned');
            if ($mentorId !== (int) $workspace->owner_id) {
                $this->notificationService->sendNotification($mentor, 'Mentee Baru', "{$mentee->name} sekarang menjadi mentee bimbingan Anda.", 'mentee_assigned');
            }
        }

        return $pairing;
    }

    /**
     * Keluarkan mentor dari tim. Kelasnya dialihkan ke pemilik agar kode undangannya tetap berfungsi.
     */
    public function removeMentor(Workspace $workspace, WorkspaceMember $member): void
    {
        DB::transaction(function () use ($workspace, $member) {
            Workspace::whereKey($workspace->id)->lockForUpdate()->first();

            $activeMentees = Pairing::where('workspace_id', $workspace->id)
                ->where('mentor_id', $member->user_id)
                ->where('status', 'active')
                ->count();
            if ($activeMentees > 0) {
                throw new Exception("Mentor ini masih membimbing {$activeMentees} mentee. Pindahkan atau akhiri bimbingannya dulu.");
            }

            MentoringClass::where('workspace_id', $workspace->id)
                ->where('mentor_id', $member->user_id)
                ->update(['mentor_id' => $workspace->owner_id]);
            $member->update(['status' => 'inactive']);
        });
    }

    /**
     * Kirim pengumuman ke anggota workspace selain pemiliknya. Mengembalikan jumlah penerima.
     */
    public function broadcast(Workspace $workspace, string $title, string $message, string $target): int
    {
        $mentorIds = $target === 'mentees' ? collect() : $this->activeMentors($workspace)->pluck('user_id');
        $menteeIds = $target === 'mentors' ? collect() : Pairing::where('workspace_id', $workspace->id)
            ->where('status', 'active')
            ->pluck('mentee_id');

        $recipients = User::whereIn('id', $mentorIds->merge($menteeIds)->unique())
            ->where('id', '!=', $workspace->owner_id)
            ->where('is_active', true)
            ->get();

        // Nama workspace ditampilkan agar tidak disangka pengumuman resmi Maccalos
        $fullTitle = Str::limit("{$workspace->name}: {$title}", 250);
        foreach ($recipients as $recipient) {
            $this->notificationService->sendNotification($recipient, $fullTitle, $message, 'announcement');
        }

        return $recipients->count();
    }

    /**
     * Rekap pengumpulan dan nilai tugas dari semua mentor dan kelas di workspace.
     */
    public function gradeRecap(Workspace $workspace, int $perPage): LengthAwarePaginator
    {
        return $this->submissions($workspace)
            ->with(['mentee:id,name,email', 'reviewer:id,name', 'task:id,title,pairing_id', 'task.pairing.mentor:id,name', 'task.pairing.mentoringClass:id,title'])
            ->latest('id')
            ->paginate($perPage)
            ->through(fn (Submission $submission) => [
                'id'           => $submission->id,
                'task'         => $submission->task->title,
                'mentee'       => $submission->mentee?->name,
                'mentee_email' => $submission->mentee?->email,
                'mentor'       => $submission->task->pairing->mentor?->name,
                'class'        => $submission->task->pairing->mentoringClass?->title,
                'submitted_at' => $submission->created_at?->toIso8601String(),
                'is_graded'    => in_array($submission->status, self::GRADED, true),
                'grade'        => $submission->grade,
                'reviewer'     => $submission->reviewer?->name,
                'feedback'     => $submission->feedback,
            ]);
    }

    private function submissions(Workspace $workspace): Builder
    {
        return Submission::whereHas('task.pairing', fn ($q) => $q->where('workspace_id', $workspace->id));
    }

    private function activeMentors(Workspace $workspace): Collection
    {
        return WorkspaceMember::with('user:id,name,email,muted_notifications')
            ->where('workspace_id', $workspace->id)
            ->whereIn('role', ['owner', 'mentor'])
            ->where('status', 'active')
            ->orderBy('id')
            ->get();
    }
}
