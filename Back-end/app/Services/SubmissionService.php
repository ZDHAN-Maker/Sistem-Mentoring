<?php

namespace App\Services;

use App\Exceptions\QuotaExceededException;
use App\Support\PerPage;
use App\Models\Submission;
use App\Models\Task;
use App\Models\User;
use App\Models\Workspace;
use App\Services\NotificationService;
use App\Events\SubmissionSubmitted;
use App\Events\SubmissionReviewed;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Auth\Access\AuthorizationException;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;
use Illuminate\Support\Facades\Storage;
use Exception;

class SubmissionService
{
    protected $notificationService;

    // Inject NotificationService
    public function __construct(NotificationService $notificationService, protected QuotaService $quotaService)
    {
        $this->notificationService = $notificationService;
    }

    /**
     * Mengambil daftar submission berdasarkan peran user
     */
    public function getSubmissionsByUser(User $user, array $filters = []): LengthAwarePaginator
    {
        $query = Submission::with(['task', 'mentee', 'reviewer']);

        if ($user->hasRole('Mentor')) {
            // Mentor melihat submission dari tugas yang dia buat
            $query->whereHas('task', function ($q) use ($user) {
                $q->where('mentor_id', $user->id);
            });
        } elseif ($user->hasRole('Mentee')) {
            // Mentee hanya melihat submission miliknya sendiri
            $query->where('mentee_id', $user->id);
        }

        if (!empty($filters['status'])) {
            $query->where('status', $filters['status']);
        }

        if (!empty($filters['task_id'])) {
            $query->where('task_id', $filters['task_id']);
        }

        return $query->latest()->latest('id')->paginate(PerPage::from($filters));
    }

    /**
     * Mengambil detail satu data submission
     */
    public function getSubmissionById(int $id, User $user): Submission
    {
        $submission = Submission::with(['task', 'mentee', 'reviewer'])->find($id);

        if (!$submission) {
            throw new NotFoundHttpException('Data submission tidak ditemukan.');
        }

        // Validasi Hak Akses Baca
        if ($user->hasRole('Mentor') && $submission->task->mentor_id !== $user->id) {
            throw new AuthorizationException('Anda tidak memiliki akses ke submission ini.');
        }

        if ($user->hasRole('Mentee') && $submission->mentee_id !== $user->id) {
            throw new AuthorizationException('Anda tidak diizinkan melihat submission ini.');
        }

        return $submission;
    }

    /**
     * PROSES 1: Mentee mengumpulkan tugas (Submit)
     */
    public function createSubmission(array $data, $file, User $mentee): Submission
    {
        // Eager load relasi pairing untuk validasi keamanan dan pengiriman event
        $task = Task::with('pairing.mentor')->find($data['task_id']);

        if (!$task) {
            throw new NotFoundHttpException('Tugas tidak ditemukan.');
        }

        if ($task->pairing->mentee_id !== $mentee->id) {
            throw new AuthorizationException('Tugas ini tidak ditugaskan untuk Anda.');
        }

        if ($task->pairing->status !== 'active') {
            throw new Exception('Bimbingan untuk tugas ini sudah selesai, jadi jawaban tidak bisa dikirim lagi.');
        }

        if ($task->status !== 'published') {
            throw new Exception('Gagal mengumpulkan. Tugas ini belum dipublikasikan atau sudah ditutup oleh mentor.');
        }

        // Berkas mentee ikut memakai kuota penyimpanan workspace mentor
        $workspace = $task->pairing->workspace_id ? Workspace::find($task->pairing->workspace_id) : null;
        if ($file && $workspace) {
            try {
                $this->quotaService->assertCanUploadFile($workspace, (int) $file->getSize());
            } catch (QuotaExceededException $e) {
                // Mentee tidak bisa mengganti paket, jadi pesannya berisi hal yang bisa ia lakukan
                throw new QuotaExceededException($e->resource, $e->used, $e->limit, $e->planCode, $e->resource === 'file_size'
                    ? "Ukuran berkas melebihi batas {$e->limit} MB. Kompres berkas Anda atau kirim tautan Google Drive."
                    : 'Penyimpanan kelas ini sudah penuh. Kirim tautan Google Drive atau hubungi mentor Anda.');
            }
        }

        $filePath = $file ? $file->store('submissions/files', 'public') : null;

        $submission = Submission::where('task_id', $task->id)
            ->where('mentee_id', $mentee->id)
            ->first();

        if ($submission) {
            if ($filePath && $submission->file_path) {
                Storage::disk('public')->delete($submission->file_path);
            }

            $submission->update([
                'file_path' => $filePath ?? $submission->file_path,
                'answer'    => $data['answer'] ?? $submission->answer,
                'status'    => 'submitted'
            ]);
        } else {
            $submission = Submission::create([
                'task_id'   => $task->id,
                'mentee_id' => $mentee->id,
                'file_path' => $filePath,
                'answer'    => $data['answer'] ?? null,
                'status'    => 'submitted'
            ]);
        }

        // PICU EVENT: Beritahu mentor via background job antrean database/redis
        event(new SubmissionSubmitted($submission->load(['task.pairing.mentor', 'mentee'])));

        return $submission;
    }

    /**
     * PROSES 2: Mentor menilai tugas (Review)
     */
    public function reviewSubmission(int $id, array $data, User $mentor): Submission
    {
        $submission = Submission::with(['task.pairing', 'mentee'])->find($id);

        if (!$submission) {
            throw new NotFoundHttpException('Data submission tidak ditemukan.');
        }

        if ($submission->task->mentor_id !== $mentor->id) {
            throw new AuthorizationException('Anda tidak memiliki otoritas untuk menilai submission ini.');
        }

        $normalizedStatus = $data['status'] === 'completed' ? 'graded' : $data['status'];

        $submission->update([
            'grade'       => $data['grade'],
            'feedback'    => $data['feedback'],
            'status'      => $normalizedStatus,
            'reviewed_by' => $mentor->id,
            'reviewed_at' => now()
        ]);

        // PICU EVENT: Beritahu mentee bahwa nilainya sudah keluar
        event(new SubmissionReviewed($submission));

        return $submission;
    }
}
