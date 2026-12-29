<?php

namespace App\Services;

use App\Mail\TwoFactorCodeMail;
use App\Models\TwoFactorChallenge;
use App\Models\User;
use Exception;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;

class TwoFactorService
{
    public const MAX_FAILED_CODES = 8;
    public const LOCKOUT_SECONDS = 900;

    private const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

    /**
     * Kunci pembatas kode salah per akun. Terpisah dari hitungan per tantangan agar penyerang
     * tidak bisa menebak tanpa batas dengan meminta tantangan atau OTP baru.
     */
    public static function lockoutKey(int $userId): string
    {
        return "two_factor_lock:{$userId}";
    }

    /**
     * Status 2FA user saat ini (tanpa membuka secret sensitif).
     */
    public function getStatus(User $user): array
    {
        $recoveryHashes = $this->decodeRecoveryHashes($user->two_factor_recovery_codes);

        return [
            'enabled'                  => (bool) $user->two_factor_enabled,
            'method'                   => $user->two_factor_method,
            'confirmed_at'             => $user->two_factor_confirmed_at?->toIso8601String(),
            'recovery_codes_remaining' => count($recoveryHashes),
            'masked_email'             => $this->maskEmail($user->email),
        ];
    }

    /**
     * Mulai proses aktivasi 2FA (TOTP Authenticator atau Email OTP).
     */
    public function initiateSetup(User $user, string $method): array
    {
        if (!in_array($method, ['totp', 'email'], true)) {
            throw new Exception('Metode verifikasi 2 langkah tidak valid.');
        }

        if ($method === 'totp') {
            $secret = $this->generateBase32Secret(16);
            $user->update([
                'two_factor_pending_secret' => Crypt::encryptString($secret),
            ]);

            return [
                'method'      => 'totp',
                'secret'      => $secret,
                'otpauth_url' => $this->buildOtpAuthUrl($user, $secret),
            ];
        }

        // Method Email OTP setup challenge
        TwoFactorChallenge::where('user_id', $user->id)
            ->where('purpose', 'setup_email')
            ->delete();

        $otp = $this->generateNumericOtp(6);
        $challenge = TwoFactorChallenge::create([
            'user_id'             => $user->id,
            'challenge_token'     => Str::random(64),
            'purpose'             => 'setup_email',
            'method'              => 'email',
            'code_hash'           => Hash::make($otp),
            'remember'            => false,
            'attempts'            => 0,
            'resend_available_at' => now()->addSeconds(60),
            'expires_at'          => now()->addMinutes(10),
        ]);

        $this->sendEmailOtp($user, $otp, 'setup_email');

        return [
            'method'         => 'email',
            'masked_email'   => $this->maskEmail($user->email),
            'setup_token'    => $challenge->challenge_token,
            'expires_in'     => 600,
            'resend_cooldown'=> 60,
        ];
    }

    /**
     * Konfirmasi kode pertama untuk mengaktifkan 2FA & menghasilkan kode pemulihan.
     */
    public function confirmSetup(User $user, string $method, string $code): array
    {
        $cleanCode = preg_replace('/\s+/', '', trim($code));

        if ($method === 'totp') {
            if (empty($user->two_factor_pending_secret)) {
                throw new Exception('Sesi pengaturan Authenticator tidak ditemukan. Silakan ulangi setup.');
            }

            $secret = Crypt::decryptString($user->two_factor_pending_secret);
            if (!$this->verifyTotpCode($secret, $cleanCode)) {
                throw new Exception('Kode Authenticator 6 digit tidak cocok atau sudah kedaluwarsa.');
            }

            $recovery = $this->generateRecoveryCodes();

            $user->update([
                'two_factor_enabled'        => true,
                'two_factor_method'         => 'totp',
                'two_factor_secret'         => Crypt::encryptString($secret),
                'two_factor_pending_secret' => null,
                'two_factor_recovery_codes' => json_encode($recovery['hashed']),
                'two_factor_confirmed_at'   => now(),
            ]);

            return [
                'status'         => $this->getStatus($user->fresh()),
                'recovery_codes' => $recovery['plain'],
            ];
        }

        if ($method === 'email') {
            $challenge = TwoFactorChallenge::where('user_id', $user->id)
                ->where('purpose', 'setup_email')
                ->latest('id')
                ->first();

            if (!$challenge || $challenge->expires_at->isPast()) {
                if ($challenge) {
                    $challenge->delete();
                }
                throw new Exception('Kode aktivasi email telah kedaluwarsa. Silakan minta kode baru.');
            }

            if ($challenge->attempts >= 5) {
                $challenge->delete();
                throw new Exception('Terlalu banyak percobaan salah. Silakan kirim ulang kode aktivasi.');
            }

            if (!Hash::check($cleanCode, (string) $challenge->code_hash)) {
                $challenge->increment('attempts');
                throw new Exception('Kode aktivasi email tidak valid.');
            }

            $challenge->delete();
            $recovery = $this->generateRecoveryCodes();

            $user->update([
                'two_factor_enabled'        => true,
                'two_factor_method'         => 'email',
                'two_factor_secret'         => null,
                'two_factor_pending_secret' => null,
                'two_factor_recovery_codes' => json_encode($recovery['hashed']),
                'two_factor_confirmed_at'   => now(),
            ]);

            return [
                'status'         => $this->getStatus($user->fresh()),
                'recovery_codes' => $recovery['plain'],
            ];
        }

        throw new Exception('Metode verifikasi 2 langkah tidak dikenal.');
    }

    /**
     * Buat ulang 8 kode pemulihan baru.
     */
    public function regenerateRecoveryCodes(User $user): array
    {
        if (!$user->two_factor_enabled) {
            throw new Exception('Verifikasi 2 langkah belum aktif pada akun Anda.');
        }

        $recovery = $this->generateRecoveryCodes();
        $user->update([
            'two_factor_recovery_codes' => json_encode($recovery['hashed']),
        ]);

        return $recovery['plain'];
    }

    /**
     * Nonaktifkan 2FA dari akun user.
     */
    public function disable(User $user): void
    {
        TwoFactorChallenge::where('user_id', $user->id)->delete();

        $user->update([
            'two_factor_enabled'        => false,
            'two_factor_method'         => null,
            'two_factor_secret'         => null,
            'two_factor_pending_secret' => null,
            'two_factor_recovery_codes' => null,
            'two_factor_confirmed_at'   => null,
        ]);
    }

    /**
     * Buat tantangan 2FA saat proses login berlangsung.
     */
    public function createLoginChallenge(User $user, bool $remember = false): array
    {
        TwoFactorChallenge::where('user_id', $user->id)
            ->where('purpose', 'login')
            ->delete();

        $method = $user->two_factor_method ?: 'totp';
        $otp = null;

        if ($method === 'email') {
            $otp = $this->generateNumericOtp(6);
        }

        $challenge = TwoFactorChallenge::create([
            'user_id'             => $user->id,
            'challenge_token'     => Str::random(64),
            'purpose'             => 'login',
            'method'              => $method,
            'code_hash'           => $otp ? Hash::make($otp) : null,
            'remember'            => $remember,
            'attempts'            => 0,
            'resend_available_at' => $method === 'email' ? now()->addSeconds(60) : null,
            'expires_at'          => now()->addMinutes(10),
        ]);

        if ($method === 'email' && $otp) {
            $this->sendEmailOtp($user, $otp, 'login');
        }

        return [
            'requires_2fa'    => true,
            'challenge_token' => $challenge->challenge_token,
            'method'          => $method,
            'masked_email'    => $this->maskEmail($user->email),
            'expires_in'      => 600,
            'resend_cooldown' => $method === 'email' ? 60 : 0,
        ];
    }

    /**
     * Verifikasi tantangan login 2FA memakai kode TOTP, OTP Email, atau kode pemulihan.
     */
    public function verifyLoginChallenge(string $challengeToken, string $rawCode): array
    {
        $challenge = TwoFactorChallenge::with('user')
            ->where('challenge_token', $challengeToken)
            ->where('purpose', 'login')
            ->first();

        if (!$challenge || !$challenge->user) {
            throw new Exception('Sesi verifikasi 2 langkah tidak ditemukan. Silakan masuk ulang.');
        }

        if ($challenge->expires_at->isPast()) {
            $challenge->delete();
            throw new Exception('Sesi verifikasi 2 langkah sudah kedaluwarsa. Silakan login ulang.');
        }

        if ($challenge->attempts >= 5) {
            $challenge->delete();
            throw new Exception('Terlalu banyak percobaan salah (maks. 5 kali). Silakan login ulang.');
        }

        $user = $challenge->user;
        if (!$user->is_active) {
            $challenge->delete();
            throw new Exception('Akun Anda telah dinonaktifkan.');
        }

        $lockKey = self::lockoutKey($user->id);
        if (RateLimiter::tooManyAttempts($lockKey, self::MAX_FAILED_CODES)) {
            $challenge->delete();
            $minutes = max(1, (int) ceil(RateLimiter::availableIn($lockKey) / 60));
            throw new Exception("Terlalu banyak kode salah. Verifikasi dikunci sementara selama {$minutes} menit.");
        }

        $cleanInput = strtoupper(preg_replace('/\s+/', '', trim($rawCode)));
        $digitsOnly = preg_replace('/\D/', '', $cleanInput);

        // 1. Cek kode OTP utama sesuai metode aktif
        $verified = false;
        $usedRecovery = false;

        if ($challenge->method === 'totp' && strlen($digitsOnly) === 6 && !empty($user->two_factor_secret)) {
            $secret = Crypt::decryptString($user->two_factor_secret);
            $verified = $this->verifyTotpCode($secret, $digitsOnly);
        } elseif ($challenge->method === 'email' && strlen($digitsOnly) === 6) {
            $verified = Hash::check($digitsOnly, (string) $challenge->code_hash);
        }

        // 2. Jika bukan 6 digit OTP valid, cek apakah user memakai Recovery Code (XXXX-XXXX)
        if (!$verified) {
            if ($this->consumeRecoveryCode($user, $cleanInput)) {
                $verified = true;
                $usedRecovery = true;
            }
        }

        if (!$verified) {
            $challenge->increment('attempts');
            RateLimiter::hit($lockKey, self::LOCKOUT_SECONDS);
            throw new Exception('Kode verifikasi 2 langkah atau kode pemulihan tidak valid.');
        }

        RateLimiter::clear($lockKey);

        $remember = (bool) $challenge->remember;
        $challenge->delete();

        return [
            'user'               => $user->fresh(),
            'remember'           => $remember,
            'used_recovery_code' => $usedRecovery,
        ];
    }

    /**
     * Kirim ulang OTP Email saat login jika cooldown sudah lewat.
     */
    public function resendLoginEmailOtp(string $challengeToken): array
    {
        $challenge = TwoFactorChallenge::with('user')
            ->where('challenge_token', $challengeToken)
            ->where('purpose', 'login')
            ->where('method', 'email')
            ->first();

        if (!$challenge || !$challenge->user) {
            throw new Exception('Sesi verifikasi tidak ditemukan. Silakan login ulang.');
        }

        if ($challenge->expires_at->isPast()) {
            $challenge->delete();
            throw new Exception('Sesi verifikasi sudah kedaluwarsa. Silakan login ulang.');
        }

        if ($challenge->resend_available_at && $challenge->resend_available_at->isFuture()) {
            $wait = (int) now()->diffInSeconds($challenge->resend_available_at);
            throw new Exception("Tunggu {$wait} detik sebelum mengirim ulang kode.");
        }

        $otp = $this->generateNumericOtp(6);
        $challenge->update([
            'code_hash'           => Hash::make($otp),
            'attempts'            => 0,
            'resend_available_at' => now()->addSeconds(60),
            'expires_at'          => now()->addMinutes(10),
        ]);

        $this->sendEmailOtp($challenge->user, $otp, 'login');

        return [
            'masked_email'    => $this->maskEmail($challenge->user->email),
            'resend_cooldown' => 60,
        ];
    }

    // =========================================================================
    // RFC 6238 TOTP & CRYPTO HELPERS (PURE PHP, NO EXTERNAL PACKAGE NEEDED)
    // =========================================================================

    public function generateBase32Secret(int $length = 16): string
    {
        $secret = '';
        $max = strlen(self::BASE32_ALPHABET) - 1;
        for ($i = 0; $i < $length; $i++) {
            $secret .= self::BASE32_ALPHABET[random_int(0, $max)];
        }
        return $secret;
    }

    public function buildOtpAuthUrl(User $user, string $secret): string
    {
        $issuer = rawurlencode('Maccalos');
        $account = rawurlencode($user->email);
        return "otpauth://totp/{$issuer}:{$account}?secret={$secret}&issuer={$issuer}&digits=6&period=30";
    }

    public function verifyTotpCode(string $secret, string $code, int $window = 1): bool
    {
        if (!preg_match('/^\d{6}$/', $code)) {
            return false;
        }

        $currentSlice = (int) floor(time() / 30);
        for ($offset = -$window; $offset <= $window; $offset++) {
            $expected = $this->computeTotpCode($secret, $currentSlice + $offset);
            if (hash_equals($expected, $code)) {
                return true;
            }
        }
        return false;
    }

    protected function computeTotpCode(string $secret, int $timeSlice): string
    {
        $secretKey = $this->base32Decode($secret);
        $time = pack('N*', 0) . pack('N*', $timeSlice);
        $hash = hash_hmac('sha1', $time, $secretKey, true);
        $offset = ord(substr($hash, -1)) & 0x0F;
        $truncated = (
            ((ord($hash[$offset]) & 0x7F) << 24) |
            ((ord($hash[$offset + 1]) & 0xFF) << 16) |
            ((ord($hash[$offset + 2]) & 0xFF) << 8) |
            (ord($hash[$offset + 3]) & 0xFF)
        );
        $modulo = $truncated % 1000000;
        return str_pad((string) $modulo, 6, '0', STR_PAD_LEFT);
    }

    protected function base32Decode(string $base32): string
    {
        $clean = strtoupper(preg_replace('/[^A-Z2-7]/', '', $base32));
        $binary = '';
        $buffer = 0;
        $bitsLeft = 0;

        for ($i = 0; $i < strlen($clean); $i++) {
            $val = strpos(self::BASE32_ALPHABET, $clean[$i]);
            if ($val === false) {
                continue;
            }
            $buffer = ($buffer << 5) | $val;
            $bitsLeft += 5;

            if ($bitsLeft >= 8) {
                $bitsLeft -= 8;
                $binary .= chr(($buffer >> $bitsLeft) & 0xFF);
            }
        }

        return $binary;
    }

    protected function generateNumericOtp(int $digits = 6): string
    {
        $max = (10 ** $digits) - 1;
        return str_pad((string) random_int(0, $max), $digits, '0', STR_PAD_LEFT);
    }

    protected function generateRecoveryCodes(int $count = 8): array
    {
        $charset = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
        $max = strlen($charset) - 1;
        $plain = [];
        $hashed = [];

        for ($i = 0; $i < $count; $i++) {
            $part1 = '';
            $part2 = '';
            for ($j = 0; $j < 4; $j++) {
                $part1 .= $charset[random_int(0, $max)];
                $part2 .= $charset[random_int(0, $max)];
            }
            $formatted = "{$part1}-{$part2}";
            $plain[] = $formatted;
            $hashed[] = Hash::make(str_replace('-', '', $formatted));
        }

        return ['plain' => $plain, 'hashed' => $hashed];
    }

    protected function decodeRecoveryHashes(?string $encoded): array
    {
        if (empty($encoded)) {
            return [];
        }
        $decoded = json_decode($encoded, true);
        return is_array($decoded) ? array_values($decoded) : [];
    }

    protected function consumeRecoveryCode(User $user, string $rawCode): bool
    {
        $normalized = strtoupper(str_replace(['-', ' '], '', trim($rawCode)));
        if (strlen($normalized) !== 8) {
            return false;
        }

        $hashes = $this->decodeRecoveryHashes($user->two_factor_recovery_codes);
        foreach ($hashes as $idx => $hash) {
            if (Hash::check($normalized, (string) $hash)) {
                unset($hashes[$idx]);
                $user->update([
                    'two_factor_recovery_codes' => json_encode(array_values($hashes)),
                ]);
                return true;
            }
        }

        return false;
    }

    protected function sendEmailOtp(User $user, string $otp, string $purpose): void
    {
        try {
            Mail::to($user->email)->send(new TwoFactorCodeMail($user, $otp, $purpose));
        } catch (Exception $e) {
            Log::warning("Gagal mengirim email OTP 2FA ke {$user->email}: {$e->getMessage()}");
        }
    }

    protected function maskEmail(string $email): string
    {
        $parts = explode('@', $email);
        if (count($parts) !== 2) {
            return '***';
        }
        [$local, $domain] = $parts;
        $visible = mb_substr($local, 0, min(2, mb_strlen($local)));
        return $visible . str_repeat('*', max(2, mb_strlen($local) - 2)) . '@' . $domain;
    }
}
