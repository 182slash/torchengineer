'use client'

import { useEffect, useMemo, useState } from 'react'
import { SHORTCUTS } from '@/lib/watchtower-modules'
import { TOOLS } from '@/lib/tools'
import { Graph } from '@/components/pages/ConnectionView'
import { FROM_CC_KEY } from '@/components/ui/BackToCommand'
import { compactMoney } from '@/lib/billing'
import { Brackets, cardReadouts, type Telemetry } from '@/components/ui/WatchtowerHud'

/** WatchTower DASHBOARD, DESKTOP ONLY (mounted by WatchtowerView together with the HUD, 1024 px and wider): the modules, the live numbers and the
 *  alerts laid out as one control-room screen of framed panels in three columns (session + module list + telemetry traces | module map +
 *  status bars | main chart + figures + ledger + signal). It is the same data and the same links as the cards on phones and tablets: it only
 *  reads the Telemetry object from useTelemetry() and links to the SHORTCUTS list. Nothing is written. Look: globals.css, "WatchTower dashboard". */

const nf = new Intl.NumberFormat('id-ID')
const pad = (n: number) => String(n).padStart(2, '0')

/* ── panel frame ───────────────────────────────────────────────────────────────────────────────────────────────── */

function Panel({ title, right, className, children, tabs }: { title: React.ReactNode; right?: React.ReactNode; className?: string; children: React.ReactNode; tabs?: React.ReactNode }) {
  return (
    <section className={`wd-panel${className ? ` ${className}` : ''}`}>
      <header className="wd-ph"><span className="wd-pt-t"><i className="wd-asc" aria-hidden="true">▌</i>{title}</span><span className="wd-fill-a" aria-hidden="true">{'/'.repeat(120)}</span>{right && <span className="wd-ph-r">{right}</span>}</header>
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

/** Text sparkline (▁▂▃▄▅▆▇█): the "signal" panel. The glyph height follows the data, with a little deterministic texture. */
const BLOCKS = '▁▂▃▄▅▆▇█'
function Wave({ data, slots = 64 }: { data: number[]; slots?: number }) {
  const max = Math.max(...data, 0)
  if (!data.length || max <= 0) return <div className="wd-wave idle" aria-hidden="true">{'· '.repeat(slots)}</div>
  let out = ''
  for (let i = 0; i < slots; i++) {
    const t = (i / (slots - 1)) * (data.length - 1), a = Math.floor(t), b = Math.min(data.length - 1, a + 1)
    const v = data[a] + (data[b] - data[a]) * (t - a)
    const jitter = 0.55 + 0.45 * Math.abs(Math.sin(i * 12.9898 + data.length))
    out += BLOCKS[Math.min(BLOCKS.length - 1, Math.floor((v / max) * jitter * BLOCKS.length))]
  }
  return <div className="wd-wave" aria-hidden="true">{out}</div>
}

/** One labelled horizontal bar drawn with text blocks (value 0..1): full █, dim ▒, hatched ▓. */
const BAR_N = 22
function HBar({ label, value, shown, tone }: { label: string; value: number; shown: string; tone?: 'red' | 'dim' }) {
  const n = Math.max(0, Math.min(BAR_N, Math.round(value * BAR_N)))
  const ch = tone === 'dim' ? '▒' : tone === 'red' ? '▓' : '█'
  return (
    <div className="wd-hb">
      <span>{label}</span>
      <div className="wd-hb-t" aria-hidden="true">[<b className={tone}>{ch.repeat(n)}</b>{'·'.repeat(BAR_N - n)}]</div>
      <em>{shown}</em>
    </div>
  )
}

/* ── free tools list ───────────────────────────────────────────────────────────────────────────────────────────── */

function ToolBars() {
  return (
    <ul className="wd-tools">
      {TOOLS.map(({ slug, path, Icon, en }, i) => (
        <li key={slug} style={{ ['--i' as string]: i } as React.CSSProperties}>
          <a href={path} target="_blank" rel="noopener noreferrer" title={en.name}>
            <span className="wd-ti"><Icon size={14} strokeWidth={1.6} aria-hidden="true" /></span>
            <span className="wd-tn">{en.short}</span>
            <span className="wd-ta" aria-hidden="true">&gt;</span>
          </a>
        </li>
      ))}
    </ul>
  )
}

/** Opens a module in a NEW tab. window.open without "noopener" on purpose: the browser then copies this tab's sessionStorage into the new tab, so the
 *  admin session carries over and the module does not ask for the password again (a plain target=_blank link would start a locked tab). */
function openTab(e: React.MouseEvent<HTMLAnchorElement>, href: string) {
  if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey) return   // ctrl / middle click: the browser's own new tab (it will ask to unlock)
  e.preventDefault()
  try { sessionStorage.setItem(FROM_CC_KEY, '1') } catch { /* only the back pill is lost */ }
  if (!window.open(href, '_blank')) window.location.href = href       // pop-up blocked: open here instead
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

export function WtDashboard({ t }: { t: Telemetry }) {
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
          <div className="wd-id-big"><pre aria-hidden="true">{`   ^\n  /|\\\n /_|_\\\n |[_]|\n |_|_|`}</pre><small>{pad(SHORTCUTS.length)} MODULES</small></div>
          <div className="wd-id-txt">
            <span className="wd-kk">TORCH ENGINEER</span>
            <strong>WATCHTOWER</strong>
            <div className="wd-chips"><span>[{state}]</span><span>[REFRESH 10S]</span><span>[{wib} WIB]</span></div>
          </div>
        </div>

        <Panel title="MODULES" right={`${pad(SHORTCUTS.length)} TOTAL`} className="wd-grow">
          <div className="wd-th"><span>#</span><span>MODULE</span><span>READOUT</span></div>
          <ul className="wd-list">
            {SHORTCUTS.map(({ href, label, Icon }, i) => (
              <li key={href}>
                <a href={href} target="_blank" rel="noopener noreferrer" onClick={e => openTab(e, href)} className={attn.has(href) ? 'attn' : undefined} title={`${label} (opens in a new tab)`}>
                  <span className="wd-n">[{pad(i + 1)}]</span>
                  <span className="wd-nm"><Icon size={13} strokeWidth={1.6} /><span>{label}</span></span>
                  <span className="wd-rd">{ro[href] ?? ''}</span>
                </a>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel title={<a href="/tools/" target="_blank" rel="noopener noreferrer" className="wd-nano">&gt;_NanoLab</a>} right={`${pad(TOOLS.length)} TOOLS`} className="wd-tl">
          <ToolBars />
        </Panel>
      </div>

      {/* ── centre column ─────────────────────────────────────── */}
      <div className="wd-col">
        <Panel title="CONNECTION GRAPH" className="wd-grow wd-mapp" right={<><span className="wd-clock">[{elapsed}]</span><span className="wd-badge">[{t.state === 'off' ? 'OFFLINE' : 'ACTIVE'}]</span></>}>
          <Graph />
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
