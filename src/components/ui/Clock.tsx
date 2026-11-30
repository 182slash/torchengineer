'use client'

import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import { READS_URL, targetOf } from '@/lib/reads'
import { ReadsCounter } from './ReadsCounter'
import { VisitsCounter } from './VisitsCounter'
import { ToolIcons } from './ToolIcons'

/** Free-tools row / menu with icon + name for every tool (it replaced the "Jakarta, Indonesia · WIB" live clock; WibClock below is kept but no longer used). The millisecond counter sweeps 000 → 666 once per second (real ms scaled to 0–666). */
const MS_MAX = 666
export function Clock({ variant = 'row' }: { variant?: 'row' | 'menu' }) {
  // When the reads API is configured the clock slot never shows the time:
  // archive / articles pages show live read time, every other page shows live website visits.
  const target = targetOf(usePathname())
  if (!READS_URL) return <ToolIcons variant={variant} />
  // The visits number is no longer shown to visitors; <VisitsCounter silent /> still counts each visit for the WatchTower.
  return target ? <ReadsCounter target={target} /> : <><VisitsCounter silent /><ToolIcons variant={variant} /></>
}

function WibClock() {
  const { t } = useLanguage()
  const [now, setNow] = useState('')
  useEffect(() => {
    const fmt = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false,
    })
    let raf = 0
    let lastMs = -1
    const tick = () => {
      const d = new Date()
      const ms = Math.min(MS_MAX, Math.floor((d.getMilliseconds() * (MS_MAX + 1)) / 1000))
      if (ms !== lastMs) {
        lastMs = ms
        setNow(`${fmt.format(d)}.${String(ms).padStart(3, '0')}`)
      }
      raf = requestAnimationFrame(tick)
    }
    tick()
    return () => cancelAnimationFrame(raf)
  }, [])
  return (
    <span className="t-eyebrow flex items-center gap-x-3 whitespace-nowrap" suppressHydrationWarning>
      <span className="clock-loc">{t.hub.location}</span>
      <span className="clock-loc" style={{ color: 'var(--faint)' }}>·</span>
      <span className="tabular-nums">WIB {now || '--:--:--.---'}</span>
    </span>
  )
}
