'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AlertTriangle, Check, Copy, MessageCircle, Plus, RotateCcw, Save, Search, Trash2, Undo2 } from 'lucide-react'
import { PageShell } from '@/components/ui/PageShell'
import { Gate } from '@/components/pages/BillingView'
import { Dropdown } from '@/components/ui/Dropdown'
import { authHeaders, isUnlocked, lock } from '@/lib/admin-auth'
import { READS_URL } from '@/lib/reads'
import { cleanPhoneInput, normalizeNumber, numberIssue, waLink } from '@/lib/wa-utils'
import { CATEGORIES, DEFAULTS, MAX_BODY, MAX_TITLE, PLACEHOLDERS, fillText, isCategory, placeholdersIn, type Category, type QuickReply } from '@/lib/quick-replies'

// Hidden admin tool "Quick Reply": a collection of ready-to-send message templates (answers, follow up, reminders, billing, confirmations ...).
// Edits are kept as a draft until the Save button is pressed. Storage: the reads-api (Neon, encrypted) when NEXT_PUBLIC_READS_URL is set,
// otherwise this browser's localStorage. Until the first Save the built-in templates are shown and nothing is stored.

const LOCAL_STORE = 'torch_quick_reply_v1'
const SERVER = !!READS_URL
const uid = () => `t-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`

export function QuickReplyView() {
  const [auth, setAuth] = useState<'check' | 'locked' | 'open'>('check')
  useEffect(() => { setAuth(isUnlocked() ? 'open' : 'locked') }, [])
  return (
    <PageShell wide narrow={auth !== 'open'} eyebrow="Admin" title="Quick Reply">
      {auth === 'open' ? <QuickReply /> : auth === 'locked' ? <Gate onOpen={() => setAuth('open')} /> : null}
    </PageShell>
  )
}

const sanitize = (raw: any): QuickReply[] | null => {
  if (!Array.isArray(raw)) return null
  const ids = new Set<string>()
  const out: QuickReply[] = []
  for (const r of raw) {
    if (!r || typeof r.id !== 'string' || typeof r.title !== 'string' || typeof r.body !== 'string' || ids.has(r.id)) continue
    ids.add(r.id)
    out.push({ id: r.id, category: isCategory(r.category) ? r.category : 'other', title: r.title.slice(0, MAX_TITLE), body: r.body.slice(0, MAX_BODY), ...(typeof r.builtin === 'string' ? { builtin: r.builtin } : {}) })
  }
  return out
}

type Api = { ok: true; data: any } | { ok: false; status: number }
async function api(method: string, body?: unknown): Promise<Api> {
  try {
    const r = await fetch(`${READS_URL}/api/quick-replies`, {
      method, cache: 'no-store',
      headers: { 'Content-Type': 'application/json', ...authHeaders() },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
    if (r.status === 401) { lock(); window.location.reload(); return { ok: false, status: 401 } }
    if (!r.ok) return { ok: false, status: r.status }
    return { ok: true, data: await r.json() }
  } catch { return { ok: false, status: 0 } }
}

const timeNow = () => new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })

function QuickReply() {
  const [saved, setSaved] = useState<QuickReply[]>(DEFAULTS)     // what is stored (or the built-ins until the first Save)
  const [load, setLoad] = useState<'loading' | 'ready' | 'error'>('loading')
  const [sel, setSel] = useState<string>(DEFAULTS[0].id)
  const [draft, setDraft] = useState<QuickReply>(DEFAULTS[0])    // the open template, with unsaved edits
  const [isNew, setIsNew] = useState(false)                       // the draft is not in `saved` yet
  const [cat, setCat] = useState<'all' | Category>('all')
  const [q, setQ] = useState('')
  const [save, setSave] = useState<{ s: 'idle' | 'saving' | 'ok' | 'fail'; at?: string }>({ s: 'idle' })
  const [vals, setVals] = useState<Record<string, string>>({})   // {placeholder} values, shared by every template while this page is open
  const [phone, setPhone] = useState('')
  const [copied, setCopied] = useState(false)
  const [confirmDel, setConfirmDel] = useState(false)
  const bodyRef = useRef<HTMLTextAreaElement>(null)

  const original = isNew ? null : saved.find(t => t.id === sel) ?? null
  const dirty = isNew || !original || original.title !== draft.title || original.body !== draft.body || original.category !== draft.category
  const dirtyRef = useRef(dirty); dirtyRef.current = dirty
  const selRef = useRef(sel); selRef.current = sel

  // ── load
  const loadAll = useCallback(async () => {
    setLoad('loading')
    let items: QuickReply[] | null = null
    if (SERVER) {
      const r = await api('GET')
      if (!r.ok) { setLoad('error'); return }
      items = sanitize(r.data?.items)
    } else {
      try { items = sanitize(JSON.parse(localStorage.getItem(LOCAL_STORE) || 'null')?.items) } catch { items = null }
    }
    const list = items && items.length ? items : DEFAULTS
    setSaved(list); setSel(list[0].id); setDraft(list[0]); setIsNew(false)
    setLoad('ready')
  }, [])
  useEffect(() => { loadAll() }, [loadAll])

  // warn before leaving the page with unsaved edits
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => { if (dirtyRef.current && load === 'ready') { e.preventDefault(); e.returnValue = '' } }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [load])

  // ── persistence (the Save button, and Ctrl/Cmd+S)
  const persist = async (items: QuickReply[]): Promise<boolean> => {
    if (SERVER) return (await api('PUT', { items })).ok
    try { localStorage.setItem(LOCAL_STORE, JSON.stringify({ items })); return true } catch { return false }
  }
  const doSave = useCallback(async () => {
    if (save.s === 'saving') return
    const title = draft.title.trim() || 'Untitled template'
    const row: QuickReply = { ...draft, title, body: draft.body.slice(0, MAX_BODY) }
    const next = isNew ? [...saved, row] : saved.map(t => (t.id === row.id ? row : t))
    setSave({ s: 'saving' })
    if (await persist(next)) {
      setSaved(next); setSave({ s: 'ok', at: timeNow() })
      // The server can take a moment. Whatever was typed while it was saving must survive: only swap in the saved row
      // (trimmed title) when the box still holds exactly what was sent; otherwise keep the newer text and stay "unsaved".
      setDraft(d => (d.id === row.id && d.title === draft.title && d.body === draft.body && d.category === draft.category ? row : d))
      if (selRef.current === row.id) setIsNew(false)
    } else setSave({ s: 'fail' })
  }, [draft, isNew, saved, save.s]) // eslint-disable-line react-hooks/exhaustive-deps
  const saveRef = useRef(doSave); saveRef.current = doSave
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); if (dirtyRef.current) saveRef.current() } }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [])

  // ── actions
  const open = (id: string) => {
    if (id === sel && !isNew) return
    if (dirty && !window.confirm('You have unsaved changes. Discard them?')) return
    const t = saved.find(x => x.id === id); if (!t) return
    setSel(id); setDraft(t); setIsNew(false); setConfirmDel(false); setSave({ s: 'idle' })
  }
  const addNew = () => {
    if (dirty && !window.confirm('You have unsaved changes. Discard them?')) return
    const t: QuickReply = { id: uid(), category: cat === 'all' ? 'other' : cat, title: '', body: '' }
    setSel(t.id); setDraft(t); setIsNew(true); setConfirmDel(false); setSave({ s: 'idle' })
    setTimeout(() => document.getElementById('qr-title')?.focus(), 0)
  }
  const revert = () => { if (original) setDraft(original); else if (isNew) { const t = saved[0]; setSel(t.id); setDraft(t); setIsNew(false) } }
  const resetBuiltin = () => {
    const b = DEFAULTS.find(d => d.id === draft.builtin)
    if (b) setDraft({ ...draft, title: b.title, body: b.body, category: b.category })
  }
  const remove = async () => {
    if (isNew) { revert(); return }
    const next = saved.filter(t => t.id !== sel)
    setSave({ s: 'saving' })
    if (await persist(next)) {
      const t = next[0]
      setSaved(next); setConfirmDel(false)
      if (t) { setSel(t.id); setDraft(t) } else addEmpty()
      setSave({ s: 'ok', at: timeNow() })
    } else setSave({ s: 'fail' })
  }
  const addEmpty = () => { const t: QuickReply = { id: uid(), category: 'other', title: '', body: '' }; setSel(t.id); setDraft(t); setIsNew(true) }
  const restoreMissing = async () => {
    const have = new Set(saved.map(t => t.builtin))
    const add = DEFAULTS.filter(d => !have.has(d.id))
    if (!add.length) return
    const next = [...saved, ...add]
    setSave({ s: 'saving' })
    if (await persist(next)) { setSaved(next); setSave({ s: 'ok', at: timeNow() }) } else setSave({ s: 'fail' })
  }
  /** Templates that were saved earlier keep the wording they were saved with. This swaps every built-in that differs from the current built-in wording
   *  (the straight-shooter version) for the current one. Your own templates are not touched, and deleted built-ins stay deleted. */
  const refreshBuiltins = async () => {
    if (!window.confirm(`Replace the wording of ${outdated} built-in template${outdated > 1 ? 's' : ''} with the current straight-shooter version?\n\nYour own templates are not touched. Any edits you made to those built-ins are overwritten.`)) return
    const byId = new Map(DEFAULTS.map(d => [d.id, d]))
    const next = saved.map(t => (t.builtin && byId.has(t.builtin) ? { ...byId.get(t.builtin)! } : t))
    setSave({ s: 'saving' })
    if (await persist(next)) {
      setSaved(next); setSave({ s: 'ok', at: timeNow() })
      const cur = next.find(t => t.id === sel)
      if (cur && !isNew) setDraft(cur)
    } else setSave({ s: 'fail' })
  }
  const insert = (key: string) => {
    const el = bodyRef.current, tag = `{${key}}`
    const a = el?.selectionStart ?? draft.body.length, b = el?.selectionEnd ?? draft.body.length
    const body = draft.body.slice(0, a) + tag + draft.body.slice(b)
    setDraft({ ...draft, body })
    setTimeout(() => { el?.focus(); el?.setSelectionRange(a + tag.length, a + tag.length) }, 0)
  }

  // ── derived
  const list = useMemo(() => {
    const s = q.trim().toLowerCase()
    return saved.filter(t => (cat === 'all' || t.category === cat) && (!s || t.title.toLowerCase().includes(s) || t.body.toLowerCase().includes(s)))
  }, [saved, cat, q])
  const used = useMemo(() => placeholdersIn(draft.body), [draft.body])
  const filled = fillText(draft.body, vals)
  const missing = placeholdersIn(filled)
  const label = (k: string) => PLACEHOLDERS.find(p => p.key === k)?.label ?? k
  const outdated = useMemo(() => saved.filter(t => { const d = t.builtin ? DEFAULTS.find(x => x.id === t.builtin) : undefined; return !!d && (d.body !== t.body || d.title !== t.title || d.category !== t.category) }).length, [saved])
  const missingBuiltins = DEFAULTS.filter(d => !saved.some(t => t.builtin === d.id)).length
  const hasBuiltin = !!draft.builtin && DEFAULTS.some(d => d.id === draft.builtin)
  const builtinChanged = hasBuiltin && (() => { const b = DEFAULTS.find(d => d.id === draft.builtin)!; return b.body !== draft.body || b.title !== draft.title })()

  const copy = async () => {
    try { await navigator.clipboard.writeText(filled) } catch {
      const ta = document.createElement('textarea'); ta.value = filled; document.body.appendChild(ta); ta.select()
      try { document.execCommand('copy') } catch { /* ignore */ }
      ta.remove()
    }
    setCopied(true); setTimeout(() => setCopied(false), 1400)
  }
  const num = normalizeNumber(phone)
  const issue = phone.trim() ? numberIssue(num) : 'empty'
  const waHref = !issue ? waLink(num, filled) : `https://wa.me/?text=${encodeURIComponent(filled)}`

  if (load === 'loading') return <p className="t-eyebrow" role="status">Loading…</p>
  if (load === 'error') return (
    <div className="space-y-4" role="alert">
      <p className="flex items-center gap-2 text-sm"><AlertTriangle size={15} /> Cannot reach the server, so your templates are not shown (nothing was changed).</p>
      <button type="button" className="btn tool-sm" onClick={loadAll}><RotateCcw size={14} /> Try again</button>
    </div>
  )

  return (
    <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
      {/* ── list ── */}
      <aside className="space-y-4 lg:sticky lg:top-6 lg:self-start">
        <div className="flex items-center gap-2">
          <label className="relative block flex-1">
            <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--faint)' }} />
            <input className="tool-area" style={{ paddingLeft: '2.1rem', paddingTop: '.6rem', paddingBottom: '.6rem' }} value={q} onChange={e => setQ(e.target.value)} placeholder="Search templates…" aria-label="Search templates" />
          </label>
          <button type="button" className="btn btn-solid tool-sm" onClick={addNew} aria-label="New template"><Plus size={14} /> New</button>
        </div>
        <div className="tool-tabs" role="tablist" aria-label="Category">
          {[{ id: 'all' as const, label: 'All' }, ...CATEGORIES].map(c => (
            <button key={c.id} type="button" role="tab" aria-selected={cat === c.id} className={`tool-tab${cat === c.id ? ' on' : ''}`} style={{ minHeight: 32, padding: '0 .8rem' }} onClick={() => setCat(c.id)}>{c.label}</button>
          ))}
        </div>
        <ul className="m-0 max-h-[60vh] list-none overflow-y-auto overscroll-contain rounded-2xl border p-0" style={{ borderColor: 'var(--line)' }}>
          {isNew && <li className="border-b px-4 py-3" style={{ borderColor: 'var(--line)', background: 'var(--glass)' }}><span className="tool-k">New · unsaved</span><p className="mt-1 text-[.95rem]">{draft.title || 'Untitled template'}</p></li>}
          {list.map(t => (
            <li key={t.id} className="border-b last:border-b-0" style={{ borderColor: 'var(--line)' }}>
              <button type="button" onClick={() => open(t.id)} aria-current={t.id === sel && !isNew ? 'true' : undefined} className="block w-full px-4 py-3 text-left transition-colors hover:bg-white/5" style={t.id === sel && !isNew ? { background: 'var(--glass)', boxShadow: 'inset 2px 0 0 var(--fg)' } : undefined}>
                <span className="tool-k">{CATEGORIES.find(c => c.id === t.category)?.label}{t.id === sel && !isNew && dirty ? ' · edited' : ''}</span>
                <span className="mt-1 block text-[.95rem] leading-snug">{t.title || 'Untitled template'}</span>
              </button>
            </li>
          ))}
          {!list.length && !isNew && <li className="px-4 py-6 text-sm" style={{ color: 'var(--faint)' }}>No templates match.</li>}
        </ul>
        {outdated > 0 && <button type="button" className="btn tool-sm w-full" onClick={refreshBuiltins} disabled={save.s === 'saving'}><RotateCcw size={14} /> Update {outdated} built-in{outdated > 1 ? 's' : ''} to the new wording</button>}
        {missingBuiltins > 0 && <button type="button" className="btn tool-sm w-full" onClick={restoreMissing} disabled={save.s === 'saving'}><RotateCcw size={14} /> Restore {missingBuiltins} deleted built-in{missingBuiltins > 1 ? 's' : ''}</button>}
      </aside>

      {/* ── editor ── */}
      <section className="min-w-0 space-y-5" aria-label="Template editor">
        <div className="tool-box space-y-5">
          <div className="grid gap-4 sm:grid-cols-[1fr_200px]">
            <div>
              <label htmlFor="qr-title" className="t-eyebrow mb-2 block">Title</label>
              <input id="qr-title" className="field" value={draft.title} maxLength={MAX_TITLE} onChange={e => setDraft({ ...draft, title: e.target.value })} placeholder="e.g. Follow up: proposal sent" />
            </div>
            <div>
              <span className="t-eyebrow mb-2 block">Category</span>
              <Dropdown label="Category" value={draft.category} options={CATEGORIES.map(c => ({ value: c.id, label: c.label }))} onChange={v => setDraft({ ...draft, category: v as Category })} />
            </div>
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between gap-3">
              <label htmlFor="qr-body" className="t-eyebrow">Message</label>
              <span className="tool-k">{draft.body.length} / {MAX_BODY}</span>
            </div>
            <textarea id="qr-body" ref={bodyRef} className="tool-area" rows={12} maxLength={MAX_BODY} value={draft.body} onChange={e => setDraft({ ...draft, body: e.target.value })} placeholder="Write the message. Use {nama}, {layanan} … for the parts that change." />
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="tool-k mr-1">Insert</span>
              {PLACEHOLDERS.map(p => <button key={p.key} type="button" className="tool-tab" style={{ minHeight: 28, padding: '0 .7rem', textTransform: 'none', letterSpacing: '.02em' }} onClick={() => insert(p.key)} title={p.label}>{`{${p.key}}`}</button>)}
            </div>
          </div>

          {/* save bar */}
          <div className="flex flex-wrap items-center gap-3 border-t pt-5" style={{ borderColor: 'var(--line)' }}>
            <button type="button" className="btn btn-solid" onClick={doSave} disabled={!dirty || save.s === 'saving'}>
              {save.s === 'saving' ? <>Saving…</> : <><Save size={15} /> Save</>}
            </button>
            <button type="button" className="btn tool-sm" onClick={revert} disabled={!dirty}><Undo2 size={14} /> {isNew ? 'Discard' : 'Revert'}</button>
            {hasBuiltin && <button type="button" className="btn tool-sm" onClick={resetBuiltin} disabled={!builtinChanged} title="Put the original wording back (then press Save)"><RotateCcw size={14} /> Original wording</button>}
            <span className="tool-k ml-auto" role="status" aria-live="polite">
              {save.s === 'fail' ? <span style={{ color: 'var(--fg)' }}>↳ Not saved. {SERVER ? 'Cannot reach the server.' : 'This browser blocked storage.'} Try again.</span>
                : dirty ? 'Unsaved changes · Ctrl/Cmd + S'
                : save.s === 'ok' ? <><Check size={12} className="mr-1 inline" />Saved {save.at}</>
                : 'All changes saved'}
            </span>
          </div>
        </div>

        {/* use it */}
        <div className="tool-box space-y-5">
          <p className="t-eyebrow">Use this message</p>
          {used.length > 0 && (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {used.map(k => (
                <div key={k}>
                  <label htmlFor={`qr-v-${k}`} className="tool-k mb-1 block">{label(k)} <span style={{ textTransform: 'none', letterSpacing: 0 }}>{`{${k}}`}</span></label>
                  <input id={`qr-v-${k}`} className="field" value={vals[k] ?? ''} onChange={e => setVals({ ...vals, [k]: e.target.value })} />
                </div>
              ))}
            </div>
          )}
          <div>
            <span className="tool-k mb-2 block">Preview</span>
            <p className="tool-area" style={{ whiteSpace: 'pre-wrap', minHeight: 96 }}>{filled || ' '}</p>
            {missing.length > 0 && <p className="mt-2 text-sm" style={{ color: 'var(--faint)' }}>{missing.length} placeholder{missing.length > 1 ? 's' : ''} not filled yet: {missing.map(m => `{${m}}`).join(' ')}</p>}
          </div>
          <div className="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end">
            <div>
              <label htmlFor="qr-phone" className="tool-k mb-1 block">WhatsApp number (optional)</label>
              <input id="qr-phone" className="field" inputMode="tel" value={phone} onChange={e => setPhone(e.target.value)} onBlur={() => setPhone(cleanPhoneInput(phone))} placeholder="0812 3456 7890" />
            </div>
            <div className="flex flex-wrap gap-3">
              <button type="button" className="btn" onClick={copy} disabled={!draft.body}>{copied ? <Check size={15} /> : <Copy size={15} />} {copied ? 'Copied' : 'Copy'}</button>
              <a className="btn" href={waHref} target="_blank" rel="noopener noreferrer" aria-disabled={!draft.body} onClick={e => { if (!draft.body) e.preventDefault() }}><MessageCircle size={15} /> {!issue ? 'Open chat' : 'Pick chat in WhatsApp'}</a>
            </div>
          </div>
          {phone.trim() && issue && <p className="text-sm" style={{ color: 'var(--faint)' }}>That number looks {issue === 'short' ? 'too short' : 'too long'}, so WhatsApp will ask you to choose the chat.</p>}
        </div>

        {/* delete */}
        {!isNew && (
          <div className="flex flex-wrap items-center gap-3">
            {!confirmDel
              ? <button type="button" className="btn tool-sm" onClick={() => setConfirmDel(true)}><Trash2 size={14} /> Delete template</button>
              : <>
                <span className="text-sm">Delete “{original?.title}” for good?</span>
                <button type="button" className="btn btn-solid tool-sm" onClick={remove} disabled={save.s === 'saving'}><Trash2 size={14} /> Yes, delete</button>
                <button type="button" className="btn tool-sm" onClick={() => setConfirmDel(false)}>Cancel</button>
              </>}
          </div>
        )}
      </section>
    </div>
  )
}
