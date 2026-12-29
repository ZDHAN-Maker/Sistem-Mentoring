<?php

namespace App\Jobs;

use App\Models\User;
use App\Services\WebPushService;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;

/**
 * Pengiriman web push memanggil server Google/Mozilla per perangkat, jadi dijalankan di antrean
 * supaya chat, unggah materi, dan broadcast tidak ikut menunggu.
 */
class SendWebPushJob implements ShouldQueue
{
    use Queueable;

    public int $tries = 2;
    public int $timeout = 60;

    public function __construct(
        public int $userId,
        public string $title,
        public string $message,
        public array $options = []
    ) {
        $this->afterCommit();
    }

    public function handle(WebPushService $webPush): void
    {
        $user = User::find($this->userId);
        if ($user) {
            $webPush->sendToUser($user, $this->title, $this->message, $this->options);
        }
    }
}
