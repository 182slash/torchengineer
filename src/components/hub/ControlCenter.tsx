'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowUpRight, ArrowRight, Mail } from 'lucide-react'
import { Orb, orbState } from '@/components/orb/Orb'
import { VisitsCounter } from '@/components/ui/VisitsCounter'
import { READS_URL } from '@/lib/reads'
import { SearchBar } from '@/components/ui/SearchBar'
import { GithubContributions } from '@/components/ui/GithubContributions'
import { LanguageToggle } from '@/components/ui/LanguageToggle'
import { ThemeToggle } from '@/components/ui/ThemeToggle'
import { ChatWidget } from '@/components/chat/ChatWidget'
import { SmokeQuotes } from '@/components/ui/SmokeQuotes'
import { NanoLab } from '@/components/hub/NanoLab'
import { HOME_QUOTES } from '@/lib/about-content'
import { WhatsAppBar } from '@/components/ui/WhatsAppButton'
import { useLanguage } from '@/lib/i18n/LanguageContext'

const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL || ''
// Partnership is hidden from the UI (route /partnership/ still exists). Set true to show it again.
const SHOW_PARTNERSHIP = false
const SOCIALS = [
  { label: 'Instagram', href: 'https://www.instagram.com/torch.engineer' },
]

export function ControlCenter() {
  const { t } = useLanguage()
  const [chatOpen, setChatOpen] = useState(false)

  const nav = [
    { href: '/about/', label: t.nav.about },
    { href: '/services/', label: t.nav.services },
    { href: '/portfolio/', label: t.nav.portfolio },
    { href: '/archive/', label: t.nav.archive },
    { href: '/hardware/', label: t.nav.hardware },
    { href: '/articles/', label: t.nav.articles },
    ...(SHOW_PARTNERSHIP ? [{ href: '/partnership/', label: t.hub.partnership }] : []),
    { href: '/contact/', label: t.nav.contact },
  ]
  // desktop: lock the page to the viewport (no scrolling) — home page only
  useEffect(() => {
    document.documentElement.classList.add('lock-desktop')
    return () => document.documentElement.classList.remove('lock-desktop')
  }, [])
  const excite = (v: number) => () => { orbState.energy = v }

  return (
    <div className="relative min-h-dvh overflow-hidden lg:h-dvh">
      <Orb className="absolute inset-0 z-0" />

      <div
        className="hub-pad relative z-10 grid min-h-dvh grid-cols-1 gap-y-8 px-5 pb-8 pt-5 sm:px-8 lg:h-dvh lg:grid-cols-3 lg:grid-rows-[auto_1fr_auto] lg:gap-x-10 lg:px-12 lg:pb-9 lg:pt-8"
      >
        {/* top bar */}
        <div className="rise relative order-1 hidden lg:col-span-3 lg:row-start-1 lg:flex lg:flex-row lg:items-start lg:justify-between">
          <div>
            <p className="m-0"><img src="/torch-logo.png" alt="Torch" width="129" height="42" className="" style={{ height: 42, width: 'auto', display: 'block' }} /></p>
            <p className="hub-sub" aria-label="torchengineer established 2020">
              <span className="hub-sub-t" aria-hidden="true"><b>torch</b>engineer</span>
              <span className="hub-sub-e" aria-hidden="true">EST.2020</span>
            </p>
          </div>
          <div className="absolute left-1/2 top-0 -translate-x-1/2"><SearchBar /></div>
          <div className="flex flex-col items-end gap-2">
            <div className="flex items-center gap-3"><LanguageToggle /><ThemeToggle /></div>
          </div>
        </div>

        {/* mobile orb spacer */}
        <div className="orb-spacer order-2 lg:hidden" data-orb-anchor aria-hidden="true" />

        {/* desktop orb slot: the logo animation is centred and fitted in this cell, above the NanoLab bar */}
        <div className="orb-slot hidden lg:col-start-2 lg:row-start-2 lg:block lg:self-stretch" data-orb-anchor aria-hidden="true" />

        {/* NanoLab: free web tools, auto-sliding bar between the logo animation and the headline */}
        <div className="nl-wrap rise d2 order-3 lg:order-none lg:col-start-2 lg:row-start-2 lg:self-end">
          <NanoLab />
        </div>

        {/* headline */}
        <div className="hub-head rise d2 order-4 text-center lg:col-start-2 lg:row-start-3 lg:order-none lg:self-end">
          <h1 className="t-display text-[clamp(1.5rem,5.6vw,2.1rem)] lg:text-[clamp(1.25rem,1.9vw,1.75rem)]">
            {t.hub.headline.split('. ').map((l, i, a) => (
              <span key={i} className="block">{i < a.length - 1 && !l.endsWith('.') ? l + '.' : l}</span>
            ))}
          </h1>
          <div className="mx-auto mt-4 lg:mt-5" style={{ maxWidth: 520, minHeight: 68, color: 'var(--muted)' }}>
            <SmokeQuotes quotes={HOME_QUOTES} className="text-[clamp(0.95rem,3.8vw,1.15rem)] lg:text-[clamp(0.95rem,1.25vw,1.2rem)]" />
          </div>
        </div>

        {/* navigation */}
        <nav aria-label={t.hub.navLabel} className="hub-nav rise d3 order-5 lg:col-start-1 lg:row-start-2 lg:order-none lg:max-w-[320px] lg:self-center">
          <p className="t-eyebrow mb-3">{t.hub.navLabel}</p>
          <ul className="m-0 list-none p-0">
            {nav.map((n, i) => (
              <li key={n.href}>
                <Link
                  href={n.href}
                  className="nav-row"
                  onMouseEnter={excite(1)} onMouseLeave={excite(0)}
                  onFocus={excite(1)} onBlur={excite(0)}
                  onTouchStart={excite(1)} onTouchEnd={excite(0)}
                >
                  <span className="idx">0{i + 1}</span>
                  <span className="lbl">{n.label}</span>
                  <ArrowRight className="arr" size={18} />
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {/* actions */}
        <div className="hub-act rise d4 order-6 hidden lg:block lg:col-start-3 lg:row-start-2 lg:order-none lg:self-center lg:justify-self-end lg:w-full lg:max-w-[300px]">
          <p className="t-eyebrow mb-3 lg:text-right">{t.hub.actionLabel}</p>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-1">
            <Link href="/contact/" className="btn btn-solid col-span-2 lg:col-span-1" onMouseEnter={excite(1)} onMouseLeave={excite(0)}>
              {t.hub.startProject} <ArrowUpRight size={15} />
            </Link>
            {SHOW_PARTNERSHIP && (
              <Link href="/partnership/" className="btn col-span-2 lg:col-span-1" onMouseEnter={excite(0.7)} onMouseLeave={excite(0)}>
                {t.hub.becomePartner}
              </Link>
            )}
            {SOCKET_URL ? (
              <button type="button" className="btn" onClick={() => setChatOpen(true)}>{t.hub.liveChat}</button>
            ) : (
              <WhatsAppBar />
            )}
            <a className="btn" href="mailto:support@torchengineer.com">{t.hub.emailUs} <Mail size={24} strokeWidth={1.6} /></a>
          </div>
        </div>

        {/* status / location */}
        <div className="order-7 flex items-center lg:col-start-1 lg:row-start-3 lg:order-none lg:self-end">
          <GithubContributions />
        </div>

        {/* live visits (desktop) above the socials / legal links */}
        <div className="order-8 flex flex-col gap-4 lg:col-start-3 lg:row-start-3 lg:order-none lg:items-end lg:self-end">
          {/* the free-tools pill row that lived here moved into the NanoLab bar; the visit is still counted (silently) for the WatchTower */}
          {READS_URL && <VisitsCounter silent />}
          <div className="t-eyebrow flex flex-wrap items-center gap-2 lg:justify-end">
            {SOCIALS.map(s => (
              <a key={s.label} href={s.href} target="_blank" rel="noopener noreferrer" className="foot-link">
                {s.label} <ArrowUpRight size={12} className="foot-arrow" aria-hidden="true" />
              </a>
            ))}
            <Link href="/sitemap/" className="foot-link">{t.legal.sitemap}</Link>
            <Link href="/privacy/" className="foot-link">{t.legal.privacy}</Link>
          </div>
        </div>
      </div>

      {chatOpen && <ChatWidget onClose={() => setChatOpen(false)} />}
    </div>
  )
}
