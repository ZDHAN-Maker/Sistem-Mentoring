<?php

namespace App\Models\Concerns;

use Illuminate\Support\Facades\Storage;

/**
 * Menyimpan ukuran berkas di kolom file_size saat file_path berubah, sehingga perhitungan
 * kuota storage cukup membaca database tanpa memeriksa disk satu per satu.
 */
trait TracksFileSize
{
    protected static function bootTracksFileSize(): void
    {
        static::saving(function ($model) {
            if ($model->isDirty('file_path')) {
                $model->file_size = $model->file_path ? self::sizeOnDisk($model->file_path) : null;
            }
        });
    }

    public function refreshFileSize(): void
    {
        $this->file_size = self::sizeOnDisk($this->file_path);
        static::withoutTimestamps(fn () => $this->saveQuietly());
    }

    private static function sizeOnDisk(string $path): int
    {
        $disk = Storage::disk('public');

        return $disk->exists($path) ? (int) $disk->size($path) : 0;
    }
}
