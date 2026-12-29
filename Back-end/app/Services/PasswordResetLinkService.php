<?php

namespace App\Services;

use App\Mail\ResetPasswordMail;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use Throwable;

class PasswordResetLinkService
{
    /**
     * Buat token reset (berlaku 60 menit) lalu kirim tautannya. Mengembalikan false bila email gagal terkirim.
     */
    public function send(User $user): bool
    {
        $email = Str::lower($user->email);
        $plainToken = Str::random(64);

        DB::table('password_reset_tokens')->updateOrInsert(
            ['email' => $email],
            ['token' => Hash::make($plainToken), 'created_at' => now()]
        );

        $resetUrl = config('app.frontend_url') . '/reset-password?token=' . urlencode($plainToken) . '&email=' . urlencode($email);

        try {
            Mail::to($user->email)->send(new ResetPasswordMail($user, $resetUrl));

            return true;
        } catch (Throwable $e) {
            Log::error("Gagal mengirim email reset password untuk user #{$user->id}: {$e->getMessage()}");

            return false;
        }
    }
}
