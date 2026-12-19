<?php

use App\Models\WorkspaceSubscription;
use App\Services\QuotaService;
use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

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
})->purpose('Downgrade otomatis langganan workspace yang telah melewati masa aktif (ends_at)');

Schedule::command('maccalos:expire-subscriptions')->daily();
