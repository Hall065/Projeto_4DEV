import { useEffect, useState, type RefObject } from 'react'

export type ScrollEnterDirection = 'down' | 'up'

type ScrollEnterState = {
  inView: boolean
  /** How the element last entered the viewport. Defaults to `down` on first paint. */
  direction: ScrollEnterDirection
}

/**
 * Detects whether a section entered while scrolling down (first / forward pass)
 * or up (re-entry). Landing uses down → incremental copy, up → block FadeIn.
 */
export function useScrollEnterDirection(
  ref: RefObject<HTMLElement | null>,
  options?: { amount?: number; rootMargin?: string },
): ScrollEnterState {
  const amount = options?.amount ?? 0.28
  const rootMargin = options?.rootMargin ?? '-6% 0px -10% 0px'
  const [state, setState] = useState<ScrollEnterState>({
    inView: false,
    direction: 'down',
  })

  useEffect(() => {
    const el = ref.current
    if (!el || typeof IntersectionObserver === 'undefined') return

    let scrollY = window.scrollY
    let leaveY = 0
    let seenOnce = false

    const onScroll = () => {
      scrollY = window.scrollY
    }
    window.addEventListener('scroll', onScroll, { passive: true })

    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry) return
        if (entry.isIntersecting) {
          const direction: ScrollEnterDirection =
            !seenOnce || scrollY >= leaveY - 1 ? 'down' : 'up'
          seenOnce = true
          setState({ inView: true, direction })
        } else {
          leaveY = scrollY
          setState((prev) => ({ ...prev, inView: false }))
        }
      },
      { threshold: amount, rootMargin },
    )

    io.observe(el)
    return () => {
      window.removeEventListener('scroll', onScroll)
      io.disconnect()
    }
  }, [ref, amount, rootMargin])

  return state
}
