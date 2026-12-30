<?php

use App\Models\LiveRoom;
use App\Models\LiveRoomSignal;
use App\Models\Role;
use App\Models\Schedule as MentoringSchedule;
use App\Models\TwoFactorChallenge;
use App\Models\User;
use App\Models\WorkspaceSubscription;
use App\Services\NotificationService;
use App\Services\QuotaService;
use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Schedule;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules\Password;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

Artisan::command('maccalos:expire-subscriptions', function (QuotaService $quotaService) {
    $expired = WorkspaceSubscription::with(['workspace.owner', 'plan'])
        ->where('status', 'active')
        ->whereNotNull('ends_at')
        ->where('ends_at', '<', now())
        ->get();

    $count = 0;
    foreach ($expired as $sub) {
        if ($sub->workspace) {
            $quotaService->enforceSubscriptionLifecycle($sub->workspace, $sub);
            $count++;
        }
    }

    $this->info("Selesai memproses {$count} langganan kedaluwarsa.");
})->purpose('Akhiri langganan workspace yang telah melewati masa aktif (ends_at)');

Artisan::command('maccalos:close-stale-live-rooms', function () {
    $closed = LiveRoom::closeStale();
    $this->info("Menutup {$closed} ruang live yang ditinggalkan atau habis durasinya.");
})->purpose('Tutup ruang Maccalos Live yang kosong atau melewati batas durasi agar kuota room kembali tersedia');

Artisan::command('maccalos:remind-schedules', function (NotificationService $notifications) {
    $schedules = MentoringSchedule::with(['pairing.mentor', 'pairing.mentee'])
        ->where('status', 'planned')
        ->whereNull('reminder_sent_at')
        ->whereBetween('start_time', [now(), now()->addHour()])
        ->get();

    foreach ($schedules as $schedule) {
        $schedule->update(['reminder_sent_at' => now()]);
        $time = $schedule->start_time->timezone(config('app.display_timezone'))->format('H:i');
        foreach (array_filter([$schedule->pairing?->mentor, $schedule->pairing?->mentee]) as $user) {
            $notifications->sendNotification(
                $user,
                'Sesi Segera Dimulai',
                "Sesi \"{$schedule->title}\" dimulai pukul {$time} WIB.",
                'schedule_reminder',
                $schedule
            );
        }
    }

    $this->info("Mengirim pengingat untuk {$schedules->count()} sesi.");
})->purpose('Ingatkan mentor dan mentee satu jam sebelum sesi bimbingan');

Artisan::command('maccalos:prune-ephemeral', function () {
    $signals = LiveRoomSignal::where('created_at', '<', now()->subDay())->delete();
    $challenges = TwoFactorChallenge::where('expires_at', '<', now()->subDay())->delete();
    $this->info("Menghapus {$signals} sinyal WebRTC dan {$challenges} tantangan 2FA lama.");
})->purpose('Bersihkan sinyal WebRTC dan tantangan 2FA yang sudah tidak terpakai');

Artisan::command('maccalos:create-admin {email} {--name=Administrator}', function () {
    $email = Str::lower(trim((string) $this->argument('email')));
    $password = (string) $this->secret('Kata sandi admin');

    $validator = Validator::make(compact('email', 'password'), [
        'email'    => ['required', 'email', 'unique:users,email'],
        'password' => ['required', Password::defaults()],
    ]);
    if ($validator->fails()) {
        foreach ($validator->errors()->all() as $error) {
            $this->error($error);
        }

        return 1;
    }

    $admin = User::create([
        'name'      => $this->option('name'),
        'email'     => $email,
        'password'  => Hash::make($password),
        'is_active' => true,
    ]);
    $admin->roles()->attach(Role::firstOrCreate(['name' => 'Admin'])->id);
    $this->info("Admin {$email} berhasil dibuat.");

    return 0;
})->purpose('Buat akun admin pertama di server production');

Schedule::command('maccalos:expire-subscriptions')->daily();
Schedule::command('maccalos:remind-schedules')->everyFiveMinutes()->withoutOverlapping();
Schedule::command('maccalos:close-stale-live-rooms')->everyFiveMinutes()->withoutOverlapping();
Schedule::command('maccalos:prune-ephemeral')->daily();
Schedule::command('sanctum:prune-expired --hours=24')->daily();
Schedule::command('queue:prune-failed --hours=720')->daily();
