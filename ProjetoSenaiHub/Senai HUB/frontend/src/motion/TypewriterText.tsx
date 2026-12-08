import { createElement, useEffect, useState, type ElementType } from 'react'
import { useMotionPreference } from './useMotionPreference'

type TypewriterTextProps = {
  text: string
  className?: string
  as?: ElementType
  /** When true, runs the typing animation (or shows full text if reduced motion). */
  active?: boolean
  /** ms between characters */
  charMs?: number
  /** Delay before typing starts */
  delayMs?: number
  showCaret?: boolean
  preferenceMode?: 'settings' | 'all'
}

/**
 * Types characters one-by-one. Keeps full text in the DOM (aria) while revealing visually.
 */
export function TypewriterText({
  text,
  className,
  as = 'p',
  active = true,
  charMs = 10,
  delayMs = 0,
  showCaret = true,
  preferenceMode = 'settings',
}: TypewriterTextProps) {
  const reduceMotion = useMotionPreference(preferenceMode)
  const [count, setCount] = useState(reduceMotion || !active ? text.length : 0)
  const [done, setDone] = useState(reduceMotion || !active)

  useEffect(() => {
    if (!active) {
      setCount(0)
      setDone(false)
      return
    }
    if (reduceMotion) {
      setCount(text.length)
      setDone(true)
      return
    }

    setCount(0)
    setDone(false)
    let i = 0
    let intervalId = 0
    const timeoutId = window.setTimeout(() => {
      intervalId = window.setInterval(() => {
        i += 1
        setCount(i)
        if (i >= text.length) {
          window.clearInterval(intervalId)
          setDone(true)
        }
      }, charMs)
    }, delayMs)

    return () => {
      window.clearTimeout(timeoutId)
      window.clearInterval(intervalId)
    }
  }, [active, text, charMs, delayMs, reduceMotion])

  const visible = text.slice(0, count)
  const caret = showCaret && active && !done && !reduceMotion

  return createElement(
    as,
    { className, 'aria-label': text },
    <>
      <span aria-hidden>{visible}</span>
      {caret ? (
        <span
          className="ml-0.5 inline-block h-[1em] w-[0.08em] translate-y-[0.1em] bg-current align-baseline opacity-80"
          style={{ animation: 'landing-caret-blink 0.9s steps(1) infinite' }}
          aria-hidden
        />
      ) : null}
    </>,
  )
}
