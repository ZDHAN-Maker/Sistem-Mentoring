<?php

namespace App\Services;

use App\Exceptions\QuotaExceededException;
use App\Models\Schedule;
use App\Models\Pairing;
use App\Events\ScheduleCreated;
use App\Events\ScheduleUpdated;
use App\Models\User;
use Exception;
use Illuminate\Auth\Access\AuthorizationException;

class ScheduleService
{
    public function __construct(protected QuotaService $quotaService)
    {
    }

    /**
     * Mentor membuat jadwal baru
     */
    public function createSchedule(array $data, User $mentor): Schedule
    {
        $pairing = Pairing::where('id', $data['pairing_id'])
            ->where('mentor_id', $mentor->id)
            ->where('status', 'active')
            ->first();

        if (!$pairing) {
            throw new AuthorizationException('Sesi pairing tidak valid, sudah selesai, atau bukan milik Anda.');
        }

        $workspace = $this->quotaService->resolveWorkspaceForUser($mentor);
        if ($workspace) {
            $this->quotaService->assertHasFeature($workspace, 'schedule_1on1', 'Kalender Sesi 1-on-1');
        }

        $schedule = Schedule::create($data);

        event(new ScheduleCreated($schedule));

        return $schedule;
    }

    /**
     * Mentor mengubah jadwal (Reschedule)
     */
    public function updateSchedule(Schedule $schedule, array $data, User $mentor): Schedule
    {
        $schedule->loadMissing('pairing');

        if (!$schedule->pairing || ($schedule->pairing->mentor_id !== $mentor->id && !$mentor->hasRole('Admin'))) {
            throw new AuthorizationException('Anda tidak memiliki hak akses untuk mengubah jadwal ini.');
        }

        // Pastikan pairing_id baru (jika diubah) tetap milik mentor yang sama
        if (!empty($data['pairing_id']) && (int) $data['pairing_id'] !== (int) $schedule->pairing_id) {
            $targetPairing = Pairing::where('id', $data['pairing_id'])
                ->where('mentor_id', $mentor->id)
                ->first();
            if (!$targetPairing) {
                throw new AuthorizationException('Sesi pairing tujuan tidak valid atau bukan milik Anda.');
            }
        }

        $schedule->update($data);

        event(new ScheduleUpdated($schedule));

        return $schedule;
    }

    /**
     * Mengubah status jadwal (misal: selesai atau dibatalkan) serta menyimpan catatan sesi.
     */
    public function updateStatus(Schedule $schedule, string $status, User $mentor, ?string $sessionNotes = null, ?string $attendanceStatus = null): Schedule
    {
        $schedule->loadMissing('pairing');

        if (!$schedule->pairing || ($schedule->pairing->mentor_id !== $mentor->id && !$mentor->hasRole('Admin'))) {
            throw new AuthorizationException("Anda tidak berhak mengubah status jadwal ini.");
        }

        $statusMap = [
            'planned'   => 'planned',
            'scheduled' => 'planned',
            'ongoing'   => 'ongoing',
            'completed' => 'completed',
            'cancelled' => 'cancelled',
            'canceled'  => 'cancelled',
        ];

        $normalized = strtolower(trim($status));
        if (!isset($statusMap[$normalized])) {
            throw new Exception("Status jadwal tidak valid.", 400);
        }

        $payload = ['status' => $statusMap[$normalized]];
        if ($sessionNotes !== null) {
            $payload['session_notes'] = $sessionNotes;
        }
        if ($attendanceStatus !== null) {
            $payload['attendance_status'] = $attendanceStatus;
        }

        $schedule->update($payload);
        return $schedule;
    }

    /**
     * Mentor menghapus jadwal.
     */
    public function deleteSchedule(Schedule $schedule, User $mentor): void
    {
        $schedule->loadMissing('pairing');

        if (!$schedule->pairing || ($schedule->pairing->mentor_id !== $mentor->id && !$mentor->hasRole('Admin'))) {
            throw new AuthorizationException("Anda tidak berhak menghapus jadwal ini.");
        }

        $schedule->delete();
    }
}
