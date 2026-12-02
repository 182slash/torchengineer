'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { PageShell } from '@/components/ui/PageShell'
import { Gate } from '@/components/pages/BillingView'
import { isUnlocked } from '@/lib/admin-auth'
import { REMOTE, adminCall, type InvoiceRec, type Plan } from '@/lib/admin-data'
import { isoDate, money, snapTotal, toMinor, type Currency } from '@/lib/billing'
import { listen } from '@/lib/admin-bus'

// Finance (/finance/): money in, money still owed and where it comes from, read from the same invoices and recurring plans as Billing.
// Only invoices are counted (a receipt just confirms an invoice, so adding it too would count the money twice). Amounts in
// different currencies are never added together: pick IDR or USD at the top.

export function FinanceView() {
  const [auth, setAuth] = useState<'check' | 'locked' | 'open'>('check')
  useEffect(() => { setAuth(isUnlocked() ? 'open' : 'locked') }, [])
  return (
    <PageShell narrow={auth !== 'open'} eyebrow="Admin" title="Finance">
      {auth === 'open' ? <Dashboard /> : auth === 'locked' ? <Gate onOpen={() => setAuth('open')} /> : null}
    </PageShell>
  )
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const RANGES = [{ n: 3, label: '3 months' }, { n: 6, label: '6 months' }, { n: 12, label: '12 months' }]
const monthKey = (iso: string) => iso.slice(0, 7)
const planMonthly = (p: Plan) => p.lines.reduce((a, l) => a + toMinor(l.price, p.cur), 0) * (p.cycle === 'daily' ? 30 : p.cycle === 'yearly' ? 1 / 12 : 1)
/** Day a paid invoice was settled: the paid date when known, otherwise the day it was marked paid. */
const paidDay = (r: InvoiceRec) => (r.snap.paidOn && /^\d{4}-\d{2}-\d{2}$/.test(r.snap.paidOn) ? r.snap.paidOn : r.updatedAt.slice(0, 10))
const fmtDate = (iso: string) => (iso ? new Date(iso + 'T00:00:00').toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '')
const compact = (minor: number, cur: Currency) => {
  const v = cur === 'IDR' ? minor : minor / 100
  const a = Math.abs(v)
  const s = a >= 1e9 ? (v / 1e9).toFixed(1) + 'B' : a >= 1e6 ? (v / 1e6).toFixed(1) + 'M' : a >= 1e3 ? (v / 1e3).toFixed(0) + 'K' : String(Math.round(v))
  return (cur === 'IDR' ? 'Rp ' : '$') + s.replace('.0', '')
}

function Dashboard() {
  const [rows, setRows] = useState<InvoiceRec[] | null>(null)
  const [plans, setPlans] = useState<Plan[]>([])
  const [err, setErr] = useState('')
  const [cur, setCur] = useState<Currency | null>(null)
  const [range, setRange] = useState(6)

  // Loads the numbers, and loads them again whenever something may have changed: the moment Billing / Recurring / Clients announce a change
  // (e.g. an invoice deleted from the history), when this tab gets focus back, and every 45 s. So the statistics follow the database.
  const have = useRef(false)
  const load = useCallback(async () => {
    const [a, b] = await Promise.all([adminCall<{ invoices: InvoiceRec[] }>('invoices'), adminCall<{ plans: Plan[] }>('recurring')])
    if (a.ok) { have.current = true; setRows(a.data.invoices); setErr('') } else if (!have.current) setErr('Cannot reach the server.')
    if (b.ok) setPlans(b.data.plans)
  }, [])
  useEffect(() => {
    if (!REMOTE) return
    load()
    const again = () => { if (document.visibilityState === 'visible') load() }
    const t = setInterval(again, 45_000)
    document.addEventListener('visibilitychange', again)
    window.addEventListener('focus', again)
    const off = listen(() => load())
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', again); window.removeEventListener('focus', again); off() }
  }, [load])

  const invoices = useMemo(() => (rows ?? []).filter(r => r.kind === 'invoice'), [rows])
  const currencies = useMemo(() => {
    const s = new Set<Currency>([...invoices.map(r => r.snap.cur), ...plans.map(p => p.cur)])
    return (['IDR', 'USD'] as Currency[]).filter(c => s.has(c))
  }, [invoices, plans])
  const active: Currency = cur && currencies.includes(cur) ? cur : currencies[0] ?? 'IDR'

  const d = useMemo(() => {
    const today = isoDate(new Date())
    const mine = invoices.filter(r => r.snap.cur === active)
    const paid = mine.filter(r => r.status === 'paid'), issued = mine.filter(r => r.status === 'issued'), draft = mine.filter(r => r.status === 'draft')
    const sum = (l: InvoiceRec[]) => l.reduce((a, r) => a + snapTotal(r.snap), 0)
    const overdue = issued.filter(r => r.snap.due && r.snap.due < today)

    // months shown: the last `range` months, ending this month
    const now = new Date()
    const keys: string[] = []
    for (let i = range - 1; i >= 0; i--) { const m = new Date(now.getFullYear(), now.getMonth() - i, 1); keys.push(`${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, '0')}`) }
    const bars = keys.map(k => ({
      k, label: MONTHS[Number(k.slice(5)) - 1],
      paid: sum(mine.filter(r => r.status === 'paid' && monthKey(paidDay(r)) === k)),   // money that arrived that month
      issued: sum(mine.filter(r => r.status === 'issued' && monthKey(r.snap.issue || r.createdAt) === k)),
      draft: sum(mine.filter(r => r.status === 'draft' && monthKey(r.snap.issue || r.createdAt) === k)),
    }))
    const inRange = bars.reduce((a, b) => a + b.paid, 0)
    const thisMonth = bars[bars.length - 1]?.paid ?? 0, lastMonth = bars[bars.length - 2]?.paid ?? 0

    // per client: paid and still owed
    const byClient = new Map<string, { name: string; id: string; paid: number; owed: number }>()
    for (const r of [...paid, ...issued]) {
      const key = r.clientId || r.snap.client.name
      const e = byClient.get(key) ?? { name: r.snap.client.company || r.snap.client.name, id: r.clientId, paid: 0, owed: 0 }
      if (r.status === 'paid') e.paid += snapTotal(r.snap); else e.owed += snapTotal(r.snap)
      byClient.set(key, e)
    }
    const clients = [...byClient.values()].sort((a, b) => b.paid + b.owed - (a.paid + a.owed)).slice(0, 6)

    const sent = sum(paid) + sum(issued)
    const settle = paid.map(r => (Date.parse(paidDay(r)) - Date.parse((r.snap.issue || r.createdAt).slice(0, 10))) / 86400000).filter(n => n >= 0)
    const mrr = plans.filter(p => p.active && p.cur === active).reduce((a, p) => a + planMonthly(p), 0)
    const nextPlan = plans.filter(p => p.active && p.cur === active).sort((a, b) => a.nextDue.localeCompare(b.nextDue))[0]
    const oldest = [...overdue].sort((a, b) => a.snap.due.localeCompare(b.snap.due)).slice(0, 5)
    return {
      paid: sum(paid), issued: sum(issued), draft: sum(draft), overdue: sum(overdue), overdueN: overdue.length, issuedN: issued.length, paidN: paid.length, draftN: draft.length,
      bars, inRange, thisMonth, lastMonth, clients, rate: sent ? Math.round((sum(paid) / sent) * 100) : 0,
      avgDays: settle.length ? Math.round(settle.reduce((a, b) => a + b, 0) / settle.length) : null, mrr, nextPlan, oldest, today,
    }
  }, [invoices, plans, active, range])

  if (!REMOTE) return <p className="max-w-xl text-[1.05rem] leading-[1.8]" style={{ color: 'var(--body-text)' }}>Finance reads your invoices from the database, so it needs the reads-api. Set <code>NEXT_PUBLIC_READS_URL</code> and rebuild (see reads-api/README.md).</p>
  if (err) return <p role="alert" className="text-sm" style={{ color: 'var(--muted)' }}>{err}</p>
  if (!rows) return <p className="text-sm" style={{ color: 'var(--muted)' }}>Loading…</p>

  const delta = d.lastMonth && d.thisMonth ? Math.round(((d.thisMonth - d.lastMonth) / d.lastMonth) * 100) : null
  const max = Math.max(1, ...d.bars.map(b => b.paid + b.issued + b.draft))

  return (
    <div className="space-y-10">
      <div className="flex flex-wrap items-center gap-3">
        {currencies.length > 1 && (
          <div role="group" aria-label="Currency" className="flex gap-2">
            {currencies.map(c => <Chip key={c} on={c === active} onClick={() => setCur(c)}>{c}</Chip>)}
          </div>
        )}
        <div role="group" aria-label="Range" className="flex gap-2 sm:ml-auto">
          {RANGES.map(r => <Chip key={r.n} on={r.n === range} onClick={() => setRange(r.n)}>{r.label}</Chip>)}
        </div>
      </div>

      {invoices.length === 0 ? (
        <p className="max-w-xl text-[1.05rem] leading-[1.8]" style={{ color: 'var(--body-text)' }}>No invoices yet. Create one on the <Link href="/billing/" className="underline">Billing</Link> page and it shows up here.</p>
      ) : (<>
        <section aria-label="Totals" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Tile label="Money in (paid)" value={money(d.paid, active)} note={`${d.paidN} paid invoice${d.paidN === 1 ? '' : 's'}`} strong />
          <Tile label="Unpaid (issued)" value={money(d.issued, active)} note={`${d.issuedN} waiting for payment`} />
          <Tile label="Overdue" value={money(d.overdue, active)} note={d.overdueN ? `${d.overdueN} past the due date` : 'Nothing overdue'} warn={d.overdueN > 0} />
          <Tile label="Draft (not sent)" value={money(d.draft, active)} note={`${d.draftN} draft${d.draftN === 1 ? '' : 's'}`} />
        </section>

        <section aria-label="Money in by month" className="rounded-2xl border p-5 sm:p-7" style={{ borderColor: 'var(--border, rgba(127,127,127,.3))' }}>
          <div className="mb-6 flex flex-wrap items-baseline gap-x-6 gap-y-1">
            <h2 className="font-mono text-[0.7rem] uppercase tracking-[0.2em]" style={{ color: 'var(--muted)' }}>Money in by month</h2>
            <p className="text-sm" style={{ color: 'var(--muted)' }}>
              {money(d.inRange, active)} received in {range} months
              {delta !== null && <> · this month {delta >= 0 ? '+' : ''}{delta}% vs last</>}
            </p>
          </div>
          <Bars bars={d.bars} max={max} cur={active} />
          <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-xs" style={{ color: 'var(--muted)' }}>
            <Key fill="var(--fg)" label="Paid (month received)" />
            <Key fill="url(#fin-hatch)" label="Issued, unpaid" hatch />
            <Key fill="transparent" label="Draft" dashed />
          </div>
        </section>

        <section className="grid gap-6 lg:grid-cols-2">
          <Panel title="Health">
            <Row k="Collection rate" v={`${d.rate}%`} note="paid ÷ everything sent" />
            <Row k="Average time to get paid" v={d.avgDays === null ? '—' : `${d.avgDays} day${d.avgDays === 1 ? '' : 's'}`} note="invoice date → paid" />
            <Row k="Recurring income / month" v={money(Math.round(d.mrr), active)} note={d.nextPlan ? `next bill ${fmtDate(d.nextPlan.nextDue)}` : 'no active plans'} />
            <Row k="Expected next 12 months (recurring)" v={money(Math.round(d.mrr * 12), active)} note="if every plan keeps running" />
          </Panel>
          <Panel title="Needs attention">
            {d.oldest.length === 0 ? <p className="text-sm" style={{ color: 'var(--muted)' }}>No overdue invoices.</p> : d.oldest.map(r => {
              const late = Math.round((Date.parse(d.today) - Date.parse(r.snap.due)) / 86400000)
              return <Row key={r.id} k={r.snap.client.company || r.snap.client.name} v={money(snapTotal(r.snap), active)} note={`${r.number} · ${late} day${late === 1 ? '' : 's'} late`} href={`/billing/?tab=history`} />
            })}
          </Panel>
        </section>

        <Panel title="Top clients">
          {d.clients.length === 0 ? <p className="text-sm" style={{ color: 'var(--muted)' }}>No paid or issued invoices yet.</p> : d.clients.map(c => {
            const top = Math.max(1, ...d.clients.map(x => x.paid + x.owed))
            return (
              <div key={c.id || c.name} className="py-2">
                <div className="flex items-baseline justify-between gap-4 text-sm">
                  {c.id ? <Link href={`/clients/?open=${encodeURIComponent(c.id)}`} className="underline-offset-4 hover:underline">{c.name}</Link> : <span>{c.name}</span>}
                  <span className="tabular-nums">{money(c.paid, active)}{c.owed > 0 && <span style={{ color: 'var(--muted)' }}> · owes {money(c.owed, active)}</span>}</span>
                </div>
                <div className="mt-2 flex h-1.5 overflow-hidden rounded-full" style={{ background: 'rgba(127,127,127,.18)' }}>
                  <span style={{ width: `${(c.paid / top) * 100}%`, background: 'var(--fg)' }} />
                  <span style={{ width: `${(c.owed / top) * 100}%`, background: 'rgba(127,127,127,.6)' }} />
                </div>
              </div>
            )
          })}
        </Panel>
      </>)}
    </div>
  )
}

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return <button type="button" onClick={onClick} aria-pressed={on} className="rounded-full border px-4 py-1.5 text-sm transition-colors" style={on ? { background: 'var(--fg)', color: 'var(--bg)', borderColor: 'var(--fg)' } : { borderColor: 'rgba(127,127,127,.4)' }}>{children}</button>
}
function Tile({ label, value, note, strong, warn }: { label: string; value: string; note: string; strong?: boolean; warn?: boolean }) {
  return (
    <div className="rounded-2xl border p-5" style={{ borderColor: strong ? 'var(--fg)' : 'rgba(127,127,127,.3)' }}>
      <p className="font-mono text-[0.68rem] uppercase tracking-[0.18em]" style={{ color: 'var(--muted)' }}>{label}</p>
      <p className="mt-3 break-words text-2xl font-light tabular-nums sm:text-[1.7rem]">{value}</p>
      <p className="mt-2 text-xs" style={{ color: warn ? 'var(--fg)' : 'var(--muted)', fontWeight: warn ? 600 : 400 }}>{note}</p>
    </div>
  )
}
function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border p-5 sm:p-7" style={{ borderColor: 'rgba(127,127,127,.3)' }}>
      <h2 className="mb-3 font-mono text-[0.7rem] uppercase tracking-[0.2em]" style={{ color: 'var(--muted)' }}>{title}</h2>
      <div className="divide-y" style={{ borderColor: 'rgba(127,127,127,.2)' }}>{children}</div>
    </div>
  )
}
function Row({ k, v, note, href }: { k: string; v: string; note?: string; href?: string }) {
  const inner = (<>
    <span className="min-w-0"><span className="block truncate text-sm">{k}</span>{note && <span className="block text-xs" style={{ color: 'var(--muted)' }}>{note}</span>}</span>
    <span className="shrink-0 tabular-nums">{v}</span>
  </>)
  const cls = 'flex items-baseline justify-between gap-4 py-3'
  return href ? <Link href={href} className={cls}>{inner}</Link> : <div className={cls}>{inner}</div>
}
function Key({ fill, label, hatch, dashed }: { fill: string; label: string; hatch?: boolean; dashed?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2">
      <svg width="14" height="14" aria-hidden="true"><rect x="0.5" y="0.5" width="13" height="13" rx="2" fill={fill} stroke="var(--fg)" strokeWidth="1" strokeDasharray={dashed ? '2 2' : undefined} />{hatch && null}</svg>
      {label}
    </span>
  )
}

/** Stacked bars drawn as SVG: paid (solid), issued-unpaid (hatched), draft (dashed outline). */
function Bars({ bars, max, cur }: { bars: { k: string; label: string; paid: number; issued: number; draft: number }[]; max: number; cur: Currency }) {
  // Axis numbers live in their own left gutter so they can never sit on top of a bar (they used to be
  // drawn at the right edge, which collided with the newest bars once 12 months were shown).
  const dense = bars.length > 6
  const W = 720, H = 240, top = 16, bottom = 30, left = 64
  const ch = H - top - bottom, bw = (W - left) / bars.length
  const y = (v: number) => (v / max) * ch
  // keep every bar + month label a readable size on narrow screens: scroll sideways instead of squashing
  const minWidth = Math.max(420, bars.length * 44 + left)
  return (
    <div className="overflow-x-auto">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Money by month: ${bars.map(b => `${b.label} paid ${money(b.paid, cur)}`).join(', ')}`} className="w-full" style={{ minWidth, color: 'var(--fg)' }}>
        <defs>
          <pattern id="fin-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="6" stroke="currentColor" strokeWidth="2" /></pattern>
        </defs>
        {[0, 0.5, 1].map(t => (
          <g key={t}>
            <line x1={left} x2={W} y1={top + ch - ch * t} y2={top + ch - ch * t} stroke="currentColor" opacity=".12" />
            <text x={left - 10} y={top + ch - ch * t + 3.5} textAnchor="end" fontSize="10" fill="currentColor" opacity=".6">{t ? compact(max * t, cur) : '0'}</text>
          </g>
        ))}
        {bars.map((b, i) => {
          const gap = dense ? 0.28 : 0.2
          const x = left + i * bw + bw * gap, w = bw * (1 - gap * 2)
          let acc = 0
          const seg = (v: number, kind: 'paid' | 'issued' | 'draft') => {
            if (v <= 0) return null
            const h = Math.max(2, y(v)), yy = top + ch - acc - h
            acc += h
            const p = { x, y: yy, width: w, height: h, rx: 2 }
            return kind === 'paid' ? <rect {...p} fill="currentColor" /> : kind === 'issued'
              ? <rect {...p} fill="url(#fin-hatch)" stroke="currentColor" strokeWidth="1" />
              : <rect {...p} fill="none" stroke="currentColor" strokeWidth="1" strokeDasharray="3 3" />
          }
          return (
            <g key={b.k}>
              <title>{`${b.label}: paid ${money(b.paid, cur)} · unpaid ${money(b.issued, cur)} · draft ${money(b.draft, cur)}`}</title>
              {seg(b.paid, 'paid')}{seg(b.issued, 'issued')}{seg(b.draft, 'draft')}
              <text x={x + w / 2} y={H - 10} textAnchor="middle" fontSize={dense ? 10 : 11} fill="currentColor" opacity=".7">{b.label}</text>
            </g>
          )
        })}
      </svg>
    </div>
  )
}
