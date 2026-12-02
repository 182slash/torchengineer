'use client'

import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Pause, Pencil, Play, Plus, Square, Trash2, X } from 'lucide-react'
import { Dropdown } from '@/components/ui/Dropdown'
import { adminCall, type Plan } from '@/lib/admin-data'
import { announce } from '@/lib/admin-bus'
import { canonAmount, isValidIso, isoDate, money, showAmount, toMinor } from '@/lib/billing'

// Shared by the Clients page (the "Recurring" part of a client card) and the Recurring page: one editor and one set of buttons, so a plan
// behaves the same everywhere. Every change goes to the database (PUT /api/recurring), so Recurring, Clients, Finance and the invoices the
// plan creates next all read the same numbers. Stop = the plan creates nothing from the next period on (it can be restarted);
// Pause = the same, but meant to be short; Delete = the plan is gone for good. Invoices that were already created are always kept.

export type PlanCycle = Plan['cycle']
export const CYCLE_NAME: Record<PlanCycle, string> = { daily: 'Daily', monthly: 'Monthly', yearly: 'Yearly' }
export const planTotal = (p: Pick<Plan, 'lines' | 'cur'>) => p.lines.reduce((a, l) => a + toMinor(l.price, p.cur), 0)
export type PlanState = 'active' | 'paused' | 'stopped'
export const planState = (p: Pick<Plan, 'active' | 'stopped'>): PlanState => (p.stopped ? 'stopped' : p.active ? 'active' : 'paused')
export const STATE_LABEL: Record<PlanState, string> = { active: 'Active', paused: 'Paused', stopped: 'Stopped' }
export const fmtDay = (iso: string) => (iso ? new Date(iso + 'T00:00:00').toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '')

/** Edit, pause / resume, stop / restart and delete for one plan. `labels` writes the words next to the icons (client card); without it
 *  the buttons are icons only (table row). The parent keeps the list: it gets the saved plan, or the id of a deleted one. */
export function PlanActions({ plan, onChange, onRemoved, labels }: { plan: Plan; onChange: (p: Plan) => void; onRemoved: (id: string) => void; labels?: boolean }) {
  const [busy, setBusy] = useState(false)
  const [edit, setEdit] = useState(false)
  const [err, setErr] = useState('')
  const state = planState(plan)
  const what = `${CYCLE_NAME[plan.cycle].toLowerCase()} plan for ${plan.client?.name || 'this client'}`

  const put = async (body: Record<string, unknown>) => {
    setBusy(true); setErr('')
    const r = await adminCall<{ plan: Plan }>('recurring', 'PUT', `?id=${encodeURIComponent(plan.id)}`, { ...body, today: isoDate(new Date()) })
    setBusy(false)
    if (!r.ok) { setErr('Could not save the change. Try again.'); return }
    onChange(r.data.plan); announce('plans')
  }
  const stop = () => {
    if (confirm(`Stop the ${what}?\n\nIt creates no more invoices from the next period on. Invoices already created are kept. You can restart it later.`)) put({ stop: true })
  }
  const remove = async () => {
    if (!confirm(`Delete the ${what}?\n\nIt is removed for good and creates no more invoices. Invoices already created are kept.`)) return
    setBusy(true); setErr('')
    const r = await adminCall('recurring', 'DELETE', `?id=${encodeURIComponent(plan.id)}`)
    setBusy(false)
    if (!r.ok) { setErr('Could not delete the plan. Try again.'); return }
    onRemoved(plan.id); announce('plans')
  }

  const cls = labels ? 'btn !px-3 !py-2 disabled:opacity-50' : 'btn !px-2.5 !py-2 disabled:opacity-50'
  const txt = (t: string) => (labels ? <span>{t}</span> : null)
  return (
    <>
      <span className="inline-flex flex-wrap items-center gap-2">
        <button type="button" className={cls} disabled={busy} onClick={() => setEdit(true)} aria-label="Edit plan" title="Edit amount, period and charges"><Pencil size={13} />{txt('Edit')}</button>
        {state === 'active'
          ? <button type="button" className={cls} disabled={busy} onClick={() => put({ active: false })} aria-label="Pause plan" title="Pause"><Pause size={13} />{txt('Pause')}</button>
          : <button type="button" className={cls} disabled={busy} onClick={() => put({ active: true })} aria-label={state === 'stopped' ? 'Restart plan' : 'Resume plan'} title={state === 'stopped' ? 'Restart from the next period' : 'Resume from the next period'}><Play size={13} />{txt(state === 'stopped' ? 'Restart' : 'Resume')}</button>}
        {state !== 'stopped' && <button type="button" className={cls} disabled={busy} onClick={stop} aria-label="Stop plan" title="Stop: no more invoices from the next period"><Square size={13} />{txt('Stop')}</button>}
        <button type="button" className={cls} disabled={busy} onClick={remove} aria-label="Delete plan" title="Delete"><Trash2 size={13} />{txt('Delete')}</button>
      </span>
      {err && <p className="mt-2 text-xs" role="alert" style={{ color: 'var(--danger)' }}>{err}</p>}
      {edit && <PlanEditor plan={plan} onClose={() => setEdit(false)} onSaved={onChange} />}
    </>
  )
}

type Row = { key: number; desc: string; price: string }

/** Modal editor: period, next invoice date, payment term, project, the charges (description + amount), notes and payment instructions. */
export function PlanEditor({ plan, onClose, onSaved }: { plan: Plan; onClose: () => void; onSaved: (p: Plan) => void }) {
  const [cycle, setCycle] = useState<PlanCycle>(plan.cycle)
  const [nextDue, setNextDue] = useState(plan.nextDue)
  const [dueDays, setDueDays] = useState(String(plan.dueDays ?? 14))
  const [projectName, setProjectName] = useState(plan.projectName || '')
  const [rows, setRows] = useState<Row[]>(() => (plan.lines.length ? plan.lines : [{ desc: '', price: '' }]).map((l, i) => ({ key: i + 1, desc: l.desc, price: l.price })))
  const [notes, setNotes] = useState(plan.notes || '')
  const [payInfo, setPayInfo] = useState(plan.payInfo || '')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const nextKey = useRef(Math.max(plan.lines.length, 1) + 1)
  const firstField = useRef<HTMLInputElement>(null)
  const state = planState(plan)

  const closeRef = useRef(onClose)
  closeRef.current = onClose
  useEffect(() => {   // once, when the editor opens (a re-render of the parent must not pull the focus back to the first field)
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') closeRef.current() }
    window.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    firstField.current?.focus()
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = prev }
  }, [])

  const setRow = (key: number, patch: Partial<Row>) => { setRows(rs => rs.map(r => (r.key === key ? { ...r, ...patch } : r))); setErr('') }
  const total = rows.reduce((a, r) => a + toMinor(r.price, plan.cur), 0)

  const save = async () => {
    const lines = rows.map(r => ({ desc: r.desc.trim(), price: r.price.replace(/\.$/, '') })).filter(r => r.desc || r.price)
    if (!lines.length || lines.some(l => !l.desc || toMinor(l.price, plan.cur) <= 0)) { setErr('Every charge needs a description and an amount above 0.'); return }
    const days = Number(dueDays)
    if (dueDays.trim() === '' || !Number.isInteger(days) || days < 0 || days > 365) { setErr('The payment term is a whole number of days, from 0 to 365.'); return }
    if (!isValidIso(nextDue)) { setErr('Enter a valid date for the next invoice.'); return }
    // only what changed is sent: sending the date again would reset the plan's billing day (a plan on the 31st would drift to the 28th)
    const body: Record<string, unknown> = { lines, dueDays: days, projectName: projectName.trim(), notes, payInfo }
    if (cycle !== plan.cycle) body.cycle = cycle
    if (nextDue !== plan.nextDue) body.nextDue = nextDue
    setBusy(true); setErr('')
    const r = await adminCall<{ plan: Plan }>('recurring', 'PUT', `?id=${encodeURIComponent(plan.id)}`, body)
    setBusy(false)
    if (r.ok) { announce('plans'); onSaved(r.data.plan); onClose(); return }
    setErr(r.status === 409 ? 'Another plan already exists for this client, project and period. Change the project name or the period.' : 'Could not save. Check the connection and try again.')
  }

  const title = `Edit ${CYCLE_NAME[plan.cycle].toLowerCase()} plan`
  return createPortal(
    <div className="fixed inset-0 z-[900] flex items-end justify-center sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label={title}>
      <div className="absolute inset-0" style={{ background: 'rgba(0,0,0,.62)' }} onClick={onClose} aria-hidden="true" />
      <div className="relative max-h-[92dvh] w-full max-w-xl overflow-y-auto rounded-t-2xl border p-5 sm:rounded-2xl sm:p-7" style={{ borderColor: 'var(--line-strong)', background: 'var(--bg)', color: 'var(--fg)' }}>
        <div className="mb-5 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="t-eyebrow">{title}</p>
            <p className="mt-1 truncate text-lg font-medium">{plan.client?.name}{plan.client?.company ? <span style={{ color: 'var(--muted)', fontWeight: 400 }}> · {plan.client.company}</span> : null}</p>
          </div>
          <button type="button" className="btn !px-2.5 !py-2" onClick={onClose} aria-label="Close"><X size={14} /></button>
        </div>

        {state !== 'active' && <p className="mb-5 rounded-lg border px-3 py-2 text-sm" style={{ borderColor: 'var(--line)', color: 'var(--muted)' }}>This plan is {STATE_LABEL[state].toLowerCase()}. Saving changes does not restart it.</p>}

        <div className="grid gap-5 sm:grid-cols-2">
          <label className="block">
            <span className="t-eyebrow mb-2 block">Period</span>
            <Dropdown label="Period" value={cycle} options={(Object.keys(CYCLE_NAME) as PlanCycle[]).map(c => ({ value: c, label: CYCLE_NAME[c] }))} onChange={v => { setCycle(v as PlanCycle); setErr('') }} />
          </label>
          <label className="block">
            <span className="t-eyebrow mb-2 block">Next invoice date</span>
            <input type="date" value={nextDue} onChange={e => { setNextDue(e.target.value); setErr('') }} className="field" />
          </label>
          <label className="block">
            <span className="t-eyebrow mb-2 block">Payment term (days after issue)</span>
            <input inputMode="numeric" value={dueDays} onChange={e => { setDueDays(e.target.value.replace(/\D/g, '').slice(0, 3)); setErr('') }} className="field tabular-nums" autoComplete="off" />
          </label>
          <label className="block">
            <span className="t-eyebrow mb-2 block">Project</span>
            <input ref={firstField} value={projectName} onChange={e => setProjectName(e.target.value)} className="field" autoComplete="off" />
          </label>
        </div>

        <div className="mt-7">
          <p className="t-eyebrow mb-3">Charges ({plan.cur})</p>
          <div className="space-y-3">
            {rows.map((r, i) => (
              <div key={r.key} className="flex items-end gap-3">
                <input aria-label={`Charge ${i + 1} description`} placeholder="Description" value={r.desc} onChange={e => setRow(r.key, { desc: e.target.value })} className="field min-w-0 flex-1" autoComplete="off" />
                <div className="wf-money w-40 shrink-0 sm:w-48">
                  <span aria-hidden="true">{plan.cur}</span>
                  <input aria-label={`Charge ${i + 1} amount`} inputMode="decimal" placeholder="0" value={showAmount(r.price, plan.cur)} onChange={e => setRow(r.key, { price: canonAmount(e.target.value, plan.cur) })} className="field" autoComplete="off" />
                </div>
                <button type="button" className="wf-chip !px-3 disabled:opacity-30" aria-label="Remove charge" title="Remove charge" disabled={rows.length < 2} onClick={() => setRows(rs => (rs.length > 1 ? rs.filter(x => x.key !== r.key) : rs))}><X size={14} /></button>
              </div>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <button type="button" className="wf-chip" onClick={() => setRows(rs => [...rs, { key: nextKey.current++, desc: '', price: '' }])}><Plus size={14} />Add charge</button>
            <p className="text-right"><span className="t-eyebrow">Per {plan.cycle === 'daily' ? 'day' : plan.cycle === 'yearly' ? 'year' : 'month'}</span> <span className="ml-3 text-xl font-light tabular-nums">{money(total, plan.cur)}</span></p>
          </div>
        </div>

        <div className="mt-7 grid gap-5">
          <label className="block">
            <span className="t-eyebrow mb-2 block">Notes (printed on each invoice)</span>
            <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={2} className="field resize-none" />
          </label>
          <label className="block">
            <span className="t-eyebrow mb-2 block">Payment instructions</span>
            <textarea value={payInfo} onChange={e => setPayInfo(e.target.value)} rows={3} className="field resize-none" />
          </label>
        </div>

        <p className="mt-6 text-xs" style={{ color: 'var(--faint)' }}>Applies to the invoices this plan creates from now on. Invoices that already exist are not changed.</p>
        {err && <p className="mt-3 text-sm" role="alert" style={{ color: 'var(--danger)' }}>↳ {err}</p>}
        <div className="mt-5 flex flex-wrap gap-3">
          <button type="button" className="btn btn-solid disabled:opacity-50" disabled={busy} onClick={save}>{busy ? 'Saving…' : 'Save changes'}</button>
          <button type="button" className="btn" onClick={onClose}>Cancel</button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
