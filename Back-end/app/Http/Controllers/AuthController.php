<?php

namespace App\Http\Controllers;

use App\Http\Requests\Auth\LoginRequest;
use App\Http\Requests\Auth\RegisterRequest;
use App\Services\AuthService;
use App\Services\TwoFactorService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;
use App\Exceptions\QuotaExceededException;
use App\Models\SystemSetting;
use App\Models\User;
use App\Support\SafeError;
use Exception;
use Throwable;

class AuthController extends Controller
{
    public const MAX_LOGIN_ATTEMPTS = 5;
    public const LOCKOUT_SECONDS = 900; // 15 menit

    protected $authService;
    protected $twoFactorService;

    public function __construct(AuthService $authService, TwoFactorService $twoFactorService)
    {
        $this->authService = $authService;
        $this->twoFactorService = $twoFactorService;
    }

    public static function loginLockoutKey(string $email): string
    {
        return 'login_email_lock:' . hash('sha256', Str::lower(trim($email)));
    }

    public static function clearLoginLockout(string $email): void
    {
        RateLimiter::clear(self::loginLockoutKey($email));
    }

    private static function dummyHash(): string
    {
        return Cache::rememberForever('auth:dummy-hash', fn () => Hash::make(Str::random(40)));
    }

    private function lockoutResponse(string $emailKey): JsonResponse
    {
        $seconds = max(1, (int) RateLimiter::availableIn($emailKey));
        $minutes = intdiv($seconds, 60);
        $remSeconds = $seconds % 60;
        $waitText = $minutes > 0
            ? ($remSeconds > 0 ? "{$minutes} menit {$remSeconds} detik" : "{$minutes} menit")
            : "{$seconds} detik";

        return response()->json([
            'status'       => 'error',
            'message'      => "Terlalu banyak percobaan masuk yang gagal untuk akun ini. Akun dikunci sementara selama {$waitText}.",
            'retry_after'  => $seconds,
            'locked_until' => now()->addSeconds($seconds)->toIso8601String(),
        ], 429);
    }

    public function register(RegisterRequest $request)
    {
        if (!SystemSetting::registrationAllowed()) {
            return response()->json([
                'status'  => 'forbidden',
                'message' => 'Pendaftaran akun baru sedang ditutup oleh administrator.',
            ], 403);
        }

        try {
            $result = $this->authService->registerUser($request->validated());

            return response()->json([
                'status' => 'success',
                'message' => 'Registrasi berhasil.',
                'data' => $result,
            ], 201);
        } catch (QuotaExceededException $e) {
            return $e->toResponse();
        } catch (Throwable $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Registrasi gagal: ' . SafeError::message($e)
            ], 400);
        }
    }

    public function login(LoginRequest $request)
    {
        $emailKey = self::loginLockoutKey((string) $request->email);

        if (RateLimiter::tooManyAttempts($emailKey, self::MAX_LOGIN_ATTEMPTS)) {
            return $this->lockoutResponse($emailKey);
        }

        $user = User::where('email', Str::lower(trim((string) $request->email)))->first();

        // Hash tetap dihitung walau email tidak terdaftar, supaya waktu respons tidak
        // membocorkan email mana yang punya akun.
        $passwordValid = Hash::check((string) $request->password, $user?->password ?? self::dummyHash());

        if (!$user || !$passwordValid) {
            RateLimiter::hit($emailKey, self::LOCKOUT_SECONDS);

            if (RateLimiter::tooManyAttempts($emailKey, self::MAX_LOGIN_ATTEMPTS)) {
                return $this->lockoutResponse($emailKey);
            }

            $remaining = max(0, RateLimiter::remaining($emailKey, self::MAX_LOGIN_ATTEMPTS));

            return response()->json([
                'status'             => 'error',
                'message'            => "Email atau password salah. Sisa percobaan sebelum dikunci sementara: {$remaining} kali.",
                'remaining_attempts' => $remaining,
            ], 401);
        }

        // Cek status aktif
        if (!$user->is_active) {
            return response()->json([
                'status' => 'error',
                'message' => 'Akun Anda telah dinonaktifkan.'
            ], 403); // 403 Forbidden
        }

        self::clearLoginLockout((string) $request->email);

        // Jika user mengaktifkan Verifikasi 2 Langkah (2FA), tahan penerbitan token
        if ($user->two_factor_enabled) {
            $twoFactorKey = TwoFactorService::lockoutKey($user->id);
            if (RateLimiter::tooManyAttempts($twoFactorKey, TwoFactorService::MAX_FAILED_CODES)) {
                return $this->lockoutResponse($twoFactorKey);
            }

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
        $token = $this->authService->issueToken($user, $request->boolean('remember'));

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
            $token = $this->authService->issueToken($user, $result['remember']);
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
                'message' => \App\Support\SafeError::message($e),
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
                'message' => \App\Support\SafeError::message($e),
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
