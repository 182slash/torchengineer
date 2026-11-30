'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Pencil, Plus, Radar, RefreshCw, Trash2, X } from 'lucide-react'
import { PageShell } from '@/components/ui/PageShell'
import { Gate } from '@/components/pages/BillingView'
import { Dropdown } from '@/components/ui/Dropdown'
import { isUnlocked } from '@/lib/admin-auth'
import { REMOTE, adminCall, ago, clientLabel, daysUntil, domainEnd, loadClients, type Client, type Monitor } from '@/lib/admin-data'

// Uptime & renewals monitor. A check = open the site, read its SSL certificate and (when the registry allows) its domain end date.
// Checks run when this page opens (if the last one is older than 10 minutes), on "Check all", and once a day from Vercel Cron.
// Domain and hosting end dates can be typed by hand; a hand-typed domain date wins over the one the server found.

export function MonitorView() {
  const [auth, setAuth] = useState<'check' | 'locked' | 'open'>('check')
  useEffect(() => { setAuth(isUnlocked() ? 'open' : 'locked') }, [])
  return (
    <PageShell narrow={auth !== 'open'} eyebrow="Admin" title="Monitor">
      {auth === 'open' ? <Board /> : auth === 'locked' ? <Gate onOpen={() => setAuth('open')} /> : null}
    </PageShell>
  )
}

type Form = { name: string; url: string; clientId: string; domainExpiry: string; hostingExpiry: string; notes: string }
const EMPTY: Form = { name: '', url: '', clientId: '', domainExpiry: '', hostingExpiry: '', notes: '' }
const STALE_MS = 10 * 60 * 1000
const host = (u: string) => { try { return new URL(/^https?:\/\//i.test(u) ? u : 'https://' + u).hostname.replace(/^www\./, '').toLowerCase() } catch { return '' } }
const fmt = (iso: string) => new Date(iso + 'T00:00:00').toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })

function Board() {
  const [list, setList] = useState<Monitor[] | null>(null)
  const [clients, setClients] = useState<Client[]>([])
  const [form, setForm] = useState<Form>(EMPTY)
  const [editing, setEditing] = useState<string | null>(null)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState('')          // '' | 'all' | monitor id
  const [saving, setSaving] = useState(false)
  const formRef = useRef<HTMLFormElement>(null)
  const ran = useRef(false)

  const runCheck = useCallback(async (id?: string) => {
    setBusy(id ?? 'all'); setErr('')
    const r = await adminCall<{ monitors: Monitor[] }>('monitors', 'POST', `?action=check${id ? `&id=${encodeURIComponent(id)}` : ''}`)
    setBusy('')
    if (r.ok) setList(r.data.monitors); else if (r.status !== 401) setErr('The check did not finish. Try again.')
  }, [])

  // open the page: load, then check once if anything is new or stale
  useEffect(() => {
    if (!REMOTE || ran.current) return
    ran.current = true
    ;(async () => {
      const [m, c] = await Promise.all([adminCall<{ monitors: Monitor[] }>('monitors'), loadClients()])
      if (c) setClients(c)
      if (!m.ok) { if (m.status !== 401) setErr(m.status === 404 ? 'The reads-api has no /api/monitors yet. Redeploy it (see reads-api/README.md).' : 'Cannot reach the server.'); setList([]); return }
      setList(m.data.monitors)
      if (m.data.monitors.some(x => !x.last || Date.now() - Date.parse(x.last.at) > STALE_MS)) void runCheck()
    })()
  }, [runCheck])

  const monitored = useMemo(() => new Set((list ?? []).map(m => host(m.url))), [list])
  const importable = useMemo(() => clients.filter(c => c.domain && host(c.domain) && !monitored.has(host(c.domain))), [clients, monitored])

  const on = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm(f => ({ ...f, [e.target.name]: e.target.value }))
  const pickClient = (id: string) => {
    const c = clients.find(x => x.id === id)
    setForm(f => ({ ...f, clientId: id, url: f.url || (c?.domain ? c.domain : ''), name: f.name || (c ? clientLabel(c) : '') }))
  }
  const reset = () => { setForm(EMPTY); setEditing(null); setErr('') }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (saving) return
    if (!host(form.url)) { setErr('Enter the website address, for example example.com'); return }
    setSaving(true); setErr('')
    const r = editing
      ? await adminCall<{ monitor: Monitor }>('monitors', 'PUT', `?id=${encodeURIComponent(editing)}`, form)
      : await adminCall<{ monitor: Monitor }>('monitors', 'POST', '', form)
    setSaving(false)
    if (!r.ok) { if (r.status !== 401) setErr(r.status === 400 ? 'That is not a public website address.' : 'Could not save.'); return }
    const saved = r.data.monitor
    setList(l => (editing ? (l ?? []).map(x => (x.id === saved.id ? saved : x)) : [...(l ?? []), saved]))
    reset()
    void runCheck(saved.id)
  }

  const edit = (m: Monitor) => {
    setEditing(m.id)
    setForm({ name: m.name, url: m.url, clientId: m.clientId, domainExpiry: m.domainExpiry, hostingExpiry: m.hostingExpiry, notes: m.notes })
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const remove = async (m: Monitor) => {
    if (!window.confirm(`Stop monitoring ${m.name}? Its history is deleted.`)) return
    setBusy(m.id)
    const r = await adminCall('monitors', 'DELETE', `?id=${encodeURIComponent(m.id)}`)
    setBusy('')
    if (r.ok) setList(l => (l ?? []).filter(x => x.id !== m.id)); else setErr('Could not delete.')
  }

  const importAll = async () => {
    setBusy('all'); setErr('')
    const r = await adminCall<{ monitors: Monitor[] }>('monitors', 'POST', '', importable.map(c => ({ name: clientLabel(c), url: c.domain, clientId: c.id })))
    if (!r.ok) { setBusy(''); if (r.status !== 401) setErr('Could not add the sites.'); return }
    setList(l => [...(l ?? []), ...r.data.monitors])
    await runCheck()
  }

  if (!REMOTE) return <p className="text-sm" style={{ color: 'var(--muted)' }}>The monitor needs the reads-api: set <code>NEXT_PUBLIC_READS_URL</code> and rebuild.</p>

  const up = (list ?? []).filter(m => m.last?.ok).length
  const down = (list ?? []).filter(m => m.last && !m.last.ok).length
  return (
    <div className="space-y-10">
      <form ref={formRef} onSubmit={submit} className="space-y-6 rounded-2xl border p-5 sm:p-8" style={{ borderColor: 'var(--line-strong)' }}>
        <p className="t-eyebrow">{editing ? 'Edit monitor' : 'New monitor'}</p>
        <div className="grid gap-6 sm:grid-cols-2">
          <L label="Website address *"><input name="url" value={form.url} onChange={on} placeholder="example.com" inputMode="url" autoCapitalize="off" autoCorrect="off" spellCheck={false} className="field" /></L>
          <L label="Name"><input name="name" value={form.name} onChange={on} placeholder="Shown on the card" className="field" /></L>
          <L label="Client">
            <Dropdown label="Client" value={form.clientId} placeholder="No client" options={[{ value: '', label: 'No client' }, ...clients.map(c => ({ value: c.id, label: clientLabel(c) }))]} onChange={pickClient} />
          </L>
          <L label="Domain ends (optional)"><input type="date" name="domainExpiry" value={form.domainExpiry} onChange={on} className="field" /></L>
          <L label="Hosting ends (optional)"><input type="date" name="hostingExpiry" value={form.hostingExpiry} onChange={on} className="field" /></L>
          <L label="Notes"><input name="notes" value={form.notes} onChange={on} placeholder="Registrar, hosting plan…" className="field" /></L>
        </div>
        {err && <p className="text-sm" style={{ color: 'var(--danger)' }}>{err}</p>}
        <div className="flex flex-wrap gap-3">
          <button type="submit" disabled={saving} className="btn btn-solid disabled:opacity-50"><Plus size={14} /> {editing ? 'Save changes' : 'Add monitor'}</button>
          {editing && <button type="button" onClick={reset} className="btn"><X size={14} /> Cancel</button>}
        </div>
      </form>

      <section>
        <div className="mb-6 flex flex-wrap items-center gap-3">
          <p className="t-eyebrow w-full sm:mr-auto sm:w-auto">Sites ({list?.length ?? 0}){list && list.length > 0 && <> · {up} up{down > 0 && <> · <b style={{ color: 'var(--danger)' }}>{down} down</b></>}</>}</p>
          {importable.length > 0 && <button type="button" onClick={importAll} disabled={!!busy} className="btn w-full disabled:opacity-40 sm:w-auto"><Plus size={14} /> Add {importable.length} from clients</button>}
          <button type="button" onClick={() => runCheck()} disabled={!!busy || !list?.length} className="btn btn-solid w-full disabled:opacity-40 sm:w-auto"><RefreshCw size={14} className={busy === 'all' ? 'animate-spin' : ''} /> {busy === 'all' ? 'Checking…' : 'Check all'}</button>
        </div>

        {list === null ? <p className="text-sm" style={{ color: 'var(--faint)' }}>Loading…</p>
          : list.length === 0 ? (
            <div className="flex flex-col items-center gap-3 rounded-2xl border px-6 py-14 text-center" style={{ borderColor: 'var(--line)' }}>
              <Radar size={26} style={{ color: 'var(--faint)' }} />
              <p className="text-sm" style={{ color: 'var(--muted)' }}>No sites yet. Add one above{importable.length ? ', or pull in the domains already saved on your clients' : ''}.</p>
            </div>
          ) : (
            <div className="grid gap-6 md:grid-cols-2">
              {list.map(m => <Card key={m.id} m={m} client={clients.find(c => c.id === m.clientId)} busy={busy === m.id} wait={busy === 'all' || busy === m.id} onCheck={() => runCheck(m.id)} onEdit={() => edit(m)} onDelete={() => remove(m)} />)}
            </div>
          )}
        <p className="mt-8 text-xs" style={{ color: 'var(--faint)' }}>Checks run when you open this page, on “Check all”, and once a day automatically. 401 / 403 answers count as up (the site is reachable, just protected).</p>
      </section>
    </div>
  )
}

function L({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block"><span className="t-eyebrow mb-2 block">{label}</span>{children}</label>
}

/** Renewal row: label, date and how far away it is. 30 days or less = bold, 7 days or less / past = red. */
function Renewal({ label, date, hint }: { label: string; date: string; hint?: string }) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return (<div className="contents"><dt style={{ color: 'var(--faint)' }}>{label}</dt><dd style={{ color: 'var(--faint)' }}>{hint || '—'}</dd></div>)
  const d = daysUntil(date)
  const style = d <= 7 ? { color: 'var(--danger)', fontWeight: 600 } : d <= 30 ? { fontWeight: 600 } : undefined
  return (
    <div className="contents">
      <dt style={{ color: 'var(--faint)' }}>{label}</dt>
      <dd style={style}>{fmt(date)} <span className="whitespace-nowrap" style={{ fontWeight: 400, color: d <= 7 ? 'var(--danger)' : 'var(--muted)' }}>· {d < 0 ? `expired ${-d} d ago` : d === 0 ? 'ends today' : `in ${d} d`}</span></dd>
    </div>
  )
}

function Spark({ recent }: { recent: Monitor['recent'] }) {
  const N = 30
  const max = Math.max(1, ...recent.map(r => r.ms ?? 0))
  const pad = Array.from({ length: Math.max(0, N - recent.length) })
  return (
    <div className="flex h-8 items-end gap-[2px]" aria-hidden="true">
      {pad.map((_, i) => <span key={'p' + i} className="flex-1 rounded-[1px]" style={{ height: '12%', background: 'var(--line-strong)', opacity: .5 }} />)}
      {recent.map((r, i) => (
        <span key={i} className="flex-1 rounded-[1px]" style={r.ok
          ? { height: `${Math.max(24, Math.round(((r.ms ?? 0) / max) * 100))}%`, background: 'var(--fg)', opacity: .85 }
          : { height: '100%', background: 'var(--danger)' }} />
      ))}
    </div>
  )
}

function Card({ m, client, busy, wait, onCheck, onEdit, onDelete }: { m: Monitor; client?: Client; busy: boolean; wait: boolean; onCheck: () => void; onEdit: () => void; onDelete: () => void }) {
  const state = !m.last ? 'wait' : m.last.ok ? 'up' : 'down'
  const label = state === 'wait' ? 'Waiting' : state === 'up' ? 'Up' : 'Down'
  const dot = state === 'up' ? 'var(--fg)' : state === 'down' ? 'var(--danger)' : 'var(--faint)'
  const stat = 'flex flex-col gap-1'
  return (
    <article className="flex flex-col overflow-hidden rounded-2xl border" style={{ borderColor: state === 'down' ? 'var(--danger)' : 'var(--line-strong)', opacity: busy ? .6 : 1 }}>
      <div className="flex items-center justify-between gap-3 border-b px-5 py-3" style={{ borderColor: 'var(--line)' }}>
        <span className="t-eyebrow inline-flex items-center gap-2" style={state === 'down' ? { color: 'var(--danger)' } : undefined}>
          <span aria-hidden="true" className="h-2 w-2 rounded-full" style={{ background: dot }} />{wait && state === 'wait' ? 'Checking…' : label}
        </span>
        <span className="t-eyebrow shrink-0">{m.last ? `Checked ${ago(m.last.at)}` : 'Not checked yet'}</span>
      </div>

      <div className="flex flex-col gap-5 p-5">
        <div className="min-w-0">
          <h3 className="truncate text-xl font-medium">{m.name}</h3>
          <a href={m.url} target="_blank" rel="noopener noreferrer" className="block truncate text-sm underline-offset-2 hover:underline" style={{ color: 'var(--muted)' }}>{host(m.url)}</a>
          {client && <a href={`/clients/?open=${encodeURIComponent(client.id)}`} className="t-eyebrow mt-2 inline-block underline underline-offset-4">{clientLabel(client)} ↗</a>}
        </div>

        <div className="grid grid-cols-3 gap-3 text-sm">
          <div className={stat}><span className="t-eyebrow">Response</span><span className="tabular-nums">{m.last?.ms != null ? `${m.last.ms} ms` : '—'}</span></div>
          <div className={stat}><span className="t-eyebrow">Uptime 7d</span><span className="tabular-nums">{m.uptime != null ? `${m.uptime}%` : '—'}</span></div>
          <div className={stat}><span className="t-eyebrow">HTTP</span><span className="tabular-nums">{m.last?.code ?? '—'}</span></div>
        </div>

        <Spark recent={m.recent} />
        {m.last && !m.last.ok && m.last.error && <p className="text-xs" style={{ color: 'var(--danger)' }}>{m.last.error}</p>}

        <dl className="grid grid-cols-[5.5rem_1fr] gap-x-3 gap-y-1.5 text-sm">
          <Renewal label="SSL" date={m.last?.sslExpires || ''} hint={m.url.startsWith('http://') ? 'No HTTPS' : undefined} />
          <Renewal label="Domain" date={domainEnd(m)} hint="Not found. Set it by hand." />
          <Renewal label="Hosting" date={m.hostingExpiry} />
        </dl>
        {m.notes && <p className="rounded-lg border px-3 py-2 text-xs" style={{ borderColor: 'var(--line)', color: 'var(--muted)' }}>{m.notes}</p>}
      </div>

      <div className="mt-auto flex items-center justify-between gap-3 border-t px-5 py-3" style={{ borderColor: 'var(--line)' }}>
        <button type="button" onClick={onCheck} disabled={wait} className="btn !min-h-0 !px-3 !py-2 disabled:opacity-40"><RefreshCw size={13} className={wait ? 'animate-spin' : ''} /> Check</button>
        <span className="flex gap-2">
          <button type="button" onClick={onEdit} aria-label={`Edit ${m.name}`} className="grid h-9 w-9 place-items-center rounded-full border transition-colors hover:bg-white hover:text-black" style={{ borderColor: 'var(--line-strong)' }}><Pencil size={14} /></button>
          <button type="button" onClick={onDelete} aria-label={`Delete ${m.name}`} className="grid h-9 w-9 place-items-center rounded-full border transition-colors hover:bg-white hover:text-black" style={{ borderColor: 'var(--line-strong)' }}><Trash2 size={14} /></button>
        </span>
      </div>
    </article>
  )
}
