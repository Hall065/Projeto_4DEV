import { useEffect, useMemo, useState } from 'react'
import { CAMPUS_BLOCKS, type CampusBlockId } from '../../constants/campusBlocks'
import { FormField, selectClass } from '../connect/ConnectShared'
import type { CampusRoom } from '../../types/campusRooms'
import {
  campusRoomMirrorFields,
  getCampusRoomById,
  listCampusRoomsForBlock,
  loadCampusRoomsCatalog,
} from '../../utils/campusRoomsCatalog'
import { CampusRoomPreview } from './CampusRoomPreview'

export interface CampusRoomPickerValue {
  campusRoomId: string
  block: CampusBlockId | ''
  room: string
}

interface CampusRoomPickerProps {
  value: CampusRoomPickerValue
  onChange: (next: CampusRoomPickerValue) => void
  blockLabel?: string
  roomLabel?: string
  required?: boolean
  disabled?: boolean
  className?: string
  /** When true, fills parent CSS grid as two cells + preview row. */
  inline?: boolean
  /** 3D room preview under the selects (default on). */
  showPreview?: boolean
  previewHeight?: string
}

function emptyValue(): CampusRoomPickerValue {
  return { campusRoomId: '', block: '', room: '' }
}

export function CampusRoomPicker({
  value,
  onChange,
  blockLabel = 'Bloco',
  roomLabel = 'Sala',
  required = false,
  disabled = false,
  className = '',
  inline = true,
  showPreview = true,
  previewHeight = '200px',
}: CampusRoomPickerProps) {
  const [ready, setReady] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    loadCampusRoomsCatalog()
      .then(() => {
        if (!cancelled) {
          setReady(true)
          setLoadError(null)
        }
      })
      .catch(() => {
        if (!cancelled) {
          setReady(false)
          setLoadError('Catálogo de salas indisponível')
        }
      })
    return () => {
      cancelled = true
    }
  }, [])

  const rooms = useMemo(() => {
    if (!ready) return [] as CampusRoom[]
    return listCampusRoomsForBlock(value.block)
  }, [ready, value.block])

  const selectedRoom = useMemo(
    () => (ready ? getCampusRoomById(value.campusRoomId) : undefined),
    [ready, value.campusRoomId],
  )

  const handleBlockChange = (block: string) => {
    const nextBlock = (block || '') as CampusBlockId | ''
    onChange({ campusRoomId: '', block: nextBlock, room: '' })
  }

  const handleRoomChange = (campusRoomId: string) => {
    if (!campusRoomId) {
      onChange({ ...value, campusRoomId: '', room: '' })
      return
    }
    const room = rooms.find((entry) => entry.id === campusRoomId)
    const mirror = campusRoomMirrorFields(room)
    onChange({
      campusRoomId,
      block: (mirror.block || value.block) as CampusBlockId | '',
      room: mirror.room,
    })
  }

  const fields = (
    <div className="grid gap-4 sm:grid-cols-2">
      <FormField label={blockLabel} required={required}>
        <select
          className={selectClass}
          value={value.block}
          disabled={disabled}
          onChange={(e) => handleBlockChange(e.target.value)}
        >
          <option value="">—</option>
          {CAMPUS_BLOCKS.map((block) => (
            <option key={block.id} value={block.id}>
              {block.id} — {block.name.replace(/^Bloco\s+/i, '')}
            </option>
          ))}
        </select>
      </FormField>
      <FormField label={roomLabel} required={required}>
        <select
          className={selectClass}
          value={value.campusRoomId}
          disabled={disabled || !value.block || !ready}
          onChange={(e) => handleRoomChange(e.target.value)}
        >
          <option value="">{value.block ? 'Selecione a sala' : 'Escolha o bloco'}</option>
          {rooms.map((room) => (
            <option key={room.id} value={room.id}>
              {room.label}
            </option>
          ))}
        </select>
        {loadError ? <p className="mt-1 text-xs text-hub-red">{loadError}</p> : null}
      </FormField>
    </div>
  )

  const preview =
    showPreview && value.block ? (
      <CampusRoomPreview
        campusRoomId={selectedRoom?.id || value.campusRoomId || null}
        blockId={value.block}
        minHeight={previewHeight}
      />
    ) : null

  const wrapperClass = inline ? `sm:col-span-2 space-y-3 ${className}`.trim() : `space-y-3 ${className}`.trim()

  return (
    <div className={wrapperClass}>
      {fields}
      {preview}
    </div>
  )
}

export function campusRoomPickerFromLegacy(block?: string | null, room?: string | null, campusRoomId?: string | null): CampusRoomPickerValue {
  if (campusRoomId) {
    const derivedBlock = (block || campusRoomId.split('-')[0] || '') as CampusBlockId | ''
    return {
      campusRoomId,
      block: ['A', 'B', 'C', 'D'].includes(derivedBlock) ? derivedBlock : '',
      room: room || '',
    }
  }
  return {
    ...emptyValue(),
    block: (block as CampusBlockId) || '',
    room: room || '',
  }
}
