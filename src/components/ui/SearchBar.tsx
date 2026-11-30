'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Search, CornerDownLeft } from 'lucide-react'
import { useLanguage } from '@/lib/i18n/LanguageContext'

type Fields = [string, string, string]
type Entry = { u: string; k: 'page' | 'article' | 'project' | 'product'; en: Fields; id: Fields }
type Hit = { e: Entry; score: number; snippet: string; terms: string[] }

/** Lowercase + strip accents so "kecepatan"/"Kecepatán" match alike. */
const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')

let indexPromise: Promise<Entry[]> | null = null
function loadIndex() {
  if (!indexPromise) {
    indexPromise = fetch('/search-index.json').then(r => (r.ok ? r.json() : [])).catch(() => { indexPromise = null; return [] })
  }
  return indexPromise
}

function snippetAround(text: string, terms: string[]) {
  const n = norm(text)
  let at = -1
  for (const t of terms) { const i = n.indexOf(t); if (i >= 0 && (at < 0 || i < at)) at = i }
  if (at < 0) return text.slice(0, 110)
  const start = Math.max(0, at - 36)
  return (start > 0 ? '…' : '') + text.slice(start, start + 120) + (start + 120 < text.length ? '…' : '')
}

function search(index: Entry[], q: string, locale: 'en' | 'id'): Hit[] {
  const terms = norm(q).split(/\s+/).filter(Boolean)
  if (!terms.length) return []
  const other = locale === 'en' ? 'id' : 'en'
  const hits: Hit[] = []
  for (const e of index) {
    let best: Hit | null = null
    for (const lang of [locale, other] as const) {
      const [title, sub, text] = e[lang]
      const nt = norm(title), ns = norm(sub), nx = norm(text)
      let score = 0
      let ok = true
      for (const t of terms) {
        const inT = nt.indexOf(t), inS = ns.includes(t), inX = nx.indexOf(t)
        if (inT < 0 && !inS && inX < 0) { ok = false; break }
        if (inT === 0) score += 20
        else if (inT > 0) score += nt[inT - 1] === ' ' ? 14 : 9
        if (inS) score += 4
        if (inX >= 0) { score += 2; let c = 0, p = inX; while (p >= 0 && c < 5) { c++; p = nx.indexOf(t, p + t.length) } score += c * 0.3 }
      }
      if (!ok) continue
      if (lang !== locale) score *= 0.6
      if (nt === norm(q)) score += 30
      if (!best || score > best.score) best = { e, score, snippet: snippetAround(text || sub, terms), terms }
    }
    if (best) hits.push(best)
  }
  return hits.sort((a, b) => b.score - a.score).slice(0, 8)
}

function Marked({ text, terms }: { text: string; terms: string[] }) {
  const n = norm(text)
  const marks: [number, number][] = []
  for (const t of terms) { let i = n.indexOf(t); while (i >= 0) { marks.push([i, i + t.length]); i = n.indexOf(t, i + t.length) } }
  marks.sort((a, b) => a[0] - b[0])
  const parts: React.ReactNode[] = []
  let at = 0
  for (const [s, e] of marks) {
    if (s < at) continue
    if (s > at) parts.push(text.slice(at, s))
    parts.push(<mark key={s} className="sr-mark">{text.slice(s, e)}</mark>)
    at = e
  }
  parts.push(text.slice(at))
  return <>{parts}</>
}

/** Desktop-only site search. Opens the best match (or the arrowed one) on Enter / click and highlights the keyword there. */
export function SearchBar() {
  const { t, locale } = useLanguage()
  const router = useRouter()
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const [sel, setSel] = useState(0)
  const [index, setIndex] = useState<Entry[] | null>(null)
  const input = useRef<HTMLInputElement>(null)
  const box = useRef<HTMLDivElement>(null)
  const s = t.search

  const hits = useMemo(() => (index ? search(index, q, locale) : []), [index, q, locale])
  useEffect(() => { setSel(0) }, [q])

  // "/" or Ctrl/⌘+K focuses the bar; Esc closes; click outside closes
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null
      const typing = !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable)
      if ((e.key === '/' && !typing) || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k')) {
        e.preventDefault(); input.current?.focus(); input.current?.select()
      }
    }
    const down = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false) }
    window.addEventListener('keydown', key)
    window.addEventListener('mousedown', down)
    return () => { window.removeEventListener('keydown', key); window.removeEventListener('mousedown', down) }
  }, [])

  const go = (h: Hit | undefined) => {
    if (!h) return
    const term = h.terms.join(' ')
    setOpen(false)
    input.current?.blur()
    router.push(`${h.e.u}?q=${encodeURIComponent(term)}`)
  }

  const label = (k: Entry['k']) => s[k]

  return (
    <div ref={box} className="sr-wrap" role="search">
      <div className={`sr-field back-glow ${open ? 'on' : ''}`}>
        <Search size={14} aria-hidden="true" />
        <input
          ref={input}
          value={q}
          type="search"
          autoComplete="off"
          spellCheck={false}
          aria-label={s.label}
          aria-expanded={open && q.trim().length > 0}
          aria-controls="sr-list"
          placeholder={s.placeholder}
          onFocus={() => { setOpen(true); loadIndex().then(setIndex) }}
          onChange={e => { setQ(e.target.value); setOpen(true) }}
          onKeyDown={e => {
            if (e.key === 'ArrowDown') { e.preventDefault(); setSel(i => Math.min(i + 1, Math.max(hits.length - 1, 0))) }
            else if (e.key === 'ArrowUp') { e.preventDefault(); setSel(i => Math.max(i - 1, 0)) }
            else if (e.key === 'Enter') { e.preventDefault(); go(hits[sel]) }
            else if (e.key === 'Escape') { setOpen(false); input.current?.blur() }
          }}
        />
        <kbd aria-hidden="true">/</kbd>
      </div>

      {open && q.trim() && (
        <ul id="sr-list" className="sr-list" role="listbox">
          {hits.length === 0 && index && <li className="sr-none">{s.none} “{q.trim()}”</li>}
          {hits.map((h, i) => (
            <li key={`${h.e.u}-${i}`} role="option" aria-selected={i === sel}>
              <button type="button" className={i === sel ? 'on' : ''} onMouseEnter={() => setSel(i)} onClick={() => go(h)}>
                <span className="sr-kind">{label(h.e.k)}</span>
                <span className="sr-title"><Marked text={h.e[locale][0]} terms={h.terms} /></span>
                <span className="sr-snip"><Marked text={h.snippet} terms={h.terms} /></span>
                {i === sel && <CornerDownLeft size={13} className="sr-enter" aria-label={s.hint} />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}