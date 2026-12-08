import { useEffect, useRef } from 'react'
import {
  connectOrbitChip,
  gridOrbitChip,
  hubOrbitChip,
  safeOrbitChip,
} from '../../assets/brand'
import { isSettingsReduceMotion } from '../../motion/useMotionPreference'
import type { SidebarAppSlug } from '../../utils/appBrandAssets'

/**
 * Portfolio module order → diamond phases at angle 0:
 * hub (right) → connect (front/bottom) → grid (left) → safe (back/top).
 */
const ORBIT_MODULES: { slug: SidebarAppSlug; accent: string; src: string }[] = [
  { slug: 'hub', accent: '#00A9E0', src: hubOrbitChip },
  { slug: 'connect', accent: '#3DBE4A', src: connectOrbitChip },
  { slug: 'grid', accent: '#F7941D', src: gridOrbitChip },
  { slug: 'safe', accent: '#7B4FC7', src: safeOrbitChip },
]

/** Boot → orbit rendezvous (ms). Orbit already drifts during this window. */
const INTRO_MS = 1650

function easeOutCubic(t: number) {
  const x = Math.min(1, Math.max(0, t))
  return 1 - (1 - x) ** 3
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t
}

/**
 * Portfolio-style 3D orbit of dark glass module chips around the hero title.
 * After boot, chips fly in from the four opposite screen directions and ease
 * onto the live orbital path (rAF transforms — immune to CSS transition kills).
 * Decorative motion ignores OS prefers-reduced-motion (Portfolio parity);
 * only Settings → “Reduzir animações” freezes the orbit.
 */
export function LandingHeroOrbit() {
  const stageRef = useRef<HTMLDivElement>(null)
  const itemsRef = useRef<(HTMLDivElement | null)[]>([])
  const angleRef = useRef(0)
  const rafRef = useRef(0)

  useEffect(() => {
    const stage = stageRef.current
    if (!stage) return

    const items = itemsRef.current.filter(Boolean) as HTMLDivElement[]
    if (!items.length) return

    const reduce = isSettingsReduceMotion()
    const speed = reduce ? 0 : 0.02
    const phase = (Math.PI * 2) / items.length

    const measure = () => {
      const w = stage.clientWidth
      const h = stage.clientHeight
      return {
        rx: Math.min(w * 0.48, 380),
        ry: Math.min(h * 0.4, 200),
        w,
        h,
      }
    }

    let { rx, ry, w, h } = measure()
    const onResize = () => {
      ;({ rx, ry, w, h } = measure())
    }
    window.addEventListener('resize', onResize)

    /** Off-stage origins on the four cardinal rays of the diamond (angle 0). */
    const entryOrigins = items.map((_, i) => {
      const a = i * phase
      const reachX = Math.max(rx * 3.6, w * 0.78, 420)
      const reachY = Math.max(ry * 3.8, h * 0.78, 360)
      return {
        x: Math.cos(a) * reachX,
        y: Math.sin(a) * reachY,
      }
    })

    const orbitPose = (i: number, angle: number) => {
      const a = angle + i * phase
      const depth = Math.sin(a)
      const x = Math.cos(a) * rx
      const y = depth * ry + 12
      const t = (depth + 1) / 2
      return {
        x,
        y,
        depth,
        t,
        scale: 0.55 + t * 0.55,
        opacity: 0.25 + t * 0.75,
        blur: (1 - t) * 1.2,
        zIndex: depth > 0 ? 30 + Math.round(t * 10) : 1 + Math.round(t * 4),
      }
    }

    const paint = (
      el: HTMLDivElement,
      i: number,
      angle: number,
      blend: number,
    ) => {
      const pose = orbitPose(i, angle)
      const origin = entryOrigins[i]!
      const u = blend
      const x = lerp(origin.x, pose.x, u)
      const y = lerp(origin.y, pose.y, u)
      const scale = lerp(0.32, pose.scale, u)
      const opacity = lerp(0, pose.opacity, Math.min(1, u * 1.12))
      const blur = lerp(0, pose.blur, u)

      el.style.transform = `translate3d(calc(-50% + ${x}px), calc(-50% + ${y}px), 0) scale(${scale})`
      el.style.opacity = String(opacity)
      el.style.zIndex = String(pose.zIndex)
      el.style.filter = blur > 0.25 ? `blur(${blur}px)` : 'none'
      el.dataset.depth = pose.depth > 0.08 ? 'front' : pose.depth < -0.08 ? 'back' : 'side'
    }

    if (reduce) {
      items.forEach((el, i) => paint(el, i, 0, 1))
      return () => window.removeEventListener('resize', onResize)
    }

    const introStart = performance.now()

    const tick = (now: number) => {
      const intro = easeOutCubic((now - introStart) / INTRO_MS)
      // Drift the ring during approach so chips catch a moving orbit, not a static slot.
      const drift = intro < 1 ? 0.55 + 0.45 * intro : 1
      angleRef.current += speed * drift
      items.forEach((el, i) => paint(el, i, angleRef.current, intro))
      rafRef.current = requestAnimationFrame(tick)
    }

    // First frame: parked off-stage on the four axes (no flash at orbit).
    items.forEach((el, i) => paint(el, i, angleRef.current, 0))
    rafRef.current = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(rafRef.current)
      window.removeEventListener('resize', onResize)
    }
  }, [])

  return (
    <div
      ref={stageRef}
      className="hero-orbit-stage pointer-events-none absolute inset-0 flex items-center justify-center"
      aria-hidden
    >
      {ORBIT_MODULES.map((mod, i) => (
        <div
          key={mod.slug}
          ref={(node) => {
            itemsRef.current[i] = node
          }}
          className="hero-orbit-item absolute left-1/2 top-1/2 flex h-[4.75rem] w-[4.75rem] items-center justify-center overflow-hidden rounded-[1.3rem] will-change-transform sm:h-[6rem] sm:w-[6rem] sm:rounded-[1.5rem]"
          style={{
            opacity: 0,
            boxShadow: `0 16px 40px ${mod.accent}40`,
          }}
        >
          <img
            src={mod.src}
            alt=""
            className="h-full w-full object-cover"
            draggable={false}
          />
        </div>
      ))}
    </div>
  )
}
