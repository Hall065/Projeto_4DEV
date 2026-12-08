<?php

namespace App\Support;

/**
 * Quando DB_SHARED_UUID_KEYS=true (pgsql + views Mobile), a PK é UUID textual.
 */
trait UsesSharedUuidKeys
{
    public function getIncrementing(): bool
    {
        return ! (bool) config('hub.shared_uuid_keys', false);
    }

    public function getKeyType(): string
    {
        return config('hub.shared_uuid_keys', false) ? 'string' : 'int';
    }
}
