'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { Download, FilePlus2, Link2, Pencil, Plus, Repeat, Search, StickyNote, Trash2, Upload, X } from 'lucide-react'
import { PageShell } from '@/components/ui/PageShell'
import { Gate } from '@/components/pages/BillingView'
import { authHeaders, isUnlocked, lock } from '@/lib/admin-auth'
import { READS_URL } from '@/lib/reads'
import { CLIENT_STORE, STATUSES, adminCall, noteClientIds, type Client, type ClientStatus as Status, type InvoiceRec, type NoteRec, type Plan } from '@/lib/admin-data'
import { money, snapTotal, type Currency } from '@/lib/billing'
import { announce } from '@/lib/admin-bus'
import { Dropdown } from '@/components/ui/Dropdown'
import { CYCLE_NAME, PlanActions, STATE_LABEL, fmtDay, planState, planTotal } from '@/components/pages/PlanEditor'

const STORE = CLIENT_STORE      // legacy / fallback local storage
const REMOTE = !!READS_URL
type Form = Omit<Client, 'id' | 'no' | 'createdAt'>
const EMPTY: Form = { name: '', company: '', phone: '', email: '', address: '', project: '', domain: '', service: '', status: 'Active', startDate: '', notes: '' }

export function ClientsView() {
  const [auth, setAuth] = useState<'check' | 'locked' | 'open'>('check')
  useEffect(() => {
    setAuth(isUnlocked() ? 'open' : 'locked')
  }, [])
  return (
    <PageShell narrow={auth !== 'open'} eyebrow="Admin" title="Clients">
      {auth === 'open' ? <Manager /> : auth === 'locked' ? <Gate onOpen={() => setAuth('open')} /> : null}
    </PageShell>
  )
}

function Manager() {
  const [list, setList] = useState<Client[]>([])
  const [ready, setReady] = useState(false)
  const [form, setForm] = useState<Form>(EMPTY)
  const [editing, setEditing] = useState<string | null>(null)
  const [err, setErr] = useState('')
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState<Status | 'All'>('All')
  const [busy, setBusy] = useState(false)
  const [localCount, setLocalCount] = useState(0)
  const [links, setLinks] = useState<{ notes: NoteRec[]; invoices: InvoiceRec[]; plans: Plan[] } | null>(null)   // what is connected to each client
  const [flash, setFlash] = useState('')                       // /clients/?open=<id>: the card that was asked for glows for a moment
  const fileRef = useRef<HTMLInputElement>(null)
  const formRef = useRef<HTMLFormElement>(null)

  const readLocal = (): Client[] => { try { const v = JSON.parse(localStorage.getItem(STORE) || '[]'); return Array.isArray(v) ? v : [] } catch { return [] } }
  const saveLocal = (next: Client[]) => { setList(next); try { localStorage.setItem(STORE, JSON.stringify(next)) } catch { setErr('Could not save in this browser (storage blocked or full).') } }

  /** Calls the clients API. Returns parsed JSON, or null after showing an error (401 = session expired, back to the login). */
  const call = async (method: string, query = '', body?: unknown): Promise<any> => {
    try {
      const r = await fetch(`${READS_URL}/api/clients${query}`, {
        method, cache: 'no-store',
        headers: { 'Content-Type': 'application/json', ...authHeaders() },
        body: body === undefined ? undefined : JSON.stringify(body),
      })
      if (r.status === 401) { lock(); window.location.reload(); return null }   // session expired: back to the login
      if (!r.ok) { setErr(`Server error (${r.status}).`); return null }
      return await r.json()
    } catch { setErr('Cannot reach the server.'); return null }
  }

  useEffect(() => {
    if (!REMOTE) { setList(readLocal()); setReady(true); return }
    setLocalCount(readLocal().length)
    setReady(true)
  }, [])
  useEffect(() => {
    if (!REMOTE) return
    let stop = false
    call('GET').then(j => { if (!stop && j) { setList(j.clients); setErr('') } })
    return () => { stop = true }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // notes, invoices and recurring plans that point at a client (by id); each one is optional, a missing key just hides that part
  useEffect(() => {
    if (!REMOTE) return
    let stop = false
    Promise.all([adminCall<{ notes: NoteRec[] }>('notes'), adminCall<{ invoices: InvoiceRec[] }>('invoices'), adminCall<{ plans: Plan[] }>('recurring')]).then(([n, i, p]) => {
      if (stop) return
      setLinks({ notes: n.ok ? n.data.notes.map(x => ({ ...x, clientIds: x.clientIds ?? [] })) : [], invoices: i.ok ? i.data.invoices : [], plans: p.ok ? p.data.plans : [] })
    })
    return () => { stop = true }
  }, [])
  useEffect(() => {
    const want = new URLSearchParams(window.location.search).get('open')
    if (!want || !ready || !list.some(c => c.id === want)) return
    requestAnimationFrame(() => document.getElementById(`client-${want}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }))
    setFlash(want); const t = setTimeout(() => setFlash(''), 3500)
    return () => clearTimeout(t)
  }, [ready, list])

  const on = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setForm(f => ({ ...f, [e.target.name]: e.target.value }))

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (busy) return
    if (!form.name.trim()) { setErr('Client name is required.'); return }
    if (form.email && !/^\S+@\S+\.\S+$/.test(form.email)) { setErr('Email looks invalid.'); return }
    setErr('')
    const clean = Object.fromEntries(Object.entries(form).map(([k, v]) => [k, typeof v === 'string' ? v.trim() : v])) as Form
    if (REMOTE) {
      setBusy(true)
      const j = editing ? await call('PUT', `?id=${encodeURIComponent(editing)}`, clean) : await call('POST', '', clean)
      setBusy(false)
      if (!j?.client) return
      setList(l => (editing ? l.map(c => (c.id === editing ? j.client : c)) : [j.client, ...l]))
    } else if (editing) saveLocal(list.map(c => (c.id === editing ? { ...c, ...clean } : c)))
    else {
      const no = list.reduce((m, c) => Math.max(m, c.no), 0) + 1
      saveLocal([{ ...clean, id: crypto.randomUUID(), no, createdAt: new Date().toISOString() }, ...list])
    }
    setForm(EMPTY); setEditing(null)
  }
  const edit = (c: Client) => {
    const { id, no, createdAt, ...rest } = c
    setForm(rest); setEditing(id); setErr('')
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
  const remove = async (c: Client) => {
    const running = links?.plans.filter(p => p.clientId === c.id && p.active).length ?? 0
    if (!confirm(running ? `Delete ${c.name}?\n\nTheir ${running} active recurring plan${running === 1 ? ' is' : 's are'} stopped, so no more invoices are created for them.` : `Delete ${c.name}?`)) return
    if (REMOTE) {
      const j = await call('DELETE', `?id=${encodeURIComponent(c.id)}`); if (!j) return
      setList(l => l.filter(x => x.id !== c.id))
      setLinks(l => l && { ...l, plans: l.plans.map(p => (p.clientId === c.id ? { ...p, active: false, stopped: true } : p)) })
      announce('clients'); announce('plans')
    } else saveLocal(list.filter(x => x.id !== c.id))
  }
  /** A plan was edited, paused, stopped or restarted in a client card: keep the list the cards read from in step (the database already has it). */
  const planChanged = (p: Plan) => setLinks(l => l && { ...l, plans: l.plans.map(x => (x.id === p.id ? p : x)) })
  const planRemoved = (id: string) => setLinks(l => l && { ...l, plans: l.plans.filter(x => x.id !== id) })
  const cancel = () => { setForm(EMPTY); setEditing(null); setErr('') }

  const exportJson = () => {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([JSON.stringify(list, null, 2)], { type: 'application/json' }))
    a.download = `torch-clients-${new Date().toISOString().slice(0, 10)}.json`; a.click(); URL.revokeObjectURL(a.href)
  }
  const importItems = async (items: Client[]) => {
    if (REMOTE) {
      setBusy(true); const j = await call('POST', '', items); setBusy(false)
      if (j?.clients) setList(l => [...j.clients.slice().reverse(), ...l])
      return !!j
    }
    const have = new Set(list.map(c => c.id))
    saveLocal([...list, ...items.filter(c => !have.has(c.id))]); return true
  }
  const importJson = async (f?: File) => {
    if (!f) return
    try {
      const v = JSON.parse(await f.text())
      if (!Array.isArray(v) || v.some(c => !c || typeof c.name !== 'string')) throw new Error()
      await importItems(v)
    } catch { setErr('That file is not a valid clients export.') }
    if (fileRef.current) fileRef.current.value = ''
  }
  const uploadLocal = async () => {
    const items = readLocal()
    if (items.length && (await importItems(items))) { try { localStorage.removeItem(STORE) } catch { /* ignore */ } setLocalCount(0) }
  }

  const shown = useMemo(() => {
    const s = q.trim().toLowerCase()
    return list.filter(c => (filter === 'All' || c.status === filter) && (!s || [c.name, c.company, c.project, c.domain, c.email, c.phone].join(' ').toLowerCase().includes(s)))
  }, [list, q, filter])

  return (
    <div className="space-y-16">
      <form ref={formRef} onSubmit={submit} noValidate className="space-y-6 rounded-2xl border p-6 sm:p-8" style={{ borderColor: 'var(--line)' }}>
        <p className="t-eyebrow">{editing ? 'Edit client' : 'New client'}</p>
        <div className="grid gap-5 sm:grid-cols-2">
          <L label="Client name *"><input name="name" value={form.name} onChange={on} className="field" autoComplete="off" /></L>
          <L label="Company"><input name="company" value={form.company} onChange={on} className="field" autoComplete="off" /></L>
          <L label="Phone / WhatsApp"><input name="phone" value={form.phone} onChange={on} className="field" inputMode="tel" autoComplete="off" /></L>
          <L label="Email"><input name="email" value={form.email} onChange={on} className="field" inputMode="email" autoComplete="off" /></L>
          <L label="Address" wide><textarea name="address" value={form.address} onChange={on} rows={2} className="field" /></L>
          <L label="Project"><input name="project" value={form.project} onChange={on} className="field" autoComplete="off" /></L>
          <L label="Website domain"><input name="domain" value={form.domain} onChange={on} className="field" placeholder="example.com" autoComplete="off" /></L>
          <L label="Service type"><input name="service" value={form.service} onChange={on} className="field" placeholder="Website, Network, Maintenance…" autoComplete="off" /></L>
          <L label="Status">
            <Dropdown label="Status" value={form.status} options={STATUSES.map(s => ({ value: s, label: s }))} onChange={v => setForm(f => ({ ...f, status: v as Status }))} />
          </L>
          <L label="Start date"><input type="date" name="startDate" value={form.startDate} onChange={on} className="field" /></L>
          <L label="Notes" wide><textarea name="notes" value={form.notes} onChange={on} rows={2} className="field" placeholder="Hosting, renewal date, contract…" /></L>
        </div>
        {err && <p className="text-sm" style={{ color: 'var(--danger)' }}>{err}</p>}
        <div className="flex flex-wrap gap-3">
          <button type="submit" disabled={busy} className="btn btn-solid disabled:opacity-50"><Plus size={14} /> {editing ? 'Save changes' : 'Create'}</button>
          {editing && <button type="button" onClick={cancel} className="btn"><X size={14} /> Cancel</button>}
        </div>
      </form>

      <section>
        {/* toolbar: every control is exactly 48px tall (same as .btn) and vertically centred, so search, filter and buttons share one line */}
        <div className="mb-6 flex flex-wrap items-center gap-3">
          <p className="t-eyebrow w-full sm:mr-auto sm:w-auto">Clients ({shown.length}{shown.length !== list.length ? ` / ${list.length}` : ''})</p>
          <label className="relative block w-full sm:w-auto">
            <Search size={14} className="pointer-events-none absolute left-1 top-1/2 -translate-y-1/2 opacity-60" />
            <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search" aria-label="Search clients" className="field !h-12 !w-full !py-0 !pl-8 !text-sm sm:!w-44" />
          </label>
          <Dropdown compact className="!h-12 !w-full !py-0 sm:!w-36" label="Filter by status" value={filter} options={['All', ...STATUSES].map(s => ({ value: s, label: s }))} onChange={v => setFilter(v as Status | 'All')} />
          <div className="grid w-full grid-cols-2 gap-3 sm:contents">
            <button type="button" onClick={exportJson} disabled={!list.length} className="btn disabled:opacity-40"><Download size={14} /> Export</button>
            <button type="button" onClick={() => fileRef.current?.click()} className="btn"><Upload size={14} /> Import</button>
          </div>
          <input ref={fileRef} type="file" accept="application/json" hidden onChange={e => importJson(e.target.files?.[0])} />
        </div>

        {REMOTE && localCount > 0 && (
          <button type="button" onClick={uploadLocal} disabled={busy} className="btn mb-6"><Upload size={14} /> Upload {localCount} client(s) saved in this browser to the database</button>
        )}
        {!ready ? null : shown.length === 0 ? (
          <p className="text-sm" style={{ color: 'var(--faint)' }}>{list.length ? 'No match.' : 'No clients yet. Fill the form above and click Create.'}</p>
        ) : (
          <div className="grid gap-6 md:grid-cols-2">
            {shown.map(c => <IdCard key={c.id} c={c} flash={flash === c.id} links={links && {
              notes: links.notes.filter(n => noteClientIds(n, list).includes(c.id)), invoices: links.invoices.filter(x => x.clientId === c.id), plans: links.plans.filter(x => x.clientId === c.id),
            }} onEdit={() => edit(c)} onDelete={() => remove(c)} onPlan={planChanged} onPlanGone={planRemoved} />)}
          </div>
        )}
        <p className="mt-8 text-xs" style={{ color: 'var(--faint)' }}>{REMOTE ? 'Stored in your database (Neon) via the reads-api.' : 'Saved in this browser only (reads-api not configured). Use Export to back up.'}</p>
      </section>
    </div>
  )
}

function L({ label, children, wide }: { label: string; children: React.ReactNode; wide?: boolean }) {
  return (
    <label className={`block ${wide ? 'sm:col-span-2' : ''}`}>
      <span className="t-eyebrow mb-2 block">{label}</span>
      {children}
    </label>
  )
}

const initials = (n: string) => n.split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]?.toUpperCase()).join('') || '?'
const fmtDate = (iso: string) => (iso ? new Date(iso + (iso.length === 10 ? 'T00:00:00' : '')).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '')

type Connected = { notes: NoteRec[]; invoices: InvoiceRec[]; plans: Plan[] }
const STATUS_TEXT = { draft: 'Draft', issued: 'Issued', paid: 'Paid' } as const

/** "Connected": everything in Notes, Billing and Recurring that points at this client, each item a link to where it lives. */
function ConnectedPanel({ c, links, onPlan, onPlanGone }: { c: Client; links: Connected; onPlan: (p: Plan) => void; onPlanGone: (id: string) => void }) {
  const bills = links.invoices.filter(i => i.kind === 'invoice')
  const sum = (list: InvoiceRec[]) => { const t: Partial<Record<Currency, number>> = {}; for (const i of list) t[i.snap.cur] = (t[i.snap.cur] ?? 0) + snapTotal(i.snap); return (Object.entries(t) as [Currency, number][]).map(([cur, n]) => money(n, cur)).join(' · ') }
  const owed = bills.filter(i => i.status === 'issued')
  const row = 'flex items-center justify-between gap-3 py-1'
  return (
    <div className="mx-5 mb-4 rounded-xl border p-4 text-sm" style={{ borderColor: 'var(--line)' }}>
      <p className="t-eyebrow mb-3 inline-flex items-center gap-1.5"><Link2 size={12} /> Connected</p>
      <div className="space-y-4">
        <div>
          <p className="flex items-center gap-1.5 font-medium"><StickyNote size={13} /> Notes <span className="tabular-nums" style={{ color: 'var(--faint)' }}>{links.notes.length}</span></p>
          <ul className="mt-1">{links.notes.slice(0, 3).map(n => <li key={n.id} className={row}><a href={`/notes/?open=${encodeURIComponent(n.id)}`} className="truncate underline-offset-2 hover:underline">{n.title || 'Untitled'}</a></li>)}</ul>
          {links.notes.length > 3 && <a href={`/notes/?client=${encodeURIComponent(c.id)}`} className="text-xs underline underline-offset-4" style={{ color: 'var(--muted)' }}>All {links.notes.length} notes</a>}
        </div>
        <div>
          <p className="flex items-center gap-1.5 font-medium"><FilePlus2 size={13} /> Billing <span className="tabular-nums" style={{ color: 'var(--faint)' }}>{links.invoices.length}</span></p>
          <ul className="mt-1">{links.invoices.slice(0, 3).map(i => <li key={i.id} className={row}><a href="/billing/?tab=history" className="truncate font-mono text-[11px] underline-offset-2 hover:underline">{i.number}</a><span className="t-eyebrow shrink-0">{i.kind === 'receipt' ? 'Receipt' : STATUS_TEXT[i.status]}</span></li>)}</ul>
          {links.invoices.length > 3 && <a href="/billing/?tab=history" className="text-xs underline underline-offset-4" style={{ color: 'var(--muted)' }}>All {links.invoices.length} documents</a>}
        </div>
        <div>
          <p className="flex items-center gap-1.5 font-medium"><Repeat size={13} /> Recurring <span className="tabular-nums" style={{ color: 'var(--faint)' }}>{links.plans.length}</span></p>
          {/* each plan can be edited here (period, amount, charges, dates) or paused / stopped / deleted: it is the same record the Recurring page and Finance read */}
          <ul className="mt-2 space-y-3">
            {links.plans.map(p => {
              const st = planState(p)
              return (
                <li key={p.id} className="rounded-lg border p-3" style={{ borderColor: 'var(--line)' }}>
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="min-w-0 truncate font-medium" style={{ opacity: st === 'active' ? 1 : 0.6 }}>{CYCLE_NAME[p.cycle]} · <span className="tabular-nums">{money(planTotal(p), p.cur)}</span></span>
                    <span className="t-eyebrow shrink-0 rounded-full border px-2 py-0.5" style={{ borderColor: st === 'active' ? 'var(--line-strong)' : 'var(--line)', color: st === 'active' ? 'var(--fg)' : 'var(--faint)' }}>{STATE_LABEL[st]}</span>
                  </div>
                  <p className="mt-1 truncate text-xs" style={{ color: 'var(--faint)' }}>
                    {p.projectName || p.lines.map(l => l.desc).join(', ')} · {st === 'stopped' ? `stopped ${fmtDay(p.stoppedAt || '') || ''}`.trim() : st === 'paused' ? 'paused' : `next ${fmtDay(p.nextDue)}`}
                  </p>
                  <div className="mt-3"><PlanActions plan={p} labels onChange={onPlan} onRemoved={onPlanGone} /></div>
                </li>
              )
            })}
          </ul>
          {links.plans.length > 0 && <a href="/recurring/" className="mt-2 inline-block text-xs underline underline-offset-4" style={{ color: 'var(--muted)' }}>All recurring invoices</a>}
        </div>
      </div>
      {bills.length > 0 && <p className="mt-4 border-t pt-3 text-xs" style={{ borderColor: 'var(--line)', color: 'var(--muted)' }}>Invoiced {sum(bills)}{owed.length > 0 && <> · <b>Outstanding {sum(owed)}</b></>}</p>}
      <div className="mt-4 flex flex-wrap gap-2">
        <a href={`/billing/?client=${encodeURIComponent(c.id)}`} className="btn !px-3 !py-2"><FilePlus2 size={13} /> New invoice</a>
        <a href={`/notes/?new=${encodeURIComponent(c.id)}`} className="btn !px-3 !py-2"><StickyNote size={13} /> New note</a>
      </div>
    </div>
  )
}

function IdCard({ c, links, flash, onEdit, onDelete, onPlan, onPlanGone }: { c: Client; links: Connected | null; flash: boolean; onEdit: () => void; onDelete: () => void; onPlan: (p: Plan) => void; onPlanGone: (id: string) => void }) {
  const rows: [string, string][] = [
    ['Project', c.project], ['Domain', c.domain], ['Service', c.service], ['Phone', c.phone], ['Email', c.email], ['Address', c.address], ['Since', fmtDate(c.startDate)],
  ]
  return (
    <article id={`client-${c.id}`} className="flex flex-col overflow-hidden rounded-2xl border transition-shadow duration-500" style={{ borderColor: flash ? 'var(--fg)' : 'var(--line-strong)', background: 'var(--bg-surface, transparent)', boxShadow: flash ? '0 0 0 3px rgba(var(--ink), .25)' : 'none' }}>
      <div className="flex items-center justify-between border-b px-5 py-3" style={{ borderColor: 'var(--line)' }}>
        <img src="/torch-logo.png" alt="Torch" style={{ height: 14, width: 'auto' }} />
        <span className="t-eyebrow">Client ID · TC-{String(c.no).padStart(4, '0')}</span>
      </div>
      <div className="flex gap-4 p-5">
        <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl border text-2xl font-medium" style={{ borderColor: 'var(--line-strong)' }}>{initials(c.name)}</div>
        <div className="min-w-0">
          <h3 className="truncate text-xl font-medium">{c.name}</h3>
          {c.company && <p className="truncate text-sm" style={{ color: 'var(--muted)' }}>{c.company}</p>}
          <span className="t-eyebrow mt-2 inline-block rounded-full border px-3 py-1" style={{ borderColor: 'var(--line-strong)' }}>{c.status}</span>
        </div>
      </div>
      <dl className="grid grid-cols-[5.5rem_1fr] gap-x-3 gap-y-1.5 px-5 pb-4 text-sm">
        {rows.filter(([, v]) => v).map(([k, v]) => (
          <div key={k} className="contents">
            <dt style={{ color: 'var(--faint)' }}>{k}</dt>
            <dd className="break-words">
              {k === 'Domain' ? <a href={`https://${v.replace(/^https?:\/\//, '')}`} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">{v}</a> : v}
            </dd>
          </div>
        ))}
      </dl>
      {c.notes && <p className="mx-5 mb-4 rounded-lg border px-3 py-2 text-xs" style={{ borderColor: 'var(--line)', color: 'var(--muted)' }}>{c.notes}</p>}
      {links && <ConnectedPanel c={c} links={links} onPlan={onPlan} onPlanGone={onPlanGone} />}
      <div className="mt-auto flex items-center justify-between border-t px-5 py-3" style={{ borderColor: 'var(--line)' }}>
        <span aria-hidden className="h-6 w-40 max-w-[50%]" style={{ background: 'repeating-linear-gradient(90deg, var(--fg) 0 2px, transparent 2px 4px, var(--fg) 4px 5px, transparent 5px 9px)', opacity: 0.55 }} />
        <span className="flex gap-2">
          <button type="button" onClick={onEdit} aria-label="Edit" className="btn !px-3 !py-2"><Pencil size={13} /></button>
          <button type="button" onClick={onDelete} aria-label="Delete" className="btn !px-3 !py-2"><Trash2 size={13} /></button>
        </span>
      </div>
    </article>
  )
}
