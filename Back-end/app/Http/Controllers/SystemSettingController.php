<?php

namespace App\Http\Controllers;

use App\Models\SystemSetting;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SystemSettingController extends Controller
{
    private const DEFAULTS = [
        'platform_name'          => 'Maccalos',
        'support_email'          => 'support@maccalos.com',
        'max_mentees_per_mentor' => '10',
        'allow_registration'     => '1',
    ];

    /**
     * GET /api/admin/settings
     */
    public function index(): JsonResponse
    {
        $rows = SystemSetting::whereNull('workspace_id')->pluck('value', 'key')->toArray();
        $merged = array_merge(self::DEFAULTS, $rows);

        return response()->json([
            'status' => 'success',
            'data'   => [
                'platform_name'          => $merged['platform_name'],
                'support_email'          => $merged['support_email'],
                'max_mentees_per_mentor' => (int) $merged['max_mentees_per_mentor'],
                'allow_registration'     => filter_var($merged['allow_registration'], FILTER_VALIDATE_BOOLEAN),
            ],
        ]);
    }

    /**
     * PUT /api/admin/settings
     */
    public function update(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'platform_name'          => 'required|string|max:120',
            'support_email'          => 'required|email|max:150',
            'max_mentees_per_mentor' => 'required|integer|min:1|max:500',
            'allow_registration'     => 'required|boolean',
        ]);

        foreach ($validated as $key => $val) {
            SystemSetting::updateOrCreate(
                ['workspace_id' => null, 'key' => $key],
                ['value' => is_bool($val) ? ($val ? '1' : '0') : (string) $val]
            );
        }

        return response()->json([
            'status'  => 'success',
            'message' => 'Konfigurasi sistem berhasil disimpan ke database.',
            'data'    => $validated,
        ]);
    }
}
