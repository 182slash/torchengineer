'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Inbox, Mail, MessageCircle, Phone, RefreshCw, Search, Trash2, UserPlus } from 'lucide-react'
import { PageShell } from '@/components/ui/PageShell'
import { Gate } from '@/components/pages/BillingView'
import { Dropdown } from '@/components/ui/Dropdown'
import { isUnlocked } from '@/lib/admin-auth'
import { LEAD_SOURCE_LABEL, LEAD_STATUSES, REMOTE, ago, adminCall, type Client, type Lead, type LeadStatus } from '@/lib/admin-data'

// Leads inbox: every contact / hardware / website form submission is saved here (the e-mail still goes out as before).
// Work a lead through new → contacted → quoted → won / lost, jot notes, and turn it into a client with one tap.

export function LeadsView() {
  const [auth, setAuth] = useState<'check' | 'locked' | 'open'>('check')
  useEffect(() => { setAuth(isUnlocked() ? 'open' : 'locked') }, [])
  return (
    <PageShell narrow={auth !== 'open'} eyebrow="Admin" title="Leads inbox">
      {auth === 'open' ? <Inboxer /> : auth === 'locked' ? <Gate onOpen={() => setAuth('open')} /> : null}
    </PageShell>
  )
}

const STATUS_LABEL: Record<LeadStatus, string> = { new: 'New', contacted: 'Contacted', quoted: 'Quoted', won: 'Won', lost: 'Lost' }

/** Number for wa.me: digits only; a leading 0 means Indonesia (62). */
function waNumber(phone: string): string {
  const d = phone.replace(/[^\d+]/g, '')
  const digits = d.replace(/\D/g, '')
  if (!digits) return ''
  if (d.startsWith('+')) return digits
  if (digits.startsWith('0')) return '62' + digits.slice(1)
  return digits
}

function Inboxer() {
  const [leads, setLeads] = useState<Lead[] | null>(null)
  const [err, setErr] = useState('')
  const [q, setQ] = useState('')
  const [tab, setTab] = useState<LeadStatus | 'all'>('all')
  const [busy, setBusy] = useState('')

  const load = useCallback(async () => {
    const r = await adminCall<{ leads: Lead[] }>('leads')
    if (r.ok) { setLeads(r.data.leads); setErr('') } else if (r.status !== 401) setErr(r.status === 404 ? 'The reads-api has no /api/leads yet. Redeploy it (see reads-api/README.md).' : 'Cannot reach the server.')
  }, [])
  useEffect(() => { if (REMOTE) void load() }, [load])

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: leads?.length ?? 0 }
    for (const s of LEAD_STATUSES) c[s] = leads?.filter(l => l.status === s).length ?? 0
    return c
  }, [leads])

  const shown = useMemo(() => {
    const n = q.trim().toLowerCase()
    return (leads ?? []).filter(l => (tab === 'all' || l.status === tab) && (!n || [l.name, l.company, l.email, l.phone, l.subject, l.message].some(x => x.toLowerCase().includes(n))))
  }, [leads, q, tab])

  const patch = async (l: Lead, body: Partial<Pick<Lead, 'status' | 'notes' | 'clientId'>>) => {
    setBusy(l.id)
    const r = await adminCall<{ lead: Lead }>('leads', 'PUT', `?id=${encodeURIComponent(l.id)}`, body)
    setBusy('')
    if (r.ok) setLeads(list => (list ?? []).map(x => (x.id === l.id ? r.data.lead : x))); else setErr('Could not save the change.')
  }

  const remove = async (l: Lead) => {
    if (!window.confirm(`Delete the lead from ${l.name}?`)) return
    setBusy(l.id)
    const r = await adminCall('leads', 'DELETE', `?id=${encodeURIComponent(l.id)}`)
    setBusy('')
    if (r.ok) setLeads(list => (list ?? []).filter(x => x.id !== l.id)); else setErr('Could not delete.')
  }

  /** Creates a client (status Lead) from the enquiry and links the two. */
  const convert = async (l: Lead) => {
    setBusy(l.id)
    const made = await adminCall<{ client: Client }>('clients', 'POST', '', {
      name: l.name, company: l.company, phone: l.phone, email: l.email, project: l.subject, status: 'Lead',
      notes: l.message.slice(0, 600), startDate: '', address: '', domain: '', service: '',
    })
    if (!made.ok) { setBusy(''); setErr('Could not create the client.'); return }
    await patch(l, { clientId: made.data.client.id, status: l.status === 'new' ? 'contacted' : l.status })
  }

  if (!REMOTE) return <p className="text-sm" style={{ color: 'var(--muted)' }}>The Leads inbox needs the reads-api: set <code>NEXT_PUBLIC_READS_URL</code> and rebuild.</p>

  const tabs: ('all' | LeadStatus)[] = ['all', ...LEAD_STATUSES]
  return (
    <div className="space-y-6">
      {/* status tabs double as the summary: each one shows its count */}
      <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" role="tablist" aria-label="Lead status">
        {tabs.map(t => (
          <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)}
            className="t-eyebrow inline-flex h-10 flex-none items-center gap-2 rounded-full border px-4 transition-colors"
            style={tab === t ? { background: 'var(--fg)', color: 'var(--bg)', borderColor: 'var(--fg)' } : { borderColor: 'var(--line-strong)', color: 'var(--fg)' }}>
            {t === 'all' ? 'All' : STATUS_LABEL[t]} <b className="tabular-nums">{counts[t] ?? 0}</b>
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <p className="t-eyebrow w-full sm:mr-auto sm:w-auto">Leads ({shown.length}{shown.length !== (leads?.length ?? 0) ? ` / ${leads?.length ?? 0}` : ''})</p>
        <label className="relative block w-full sm:w-auto">
          <Search size={14} className="pointer-events-none absolute left-1 top-1/2 -translate-y-1/2 opacity-60" />
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search" aria-label="Search leads" className="field !h-12 !w-full !py-0 !pl-8 !text-sm sm:!w-56" />
        </label>
        <button type="button" onClick={() => void load()} className="btn w-full sm:w-auto"><RefreshCw size={14} /> Refresh</button>
      </div>

      {err && <p className="text-sm" style={{ color: 'var(--danger)' }}>{err}</p>}

      {leads === null ? (err ? null : <p className="text-sm" style={{ color: 'var(--faint)' }}>Loading…</p>)
        : shown.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-2xl border px-6 py-14 text-center" style={{ borderColor: 'var(--line)' }}>
            <Inbox size={26} style={{ color: 'var(--faint)' }} />
            <p className="text-sm" style={{ color: 'var(--muted)' }}>{leads.length ? 'No lead matches.' : 'No leads yet. New contact, hardware and website form submissions will appear here.'}</p>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2">
            {shown.map(l => <LeadCard key={l.id} l={l} busy={busy === l.id} onStatus={s => patch(l, { status: s })} onNotes={v => patch(l, { notes: v })} onConvert={() => convert(l)} onDelete={() => remove(l)} />)}
          </div>
        )}
    </div>
  )
}

function LeadCard({ l, busy, onStatus, onNotes, onConvert, onDelete }: { l: Lead; busy: boolean; onStatus: (s: LeadStatus) => void; onNotes: (v: string) => void; onConvert: () => void; onDelete: () => void }) {
  const [more, setMore] = useState(false)
  const [notes, setNotes] = useState(l.notes)
  useEffect(() => setNotes(l.notes), [l.notes])
  const wa = waNumber(l.phone)
  const long = l.message.length > 220 || l.message.split('\n').length > 4
  const act = 'btn !min-h-0 !px-3 !py-2'
  return (
    <article className="flex flex-col overflow-hidden rounded-2xl border" style={{ borderColor: 'var(--line-strong)', opacity: busy ? .6 : 1 }}>
      <div className="flex items-center justify-between gap-3 border-b px-5 py-3" style={{ borderColor: 'var(--line)' }}>
        <span className="t-eyebrow truncate">{LEAD_SOURCE_LABEL[l.source]}</span>
        <span className="t-eyebrow shrink-0">L-{String(l.no).padStart(4, '0')} · {ago(l.createdAt)}</span>
      </div>
      <div className="flex flex-col gap-4 p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="truncate text-xl font-medium">{l.name}</h3>
            {l.company && <p className="truncate text-sm" style={{ color: 'var(--muted)' }}>{l.company}</p>}
          </div>
          <Dropdown compact className="!w-32 shrink-0" label="Lead status" value={l.status} options={LEAD_STATUSES.map(s => ({ value: s, label: STATUS_LABEL[s] }))} onChange={v => onStatus(v as LeadStatus)} />
        </div>

        {l.subject && <p className="t-eyebrow" style={{ color: 'var(--fg)' }}>{l.subject}</p>}

        <div className="flex flex-wrap gap-2">
          {l.phone && <a href={`tel:${l.phone.replace(/[^\d+]/g, '')}`} className={act}><Phone size={13} /> {l.phone}</a>}
          {wa && <a href={`https://wa.me/${wa}`} target="_blank" rel="noopener noreferrer" className={act}><MessageCircle size={13} /> WhatsApp</a>}
          {l.email && <a href={`mailto:${l.email}?subject=${encodeURIComponent('Re: ' + (l.subject || 'Torch'))}`} className={act}><Mail size={13} /> {l.email}</a>}
        </div>

        {l.message && (
          <div>
            <p className="whitespace-pre-wrap break-words rounded-xl border px-4 py-3 text-sm" style={{ borderColor: 'var(--line)', color: 'var(--muted)', ...(more ? {} : { display: '-webkit-box', WebkitLineClamp: 4, WebkitBoxOrient: 'vertical', overflow: 'hidden' }) }}>{l.message}</p>
            {long && <button type="button" onClick={() => setMore(m => !m)} className="t-eyebrow mt-2 underline underline-offset-4">{more ? 'Show less' : 'Show more'}</button>}
          </div>
        )}

        <label className="block">
          <span className="t-eyebrow mb-1 block">Notes</span>
          <textarea value={notes} onChange={e => setNotes(e.target.value)} onBlur={() => { if (notes !== l.notes) onNotes(notes) }} rows={2} placeholder="Follow-up, quote sent, next step…" className="field !text-sm" />
        </label>
      </div>
      <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t px-5 py-3" style={{ borderColor: 'var(--line)' }}>
        {l.clientId
          ? <a href={`/clients/?open=${encodeURIComponent(l.clientId)}`} className="t-eyebrow underline underline-offset-4">Client created ↗</a>
          : <button type="button" onClick={onConvert} disabled={busy} className={`${act} disabled:opacity-40`}><UserPlus size={13} /> Convert to client</button>}
        <button type="button" onClick={onDelete} disabled={busy} aria-label={`Delete lead from ${l.name}`} className="grid h-9 w-9 place-items-center rounded-full border transition-colors hover:bg-white hover:text-black" style={{ borderColor: 'var(--line-strong)' }}><Trash2 size={14} /></button>
      </div>
    </article>
  )
}
