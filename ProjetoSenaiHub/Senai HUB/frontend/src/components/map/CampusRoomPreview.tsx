import { MapPin } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { CampusBlockId } from '../../constants/campusBlocks'
import { CAMPUS_BLOCK_BY_ID } from '../../constants/campusBlocks'
import type { CampusTicketMarker } from '../../types/campusTickets'
import type { CampusRoom } from '../../types/campusRooms'
import { getCampusRoomById } from '../../utils/campusRoomsCatalog'
import { CampusMapSlot } from '../../contexts/CampusMapHostContext'

const ROOM_TYPE_LABELS: Record<string, string> = {
  aula: 'Aula',
  lab: 'Laboratório',
  oficina: 'Oficina',
  adm: 'Administrativo',
  apoio: 'Apoio',
  sanit: 'Sanitário',
  externo: 'Externo',
  circulacao: 'Circulação',
  deposito: 'Depósito',
  outro: 'Outro',
}

interface CampusRoomPreviewProps {
  campusRoomId?: string | null
  blockId?: CampusBlockId | '' | null
  className?: string
  minHeight?: string
}

export function CampusRoomPreview({
  campusRoomId = null,
  blockId = '',
  className = '',
  minHeight = '200px',
}: CampusRoomPreviewProps) {
  const { t } = useTranslation()
  const [focusKey, setFocusKey] = useState(0)

  const room: CampusRoom | undefined = useMemo(
    () => getCampusRoomById(campusRoomId),
    [campusRoomId],
  )

  const effectiveBlock = (room?.blockId || blockId || '') as CampusBlockId | ''

  useEffect(() => {
    if (!campusRoomId && !effectiveBlock) return
    setFocusKey((value) => value + 1)
  }, [campusRoomId, effectiveBlock])

  const markerId = room ? `preview-room-${room.id}` : effectiveBlock ? `preview-block-${effectiveBlock}` : null

  const ticketMarkers = useMemo((): CampusTicketMarker[] => {
    if (!room || !markerId) return []
    return [
      {
        id: markerId,
        kind: 'ticket',
        code: String(room.code),
        title: room.name,
        blockId: room.blockId,
        room: room.label,
        campusRoomId: room.id,
        position: room.position,
        priority: 'media',
        status: 'open',
        statusLabel: room.type,
      },
    ]
  }, [room, markerId])

  if (!effectiveBlock) {
    return (
      <div
        className={`flex items-center justify-center rounded-xl border border-dashed border-hub-border/70 bg-hub-bg/40 px-4 py-6 text-center text-sm text-hub-text-muted ${className}`}
        style={{ minHeight }}
      >
        {t('mapComponents.roomPreview.pickBlock')}
      </div>
    )
  }

  const levelLabel =
    room?.level === 0
      ? t('mapComponents.roomPreview.groundFloor')
      : room
        ? t('mapComponents.roomPreview.level', { level: room.level })
        : null

  return (
    <div className={`overflow-hidden rounded-xl border border-hub-border/60 bg-white ${className}`}>
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-hub-border/50 px-3 py-2">
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-hub-red">
            <MapPin className="h-3.5 w-3.5 shrink-0" />
            {t('mapComponents.roomPreview.title')}
          </p>
          <p className="mt-0.5 truncate text-sm font-semibold text-hub-navy">
            {room?.label || CAMPUS_BLOCK_BY_ID[effectiveBlock as CampusBlockId]?.name || effectiveBlock}
          </p>
          <p className="text-xs text-hub-text-muted">
            {[
              CAMPUS_BLOCK_BY_ID[effectiveBlock as CampusBlockId]?.name,
              levelLabel,
              room ? ROOM_TYPE_LABELS[room.type] || room.type : null,
              room?.id,
            ]
              .filter(Boolean)
              .join(' · ')}
          </p>
        </div>
        {!room ? (
          <span className="rounded-full bg-hub-navy/5 px-2 py-0.5 text-[10px] font-medium text-hub-text-muted">
            {t('mapComponents.roomPreview.blockOnly')}
          </span>
        ) : null}
      </div>
      <div className="relative">
        <CampusMapSlot
          ticketMarkers={ticketMarkers}
          highlightTicketId={room ? markerId : null}
          focusKey={focusKey}
          visibleBlockIds={[effectiveBlock as CampusBlockId]}
          minHeight={minHeight}
          compact
          showPanel={false}
          showToolbar={false}
          allowFullscreen={false}
        />
      </div>
    </div>
  )
}
