import { useRef, type ElementType, type ReactNode } from 'react'
import { motion } from 'framer-motion'
import { TypewriterText } from './TypewriterText'
import { WordRise } from './WordRise'
import { duration, easing, slideOffset } from './tokens'
import { useMotionPreference } from './useMotionPreference'
import { useScrollEnterDirection } from './useScrollEnterDirection'

type LandingCardCopyProps = {
  title: string
  body?: string
  className?: string
  titleClassName?: string
  bodyClassName?: string
  titleAs?: ElementType
  bodyAs?: ElementType
  /** Extra delay before body typewriter (ms). */
  bodyDelayMs?: number
  /** Optional node under the body (CTA link, etc.). */
  children?: ReactNode
}

/**
 * Card title + body with the same landing copy language as section intros:
 * scroll down → letter rise + typewriter; scroll-up re-entry → soft FadeIn block.
 */
export function LandingCardCopy({
  title,
  body,
  className,
  titleClassName,
  bodyClassName,
  titleAs = 'h3',
  bodyAs = 'p',
  bodyDelayMs = 160,
  children,
}: LandingCardCopyProps) {
  const ref = useRef<HTMLDivElement>(null)
  const { inView, direction } = useScrollEnterDirection(ref, { amount: 0.2 })
  const reduceMotion = useMotionPreference('settings')
  const incremental = !reduceMotion && direction === 'down'
  const show = inView || reduceMotion

  return (
    <div ref={ref} className={className}>
      {incremental ? (
        show ? (
          <>
            <WordRise
              as={titleAs}
              className={titleClassName}
              text={title}
              unit="letter"
              active
              delay={0.02}
              stagger={0.014}
              durationSec={0.34}
              yPercent={110}
            />
            {body ? (
              <TypewriterText
                as={bodyAs}
                text={body}
                className={bodyClassName}
                active
                charMs={9}
                delayMs={bodyDelayMs}
              />
            ) : null}
            {children}
          </>
        ) : (
          <div className="invisible" aria-hidden>
            {createStatic(titleAs, titleClassName, title)}
            {body ? createStatic(bodyAs, bodyClassName, body) : null}
            {children}
          </div>
        )
      ) : (
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: slideOffset.marketingItem }}
          animate={show ? { opacity: 1, y: 0 } : { opacity: 0, y: slideOffset.marketingItem }}
          transition={{
            duration: reduceMotion ? duration.instant : duration.marketing,
            ease: easing.marketing,
          }}
        >
          {createStatic(titleAs, titleClassName, title)}
          {body ? createStatic(bodyAs, bodyClassName, body) : null}
          {children}
        </motion.div>
      )}
    </div>
  )
}

function createStatic(as: ElementType, className: string | undefined, text: string) {
  const Tag = as
  return <Tag className={className}>{text}</Tag>
}
