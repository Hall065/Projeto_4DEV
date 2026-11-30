<?php

namespace App\Support;

use Illuminate\Validation\Rule;

final class CampusRooms
{
    /**
     * @return list<array<string, mixed>>
     */
    public static function all(): array
    {
        /** @var list<array<string, mixed>> $rooms */
        $rooms = config('hub.campus_rooms', []);

        return is_array($rooms) ? $rooms : [];
    }

    /**
     * @return list<string>
     */
    public static function ids(): array
    {
        return array_values(array_filter(array_map(
            static fn (array $room): string => (string) ($room['id'] ?? ''),
            self::all(),
        )));
    }

    /**
     * @return array<string, mixed>|null
     */
    public static function find(?string $id): ?array
    {
        if ($id === null || $id === '') {
            return null;
        }

        foreach (self::all() as $room) {
            if (($room['id'] ?? null) === $id) {
                return $room;
            }
        }

        return null;
    }

    /**
     * @return array{x: float, y: float, z: float}|null
     */
    public static function position(?string $id): ?array
    {
        $room = self::find($id);
        $position = $room['position'] ?? null;
        if (! is_array($position)) {
            return null;
        }

        return [
            'x' => (float) ($position['x'] ?? 0),
            'y' => (float) ($position['y'] ?? 2),
            'z' => (float) ($position['z'] ?? 0),
        ];
    }

    /**
     * @return array{block: string, room: string}
     */
    public static function mirrorFields(?string $id): array
    {
        $room = self::find($id);
        if (! $room) {
            return ['block' => '', 'room' => ''];
        }

        return [
            'block' => (string) ($room['block_id'] ?? ''),
            'room' => (string) ($room['label'] ?? $room['name'] ?? ''),
        ];
    }

    /**
     * @param  array<string, mixed>  $payload
     * @return array<string, mixed>
     */
    public static function applyToPayload(array $payload): array
    {
        if (! array_key_exists('campus_room_id', $payload)) {
            return $payload;
        }

        $id = $payload['campus_room_id'];
        if ($id === null || $id === '') {
            $payload['campus_room_id'] = null;

            return $payload;
        }

        $mirror = self::mirrorFields((string) $id);
        if ($mirror['block'] !== '') {
            $payload['block'] = $mirror['block'];
        }
        if ($mirror['room'] !== '') {
            $payload['room'] = $mirror['room'];
        }

        return $payload;
    }

    /**
     * Laravel validation rule for campus_room_id.
     *
     * @return list<\Illuminate\Contracts\Validation\ValidationRule|string>
     */
    public static function validationRule(bool $required = false): array
    {
        $ids = self::ids();

        return [
            $required ? 'required' : 'nullable',
            'string',
            'max:32',
            Rule::in($ids),
        ];
    }
}
