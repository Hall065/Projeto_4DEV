import { createElement, type ElementType, type ReactNode } from 'react'
import { motion } from 'framer-motion'
import { easing } from './tokens'
import { useMotionPreference } from './useMotionPreference'

export type WordRiseSegment = {
  text: string
  className?: string
}

type WordRiseProps = {
  /** Plain string, or segments for mixed styles (e.g. highlight words). */
  text?: string
  segments?: WordRiseSegment[]
  className?: string
  /** Extra class on every word/letter span. */
  wordClassName?: string
  as?: ElementType
  /** Delay before the first unit (seconds). */
  delay?: number
  /** Gap between consecutive units. */
  stagger?: number
  /** Rise duration per unit. */
  durationSec?: number
  /** Initial y as % of unit height. */
  yPercent?: number
  /** `word` (default) or per-letter rise for titles. */
  unit?: 'word' | 'letter'
  /**
   * When false, units stay in the hidden (pre-rise) state.
   * Useful with scroll-direction gates on the landing page.
   */
  active?: boolean
  /**
   * `settings` (default) — landing/decorative; OS reduce alone does not freeze.
   * `all` — also respect prefers-reduced-motion.
   */
  preferenceMode?: 'settings' | 'all'
}

type FlatWord = {
  text: string
  className?: string
  key: string
  trailSpace?: boolean
}

type LetterWordGroup = {
  key: string
  className?: string
  letters: string[]
  /** Soft wrap opportunity after this word. */
  trailSpace?: boolean
}

function flattenWords(text: string | undefined, segments: WordRiseSegment[] | undefined): FlatWord[] {
  const parts: WordRiseSegment[] = segments?.length ? segments : text != null ? [{ text }] : []

  const out: FlatWord[] = []
  let n = 0
  for (const part of parts) {
    const words = part.text.trim().split(/\s+/).filter(Boolean)
    words.forEach((word, wi) => {
      out.push({
        text: word,
        className: part.className,
        key: `${n}-${word}`,
        trailSpace: wi < words.length - 1,
      })
      n += 1
    })
  }
  return out
}

/** Keep each word as one unbreakable group so letters never wrap mid-word. */
function flattenLetterGroups(
  text: string | undefined,
  segments: WordRiseSegment[] | undefined,
): LetterWordGroup[] {
  const parts: WordRiseSegment[] = segments?.length ? segments : text != null ? [{ text }] : []
  const groups: LetterWordGroup[] = []
  let n = 0

  parts.forEach((part, partIndex) => {
    const words = part.text.trim().split(/\s+/).filter(Boolean)
    words.forEach((word, wi) => {
      groups.push({
        key: `${n}-${word}`,
        className: part.className,
        letters: Array.from(word),
        trailSpace: wi < words.length - 1 || partIndex < parts.length - 1,
      })
      n += 1
    })
  })

  // Last group should not force a trailing space.
  if (groups.length > 0) {
    groups[groups.length - 1] = { ...groups[groups.length - 1], trailSpace: false }
  }

  return groups
}

/**
 * Rise reveal for titles: word-by-word (Portfolio) or letter-by-letter (landing titles).
 * Letter mode wraps each word in `whitespace-nowrap` so line breaks never split a word.
 */
export function WordRise({
  text,
  segments,
  className,
  wordClassName,
  as = 'span',
  delay = 0,
  stagger = 0.08,
  durationSec = 1,
  yPercent = 120,
  unit = 'word',
  active = true,
  preferenceMode = 'settings',
}: WordRiseProps) {
  const reduceMotion = useMotionPreference(preferenceMode)
  const play = active && !reduceMotion

  let letterIndex = 0

  const children: ReactNode =
    unit === 'letter'
      ? flattenLetterGroups(text, segments).map((group) => (
          <span
            key={group.key}
            className={`inline-block whitespace-nowrap align-bottom${group.trailSpace ? ' mr-[0.28em]' : ''}`}
          >
            {group.letters.map((ch) => {
              const i = letterIndex
              letterIndex += 1
              return (
                <span key={`${group.key}-${i}`} className="inline-block overflow-hidden align-bottom">
                  <motion.span
                    className={['inline-block', wordClassName, group.className].filter(Boolean).join(' ')}
                    initial={reduceMotion ? false : { y: `${yPercent}%` }}
                    animate={play || reduceMotion ? { y: 0 } : { y: `${yPercent}%` }}
                    transition={{
                      duration: reduceMotion ? 0 : durationSec,
                      ease: easing.marketing,
                      delay: play ? delay + i * stagger : 0,
                    }}
                  >
                    {ch}
                  </motion.span>
                </span>
              )
            })}
          </span>
        ))
      : flattenWords(text, segments).map((item, i) => (
          <span
            key={item.key}
            className="mr-[0.28em] inline-block overflow-hidden align-bottom last:mr-0"
          >
            <motion.span
              className={['inline-block', wordClassName, item.className].filter(Boolean).join(' ')}
              initial={reduceMotion ? false : { y: `${yPercent}%` }}
              animate={play || reduceMotion ? { y: 0 } : { y: `${yPercent}%` }}
              transition={{
                duration: reduceMotion ? 0 : durationSec,
                ease: easing.marketing,
                delay: play ? delay + i * stagger : 0,
              }}
            >
              {item.text}
            </motion.span>
            {item.trailSpace ? ' ' : null}
          </span>
        ))

  return createElement(as, { className }, children)
}
