<?php

use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use App\Http\Middleware\EnsureActiveSubscription;
use App\Http\Middleware\RoleMiddleware;
use App\Http\Middleware\SecurityHeaders;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__ . '/../routes/web.php',
        api: __DIR__ . '/../routes/api.php',
        commands: __DIR__ . '/../routes/console.php',
        health: '/up',
    )
    // Listener sudah didaftarkan eksplisit di EventServiceProvider. Auto-discovery dimatikan
    // agar setiap notifikasi tidak terkirim dua kali.
    ->withEvents(discover: false)
    ->withMiddleware(function (Middleware $middleware) {
        $middleware->append(SecurityHeaders::class);

        // SDP WebRTC wajib diakhiri baris baru, dan kata sandi harus disimpan persis seperti diketik
        $middleware->trimStrings(except: ['payload.sdp', 'old_password', 'new_password', 'new_password_confirmation']);

        // Mendaftarkan alias middleware
        $middleware->alias([
            'role' => RoleMiddleware::class,
            'subscribed' => EnsureActiveSubscription::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions) {
        //
    })->create();
