<?php

namespace App\Support;

use Illuminate\Support\Str;
use Ramsey\Uuid\Uuid;

/**
 * Deterministic UUIDv5 for Hub Laravel entities that Mobile addresses as UUID targets.
 * Keeps relacionamento_id stable across uploads without dual databases sharing PKs.
 */
final class HubRelationshipUuid
{
    private const NAMESPACE = '6ba7b810-9dad-11d1-80b4-00c04fd430c8'; // URL namespace

    public static function for(string $tipo, int|string $localId): string
    {
        $name = 'senai-hub/'.$tipo.'/'.$localId;

        if (class_exists(Uuid::class)) {
            return Uuid::uuid5(self::NAMESPACE, $name)->toString();
        }

        // Fallback when ramsey/uuid is unavailable: stable SHA-1 shaped as UUID v5 bits.
        $hash = sha1(hex2bin(str_replace('-', '', self::NAMESPACE)).$name);
        $timeHi = hexdec(substr($hash, 12, 4)) & 0x0fff;
        $timeHi |= 0x5000;
        $clockSeq = hexdec(substr($hash, 16, 4)) & 0x3fff;
        $clockSeq |= 0x8000;

        return sprintf(
            '%08s-%04s-%04x-%04x-%12s',
            substr($hash, 0, 8),
            substr($hash, 8, 4),
            $timeHi,
            $clockSeq,
            substr($hash, 20, 12),
        );
    }

    public static function isUuid(string $value): bool
    {
        return (bool) preg_match(
            '/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i',
            $value,
        );
    }

    public static function ensure(string $value, string $tipo, int|string $localId): string
    {
        return self::isUuid($value) ? Str::lower($value) : self::for($tipo, $localId);
    }
}
