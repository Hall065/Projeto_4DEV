<?php

namespace Tests\Unit\Media;

use App\Support\HubRelationshipUuid;
use PHPUnit\Framework\TestCase;

class HubRelationshipUuidTest extends TestCase
{
    public function test_deterministic_uuid_for_same_entity(): void
    {
        $first = HubRelationshipUuid::for('chamado', 42);
        $second = HubRelationshipUuid::for('chamado', 42);

        $this->assertSame($first, $second);
        $this->assertTrue(HubRelationshipUuid::isUuid($first));
    }

    public function test_different_entities_produce_different_uuids(): void
    {
        $ticket = HubRelationshipUuid::for('chamado', 1);
        $contract = HubRelationshipUuid::for('contrato', 1);

        $this->assertNotSame($ticket, $contract);
    }
}
