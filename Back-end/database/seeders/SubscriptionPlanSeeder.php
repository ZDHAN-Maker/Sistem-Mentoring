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
                'max_mentees' => 15,
                'max_mentors' => 1,
                'max_classes' => 2,
                'max_questions' => 40,
                'max_exams' => 3,
                'max_storage_mb' => 250,
                'max_file_size_mb' => 5,
                'max_live_participants' => 2,
                'max_live_duration_minutes' => 45,
                'max_concurrent_live_rooms' => 1,
                'period' => 'bulan',
                'icon' => '📦',
                'features' => [
                    ['text' => 'Hingga 15 mentee aktif & 2 kelas mentoring', 'available' => true],
                    ['text' => '1 akun mentor dengan Portal Mentor & Mentee', 'available' => true],
                    ['text' => 'Storage dokumen 250 MB (maks. 5 MB/file) & video via link embed', 'available' => true],
                    ['text' => 'Bank Soal & Ujian CBT (Maks. 40 soal & 3 paket ujian)', 'available' => true],
                    ['text' => 'Maccalos Live 1-on-1 (Maks. 2 peserta, 45 mnt/sesi)', 'available' => true],
                    ['text' => 'Penugasan proyek, skor, review feedback & chat kelas dasar', 'available' => true],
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
                'max_mentees' => 75,
                'max_mentors' => 1,
                'max_classes' => 15,
                'max_questions' => 300,
                'max_exams' => 20,
                'max_storage_mb' => 1024,
                'max_file_size_mb' => 10,
                'max_live_participants' => 6,
                'max_live_duration_minutes' => 180,
                'max_concurrent_live_rooms' => 1,
                'period' => 'bulan',
                'icon' => '👑',
                'features' => [
                    ['text' => 'Hingga 75 mentee aktif & 15 kelas mentoring', 'available' => true],
                    ['text' => 'Bank Soal & Ujian CBT hingga 300 soal & 20 paket ujian', 'available' => true],
                    ['text' => 'Maccalos Live Grup Kecil (Maks. 6 peserta, 180 mnt, rekam lokal)', 'available' => true],
                    ['text' => 'Storage dokumen 1 GB (maks. 10 MB/file) & video via link embed', 'available' => true],
                    ['text' => 'Kalender Sesi 1-on-1 lengkap dengan catatan notulensi', 'available' => true],
                    ['text' => 'Export Laporan Progres mentee ke PDF & Excel + Web Push', 'available' => true],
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
                'max_mentees' => 250,
                'max_mentors' => 5,
                'max_classes' => 50,
                'max_questions' => 1500,
                'max_exams' => 100,
                'max_storage_mb' => 4096,
                'max_file_size_mb' => 15,
                'max_live_participants' => 8,
                'max_live_duration_minutes' => 240,
                'max_concurrent_live_rooms' => 3,
                'period' => 'bulan',
                'icon' => '💎',
                'features' => [
                    ['text' => 'Hingga 250 mentee aktif & 50 kelas mentoring', 'available' => true],
                    ['text' => 'Hingga 5 akun mentor dalam satu workspace terpadu', 'available' => true],
                    ['text' => 'Bank Soal & Ujian CBT hingga 1.500 soal & 100 paket ujian', 'available' => true],
                    ['text' => 'Maccalos Live Multi-Room (Maks. 8 peserta, 3 room aktif bersamaan)', 'available' => true],
                    ['text' => 'Storage dokumen 4 GB (maks. 15 MB/file) & video via link embed', 'available' => true],
                    ['text' => 'Panel Admin Penuh: Pairing, Broadcast Web Push & Export Massal', 'available' => true],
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
