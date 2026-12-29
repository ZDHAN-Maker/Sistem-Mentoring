<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SystemSetting extends Model
{
    protected $fillable = [
        'workspace_id',
        'key',
        'value',
    ];

    public static function registrationAllowed(): bool
    {
        $value = static::whereNull('workspace_id')->where('key', 'allow_registration')->value('value');

        return $value === null || filter_var($value, FILTER_VALIDATE_BOOLEAN);
    }
}
