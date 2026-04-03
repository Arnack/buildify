<?php

namespace App\Enums\Partner;

enum Level: int
{
    case Manager = 1;
    case Partner = 2;

    public function label(): string
    {
        return match($this) {
            self::Manager => 'Manager',
            self::Partner => 'Partner',
        };
    }

    public function canViewPartnerStats(): bool
    {
        return $this === self::Manager;
    }
}

