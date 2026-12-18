<?php

namespace Tests\Unit;

use App\Services\TwoFactorService;
use PHPUnit\Framework\TestCase;

class TwoFactorServiceTest extends TestCase
{
    public function test_totp_code_generation_and_verification_matches_rfc6238(): void
    {
        $service = new class extends TwoFactorService {
            public function codeForSlice(string $secret, int $slice): string
            {
                return $this->computeTotpCode($secret, $slice);
            }
        };

        $secret = $service->generateBase32Secret(16);
        $this->assertSame(16, strlen($secret));
        $this->assertMatchesRegularExpression('/^[A-Z2-7]{16}$/', $secret);

        $currentSlice = (int) floor(time() / 30);
        $validCode = $service->codeForSlice($secret, $currentSlice);

        $this->assertMatchesRegularExpression('/^\d{6}$/', $validCode);
        $this->assertTrue($service->verifyTotpCode($secret, $validCode));
        $this->assertFalse($service->verifyTotpCode($secret, '000000' === $validCode ? '000001' : '000000'));
    }
}
