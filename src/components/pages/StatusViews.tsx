'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, RotateCcw } from 'lucide-react'
import { PixelRobot, type RobotVariant } from '@/components/ui/PixelRobot'
import { LanguageToggle } from '@/components/ui/LanguageToggle'
import { ThemeToggle } from '@/components/ui/ThemeToggle'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import { translations, type Locale } from '@/lib/i18n/translations'

type ScreenProps = {
  variant: RobotVariant
  code: string
  title: string
  text?: string
  chrome?: React.ReactNode
  children?: React.ReactNode
  bare?: boolean      // no site chrome around it (global-error)
  loading?: boolean   // progress blocks + delayed fade-in so fast navigations never flash it
}

/**
 * Progress percentage for the loading screen. Next.js gives a route fallback no real progress signal, so this is an
 * eased estimate: it starts when the screen fades in (same 0.4 s delay as .status-delay), rushes ahead, then keeps
 * creeping so a slow connection never looks frozen. It never shows 100 % — the screen is simply replaced by the page.
 */
const PCT_DELAY_MS = 400
const pctAt = (ms: number) => {
  const s = Math.max(0, ms - PCT_DELAY_MS) / 1000
  return Math.min(99, Math.floor(90 * (1 - Math.exp(-s / 1.2)) + 9 * (1 - Math.exp(-s / 12))))
}
function LoadingPercent() {
  const [pct, setPct] = useState(0)
  const shown = useRef(0)
  useEffect(() => {
    const t0 = performance.now()
    let raf = 0
    const tick = (now: number) => {
      const v = pctAt(now - t0)
      if (v !== shown.current) { shown.current = v; setPct(v) }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])
  return <p className="pbot-pct" aria-hidden="true">{pct}%</p>
}

/** Shared frame: faint pixel grid, pixel robot, text, then actions. */
function StatusScreen({ variant, code, title, text, chrome, children, bare, loading }: ScreenProps) {
  return (
    <div className={`status-wrap relative${bare ? ' status-bare' : ''}${loading ? ' status-delay' : ''}`}>
      <div className="status-grid" aria-hidden="true" />
      {chrome}
      <main className="relative z-10 mx-auto flex w-full max-w-xl flex-col items-center text-center" role={loading ? 'status' : undefined}>
        <PixelRobot variant={variant} />
        {loading && <div className="pbot-bar" aria-hidden="true">{Array.from({ length: 8 }, (_, i) => <i key={i} style={{ animationDelay: `${i * 0.15}s` }} />)}</div>}
        {loading && <LoadingPercent />}
        <p className="t-eyebrow rise mt-8">{code}</p>
        <h1 className="t-display rise d1 mt-4 text-[clamp(2rem,6vw,3.6rem)]">{title}</h1>
        {text && <p className="rise d2 mx-auto mt-5 max-w-md text-sm leading-relaxed" style={{ color: 'var(--muted)' }}>{text}</p>}
        {children && <div className="rise d3 mt-9 flex flex-col items-center gap-7">{children}</div>}
      </main>
    </div>
  )
}

/** Desktop-only floating top bar (same look as inner pages: glowing back button + toggles). */
function StatusChrome() {
  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-30 hidden items-start justify-between px-12 pt-5 lg:flex">
      <Link
        href="/"
        className="back-glow pointer-events-auto t-eyebrow inline-flex items-center gap-2 rounded-full border px-4 py-2.5 backdrop-blur-md transition-colors hover:bg-white hover:text-black"
        style={{ borderColor: 'var(--line)', background: 'var(--glass)', color: 'var(--fg)' }}
      >
        <ArrowLeft size={13} /> <img src="/torch-logo.png" alt="Torch" width="46" height="15" style={{ height: 15, width: 'auto', display: 'block' }} />
      </Link>
      <div className="pointer-events-auto rounded-full border px-3 py-1.5 backdrop-blur-md" style={{ borderColor: 'var(--line)', background: 'var(--glass)' }}>
        <div className="flex items-center gap-3"><LanguageToggle /><ThemeToggle /></div>
      </div>
    </div>
  )
}

/** 404 */
export function NotFoundView() {
  const { t } = useLanguage()
  const links = [
    { href: '/about/', label: t.nav.about },
    { href: '/services/', label: t.nav.services },
    { href: '/portfolio/', label: t.nav.portfolio },
    { href: '/archive/', label: t.nav.archive },
    { href: '/hardware/', label: t.nav.hardware },
    { href: '/articles/', label: t.nav.articles },
    { href: '/contact/', label: t.nav.contact },
  ]
  return (
    <StatusScreen variant="lost" code={t.status.notFoundCode} title={t.status.notFoundTitle} text={t.status.notFoundText} chrome={<StatusChrome />}>
      <Link href="/" className="btn btn-solid"><ArrowLeft size={14} /> {t.status.backHome}</Link>
      <div>
        <p className="t-eyebrow mb-3">{t.status.orGoTo}</p>
        <div className="flex flex-wrap justify-center gap-2">
          {links.map(l => <Link key={l.href} href={l.href} className="chip chip-btn">{l.label}</Link>)}
        </div>
      </div>
    </StatusScreen>
  )
}

/** Runtime error inside a page (error.tsx) */
export function ErrorView({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const { t } = useLanguage()
  useEffect(() => { console.error(error) }, [error])
  return (
    <StatusScreen variant="broken" code={t.status.errorCode} title={t.status.errorTitle} text={t.status.errorText} chrome={<StatusChrome />}>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <button type="button" className="btn btn-solid" onClick={reset}><RotateCcw size={14} /> {t.status.tryAgain}</button>
        <Link href="/" className="btn"><ArrowLeft size={14} /> {t.status.backHome}</Link>
      </div>
      {error.digest && <p className="t-eyebrow" style={{ opacity: 0.6 }}>{t.status.errorRef}: {error.digest}</p>}
    </StatusScreen>
  )
}

/** Route transition (loading.tsx) */
export function LoadingView() {
  const { t } = useLanguage()
  return <StatusScreen variant="loading" code={t.status.loading} title={t.status.loadingText} loading />
}

/** Crash in the root layout (global-error.tsx): no providers exist here, so language + links are handled by hand. */
export function GlobalErrorView({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const [locale, setLocale] = useState<Locale>('id')
  useEffect(() => {
    console.error(error)
    const m = document.cookie.match(/(?:^|; )torch_locale_pref=([^;]*)/)
    const saved = m ? decodeURIComponent(m[1]) : ''
    if (saved === 'en' || saved === 'id') setLocale(saved)
    else {
      const first = (navigator.languages?.length ? navigator.languages : [navigator.language]).map(l => (l || '').toLowerCase().split('-')[0]).find(l => l === 'en' || l === 'id')
      if (first === 'en') setLocale('en')
    }
  }, [error])
  const s = translations[locale].status
  return (
    <StatusScreen variant="broken" code={s.errorCode} title={s.errorTitle} text={s.errorText} bare>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <button type="button" className="btn btn-solid" onClick={reset}><RotateCcw size={14} /> {s.tryAgain}</button>
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a href="/" className="btn"><ArrowLeft size={14} /> {s.backHome}</a>
      </div>
      {error.digest && <p className="t-eyebrow" style={{ opacity: 0.6 }}>{s.errorRef}: {error.digest}</p>}
    </StatusScreen>
  )
}
