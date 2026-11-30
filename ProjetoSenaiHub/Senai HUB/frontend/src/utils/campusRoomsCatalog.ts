import type { CampusBlockId } from '../constants/campusBlocks'
import type { CampusRoom, CampusRoomsCatalog } from '../types/campusRooms'
import type { CampusWorldPosition } from '../types/campusPeople'

const catalogUrl = `${import.meta.env.BASE_URL}data/campus-rooms.json`

let catalogPromise: Promise<CampusRoomsCatalog> | null = null
let catalogCache: CampusRoomsCatalog | null = null
let roomsById: Map<string, CampusRoom> | null = null

function indexRooms(catalog: CampusRoomsCatalog) {
  roomsById = new Map(catalog.rooms.map((room) => [room.id, room]))
}

export async function loadCampusRoomsCatalog(): Promise<CampusRoomsCatalog> {
  if (catalogCache) return catalogCache
  if (catalogPromise) return catalogPromise

  catalogPromise = (async () => {
    const response = await fetch(catalogUrl)
    if (!response.ok) {
      throw new Error(`Failed to load campus rooms catalog (${response.status})`)
    }
    const data = (await response.json()) as CampusRoomsCatalog
    catalogCache = data
    indexRooms(data)
    return data
  })().catch((error) => {
    catalogPromise = null
    throw error
  })

  return catalogPromise
}

export function getCampusRoomsCatalogSync(): CampusRoomsCatalog | null {
  return catalogCache
}

export function getCampusRoomById(id: string | null | undefined): CampusRoom | undefined {
  if (!id || !roomsById) return undefined
  return roomsById.get(id)
}

export function listCampusRoomsForBlock(blockId: CampusBlockId | ''): CampusRoom[] {
  const rooms = catalogCache?.rooms ?? []
  if (!blockId) return rooms
  return rooms.filter((room) => room.blockId === blockId)
}

export function resolveCampusRoomPosition(
  campusRoomId?: string | null,
  fallbackBlockId?: CampusBlockId | null,
): CampusWorldPosition | undefined {
  if (campusRoomId) {
    const room = getCampusRoomById(campusRoomId)
    if (room?.position) return room.position
  }

  if (!fallbackBlockId || !catalogCache) return undefined
  const first = catalogCache.rooms.find((room) => room.blockId === fallbackBlockId)
  return first?.position
}

/** Mirror label for legacy room/block string columns. */
export function campusRoomMirrorFields(room: CampusRoom | undefined): { block: string; room: string } {
  if (!room) return { block: '', room: '' }
  return { block: room.blockId, room: room.label }
}
