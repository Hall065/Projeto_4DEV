import { useLayoutEffect, useState, type CSSProperties, type RefObject } from 'react'

/** Above map inline (80), support chat (80), sidebar rail (100); below ConfirmModal (120). */
export const HEADER_FLOATING_Z = 110

/**
 * Fixed coords for a panel anchored under a trigger, portaled to `document.body`
 * so glass `backdrop-filter` / overflow ancestors cannot trap stacking.
 */
export function useAnchoredPortalStyle(
  open: boolean,
  anchorRef: RefObject<HTMLElement | null>,
  options?: { offsetPx?: number; align?: 'left' | 'right' },
): CSSProperties | null {
  const offsetPx = options?.offsetPx ?? 8
  const align = options?.align ?? 'right'
  const [style, setStyle] = useState<CSSProperties | null>(null)

  useLayoutEffect(() => {
    if (!open) {
      setStyle(null)
      return
    }

    const sync = () => {
      const el = anchorRef.current
      if (!el) return
      const rect = el.getBoundingClientRect()
      setStyle({
        position: 'fixed',
        top: Math.round(rect.bottom + offsetPx),
        ...(align === 'right'
          ? { right: Math.round(Math.max(8, window.innerWidth - rect.right)) }
          : { left: Math.round(Math.max(8, rect.left)) }),
        zIndex: HEADER_FLOATING_Z,
      })
    }

    sync()
    window.addEventListener('resize', sync)
    // Capture scroll in nested mains (layouts use overflow-y-auto).
    window.addEventListener('scroll', sync, true)
    return () => {
      window.removeEventListener('resize', sync)
      window.removeEventListener('scroll', sync, true)
    }
  }, [open, anchorRef, offsetPx, align])

  return style
}
