'use client'

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { SHORTCUTS } from '@/lib/watchtower-modules'
import { compactMoney } from '@/lib/billing'
import { Brackets, cardReadouts, type Telemetry } from '@/components/ui/WatchtowerHud'

/** WatchTower DASHBOARD, DESKTOP ONLY (mounted by WatchtowerView together with the HUD, 1024 px and wider): the modules, the live numbers and the
 *  alerts laid out as one control-room screen of framed panels in three columns (session + module list + telemetry traces | module map +
 *  status bars | main chart + figures + ledger + signal). It is the same data and the same links as the cards on phones and tablets: it only
 *  reads the Telemetry object from useTelemetry() and links to the SHORTCUTS list. Nothing is written. Look: globals.css, "WatchTower dashboard". */

const nf = new Intl.NumberFormat('id-ID')
const pad = (n: number) => String(n).padStart(2, '0')

/* ── panel frame ───────────────────────────────────────────────────────────────────────────────────────────────── */

function Panel({ title, right, className, children, tabs }: { title: string; right?: React.ReactNode; className?: string; children: React.ReactNode; tabs?: React.ReactNode }) {
  return (
    <section className={`wd-panel${className ? ` ${className}` : ''}`}>
      <header className="wd-ph"><span>{title}</span>{right && <span className="wd-ph-r">{right}</span>}</header>
      {tabs}
      <div className="wd-pb">{children}</div>
    </section>
  )
}

function Tabs<T extends string>({ items, value, onChange }: { items: { id: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="wd-tabs" role="tablist">
      {items.map(i => <button key={i.id} type="button" role="tab" aria-selected={value === i.id} className={value === i.id ? 'on' : undefined} onClick={() => onChange(i.id)}>{i.label}</button>)}
    </div>
  )
}

function Empty({ text }: { text: string }) {
  return <div className="wd-empty"><span>{text}</span></div>
}

/* ── charts (SVG, stretch to the box) ──────────────────────────────────────────────────────────────────────────── */

/** Stepped trace (like a throttle trace): one row of the telemetrics panel. */
function StepTrace({ data, tone }: { data: number[]; tone?: 'red' }) {
  if (data.length < 2) return <Empty text="SAMPLING" />
  const lo = Math.min(...data), hi = Math.max(...data), span = hi - lo
  const step = 200 / (data.length - 1)
  const y = (v: number) => (span ? 34 - ((v - lo) / span) * 28 : 20)
  let d = `M0 ${y(data[0]).toFixed(1)}`
  data.forEach((v, i) => { if (i) d += ` H${(i * step).toFixed(1)} V${y(v).toFixed(1)}` })
  const marks = data.map((v, i) => (v === hi && span ? i * step : -1)).filter(x => x >= 0).slice(0, 3)
  return (
    <svg viewBox="0 0 200 40" preserveAspectRatio="none" className="wd-trace" aria-hidden="true">
      {[10, 20, 30].map(g => <line key={g} x1="0" x2="200" y1={g} y2={g} className="wd-gl" vectorEffect="non-scaling-stroke" />)}
      {marks.map(x => <line key={x} x1={x} x2={x} y1="0" y2="40" className="wd-mark" vectorEffect="non-scaling-stroke" />)}
      <path d={d} fill="none" className={tone === 'red' ? 'wd-ln red' : 'wd-ln'} vectorEffect="non-scaling-stroke" />
    </svg>
  )
}

/** Large area chart with grid, a highlighted peak and dots (main chart of the right column). `labels` are the x captions. */
function AreaChart({ data, labels, unit }: { data: (number | null)[]; labels?: string[]; unit?: string }) {
  const vals = data.filter((v): v is number => v !== null)
  if (data.length < 2 || !vals.length) return <Empty text="NO DATA YET" />
  const hi = Math.max(...vals, 1), lo = Math.min(...vals, 0), span = hi - lo || 1
  const W = 400, H = 150, step = W / (data.length - 1)
  const pt = (v: number, i: number) => [i * step, H - 12 - ((v - lo) / span) * (H - 36)] as const
  const runs: [number, number][][] = []
  let cur: [number, number][] = []
  data.forEach((v, i) => { if (v === null) { if (cur.length) runs.push(cur); cur = []; return } const [x, y] = pt(v, i); cur.push([x, y]) })
  if (cur.length) runs.push(cur)
  const peakI = data.findIndex(v => v === hi)
  const [px, py] = pt(hi, peakI < 0 ? 0 : peakI)
  return (
    <div className="wd-area">
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true">
        {[0, 1, 2, 3].map(g => <line key={`g${g}`} x1="0" x2={W} y1={12 + g * ((H - 24) / 3)} y2={12 + g * ((H - 24) / 3)} className="wd-gl" vectorEffect="non-scaling-stroke" />)}
        {data.map((_, i) => i % Math.max(1, Math.round(data.length / 8)) === 0 && <line key={`v${i}`} x1={i * step} x2={i * step} y1="0" y2={H} className="wd-gl v" vectorEffect="non-scaling-stroke" />)}
        <line x1="0" x2={W} y1={py} y2={py} className="wd-peak" vectorEffect="non-scaling-stroke" />
        <line x1={px} x2={px} y1="0" y2={H} className="wd-peak v" vectorEffect="non-scaling-stroke" />
        {runs.map((r, i) => {
          const line = r.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ')
          return <g key={i}><polygon points={`${r[0][0]},${H} ${line} ${r[r.length - 1][0]},${H}`} className="wd-fill" /><polyline points={line} fill="none" className="wd-ln" vectorEffect="non-scaling-stroke" strokeLinejoin="round" /></g>
        })}
      </svg>
      {data.map((v, i) => { if (v === null) return null; const [x, y] = pt(v, i); return <i key={i} className={`wd-pt${i === peakI ? ' pk' : ''}`} style={{ left: `${(x / W) * 100}%`, top: `${(y / H) * 100}%` }} /> })}
      <span className="wd-peak-l" style={{ left: `${(px / W) * 100}%`, top: `${(py / H) * 100}%` }}>{labels?.[peakI] ? `${labels[peakI]} · ` : ''}{nf.format(hi)}{unit ? ` ${unit}` : ''}</span>
      {labels && <div className="wd-xl">{labels.map((l, i) => <span key={i}>{l}</span>)}</div>}
    </div>
  )
}

/** Mirrored bar waveform (like an audio level): the "signal" panel. */
function Wave({ data, slots = 56 }: { data: number[]; slots?: number }) {
  const max = Math.max(...data, 0)
  if (!data.length || max <= 0) return <div className="wd-wave idle" />
  const pts = Array.from({ length: slots }, (_, i) => {
    const t = (i / (slots - 1)) * (data.length - 1), a = Math.floor(t), b = Math.min(data.length - 1, a + 1)
    const v = data[a] + (data[b] - data[a]) * (t - a)
    const jitter = 0.55 + 0.45 * Math.abs(Math.sin(i * 12.9898 + data.length))   // deterministic texture, the height still follows the data
    return Math.max(0.06, (v / max) * jitter)
  })
  return (
    <div className="wd-wave" aria-hidden="true">
      {pts.map((h, i) => <i key={i} className={i > slots - 7 ? 'hot' : undefined} style={{ height: `${Math.round(h * 100)}%` }} />)}
    </div>
  )
}

/** One labelled horizontal bar (value 0..1). */
function HBar({ label, value, shown, tone }: { label: string; value: number; shown: string; tone?: 'red' | 'dim' }) {
  return (
    <div className="wd-hb">
      <span>{label}</span>
      <div className="wd-hb-t"><b className={tone} style={{ width: `${Math.max(2, Math.min(100, value * 100))}%` }} /></div>
      <em>{shown}</em>
    </div>
  )
}

/* ── module map ────────────────────────────────────────────────────────────────────────────────────────────────── */

const ROUTE = 'M150 92 C 215 38, 322 46, 360 108 S 456 196 420 262 S 300 306 322 368 S 470 420 520 372 S 556 470 440 494 S 214 500 150 450 S 70 320 126 262 S 92 150 150 92 Z'
const VB = { w: 640, h: 560 }

/** Soft topographic rings behind the route: built from a few wobbling closed curves (no data in them, only texture). */
function contours() {
  const out: string[] = []
  const cx = 320, cy = 285
  for (let k = 0; k < 9; k++) {
    const r = 40 + k * 32, n = 28
    let d = ''
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2
      const w = 1 + 0.13 * Math.sin(a * 3 + k * 0.9) + 0.08 * Math.sin(a * 5 - k * 1.7)
      const x = cx + Math.cos(a) * r * 1.25 * w, y = cy + Math.sin(a) * r * 0.98 * w
      d += `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`
    }
    out.push(d + 'Z')
  }
  return out
}

function ModuleMap({ readouts, attn, onGo }: { readouts: Record<string, string>; attn: Set<string>; onGo: () => void }) {
  const route = useRef<SVGPathElement>(null)
  const [pos, setPos] = useState<{ x: number; y: number }[]>([])
  const [hot, setHot] = useState<number | null>(null)
  const rings = useMemo(contours, [])
  useLayoutEffect(() => {
    const p = route.current
    if (!p) return
    const len = p.getTotalLength(), n = SHORTCUTS.length
    setPos(SHORTCUTS.map((_, i) => { const q = p.getPointAtLength((len * (i + 0.5)) / n); return { x: q.x, y: q.y } }))
  }, [])
  const active = hot === null ? null : SHORTCUTS[hot]
  const ap = hot === null ? null : pos[hot]
  return (
    <div className="wd-map">
      <svg viewBox={`0 0 ${VB.w} ${VB.h}`} preserveAspectRatio="xMidYMid meet" role="group" aria-label="Module map">
        <defs>
          <pattern id="wd-dots" width="18" height="18" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="0.9" fill="currentColor" /></pattern>
          <filter id="wd-glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="4" /></filter>
        </defs>
        <rect width={VB.w} height={VB.h} fill="url(#wd-dots)" className="wd-map-dots" />
        <g className="wd-rings">{rings.map((d, i) => <path key={i} d={d} fill="none" stroke="currentColor" />)}</g>
        <path d={ROUTE} fill="none" className="wd-route-glow" filter="url(#wd-glow)" />
        <path ref={route} d={ROUTE} fill="none" className="wd-route" />
        {pos.map((p, i) => {
          const m = SHORTCUTS[i], right = p.x >= 320, down = p.y >= 285
          const lx = p.x + (right ? 16 : -16), ly = p.y + (down ? 4 : 4)
          return (
            <a key={m.href} href={m.href} className={`wd-node${hot === i ? ' on' : ''}${attn.has(m.href) ? ' attn' : ''}`}
              onMouseEnter={() => setHot(i)} onMouseLeave={() => setHot(h => (h === i ? null : h))} onFocus={() => setHot(i)} onBlur={() => setHot(h => (h === i ? null : h))}
              onClick={onGo} aria-label={`${m.label}${readouts[m.href] ? ` – ${readouts[m.href]}` : ''}`}>
              <circle cx={p.x} cy={p.y} r="15" className="wd-hit" />
              {attn.has(m.href) && <circle cx={p.x} cy={p.y} r="9" className="wd-pulse" />}
              <circle cx={p.x} cy={p.y} r="5.5" className="wd-dot" />
              <text x={lx} y={ly} textAnchor={right ? 'start' : 'end'} className="wd-nl"><tspan className="wd-ni">{pad(i + 1)}</tspan> {m.label.toUpperCase()}</text>
            </a>
          )
        })}
        {active && ap && (
          <g className="wd-callout" pointerEvents="none">
            <line x1={ap.x} y1={ap.y} x2={ap.x + (ap.x >= 320 ? -46 : 46)} y2={ap.y + (ap.y >= 285 ? -40 : 40)} />
            <rect x={ap.x + (ap.x >= 320 ? -46 - 150 : 46)} y={ap.y + (ap.y >= 285 ? -40 - 44 : 40)} width="150" height="44" />
            <text x={ap.x + (ap.x >= 320 ? -46 - 142 : 54)} y={ap.y + (ap.y >= 285 ? -40 - 28 : 56)} className="s">{active.label.toUpperCase().slice(0, 22)}</text>
            <text x={ap.x + (ap.x >= 320 ? -46 - 142 : 54)} y={ap.y + (ap.y >= 285 ? -40 - 9 : 75)} className="b">{readouts[active.href] ?? `MODULE ${pad(hot! + 1)}`}</text>
          </g>
        )}
      </svg>
    </div>
  )
}

/* ── the dashboard ─────────────────────────────────────────────────────────────────────────────────────────────── */

type MainTab = 'traffic' | 'revenue' | 'sites' | 'leads'
type LedgerTab = 'ledger' | 'clients'

function useElapsed() {
  const [s, setS] = useState(0)
  useEffect(() => { const t0 = Date.now(); const t = setInterval(() => setS(Math.floor((Date.now() - t0) / 1000)), 1000); return () => clearInterval(t) }, [])
  return `${pad(Math.floor(s / 3600))}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`
}

function useWib() {
  const [now, setNow] = useState('')
  useEffect(() => {
    const fmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })
    const tick = () => setNow(fmt.format(new Date()))
    tick()
    const t = setInterval(tick, 1000)
    return () => clearInterval(t)
  }, [])
  return now || '--:--:--'
}

export function WtDashboard({ t, onGo }: { t: Telemetry; onGo: () => void }) {
  const a = t.admin
  const ro = cardReadouts(t)
  const dash = '—'
  const elapsed = useElapsed()
  const wib = useWib()
  const [tab, setTab] = useState<MainTab>('traffic')
  const [lt, setLt] = useState<LedgerTab>('ledger')

  const attn = useMemo(() => {
    const s = new Set<string>()
    if (a) {
      if (a.leadsNew > 0) s.add('/leads/')
      if (a.overdueN > 0) { s.add('/billing/'); s.add('/finance/') }
      if (a.sitesTotal && a.sitesUp < a.sitesTotal) s.add('/monitor/')
    }
    return s
  }, [a])

  const cyc = a?.planCycles ?? [0, 0, 0]
  const money = (v: number) => (a ? compactMoney(v, a.cur) : dash)
  const totalBill = a ? Math.max(1, a.paid + a.unpaid + a.draft) : 1
  const state = t.state === 'ok' ? 'SYS NOMINAL' : t.state === 'off' ? 'DATA LINK OFFLINE' : 'SYNCING'

  const main = {
    traffic: { title: 'TRAFFIC · VISITS', data: t.visits as (number | null)[], labels: undefined as string[] | undefined, unit: '', read: t.live.visits === null ? dash : nf.format(t.live.visits) },
    revenue: { title: 'REVENUE · 6 MONTHS', data: (a ? a.months.map(m => m.v) : []) as (number | null)[], labels: a ? a.months.map(m => m.label) : undefined, unit: '', read: a ? money(a.paidMonth) : dash },
    sites: { title: 'SITES · LATENCY', data: (a ? a.latency : []) as (number | null)[], labels: undefined, unit: 'MS', read: a && a.uptime !== null ? `${a.uptime.toFixed(1)}%` : dash },
    leads: { title: 'LEADS · 7 DAYS', data: (a ? a.leadDays : []) as (number | null)[], labels: undefined, unit: '', read: a ? `${a.leadsNew} NEW` : dash },
  }[tab]

  return (
    <div className="wd">
      {/* ── left column ───────────────────────────────────────── */}
      <div className="wd-col">
        <div className="wd-id wd-panel">
          <Brackets />
          <div className="wd-id-big"><b>{pad(SHORTCUTS.length)}</b><small>MODULES</small></div>
          <div className="wd-id-txt">
            <span className="wd-kk">TORCH ENGINEER</span>
            <strong>WATCHTOWER</strong>
            <div className="wd-chips"><span>{state}</span><span>REFRESH 10S</span><span>{wib} WIB</span></div>
          </div>
        </div>

        <Panel title="MODULES" right={`${pad(SHORTCUTS.length)} TOTAL`} className="wd-grow">
          <div className="wd-th"><span>#</span><span>MODULE</span><span>READOUT</span></div>
          <ul className="wd-list">
            {SHORTCUTS.map(({ href, label, Icon }, i) => (
              <li key={href}>
                <a href={href} onClick={onGo} className={attn.has(href) ? 'attn' : undefined} title={label}>
                  <span className="wd-n">{pad(i + 1)}</span>
                  <span className="wd-nm"><Icon size={13} strokeWidth={1.6} /><span>{label}</span></span>
                  <span className="wd-rd">{ro[href] ?? ''}</span>
                </a>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel title="TELEMETRICS" right="LIVE" className="wd-tm">
          <div className="wd-tr"><span>VISITS</span><StepTrace data={t.visits} /></div>
          <div className="wd-tr"><span>READERS</span><StepTrace data={t.readers} /></div>
          <div className="wd-tr"><span>LEADS / 7D</span><StepTrace data={a ? a.leadDays : []} /></div>
          <div className="wd-tr"><span>LATENCY</span><StepTrace data={a ? a.latency.filter((v): v is number => v !== null) : []} tone="red" /></div>
        </Panel>
      </div>

      {/* ── centre column ─────────────────────────────────────── */}
      <div className="wd-col">
        <Panel title="MODULE MAP" className="wd-grow wd-mapp" right={<><span className="wd-clock">{elapsed}</span><span className="wd-badge">{t.state === 'off' ? 'OFFLINE' : 'ACTIVE'}</span></>}>
          <ModuleMap readouts={ro} attn={attn} onGo={onGo} />
          <div className="wd-maplegend"><span><i /> NEEDS ATTENTION</span><span><i className="ok" /> MODULE</span><span>{attn.size ? `${attn.size} FLAGGED` : 'ALL CLEAR'}</span></div>
        </Panel>

        <Panel title="STATUS" right={a ? `${a.sitesUp}/${a.sitesTotal || 0} SITES UP` : state} className="wd-status">
          <div className="wd-two">
            <div>
              <h4>RECEIVABLES</h4>
              <HBar label="PAID" value={a ? a.paid / totalBill : 0} shown={a ? money(a.paid) : dash} />
              <HBar label="OPEN" value={a ? Math.max(0, a.unpaid - a.overdue) / totalBill : 0} shown={a ? money(Math.max(0, a.unpaid - a.overdue)) : dash} tone="dim" />
              <HBar label="OVERDUE" value={a ? a.overdue / totalBill : 0} shown={a ? money(a.overdue) : dash} tone="red" />
              <HBar label="DRAFT" value={a ? a.draft / totalBill : 0} shown={a ? money(a.draft) : dash} tone="dim" />
            </div>
            <div>
              <h4>RECURRING &amp; UPTIME</h4>
              <HBar label="DAILY" value={cyc[0] / Math.max(1, cyc[0] + cyc[1] + cyc[2])} shown={String(cyc[0])} />
              <HBar label="MONTHLY" value={cyc[1] / Math.max(1, cyc[0] + cyc[1] + cyc[2])} shown={String(cyc[1])} />
              <HBar label="YEARLY" value={cyc[2] / Math.max(1, cyc[0] + cyc[1] + cyc[2])} shown={String(cyc[2])} />
              <HBar label="UPTIME 7D" value={a && a.uptime !== null ? a.uptime / 100 : 0} shown={a && a.uptime !== null ? `${a.uptime.toFixed(1)}%` : dash} tone={a && a.uptime !== null && a.uptime < 99 ? 'red' : undefined} />
            </div>
          </div>
        </Panel>
      </div>

      {/* ── right column ──────────────────────────────────────── */}
      <div className="wd-col">
        <Panel title="DASH" className="wd-dashp" tabs={<Tabs<MainTab> value={tab} onChange={setTab} items={[{ id: 'traffic', label: 'TRAFFIC' }, { id: 'revenue', label: 'REVENUE' }, { id: 'sites', label: 'SITES' }, { id: 'leads', label: 'LEADS' }]} />}>
          <div className="wd-ct"><span>{main.title}</span><b>{main.read}</b></div>
          <AreaChart data={main.data} labels={main.labels} unit={main.unit} />
          <div className="wd-figs">
            <div className="wd-fig"><span>VISITS</span><b>{t.live.visits === null ? dash : nf.format(t.live.visits)}</b><small>ALL TIME</small></div>
            <div className="wd-fig"><span>READERS</span><b>{t.live.readers === null ? dash : t.live.readers}</b><small>ONLINE NOW</small></div>
            <div className="wd-fig"><span>REVENUE</span><b>{a ? money(a.paidMonth) : dash}</b><small>MONTH TO DATE</small></div>
          </div>
        </Panel>

        <Panel title="LEDGER" className="wd-grow wd-ledger" tabs={<Tabs<LedgerTab> value={lt} onChange={setLt} items={[{ id: 'ledger', label: 'SECTORS' }, { id: 'clients', label: 'CLIENTS' }]} />}>
          {lt === 'ledger' ? (
            <table className="wd-tbl">
              <thead><tr><th>SECTOR</th><th>VALUE</th><th>DETAIL</th></tr></thead>
              <tbody>
                <tr><td>BILLING</td><td>{a ? a.docs : dash}</td><td>DOCS</td></tr>
                <tr><td>RECEIVABLES</td><td>{a ? money(a.unpaid) : dash}</td><td className={a && a.overdueN ? 'bad' : undefined}>{a ? `${a.overdueN} OVERDUE` : ''}</td></tr>
                <tr><td>RECURRING</td><td>{a ? a.plansActive : dash}</td><td>{a ? `MRR ${money(a.mrr)}` : ''}</td></tr>
                <tr><td>LEADS</td><td>{a ? a.leadsNew : dash}</td><td>{a ? `${a.leadsTotal} TOTAL` : ''}</td></tr>
                <tr><td>MONITOR</td><td>{a && a.sitesTotal ? `${a.sitesUp}/${a.sitesTotal}` : dash}</td><td>{a && a.uptime !== null ? `${a.uptime.toFixed(1)}% 7D` : ''}</td></tr>
              </tbody>
            </table>
          ) : (
            <table className="wd-tbl">
              <thead><tr><th>CLIENTS</th><th>VALUE</th><th>SHARE</th></tr></thead>
              <tbody>
                <tr><td>ACTIVE</td><td>{a ? a.clientsActive : dash}</td><td>{a && a.clientsTotal ? `${Math.round((a.clientsActive / a.clientsTotal) * 100)}%` : ''}</td></tr>
                <tr><td>TOTAL</td><td>{a ? a.clientsTotal : dash}</td><td /></tr>
                {(a?.clientStatus ?? []).map((v, k) => <tr key={k}><td>STATUS {pad(k + 1)}</td><td>{v}</td><td>{a && a.clientsTotal ? `${Math.round((v / a.clientsTotal) * 100)}%` : ''}</td></tr>)}
              </tbody>
            </table>
          )}
        </Panel>

        <Panel title="SIGNAL" right="FEEDS" className="wd-sig">
          <div className="wd-sg"><div><b>VISITS FEED</b><small className={t.live.visits === null ? undefined : 'on'}>{t.live.visits === null ? 'INACTIVE' : 'ACTIVE'}</small></div><Wave data={t.visits} /></div>
          <div className="wd-sg"><div><b>READERS FEED</b><small className={t.live.readers === null ? undefined : 'on'}>{t.live.readers === null ? 'INACTIVE' : 'ACTIVE'}</small></div><Wave data={t.readers} /></div>
        </Panel>
      </div>
    </div>
  )
}
