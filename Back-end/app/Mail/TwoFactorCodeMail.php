<?php

namespace App\Mail;

use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Queue\SerializesModels;

class TwoFactorCodeMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public User $user,
        public string $otpCode,
        public string $purpose = 'login'
    ) {
    }

    public function build(): self
    {
        $subject = $this->purpose === 'setup_email'
            ? 'Kode Aktivasi Verifikasi 2 Langkah — Maccalos'
            : 'Kode Verifikasi Login 2 Langkah — Maccalos';

        $actionLabel = $this->purpose === 'setup_email'
            ? 'mengaktifkan Verifikasi 2 Langkah melalui Email'
            : 'menyelesaikan proses masuk ke akun Maccalos Anda';

        return $this->subject($subject)->html(
            "<div style=\"font-family:Inter,Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;background:#FAF8F4;border-radius:16px;border:1px solid #e7e5e4;\">
                <div style=\"background:#191C23;color:#F4B840;padding:16px 20px;border-radius:12px;font-weight:800;font-size:18px;\">
                    Maccalos &bull; Keamanan Akun
                </div>
                <p style=\"color:#1e293b;font-size:14px;line-height:1.6;margin-top:20px;\">
                    Halo <strong>{$this->user->name}</strong>,
                </p>
                <p style=\"color:#475569;font-size:14px;line-height:1.6;\">
                    Gunakan kode verifikasi 6 digit berikut untuk {$actionLabel}:
                </p>
                <div style=\"background:#ffffff;border:2px dashed #F4B840;border-radius:12px;padding:18px;text-align:center;margin:20px 0;\">
                    <span style=\"font-size:30px;font-weight:900;letter-spacing:8px;color:#191C23;\">{$this->otpCode}</span>
                </div>
                <p style=\"color:#64748b;font-size:12px;line-height:1.6;\">
                    Kode ini berlaku selama <strong>10 menit</strong>. Jangan bagikan kode ini kepada siapa pun, termasuk pihak yang mengaku sebagai admin Maccalos.
                </p>
            </div>"
        );
    }
}
