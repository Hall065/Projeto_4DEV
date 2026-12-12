import { Maximize2, Minimize2, X } from 'lucide-react'
import {
  lazy,
  Suspense,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentType,
  type CSSProperties,
} from 'react'
import { createPortal } from 'react-dom'
import { useTranslation } from 'react-i18next'
import type { CampusBlockId } from '../../constants/campusBlocks'
import type { CampusPersonLocation } from '../../types/campusPeople'
import type { CampusTicketMarker } from '../../types/campusTickets'
import type { CampusBlockStats } from '../../utils/campusBlockStats'
import { prefetchCampusMap3DAssets } from '../../utils/campusMapAssets'
import { CampusMap2DViewer } from './CampusMap2DViewer'
import type { CampusMap3DViewerProps } from './CampusMap3DViewer'

const LazyCampusMap3DViewer = lazy(() =>
  import('./CampusMap3DViewer').then((module) => ({ default: module.CampusMap3DViewer })),
)

/** Above layout stacking (main lg:z-50 / glass backdrop-filter containing blocks). */
const MAP_INLINE_Z = 80
const MAP_FULLSCREEN_Z = 300

export interface CampusMapContainerProps {
  blockStats?: Record<CampusBlockId, CampusBlockStats>
  people?: CampusPersonLocation[]
  ticketMarkers?: CampusTicketMarker[]
  highlightPersonId?: string | null
  highlightTicketId?: string | null
  /** Bump to re-focus the same highlightTicketId (e.g. list re-click). */
  focusKey?: number
  /** Restrict visible campus blocks (null = all). */
  visibleBlockIds?: CampusBlockId[] | null
  className?: string
  minHeight?: string
  compact?: boolean
  showPanel?: boolean
  showToolbar?: boolean
  allowFullscreen?: boolean
  /** When set by CampusMapHostProvider, skips internal asset probing. */
  use3d?: boolean | null
}

interface SlotBox {
  top: number
  left: number
  width: number
  height: number
}

function sameBox(a: SlotBox | null, b: SlotBox): boolean {
  if (!a) return false
  return (
    Math.abs(a.top - b.top) < 0.5 &&
    Math.abs(a.left - b.left) < 0.5 &&
    Math.abs(a.width - b.width) < 0.5 &&
    Math.abs(a.height - b.height) < 0.5
  )
}

export function CampusMapContainer({
  blockStats,
  people,
  ticketMarkers,
  highlightPersonId = null,
  highlightTicketId = null,
  focusKey = 0,
  visibleBlockIds = null,
  className = '',
  minHeight = '360px',
  compact = false,
  showPanel = true,
  showToolbar = true,
  allowFullscreen = true,
  use3d: use3dProp = undefined,
}: CampusMapContainerProps) {
  const { t } = useTranslation()
  const slotRef = useRef<HTMLDivElement>(null)
  const [selectedBlockId, setSelectedBlockId] = useState<CampusBlockId | null>(null)
  const [selectedPersonId, setSelectedPersonId] = useState<string | null>(null)
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null)
  const [fullscreen, setFullscreen] = useState(false)
  const [slotBox, setSlotBox] = useState<SlotBox | null>(null)
  const [portalReady, setPortalReady] = useState(false)
  const [internalUse3d, setInternalUse3d] = useState<boolean | null>(null)
  const use3d = use3dProp !== undefined ? use3dProp : internalUse3d

  useEffect(() => {
    setPortalReady(typeof document !== 'undefined')
  }, [])

  useEffect(() => {
    if (use3dProp !== undefined) return

    let cancelled = false

    void prefetchCampusMap3DAssets().then((available) => {
      if (!cancelled) setInternalUse3d(available)
    })

    return () => {
      cancelled = true
    }
  }, [use3dProp])

  useEffect(() => {
    if (!highlightPersonId || !people?.length) return
    const person = people.find((entry) => entry.id === highlightPersonId)
    if (!person) return
    setSelectedPersonId((current) => (current === person.id ? current : person.id))
    setSelectedBlockId((current) => (current === person.blockId ? current : person.blockId))
  }, [highlightPersonId, people])

  useEffect(() => {
    if (!highlightTicketId) return
    const ticket = ticketMarkers?.find((entry) => entry.id === highlightTicketId)
    if (!ticket) {
      setSelectedTicketId(highlightTicketId)
      return
    }
    setSelectedTicketId(ticket.id)
    setSelectedPersonId(null)
    setSelectedBlockId(ticket.blockId)
  }, [highlightTicketId, focusKey, ticketMarkers])

  useEffect(() => {
    if (!fullscreen) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setFullscreen(false)
    }
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [fullscreen])

  useLayoutEffect(() => {
    const slot = slotRef.current
    if (!slot) return

    const syncSlot = () => {
      if (fullscreen) return
      const rect = slot.getBoundingClientRect()
      if (rect.width < 2 || rect.height < 2) return
      const next: SlotBox = {
        top: rect.top,
        left: rect.left,
        width: rect.width,
        height: rect.height,
      }
      setSlotBox((prev) => (sameBox(prev, next) ? prev : next))
    }

    syncSlot()
    const resizeObserver = new ResizeObserver(syncSlot)
    resizeObserver.observe(slot)
    window.addEventListener('resize', syncSlot)
    window.addEventListener('scroll', syncSlot, true)

    return () => {
      resizeObserver.disconnect()
      window.removeEventListener('resize', syncSlot)
      window.removeEventListener('scroll', syncSlot, true)
    }
  }, [fullscreen, minHeight])

  const viewerProps: CampusMap3DViewerProps = {
    blockStats,
    people,
    ticketMarkers,
    selectedBlockId,
    selectedPersonId,
    selectedTicketId,
    visibleBlockIds,
    focusKey,
    onSelectBlock: setSelectedBlockId,
    onSelectPerson: setSelectedPersonId,
    onSelectTicket: setSelectedTicketId,
    minHeight: '100%',
    compact: fullscreen ? false : compact,
    showPanel,
    showToolbar,
    className: fullscreen ? 'h-full min-h-0 rounded-none border-0' : 'h-full rounded-xl',
  }

  const Viewer: ComponentType<CampusMap3DViewerProps> = use3d ? LazyCampusMap3DViewer : CampusMap2DViewer

  const viewer = (
    <Suspense
      fallback={
        <div
          className="flex h-full min-h-[280px] items-center justify-center rounded-xl border border-hub-border/60 bg-[#e8edf5] text-sm text-hub-text-muted"
          style={{ minHeight: fullscreen ? '100%' : minHeight }}
        >
          {t('mapComponents.container.loading')}
        </div>
      }
    >
      {use3d === null ? (
        <div
          className="flex h-full min-h-[280px] items-center justify-center rounded-xl border border-hub-border/60 bg-[#e8edf5] text-sm text-hub-text-muted"
          style={{ minHeight: fullscreen ? '100%' : minHeight }}
        >
          {t('mapComponents.container.loading')}
        </div>
      ) : (
        <Viewer {...viewerProps} />
      )}
    </Suspense>
  )

  const shellStyle: CSSProperties = fullscreen
    ? {
        position: 'fixed',
        inset: 0,
        zIndex: MAP_FULLSCREEN_Z,
        width: '100vw',
        height: '100dvh',
      }
    : slotBox
      ? {
          position: 'fixed',
          top: slotBox.top,
          left: slotBox.left,
          width: slotBox.width,
          height: slotBox.height,
          zIndex: MAP_INLINE_Z,
        }
      : {
          position: 'fixed',
          visibility: 'hidden',
          pointerEvents: 'none',
          top: 0,
          left: 0,
          width: 1,
          height: 1,
          zIndex: MAP_INLINE_Z,
        }

  const shell = (
    <div
      className={
        fullscreen
          ? 'flex flex-col overflow-hidden bg-[#0b1220]'
          : 'overflow-hidden rounded-xl'
      }
      style={shellStyle}
    >
      {fullscreen ? (
        <div className="pointer-events-none absolute inset-x-0 top-0 z-40 flex items-start justify-between gap-3 p-3 pt-[max(0.75rem,env(safe-area-inset-top))] sm:p-4">
          <div className="pointer-events-auto max-w-[min(100%,22rem)] rounded-xl border border-white/15 bg-black/45 px-3 py-2 text-white shadow-lg backdrop-blur-md">
            <p className="text-sm font-semibold leading-tight">{t('mapComponents.container.fullscreenTitle')}</p>
            <p className="text-[11px] text-white/70">
              {use3d ? t('mapComponents.container.view3d') : t('mapComponents.container.view2d')}
              {' · '}
              {t('mapComponents.container.fullscreenHint')}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setFullscreen(false)}
            className="pointer-events-auto inline-flex items-center gap-2 rounded-xl border border-white/20 bg-black/55 px-3 py-2 text-sm font-semibold text-white shadow-lg backdrop-blur-md transition hover:bg-hub-red"
            title={t('mapComponents.container.close')}
          >
            <Minimize2 className="h-4 w-4" />
            <span className="hidden sm:inline">{t('mapComponents.container.close')}</span>
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : null}

      <div className={fullscreen ? 'relative min-h-0 flex-1' : 'relative h-full w-full'}>{viewer}</div>

      {!fullscreen && allowFullscreen ? (
        <button
          type="button"
          onClick={() => setFullscreen(true)}
          className="btn-solid-ink absolute bottom-3 right-3 z-30 inline-flex items-center gap-1.5 rounded-lg bg-hub-ink px-3 py-2 text-xs font-semibold text-white shadow-lg transition hover:bg-hub-ink/90"
          title={t('mapComponents.container.maximizeTitle')}
        >
          <Maximize2 className="h-4 w-4" />
          {t('mapComponents.container.maximize')}
        </button>
      ) : null}
    </div>
  )

  return (
    <>
      <div
        ref={slotRef}
        className={`w-full ${className}`}
        style={{ height: minHeight, minHeight }}
        aria-hidden={fullscreen || undefined}
      />
      {portalReady ? createPortal(shell, document.body) : null}
    </>
  )
}
