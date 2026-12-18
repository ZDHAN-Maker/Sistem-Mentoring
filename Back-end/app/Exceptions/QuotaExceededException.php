<?php

namespace App\Exceptions;

use Exception;
use Illuminate\Http\JsonResponse;

class QuotaExceededException extends Exception
{
    public function __construct(
        public string $resource,
        public int $used,
        public int|string|null $limit,
        public string $planCode,
        string $message
    ) {
        parent::__construct($message, 403);
    }

    public function toResponse(): JsonResponse
    {
        return response()->json([
            'status'   => 'error',
            'code'     => 'QUOTA_EXCEEDED',
            'resource' => $this->resource,
            'used'     => $this->used,
            'limit'    => $this->limit,
            'plan'     => $this->planCode,
            'message'  => $this->getMessage(),
        ], 403);
    }
}
