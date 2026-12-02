'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Download, Link2, Lock, Plus, RefreshCw, Repeat, Save, Unlink, X } from 'lucide-react'
import { PageShell } from '@/components/ui/PageShell'
import { Select } from '@/components/ui/Select'
import { Field } from '@/components/ui/Field'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import {
  BL, CURRENCIES, CYCLE_LIST, PATTERNS, PATTERN_KEY, SESSION_KEY, addMonths, buildModel, canonAmount, convertAmount, currencyOf, hashPassword, isCorrectHash, isValidIso, isoDate,
  isPattern, issueNumber, money, showAmount, toMinor, type BillSnap, type Currency, type Cycle, type DocKind, type PatternStyle,
} from '@/lib/billing'
import { announce } from '@/lib/admin-bus'
import { REMOTE, adminCall, clientCode, clientLabel, loadClients, type Client, type InvoiceRec, type InvoiceStatus } from '@/lib/admin-data'
import { BillingHistory } from '@/components/pages/BillingHistory'
import { SERVER_AUTH, announceAuth, isUnlocked, serverLogin } from '@/lib/admin-auth'
import { canvasToPdf, canvasToPng, loadLogo, renderDocument, saveBlob, type Theme } from '@/lib/billing-render'
import { Dropdown } from '@/components/ui/Dropdown'

export type ServiceOpt = { slug: string; en: string; id: string }
type Line = { key: number; desc: string; price: string; cycle: Cycle }
type Errs = Record<string, string>

const EMPTY_CLIENT = { name: '', company: '', address: '', email: '', phone: '' }
/** Ready-made text for the optional fields. It is real, editable text in the form (it also shows as the hint if the field is emptied). */
const DEFAULT_NOTES = 'Kami tetap hadir setelah proyek selesai. Hubungi kami kapan pun Anda membutuhkan bantuan teknis atau pengembangan lebih lanjut.'
const DEFAULT_PAY_INFO = 'Bank Central Asia | BCA\n0661699654\nJulio Quasimodo Tanisi Silalahi'
/** The form is kept in this browser while it is being filled in, so a refresh never loses it. Only "Clear form" removes it. */
const DRAFT_KEY = 'torch-billing-form-v1'
const group = (title: string, first?: boolean) => (
  <p className={`t-eyebrow ${first ? '' : 'border-t pt-9'}`} style={first ? undefined : { borderColor: 'var(--line)' }}>{title}</p>
)

/**
 * Hidden billing page (/billing/): invoice and payment-receipt generator. Not in the navigation, sitemap or site search,
 * noindex (see app/billing/page.tsx), behind a password (lib/billing-config.ts). Unlike /website-form/ this page DOES follow
 * the EN/ID toggle. The currency is auto-detected from the language (English -> USD, Indonesian -> IDR) and can be switched on its
 * own with the currency dropdown (e.g. English wording with rupiah). Document numbers are issued automatically and never repeat
 * (lib/billing.ts). Documents are drawn by lib/billing-render.ts in the active site theme.
 *
 * Opening or refreshing the page always starts with a NEW document number, today as the issue date and a due date one month later
 * (the two dates stay editable; the due date follows the issue date until it is edited by hand). The rest of the form is kept
 * between refreshes (DRAFT_KEY), the number and the dates never are.
 * A document is written to the billing history once per number (PDF, then PNG = one record).
 */
export function BillingView({ services }: { services: ServiceOpt[] }) {
  const { locale } = useLanguage()
  const c = BL[locale]
  const [auth, setAuth] = useState<'check' | 'locked' | 'open'>('check')

  useEffect(() => {
    setAuth(isUnlocked() ? 'open' : 'locked')
  }, [])

  return (
    <PageShell narrow={auth !== 'open'} wide={auth === 'open'} compact={auth === 'open'} eyebrow={c.eyebrow} title={c.title}>
      {auth === 'open' ? <Workspace services={services} /> : auth === 'locked' ? <Gate onOpen={() => setAuth('open')} /> : null}
    </PageShell>
  )
}

/** Two views of the Billing page: the document form and the billing history. The form stays mounted while History is open, so nothing typed is lost. */
function Workspace({ services }: { services: ServiceOpt[] }) {
  const { locale } = useLanguage()
  const h = BL[locale].h
  const [view, setView] = useState<'new' | 'history'>('new')
  const [reload, setReload] = useState(0)
  const [pending, setPending] = useState<BillSnap | null>(null)
  useEffect(() => { if (new URLSearchParams(window.location.search).get('tab') === 'history') setView('history') }, [])
  return (
    <div className="space-y-8">
      <div className="wf-chips !mt-0 border-b pb-6" role="tablist" style={{ borderColor: 'var(--line)' }}>
        {(['new', 'history'] as const).map(v => (
          <button key={v} type="button" role="tab" aria-selected={view === v} className={`wf-chip ${view === v ? 'on' : ''}`} onClick={() => setView(v)}>{v === 'new' ? h.tabNew : h.tabHistory}</button>
        ))}
      </div>
      <div hidden={view !== 'new'} className="max-w-5xl"><Generator services={services} onSaved={() => setReload(n => n + 1)} pending={pending} onPendingUsed={() => setPending(null)} /></div>
      {view === 'history' && <BillingHistory reloadKey={reload} onOpen={snap => { setPending(snap); setView('new'); window.scrollTo({ top: 0, behavior: 'smooth' }) }} />}
    </div>
  )
}

/* ── password gate ──────────────────────────────────────────────────────────────────────────────────────────────── */

export function Gate({ onOpen }: { onOpen: () => void }) {
  const { locale } = useLanguage()
  const g = BL[locale].gate
  const [pw, setPw] = useState('')
  const [error, setError] = useState('')
  const [fails, setFails] = useState(0)
  const [until, setUntil] = useState(0)
  const [now, setNow] = useState(() => Date.now())
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (until <= Date.now()) return
    const t = setInterval(() => { setNow(Date.now()); if (Date.now() >= until) clearInterval(t) }, 500)
    return () => clearInterval(t)
  }, [until])
  const waitS = Math.max(0, Math.ceil((until - now) / 1000))

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (busy || waitS > 0 || !pw) return
    setBusy(true)
    try {
      if (SERVER_AUTH) {   // password is checked on the server (Neon-backed, rate-limited)
        const r = await serverLogin(pw)
        if (r === 'ok') { onOpen(); return }
        setPw('')
        if (r === 'locked') { setError(g.locked); setUntil(Date.now() + 60_000); setNow(Date.now()) }
        else setError(r === 'down' ? g.down : g.wrong)
        return
      }
      if (typeof crypto === 'undefined' || !crypto.subtle) { setError(g.noCrypto); return }
      const h = await hashPassword(pw)
      if (isCorrectHash(h)) {
        try { sessionStorage.setItem(SESSION_KEY, h) } catch { /* private mode: the gate just asks again after a reload */ }
        announceAuth()
        onOpen()
        return
      }
      const n = fails + 1
      setFails(n); setPw(''); setError(g.wrong)
      if (n % 5 === 0) { setUntil(Date.now() + 30_000); setNow(Date.now()) }   // brief pause after every 5 misses
    } finally { setBusy(false) }
  }

  return (
    <form onSubmit={submit} noValidate className="contact-form space-y-9">
      <p className="max-w-xl text-[1.05rem] leading-[1.8]" style={{ color: 'var(--body-text)' }}>{g.hint}</p>
      <Field optionalText="" name="billing-pw" label={g.label} error={waitS > 0 ? g.wait(waitS) : error}>
        <input id="billing-pw" name="billing-pw" type="password" autoComplete="current-password" autoFocus value={pw}
          onChange={e => { setPw(e.target.value); setError('') }} className={`field ${error || waitS > 0 ? 'err' : ''}`} />
      </Field>
      <button type="submit" disabled={busy || waitS > 0 || !pw} className="btn btn-solid w-full sm:w-auto disabled:opacity-50">
        <Lock size={14} /> {g.button}
      </button>
    </form>
  )
}

/* ── generator ──────────────────────────────────────────────────────────────────────────────────────────────────── */

function Generator({ services, onSaved, pending, onPendingUsed }: { services: ServiceOpt[]; onSaved: () => void; pending: BillSnap | null; onPendingUsed: () => void }) {
  const { locale } = useLanguage()
  const c = BL[locale], f = c.f
  const [curPick, setCurPick] = useState<Currency | null>(null)   // null = auto-detected from the language
  const cur = curPick ?? currencyOf(locale)
  const [pattern, setPattern] = useState<PatternStyle>('circuit')   // background style; the last choice is remembered in this browser
  useEffect(() => { try { const v = localStorage.getItem(PATTERN_KEY); if (isPattern(v)) setPattern(v) } catch { /* default style */ } }, [])
  const choosePattern = (p: PatternStyle) => { setPattern(p); try { localStorage.setItem(PATTERN_KEY, p) } catch { /* not remembered */ } }

  const [kind, setKind] = useState<DocKind>('invoice')
  const [invNo, setInvNo] = useState('')
  const [rctNo, setRctNo] = useState('')
  const [issue, setIssue] = useState('')
  const [due, setDue] = useState('')
  const [dueAuto, setDueAuto] = useState(true)               // true = the due date still follows the issue date (+1 month); false = it was edited by hand
  const [paidOn, setPaidOn] = useState('')
  const [client, setClient] = useState(EMPTY_CLIENT)
  const [typeIdx, setTypeIdx] = useState(-1)
  const [typeOther, setTypeOther] = useState('')
  const [projectName, setProjectName] = useState('')
  const [lines, setLines] = useState<Line[]>([{ key: 1, desc: '', price: '', cycle: 'once' }])
  const [methodIdx, setMethodIdx] = useState(-1)
  const [reference, setReference] = useState('')
  const [refAuto, setRefAuto] = useState(true)               // true = the reference still follows the latest invoice number (not edited by hand)
  const [latestInv, setLatestInv] = useState('')             // number of the most recent saved invoice
  const [payInfo, setPayInfo] = useState(DEFAULT_PAY_INFO)
  const [notes, setNotes] = useState(DEFAULT_NOTES)
  const [hydrated, setHydrated] = useState(false)
  const [errs, setErrs] = useState<Errs>({})
  const [clientId, setClientId] = useState('')              // the saved client this document is linked to ('' = typed by hand)
  const [clients, setClients] = useState<Client[] | null>(null)
  const [fillNote, setFillNote] = useState('')
  const [saveMsg, setSaveMsg] = useState<{ ok: boolean; text: string; href?: string } | null>(null)
  const [busy, setBusy] = useState<'' | 'pdf' | 'png' | 'draft'>('')
  const [fail, setFail] = useState('')
  const [theme, setTheme] = useState<Theme>('dark')
  const [logo, setLogo] = useState<HTMLImageElement | null>(null)
  const nextKey = useRef(2)
  const holder = useRef<HTMLDivElement>(null)
  /** number -> what the document said when it was downloaded; a number is only ever reused for the very same content. */
  const downloaded = useRef(new Map<string, string>())
  /** number -> what has been written to the billing history for it in this session. PDF, then PNG of the same document = ONE record. */
  const recorded = useRef(new Map<string, { sig: string; status: InvoiceStatus }>())
  const inflight = useRef(new Set<string>())   // numbers being written right now (a double click can never write twice)

  /** Today's date, a due date one month out and fresh numbers (set on the client so the static page never mismatches). Runs on every open / refresh. */
  const defaults = useCallback(() => {
    const today = isoDate(new Date())
    setIssue(today); setDue(addMonths(today, 1)); setDueAuto(true); setPaidOn(today)
    setInvNo(issueNumber('invoice')); setRctNo(issueNumber('receipt'))
  }, [])
  useEffect(() => { defaults() }, [defaults])

  // restore the form that was being filled in before a refresh / tab switch (a document opened from the history wins over it).
  // The document number and the dates are NOT restored: every open / refresh starts with a new number and today's date (see defaults()).
  useEffect(() => {
    try {
      const raw = pending ? null : localStorage.getItem(DRAFT_KEY)
      if (raw) {
        const d = JSON.parse(raw)
        if (d && d.v === 1) {
          if (d.kind === 'invoice' || d.kind === 'receipt') setKind(d.kind)
          if (d.client && typeof d.client === 'object') setClient({ ...EMPTY_CLIENT, ...d.client })
          if (typeof d.clientId === 'string') setClientId(d.clientId)
          if (typeof d.typeIdx === 'number') setTypeIdx(d.typeIdx)
          if (typeof d.typeOther === 'string') setTypeOther(d.typeOther)
          if (typeof d.projectName === 'string') setProjectName(d.projectName)
          if (Array.isArray(d.lines) && d.lines.length) {
            const ls: Line[] = d.lines.map((l: Partial<Line>, i: number) => ({ key: i + 1, desc: String(l.desc ?? ''), price: String(l.price ?? ''), cycle: (CYCLE_LIST as readonly string[]).includes(String(l.cycle)) ? (l.cycle as Cycle) : 'once' }))
            nextKey.current = ls.length + 1
            setLines(ls)
          }
          if (typeof d.methodIdx === 'number') setMethodIdx(d.methodIdx)
          if (typeof d.reference === 'string') setReference(d.reference)
          if (typeof d.refAuto === 'boolean') setRefAuto(d.refAuto)
          if (typeof d.payInfo === 'string') setPayInfo(d.payInfo)
          if (typeof d.notes === 'string') setNotes(d.notes)
          if (d.curPick === 'IDR' || d.curPick === 'USD') setCurPick(d.curPick)
        }
      }
    } catch { /* unreadable draft: start from the template */ }
    setHydrated(true)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!hydrated) return
    const t = setTimeout(() => {
      try {
        localStorage.setItem(DRAFT_KEY, JSON.stringify({
          v: 1, kind, client, clientId, typeIdx, typeOther, projectName,
          lines: lines.map(l => ({ desc: l.desc, price: l.price, cycle: l.cycle })), methodIdx, reference, refAuto, payInfo, notes, curPick,
        }))
      } catch { /* storage full or blocked: the form still works, it just is not remembered */ }
    }, 300)
    return () => clearTimeout(t)
  }, [hydrated, kind, client, clientId, typeIdx, typeOther, projectName, lines, methodIdx, reference, refAuto, payInfo, notes, curPick])

  // the newest saved invoice: a receipt refers to it by default
  const loadLatest = useCallback(async () => {
    if (!REMOTE) return
    const r = await adminCall<{ invoices: InvoiceRec[] }>('invoices')
    if (!r.ok) return
    const inv = r.data.invoices.filter(x => x.kind === 'invoice').sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))[0]
    if (inv) setLatestInv(inv.number)
  }, [])
  useEffect(() => { loadLatest() }, [loadLatest])
  useEffect(() => { if (refAuto) latestInv && setReference(latestInv) }, [latestInv, refAuto]) // eslint-disable-line react-hooks/exhaustive-deps

  // follow the site theme (the toggle sets <html data-theme>)
  useEffect(() => {
    const read = () => setTheme(document.documentElement.dataset.theme === 'light' ? 'light' : 'dark')
    read()
    const mo = new MutationObserver(read)
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    return () => mo.disconnect()
  }, [])
  useEffect(() => { loadLogo().then(setLogo).catch(() => setLogo(null)) }, [])
  useEffect(() => { loadClients().then(setClients) }, [])

  // a change of currency (language toggle or the dropdown): keep the numbers, drop cents when going to rupiah
  useEffect(() => { setLines(ls => ls.map(l => ({ ...l, price: convertAmount(l.price, cur) }))) }, [cur])

  const otherIdx = services.length
  const typeOptions = useMemo(() => [...services.map(s => s[locale]), f.typeOther], [services, locale, f.typeOther])
  const number = kind === 'invoice' ? invNo : rctNo
  const newNumber = () => (kind === 'invoice' ? setInvNo : setRctNo)(issueNumber(kind))

  const typeName = typeIdx < 0 ? '' : typeIdx === otherIdx ? (typeOther.trim() || f.typeOther) : services[typeIdx]?.[locale] ?? ''
  /** Everything on the form as plain values: this is what the preview draws, what is saved to the billing history, and what a recurring plan copies. */
  const snap: BillSnap = useMemo(() => ({
    kind, locale, cur, number: number.trim(), issue, due, paidOn, clientId,
    client: { name: client.name.trim(), company: client.company.trim(), address: client.address.trim(), email: client.email.trim(), phone: client.phone.trim() },
    typeName, projectName: projectName.trim(),
    lines: lines.filter(l => l.desc.trim() || l.price).map(l => ({ desc: l.desc.trim(), price: l.price, cycle: l.cycle })),
    method: f.methods[methodIdx] ?? '', reference: reference.trim(), payInfo: kind === 'invoice' ? payInfo : '', notes, pattern,
  }), [kind, locale, cur, number, issue, due, paidOn, clientId, client, typeName, projectName, lines, f.methods, methodIdx, reference, payInfo, notes, pattern])
  const model = useMemo(() => buildModel(snap), [snap])
  /** The repeating periods that the complete charges of this form use (they become recurring plans when the invoice is downloaded or saved). */
  const repeating = useMemo(() => [...new Set(lines.filter(l => l.cycle !== 'once' && l.desc.trim() && toMinor(l.price, cur) > 0).map(l => l.cycle))] as Exclude<Cycle, 'once'>[], [lines, cur])

  // live preview: the same drawing code as the download, at a lighter size
  useEffect(() => {
    const t = setTimeout(() => {
      const big = renderDocument(model, { theme, logo, scale: 1.5, pattern })
      // The pattern is made of hairlines: letting the browser squeeze the big bitmap down in one go makes it shimmer, so it is
      // resampled once, with high-quality smoothing, to the size it is actually shown at.
      const shown = Math.round((holder.current?.clientWidth || 430) * Math.min(window.devicePixelRatio || 1, 2))
      const cv = document.createElement('canvas')
      cv.width = Math.max(1, shown); cv.height = Math.max(1, Math.round(shown * big.height / big.width))
      const g = cv.getContext('2d')
      if (g) { g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(big, 0, 0, cv.width, cv.height) }
      cv.style.cssText = 'display:block;width:100%;height:auto'
      cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', c.preview)
      holder.current?.replaceChildren(cv)
    }, 120)
    return () => clearTimeout(t)
  }, [model, theme, logo, pattern, c.preview])

  const clearErr = (k: string) => setErrs(x => (x[k] ? { ...x, [k]: '' } : x))
  const onClient = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setClient(x => ({ ...x, [name]: value })); clearErr(name)
  }
  const setLine = (key: number, patch: Partial<Line>) => { setLines(ls => ls.map(l => (l.key === key ? { ...l, ...patch } : l))); clearErr('lines'); clearErr(`l${key}`) }
  const addLine = () => setLines(ls => [...ls, { key: nextKey.current++, desc: '', price: '', cycle: 'once' }])
  const removeLine = (key: number) => setLines(ls => (ls.length > 1 ? ls.filter(l => l.key !== key) : ls))

  /** Pick a saved client: the form fields that the client record also has are filled in (and stay editable). When the form was linked to
   *  another client before, that client's leftovers are cleared first so two clients never get mixed. */
  const pickClient = (cl: Client) => {
    const switching = !!clientId && clientId !== cl.id
    const filled: string[] = []
    const take = (v: string, label: string) => { if (v?.trim()) { filled.push(label); return v.trim() } return '' }
    const base = switching ? EMPTY_CLIENT : client
    setClient({
      name: take(cl.name, f.name) || base.name, company: take(cl.company, f.company) || base.company, email: take(cl.email, f.email) || base.email,
      phone: take(cl.phone, f.phone) || base.phone, address: take(cl.address, f.address) || base.address,
    })
    const proj = take(cl.project, f.projectName)
    if (proj || switching) setProjectName(proj || (switching ? '' : projectName))
    const svc = cl.service.trim().toLowerCase()
    const hit = svc ? services.findIndex(x => x.en.toLowerCase() === svc || x.id.toLowerCase() === svc) : -1
    if (hit >= 0) { setTypeIdx(hit); filled.push(f.type) } else if (switching) { setTypeIdx(-1); setTypeOther('') }
    setClientId(cl.id); setErrs(x => ({ ...x, name: '' }))
    setFillNote(filled.length ? f.filled(filled.join(', ')) : f.filledNone)
  }
  const unlinkClient = () => { setClientId(''); setFillNote('') }
  // /billing/?client=<id> (the "New invoice" button on a client card) opens the form with that client already picked
  const wanted = useRef<string | null>(null)
  useEffect(() => { wanted.current = new URLSearchParams(window.location.search).get('client') }, [])
  useEffect(() => {
    if (!clients || !wanted.current) return
    const cl = clients.find(x => x.id === wanted.current); wanted.current = null
    if (cl) pickClient(cl)
  }, [clients]) // eslint-disable-line react-hooks/exhaustive-deps

  /** "Open in form" from the history: put a saved document back into the form. */
  useEffect(() => {
    if (!pending) return
    const p = pending, other = services.length
    setKind(p.kind); (p.kind === 'invoice' ? setInvNo : setRctNo)(p.number)
    const base = p.issue || isoDate(new Date())
    setIssue(base); setDue(p.due || addMonths(base, 1)); setDueAuto(!p.due || p.due === addMonths(base, 1)); setPaidOn(p.paidOn || isoDate(new Date()))
    setClient({ ...p.client }); setClientId(p.clientId); setFillNote('')
    const ti = services.findIndex(x => x.en === p.typeName || x.id === p.typeName)
    if (ti >= 0) { setTypeIdx(ti); setTypeOther('') } else if (p.typeName) { setTypeIdx(other); setTypeOther(p.typeName === f.typeOther ? '' : p.typeName) } else { setTypeIdx(-1); setTypeOther('') }
    setProjectName(p.projectName)
    setLines(p.lines.length ? p.lines.map(l => ({ key: nextKey.current++, desc: l.desc, price: l.price, cycle: l.cycle })) : [{ key: nextKey.current++, desc: '', price: '', cycle: 'once' }])
    setMethodIdx(BL[p.locale].f.methods.indexOf(p.method)); setReference(p.reference); setRefAuto(false); setPayInfo(p.payInfo); setNotes(p.notes)
    setCurPick(p.cur); choosePattern(p.pattern); setErrs({}); setFail(''); setSaveMsg(null)
    onPendingUsed()
  }, [pending]) // eslint-disable-line react-hooks/exhaustive-deps

  const validate = (): Errs => {
    const x: Errs = {}
    if (!number.trim()) x.number = c.e.number
    if (kind === 'invoice') { if (!isValidIso(issue)) x.issue = c.e.date; if (!isValidIso(due)) x.due = c.e.date }
    else { if (!isValidIso(paidOn)) x.paidOn = c.e.date; if (methodIdx < 0) x.method = c.e.method }
    if (!client.name.trim()) x.name = c.e.client
    let complete = 0
    for (const l of lines) {
      const hasDesc = !!l.desc.trim(), hasPrice = toMinor(l.price, cur) > 0
      if (hasDesc && hasPrice) complete++
      else if (hasDesc || l.price) x[`l${l.key}`] = c.e.lineHalf
    }
    if (!complete && !Object.keys(x).some(k => k.startsWith('l') && k !== 'lines')) x.lines = c.e.lines
    return x
  }

  /** Saving the same document again (PDF, then PNG) keeps its number. If the content changed since that number was
   *  used, it is a different document: it gets a new number so one number never sits on two documents. */
  const claim = (): BillSnap => {
    let out = snap
    const sig = JSON.stringify({ ...snap, number: '' }), prior = downloaded.current.get(snap.number)
    if (prior !== undefined && prior !== sig) {
      const fresh = issueNumber(kind)
      ;(kind === 'invoice' ? setInvNo : setRctNo)(fresh)
      out = { ...snap, number: fresh }
    }
    downloaded.current.set(out.number, sig)
    return out
  }

  /** Writes the document to the billing history, ONCE per document number: downloading the PDF and then the PNG of the same document
   *  records it a single time (the second click finds it already recorded and writes nothing). A draft that is downloaded later
   *  is the same record moving up to "issued". A repeating charge (daily / monthly / yearly) also creates its recurring plan. */
  const RANK: Record<InvoiceStatus, number> = { draft: 0, issued: 1, paid: 2 }
  const record = async (out: BillSnap, status: InvoiceStatus) => {
    if (!REMOTE) { setSaveMsg({ ok: false, text: f.needsApi }); return }
    const sig = JSON.stringify({ ...out, number: '' })
    const prev = recorded.current.get(out.number)
    if (prev && prev.sig === sig && RANK[prev.status] >= RANK[status]) { setSaveMsg({ ok: true, text: f.alreadySaved }); return }
    if (inflight.current.has(out.number)) return
    inflight.current.add(out.number)
    try {
      const r = await adminCall<{ invoice: InvoiceRec; plans: { cycle: string; nextDue: string }[]; duplicate?: boolean }>('invoices', 'POST', '', { snap: out, status, today: isoDate(new Date()) })
      if (!r.ok) { setSaveMsg({ ok: false, text: f.saveFail }); return }
      recorded.current.set(out.number, { sig, status })
      const n = r.data.plans.length
      setSaveMsg({ ok: true, text: (r.data.duplicate ? f.alreadySaved : f.saved) + (n ? ' ' + f.savedPlans(n) : ''), href: n ? '/recurring/' : undefined })
      onSaved(); loadLatest()
      announce('invoices'); if (n) announce('plans')
    } finally { inflight.current.delete(out.number) }
  }

  const download = async (type: 'pdf' | 'png') => {
    const e = validate(); setErrs(e); setFail(''); setSaveMsg(null)
    if (Object.values(e).some(Boolean)) {
      requestAnimationFrame(() => document.querySelector('[role="alert"]')?.scrollIntoView({ block: 'center', behavior: 'smooth' }))
      return
    }
    setBusy(type)
    try {
      const out = claim()
      const lg = logo ?? (await loadLogo().catch(() => null))
      const cv = renderDocument(buildModel(out), { theme, logo: lg, scale: 2, pattern })
      const base = `Torch-${kind === 'invoice' ? 'Invoice' : 'Receipt'}-${out.number.replace(/[^\w.-]+/g, '-')}`
      saveBlob(type === 'pdf' ? await canvasToPdf(cv) : await canvasToPng(cv), `${base}.${type}`)
      await record(out, kind === 'invoice' ? 'issued' : 'paid')
    } catch { setFail(c.b.fail) } finally { setBusy('') }
  }

  const saveDraft = async () => {
    const e = validate(); setErrs(e); setFail(''); setSaveMsg(null)
    if (Object.values(e).some(Boolean)) {
      requestAnimationFrame(() => document.querySelector('[role="alert"]')?.scrollIntoView({ block: 'center', behavior: 'smooth' }))
      return
    }
    setBusy('draft')
    try { await record(claim(), 'draft') } finally { setBusy('') }
  }

  const reset = () => {
    setClient(EMPTY_CLIENT); setClientId(''); setFillNote(''); setSaveMsg(null); setTypeIdx(-1); setTypeOther(''); setProjectName(''); setLines([{ key: nextKey.current++, desc: '', price: '', cycle: 'once' }])
    setMethodIdx(-1); setRefAuto(true); setReference(latestInv); setPayInfo(DEFAULT_PAY_INFO); setNotes(DEFAULT_NOTES); setErrs({}); setFail(''); setCurPick(null); defaults()
    try { localStorage.removeItem(DRAFT_KEY) } catch { /* nothing stored */ }
  }

  /** The issue date moves the due date along (issue + 1 month) until the due date is edited by hand. */
  const onIssue = (v: string) => { setIssue(v); if (dueAuto && isValidIso(v)) setDue(addMonths(v, 1)); clearErr('due') }
  const onDue = (v: string) => { setDue(v); setDueAuto(false) }
  const dateField = (name: string, label: string, value: string, set: (v: string) => void, hint?: React.ReactNode) => (
    <Field optionalText={f.optional} name={name} label={label + ' *'} error={errs[name]}>
      <input id={name} name={name} type="date" value={value} onChange={e => { set(e.target.value); clearErr(name) }} className={`field ${errs[name] ? 'err' : ''}`} />
      {hint && <p className="mt-2 text-sm" style={{ color: 'var(--faint)' }}>{hint}</p>}
    </Field>
  )
  const dueHint = dueAuto ? f.dueAuto : (
    <>{f.dueManual}{isValidIso(issue) && <>{' '}<button type="button" onClick={() => { setDue(addMonths(issue, 1)); setDueAuto(true); clearErr('due') }} className="underline underline-offset-4 transition-colors hover:text-[var(--fg)]">{f.dueBack}</button></>}</>
  )

  return (
    <div className="contact-form grid gap-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,430px)] lg:gap-16">
      <form onSubmit={e => e.preventDefault()} noValidate className="space-y-9">
        <div className="wf-chips !mt-0" role="group" aria-label={c.eyebrow}>
          {(['invoice', 'receipt'] as const).map(k => (
            <button key={k} type="button" aria-pressed={kind === k} className={`wf-chip ${kind === k ? 'on' : ''}`} onClick={() => { setKind(k); setErrs({}); setFail('') }}>{c.tabs[k]}</button>
          ))}
        </div>

        {group(f.gDoc, true)}
        <div className="grid gap-9 sm:grid-cols-2">
          <div className="sm:col-span-2">
          <Field optionalText={f.optional} name="number" label={(kind === 'invoice' ? f.invNo : f.rctNo) + ' *'} error={errs.number}>
            <div className="relative">
              <input id="number" name="number" autoComplete="off" readOnly aria-describedby="number-hint" value={number} className={`field font-mono ${errs.number ? 'err' : ''}`} style={{ cursor: 'default', paddingRight: '2.6rem', letterSpacing: '.04em' }} />
              <button type="button" onClick={newNumber} aria-label={f.newNumber} title={f.newNumber}
                className="absolute right-0 top-1/2 -translate-y-1/2 p-2 transition-colors hover:text-[var(--fg)]" style={{ color: 'var(--muted)' }}><RefreshCw size={14} /></button>
            </div>
            <p id="number-hint" className="mt-2 text-sm" style={{ color: 'var(--faint)' }}>{f.numberHint}</p>
          </Field>
          </div>
          {kind === 'invoice' ? dateField('issue', f.issue, issue, onIssue) : dateField('paidOn', f.paid, paidOn, setPaidOn)}
          {kind === 'invoice' && dateField('due', f.due, due, onDue, dueHint)}
          {kind === 'receipt' && (
            <Field optionalText={f.optional} name="method" label={f.method + ' *'} error={errs.method}>
              <Select id="method" name="method" value={f.methods[methodIdx] ?? ''} options={f.methods} placeholder={f.selectMethod}
                onChange={(_, v) => { setMethodIdx(f.methods.indexOf(v)); clearErr('method') }} error={!!errs.method} />
            </Field>
          )}
        </div>
        {kind === 'receipt' && (
          <Field optionalText={f.optional} name="reference" label={f.reference} optional>
            <input id="reference" name="reference" autoComplete="off" placeholder={latestInv || f.referenceHint} value={reference} onChange={e => { setReference(e.target.value); setRefAuto(false) }} className="field" />
          </Field>
        )}

        <div>
          <p id="pattern-label" className="t-eyebrow">{f.pattern}</p>
          <div className="wf-chips" role="group" aria-labelledby="pattern-label">
            {PATTERNS.map(p => (
              <button key={p} type="button" aria-pressed={pattern === p} className={`wf-chip ${pattern === p ? 'on' : ''}`} onClick={() => choosePattern(p)}>{f.patterns[p].name}</button>
            ))}
          </div>
          <p className="mt-3 text-sm" style={{ color: 'var(--faint)' }}>{f.patterns[pattern].desc}</p>
        </div>

        {group(f.gClient)}
        {REMOTE && (
          <div className="rounded-xl border p-4" style={{ borderColor: 'var(--line)' }}>
            {(() => {
              const linked = clients?.find(x => x.id === clientId)
              const labels = (clients ?? []).map(x => `${clientLabel(x)} (${clientCode(x)})`)
              return (
                <>
                  <Field optionalText={f.optional} name="linkClient" label={f.linkClient} optional>
                    <Select id="linkClient" name="linkClient" value={linked ? `${clientLabel(linked)} (${clientCode(linked)})` : ''} options={labels}
                      placeholder={clients === null ? f.clientsLoading : clients.length ? f.pickClient : f.noClients}
                      onChange={(_, v) => { const cl = clients?.[labels.indexOf(v)]; if (cl) pickClient(cl) }} />
                  </Field>
                  {linked && (
                    <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm" style={{ color: 'var(--muted)' }}>
                      <span className="inline-flex items-center gap-1.5"><Link2 size={13} />{f.linked(linked.name)}</span>
                      <a href={`/clients/?open=${encodeURIComponent(linked.id)}`} className="underline underline-offset-4 hover:text-[var(--fg)]">{f.openClient}</a>
                      <button type="button" onClick={unlinkClient} className="inline-flex items-center gap-1.5 underline underline-offset-4 hover:text-[var(--fg)]"><Unlink size={13} />{f.unlink}</button>
                    </p>
                  )}
                  {fillNote && <p className="mt-2 text-sm" style={{ color: 'var(--faint)' }}>{fillNote}</p>}
                </>
              )
            })()}
          </div>
        )}
        <div className="grid gap-9 sm:grid-cols-2">
          <Field optionalText={f.optional} name="name" label={f.name + ' *'} error={errs.name}>
            <input id="name" name="name" autoComplete="off" value={client.name} onChange={onClient} className={`field ${errs.name ? 'err' : ''}`} />
          </Field>
          <Field optionalText={f.optional} name="company" label={f.company} optional>
            <input id="company" name="company" autoComplete="off" value={client.company} onChange={onClient} className="field" />
          </Field>
          <Field optionalText={f.optional} name="email" label={f.email} optional>
            <input id="email" name="email" type="email" autoComplete="off" value={client.email} onChange={onClient} className="field" />
          </Field>
          <Field optionalText={f.optional} name="phone" label={f.phone} optional>
            <input id="phone" name="phone" type="tel" autoComplete="off" value={client.phone} onChange={onClient} className="field" />
          </Field>
        </div>
        <Field optionalText={f.optional} name="address" label={f.address} optional>
          <textarea id="address" name="address" rows={2} value={client.address} onChange={onClient} className="field resize-none" />
        </Field>

        {group(f.gProject)}
        <div className="grid gap-9 sm:grid-cols-2">
          <Field optionalText={f.optional} name="type" label={f.type} optional>
            <Select id="type" name="type" value={typeOptions[typeIdx] ?? ''} options={typeOptions} placeholder={f.selectType} onChange={(_, v) => setTypeIdx(typeOptions.indexOf(v))} />
          </Field>
          <Field optionalText={f.optional} name="projectName" label={f.projectName} optional>
            <input id="projectName" name="projectName" autoComplete="off" value={projectName} onChange={e => setProjectName(e.target.value)} className="field" />
          </Field>
        </div>
        {typeIdx === otherIdx && (
          <Field optionalText={f.optional} name="typeOther" label={f.typeOtherLabel} optional>
            <input id="typeOther" name="typeOther" autoComplete="off" value={typeOther} onChange={e => setTypeOther(e.target.value)} className="field" />
          </Field>
        )}

        {group(f.gCharges)}
        <div className="space-y-6">
          <div className="grid gap-9 sm:grid-cols-2">
            <Field optionalText={f.optional} name="currency" label={f.currency}>
              <Select id="currency" name="currency" value={f.currencyNames[cur]} options={CURRENCIES.map(x => f.currencyNames[x])} placeholder={f.currency}
                onChange={(_, v) => setCurPick(CURRENCIES.find(x => f.currencyNames[x] === v) ?? null)} />
            </Field>
            <p className="self-end pb-3 text-sm" style={{ color: 'var(--faint)' }}>
              {curPick === null ? f.currencyAuto(currencyOf(locale)) : <>{f.currencyManual}{' '}
                <button type="button" onClick={() => setCurPick(null)} className="underline underline-offset-4 transition-colors hover:text-[var(--fg)]">{f.currencyBack}</button></>}
            </p>
          </div>
          {lines.map((l, i) => (
            <div key={l.key}>
              <div className={`flex flex-col gap-4 ${kind === 'invoice' ? '' : 'sm:flex-row sm:items-end'}`}>
                <div className="sm:flex-1">
                  {i === 0 && <label htmlFor={`d${l.key}`} className="t-eyebrow">{f.desc}</label>}
                  <input id={`d${l.key}`} aria-label={f.desc} autoComplete="off" placeholder={i === 0 ? f.descHint : ''} value={l.desc}
                    onChange={e => setLine(l.key, { desc: e.target.value })} className={`field ${errs[`l${l.key}`] ? 'err' : ''}`} />
                </div>
                <div className="flex items-end gap-3">
                  {kind === 'invoice' && (
                    <div className="w-40 shrink-0">
                      {i === 0 && <label htmlFor={`c${l.key}`} className="t-eyebrow">{f.cycle}</label>}
                      <Dropdown id={`c${l.key}`} label={f.cycle} value={l.cycle} options={CYCLE_LIST.map(x => ({ value: x, label: f.cycles[x] }))} onChange={v => setLine(l.key, { cycle: v as Cycle })} />
                    </div>
                  )}
                  <div className={kind === 'invoice' ? 'min-w-0 flex-1' : 'w-full sm:w-52'}>
                    {i === 0 && <label htmlFor={`p${l.key}`} className="t-eyebrow">{f.price}</label>}
                    <div className="wf-money">
                      <span aria-hidden="true">{cur}</span>
                      <input id={`p${l.key}`} aria-label={f.price} inputMode="decimal" autoComplete="off" placeholder="0" value={showAmount(l.price, cur)}
                        onChange={e => setLine(l.key, { price: canonAmount(e.target.value, cur) })} className={`field ${errs[`l${l.key}`] ? 'err' : ''}`} />
                    </div>
                  </div>
                  <button type="button" className="wf-chip !px-3 disabled:opacity-30" aria-label={f.remove} title={f.remove} disabled={lines.length < 2} onClick={() => removeLine(l.key)}><X size={14} /></button>
                </div>
              </div>
              {errs[`l${l.key}`] && <p className="mt-2 text-sm" role="alert">↳ {errs[`l${l.key}`]}</p>}
            </div>
          ))}
          {errs.lines && <p className="text-sm" role="alert">↳ {errs.lines}</p>}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <button type="button" className="wf-chip" onClick={addLine}><Plus size={14} />{f.add}</button>
            <p className="text-right"><span className="t-eyebrow">{kind === 'invoice' ? f.total : c.doc.amountPaid}</span> <span className="ml-3 text-xl font-light tabular-nums">{money(model.totalMinor, cur)}</span></p>
          </div>
          <p className="text-sm" style={{ color: 'var(--faint)' }}>{f.currencyNote(cur)}</p>
          {kind === 'invoice' && (repeating.length > 0
            ? <p className="text-sm" role="status" style={{ color: 'var(--muted)' }}><Repeat size={13} className="mr-1.5 inline align-[-2px]" />{f.willRecur(repeating.map(x => f.cycles[x]).join(' · '))}</p>
            : <p className="text-sm" style={{ color: 'var(--faint)' }}>{f.cycleNote}</p>)}
        </div>

        {group(f.gExtra)}
        {kind === 'invoice' && (
          <Field optionalText={f.optional} name="payInfo" label={f.payInfo} optional>
            <textarea id="payInfo" name="payInfo" rows={3} placeholder={DEFAULT_PAY_INFO} value={payInfo} onChange={e => setPayInfo(e.target.value)} className="field resize-none" />
          </Field>
        )}
        <Field optionalText={f.optional} name="notes" label={f.notes} optional>
          <textarea id="notes" name="notes" rows={4} placeholder={DEFAULT_NOTES} value={notes} onChange={e => setNotes(e.target.value)} className="field resize-none" />
        </Field>

        {fail && <p role="alert" className="text-sm">↳ {fail}</p>}
        {saveMsg && <p role="status" className="text-sm" style={saveMsg.ok ? undefined : { color: 'var(--danger)' }}>{saveMsg.ok ? '✓ ' : '↳ '}{saveMsg.text}{saveMsg.href && <>{' '}<a href={saveMsg.href} className="underline underline-offset-4">{f.openRecurring} →</a></>}</p>}
        <div className="flex flex-wrap gap-3">
          <button type="button" disabled={!!busy} onClick={() => download('pdf')} className="btn btn-solid disabled:opacity-50"><Download size={14} /> {busy === 'pdf' ? c.b.working : c.b.pdf}</button>
          <button type="button" disabled={!!busy} onClick={() => download('png')} className="btn disabled:opacity-50"><Download size={14} /> {busy === 'png' ? c.b.working : c.b.png}</button>
          <button type="button" disabled={!!busy} onClick={saveDraft} className="btn disabled:opacity-50"><Save size={14} /> {busy === 'draft' ? c.b.working : f.saveDraft}</button>
          <button type="button" onClick={reset} className="btn">{c.b.reset}</button>
        </div>
      </form>

      <aside className="lg:sticky lg:top-28 lg:self-start">
        <p className="t-eyebrow mb-4">{c.preview}</p>
        <div ref={holder} className="overflow-hidden rounded-lg border" style={{ borderColor: 'var(--line)', aspectRatio: '1240 / 1754' }} />
        <p className="mt-4 text-sm" style={{ color: 'var(--faint)' }}>{c.previewNote}</p>
      </aside>
    </div>
  )
}
