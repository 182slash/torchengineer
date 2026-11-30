'use client'

import { useEffect, useState } from 'react'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import { READS_URL, baseFor, formatDuration, loadSeeds, type ReadsTarget } from '@/lib/reads'

const POLL_MS = 6000

/**
 * Live read-time counter (replaces the clock on archive / articles pages).
 * Polls the reads-api, then ticks up every second by the number of people reading right now,
 * so it keeps moving between polls. It never counts backwards.
 */
export function ReadsCounter({ target }: { target: ReadsTarget }) {
  const { t } = useLanguage()
  const [shown, setShown] = useState<number | null>(null)
  const { scope, slug } = target

  useEffect(() => {
    setShown(null)
    let base: number | null = null // starting offset; the display waits for it so it never jumps
    let snap: { seconds: number; readers: number; at: number } | null = null
    let high = 0
    let stopped = false
    const url = `${READS_URL}/api/reads?scope=${scope}${slug ? `&slug=${encodeURIComponent(slug)}` : ''}`

    const render = () => {
      if (stopped || base === null) return
      const real = snap ? snap.seconds + Math.floor((Date.now() - snap.at) / 1000) * snap.readers : 0
      const v = base + real
      high = Math.max(high, v)
      setShown(high)
    }
    const poll = async () => {
      if (stopped || document.visibilityState === 'hidden') return
      try {
        const r = await fetch(url, { cache: 'no-store' })
        if (!r.ok) return
        const j = await r.json()
        if (typeof j.seconds !== 'number' || typeof j.readers !== 'number') return
        snap = { seconds: j.seconds, readers: j.readers, at: Date.now() }
        render()
      } catch { /* offline or API down: keep showing the last value */ }
    }
    const onVisible = () => { if (document.visibilityState === 'visible') poll() }

    loadSeeds().then(sd => { base = baseFor(sd, { scope, slug }); render() })
    poll()
    const pollId = setInterval(poll, POLL_MS)
    const tickId = setInterval(render, 1000)
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      stopped = true
      clearInterval(pollId); clearInterval(tickId)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [scope, slug])

  return (
    <span className="t-eyebrow flex items-center gap-x-3 whitespace-nowrap" suppressHydrationWarning>
      <span className="clock-loc">{slug ? t.hub.readsPage : t.hub.readsAll}</span>
      <span className="clock-loc" style={{ color: 'var(--faint)' }}>·</span>
      <span className="tabular-nums" aria-live="off">{shown == null ? '--h --m --s' : formatDuration(shown)}</span>
    </span>
  )
}
