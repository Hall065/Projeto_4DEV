import { useRef, type ReactNode } from 'react'
import { motion } from 'framer-motion'
import { TypewriterText } from './TypewriterText'
import { WordRise, type WordRiseSegment } from './WordRise'
import { duration, easing, slideOffset } from './tokens'
import { useMotionPreference } from './useMotionPreference'
import { useScrollEnterDirection } from './useScrollEnterDirection'

type LandingSectionIntroProps = {
  eyebrow?: string
  title: string
  /** Optional mixed-style title segments (highlight words). */
  titleSegments?: WordRiseSegment[]
  body?: string
  className?: string
  eyebrowClassName?: string
  titleClassName?: string
  bodyClassName?: string
  /** Extra node after body (CTA, etc.) — still direction-aware for fade only. */
  children?: ReactNode
}

/**
 * Section header copy for the landing page.
 * - Scroll down / first enter: title letters rise, body types out.
 * - Scroll up re-entry: keep the existing marketing FadeIn block feel.
 */
export function LandingSectionIntro({
  eyebrow,
  title,
  titleSegments,
  body,
  className,
  eyebrowClassName = 'mono text-[11px] uppercase tracking-[0.28em] text-[var(--muted)]',
  titleClassName = 'mt-4 display text-[clamp(2.4rem,6vw,4.5rem)] text-hub-navy',
  bodyClassName = 'mt-4 max-w-2xl text-base leading-relaxed text-[var(--ink-soft)]',
  children,
}: LandingSectionIntroProps) {
  const ref = useRef<HTMLDivElement>(null)
  const { inView, direction } = useScrollEnterDirection(ref)
  const reduceMotion = useMotionPreference('settings')
  const incremental = !reduceMotion && direction === 'down'
  const show = inView || reduceMotion

  const staticTitle = titleSegments?.length
    ? titleSegments.map((seg, i) => (
        <span key={`${seg.text}-${i}`} className={seg.className}>
          {seg.text}
          {i < titleSegments.length - 1 ? ' ' : ''}
        </span>
      ))
    : title

  return (
    <div ref={ref} className={className}>
      {incremental ? (
        show ? (
          <>
            {eyebrow ? (
              <TypewriterText
                as="p"
                text={eyebrow}
                className={eyebrowClassName}
                active
                charMs={10}
                delayMs={20}
              />
            ) : null}
            <WordRise
              as="h2"
              className={titleClassName}
              text={titleSegments ? undefined : title}
              segments={titleSegments}
              unit="letter"
              active
              delay={eyebrow ? 0.1 : 0.04}
              stagger={0.014}
              durationSec={0.36}
              yPercent={110}
            />
            {body ? (
              <TypewriterText
                as="p"
                text={body}
                className={bodyClassName}
                active
                charMs={9}
                delayMs={eyebrow ? 280 : 140}
              />
            ) : null}
            {children}
          </>
        ) : (
          <div className="invisible" aria-hidden>
            {eyebrow ? <p className={eyebrowClassName}>{eyebrow}</p> : null}
            <h2 className={titleClassName}>{staticTitle}</h2>
            {body ? <p className={bodyClassName}>{body}</p> : null}
            {children}
          </div>
        )
      ) : (
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: slideOffset.marketing }}
          animate={show ? { opacity: 1, y: 0 } : { opacity: 0, y: slideOffset.marketing }}
          transition={{
            duration: reduceMotion ? duration.instant : duration.marketing,
            ease: easing.marketing,
          }}
        >
          {eyebrow ? <p className={eyebrowClassName}>{eyebrow}</p> : null}
          <h2 className={titleClassName}>{staticTitle}</h2>
          {body ? <p className={bodyClassName}>{body}</p> : null}
          {children}
        </motion.div>
      )}
    </div>
  )
}
