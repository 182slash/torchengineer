'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Download, Pencil, Repeat, Search, Trash2 } from 'lucide-react'
import { BL, isoDate, money, snapTotal, type BillSnap, type Currency } from '@/lib/billing'
import { REMOTE, adminCall, type InvoiceRec, type InvoiceStatus, type Plan } from '@/lib/admin-data'
import { announce } from '@/lib/admin-bus'
import { downloadSnap } from '@/lib/billing-doc'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import { Dropdown } from '@/components/ui/Dropdown'

const STATUS_LIST: InvoiceStatus[] = ['draft', 'issued', 'paid']
const fmtDate = (iso: string, locale: string) => {
  if (!iso) return ''
  const d = new Date(iso.length === 10 ? iso + 'T00:00:00' : iso)
  return d.toLocaleDateString(locale === 'id' ? 'id-ID' : 'en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}
/** The period(s) an invoice bills for: "Monthly + Yearly", or nothing when every charge is one-time. */
const periods = (s: BillSnap, label: Record<string, string>) => [...new Set(s.lines.map(l => l.cycle).filter(c => c !== 'once'))].map(c => label[c]).join(' + ')

/** "Billing history": every saved invoice / receipt, newest first, with a download button at the end of each row. */
export function BillingHistory({ reloadKey, onOpen }: { reloadKey: number; onOpen: (s: BillSnap) => void }) {
  const { locale } = useLanguage()
  const c = BL[locale], h = c.h
  const [rows, setRows] = useState<InvoiceRec[] | null>(null)
  const [err, setErr] = useState('')
  const [q, setQ] = useState('')
  const [status, setStatus] = useState<InvoiceStatus | 'all'>('all')
  const [busy, setBusy] = useState('')

  const load = useCallback(async () => {
    const r = await adminCall<{ invoices: InvoiceRec[] }>('invoices')
    if (r.ok) { setRows(r.data.invoices); setErr('') } else setErr(c.f.saveFail)
  }, [c.f.saveFail])
  useEffect(() => { if (REMOTE) load() }, [load, reloadKey])

  const shown = useMemo(() => {
    const s = q.trim().toLowerCase()
    return (rows ?? []).filter(r => (status === 'all' || r.status === status) &&
      (!s || [r.number, r.snap.client.name, r.snap.client.company, r.snap.projectName, r.snap.typeName].join(' ').toLowerCase().includes(s)))
  }, [rows, q, status])

  const totals = useMemo(() => {
    const t: Partial<Record<Currency, number>> = {}
    for (const r of shown) if (r.kind === 'invoice') t[r.snap.cur] = (t[r.snap.cur] ?? 0) + snapTotal(r.snap)
    return t
  }, [shown])

  const setRowStatus = async (r: InvoiceRec, next: InvoiceStatus) => {
    const j = await adminCall<{ invoice: InvoiceRec }>('invoices', 'PUT', `?id=${encodeURIComponent(r.id)}`, { status: next })
    if (j.ok) { setRows(l => (l ?? []).map(x => (x.id === r.id ? j.data.invoice : x))); announce('invoices') }
  }
  const download = async (r: InvoiceRec, type: 'pdf' | 'png') => {
    setBusy(r.id + type); setErr('')
    try {
      await downloadSnap(r.snap, type)
      if (r.status === 'draft') await setRowStatus(r, 'issued')   // downloading a draft means it is being sent
    } catch { setErr(h.failDl) } finally { setBusy('') }
  }
  /** Deleting an invoice takes it out of the database, so Finance (money in, unpaid, overdue, draft, top clients) no longer counts it: the
   *  Finance page is told right away (announce) and reloads its numbers, also when it is open in another tab. If this invoice started a
   *  recurring plan that is still running, you are asked whether to stop that plan too, so it does not keep billing. */
  const remove = async (r: InvoiceRec) => {
    if (!confirm(h.confirmDelete(r.number))) return
    setErr('')
    const j = await adminCall('invoices', 'DELETE', `?id=${encodeURIComponent(r.id)}`)
    if (!j.ok) { setErr(h.failDelete); return }
    setRows(l => (l ?? []).filter(x => x.id !== r.id))
    announce('invoices')
    if (r.kind !== 'invoice') return
    const pr = await adminCall<{ plans: Plan[] }>('recurring')
    const running = pr.ok ? pr.data.plans.filter(p => p.sourceNo === r.number && p.active) : []
    if (running.length && confirm(h.stopPlansAsk(running.length))) {
      for (const p of running) await adminCall('recurring', 'PUT', `?id=${encodeURIComponent(p.id)}`, { stop: true, today: isoDate(new Date()) })
      announce('plans')
    }
  }

  if (!REMOTE) return <p className="max-w-xl text-[1.05rem] leading-[1.8]" style={{ color: 'var(--body-text)' }}>{c.f.needsApi}</p>

  const th = 'whitespace-nowrap px-3 py-3 text-left font-normal t-eyebrow'
  return (
    // the page gives the history the full wide column, so every column fits without side-scrolling on desktop
    <section className="w-full">
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <p className="t-eyebrow mr-auto">{h.title} ({h.count(shown.length, rows?.length ?? 0)})</p>
        <label className="relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 opacity-60" />
          <input value={q} onChange={e => setQ(e.target.value)} placeholder={h.search} className="field !w-64 !pl-9" autoComplete="off" />
        </label>
        <div className="wf-chips !mt-0" role="group" aria-label={h.cols.status}>
          {(['all', ...STATUS_LIST] as const).map(s => (
            <button key={s} type="button" aria-pressed={status === s} className={`wf-chip ${status === s ? 'on' : ''}`} onClick={() => setStatus(s)}>{s === 'all' ? h.all : h.statuses[s]}</button>
          ))}
        </div>
      </div>
      {err && <p className="mb-4 text-sm" role="alert" style={{ color: 'var(--danger)' }}>{err}</p>}

      {rows === null ? <p className="text-sm" style={{ color: 'var(--faint)' }}>{h.loading}</p> : shown.length === 0 ? (
        <p className="text-sm" style={{ color: 'var(--faint)' }}>{rows.length ? h.noMatch : h.empty}</p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border" style={{ borderColor: 'var(--line)' }}>
          <table className="w-full min-w-[1080px] border-collapse text-sm">
            <thead>
              <tr className="border-b" style={{ borderColor: 'var(--line)' }}>
                <th className={th}>{h.cols.date}</th><th className={th}>{h.cols.no}</th><th className={th}>{h.cols.client}</th><th className={th}>{h.cols.project}</th>
                <th className={th}>{h.cols.period}</th><th className={`${th} text-right`}>{h.cols.total}</th><th className={th}>{h.cols.status}</th>
                <th className={`${th} text-right`}>{locale === 'id' ? 'Aksi' : 'Actions'}</th>
              </tr>
            </thead>
            <tbody>
              {shown.map(r => {
                const s = r.snap, per = periods(s, c.f.cycles)
                return (
                  <tr key={r.id} className="border-b last:border-0 align-middle" style={{ borderColor: 'var(--line)' }}>
                    <td className="whitespace-nowrap px-3 py-3 text-xs tabular-nums">{fmtDate(r.kind === 'receipt' ? s.paidOn || r.createdAt : s.issue || r.createdAt, locale)}</td>
                    <td className="px-3 py-3"><span className="block whitespace-nowrap font-mono text-[11px]">{r.number}</span><span className="t-eyebrow">{h.kinds[r.kind]}</span></td>
                    <td className="min-w-[10rem] max-w-[18rem] px-3 py-3">
                      {r.clientId ? <a href={`/clients/?open=${encodeURIComponent(r.clientId)}`} className="font-medium underline-offset-2 hover:underline">{s.client.name}</a> : <span className="font-medium">{s.client.name}</span>}
                      {s.client.company && <span className="block text-xs" style={{ color: 'var(--faint)' }}>{s.client.company}</span>}
                    </td>
                    <td className="min-w-[9rem] max-w-[16rem] px-3 py-3">
                      {s.projectName || <span style={{ color: 'var(--faint)' }}>—</span>}
                      {s.typeName && <span className="block text-xs" style={{ color: 'var(--faint)' }}>{s.typeName}</span>}
                    </td>
                    <td className="px-3 py-3">
                      {per ? <span className="inline-flex items-center gap-1.5"><Repeat size={12} />{per}</span> : <span style={{ color: 'var(--faint)' }}>—</span>}
                      {r.planId && <span className="t-eyebrow ml-2 rounded-full border px-2 py-0.5" style={{ borderColor: 'var(--line-strong)' }}>{h.recurring}</span>}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-right tabular-nums">{money(snapTotal(s), s.cur)}</td>
                    <td className="whitespace-nowrap px-3 py-3">
                      {r.kind === 'receipt' ? h.statuses.paid : (
                        <Dropdown compact className="!w-32" label={h.cols.status} value={r.status} options={STATUS_LIST.map(x => ({ value: x, label: h.statuses[x] }))} onChange={v => setRowStatus(r, v as InvoiceStatus)} />
                      )}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-right">
                      <div className="inline-flex items-center justify-end gap-2">
                        <button type="button" onClick={() => onOpen(s)} aria-label={h.open} title={h.open} className="btn !px-2.5 !py-2"><Pencil size={13} /></button>
                        <button type="button" onClick={() => remove(r)} aria-label={h.remove} title={h.remove} className="btn !px-2.5 !py-2"><Trash2 size={13} /></button>
                        <span className="mx-1 h-6 w-px" style={{ background: 'var(--line)' }} aria-hidden="true" />
                        <button type="button" disabled={!!busy} onClick={() => download(r, 'pdf')} className="btn btn-solid !px-3 !py-2 disabled:opacity-50" aria-label={`${h.download} PDF`}><Download size={13} /> {busy === r.id + 'pdf' ? '…' : h.pdf}</button>
                        <button type="button" disabled={!!busy} onClick={() => download(r, 'png')} className="btn !px-3 !py-2 disabled:opacity-50" aria-label={`${h.download} PNG`}>{busy === r.id + 'png' ? '…' : h.png}</button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
      {rows !== null && shown.length > 0 && Object.keys(totals).length > 0 && (
        <p className="mt-4 text-right text-sm" style={{ color: 'var(--muted)' }}>
          <span className="t-eyebrow mr-3">{h.totals}</span>
          {(Object.entries(totals) as [Currency, number][]).map(([cur, n]) => money(n, cur)).join(' · ')}
        </p>
      )}
    </section>
  )
}
