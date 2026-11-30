import type * as THREE from 'three'
import type { CampusBlockId } from '../constants/campusBlocks'
import { getCampusRoomById, getCampusRoomsCatalogSync } from './campusRoomsCatalog'

/** Extrai o nível a partir do nome do objeto GLB (`A0 — …`, `A2_—_…`). */
export function parseGlbFloorLevel(objectName: string, blockId: CampusBlockId): number | null {
  if (!objectName) return null
  const compact = objectName.replace(/_/g, ' ').trim()
  const match = compact.match(new RegExp(`^${blockId}(\\d+)\\b`, 'i'))
  if (!match) return null
  return Number(match[1])
}

/** Marca `userData.floorLevel` nos nós do bloco. Retorna níveis encontrados. */
export function tagBlockFloorLevels(root: THREE.Object3D, blockId: CampusBlockId): number[] {
  const levels = new Set<number>()

  root.traverse((object) => {
    if (!object.name) return
    const level = parseGlbFloorLevel(object.name, blockId)
    if (level === null) return
    object.userData.floorLevel = level
    levels.add(level)
  })

  return [...levels].sort((a, b) => a - b)
}

/** Mostra só o andar escolhido; nós sem nível (escadas etc.) ficam visíveis. */
export function applyBlockFloorVisibility(root: THREE.Object3D, level: number) {
  root.traverse((object) => {
    if (typeof object.userData.floorLevel !== 'number') return
    object.visible = object.userData.floorLevel === level
  })
}

export function listCatalogFloorsForBlock(blockId: CampusBlockId): number[] {
  const rooms = getCampusRoomsCatalogSync()?.rooms ?? []
  const levels = new Set<number>()
  for (const room of rooms) {
    if (room.blockId === blockId) levels.add(room.level)
  }
  return [...levels].sort((a, b) => a - b)
}

export function resolveRoomFloorLevel(campusRoomId?: string | null): number | null {
  if (!campusRoomId) return null
  const room = getCampusRoomById(campusRoomId)
  return room ? room.level : null
}

/** Infere andar pela altura Y do pino (dm), usando as salas do catálogo do bloco. */
export function resolveFloorLevelFromPosition(
  blockId: CampusBlockId,
  position?: { x: number; y: number; z: number } | null,
): number | null {
  if (!position) return null
  const rooms = getCampusRoomsCatalogSync()?.rooms.filter((room) => room.blockId === blockId) ?? []
  if (rooms.length === 0) return null

  const byLevel = new Map<number, number>()
  for (const room of rooms) {
    if (!byLevel.has(room.level)) byLevel.set(room.level, room.position.y)
  }

  let bestLevel: number | null = null
  let bestDelta = Number.POSITIVE_INFINITY
  for (const [level, y] of byLevel) {
    const delta = Math.abs(y - position.y)
    if (delta < bestDelta) {
      bestDelta = delta
      bestLevel = level
    }
  }
  return bestLevel
}

export function defaultFloorForBlock(floors: number[]): number {
  if (floors.includes(0)) return 0
  return floors[0] ?? 0
}
