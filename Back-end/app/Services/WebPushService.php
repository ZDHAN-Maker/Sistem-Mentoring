<?php

namespace App\Services;

use App\Models\PushSubscription;
use App\Models\User;
use Minishlink\WebPush\WebPush;
use Minishlink\WebPush\Subscription;
use Illuminate\Support\Facades\Log;

class WebPushService
{
    protected string $publicKey;
    protected string $privateKey;
    protected string $subject;

    public function __construct()
    {
        $this->publicKey  = (string) config('services.webpush.public_key', '');
        $this->privateKey = (string) config('services.webpush.private_key', '');
        $this->subject    = (string) config('services.webpush.subject', 'mailto:support@maccalos.com');
    }

    public function isConfigured(): bool
    {
        return $this->publicKey !== '' && $this->privateKey !== '';
    }

    public function getPublicKey(): string
    {
        return $this->publicKey;
    }

    /**
     * Mengirimkan notifikasi push VAPID langsung ke browser perangkat user
     */
    public function sendToUser(User $user, string $title, string $message, array $options = []): int
    {
        if (empty($this->publicKey) || empty($this->privateKey)) {
            return 0;
        }

        $subscriptions = PushSubscription::where('user_id', $user->id)->get();

        if ($subscriptions->isEmpty()) {
            return 0;
        }

        $auth = [
            'VAPID' => [
                'subject'    => $this->subject,
                'publicKey'  => $this->publicKey,
                'privateKey' => $this->privateKey,
            ],
        ];

        try {
            $webPush = new WebPush($auth);
            $webPush->setDefaultOptions([
                'TTL' => 86400,
                'urgency' => 'high',
            ]);

            $payload = json_encode([
                'title' => $title,
                'body'  => $message,
                'icon'  => '/assets/maccalos-logo.svg',
                'badge' => '/assets/maccalos-logo.svg',
                'data'  => [
                    'url'  => $options['url'] ?? '/login',
                    'type' => $options['type'] ?? 'system',
                    'time' => now()->toIso8601String(),
                ],
            ]);

            foreach ($subscriptions as $sub) {
                if (empty($sub->endpoint)) continue;

                $webPushSub = Subscription::create([
                    'endpoint'        => $sub->endpoint,
                    'publicKey'       => $sub->public_key,
                    'authToken'       => $sub->auth_token,
                    'contentEncoding' => $sub->content_encoding ?? 'aesgcm',
                ]);

                $webPush->queueNotification($webPushSub, $payload);
            }

            $successCount = 0;
            foreach ($webPush->flush() as $report) {
                $endpoint = $report->getRequest()->getUri()->__toString();

                if ($report->isSuccess()) {
                    $successCount++;
                } else {
                    Log::warning("Gagal mengirim Push Notifikasi ke: {$endpoint}. Alasan: {$report->getReason()}");

                    if ($report->isSubscriptionExpired()) {
                        PushSubscription::where('endpoint', $endpoint)->delete();
                    }
                }
            }

            return $successCount;
        } catch (\Exception $e) {
            Log::error("WebPush Exception: " . $e->getMessage());
            return 0;
        }
    }
}
