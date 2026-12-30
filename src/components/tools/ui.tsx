'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { Check, Copy, ShieldCheck } from 'lucide-react'
import { PageShell } from '@/components/ui/PageShell'
import { TOOLS, type ToolSlug } from '@/lib/tools'
import { useLanguage } from '@/lib/i18n/LanguageContext'

/** Pick the EN or ID string for the visitor's language. */
export function useTx() {
  const { locale } = useLanguage()
  return (en: string, id: string) => (locale === 'id' ? id : en)
}

/** Shared frame for every tool page: title, switcher between tools, "runs in your browser" note. */
export function ToolShell({ current, children, note }: { current: ToolSlug; children: React.ReactNode; note?: string }) {
  const { locale } = useLanguage()
  const tx = useTx()
  const tool = TOOLS.find(t => t.slug === current)!
  return (
    <PageShell donate compact eyebrow={tx('Free tools', 'Alat gratis')} title={tool[locale].name}>
      <p className="max-w-2xl text-[1.02rem] leading-[1.7]" style={{ color: 'var(--body-text)' }}>{tool[locale].desc}</p>
      <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <nav className="tool-tabs" aria-label={tx('Free tools', 'Alat gratis')}>
          {TOOLS.map(({ slug, path, Icon, ...r }) => (
            <Link key={slug} href={path} className={`tool-tab${slug === current ? ' on' : ''}`} aria-current={slug === current ? 'page' : undefined}>
              <Icon size={14} strokeWidth={1.7} aria-hidden="true" /> {r[locale].short}
            </Link>
          ))}
        </nav>
        <p className="tool-k flex items-center gap-2"><ShieldCheck size={14} /> {note ?? tx('Runs in your browser. Nothing is uploaded.', 'Berjalan di browser Anda. Tidak ada yang diunggah.')}</p>
      </div>
      <div className="mt-8">{children}</div>
    </PageShell>
  )
}

export function CopyBtn({ text, label, small = true }: { text: string; label?: string; small?: boolean }) {
  const tx = useTx()
  const [ok, setOk] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout>>()
  useEffect(() => () => clearTimeout(timer.current), [])
  const copy = async () => {
    try { await navigator.clipboard.writeText(text) } catch {
      const ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select()
      try { document.execCommand('copy') } catch { /* ignore */ }
      ta.remove()
    }
    setOk(true); clearTimeout(timer.current); timer.current = setTimeout(() => setOk(false), 1400)
  }
  return (
    <button type="button" className={`btn${small ? ' tool-sm' : ''}`} onClick={copy} disabled={!text}>
      {ok ? <Check size={14} /> : <Copy size={14} />} {ok ? tx('Copied', 'Disalin') : (label ?? tx('Copy', 'Salin'))}
    </button>
  )
}

/** Segmented choice built from the site's pill tabs. */
export function Seg<T extends string>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: { v: T; label: string }[]; label?: string }) {
  return (
    <div role="tablist" aria-label={label} className="tool-tabs">
      {options.map(o => (
        <button key={o.v} type="button" role="tab" aria-selected={value === o.v} className={`tool-tab${value === o.v ? ' on' : ''}`} onClick={() => onChange(o.v)}>{o.label}</button>
      ))}
    </div>
  )
}

export function Label({ children, htmlFor }: { children: React.ReactNode; htmlFor?: string }) {
  return <label htmlFor={htmlFor} className="t-eyebrow mb-2 block">{children}</label>
}

export function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}

export const fmtBytes = (n: number) => (n < 1024 ? `${n} B` : n < 1048576 ? `${(n / 1024).toFixed(1)} KB` : `${(n / 1048576).toFixed(2)} MB`)
export const baseName = (n: string) => n.replace(/\.[^./\\]+$/, '') || 'file'

/** Drag-and-drop or click file picker, one look for every converter. */
export function DropZone({ accept, multiple, onFiles, title, hint, children }: { accept: string; multiple?: boolean; onFiles: (f: File[]) => void; title?: string; hint?: string; children?: React.ReactNode }) {
  const tx = useTx()
  const [over, setOver] = useState(false)
  return (
    <label
      className="tool-box flex min-h-[170px] cursor-pointer flex-col items-center justify-center gap-2 text-center"
      style={{ borderStyle: 'dashed', borderColor: over ? 'var(--fg)' : undefined }}
      onDragOver={e => { e.preventDefault(); setOver(true) }} onDragLeave={() => setOver(false)}
      onDrop={e => { e.preventDefault(); setOver(false); const f = Array.from(e.dataTransfer.files ?? []); if (f.length) onFiles(multiple ? f : f.slice(0, 1)) }}
    >
      {children}
      <span className="t-eyebrow">{title ?? tx('Drop a file here or click to choose', 'Tarik file ke sini atau klik untuk memilih')}</span>
      {hint && <span className="text-sm" style={{ color: 'var(--faint)' }}>{hint}</span>}
      <input type="file" accept={accept} multiple={multiple} className="sr-only" onChange={e => { const f = Array.from(e.target.files ?? []); if (f.length) onFiles(f); e.target.value = '' }} />
    </label>
  )
}

/** Unbiased random integer in [0, n) from the browser's cryptographic generator (rejection sampling, no modulo bias). */
export function randInt(n: number): number {
  if (n <= 1) return 0
  const lim = Math.floor(0x100000000 / n) * n
  const buf = new Uint32Array(1)
  do { crypto.getRandomValues(buf) } while (buf[0] >= lim)
  return buf[0] % n
}
