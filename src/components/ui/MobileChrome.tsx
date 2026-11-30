'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Archive, ArrowRight, Mail, Menu, MessageSquare, X } from 'lucide-react'
import { LanguageToggle } from '@/components/ui/LanguageToggle'
import { ThemeToggle } from '@/components/ui/ThemeToggle'
import { VisitsCounter } from '@/components/ui/VisitsCounter'
import { READS_URL } from '@/lib/reads'
import { useLanguage } from '@/lib/i18n/LanguageContext'

const EMAIL = 'mailto:support@torchengineer.com'
const SOCIALS = [
  { label: 'Instagram', href: 'https://www.instagram.com/torch.engineer' },
]

/**
 * Mobile-only chrome: sticky header (logo · language · menu) and a bottom
 * "Connect" bar. All visibility is controlled in globals.css (max-width: 1023px),
 * so the desktop layout is never affected.
 */
export function MobileChrome() {
  const { t } = useLanguage()
  const pathname = usePathname() || '/'
  const [open, setOpen] = useState(false)
  const [typing, setTyping] = useState(false)
  const [mobile, setMobile] = useState(false) // mount the live clock only on small screens

  // admin chat screen keeps its own full-screen layout
  const hidden = pathname.startsWith('/chat')

  const links = [
    { href: '/', label: t.nav.home },
    { href: '/about/', label: t.nav.about },
    { href: '/services/', label: t.nav.services },
    { href: '/portfolio/', label: t.nav.portfolio },
    { href: '/archive/', label: t.nav.archive },
    { href: '/hardware/', label: t.nav.hardware },
    { href: '/articles/', label: t.nav.articles },
    { href: '/contact/', label: t.nav.contact },
  ]
  const isActive = (href: string) => (href === '/' ? pathname === '/' : pathname.startsWith(href.replace(/\/$/, '')))

  // close the menu after navigating
  useEffect(() => { setOpen(false) }, [pathname])

  // Escape + leaving the mobile breakpoint closes the menu
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    const mq = window.matchMedia('(min-width: 1024px)')
    const onMq = () => { setMobile(!mq.matches); if (mq.matches) setOpen(false) }
    setMobile(!mq.matches)
    window.addEventListener('keydown', onKey)
    mq.addEventListener('change', onMq)
    return () => { window.removeEventListener('keydown', onKey); mq.removeEventListener('change', onMq) }
  }, [])

  // lock page scroll while the menu is open
  useEffect(() => {
    if (!open) return
    const html = document.documentElement
    const prevH = html.style.overflow, prevB = document.body.style.overflow
    html.style.overflow = 'hidden'; document.body.style.overflow = 'hidden'
    return () => { html.style.overflow = prevH; document.body.style.overflow = prevB }
  }, [open])

  // slide the bottom bar away while a field is focused (on-screen keyboard)
  useEffect(() => {
    const isField = (el: EventTarget | null) => el instanceof HTMLElement && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)
    const onIn = (e: FocusEvent) => { if (isField(e.target)) setTyping(true) }
    const onOut = () => setTyping(false)
    document.addEventListener('focusin', onIn)
    document.addEventListener('focusout', onOut)
    return () => { document.removeEventListener('focusin', onIn); document.removeEventListener('focusout', onOut) }
  }, [])

  if (hidden) return null

  return (
    <>
      <header className="m-header">
        <Link href="/" className="m-logo" aria-label="Torch, home"><img src="/torch-logo.png" alt="Torch" width="86" height="28" className="" style={{ height: 28, width: 'auto', display: 'block' }} /></Link>
        <div className="m-right">
          <LanguageToggle />
          <ThemeToggle />
          <button
            type="button" className="m-burger" onClick={() => setOpen(o => !o)}
            aria-expanded={open} aria-controls="m-menu" aria-label={open ? t.hub.close : t.hub.menu}
          >
            {open ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </header>

      <div className="m-sub">
        <p className="hub-sub m-brand" aria-label="torchengineer established 2020">
          <span className="hub-sub-t" aria-hidden="true"><b>torch</b>engineer</span>
          <span className="hub-sub-e" aria-hidden="true">EST.2020</span>
        </p>
        {/* the clock is gone on mobile, but each visit is still counted for the WatchTower */}
        {mobile && READS_URL && <VisitsCounter silent />}
      </div>

      <div id="m-menu" className={`m-menu ${open ? 'open' : ''}`} aria-hidden={!open}>
        <nav aria-label={t.hub.navLabel}>
          <p className="t-eyebrow mb-3">{t.hub.navLabel}</p>
          <ul className="m-0 list-none p-0">
            {links.map((l, i) => (
              <li key={l.href}>
                <Link href={l.href} className="nav-row" aria-current={isActive(l.href) ? 'page' : undefined} onClick={() => setOpen(false)}
                  style={{ color: isActive(l.href) ? 'var(--fg)' : 'var(--nav-idle)', borderColor: isActive(l.href) ? 'var(--line-strong)' : undefined }}>
                  <span className="idx">0{i + 1}</span>
                  <span className="lbl">{l.label}</span>
                  <ArrowRight className="arr" size={18} />
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="t-eyebrow flex flex-wrap items-center gap-x-6 gap-y-3">
          {SOCIALS.map(s => (
            <a key={s.label} href={s.href} target="_blank" rel="noopener noreferrer" className="py-2" style={{ color: 'var(--muted)' }}>{s.label} ↗</a>
          ))}
          <Link href="/sitemap/" className="py-2" style={{ color: 'var(--muted)' }}>{t.legal.sitemap}</Link>
          <Link href="/privacy/" className="py-2" style={{ color: 'var(--muted)' }}>{t.legal.privacy}</Link>
        </div>
      </div>

      <nav className={`m-bar ${typing ? 'away' : ''}`} aria-label={t.hub.actionLabel}>
        <Link href="/archive/" className="m-tile primary"><Archive size={17} /><span>{t.nav.archive}</span></Link>
        <Link href="/contact/" className="m-tile"><MessageSquare size={17} /><span>{t.nav.contact}</span></Link>
        <a href={EMAIL} className="m-tile"><Mail size={17} /><span>{t.hub.emailUs}</span></a>
      </nav>
    </>
  )
}
