'use client'

import Link from 'next/link'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { LanguageToggle } from './LanguageToggle'
import { ThemeToggle } from './ThemeToggle'
import { DonateButton } from './DonateButton'
import { Clock } from './Clock'
import { SearchBar } from './SearchBar'
import { PageSideNav, sectionOf } from './PageSideNav'
import { usePathname } from 'next/navigation'
import { useLanguage } from '@/lib/i18n/LanguageContext'

type Props = { eyebrow: string; title: React.ReactNode; children: React.ReactNode; narrow?: boolean; wide?: boolean; compact?: boolean; footerLink?: { href: string; label: string }; backdrop?: React.ReactNode; pinnedHead?: React.ReactNode; pageClass?: string; scrollRail?: React.ReactNode; donate?: boolean }

/** Shared frame for inner pages: floating back + language controls, no header/footer.
 *  The ps-* class names are hooks for the installed desktop app's stylesheet (globals.css, "Desktop app (installed PWA)"); they change nothing by themselves.
 *  `pageClass` lets one page tag its own frame (WatchTower passes "wt-page").
 *  `scrollRail` (pinned layout only) is drawn next to the scrolling window, inside its wrapper: WatchTower puts its desktop scroll gauge there. */
export function PageShell({ eyebrow, title, children, narrow, wide, compact, footerLink, backdrop, pinnedHead, pageClass, scrollRail, donate }: Props) {
  const { t } = useLanguage()
  const hasSideNav = !!sectionOf(usePathname())
  return (
    <div className={`ps-root${pinnedHead ? ' ps-pinned' : ''}${pageClass ? ` ${pageClass}` : ''} relative px-5 sm:px-8 lg:px-12 ${pinnedHead ? 'h-dvh overflow-hidden' : 'min-h-dvh pb-24 shell-pb'}${hasSideNav ? ' has-side-nav' : ''}`} style={{ paddingTop: 'env(safe-area-inset-top)' }}>
      {backdrop}
      <div className="ps-float pointer-events-none fixed inset-x-0 top-0 z-30 hidden items-start lg:flex justify-between px-5 pt-5 sm:px-8 lg:px-12">
        <Link
          href="/"
          className="back-glow pointer-events-auto t-eyebrow inline-flex items-center gap-2 rounded-full border px-4 py-2.5 backdrop-blur-md transition-colors hover:bg-white hover:text-black"
          style={{ borderColor: 'var(--line)', background: 'var(--glass)', color: 'var(--fg)' }}
        >
          <ArrowLeft size={13} /> <img src="/torch-logo.png" alt="Torch" width="46" height="15" className="" style={{ height: 15, width: 'auto', display: 'block' }} />
        </Link>
        <div className="pointer-events-auto absolute left-1/2 top-5 -translate-x-1/2"><SearchBar /></div>
        <div className="flex flex-col items-end gap-2">
          <div
            className="pointer-events-auto rounded-full border px-3 py-1.5 backdrop-blur-md"
            style={{ borderColor: 'var(--line)', background: 'var(--glass)' }}
          >
            <div className="flex items-center gap-3"><LanguageToggle /><ThemeToggle /></div>
          </div>
          <div className="pointer-events-auto"><Clock variant="menu" /></div>
        </div>
      </div>

      <PageSideNav />
      {donate && <DonateButton />}

      {pinnedHead ? (
        // pinned layout: the title and the bar under it stay put; only the content below the bar scrolls, in its own window
        <main className={`ps-main mx-auto flex h-full flex-col pt-24 lg:pt-36 shell-main ${narrow ? 'max-w-2xl' : 'max-w-5xl'}${backdrop ? ' relative z-[1]' : ''}`}>
          <div className="ps-head shrink-0">
            <p className="ps-eyebrow t-eyebrow rise">{eyebrow}</p>
            <h1 className="ps-title t-display rise d1 mt-4 text-[clamp(2.2rem,5.5vw,3.8rem)]">{title}</h1>
            <div className="ps-bar rise d2 mt-6 lg:mt-8">{pinnedHead}</div>
          </div>
          <div className="ps-scrollwrap relative flex min-h-0 flex-1 flex-col">
            <div className="ps-scroll shell-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain"><div className="pt-6">{children}</div></div>
            {scrollRail}
          </div>
        </main>
      ) : (
      <main className={`ps-main mx-auto pt-24 lg:pt-36 shell-main ${narrow ? 'max-w-2xl' : wide ? 'max-w-[1400px]' : 'max-w-5xl'}${backdrop ? ' relative z-[1]' : ''}`}>
        <p className="ps-eyebrow t-eyebrow rise">{eyebrow}</p>
        <h1 className={`ps-title t-display rise d1 ${compact ? 'mt-4 text-[clamp(2rem,4.6vw,3.6rem)]' : 'mt-5 text-[clamp(2.4rem,7vw,5.2rem)]'}`}>{title}</h1>
        <div className={`rise d2 ${compact ? 'mt-8 lg:mt-10' : 'mt-14 lg:mt-20'}`}>{children}</div>
        <div className="ps-foot mt-20 flex justify-center">
          {footerLink ? (
            <Link href={footerLink.href} className="btn">
              {footerLink.label} <ArrowRight size={14} />
            </Link>
          ) : (
            <Link href="/" className="btn">
              <ArrowLeft size={14} /> {t.hub.controlCenter}
            </Link>
          )}
        </div>
      </main>
      )}
    </div>
  )
}
