'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Repeat } from 'lucide-react'
import { PageShell } from '@/components/ui/PageShell'
import { Gate } from '@/components/pages/BillingView'
import { isUnlocked } from '@/lib/admin-auth'
import { REMOTE, adminCall, type Plan } from '@/lib/admin-data'
import { isoDate, money, type Currency } from '@/lib/billing'
import { announce } from '@/lib/admin-bus'
import { Dropdown } from '@/components/ui/Dropdown'
import { CYCLE_NAME, PlanActions, STATE_LABEL, planState, planTotal } from '@/components/pages/PlanEditor'

// Recurring invoices: plans are created by the Billing page (a charge set to Daily / Monthly / Yearly, then Download or Save draft).
// Opening this page asks the server to write a DRAFT invoice for every period that has come due, so the history is always up to date.
// Each plan can be edited (Edit), paused / resumed, STOPPED (no more invoices from the next period on; Restart brings it back) or deleted. The same
// editor and buttons are on the client cards (Clients page): it is one record, so a change in either place shows in the other and in Finance.

export function RecurringView() {
  const [auth, setAuth] = useState<'check' | 'locked' | 'open'>('check')
  useEffect(() => { setAuth(isUnlocked() ? 'open' : 'locked') }, [])
  return (
    <PageShell narrow={auth !== 'open'} eyebrow="Admin" title="Recurring invoices">
      {auth === 'open' ? <Plans /> : auth === 'locked' ? <Gate onOpen={() => setAuth('open')} /> : null}
    </PageShell>
  )
}

const fmt = (iso: string) => (iso ? new Date(iso + 'T00:00:00').toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '')
const daysUntil = (iso: string) => Math.round((Date.parse(iso + 'T00:00:00') - Date.parse(isoDate(new Date()) + 'T00:00:00')) / 86400000)
/** Roughly what one plan brings in per month, so plans with different periods can be added up. */
const perMonth = (p: Plan) => planTotal(p) * (p.cycle === 'daily' ? 30 : p.cycle === 'yearly' ? 1 / 12 : 1)

function Plans() {
  const [plans, setPlans] = useState<Plan[] | null>(null)
  const [made, setMade] = useState<{ number: string; issue: string }[]>([])
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState('')

  const load = useCallback(async () => {
    const r = await adminCall<{ plans: Plan[] }>('recurring')
    if (r.ok) { setPlans(r.data.plans); setErr('') } else setErr('Cannot reach the server.')
  }, [])

  // opening the page = bill every period that has come due (drafts), then show the plans
  const ran = useRef(false)   // once per visit (React may run effects twice in development; a second, empty answer must not hide the first)
  useEffect(() => {
    if (!REMOTE || ran.current) return
    ran.current = true
    ;(async () => {
      const run = await adminCall<{ created: { number: string; issue: string }[] }>('recurring', 'POST', `?action=run&today=${isoDate(new Date())}`)
      if (run.ok) { setMade(run.data.created); if (run.data.created.length) announce('invoices') }
      await load()
    })()
  }, [load])

  const patch = async (p: Plan, body: Record<string, unknown>) => {
    setBusy(p.id)
    const r = await adminCall<{ plan: Plan }>('recurring', 'PUT', `?id=${encodeURIComponent(p.id)}`, body)
    setBusy('')
    if (r.ok) { setPlans(l => (l ?? []).map(x => (x.id === p.id ? r.data.plan : x))); announce('plans') } else setErr('Could not save the change.')
  }
  const changed = (p: Plan) => setPlans(l => (l ?? []).map(x => (x.id === p.id ? p : x)))
  const removed = (id: string) => setPlans(l => (l ?? []).filter(x => x.id !== id))

  const active = useMemo(() => (plans ?? []).filter(p => p.active), [plans])
  const monthly = useMemo(() => {
    const t: Partial<Record<Currency, number>> = {}
    for (const p of active) t[p.cur] = (t[p.cur] ?? 0) + perMonth(p)
    return t
  }, [active])

  if (!REMOTE) return <p className="max-w-xl text-[1.05rem] leading-[1.8]" style={{ color: 'var(--body-text)' }}>Recurring invoices are stored in the database, so they need the reads-api. Set <code>NEXT_PUBLIC_READS_URL</code> and rebuild (see reads-api/README.md).</p>

  return (
    <div className="space-y-10">
      {made.length > 0 && (
        <div role="status" className="rounded-2xl border p-5" style={{ borderColor: 'var(--fg)' }}>
          <p className="font-medium">{made.length} draft invoice{made.length === 1 ? '' : 's'} created from your recurring plans.</p>
          <p className="mt-1 text-sm" style={{ color: 'var(--muted)' }}>{made.slice(0, 6).map(m => m.number).join(' · ')}{made.length > 6 ? ` · +${made.length - 6} more` : ''}</p>
          <a href="/billing/?tab=history" className="btn mt-4 inline-flex">Review in billing history</a>
        </div>
      )}
      {err && <p className="text-sm" role="alert" style={{ color: 'var(--danger)' }}>{err}</p>}

      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Active plans" value={String(active.length)} sub={plans ? `${plans.filter(p => !p.active && !p.stopped).length} paused · ${plans.filter(p => p.stopped).length} stopped` : ''} />
        <Stat label="Est. per month" value={Object.keys(monthly).length ? (Object.entries(monthly) as [Currency, number][]).map(([c, n]) => money(Math.round(n), c)).join(' · ') : '—'} sub="Yearly ÷ 12, daily × 30" />
        <Stat label="Next due" value={active.length ? fmt([...active].sort((a, b) => a.nextDue.localeCompare(b.nextDue))[0].nextDue) : '—'} sub={active.length ? (() => { const n = daysUntil([...active].sort((a, b) => a.nextDue.localeCompare(b.nextDue))[0].nextDue); return n < 0 ? `${-n} days overdue` : n === 0 ? 'today' : `in ${n} days` })() : ''} />
      </div>

      {plans === null ? <p className="text-sm" style={{ color: 'var(--faint)' }}>Loading…</p> : plans.length === 0 ? (
        <div className="rounded-2xl border p-8" style={{ borderColor: 'var(--line)' }}>
          <p className="t-eyebrow">No recurring plans yet</p>
          <p className="mt-3 max-w-xl leading-[1.8]" style={{ color: 'var(--body-text)' }}>
            On the <a href="/billing/" className="underline underline-offset-4">Billing</a> page, set a charge to <b>Daily</b>, <b>Monthly</b> or <b>Yearly</b>, then download the invoice or press Save draft. The plan appears here, and from then on this page writes each new invoice for you when it is due.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border" style={{ borderColor: 'var(--line)' }}>
          <table className="w-full min-w-[1120px] border-collapse text-sm">
            <thead>
              <tr className="border-b" style={{ borderColor: 'var(--line)' }}>
                {['Client', 'Project', 'Charges', 'Period', 'Amount', 'Next invoice', 'Status', ''].map((h, i) => <th key={i} className={`whitespace-nowrap px-3 py-3 text-left font-normal t-eyebrow ${h === 'Amount' ? 'text-right' : ''}`}>{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {plans.map(p => {
                const n = daysUntil(p.nextDue)
                return (
                  <tr key={p.id} className="border-b align-middle last:border-0" style={{ borderColor: 'var(--line)', opacity: p.active ? 1 : 0.55 }}>
                    <td className="min-w-[10rem] px-3 py-3">
                      {p.clientId ? <a href={`/clients/?open=${encodeURIComponent(p.clientId)}`} className="font-medium underline-offset-2 hover:underline">{p.client.name}</a> : <span className="font-medium">{p.client.name}</span>}
                      {p.client.company && <span className="block text-xs" style={{ color: 'var(--faint)' }}>{p.client.company}</span>}
                    </td>
                    <td className="min-w-[10rem] px-3 py-3">{p.projectName || <span style={{ color: 'var(--faint)' }}>—</span>}{p.typeName && <span className="block text-xs" style={{ color: 'var(--faint)' }}>{p.typeName}</span>}</td>
                    <td className="min-w-[12rem] px-3 py-3 text-xs" style={{ color: 'var(--muted)' }}>{p.lines.map(l => l.desc).join(', ')}</td>
                    <td className="whitespace-nowrap px-3 py-3">
                      <Dropdown compact className="!w-32" label="Period" value={p.cycle} disabled={busy === p.id || !!p.stopped} options={(Object.keys(CYCLE_NAME) as Plan['cycle'][]).map(c => ({ value: c, label: CYCLE_NAME[c] }))} onChange={v => patch(p, { cycle: v })} />
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-right tabular-nums">{money(planTotal(p), p.cur)}</td>
                    <td className="whitespace-nowrap px-3 py-3">
                      <input type="date" value={p.nextDue} disabled={busy === p.id || !!p.stopped} onChange={e => e.target.value && patch(p, { nextDue: e.target.value })} aria-label="Next invoice date" className="field !w-40 !py-1.5 text-sm" />
                      <span className="mt-1 block text-xs" style={{ color: n < 0 ? 'var(--danger)' : 'var(--faint)' }}>{p.stopped ? 'stopped' : !p.active ? 'paused' : n < 0 ? `${-n} days overdue` : n === 0 ? 'due today' : `in ${n} day${n === 1 ? '' : 's'}`} · {p.generated} created</span>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3"><span className="inline-flex items-center gap-1.5"><Repeat size={12} />{STATE_LABEL[planState(p)]}</span></td>
                    <td className="whitespace-nowrap px-3 py-3 text-right"><div className="[&>span]:!flex-nowrap [&>span]:!justify-end"><PlanActions plan={p} onChange={changed} onRemoved={removed} /></div></td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
      <p className="text-xs" style={{ color: 'var(--faint)' }}>Invoices are created as <b>Draft</b> with the plan&apos;s client, project and charges. Review, then download or send them from the billing history. Use <b>Edit</b> to change the period, the amount or the charges (the same editor is on the client&apos;s card in <a href="/clients/" className="underline underline-offset-4">Clients</a>). <b>Stop</b> ends a plan: it creates nothing from the next period on, and <b>Restart</b> brings it back from the next future date, without billing the periods it missed.</p>
    </div>
  )
}

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-2xl border p-5" style={{ borderColor: 'var(--line)' }}>
      <p className="t-eyebrow">{label}</p>
      <p className="mt-3 text-2xl font-light tabular-nums">{value}</p>
      {sub && <p className="mt-1 text-xs" style={{ color: 'var(--faint)' }}>{sub}</p>}
    </div>
  )
}
