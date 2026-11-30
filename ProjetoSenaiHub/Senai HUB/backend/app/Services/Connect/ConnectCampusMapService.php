<?php

namespace App\Services\Connect;

use App\Models\Connect\ConnectStudentLocation;
use App\Models\User;
use App\Support\CampusRooms;
use App\Support\UserAccessScope;

class ConnectCampusMapService
{
    private const BLOCK_IDS = ['A', 'B', 'C', 'D'];

    /**
     * @return list<array{id: string, name: string, role: string, block_id: string, room: string, detail: string, position?: array{x: float, y: float, z: float}}>
     */
    public function peopleForUser(User $user, bool $includeDemoExtras = false): array
    {
        $people = [];
        $seen = [];
        $catalogRooms = CampusRooms::all();
        $roomIds = array_values(array_filter(array_map(
            static fn (array $room): string => (string) ($room['id'] ?? ''),
            $catalogRooms,
        )));

        $scopedStudentIds = UserAccessScope::connectStudentQuery($user)->select('id');

        $locations = ConnectStudentLocation::query()
            ->whereIn('connect_student_id', $scopedStudentIds)
            ->whereIn('status', ['inside', 'online'])
            ->with(['student.connectClass'])
            ->orderByDesc('last_seen_at')
            ->limit(200)
            ->get();

        foreach ($locations as $location) {
            $student = $location->student;
            $name = trim((string) ($student?->full_name ?? ''));
            if ($name === '') {
                continue;
            }

            $seed = "student-{$location->connect_student_id}";
            if (isset($seen[$seed])) {
                continue;
            }
            $seen[$seed] = true;

            $roomId = $this->pickRoomId($seed, $roomIds);
            $room = CampusRooms::find($roomId);

            $people[] = $this->personPayload(
                id: $seed,
                name: $name,
                role: 'aluno',
                blockId: (string) ($room['block_id'] ?? $this->assignBlockFromSeed($seed)),
                room: (string) ($room['label'] ?? ''),
                detail: $student?->connectClass?->name ?? 'Turma em aula',
                campusRoomId: $roomId,
            );
        }

        $teacherQuery = UserAccessScope::connectTeacherQuery($user);
        $teachers = $teacherQuery
            ->where('status', 'active')
            ->orderBy('full_name')
            ->limit(100)
            ->get();

        foreach ($teachers as $teacher) {
            $seed = "teacher-{$teacher->id}";
            if (isset($seen[$seed])) {
                continue;
            }
            $seen[$seed] = true;

            $roomId = $this->pickRoomId($seed, $roomIds);
            $room = CampusRooms::find($roomId);

            $people[] = $this->personPayload(
                id: $seed,
                name: $teacher->full_name,
                role: 'professor',
                blockId: (string) ($room['block_id'] ?? $this->assignBlockFromSeed($seed)),
                room: (string) ($room['label'] ?? ''),
                detail: $teacher->specialty ?? 'Docente',
                campusRoomId: $roomId,
            );
        }

        if ($includeDemoExtras) {
            $people = array_merge($people, $this->demoStaff());

            if (! collect($people)->contains(fn (array $p) => $p['role'] === 'aluno')) {
                $people = array_merge($people, $this->demoStudents());
            }
        }

        return $people;
    }

    /**
     * @return list<array{id: string, name: string, role: string, block_id: string, room: string, detail: string, position: array{x: float, y: float, z: float}}>
     */
    private function demoStaff(): array
    {
        $samples = [
            ['staff-0-Carla Mendes', 'Carla Mendes', 'funcionario', 'B-0-11', 'Secretaria'],
            ['staff-1-Roberto Lima', 'Roberto Lima', 'funcionario', 'A-0-11', 'Manutencao'],
            ['staff-2-Fernanda Souza', 'Fernanda Souza', 'funcionario', 'C-0-11', 'TI'],
            ['staff-3-Paulo Henrique', 'Paulo Henrique', 'funcionario', 'D-0-11', 'Administrativo'],
            ['staff-4-Juliana Costa', 'Juliana Costa', 'funcionario', 'B-0-12', 'Apoio academico'],
        ];

        return array_map(function (array $row) {
            $room = CampusRooms::find($row[3]);

            return $this->personPayload(
                $row[0],
                $row[1],
                $row[2],
                (string) ($room['block_id'] ?? substr($row[3], 0, 1)),
                (string) ($room['label'] ?? $row[3]),
                $row[4],
                $row[3],
            );
        }, $samples);
    }

    /**
     * @return list<array{id: string, name: string, role: string, block_id: string, room: string, detail: string, position: array{x: float, y: float, z: float}}>
     */
    private function demoStudents(): array
    {
        $samples = [
            ['demo-aluno-1', 'Joao Silva', 'aluno', 'A-0-11', 'Turma DEV-2024'],
            ['demo-aluno-2', 'Maria Oliveira', 'aluno', 'C-0-11', 'Turma REDES-2024'],
            ['demo-aluno-3', 'Pedro Santos', 'aluno', 'B-0-11', 'Turma AUTO-2024'],
        ];

        return array_map(function (array $row) {
            $room = CampusRooms::find($row[3]);

            return $this->personPayload(
                $row[0],
                $row[1],
                $row[2],
                (string) ($room['block_id'] ?? substr($row[3], 0, 1)),
                (string) ($room['label'] ?? $row[3]),
                $row[4],
                $row[3],
            );
        }, $samples);
    }

    /**
     * @return array{id: string, name: string, role: string, block_id: string, room: string, detail: string, position: array{x: float, y: float, z: float}}
     */
    private function personPayload(
        string $id,
        string $name,
        string $role,
        string $blockId,
        string $room,
        string $detail,
        ?string $campusRoomId = null,
    ): array {
        return [
            'id' => $id,
            'name' => $name,
            'role' => $role,
            'block_id' => $blockId,
            'room' => $room,
            'detail' => $detail,
            'position' => $this->resolveRoomPosition($blockId, $room, $campusRoomId),
        ];
    }

    /**
     * @return array{x: float, y: float, z: float}
     */
    private function resolveRoomPosition(string $blockId, string $room, ?string $campusRoomId = null): array
    {
        if ($campusRoomId) {
            $position = CampusRooms::position($campusRoomId);
            if ($position) {
                return $position;
            }
        }

        foreach (CampusRooms::all() as $entry) {
            $matchesId = ($entry['id'] ?? null) === $campusRoomId;
            $matchesBlockRoom = ($entry['block_id'] ?? '') === $blockId
                && (
                    ($entry['label'] ?? '') === $room
                    || ($entry['name'] ?? '') === $room
                    || (string) ($entry['code'] ?? '') === $room
                    || ($entry['room'] ?? '') === $room
                );

            if ($matchesId || $matchesBlockRoom) {
                $position = $entry['position'] ?? null;
                if (is_array($position)) {
                    return [
                        'x' => (float) ($position['x'] ?? 0),
                        'y' => (float) ($position['y'] ?? 2),
                        'z' => (float) ($position['z'] ?? 0),
                    ];
                }
            }
        }

        return $this->derivePositionFromBlock($blockId, $room);
    }

    /**
     * @return array{x: float, y: float, z: float}
     */
    private function derivePositionFromBlock(string $blockId, string $room): array
    {
        $base = ['x' => 0.0, 'y' => 2.0, 'z' => 0.0];

        foreach (config('hub.campus_blocks', []) as $block) {
            if (($block['id'] ?? '') === $blockId && is_array($block['position'] ?? null)) {
                $base = [
                    'x' => (float) ($block['position']['x'] ?? 0),
                    'y' => (float) ($block['position']['y'] ?? 2),
                    'z' => (float) ($block['position']['z'] ?? 0),
                ];
                break;
            }
        }

        $hash = $this->hashSeed($blockId.$room);

        return [
            'x' => $base['x'] + (($hash % 17) - 8) * 0.85,
            'y' => $base['y'] + (($hash >> 3) % 4) * 1.2,
            'z' => $base['z'] + ((($hash >> 5) % 17) - 8) * 0.85,
        ];
    }

    private function assignBlockFromSeed(string $seed): string
    {
        $hash = $this->hashSeed($seed);

        return self::BLOCK_IDS[$hash % count(self::BLOCK_IDS)];
    }

    /**
     * @param  list<string>  $roomIds
     */
    private function pickRoomId(string $seed, array $roomIds): ?string
    {
        if ($roomIds === []) {
            return null;
        }

        $hash = $this->hashSeed($seed);

        return $roomIds[$hash % count($roomIds)];
    }

    private function hashSeed(string $value): int
    {
        $hash = 0;
        $length = strlen($value);

        for ($i = 0; $i < $length; $i++) {
            $hash = (($hash << 5) - $hash + ord($value[$i])) & 0xFFFFFFFF;
            if ($hash > 0x7FFFFFFF) {
                $hash -= 0x100000000;
            }
        }

        return abs($hash);
    }
}
