<?php

return [

    'paths' => ['api/*', 'sanctum/csrf-cookie'],

    'allowed_methods' => ['*'],

    // Origin localhost hanya diizinkan di luar production
    'allowed_origins' => array_values(array_unique(array_filter(array_merge(
        [
            rtrim((string) env('FRONTEND_URL', 'http://localhost:5173'), '/'),
            rtrim((string) env('LANDING_URL', 'http://localhost:5174'), '/'),
        ],
        env('APP_ENV', 'production') === 'production' ? [] : [
            'http://localhost:5173',
            'http://127.0.0.1:5173',
            'http://localhost:5174',
            'http://127.0.0.1:5174',
            'http://localhost:8000',
            'http://localhost:8080',
            'http://127.0.0.1:8080',
        ]
    )))),

    'allowed_origins_patterns' => [],

    'allowed_headers' => ['*'],

    'exposed_headers' => [],

    // Simpan hasil preflight 24 jam agar tiap panggilan API tidak didahului permintaan OPTIONS
    'max_age' => 86400,

    'supports_credentials' => true,
];
