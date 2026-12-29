<?php

namespace App\Support;

use Error;
use PDOException;
use Throwable;

class SafeError
{
    /**
     * Pesan exception yang aman ditampilkan. Pesan bisnis diteruskan apa adanya, sedangkan
     * kesalahan database/program dicatat di log dan diganti pesan umum agar SQL, nama tabel,
     * atau path server tidak bocor ke pengguna.
     */
    public static function message(Throwable $e): string
    {
        if ($e instanceof PDOException || $e instanceof Error || $e instanceof \ErrorException) {
            report($e);

            return 'terjadi kesalahan pada sistem. Silakan coba lagi.';
        }

        return $e->getMessage();
    }
}
