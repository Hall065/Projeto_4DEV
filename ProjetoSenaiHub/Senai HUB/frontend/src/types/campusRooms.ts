import type { CampusBlockId } from '../constants/campusBlocks'
import type { CampusWorldPosition } from './campusPeople'

export interface CampusRoom {
  id: string
  blockId: CampusBlockId
  level: number
  code: number
  name: string
  type: string
  label: string
  glbObjectName: string
  position: CampusWorldPosition
}

export interface CampusRoomsCatalog {
  generatedAt: string
  source: string
  units: string
  pinClearanceDm: number
  count: number
  rooms: CampusRoom[]
}
