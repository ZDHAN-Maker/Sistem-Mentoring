<?php

namespace App\Mail;

use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Queue\SerializesModels;

class ResetPasswordMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public User $user,
        public string $resetUrl
    ) {
    }

    public function build(): self
    {
        $safeName = e($this->user->name);
        $safeUrl  = e($this->resetUrl);

        return $this->subject('Reset Kata Sandi Akun Maccalos')
            ->html(
                "<div style=\"font-family:Inter,Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;background:#FAF8F4;border-radius:16px;border:1px solid #e7e5e4;\">
                    <div style=\"background:#191C23;color:#F4B840;padding:16px 20px;border-radius:12px;font-weight:800;font-size:18px;\">
                        Maccalos &bull; Reset Kata Sandi
                    </div>
                    <p style=\"color:#1e293b;font-size:14px;line-height:1.6;margin-top:20px;\">
                        Halo <strong>{$safeName}</strong>,
                    </p>
                    <p style=\"color:#475569;font-size:14px;line-height:1.6;\">
                        Kami menerima permintaan untuk mengatur ulang kata sandi akun Maccalos Anda. Klik tombol di bawah ini untuk membuat kata sandi baru:
                    </p>
                    <div style=\"text-align:center;margin:24px 0;\">
                        <a href=\"{$safeUrl}\" style=\"display:inline-block;background:#191C23;color:#F4B840;font-weight:800;font-size:14px;padding:13px 26px;border-radius:9999px;text-decoration:none;\">
                            Atur Ulang Kata Sandi
                        </a>
                    </div>
                    <p style=\"color:#64748b;font-size:12px;line-height:1.6;\">
                        Tautan ini berlaku selama <strong>60 menit</strong> dan hanya dapat dipakai satu kali. Jika Anda tidak merasa meminta reset kata sandi, abaikan email ini.
                    </p>
                    <p style=\"color:#94a3b8;font-size:11px;word-break:break-all;margin-top:16px;border-top:1px solid #e7e5e4;padding-top:12px;\">
                        Atau salin tautan ini ke browser:<br />{$safeUrl}
                    </p>
                </div>"
            );
    }
}
