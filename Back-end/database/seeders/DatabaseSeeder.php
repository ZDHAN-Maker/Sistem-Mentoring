<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\User;
use App\Models\Role;
use App\Services\QuotaService;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $this->call(RoleSeeder::class);
        $this->call(SubscriptionPlanSeeder::class);

        // Akun demo memakai kata sandi yang diketahui umum, jadi tidak boleh ada di production.
        // Admin pertama dibuat dengan: php artisan maccalos:create-admin email@domain.com
        if (app()->environment('production')) {
            return;
        }

        $adminRole  = Role::where('name', 'Admin')->first();
        $mentorRole = Role::where('name', 'Mentor')->first();
        $menteeRole = Role::where('name', 'Mentee')->first();

        $admin = User::updateOrCreate(
            ['email' => 'admin@example.com'], 
            [
                'name'      => 'Admin User',
                'password'  => Hash::make('password'),
                'is_active' => true, 
            ]
        );
        if ($adminRole) {
            $admin->roles()->syncWithoutDetaching([$adminRole->id]);
        }

        $mentor = User::updateOrCreate(
            ['email' => 'mentor@example.com'],
            [
                'name'      => 'Mentor User',
                'password'  => Hash::make('password'),
                'is_active' => true,
            ]
        );
        if ($mentorRole) {
            $mentor->roles()->syncWithoutDetaching([$mentorRole->id]);
        }
        // Akun demo langsung memakai paket aktif tanpa pembayaran
        app(QuotaService::class)->provisionWorkspaceForMentor($mentor, 'starter', 'yearly');

        $mentee = User::updateOrCreate(
            ['email' => 'mentee@example.com'],
            [
                'name'      => 'Mentee User',
                'password'  => Hash::make('password'),
                'is_active' => true,
            ]
        );
        if ($menteeRole) {
            $mentee->roles()->syncWithoutDetaching([$menteeRole->id]);
        }

        $this->call(CertificateAndChatSeeder::class);
    }
}