import catalog from '../../assets/data/campus-rooms.json';
import type { CampusBlockId } from '@/constants/campusBlocks';
import type { CampusRoom, CampusRoomsCatalog } from '@/types/campusRooms';

const rooms = catalog as CampusRoomsCatalog;
const byId = new Map(rooms.rooms.map((room) => [room.id, room]));

export function getCampusRoomsCatalogSync(): CampusRoomsCatalog {
  return rooms;
}

export function getCampusRoomById(id?: string | null): CampusRoom | undefined {
  return id ? byId.get(id) : undefined;
}

export function listCampusRoomsForBlock(blockId?: CampusBlockId | ''): CampusRoom[] {
  return blockId ? rooms.rooms.filter((room) => room.blockId === blockId) : rooms.rooms;
}

function normalize(value: string) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
}

/** Legacy labels resolve only when unique, so identical room names never pick an arbitrary floor. */
export function resolveCampusRoom(id?: string | null, block?: string | null, label?: string | null) {
  const exact = getCampusRoomById(id) ?? getCampusRoomById(label);
  if (exact) return exact;
  if (!label || !block) return undefined;
  const blockId = block.trim().toUpperCase().replace(/^BLOCO[\s_-]*/, '');
  const matches = rooms.rooms.filter((room) => room.blockId === blockId &&
    [room.label, room.name, String(room.code)].some((value) => normalize(value) === normalize(label)));
  return matches.length === 1 ? matches[0] : undefined;
}

export function campusRoomFormFields(id: string) {
  const room = getCampusRoomById(id);
  if (!room) throw new Error('Selecione uma sala válida do campus.');
  // Existing text columns preserve the stable ID without requiring a remote migration.
  return { sala_texto: room.id, bloco_texto: room.blockId, sala_id: null, bloco_id: null };
}
