<?php

namespace App\Services;

use App\Models\Material;
use App\Models\MaterialProgress;
use App\Models\Pairing;
use App\Models\User;
use Exception;

class MaterialProgressService
{
    /**
     * Memperbarui atau membuat record progress belajar Mentee.
     */
    public function upsertProgress(array $data, User $mentee): MaterialProgress
    {
        if (!$mentee->hasRole('Mentee')) {
            throw new Exception("Hanya Mentee yang dapat memperbarui progress belajar.", 403);
        }

        $material = Material::where('id', $data['material_id'])
            ->where('status', 'published')
            ->first();

        if (!$material) {
            throw new Exception("Materi tidak ditemukan atau belum dipublikasikan.", 404);
        }

        // Pastikan materi berasal dari pairing aktif milik mentee ini
        $activePairings = Pairing::where('mentee_id', $mentee->id)
            ->where('status', 'active')
            ->get(['id', 'mentor_id']);

        $hasAccess = $material->pairing_id
            ? $activePairings->pluck('id')->contains($material->pairing_id)
            : $activePairings->pluck('mentor_id')->contains($material->mentor_id);

        if (!$hasAccess) {
            throw new Exception("Anda tidak memiliki akses untuk mencatat progress pada materi ini.", 403);
        }

        $progress = MaterialProgress::firstOrNew([
            'material_id' => $data['material_id'],
            'mentee_id' => $mentee->id,
        ]);

        $progress->watch_duration = $data['watch_duration'] ?? $progress->watch_duration ?? 0;
        $progress->progress_percentage = $data['progress_percentage'];

        $isManuallyCompleted = isset($data['is_completed']) && $data['is_completed'];
        $isPercentageCompleted = $data['progress_percentage'] >= 100;

        if ($isManuallyCompleted || $isPercentageCompleted) {
            if (!$progress->is_completed) {
                $progress->is_completed = true;
                $progress->completed_at = now();
                $progress->progress_percentage = 100;
            }
        } else {
            $progress->is_completed = false;
            $progress->completed_at = null;
        }

        $progress->save();

        return $progress;
    }
}
