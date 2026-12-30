'use client'

import { useEffect, useState } from 'react'
import { ArrowUpRight, Check, Copy } from 'lucide-react'
import { PageShell } from '@/components/ui/PageShell'
import { Gate } from '@/components/pages/BillingView'
import { isUnlocked } from '@/lib/admin-auth'
import { InstallApp } from '@/components/ui/InstallApp'

// Site tools: one place for the links that otherwise live in note.md (error-page previews, company profile, sitemap and other site files).

export function SiteToolsView() {
  const [auth, setAuth] = useState<'check' | 'locked' | 'open'>('check')
  useEffect(() => { setAuth(isUnlocked() ? 'open' : 'locked') }, [])
  return (
    <PageShell narrow={auth !== 'open'} eyebrow="Admin" title="Site tools">
      {auth === 'open' ? <Tools /> : auth === 'locked' ? <Gate onOpen={() => setAuth('open')} /> : null}
    </PageShell>
  )
}

type Item = { label: string; path: string; note?: string }
const GROUPS: { title: string; note: string; items: Item[] }[] = [
  {
    title: 'Private pages', note: 'Hidden from the navigation, sitemap and search. Share the link directly with a prospective client.',
    items: [
      { label: 'Showcase', path: '/showcase/', note: 'Client concepts, shared by private link only' },
      { label: 'Mini games', path: '/games/', note: 'Crossword, tic tac toe, block & connect 4, truth or dare' },
      { label: 'Website order form', path: '/website-form/', note: 'Indonesian only' },
      { label: 'Partnership program', path: '/partnership/' },
    ],
  },
  {
    title: 'Page previews', note: 'See the special pages without having to break the site.',
    items: [
      { label: 'Not found (404)', path: '/preview/404/', note: 'The page shown for a missing address' },
      { label: 'Runtime error', path: '/preview/error/', note: 'A page that failed while running' },
      { label: 'Loading screen', path: '/preview/loading/', note: 'The progress screen between pages' },
      { label: 'Global crash', path: '/preview/crash/', note: 'The last-resort page if the whole app fails' },
      { label: 'Real 404', path: '/anything-random/', note: 'A random address, to confirm the live server answers with the 404 page' },
    ],
  },
  {
    title: 'Documents & images', note: 'Files you share with clients or that other sites show.',
    items: [
      { label: 'Company profile', path: '/company-profile.pdf', note: 'PDF' },
      { label: 'Share image (Open Graph)', path: '/og-image.png', note: 'The picture shown when the site is shared' },
      { label: 'QR code', path: '/qr-code.svg', note: 'SVG' },
    ],
  },
  {
    title: 'Reusable templates', note: 'Ready-made pieces to drop into a client project when needed.',
    items: [
      { label: 'Locked page (preview)', path: '/lock-template/', note: 'Payment lock screen with the hanging padlock. The password box cannot unlock anything here' },
      { label: 'Locked page kit (ZIP)', path: '/lock-template/torch-lock-kit.zip', note: 'middleware.js + lock page + setup steps for a Vercel project' },
    ],
  },
  {
    title: 'Search & install files', note: 'What search engines and phones read.',
    items: [
      { label: 'XML sitemap', path: '/sitemap.xml' },
      { label: 'HTML sitemap', path: '/sitemap/' },
      { label: 'robots.txt', path: '/robots.txt' },
      { label: 'Web app manifest (Torch)', path: '/manifest.webmanifest' },
      { label: 'Web app manifest (WatchTower)', path: '/manifest-admin.webmanifest' },
      { label: 'Offline page', path: '/offline.html', note: 'Shown by the home-screen app when a page is not saved' },
      { label: 'Service worker', path: '/sw.js' },
    ],
  },
]

function Tools() {
  const [origin, setOrigin] = useState('')
  const [copied, setCopied] = useState('')
  useEffect(() => setOrigin(window.location.origin), [])

  const copy = async (path: string) => {
    const url = origin + path
    try { await navigator.clipboard.writeText(url) } catch {
      const t = document.createElement('textarea'); t.value = url; t.style.position = 'fixed'; t.style.opacity = '0'; document.body.appendChild(t); t.select()
      try { document.execCommand('copy') } catch { /* ignore */ } t.remove()
    }
    setCopied(path)
    setTimeout(() => setCopied(c => (c === path ? '' : c)), 1600)
  }

  return (
    <div className="space-y-12">
      <InstallApp />
      {GROUPS.map(g => (
        <section key={g.title}>
          <h2 className="t-eyebrow" style={{ color: 'var(--fg)' }}>{g.title}</h2>
          <p className="mt-2 text-sm" style={{ color: 'var(--faint)' }}>{g.note}</p>
          <ul className="mt-4 overflow-hidden rounded-2xl border" style={{ borderColor: 'var(--line-strong)' }}>
            {g.items.map((it, i) => (
              <li key={it.path} className="flex items-center gap-3 px-4 py-3 sm:px-5" style={i ? { borderTop: '1px solid var(--line)' } : undefined}>
                <a href={it.path} target="_blank" rel="noopener noreferrer" className="group flex min-w-0 flex-1 items-center gap-3">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{it.label}</span>
                    <span className="block truncate font-mono text-xs" style={{ color: 'var(--faint)' }}>{it.path}{it.note ? ` · ${it.note}` : ''}</span>
                  </span>
                  <ArrowUpRight size={16} className="shrink-0 opacity-50 transition-all group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100" aria-hidden="true" />
                  <span className="sr-only">Open in a new tab</span>
                </a>
                <button type="button" onClick={() => copy(it.path)} aria-label={`Copy link to ${it.label}`} className="grid h-10 w-10 shrink-0 place-items-center rounded-full border transition-colors hover:bg-white hover:text-black" style={{ borderColor: 'var(--line-strong)' }}>
                  {copied === it.path ? <Check size={14} /> : <Copy size={14} />}
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
