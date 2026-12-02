'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, Check, Link2, Pin, PinOff, Plus, Search, Trash2, X } from 'lucide-react'
import { PageShell } from '@/components/ui/PageShell'
import { Gate } from '@/components/pages/BillingView'
import { READS_URL } from '@/lib/reads'
import { authHeaders, isUnlocked, lock } from '@/lib/admin-auth'
import { clientCode, clientLabel, loadClients, noteClientIds, wikiClientIds, type Client } from '@/lib/admin-data'
import { Dropdown } from '@/components/ui/Dropdown'

// Private company notes. Stored in Neon through the reads-api: encrypted (AES-256-GCM) on the server, readable only with the admin login.

// Notes are linked to clients like in Obsidian: pick a client on the note, or write [[Client name]] in the text. The links are stored by
// client id (inside the encrypted note), so renaming a client never breaks them; the Clients page shows each client's notes back.
type Note = { id: string; title: string; body: string; clientIds: string[]; pinned: boolean; createdAt: string; updatedAt: string }
type Draft = { title: string; body: string; clientIds: string[]; pinned: boolean }
const EMPTY: Draft = { title: '', body: '', clientIds: [], pinned: false }

export function NotesView() {
  const [auth, setAuth] = useState<'check' | 'locked' | 'open'>('check')
  useEffect(() => { setAuth(isUnlocked() ? 'open' : 'locked') }, [])
  return (
    <PageShell narrow={auth !== 'open'} eyebrow="Admin" title="Notes">
      {auth === 'open' ? <Notes /> : auth === 'locked' ? <Gate onOpen={() => setAuth('open')} /> : null}
    </PageShell>
  )
}

const fmt = (iso: string) => new Date(iso).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })

function Notes() {
  const [list, setList] = useState<Note[]>([])
  const [ready, setReady] = useState(false)
  const [err, setErr] = useState('')
  const [q, setQ] = useState('')
  const [sel, setSel] = useState<string | 'new' | null>(null)   // open note id, 'new', or null (list only on mobile)
  const [draft, setDraft] = useState<Draft>(EMPTY)
  const [state, setState] = useState<'saved' | 'dirty' | 'saving'>('saved')
  const [clients, setClients] = useState<Client[]>([])
  const [clientFilter, setClientFilter] = useState('')          // /notes/?client=<id>: only notes linked to this client
  const [caret, setCaret] = useState(0)
  const bodyRef = useRef<HTMLTextAreaElement>(null)
  const wanted = useRef<{ open: string | null; fresh: string | null }>({ open: null, fresh: null })
  const timer = useRef<ReturnType<typeof setTimeout>>()
  const draftRef = useRef(draft); draftRef.current = draft
  const selRef = useRef(sel); selRef.current = sel

  const call = async (method: string, query = '', body?: unknown): Promise<any> => {
    try {
      const r = await fetch(`${READS_URL}/api/notes${query}`, {
        method, cache: 'no-store',
        headers: { 'Content-Type': 'application/json', ...authHeaders() },
        body: body === undefined ? undefined : JSON.stringify(body),
      })
      if (r.status === 401) { lock(); window.location.reload(); return null }   // session expired: back to the login
      if (!r.ok) { const j = await r.json().catch(() => null); setErr(j?.error && j.error.includes('NOTES_ENCRYPTION_KEY') ? 'Server is missing NOTES_ENCRYPTION_KEY (see reads-api/README.md).' : `Server error (${r.status})${j?.error ? `: ${j.error}` : ''}.`); return null }
      setErr('')
      return await r.json()
    } catch { setErr('Cannot reach the server.'); return null }
  }

  useEffect(() => {
    if (!READS_URL) { setReady(true); return }
    const qs = new URLSearchParams(window.location.search)
    wanted.current = { open: qs.get('open'), fresh: qs.get('new') }
    setClientFilter(qs.get('client') || '')
    loadClients().then(c => { if (c) setClients(c) })
    call('GET').then(j => { if (j) setList(j.notes.map((n: Note) => ({ ...n, clientIds: n.clientIds ?? [] }))); setReady(true) })
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // deep links from the Clients page: ?open=<note id> opens that note, ?new=<client id> starts a note already linked to the client
  useEffect(() => {
    if (!ready) return
    const w = wanted.current
    if (w.open) { const n = list.find(x => x.id === w.open); wanted.current = { open: null, fresh: null }; if (n) { setDraft({ title: n.title, body: n.body, clientIds: n.clientIds, pinned: n.pinned }); setSel(n.id) } }
    else if (w.fresh) { wanted.current = { open: null, fresh: null }; setDraft({ ...EMPTY, clientIds: [w.fresh] }); setSel('new') }
  }, [ready]) // eslint-disable-line react-hooks/exhaustive-deps

  const sort = (a: Note[]) => [...a].sort((x, y) => Number(y.pinned) - Number(x.pinned) || y.updatedAt.localeCompare(x.updatedAt))

  const save = async () => {
    const d = draftRef.current, id = selRef.current
    if (!d.title.trim() && !d.body.trim()) return
    setState('saving')
    const j = id && id !== 'new' ? await call('PUT', `?id=${encodeURIComponent(id)}`, d) : await call('POST', '', d)
    if (!j?.note) { setState('dirty'); return }
    setList(l => sort(id && id !== 'new' ? l.map(n => (n.id === id ? j.note : n)) : [j.note, ...l]))
    if (!id || id === 'new') { selRef.current = j.note.id; setSel(j.note.id) }
    setState(s => (JSON.stringify(draftRef.current) === JSON.stringify(d) ? 'saved' : 'dirty'))
  }

  const change = (patch: Partial<Draft>) => {
    setDraft(d => ({ ...d, ...patch })); setState('dirty')
    clearTimeout(timer.current); timer.current = setTimeout(save, 1200)   // autosave 1.2 s after the last keystroke
  }
  useEffect(() => () => clearTimeout(timer.current), [])

  const open = async (id: string | 'new') => {
    if (state === 'dirty') { clearTimeout(timer.current); await save() }
    const n = list.find(x => x.id === id)
    setDraft(n ? { title: n.title, body: n.body, clientIds: n.clientIds, pinned: n.pinned } : EMPTY)
    setSel(id); setState('saved')
  }
  const remove = async () => {
    if (!sel || sel === 'new') { setSel(null); setDraft(EMPTY); return }
    if (!confirm('Delete this note? This cannot be undone.')) return
    clearTimeout(timer.current)
    if (!(await call('DELETE', `?id=${encodeURIComponent(sel)}`))) return
    setList(l => l.filter(n => n.id !== sel)); setSel(null); setDraft(EMPTY); setState('saved')
  }

  const shown = useMemo(() => {
    const s = q.trim().toLowerCase()
    return list.filter(n => (!clientFilter || noteClientIds(n, clients).includes(clientFilter)) && (!s || (n.title + ' ' + n.body).toLowerCase().includes(s)))
  }, [list, q, clientFilter, clients])
  const byId = useMemo(() => new Map(clients.map(c => [c.id, c])), [clients])

  // [[ autocomplete: while the caret sits right after "[[abc", offer the clients whose name matches
  const token = useMemo(() => { const m = /\[\[([^\[\]\n]*)$/.exec(draft.body.slice(0, caret)); return m ? { start: caret - m[0].length, q: m[1].trim().toLowerCase() } : null }, [draft.body, caret])
  const suggestions = useMemo(() => token ? clients.filter(c => !token.q || [c.name, c.company, clientCode(c)].some(x => x.toLowerCase().includes(token.q))).slice(0, 6) : [], [token, clients])
  const insertLink = (c: Client) => {
    if (!token) return
    const unique = clients.filter(x => x.name.toLowerCase() === c.name.toLowerCase()).length === 1
    const text = `[[${unique ? c.name : clientCode(c)}]]`
    const end = token.start + text.length
    change({ body: draft.body.slice(0, token.start) + text + draft.body.slice(caret) })
    setCaret(end)
    requestAnimationFrame(() => { bodyRef.current?.focus(); bodyRef.current?.setSelectionRange(end, end) })
  }
  const linked = noteClientIds(draft, clients)               // picked on the note + written as [[links]]
  const viaText = new Set(wikiClientIds(draft.title + '\n' + draft.body, clients))

  if (!READS_URL) {
    return <p className="max-w-xl text-[1.05rem] leading-[1.8]" style={{ color: 'var(--body-text)' }}>Notes are stored in the database, so they need the reads-api. Set <code>NEXT_PUBLIC_READS_URL</code> and rebuild (see reads-api/README.md).</p>
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[20rem_1fr]">
      {/* list: hidden on mobile while a note is open */}
      <aside className={`${sel ? 'hidden lg:block' : ''}`}>
        <div className="mb-4 flex items-center gap-3">
          <label className="relative min-w-0 flex-1">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 opacity-60" />
            <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search notes" className="field !pl-9" autoComplete="off" />
          </label>
          <button type="button" onClick={() => open('new')} className="btn btn-solid shrink-0" aria-label="New note"><Plus size={14} /> New</button>
        </div>
        {clientFilter && (
          <p className="mb-3 flex items-center gap-2 text-sm" style={{ color: 'var(--muted)' }}>
            <Link2 size={13} /> Linked to {byId.get(clientFilter)?.name ?? 'this client'}
            <button type="button" onClick={() => setClientFilter('')} className="ml-auto inline-flex items-center gap-1 underline underline-offset-4 hover:text-[var(--fg)]"><X size={12} /> Show all</button>
          </p>
        )}
        {err && <p className="mb-3 text-sm" style={{ color: 'var(--danger)' }}>{err}</p>}
        {!ready ? <p className="text-sm" style={{ color: 'var(--faint)' }}>Loading…</p> : shown.length === 0 ? (
          <p className="text-sm" style={{ color: 'var(--faint)' }}>{list.length ? 'No match.' : 'No notes yet. Tap New to write the first one.'}</p>
        ) : (
          <ul className="space-y-2">
            {shown.map(n => (
              <li key={n.id}>
                <button type="button" onClick={() => open(n.id)} className="w-full rounded-xl border p-4 text-left transition-colors hover:bg-white hover:text-black"
                  style={{ borderColor: sel === n.id ? 'var(--fg)' : 'var(--line)' }}>
                  <span className="flex items-center gap-2">
                    {n.pinned && <Pin size={12} className="shrink-0" />}
                    <span className="truncate font-medium">{n.title || 'Untitled'}</span>
                  </span>
                  <span className="mt-1 line-clamp-2 block text-sm" style={{ color: 'var(--muted)' }}>{n.body || ' '}</span>
                  {(() => { const ids = noteClientIds(n, clients); return ids.length > 0 && (
                    <span className="mt-2 flex flex-wrap gap-1.5">{ids.slice(0, 3).map(id => <span key={id} className="t-eyebrow inline-flex items-center gap-1 rounded-full border px-2 py-0.5" style={{ borderColor: 'var(--line-strong)' }}><Link2 size={10} />{byId.get(id)?.name ?? 'Deleted client'}</span>)}{ids.length > 3 && <span className="t-eyebrow">+{ids.length - 3}</span>}</span>
                  ) })()}
                  <span className="mt-2 block text-xs tabular-nums" style={{ color: 'var(--faint)' }}>{fmt(n.updatedAt)}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </aside>

      {/* editor */}
      <section className={`${sel ? '' : 'hidden lg:block'} rounded-2xl border p-5 sm:p-7`} style={{ borderColor: 'var(--line)' }}>
        {!sel ? (
          <p className="py-16 text-center text-sm" style={{ color: 'var(--faint)' }}>Select a note, or tap New.</p>
        ) : (
          <div className="space-y-5">
            <div className="flex items-center gap-3">
              <button type="button" onClick={async () => { if (state === 'dirty') { clearTimeout(timer.current); await save() } setSel(null) }} className="btn lg:hidden" aria-label="Back to list"><ArrowLeft size={14} /> Back</button>
              <span className="t-eyebrow mr-auto inline-flex items-center gap-2">
                {state === 'saving' ? 'Saving…' : state === 'dirty' ? 'Unsaved' : <><Check size={12} /> Saved &amp; encrypted</>}
              </span>
              <button type="button" onClick={() => change({ pinned: !draft.pinned })} className="btn" aria-pressed={draft.pinned} aria-label={draft.pinned ? 'Unpin' : 'Pin'}>
                {draft.pinned ? <PinOff size={14} /> : <Pin size={14} />}
              </button>
              <button type="button" onClick={remove} className="btn" aria-label="Delete note"><Trash2 size={14} /></button>
            </div>
            <input value={draft.title} onChange={e => change({ title: e.target.value })} placeholder="Title" maxLength={200} className="field !text-xl font-medium" autoComplete="off" autoFocus={sel === 'new'} />
            <div className="flex flex-wrap items-center gap-2">
              <span className="t-eyebrow mr-1 inline-flex items-center gap-1.5"><Link2 size={12} /> Linked clients</span>
              {linked.map(id => {
                const c = byId.get(id)
                return (
                  <span key={id} className="inline-flex items-center gap-1.5 rounded-full border py-1 pl-3 pr-2 text-sm" style={{ borderColor: 'var(--line-strong)' }}>
                    {c ? <a href={`/clients/?open=${encodeURIComponent(id)}`} className="underline-offset-2 hover:underline">{c.name}</a> : <span style={{ color: 'var(--faint)' }}>Deleted client</span>}
                    {viaText.has(id) && !draft.clientIds.includes(id) ? <span className="t-eyebrow" title="Linked by a [[link]] in the text">[[ ]]</span> : (
                      <button type="button" onClick={() => change({ clientIds: draft.clientIds.filter(x => x !== id) })} aria-label={`Unlink ${c?.name ?? 'client'}`} className="rounded-full p-0.5 hover:bg-white hover:text-black"><X size={12} /></button>
                    )}
                  </span>
                )
              })}
              <Dropdown compact className="!w-auto min-w-[9rem]" menuMinWidth={240} label="Link a client" value="" placeholder={clients.length ? '+ Link client' : 'No clients yet'} disabled={!clients.length}
                options={clients.filter(c => !linked.includes(c.id)).map(c => ({ value: c.id, label: clientLabel(c) }))}
                onChange={v => v && change({ clientIds: [...new Set([...draft.clientIds, v])] })} />
            </div>
            <div>
              {suggestions.length > 0 && (
                <div role="group" aria-label="Link a client" data-wikilinks className="mb-2 flex flex-wrap items-center gap-2">
                  <span className="t-eyebrow">Link to</span>
                  {suggestions.map(c => (
                    <button key={c.id} type="button" onMouseDown={e => { e.preventDefault(); insertLink(c) }}
                      className="inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm transition-colors hover:bg-white hover:text-black" style={{ borderColor: 'var(--line-strong)' }}>
                      {clientLabel(c)} <span className="t-eyebrow">{clientCode(c)}</span>
                    </button>
                  ))}
                </div>
              )}
              <textarea ref={bodyRef} value={draft.body} onChange={e => { change({ body: e.target.value }); setCaret(e.target.selectionStart) }}
                onKeyUp={e => setCaret(e.currentTarget.selectionStart)} onClick={e => setCaret(e.currentTarget.selectionStart)}
                placeholder="Write your note… Type [[ to link a client." rows={16} className="field min-h-[50vh] resize-y leading-relaxed" />
            </div>
            <div className="flex items-center justify-between">
              <button type="button" onClick={() => { clearTimeout(timer.current); save() }} disabled={state !== 'dirty'} className="btn btn-solid disabled:opacity-40">Save now</button>
              {sel !== 'new' && (() => { const n = list.find(x => x.id === sel); return n ? <span className="text-xs tabular-nums" style={{ color: 'var(--faint)' }}>Created {fmt(n.createdAt)}</span> : null })()}
            </div>
          </div>
        )}
      </section>
    </div>
  )
}
