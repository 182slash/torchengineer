'use client'

import { useEffect, useMemo, useState } from 'react'
import { useLanguage } from '@/lib/i18n/LanguageContext'

const USER = '182slash'
const PROFILE = `https://github.com/${USER}`
const API = `https://github-contributions-api.jogruber.de/v4/${USER}?y=last`
const CACHE_KEY = 'torch_gh_contrib'
const CACHE_MS = 60 * 60 * 1000 // refresh at most once an hour

type Day = { date: string; count: number; level: 0 | 1 | 2 | 3 | 4 }
type Data = { total: number; days: Day[] }

const CELL = 9
const GAP = 2
const STEP = CELL + GAP
const OPACITY = [0.1, 0.3, 0.5, 0.75, 1] // monochrome: follows the theme's foreground colour

async function load(): Promise<Data> {
  try {
    const raw = localStorage.getItem(CACHE_KEY)
    if (raw) {
      const c = JSON.parse(raw)
      if (Date.now() - c.at < CACHE_MS && c.data?.days?.length) return c.data
    }
  } catch {}
  const res = await fetch(API)
  if (!res.ok) throw new Error('github contributions ' + res.status)
  const j = await res.json()
  const days: Day[] = (j.contributions || []).map((d: Day) => ({ date: d.date, count: d.count, level: d.level }))
  const total = j.total?.lastYear ?? days.reduce((s, d) => s + d.count, 0)
  const data = { total, days }
  try { localStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), data })) } catch {}
  return data
}

/** Live GitHub contribution heatmap (last 12 months) for the profile above. */
export function GithubContributions() {
  const { t, locale } = useLanguage()
  const [data, setData] = useState<Data | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let alive = true
    const run = () => { load().then(d => alive && setData(d)).catch(() => alive && setFailed(true)) }
    // wait until the browser is idle so the orb and first paint are not delayed (fallback: 1.5 s)
    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number; cancelIdleCallback?: (id: number) => void }
    let idle = 0, timer: ReturnType<typeof setTimeout> | 0 = 0
    if (w.requestIdleCallback) idle = w.requestIdleCallback(run, { timeout: 3000 })
    else timer = setTimeout(run, 1500)
    return () => {
      alive = false
      if (idle && w.cancelIdleCallback) w.cancelIdleCallback(idle)
      if (timer) clearTimeout(timer)
    }
  }, [])

  // group days into week columns (Sun..Sat)
  const weeks = useMemo(() => {
    if (!data) return null
    const cols: (Day | null)[][] = []
    let col: (Day | null)[] = []
    data.days.forEach((d, i) => {
      const dow = new Date(d.date + 'T00:00:00').getDay()
      if (i === 0) for (let k = 0; k < dow; k++) col.push(null)
      col.push(d)
      if (col.length === 7) { cols.push(col); col = [] }
    })
    if (col.length) cols.push(col)
    return cols
  }, [data])

  const W = (weeks?.length ?? 53) * STEP - GAP
  const H = 7 * STEP - GAP
  const fmt = new Intl.NumberFormat(locale === 'id' ? 'id-ID' : 'en-US')

  return (
    <a
      href={PROFILE}
      target="_blank"
      rel="noopener noreferrer"
      className="gh-widget block w-full max-w-[22rem] transition-opacity hover:opacity-100"
      aria-label={`GitHub ${USER}`}
    >
      <span className="t-eyebrow mb-2 flex items-center justify-between gap-3" style={{ textTransform: 'none', letterSpacing: '.08em' }}>
        <span>
          <span className="tabular-nums" style={{ color: 'var(--fg)' }}>{data ? fmt.format(data.total) : '-'}</span>{' '}
          {t.hub.contributions}
        </span>
        <span style={{ color: 'var(--faint)' }}>@{USER} ↗</span>
      </span>

      {failed ? (
        <span className="t-eyebrow block" style={{ color: 'var(--faint)' }}>github.com/{USER} ↗</span>
      ) : (
        <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={t.hub.contributions} style={{ display: 'block', color: 'var(--fg)' }}>
          {weeks
            ? weeks.map((c, x) =>
                c.map((d, y) =>
                  d ? (
                    <rect key={d.date} x={x * STEP} y={y * STEP} width={CELL} height={CELL} rx={2} fill="currentColor" opacity={OPACITY[d.level]}>
                      <title>{`${d.count} · ${d.date}`}</title>
                    </rect>
                  ) : null
                )
              )
            : Array.from({ length: 53 * 7 }, (_, i) => (
                <rect key={i} x={Math.floor(i / 7) * STEP} y={(i % 7) * STEP} width={CELL} height={CELL} rx={2} fill="currentColor" opacity={0.07} />
              ))}
        </svg>
      )}
    </a>
  )
}
