'use client'

import { useEffect, useState } from 'react'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import { READS_URL } from '@/lib/reads'
import { VISITS_BASE } from '@/lib/reads-seed'

const fmt = new Intl.NumberFormat('id-ID')
const POLL_MS = 10_000

/**
 * Live website-visits counter (replaces the Jakarta clock outside archive / articles).
 * Shows VISITS_BASE + real visits from the API. A new browser session counts as one visit.
 */
export function VisitsCounter({ silent = false }: { silent?: boolean }) {
  const { t } = useLanguage()
  const [real, setReal] = useState(0)

  useEffect(() => {
    let stopped = false
    let high = 0
    const apply = (n: unknown) => { if (!stopped && typeof n === 'number') { high = Math.max(high, n); setReal(high) } }
    const get = () => {
      if (document.visibilityState === 'hidden') return
      fetch(`${READS_URL}/api/visits`, { cache: 'no-store' }).then(r => (r.ok ? r.json() : null)).then(j => apply(j?.visits)).catch(() => {})
    }
    // count this browser session once, then just read
    let counted = false
    try { counted = sessionStorage.getItem('torch_visit_counted') === '1' } catch { /* ignore */ }
    if (!counted) {
      fetch(`${READS_URL}/api/visits`, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: '{}' })
        .then(r => (r.ok ? r.json() : null))
        .then(j => { if (j) { try { sessionStorage.setItem('torch_visit_counted', '1') } catch { /* ignore */ } apply(j.visits) } else if (!silent) get() })
        .catch(() => {})
    } else if (!silent) get()
    const id = silent ? undefined : setInterval(get, POLL_MS)
    return () => { stopped = true; if (id) clearInterval(id) }
  }, [silent])

  // silent: still counts the visit (for the admin WatchTower), but shows nothing to visitors
  if (silent) return null

  return (
    <span className="t-eyebrow flex items-center gap-x-2 whitespace-nowrap" suppressHydrationWarning>
      <svg className="spin-star" width="11" height="11" viewBox="0 0 12 12" aria-hidden="true">
        <g stroke="currentColor" strokeWidth="1.3" strokeLinecap="round">
          <line x1="6" y1="1" x2="6" y2="11" />
          <line x1="1.7" y1="3.5" x2="10.3" y2="8.5" />
          <line x1="1.7" y1="8.5" x2="10.3" y2="3.5" />
        </g>
      </svg>
      <span className="tabular-nums" style={{ color: 'var(--fg)' }}>{fmt.format(VISITS_BASE + real)}</span>
      <span>{t.hub.status}</span>
    </span>
  )
}
