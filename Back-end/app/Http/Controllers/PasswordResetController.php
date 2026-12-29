<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Services\PasswordResetLinkService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rules\Password;

class PasswordResetController extends Controller
{
    /**
     * POST /api/forgot-password
     * Mengirim tautan reset kata sandi ke email terdaftar tanpa membocorkan status email.
     */
    public function sendResetLink(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => 'required|email|max:255',
        ]);

        $email = strtolower(trim($validated['email']));
        $user = User::where('email', $email)->first();

        if ($user && $user->is_active) {
            // Dikirim setelah respons agar waktu balasan tidak membocorkan email mana yang terdaftar
            defer(fn () => app(PasswordResetLinkService::class)->send($user));
        }

        return response()->json([
            'status'  => 'success',
            'message' => 'Jika alamat email tersebut terdaftar dan aktif, tautan atur ulang kata sandi telah dikirimkan.',
        ]);
    }

    /**
     * POST /api/reset-password
     * Memverifikasi token reset dari email lalu memperbarui kata sandi akun.
     */
    public function resetPassword(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email'    => 'required|email|max:255',
            'token'    => 'required|string|min:20',
            'password' => ['required', 'string', 'confirmed', Password::defaults()],
        ]);

        $email = strtolower(trim($validated['email']));
        $record = DB::table('password_reset_tokens')->where('email', $email)->first();

        if (!$record) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Token reset kata sandi tidak ditemukan atau sudah digunakan.',
            ], 422);
        }

        $createdAt = $record->created_at ? \Carbon\Carbon::parse($record->created_at) : null;
        if (!$createdAt || $createdAt->lt(now()->subMinutes(60))) {
            DB::table('password_reset_tokens')->where('email', $email)->delete();
            return response()->json([
                'status'  => 'error',
                'message' => 'Tautan reset kata sandi telah kedaluwarsa (melebihi 60 menit). Silakan minta tautan baru.',
            ], 422);
        }

        if (!Hash::check($validated['token'], (string) $record->token)) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Token reset kata sandi tidak valid.',
            ], 422);
        }

        $user = User::where('email', $email)->first();
        if (!$user) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Akun pengguna tidak ditemukan.',
            ], 404);
        }

        DB::transaction(function () use ($user, $validated, $email) {
            $user->update([
                'password' => Hash::make($validated['password']),
            ]);

            // Cabut token aktif agar sesi lama keluar demi keamanan
            $user->tokens()->delete();
            DB::table('password_reset_tokens')->where('email', $email)->delete();
        });

        AuthController::clearLoginLockout($email);

        return response()->json([
            'status'  => 'success',
            'message' => 'Kata sandi Anda berhasil diperbarui. Silakan masuk dengan kata sandi baru.',
        ]);
    }
}
