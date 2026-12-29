<?php

namespace App\Support;

class PerPage
{
    public const MAX = 200;

    public static function from(array $filters, int $default = 15): int
    {
        return max(1, min(self::MAX, (int) ($filters['per_page'] ?? $default)));
    }
}
