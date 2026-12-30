<?php

namespace App\Exceptions;

use Illuminate\Http\JsonResponse;

/**
 * Workspace tujuan belum atau tidak lagi memiliki paket aktif, jadi tidak bisa menerima mentee.
 */
class WorkspaceInactiveException extends QuotaExceededException
{
    public function __construct(string $planCode)
    {
        parent::__construct(
            'subscription',
            0,
            0,
            $planCode,
            'Workspace mentor ini sedang tidak memiliki paket aktif, jadi belum bisa menerima mentee baru. Hubungi mentor Anda.'
        );
    }

    public function toResponse(): JsonResponse
    {
        return response()->json([
            'status'  => 'payment_required',
            'code'    => 'WORKSPACE_INACTIVE',
            'message' => $this->getMessage(),
        ], 402);
    }
}
