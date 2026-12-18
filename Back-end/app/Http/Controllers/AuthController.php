<?php

namespace App\Http\Controllers;

use App\Http\Requests\Auth\LoginRequest;
use App\Http\Requests\Auth\RegisterRequest;
use App\Services\AuthService;
use App\Services\TwoFactorService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use App\Models\User;
use Exception;

class AuthController extends Controller
{
    protected $authService;
    protected $twoFactorService;

    public function __construct(AuthService $authService, TwoFactorService $twoFactorService)
    {
        $this->authService = $authService;
        $this->twoFactorService = $twoFactorService;
    }

    public function register(RegisterRequest $request)
    {
        try {
            $result = $this->authService->registerUser($request->validated());

            return response()->json([
                'status' => 'success',
                'message' => 'Registrasi berhasil.',
                'data' => $result,
            ], 201);
        } catch (Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Registrasi gagal: ' . $e->getMessage()
            ], 400);
        }
    }

    public function login(LoginRequest $request)
    {
        $user = User::where('email', $request->email)->first();

        // Verifikasi kredensial secara manual untuk API
        if (!$user || !Hash::check($request->password, $user->password)) {
            return response()->json([
                'status' => 'error',
                'message' => 'Email atau password salah.'
            ], 401); // 401 Unauthorized
        }

        // Cek status aktif
        if (!$user->is_active) {
            return response()->json([
                'status' => 'error',
                'message' => 'Akun Anda telah dinonaktifkan.'
            ], 403); // 403 Forbidden
        }

        // Jika user mengaktifkan Verifikasi 2 Langkah (2FA), tahan penerbitan token
        if ($user->two_factor_enabled) {
            $challenge = $this->twoFactorService->createLoginChallenge(
                $user,
                (bool) $request->boolean('remember', false)
            );

            return response()->json([
                'status'  => 'requires_2fa',
                'message' => 'Masukkan kode Verifikasi 2 Langkah untuk melanjutkan.',
                'data'    => $challenge,
            ], 200);
        }

        // Buat token baru
        $token = $user->createToken('auth_token')->plainTextToken;

        // Ambil role user untuk diberikan ke frontend
        $roles = $user->roles->pluck('name');

        return response()->json([
            'status' => 'success',
            'message' => 'Berhasil login.',
            'data' => [
                'user' => $user,
                'roles' => $roles,
                'token' => $token
            ]
        ], 200); // 200 OK
    }

    /**
     * POST /api/login/verify-2fa
     */
    public function verifyTwoFactor(Request $request)
    {
        $validated = $request->validate([
            'challenge_token' => 'required|string',
            'code'            => 'required|string|max:32',
        ]);

        try {
            $result = $this->twoFactorService->verifyLoginChallenge(
                $validated['challenge_token'],
                $validated['code']
            );

            $user  = $result['user'];
            $token = $user->createToken('auth_token')->plainTextToken;
            $roles = $user->roles->pluck('name');

            return response()->json([
                'status'  => 'success',
                'message' => $result['used_recovery_code']
                    ? 'Berhasil masuk menggunakan kode pemulihan 2FA.'
                    : 'Verifikasi 2 langkah berhasil.',
                'data' => [
                    'user'               => $user,
                    'roles'              => $roles,
                    'token'              => $token,
                    'used_recovery_code' => $result['used_recovery_code'],
                ],
            ], 200);
        } catch (Exception $e) {
            return response()->json([
                'status'  => 'error',
                'message' => $e->getMessage(),
            ], 422);
        }
    }

    /**
     * POST /api/login/resend-2fa
     */
    public function resendTwoFactor(Request $request)
    {
        $validated = $request->validate([
            'challenge_token' => 'required|string',
        ]);

        try {
            $data = $this->twoFactorService->resendLoginEmailOtp($validated['challenge_token']);

            return response()->json([
                'status'  => 'success',
                'message' => 'Kode OTP baru telah dikirim ke email Anda.',
                'data'    => $data,
            ]);
        } catch (Exception $e) {
            return response()->json([
                'status'  => 'error',
                'message' => $e->getMessage(),
            ], 422);
        }
    }

    public function logout(Request $request)
    {
        // Hapus token yang sedang digunakan (Sanctum)
        $request->user()->currentAccessToken()->delete();

        return response()->json([
            'status' => 'success',
            'message' => 'Anda telah berhasil logout.'
        ], 200);
    }
}
