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
                'code' => 'starter',
                'title' => 'Starter',
                'price' => 'Rp 50.000 / bulan',
                'numeric_price' => 50000,
                'max_mentees' => 10,
                'max_mentors' => 1,
                'max_classes' => 2,
                'max_questions' => 30,
                'max_exams' => 3,
                'period' => 'bulan',
                'icon' => '📦',
                'features' => [
                    ['text' => 'Hingga 10 mentee aktif & 2 kelas mentoring', 'available' => true],
                    ['text' => '1 akun mentor dengan Portal Mentor & Mentee', 'available' => true],
                    ['text' => 'Upload materi belajar & progress tracker otomatis', 'available' => true],
                    ['text' => 'Bank Soal & Ujian Online (Maks. 30 soal & 3 ujian)', 'available' => true],
                    ['text' => 'Sistem penugasan proyek, skor & review feedback', 'available' => true],
                    ['text' => 'Chat diskusi dasar di dalam kelas', 'available' => true],
                ],
                'feature_flags' => [
                    'schedule_1on1'  => false,
                    'export_reports' => false,
                    'broadcast_push' => false,
                    'admin_panel'    => false,
                    'custom_profile' => false,
                ],
                'button_text' => 'Pilih Paket Starter',
                'button_style' => 'bg-stone-800 hover:bg-stone-900',
                'card_style' => 'bg-white border border-stone-200',
                'is_popular' => false,
                'is_active' => true,
                'sort_order' => 1,
            ],
            [
                'code' => 'pro',
                'title' => 'Pro',
                'price' => 'Rp 99.000 / bulan',
                'numeric_price' => 99000,
                'max_mentees' => 100,
                'max_mentors' => 1,
                'max_classes' => null,
                'max_questions' => null,
                'max_exams' => null,
                'period' => 'bulan',
                'icon' => '👑',
                'features' => [
                    ['text' => 'Hingga 100 mentee aktif & Unlimited kelas mentoring', 'available' => true],
                    ['text' => 'Unlimited Bank Soal & Ujian Online (PG, B/S & Esai)', 'available' => true],
                    ['text' => 'Link Profil & Katalog Publik (maccalos.id/nama-anda)', 'available' => true],
                    ['text' => 'Kalender Sesi 1-on-1 lengkap dengan catatan notulensi', 'available' => true],
                    ['text' => 'Export Laporan Progres mentee ke PDF & Excel', 'available' => true],
                    ['text' => 'Notifikasi Web Push otomatis untuk jadwal & tugas', 'available' => true],
                    ['text' => '0% Potongan Komisi dari biaya mentoring Anda', 'available' => true],
                ],
                'feature_flags' => [
                    'schedule_1on1'  => true,
                    'export_reports' => true,
                    'broadcast_push' => false,
                    'admin_panel'    => false,
                    'custom_profile' => true,
                ],
                'button_text' => 'Pilih Paket Pro',
                'button_style' => 'bg-[#b38867] hover:bg-[#9c7253]',
                'card_style' => 'bg-white border-2 border-[#b38867] shadow-xl',
                'is_popular' => true,
                'is_active' => true,
                'sort_order' => 2,
            ],
            [
                'code' => 'studio',
                'title' => 'Studio',
                'price' => 'Rp 299.000 / bulan',
                'numeric_price' => 299000,
                'max_mentees' => null,
                'max_mentors' => 10,
                'max_classes' => null,
                'max_questions' => null,
                'max_exams' => null,
                'period' => 'bulan',
                'icon' => '💎',
                'features' => [
                    ['text' => 'Unlimited mentee, kelas, Bank Soal & Ujian Online', 'available' => true],
                    ['text' => 'Hingga 10 akun mentor dalam satu workspace', 'available' => true],
                    ['text' => 'Panel Admin Penuh: Pairing mentor-mentee & rekap lintas kelas', 'available' => true],
                    ['text' => 'Broadcast Pengumuman & notifikasi Web Push ke peserta', 'available' => true],
                    ['text' => 'Export Rekap Nilai Massal dalam satu klik', 'available' => true],
                    ['text' => 'Prioritas bantuan teknis & sesi onboarding', 'available' => true],
                ],
                'feature_flags' => [
                    'schedule_1on1'  => true,
                    'export_reports' => true,
                    'broadcast_push' => true,
                    'admin_panel'    => true,
                    'custom_profile' => true,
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
