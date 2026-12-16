<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\SubscriptionPlan;

class SubscriptionPlanSeeder extends Seeder
{
    public function run(): void
    {
        $plans = [
            [
                'title' => 'Starter',
                'price' => 'Rp 0 / selamanya',
                'numeric_price' => 0,
                'period' => 'selamanya',
                'icon' => '📦',
                'features' => [
                    ['text' => 'Hingga 10 mentee aktif & 2 kelas/program', 'available' => true],
                    ['text' => '1 akun mentor dengan akses Portal Mentor & Mentee', 'available' => true],
                    ['text' => 'Upload materi belajar & progress tracker otomatis', 'available' => true],
                    ['text' => 'Sistem penugasan proyek, skor & review feedback', 'available' => true],
                    ['text' => 'Chat diskusi dasar di dalam kelas', 'available' => true],
                    ['text' => 'Penerbitan sertifikat digital standar', 'available' => true],
                ],
                'button_text' => 'Mulai Gratis Sekarang',
                'button_style' => 'bg-stone-800 hover:bg-stone-900',
                'card_style' => 'bg-white border border-stone-200',
                'is_popular' => false,
                'is_active' => true,
                'sort_order' => 1,
            ],
            [
                'title' => 'Pro',
                'price' => 'Rp 99.000 / bulan',
                'numeric_price' => 99000,
                'period' => 'bulan',
                'icon' => '👑',
                'features' => [
                    ['text' => 'Hingga 100 mentee aktif & Unlimited kelas/program', 'available' => true],
                    ['text' => 'Link Profil & Katalog Publik (themiri.id/nama-anda)', 'available' => true],
                    ['text' => 'Kalender Sesi 1-on-1 lengkap dengan catatan notulensi', 'available' => true],
                    ['text' => 'Export Laporan Progres mentee ke PDF & Excel', 'available' => true],
                    ['text' => 'Sertifikat Digital Terverifikasi dengan kode/QR publik', 'available' => true],
                    ['text' => '0% Potongan Komisi dari biaya mentoring Anda', 'available' => true],
                ],
                'button_text' => 'Pilih Paket Pro',
                'button_style' => 'bg-[#b38867] hover:bg-[#9c7253]',
                'card_style' => 'bg-white border-2 border-[#b38867] shadow-xl',
                'is_popular' => true,
                'is_active' => true,
                'sort_order' => 2,
            ],
            [
                'title' => 'Studio',
                'price' => 'Rp 299.000 / bulan',
                'numeric_price' => 299000,
                'period' => 'bulan',
                'icon' => '💎',
                'features' => [
                    ['text' => 'Unlimited mentee aktif & Unlimited kelas/program', 'available' => true],
                    ['text' => 'Hingga 10 akun mentor dalam satu workspace', 'available' => true],
                    ['text' => 'Panel Admin Penuh: Pairing mentor-mentee & rekap lintas kelas', 'available' => true],
                    ['text' => 'Broadcast Pengumuman & notifikasi Web Push ke peserta', 'available' => true],
                    ['text' => 'Export Rekap Nilai Massal dalam satu klik', 'available' => true],
                    ['text' => 'Prioritas bantuan teknis & sesi onboarding', 'available' => true],
                ],
                'button_text' => 'Pilih Paket Studio',
                'button_style' => 'bg-stone-900 hover:bg-black',
                'card_style' => 'bg-white border border-stone-300',
                'is_popular' => false,
                'is_active' => true,
                'sort_order' => 3,
            ],
        ];

        foreach ($plans as $plan) {
            SubscriptionPlan::updateOrCreate(
                ['title' => $plan['title']],
                $plan
            );
        }
    }
}
