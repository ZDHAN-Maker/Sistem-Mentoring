<?php

namespace App\Services;

use App\Exceptions\QuotaExceededException;
use App\Models\Pairing;
use App\Models\User;
use App\Models\Workspace;
use Exception;
use Illuminate\Support\Facades\DB;

class PairingService
{
    public function __construct(protected QuotaService $quotaService)
    {
    }

    /**
     * Membuat pairing baru antara Mentor dan Mentee dengan cek kuota workspace.
     * Tanpa $workspace, pairing masuk ke workspace milik mentor.
     */
    public function createPairing(array $data, ?Workspace $workspace = null): Pairing
    {
        return DB::transaction(function () use ($data, $workspace) {
            $mentor = User::find($data['mentor_id']);
            $mentee = User::find($data['mentee_id']);

            if (!$mentor || !$mentor->hasRole('Mentor')) {
                throw new Exception("User dengan ID Mentor tersebut tidak ditemukan atau bukan seorang Mentor.");
            }

            if (!$mentee || !$mentee->hasRole('Mentee')) {
                throw new Exception("User dengan ID Mentee tersebut tidak ditemukan atau bukan seorang Mentee.");
            }

            $activePairing = Pairing::where('mentee_id', $data['mentee_id'])
                ->where('status', 'active')
                ->first();

            if ($activePairing) {
                throw new Exception("Mentee ini sudah memiliki sesi mentoring yang sedang aktif.");
            }

            // Resolve workspace milik mentor & tegakkan kuota mentee
            $workspace ??= $this->quotaService->resolveWorkspaceForUser($mentor);
            if ($workspace) {
                $lockedWorkspace = Workspace::where('id', $workspace->id)->lockForUpdate()->first();
                if ($lockedWorkspace) {
                    $this->quotaService->addMentee($lockedWorkspace, $mentee->id);
                }
            }

            $durationMonths = (int) ($data['duration_months'] ?? 1);
            $startedAt = !empty($data['started_at']) ? \Carbon\Carbon::parse($data['started_at']) : now();
            $endedAt = !empty($data['ended_at']) ? \Carbon\Carbon::parse($data['ended_at']) : (clone $startedAt)->addMonths($durationMonths);

            return Pairing::create([
                'workspace_id'          => $workspace?->id,
                'class_id'              => $data['class_id'] ?? null,
                'mentor_id'             => $data['mentor_id'],
                'mentee_id'             => $data['mentee_id'],
                'subscription_plan_id'  => $data['subscription_plan_id'] ?? null,
                'subscription_name'     => $data['subscription_name'] ?? null,
                'duration_months'       => $durationMonths,
                'status'                => 'active',
                'started_at'            => $startedAt->toDateString(),
                'ended_at'              => $endedAt->toDateString(),
                'notes'                 => $data['notes'] ?? null,
            ]);
        });
    }

    /**
     * Mengakhiri masa pairing dengan opsi evaluasi dan sertifikat.
     * Kuota mentee dibebaskan dan sesi yang belum berlangsung dibatalkan. Riwayat tetap tersimpan.
     */
    public function endPairing(Pairing $pairing, array $data = []): Pairing
    {
        if ($pairing->status !== 'active') {
            throw new Exception('Sesi mentoring ini sudah diakhiri sebelumnya.');
        }

        $updateData = [
            'status' => 'completed',
            'ended_at' => now(),
        ];

        if (isset($data['completion_status'])) {
            $updateData['completion_status'] = $data['completion_status'];
        }
        if (isset($data['completion_notes'])) {
            $updateData['completion_notes'] = $data['completion_notes'];
        }
        if (isset($data['certificate_eligible'])) {
            $updateData['certificate_eligible'] = (bool) $data['certificate_eligible'];
        }

        return DB::transaction(function () use ($pairing, $updateData) {
            $pairing->update($updateData);
            $pairing->schedules()
                ->where('status', 'planned')
                ->where('start_time', '>', now())
                ->update(['status' => 'cancelled']);

            if ($pairing->workspace_id) {
                $this->quotaService->releaseMentee($pairing->workspace_id, $pairing->mentee_id);
            }

            return $pairing;
        });
    }

    /**
     * Memperpanjang masa langganan / durasi bimbingan pairing
     */
    public function extendPairing(Pairing $pairing, array $data): Pairing
    {
        if ($pairing->status !== 'active') {
            $otherActiveExists = Pairing::where('mentee_id', $pairing->mentee_id)
                ->where('id', '!=', $pairing->id)
                ->where('status', 'active')
                ->exists();

            if ($otherActiveExists) {
                throw new Exception("Mentee ini sudah memiliki sesi mentoring aktif bersama mentor lain.");
            }
        }

        $additionalMonths = (int) ($data['additional_months'] ?? 1);
        if ($additionalMonths < 1) {
            $additionalMonths = 1;
        }

        // Hitung tanggal berakhir baru
        $currentEnd = $pairing->ended_at ? \Carbon\Carbon::parse($pairing->ended_at) : now();
        $baseDate = $currentEnd->isFuture() ? $currentEnd : now();
        $newEnd = (clone $baseDate)->addMonths($additionalMonths);

        $updateData = [
            'duration_months' => ($pairing->duration_months ?? 0) + $additionalMonths,
            'ended_at'        => $newEnd->toDateString(),
            'extended_at'      => now(),
            'status'          => 'active', // Pastikan aktif jika sebelumnya telah selesai
        ];

        if (!empty($data['subscription_plan_id'])) {
            $updateData['subscription_plan_id'] = $data['subscription_plan_id'];
        }
        if (!empty($data['subscription_name'])) {
            $updateData['subscription_name'] = $data['subscription_name'];
        }
        if (!empty($data['notes'])) {
            $notePrefix = $pairing->notes ? $pairing->notes . "\n---\n" : "";
            $updateData['notes'] = $notePrefix . "[" . now()->toDateString() . "] Perpanjangan +" . $additionalMonths . " bulan: " . $data['notes'];
        }

        return DB::transaction(function () use ($pairing, $updateData) {
            // Bimbingan yang sudah selesai kembali memakai kuota saat diaktifkan lagi
            if ($pairing->status !== 'active' && $pairing->workspace_id) {
                $workspace = Workspace::where('id', $pairing->workspace_id)->lockForUpdate()->firstOrFail();
                $this->quotaService->addMentee($workspace, $pairing->mentee_id);
            }

            $pairing->update($updateData);

            return $pairing;
        });
    }
}