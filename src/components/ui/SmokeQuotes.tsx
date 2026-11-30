'use client'

import { useEffect, useState } from 'react'

type QState = 'pre' | 'on' | 'out'
const QHOLD_MS = 3200, QIN_MS = 1500, QOUT_MS = 1200

/**
 * Cycles through the quotes. Each quote fades in word by word (soft blur, small rise), holds, then lifts away.
 * Only opacity / transform / filter on a few word elements are animated, as CSS transitions on the compositor,
 * so there is no per-frame React work and no layout shift. Styles: .sq-* in globals.css. Reduced motion: plain swap.
 */
export function SmokeQuotes({ quotes, className = 'text-[clamp(1.6rem,4vw,3rem)]' }: { quotes: string[]; className?: string }) {
  const [idx, setIdx] = useState(0)
  const [state, setState] = useState<QState>('on')   // first paint (and SSR) shows the plain quote
  const longest = quotes.reduce((a, b) => (b.length > a.length ? b : a), '')
  const text = quotes[idx]

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const timers: ReturnType<typeof setTimeout>[] = []
    let raf = 0, raf2 = 0
    const at = (ms: number, fn: () => void) => timers.push(setTimeout(fn, ms))
    const next = () => { setIdx(i => (i + 1) % quotes.length); setState(reduced ? 'on' : 'pre') }
    if (reduced) { at(QIN_MS + QHOLD_MS, next); return () => timers.forEach(clearTimeout) }
    if (state === 'pre') {
      // let the hidden state paint once, then transition in
      raf = requestAnimationFrame(() => { raf2 = requestAnimationFrame(() => setState('on')) })
    } else if (state === 'on') {
      at(QIN_MS + QHOLD_MS, () => setState('out'))
    } else {
      at(QOUT_MS + 250, next)
    }
    return () => { timers.forEach(clearTimeout); cancelAnimationFrame(raf); cancelAnimationFrame(raf2) }
  }, [state, quotes.length])

  const words = text.split(' ')
  const step = Math.min(110, 900 / Math.max(words.length, 1))
  return (
    <div className="mx-auto max-w-3xl">
      <p className="sr-only">{text}</p>
      <div className={`grid ${className} font-light leading-[1.2] tracking-tight`} aria-hidden="true">
        <span className="invisible col-start-1 row-start-1">{longest}</span>
        <span className="col-start-1 row-start-1">
          {words.map((w, i) => (
            <span key={`${idx}-${i}`}>
              <span className="sq-w" data-s={state} style={{ '--i': i, '--step': `${step}ms` } as React.CSSProperties}>{w}</span>
              {i < words.length - 1 ? ' ' : ''}
            </span>
          ))}
        </span>
      </div>
    </div>
  )
}
