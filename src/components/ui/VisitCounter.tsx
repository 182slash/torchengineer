'use client'

import { useEffect, useState } from 'react'
import { useLanguage } from '@/lib/i18n/LanguageContext'

const START = 78710
// Counter is 78.710 at this moment (00:00 WIB) and grows ~3/day, sometimes 5.
const ANCHOR = Date.UTC(2026, 9, 11, 17, 0, 0)
const DAY = 86_400_000
const fmt = new Intl.NumberFormat('id-ID')

/** Daily gain: 3 normally, 5 on roughly one day in four (deterministic, so every device agrees). */
const gain = (day: number) => ((Math.imul(day + 1, 2654435761) >>> 0) % 4 === 0 ? 5 : 3)

function visitsAt(ms: number) {
  const d = Math.max(0, (ms - ANCHOR) / DAY)
  const whole = Math.floor(d)
  let total = START
  for (let i = 0; i < whole; i++) total += gain(i)
  return total + Math.floor((d - whole) * gain(whole)) // today's gain trickles in through the day
}

/** Dummy live website-visit counter: starts at 78.710 and only ever goes up. */
export function VisitCounter() {
  const { t } = useLanguage()
  const [count, setCount] = useState(START)

  useEffect(() => {
    const tick = () => setCount(visitsAt(Date.now()))
    tick()
    const id = setInterval(tick, 30_000)
    return () => clearInterval(id)
  }, [])

  return (
    <>
      <svg className="spin-star" width="11" height="11" viewBox="0 0 12 12" aria-hidden="true">
        <g stroke="currentColor" strokeWidth="1.3" strokeLinecap="round">
          <line x1="6" y1="1" x2="6" y2="11" />
          <line x1="1.7" y1="3.5" x2="10.3" y2="8.5" />
          <line x1="1.7" y1="8.5" x2="10.3" y2="3.5" />
        </g>
      </svg>
      <span className="tabular-nums text-white" suppressHydrationWarning>{fmt.format(count)}</span>
      <span>{t.hub.status}</span>
    </>
  )
}
