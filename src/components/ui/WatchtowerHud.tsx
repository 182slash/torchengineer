'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { REMOTE } from '@/lib/admin-data'
import { listen } from '@/lib/admin-bus'
import { compactMoney } from '@/lib/billing'
import { loadAdminSnap, loadLive, type AdminSnap, type Live } from '@/lib/watchtower-telemetry'

/** WatchTower HUD, DESKTOP ONLY (mounted at 1024 px and wider, see useDesktopHud): a live telemetry panel and a scroll gauge, in grayscale,
 *  in the style of a military heads-up display (corner brackets, tick scales, mono readouts). Phones and tablets keep the plain cards and
 *  the normal scrollbar. All colours come from currentColor / theme variables, so it works in dark and light mode. Look: globals.css, "WatchTower HUD".
 *  Read-only: it only reads numbers the admin pages already store (lib/watchtower-telemetry.ts). */

const nf = new Intl.NumberFormat('id-ID')
const SERIES_KEY = 'torch_wt_series'
const SERIES_MAX = 30
const LIVE_EVERY = 10_000
const ADMIN_EVERY = 60_000

export function useDesktopHud(): boolean {
  const [on, setOn] = useState(false)
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)')
    const f = () => setOn(mq.matches)
    f()
    mq.addEventListener('change', f)
    return () => mq.removeEventListener('change', f)
  }, [])
  return on
}

export type Telemetry = { state: 'wait' | 'ok' | 'off'; admin: AdminSnap | null; live: Live; visits: number[]; readers: number[] }

/** Polls the live counters every 10 s (the recent values are kept for the graphs, also across page changes of this tab) and reloads the admin
 *  numbers every minute, when the tab gets focus back, and the moment another admin page announces a change. Does nothing while `enabled` is false. */
export function useTelemetry(enabled: boolean): Telemetry {
  const [admin, setAdmin] = useState<AdminSnap | null>(null)
  const [state, setState] = useState<Telemetry['state']>('wait')
  const [live, setLive] = useState<Live>({ visits: null, readers: null })
  const [visits, setVisits] = useState<number[]>([])
  const [readers, setReaders] = useState<number[]>([])

  useEffect(() => {
    if (!enabled) return
    try { const s = JSON.parse(sessionStorage.getItem(SERIES_KEY) || 'null'); if (s && Array.isArray(s.v) && Array.isArray(s.r)) { setVisits(s.v.filter((x: unknown) => typeof x === 'number')); setReaders(s.r.filter((x: unknown) => typeof x === 'number')) } } catch { /* start empty */ }
  }, [enabled])

  const pull = useCallback(async () => {
    const a = await loadAdminSnap()
    setAdmin(a); setState(a ? 'ok' : 'off')
  }, [])

  useEffect(() => {
    if (!enabled) return
    let stop = false
    const tickLive = async () => {
      if (stop || document.visibilityState === 'hidden') return
      const l = await loadLive()
      if (stop) return
      setLive(l)
      setVisits(v => { const next = l.visits === null ? v : [...v, l.visits].slice(-SERIES_MAX); return next })
      setReaders(r => (l.readers === null ? r : [...r, l.readers].slice(-SERIES_MAX)))
    }
    tickLive()
    const t1 = setInterval(tickLive, LIVE_EVERY)
    return () => { stop = true; clearInterval(t1) }
  }, [enabled])

  // keep the recent values for the next page of this tab
  useEffect(() => {
    if (!enabled || (!visits.length && !readers.length)) return
    try { sessionStorage.setItem(SERIES_KEY, JSON.stringify({ v: visits, r: readers })) } catch { /* not kept */ }
  }, [enabled, visits, readers])

  useEffect(() => {
    if (!enabled) return
    if (!REMOTE) { setState('off'); return }
    pull()
    const again = () => { if (document.visibilityState === 'visible') pull() }
    const t2 = setInterval(again, ADMIN_EVERY)
    document.addEventListener('visibilitychange', again)
    window.addEventListener('focus', again)
    const off = listen(() => pull())
    return () => { clearInterval(t2); document.removeEventListener('visibilitychange', again); window.removeEventListener('focus', again); off() }
  }, [enabled, pull])

  return { state, admin, live, visits, readers }
}

/** A short readout per module card, in the card's top row ("07 · 12 DOCS"). Only the modules that have a number to show. */
export function cardReadouts(t: Telemetry): Record<string, string> {
  const a = t.admin, out: Record<string, string> = {}
  if (t.live.visits !== null) out['/live-stats/'] = `${nf.format(t.live.visits)} VISITS`
  if (!a) return out
  out['/leads/'] = a.leadsNew ? `${a.leadsNew} NEW` : 'NO NEW'
  out['/clients/'] = `${a.clientsActive} ACTIVE`
  out['/billing/'] = `${a.docs} DOCS`
  out['/finance/'] = `${compactMoney(a.paidMonth, a.cur)} MTD`
  out['/recurring/'] = `${a.plansActive} ACTIVE`
  if (a.sitesTotal) out['/monitor/'] = `${a.sitesUp}/${a.sitesTotal} UP`
  return out
}

/* ── small drawing parts (SVG / HTML, currentColor only) ─────────────────────────────────────────────────────── */

export function Brackets({ corners = 'all' }: { corners?: 'all' | 'diag' }) {
  return <>
    <i className="hd-c tl" aria-hidden="true" />{corners === 'all' && <i className="hd-c tr" aria-hidden="true" />}
    {corners === 'all' && <i className="hd-c bl" aria-hidden="true" />}<i className="hd-c br" aria-hidden="true" />
  </>
}

function Idle({ text }: { text: string }) {
  return <div className="hd-g hd-idle"><span>{text}</span></div>
}

/** Line graph scaled between the lowest and highest recent value (so a slow counter still shows its movement). */
function Spark({ data }: { data: number[] }) {
  if (data.length < 2) return <Idle text="SAMPLING" />
  const lo = Math.min(...data), hi = Math.max(...data), span = hi - lo
  const pts = data.map((v, i) => [(i / (data.length - 1)) * 200, span ? 29 - ((v - lo) / span) * 24 : 17] as const)
  const line = pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ')
  const [lx, ly] = pts[pts.length - 1]
  return (
    <div className="hd-g">
      <svg viewBox="0 0 200 34" preserveAspectRatio="none" aria-hidden="true">
        <line x1="0" x2="200" y1="33.5" y2="33.5" stroke="currentColor" strokeOpacity=".18" vectorEffect="non-scaling-stroke" />
        <polygon points={`0,34 ${line} 200,34`} fill="currentColor" fillOpacity=".09" />
        <polyline points={line} fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      </svg>
      <span className="hd-dot" style={{ left: `${(lx / 200) * 100}%`, top: `${(ly / 34) * 100}%` }} />
    </div>
  )
}

/** Bars from zero; the newest bar is solid, the older ones fainter. `slots` keeps the bars a fixed width (and right-aligned) while a series is still filling up. */
function Bars({ data, slots }: { data: number[]; slots?: number }) {
  const max = Math.max(...data, 0)
  if (!data.length || max <= 0) return <Idle text="NO DATA" />
  const n = Math.max(slots ?? data.length, data.length), w = 100 / n, off = (n - data.length) * w
  return (
    <div className="hd-g">
      <svg viewBox="0 0 100 34" preserveAspectRatio="none" aria-hidden="true">
        {data.map((v, i) => {
          const h = v > 0 ? Math.max(2, (v / max) * 30) : 0.8
          return <rect key={i} x={off + i * w + w * 0.2} y={33 - h} width={w * 0.6} height={h} fill="currentColor" fillOpacity={i === data.length - 1 ? 1 : 0.34} />
        })}
        <line x1="0" x2="100" y1="33.5" y2="33.5" stroke="currentColor" strokeOpacity=".3" vectorEffect="non-scaling-stroke" />
      </svg>
    </div>
  )
}

/** Response-time trace; a failed check is a dashed vertical mark. */
function Trace({ data }: { data: (number | null)[] }) {
  const vals = data.filter((v): v is number => v !== null)
  if (data.length < 2 || !vals.length) return <Idle text="NO CHECKS" />
  const hi = Math.max(...vals, 1), step = 200 / (data.length - 1)
  const runs: string[] = []
  let cur: string[] = []
  const marks: number[] = []
  data.forEach((v, i) => {
    if (v === null) { if (cur.length) runs.push(cur.join(' ')); cur = []; marks.push(i * step); return }
    cur.push(`${(i * step).toFixed(1)},${(30 - (v / hi) * 25).toFixed(1)}`)
  })
  if (cur.length) runs.push(cur.join(' '))
  return (
    <div className="hd-g">
      <svg viewBox="0 0 200 34" preserveAspectRatio="none" aria-hidden="true">
        <line x1="0" x2="200" y1="33.5" y2="33.5" stroke="currentColor" strokeOpacity=".18" vectorEffect="non-scaling-stroke" />
        {marks.map(x => <line key={x} x1={x} x2={x} y1="3" y2="31" stroke="currentColor" strokeDasharray="2 2" vectorEffect="non-scaling-stroke" />)}
        {runs.map((r, i) => <polyline key={i} points={r} fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />)}
      </svg>
    </div>
  )
}

/** One horizontal bar cut into parts; each part has its own grayscale treatment (solid, mid, hatched, outline). */
function Seg({ parts }: { parts: { v: number; tone: 'a' | 'b' | 'c' | 'd' }[] }) {
  const total = parts.reduce((a, p) => a + p.v, 0)
  if (total <= 0) return <Idle text="NO DATA" />
  return (
    <div className="hd-g hd-seg" aria-hidden="true">
      {parts.filter(p => p.v > 0).map((p, i) => <span key={i} className={`hd-s-${p.tone}`} style={{ flexGrow: p.v }} />)}
    </div>
  )
}

function Tile({ i, code, title, value, unit, foot, right, live, children }: { i: number; code: string; title: string; value: string; unit?: string; foot?: string; right?: string; live?: boolean; children: React.ReactNode }) {
  return (
    <div className="hd-tile" style={{ ['--i' as string]: i } as React.CSSProperties}>
      <Brackets />
      <div className="hd-k"><span>{code} · {title}</span>{live && <span className="hd-live"><i />LIVE</span>}</div>
      <div className="hd-v">{value}{unit && <small>{unit}</small>}</div>
      {children}
      <div className="hd-f"><span>{foot ?? ''}</span><span>{right ?? ''}</span></div>
    </div>
  )
}

function HudClock() {
  const [now, setNow] = useState('')
  useEffect(() => {
    const fmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })
    const tick = () => setNow(fmt.format(new Date()))
    tick()
    const t = setInterval(tick, 1000)
    return () => clearInterval(t)
  }, [])
  return <span className="tabular-nums">{now || '--:--:--'} WIB</span>
}

const delta = (s: number[]) => (s.length >= 2 ? s[s.length - 1] - s[s.length - 2] : null)

/** The telemetry panel: eight instruments. */
export function WtTelemetry({ t }: { t: Telemetry }) {
  const a = t.admin
  const dash = '—'
  const dv = delta(t.visits)
  const cyc = a?.planCycles ?? [0, 0, 0]
  return (
    <section className="hd-panel" aria-label="Live telemetry">
      <Brackets />
      <div className="hd-head">
        <span className="hd-title">
          <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><circle cx="7" cy="7" r="3.2" fill="none" stroke="currentColor" /><path d="M7 0v4M7 10v4M0 7h4M10 7h4" stroke="currentColor" /></svg>
          LIVE TELEMETRY
        </span>
        <span className="hd-sys">
          <span>{t.state === 'ok' ? 'SYS NOMINAL' : t.state === 'off' ? 'DATA LINK OFFLINE' : 'SYNCING'}</span>
          <span>REFRESH 10S</span>
          <HudClock />
        </span>
      </div>
      <div className="hd-grid">
        <Tile i={0} code="T01" title="VISITS" value={t.live.visits === null ? dash : nf.format(t.live.visits)} unit="TOTAL" live foot={dv === null ? 'EVERY 10S' : `${dv >= 0 ? '+' : ''}${dv} / 10S`} right="ALL TIME">
          <Spark data={t.visits} />
        </Tile>
        <Tile i={1} code="T02" title="READERS" value={t.live.readers === null ? dash : String(t.live.readers)} unit="ONLINE" live foot="ARCHIVE + ARTICLES" right="NOW">
          <Bars data={t.readers.slice(-20)} slots={20} />
        </Tile>
        <Tile i={2} code="T03" title="REVENUE" value={a ? compactMoney(a.paidMonth, a.cur) : dash} unit="MTD" foot="LAST 6 MONTHS" right={a ? a.cur : ''}>
          <Bars data={a ? a.months.map(m => m.v) : []} />
        </Tile>
        <Tile i={3} code="T04" title="RECEIVABLES" value={a ? compactMoney(a.unpaid, a.cur) : dash} unit="UNPAID" foot={a ? `${a.overdueN} OVERDUE` : ''} right={a ? `${a.unpaidN} OPEN` : ''}>
          {a ? <Seg parts={[{ v: a.paid, tone: 'a' }, { v: Math.max(0, a.unpaid - a.overdue), tone: 'b' }, { v: a.overdue, tone: 'c' }, { v: a.draft, tone: 'd' }]} /> : <Idle text="NO DATA" />}
        </Tile>
        <Tile i={4} code="T05" title="UPTIME" value={a && a.uptime !== null ? `${a.uptime.toFixed(1)}%` : dash} unit="7D" foot={a && a.sitesTotal ? `${a.sitesUp}/${a.sitesTotal} SITES UP` : ''} right="LATENCY">
          <Trace data={a ? a.latency : []} />
        </Tile>
        <Tile i={5} code="T06" title="LEADS" value={a ? String(a.leadsNew) : dash} unit="NEW" foot={a ? `${a.leadsTotal} TOTAL` : ''} right="7 DAYS">
          <Bars data={a ? a.leadDays : []} />
        </Tile>
        <Tile i={6} code="T07" title="RECURRING" value={a ? String(a.plansActive) : dash} unit="ACTIVE" foot={a ? `MRR ${compactMoney(a.mrr, a.cur)}` : ''} right="D / M / Y">
          <Seg parts={[{ v: cyc[0], tone: 'a' }, { v: cyc[1], tone: 'b' }, { v: cyc[2], tone: 'c' }]} />
        </Tile>
        <Tile i={7} code="T08" title="CLIENTS" value={a ? String(a.clientsActive) : dash} unit="ACTIVE" foot={a ? `${a.clientsTotal} TOTAL` : ''} right="BY STATUS">
          <Seg parts={(a?.clientStatus ?? []).map((v, k) => ({ v, tone: (['d', 'a', 'c', 'b'] as const)[k] }))} />
        </Tile>
      </div>
    </section>
  )
}

/* ── scroll gauge ────────────────────────────────────────────────────────────────────────────────────────────── */

/** Mounts the gauge on desktop only. It lives inside PageShell's scroll wrapper (`scrollRail`), finds the scrolling window next to it,
 *  hides that window's native scrollbar (class has-hud-rail) and shows its own: a tick ruler with a bracket that is the visible part
 *  of the page, and the position as 000-100. Click the ruler to jump, drag the bracket to scroll. Wheel, touchpad and keys still scroll as before. */
export function WtScrollRail() {
  const on = useDesktopHud()
  return on ? <WtScrollGauge /> : null
}

function WtScrollGauge() {
  const root = useRef<HTMLDivElement>(null)
  const rail = useRef<HTMLDivElement>(null)
  const scroller = useRef<HTMLElement | null>(null)
  const drag = useRef<{ grab: number } | null>(null)
  const [m, setM] = useState({ can: false, p: 0, top: 0, h: 0 })

  useEffect(() => {
    const wrap = root.current?.parentElement
    const el = wrap?.querySelector<HTMLElement>('.ps-scroll')
    if (!wrap || !el) return
    scroller.current = el
    wrap.classList.add('has-hud-rail')
    let raf = 0
    const calc = () => {
      raf = 0
      const r = rail.current
      if (!r) return
      const rh = r.clientHeight, max = el.scrollHeight - el.clientHeight
      const can = max > 2 && rh > 0
      const h = Math.max(26, Math.min(rh, (rh * el.clientHeight) / Math.max(1, el.scrollHeight)))
      const p = can ? Math.min(1, Math.max(0, el.scrollTop / max)) : 0
      setM({ can, p, h, top: p * (rh - h) })
    }
    const sched = () => { if (!raf) raf = requestAnimationFrame(calc) }
    calc()
    el.addEventListener('scroll', sched, { passive: true })
    window.addEventListener('resize', sched)
    const ro = new ResizeObserver(sched)
    ro.observe(el)
    if (el.firstElementChild) ro.observe(el.firstElementChild)
    return () => {
      if (raf) cancelAnimationFrame(raf)
      el.removeEventListener('scroll', sched); window.removeEventListener('resize', sched); ro.disconnect()
      wrap.classList.remove('has-hud-rail')
    }
  }, [])

  const toScroll = (clientY: number, grab: number) => {
    const el = scroller.current, r = rail.current
    if (!el || !r) return
    const box = r.getBoundingClientRect(), free = box.height - m.h
    if (free <= 0) return
    const ratio = Math.min(1, Math.max(0, (clientY - box.top - grab) / free))
    el.scrollTop = ratio * (el.scrollHeight - el.clientHeight)
  }
  const down = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!m.can || !rail.current) return
    const y = e.clientY - rail.current.getBoundingClientRect().top
    const grab = y >= m.top && y <= m.top + m.h ? y - m.top : m.h / 2
    drag.current = { grab }
    e.currentTarget.setPointerCapture(e.pointerId)
    toScroll(e.clientY, grab)
  }
  const move = (e: React.PointerEvent<HTMLDivElement>) => { if (drag.current) toScroll(e.clientY, drag.current.grab) }
  const up = () => { drag.current = null }

  return (
    <div ref={root} className={`hd-gauge${m.can ? '' : ' off'}`} aria-hidden="true">
      <span className="hd-g-pct">{String(Math.round(m.p * 100)).padStart(3, '0')}</span>
      <div ref={rail} className="hd-g-rail" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
        <span className="hd-g-win" style={{ top: m.top, height: m.h }} />
      </div>
      <span className="hd-g-cap">SCR</span>
    </div>
  )
}
