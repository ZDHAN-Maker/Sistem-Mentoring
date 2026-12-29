<?php

namespace App\Http\Controllers;

use App\Services\TwoFactorService;
use Exception;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class TwoFactorController extends Controller
{
    public function __construct(protected TwoFactorService $twoFactorService)
    {
    }

    /**
     * GET /api/user/two-factor
     */
    public function status(Request $request): JsonResponse
    {
        return response()->json([
            'status' => 'success',
            'data'   => $this->twoFactorService->getStatus($request->user()),
        ]);
    }

    /**
     * POST /api/user/two-factor/setup
     */
    public function setup(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'method'   => 'required|string|in:totp,email',
            'password' => 'nullable|string',
        ]);

        // Mengganti metode 2FA yang sudah aktif sama sensitifnya dengan menonaktifkannya
        $user = $request->user();
        if ($user->two_factor_enabled && !Hash::check((string) ($validated['password'] ?? ''), $user->password)) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Verifikasi 2 langkah sudah aktif. Masukkan kata sandi untuk mengganti metodenya.',
            ], 422);
        }

        try {
            $data = $this->twoFactorService->initiateSetup($request->user(), $validated['method']);

            return response()->json([
                'status'  => 'success',
                'message' => $validated['method'] === 'totp'
                    ? 'Pindai QR code menggunakan aplikasi Authenticator lalu masukkan kode 6 digit.'
                    : 'Kode verifikasi 6 digit telah dikirim ke email Anda.',
                'data'    => $data,
            ]);
        } catch (Exception $e) {
            return response()->json([
                'status'  => 'error',
                'message' => \App\Support\SafeError::message($e),
            ], 422);
        }
    }

    /**
     * POST /api/user/two-factor/confirm
     */
    public function confirm(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'method' => 'required|string|in:totp,email',
            'code'   => 'required|string|max:16',
        ]);

        try {
            $result = $this->twoFactorService->confirmSetup(
                $request->user(),
                $validated['method'],
                $validated['code']
            );

            return response()->json([
                'status'  => 'success',
                'message' => 'Verifikasi 2 langkah berhasil diaktifkan! Simpan kode pemulihan Anda di tempat aman.',
                'data'    => $result,
            ]);
        } catch (Exception $e) {
            return response()->json([
                'status'  => 'error',
                'message' => \App\Support\SafeError::message($e),
            ], 422);
        }
    }

    /**
     * POST /api/user/two-factor/recovery-codes
     */
    public function regenerateRecoveryCodes(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'password' => 'required|string',
        ]);

        $user = $request->user();
        if (!Hash::check($validated['password'], $user->password)) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Kata sandi yang Anda masukkan salah.',
            ], 422);
        }

        try {
            $codes = $this->twoFactorService->regenerateRecoveryCodes($user);

            return response()->json([
                'status'  => 'success',
                'message' => 'Kode pemulihan baru berhasil dibuat.',
                'data'    => [
                    'recovery_codes' => $codes,
                    'status'         => $this->twoFactorService->getStatus($user->fresh()),
                ],
            ]);
        } catch (Exception $e) {
            return response()->json([
                'status'  => 'error',
                'message' => \App\Support\SafeError::message($e),
            ], 422);
        }
    }

    /**
     * DELETE /api/user/two-factor
     */
    public function disable(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'password' => 'required|string',
        ]);

        $user = $request->user();
        if (!Hash::check($validated['password'], $user->password)) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Kata sandi konfirmasi tidak sesuai.',
            ], 422);
        }

        $this->twoFactorService->disable($user);

        return response()->json([
            'status'  => 'success',
            'message' => 'Verifikasi 2 langkah berhasil dinonaktifkan.',
            'data'    => $this->twoFactorService->getStatus($user->fresh()),
        ]);
    }
}
