'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AlertTriangle, Check, Copy, RotateCcw, Search, Send, Trash2, X } from 'lucide-react'
import { PageShell } from '@/components/ui/PageShell'
import { OutreachStats } from '@/components/ui/OutreachStats'
import { Gate } from '@/components/pages/BillingView'
import { authHeaders, isUnlocked, lock } from '@/lib/admin-auth'
import { READS_URL } from '@/lib/reads'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import { KINDS, MAX_NAME, TZ, isKind, isStatus, type Kind, type SendRec, type Status, type Templates } from '@/lib/outreach'
import { cleanPhoneInput, isLikelyLandline, normalizeNumber, numberIssue, waLink } from '@/lib/wa-utils'

// Hidden admin tool "D2C - Outreach": one phone number, three editable templates (pitch, follow-up, quick reply),
// one wa.me click-to-chat link per tap (free and manual, you press send in WhatsApp yourself).
// Storage: the reads-api (Neon, encrypted) when NEXT_PUBLIC_READS_URL is set, otherwise this browser's localStorage.

const LOCAL_STORE = 'torch_outreach_v2'
const MAX_TEMPLATE = 4000   // wa.me links stay well under common URL limits
const PAGE_SIZE = 50
const SERVER = !!READS_URL

const DEFAULTS: Templates = {
  pitch: `Halo👋
Perkenalkan, saya Jasper dari Torch Engineer.
Kami membantu bisnis berkembang dengan solusi digital, mulai dari website profesional hingga aplikasi web dengan sistem terintegrasi untuk transaksi, laporan, manajemen pelanggan, inventory, dan otomatisasi proses bisnis, yang dapat disesuaikan dengan kebutuhan operasional.

Saya ingin menawarkan kesempatan untuk melihat beberapa referensi desain yang relevan.
Boleh saya mengirimkannya?

Balas STOP jika tidak relevan.`,
  followup: `Halo👋
Saya Jasper dari Torch Engineer, menindaklanjuti pesan saya sebelumnya. Mungkin pesan tadi terselip di antara kesibukan Anda.

Kami punya beberapa referensi desain website dan sistem bisnis yang relevan, dan saya senang mengirimkannya kapan pun Anda siap.
Jika saat ini belum dibutuhkan, tidak masalah. Terima kasih atas waktunya 🙏

Balas STOP jika tidak relevan.`,
  reply: `Terima kasih sudah membalas 🙏
Berikut beberapa referensi dari Torch Engineer sebagai gambaran: https://www.torchengineer.com/archive/

Agar rekomendasi kami tepat sasaran, boleh saya tahu:
1. Bidang usaha Anda?
2. Apa yang paling ingin dibantu: website, transaksi, laporan, inventory, atau otomatisasi proses?
3. Apakah saat ini sudah memiliki website atau sistem?

Setelah itu saya siapkan gambaran solusi dan estimasinya.`,
}

const uid = () => (typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`)

const pickTemplates = (raw: any): Templates => ({ ...DEFAULTS, ...Object.fromEntries(KINDS.filter(k => typeof raw?.[k] === 'string').map(k => [k, raw[k]])) })

type ApiResult = { ok: true; data: any } | { ok: false; status: number }

/** One call to the reads-api. A 401 means the login expired: back to the password screen. */
async function api(method: string, query = '', body?: unknown, keepalive = false): Promise<ApiResult> {
  try {
    const r = await fetch(`${READS_URL}/api/outreach${query}`, {
      method, cache: 'no-store', keepalive,
      headers: { 'Content-Type': 'application/json', ...authHeaders() },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
    if (r.status === 401) { lock(); window.location.reload(); return { ok: false, status: 401 } }
    if (!r.ok) return { ok: false, status: r.status }
    return { ok: true, data: await r.json() }
  } catch { return { ok: false, status: 0 } }
}

const fromServer = (s: any): SendRec | null =>
  s && typeof s.id === 'string' && typeof s.number === 'string' && isKind(s.kind) && isStatus(s.status) && !Number.isNaN(Date.parse(s.createdAt))
    ? { id: s.id, number: s.number, kind: s.kind, status: s.status, at: Date.parse(s.createdAt), name: typeof s.name === 'string' && s.name ? s.name : undefined }
    : null

export function OutreachView() {
  const [auth, setAuth] = useState<'check' | 'locked' | 'open'>('check')
  useEffect(() => { setAuth(isUnlocked() ? 'open' : 'locked') }, [])
  return (
    <PageShell narrow={auth !== 'open'} eyebrow="Admin" title="D2C - Outreach">
      {auth === 'open' ? <Outreach /> : auth === 'locked' ? <Gate onOpen={() => setAuth('open')} /> : null}
    </PageShell>
  )
}

function Outreach() {
  const { t: all, locale } = useLanguage()
  const t = all.outreach
  const [phone, setPhone] = useState('')
  const [name, setName] = useState('')
  const [tpls, setTpls] = useState<Templates>(DEFAULTS)
  const [history, setHistory] = useState<SendRec[]>([])
  const [load, setLoad] = useState<'loading' | 'ready' | 'error'>('loading')
  const [saveState, setSaveState] = useState<'saved' | 'saving' | 'failed'>('saved')
  const [storageOk, setStorageOk] = useState(true)
  const [unsynced, setUnsynced] = useState<Set<string>>(new Set())
  const [actionError, setActionError] = useState(false)
  const [copied, setCopied] = useState<Kind | null>(null)
  const [filter, setFilter] = useState<'all' | Status>('all')
  const [query, setQuery] = useState('')
  const [visible, setVisible] = useState(PAGE_SIZE)

  const touched = useRef(false)                       // true once the user edited a template (never save the untouched defaults)
  const latest = useRef({ tpls, history }); latest.current = { tpls, history }
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  // ---- load once
  const loadAll = useCallback(async () => {
    setLoad('loading')
    if (SERVER) {
      const r = await api('GET')
      if (!r.ok) { setLoad('error'); return }
      setTpls(pickTemplates(r.data.templates))
      setHistory((Array.isArray(r.data.sends) ? r.data.sends : []).map(fromServer).filter(Boolean) as SendRec[])
    } else {
      let raw: string | null = null
      try { raw = localStorage.getItem(LOCAL_STORE) } catch { setStorageOk(false) }
      if (raw) {
        try {
          const v = JSON.parse(raw)
          setTpls(pickTemplates(v?.tpls))
          if (Array.isArray(v?.history)) {
            setHistory(v.history.filter((h: any) => h && typeof h.id === 'string' && typeof h.number === 'string' && isKind(h.kind) && typeof h.at === 'number')
              .map((h: any) => ({ id: h.id, number: h.number, kind: h.kind, at: h.at, status: isStatus(h.status) ? h.status : 'pending', name: typeof h.name === 'string' && h.name ? h.name : undefined })))
          }
        } catch { /* corrupt data: start fresh */ }
      }
    }
    setLoad('ready')
  }, [])
  useEffect(() => { loadAll() }, [loadAll])

  // ---- persistence
  const persist = useCallback(async (keepalive = false): Promise<boolean> => {
    const { tpls: tp, history: hs } = latest.current
    if (SERVER) return (await api('PUT', '?what=templates', tp, keepalive)).ok
    try { localStorage.setItem(LOCAL_STORE, JSON.stringify({ tpls: tp, history: hs })); setStorageOk(true); return true } catch { setStorageOk(false); return false }
  }, [])

  // Save 0.6 s after the last change. With the server only the templates are saved this way (history changes are
  // sent one by one); without a server the templates and the history go to localStorage together.
  const dirty = useRef(false)
  const skipTpls = useRef(true)                       // the first run after loading only reflects the loaded data: nothing to save yet
  const skipHistory = useRef(true)
  const schedule = useCallback(() => {
    dirty.current = true
    setSaveState('saving')
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(async () => { const ok = await persist(); if (ok) dirty.current = false; setSaveState(ok ? 'saved' : 'failed') }, 600)
  }, [persist])
  useEffect(() => {
    if (load !== 'ready') return
    if (skipTpls.current) { skipTpls.current = false; return }
    if (SERVER && !touched.current) return
    schedule()
    return () => { if (timer.current) clearTimeout(timer.current) }
  }, [load, tpls, schedule]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (SERVER || load !== 'ready') return
    if (skipHistory.current) { skipHistory.current = false; return }
    schedule()
    return () => { if (timer.current) clearTimeout(timer.current) }
  }, [load, history]) // eslint-disable-line react-hooks/exhaustive-deps

  // flush a pending save if the tab is closed or hidden inside the 0.6 s window
  useEffect(() => {
    const flush = () => { if (dirty.current && load === 'ready') persist(true) }
    const onHide = () => { if (document.visibilityState === 'hidden') flush() }
    window.addEventListener('pagehide', flush)
    document.addEventListener('visibilitychange', onHide)
    return () => { window.removeEventListener('pagehide', flush); document.removeEventListener('visibilitychange', onHide) }
  }, [load, persist])

  // ---- phone
  const number = useMemo(() => normalizeNumber(phone), [phone])
  const issue = useMemo(() => (phone.trim() ? numberIssue(number) : null), [phone, number])
  const valid = !!phone.trim() && !issue
  const landline = valid && isLikelyLandline(number)
  const prior = useMemo(() => (valid ? history.filter(h => h.number === number) : []), [history, valid, number])

  const dateFmt = useMemo(() => new Intl.DateTimeFormat(locale === 'id' ? 'id-ID' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: TZ }), [locale])

  const stageText: Record<Kind, [string, string]> = {
    pitch: [t.stagePitch, t.stagePitchWhen],
    followup: [t.stageFollowup, t.stageFollowupWhen],
    reply: [t.stageReply, t.stageReplyWhen],
  }
  const kindName: Record<Kind, string> = { pitch: t.kindPitch, followup: t.kindFollowup, reply: t.kindReply }
  const statusName: Record<Status, string> = { pending: t.statusPending, approved: t.statusApproved, rejected: t.statusRejected }

  // ---- history actions (optimistic; the server call follows)
  const createOnServer = async (rec: SendRec) => {
    const r = await api('POST', '', { id: rec.id, number: rec.number, kind: rec.kind, status: rec.status, name: rec.name })
    if (r.ok) {
      const s = fromServer(r.data.send)
      if (s) setHistory(h => h.map(x => (x.id === rec.id ? { ...x, at: s.at } : x)))
      setUnsynced(u => { const n = new Set(u); n.delete(rec.id); return n })
    } else setUnsynced(u => new Set(u).add(rec.id))
  }

  const log = (kind: Kind) => {
    const rec: SendRec = { id: uid(), number, kind, at: Date.now(), status: 'pending', name: name.trim() || undefined }
    setHistory(h => [rec, ...h])
    if (SERVER) createOnServer(rec)
  }

  const retryUnsynced = () => {
    for (const rec of latest.current.history) if (unsynced.has(rec.id)) createOnServer(rec)
  }

  const setStatus = async (rec: SendRec, status: Status) => {
    setHistory(h => h.map(x => (x.id === rec.id ? { ...x, status } : x)))
    if (!SERVER || unsynced.has(rec.id)) return   // not on the server yet: the retry sends the current status
    const r = await api('PUT', `?id=${encodeURIComponent(rec.id)}`, { status })
    if (!r.ok) { setHistory(h => h.map(x => (x.id === rec.id ? { ...x, status: rec.status } : x))); setActionError(true) } else setActionError(false)
  }

  const removeOne = async (rec: SendRec) => {
    if (!confirm(t.removeConfirm)) return
    setHistory(h => h.filter(x => x.id !== rec.id))
    if (!SERVER || unsynced.has(rec.id)) { setUnsynced(u => { const n = new Set(u); n.delete(rec.id); return n }); return }
    const r = await api('DELETE', `?id=${encodeURIComponent(rec.id)}`)
    if (!r.ok) { setHistory(h => [rec, ...h].sort((a, b) => b.at - a.at)); setActionError(true) } else setActionError(false)
  }

  const clearAll = async () => {
    if (!confirm(t.clearHistoryConfirm)) return
    const before = latest.current.history
    setHistory([]); setUnsynced(new Set())
    if (!SERVER) return
    const r = await api('DELETE', '?all=1')
    if (!r.ok) { setHistory(before); setActionError(true) } else setActionError(false)
  }

  // ---- templates
  const editTemplate = (kind: Kind, value: string) => { touched.current = true; setTpls(p => ({ ...p, [kind]: value })) }
  const resetOne = (kind: Kind) => { if (confirm(t.resetOneConfirm)) editTemplate(kind, DEFAULTS[kind]) }
  const copy = async (kind: Kind) => {
    try { await navigator.clipboard.writeText(tpls[kind]); setCopied(kind); setTimeout(() => setCopied(c => (c === kind ? null : c)), 1500) } catch { /* clipboard blocked: ignore */ }
  }

  const sendWarning = (kind: Kind): { text: string; danger: boolean } | null => {
    if (!valid) return null
    if (prior.some(h => h.status === 'rejected')) return { text: t.wasRejected, danger: true }
    const same = prior.find(h => h.kind === kind)
    if (same) return { text: t.alreadySent.replace('{date}', dateFmt.format(same.at)), danger: false }
    if (kind !== 'pitch' && !prior.some(h => h.kind === 'pitch')) return { text: t.noPitchYet, danger: false }
    return null
  }

  // ---- history list
  const shown = useMemo(() => {
    const digits = query.replace(/\D/g, ''), text = query.trim().toLowerCase()
    const hit = (h: SendRec) => !text || (h.name ?? '').toLowerCase().includes(text) || (!!digits && h.number.includes(digits))
    return history.filter(h => (filter === 'all' || h.status === filter) && hit(h))
  }, [history, filter, query])
  const counts = useMemo(() => ({ all: history.length, pending: history.filter(h => h.status === 'pending').length, approved: history.filter(h => h.status === 'approved').length, rejected: history.filter(h => h.status === 'rejected').length }), [history])

  if (load === 'loading') return <p className="text-sm" style={{ color: 'var(--faint)' }}>{t.loading}</p>
  if (load === 'error') {
    return (
      <div className="space-y-4" role="alert">
        <p className="flex items-start gap-1.5 text-sm" style={{ color: 'var(--danger)' }}><AlertTriangle size={14} className="mt-0.5 shrink-0" /> {t.loadFailed}</p>
        <button type="button" onClick={loadAll} className="btn"><RotateCcw size={14} /> {t.retry}</button>
      </div>
    )
  }

  const notice = (text: string, danger = true) => (
    <p className="flex items-start gap-1.5 text-xs" style={{ color: danger ? 'var(--danger)' : 'var(--muted)' }} role={danger ? 'alert' : undefined}><AlertTriangle size={12} className="mt-0.5 shrink-0" /> <span>{text}</span></p>
  )

  const filters: ['all' | Status, string][] = [['all', t.filterAll], ['pending', t.statusPending], ['approved', t.statusApproved], ['rejected', t.statusRejected]]

  return (
    <div className="space-y-12">
      {/* status notices */}
      {(!SERVER || !storageOk || actionError || unsynced.size > 0) && (
        <div className="space-y-2">
          {!SERVER && notice(t.localMode, false)}
          {!SERVER && !storageOk && notice(t.noStorage)}
          {actionError && notice(t.actionFailed)}
          {unsynced.size > 0 && (
            <div className="flex flex-wrap items-center gap-3">
              {notice(t.syncFailed.replace('{n}', String(unsynced.size)))}
              <button type="button" onClick={retryUnsynced} className="btn !min-h-[34px] !px-3 !text-xs"><RotateCcw size={12} /> {t.retry}</button>
            </div>
          )}
        </div>
      )}

      {/* client / business name + single phone field */}
      <section className="max-w-md">
        <label htmlFor="wa-name" className="t-eyebrow">{t.nameLabel}</label>
        <input id="wa-name" type="text" value={name} onChange={e => setName(e.target.value)} maxLength={MAX_NAME} placeholder={t.namePlaceholder}
          className="field mt-2" autoComplete="off" />
        <p className="mt-2 text-xs" style={{ color: 'var(--faint)' }}>{t.nameHint}</p>

        <label htmlFor="wa-phone" className="t-eyebrow mt-6 block">{t.phoneLabel}</label>
        <input id="wa-phone" type="tel" inputMode="tel" value={phone} onChange={e => setPhone(e.target.value)} placeholder={t.phonePlaceholder}
          onPaste={e => {                                // pasted text is cleaned straight away: 0821199%81710 -> +62 821-1998-1710
            const text = e.clipboardData.getData('text')
            if (!text) return
            e.preventDefault()
            setPhone(cleanPhoneInput(text))
          }}
          onBlur={() => setPhone(p => cleanPhoneInput(p))}   // typed text is tidied when you leave the field
          className={`field mt-2 font-mono tabular-nums ${issue ? 'err' : ''}`} autoComplete="off" spellCheck={false}
          aria-invalid={!!issue} aria-describedby="wa-phone-hint" />
        <p id="wa-phone-hint" className="mt-2 text-xs" style={{ color: issue ? 'var(--danger)' : 'var(--faint)' }}>
          {issue ? (issue === 'empty' ? t.issueNone : issue === 'short' ? t.issueShort : t.issueLong) : valid ? `+${number}` : t.phoneHint}
        </p>
        {landline && <div className="mt-1">{notice(t.landline, false)}</div>}
      </section>

      {/* templates */}
      <section aria-labelledby="wa-tpl-title">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 id="wa-tpl-title" className="t-eyebrow">{t.templatesTitle}</h2>
            <p className="mt-1 text-xs" style={{ color: 'var(--faint)' }}>{t.templatesHint}</p>
          </div>
          <p className="flex items-center gap-1.5 text-xs" style={{ color: saveState === 'failed' ? 'var(--danger)' : 'var(--faint)' }} aria-live="polite">
            {saveState === 'saved' ? <><Check size={12} /> {t.saved}</> : saveState === 'saving' ? t.saving : t.saveFailed}
          </p>
        </div>

        <div className="mt-5 grid gap-5 lg:grid-cols-3">
          {KINDS.map(kind => {
            const text = tpls[kind]
            const empty = text.trim().length === 0
            const warn = sendWarning(kind)
            const canSend = valid && !empty
            const [title, when] = stageText[kind]
            return (
              <article key={kind} className="flex flex-col rounded-2xl border p-4 sm:p-5" style={{ borderColor: 'var(--line)' }}>
                <h3 className="text-base font-medium">{title}</h3>
                <p className="text-xs" style={{ color: 'var(--faint)' }}>{when}</p>
                <label htmlFor={`wa-tpl-${kind}`} className="sr-only">{title}</label>
                <textarea id={`wa-tpl-${kind}`} value={text} maxLength={MAX_TEMPLATE} rows={12} onChange={e => editTemplate(kind, e.target.value)}
                  className="field mt-3 min-h-[14rem] flex-1 resize-y leading-relaxed" />
                <div className="mt-2 flex items-center justify-between text-xs" style={{ color: 'var(--faint)' }}>
                  <span className="tabular-nums">{text.length} {t.chars}</span>
                  <button type="button" onClick={() => resetOne(kind)} disabled={text === DEFAULTS[kind]} className="inline-flex items-center gap-1 underline-offset-2 hover:underline disabled:no-underline disabled:opacity-40">
                    <RotateCcw size={12} /> {t.resetOne}
                  </button>
                </div>
                {warn && <div className="mt-3">{notice(warn.text, warn.danger)}</div>}
                <div className="mt-4 flex flex-wrap gap-2">
                  {canSend ? (
                    <a href={waLink(number, text)} target="_blank" rel="noopener noreferrer" onClick={() => log(kind)} className="btn btn-solid !min-h-[44px] !px-4">
                      <Send size={14} /> {t.send}
                    </a>
                  ) : (
                    <button type="button" disabled className="btn btn-solid !min-h-[44px] !px-4 opacity-40"><Send size={14} /> {t.send}</button>
                  )}
                  <button type="button" onClick={() => copy(kind)} disabled={empty} className="btn !min-h-[44px] !px-4 disabled:opacity-40">
                    {copied === kind ? <Check size={14} /> : <Copy size={14} />} {copied === kind ? t.copied : t.copy}
                  </button>
                </div>
                {!canSend && <p className="mt-2 text-xs" style={{ color: 'var(--faint)' }}>{empty ? t.emptyTemplate : t.phoneEmpty}</p>}
              </article>
            )
          })}
        </div>
      </section>

      {/* statistics */}
      <section aria-labelledby="wa-stats-title">
        <h2 id="wa-stats-title" className="t-eyebrow mb-3">{t.statsTitle}</h2>
        <OutreachStats history={history} t={t} />
      </section>

      {/* history */}
      <section aria-labelledby="wa-hist-title">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="wa-hist-title" className="t-eyebrow">{t.historyTitle}</h2>
          <button type="button" onClick={clearAll} disabled={!history.length} className="btn !min-h-[40px] !px-4 disabled:opacity-40"><Trash2 size={14} /> {t.clearHistory}</button>
        </div>

        {history.length === 0 ? (
          <p className="mt-3 text-sm" style={{ color: 'var(--faint)' }}>{t.historyEmpty}</p>
        ) : (
          <>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <div role="group" aria-label={t.historyTitle} className="flex flex-wrap gap-1.5">
                {filters.map(([f, l]) => (
                  <button key={f} type="button" aria-pressed={filter === f} onClick={() => { setFilter(f); setVisible(PAGE_SIZE) }}
                    className={`btn !min-h-[36px] !px-3 !text-xs ${filter === f ? 'btn-solid' : ''}`}>{l} <span className="tabular-nums opacity-70">{counts[f]}</span></button>
                ))}
              </div>
              <div className="relative">
                <label htmlFor="wa-search" className="sr-only">{t.searchLabel}</label>
                <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--faint)' }} />
                <input id="wa-search" type="search" value={query} onChange={e => { setQuery(e.target.value); setVisible(PAGE_SIZE) }} placeholder={t.searchPlaceholder}
                  className="field !pl-9 text-sm" autoComplete="off" />
              </div>
            </div>

            {shown.length === 0 ? (
              <p className="mt-4 text-sm" style={{ color: 'var(--faint)' }}>{t.noMatch}</p>
            ) : (
              <ul className="mt-2">
                {shown.slice(0, visible).map(h => (
                  <li key={h.id} className="flex flex-wrap items-center justify-between gap-3 border-b py-3" style={{ borderColor: 'var(--line)' }}>
                    <div className="min-w-0">
                      {h.name && <p className="truncate text-sm font-medium" title={h.name}>{h.name}</p>}
                      <p className={`font-mono tabular-nums ${h.name ? 'text-sm' : ''}`} style={h.name ? { color: 'var(--muted)' } : undefined}>+{h.number}</p>
                      <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs" style={{ color: 'var(--muted)' }}>
                        <span>{kindName[h.kind]}</span><span aria-hidden>·</span><span className="tabular-nums">{dateFmt.format(h.at)}</span>
                        {unsynced.has(h.id) && <span className="inline-flex items-center gap-1" style={{ color: 'var(--danger)' }}><AlertTriangle size={11} /> {t.syncFailed.replace('{n}', '1')}</span>}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full border px-3 py-1 text-xs" style={h.status === 'approved' ? { borderColor: 'var(--fg)', background: 'var(--fg)', color: 'var(--bg)' } : { borderColor: 'var(--line-strong)', color: h.status === 'rejected' ? 'var(--faint)' : 'var(--fg)', textDecoration: h.status === 'rejected' ? 'line-through' : undefined }}>
                        {statusName[h.status]}
                      </span>
                      <button type="button" aria-pressed={h.status === 'approved'} title={h.status === 'approved' ? t.reopen : t.approve}
                        onClick={() => setStatus(h, h.status === 'approved' ? 'pending' : 'approved')}
                        className={`btn !min-h-[40px] !px-3 ${h.status === 'approved' ? 'btn-solid' : ''}`} aria-label={`${t.approve}: ${h.name ? h.name + ' ' : ''}+${h.number}`}><Check size={14} /> <span className="hidden sm:inline">{t.approve}</span></button>
                      <button type="button" aria-pressed={h.status === 'rejected'} title={h.status === 'rejected' ? t.reopen : t.reject}
                        onClick={() => setStatus(h, h.status === 'rejected' ? 'pending' : 'rejected')}
                        className={`btn !min-h-[40px] !px-3 ${h.status === 'rejected' ? 'btn-solid' : ''}`} aria-label={`${t.reject}: ${h.name ? h.name + ' ' : ''}+${h.number}`}><X size={14} /> <span className="hidden sm:inline">{t.reject}</span></button>
                      <button type="button" onClick={() => removeOne(h)} className="btn !min-h-[40px] !px-3" aria-label={`${t.remove}: ${h.name ? h.name + ' ' : ''}+${h.number}`} title={t.remove}><Trash2 size={14} /></button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            {shown.length > visible && (
              <button type="button" onClick={() => setVisible(v => v + PAGE_SIZE)} className="btn mt-4">{t.showMore.replace('{n}', String(shown.length - visible))}</button>
            )}
          </>
        )}
      </section>

      {/* compliance */}
      <section className="rounded-2xl border p-5 sm:p-6" style={{ borderColor: 'var(--line)' }}>
        <p className="t-eyebrow">{t.complianceTitle}</p>
        <ul className="mt-4 list-disc space-y-2 pl-5 text-sm leading-relaxed" style={{ color: 'var(--body-text)' }}>
          {t.compliance.map((line: string) => <li key={line}>{line}</li>)}
        </ul>
        <p className="mt-4 text-xs" style={{ color: 'var(--faint)' }}>{t.free}</p>
      </section>
    </div>
  )
}
