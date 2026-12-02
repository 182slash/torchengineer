'use client'

import { useEffect, useState } from 'react'
import { ArrowUpRight, Download, Lock as LockIcon, type LucideIcon } from 'lucide-react'
import { PageShell } from '@/components/ui/PageShell'
import { WatchtowerBackdrop } from '@/components/ui/WatchtowerBackdrop'
import { WtDashboard } from '@/components/ui/WatchtowerDash'
import { Brackets, WtScrollRail, cardReadouts, useDesktopHud, useTelemetry } from '@/components/ui/WatchtowerHud'
import { Gate } from '@/components/pages/BillingView'
import { isUnlocked, lock } from '@/lib/admin-auth'
import { FROM_CC_KEY } from '@/components/ui/BackToCommand'
import { loadAlerts, type Alert } from '@/lib/alerts'
import { REMOTE } from '@/lib/admin-data'
import { useInstall } from '@/components/ui/InstallApp'
import { SHORTCUTS, layoutWide } from '@/lib/watchtower-modules'

// Hidden admin hub "WatchTower" (/watchtower/): one shortcut card per admin page. Live stats lives on its own page (/live-stats/).
// The module list (SHORTCUTS) and the rule that keeps the card grid free of empty cells (layoutWide) now live in lib/watchtower-modules.ts: READ THE NOTE THERE before editing.
//
// Desktop (1024 px and wider) also gets the HUD (components/ui/WatchtowerHud.tsx): a live telemetry panel above the cards, a short readout on the cards
// and a gauge instead of the scrollbar. Phones and tablets are unchanged.
//
// Installed desktop app: the same page is dressed as a native Windows-style app (title bar, navigation pane, status bar) by CSS keyed on <html data-app="desktop">
// plus <WatchtowerAppFrame /> (mounted once in app/layout.tsx, so the pane stays on every admin page); the cards, their hover effects and the blueprint background are the very same elements. See globals.css, "Desktop app (installed PWA)".

export function WatchtowerView() {
  const [auth, setAuth] = useState<'check' | 'locked' | 'open'>('check')
  useEffect(() => {
    setAuth(isUnlocked() ? 'open' : 'locked')
  }, [])
  const dash = useDesktopHud()   // desktop (1024 px and wider): the dashboard layout; phones and tablets keep the cards
  return (
    <PageShell pageClass={`wt-page${dash && auth === 'open' ? ' wt-dash' : ''}`} narrow={auth !== 'open'} eyebrow="Admin" title="WatchTower" backdrop={<WatchtowerBackdrop />} pinnedHead={auth === 'open' ? <><Bar /><Alerts /></> : undefined} scrollRail={auth === 'open' ? <WtScrollRail /> : undefined}>
      {auth === 'open' ? <Hub /> : auth === 'locked' ? <Gate onOpen={() => setAuth('open')} /> : null}
    </PageShell>
  )
}

/** Hexagon outline that turns on hover, with the icon in the middle. */
function Emblem({ Icon }: { Icon: LucideIcon }) {
  return (
    <span className="wt-ico" aria-hidden="true">
      <svg viewBox="0 0 56 56" className="wt-hex"><polygon points="28,3 50,15.5 50,40.5 28,53 6,40.5 6,15.5" fill="none" stroke="currentColor" strokeWidth="1" /></svg>
      <Icon size={20} strokeWidth={1.6} />
    </span>
  )
}

/** Decorative pulse line on the Live stats card (not real data: the numbers are on the page behind the card). */
function Pulse() {
  return (
    <svg viewBox="0 0 220 64" className="wt-pulse-line" aria-hidden="true">
      <path className="wt-pulse-bg" d="M0 44 L22 44 L34 30 L48 50 L62 22 L78 40 L92 34 L110 14 L126 46 L142 28 L158 38 L176 20 L192 32 L220 24" fill="none" stroke="currentColor" strokeWidth="1" />
      <path className="wt-pulse-draw" pathLength={1} d="M0 44 L22 44 L34 30 L48 50 L62 22 L78 40 L92 34 L110 14 L126 46 L142 28 L158 38 L176 20 L192 32 L220 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      <circle className="wt-pulse-dot" cx="220" cy="24" r="3.5" fill="currentColor" />
    </svg>
  )
}

/** The bar under the title: stays in place while the cards below it scroll. */
function Bar() {
  const { installed, canPrompt, install } = useInstall()
  const chip = 't-eyebrow inline-flex items-center gap-2 rounded-full border px-3 py-1.5 transition-colors hover:bg-white hover:text-black'
  return (
    <div className="wt-hud">
      <p className="t-eyebrow flex flex-wrap items-center gap-x-4 gap-y-1">
        <span className="inline-flex items-center gap-2 whitespace-nowrap"><span className="wt-dot" aria-hidden="true" /> Secure session</span>
        <span style={{ color: 'var(--faint)' }}>{String(SHORTCUTS.length).padStart(2, '0')} modules</span>
      </p>
      <span className="flex items-center gap-2">
        {!installed && canPrompt && <button type="button" onClick={install} aria-label="Install WatchTower on this device" className={chip} style={{ borderColor: 'var(--line-strong)' }}><Download size={12} /> <span className="hidden sm:inline">Install</span></button>}
        {!installed && !canPrompt && <a href="/site-tools/#install" aria-label="How to install WatchTower on this device" className={chip} style={{ borderColor: 'var(--line-strong)' }}><Download size={12} /> <span className="hidden sm:inline">Install</span></a>}
        <button type="button" onClick={() => { lock(); window.location.reload() }} className={chip} style={{ borderColor: 'var(--line-strong)' }}>
          <LockIcon size={12} /> Lock
        </button>
      </span>
    </div>
  )
}

/** One-line strip under the bar: what needs attention now (overdue invoices, sites down, renewals, new leads...). Scrolls sideways on a phone. */
function Alerts() {
  const [list, setList] = useState<Alert[] | null | 'wait'>('wait')
  useEffect(() => { let on = true; loadAlerts().then(a => { if (on) setList(a) }).catch(() => { if (on) setList(null) }); return () => { on = false } }, [])
  if (!REMOTE || list === null) return null
  return (
    <div className="wt-alerts" role="status" aria-live="polite" aria-label="Alerts">
      <span className="wt-alerts-h t-eyebrow">Alerts</span>
      {list === 'wait' ? <span className="wt-chip wt-chip-wait t-eyebrow">Checking…</span>
        : list.length === 0 ? <span className="wt-chip wt-chip-ok t-eyebrow"><span className="wt-dot" aria-hidden="true" /> All clear</span>
        : list.map(a => (
          <a key={a.key} href={a.href} title={a.title} className={`wt-chip wt-chip-${a.tone} t-eyebrow`}
            onClick={() => { try { sessionStorage.setItem(FROM_CC_KEY, '1') } catch { /* ignore */ } }}>
            <b className="wt-chip-n">{a.count}</b> {a.label}
          </a>
        ))}
    </div>
  )
}

function Hub() {
  // cursor-following light only (mouse only); the cards stay perfectly still
  const onMove = (e: React.PointerEvent<HTMLAnchorElement>) => {
    if (e.pointerType !== 'mouse') return
    const el = e.currentTarget, r = el.getBoundingClientRect()
    const x = e.clientX - r.left, y = e.clientY - r.top
    el.style.setProperty('--mx', `${x}px`)
    el.style.setProperty('--my', `${y}px`)
  }

  const wides = layoutWide(SHORTCUTS)
  const hud = useDesktopHud()
  const tel = useTelemetry(hud)
  const ro = hud ? cardReadouts(tel) : {}
  return (
    <section className={hud ? 'hd-on' : undefined}>
      {hud && <WtDashboard t={tel} onGo={() => { try { sessionStorage.setItem(FROM_CC_KEY, '1') } catch { /* ignore */ } }} />}
      {!hud && <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" style={{ gridAutoFlow: 'dense' }}>
        {SHORTCUTS.map(({ href, label, note, Icon, pulse }, i) => { const wide = wides[i]; return (
          <a key={href} href={href} onPointerMove={onMove}
            onClick={() => { try { sessionStorage.setItem(FROM_CC_KEY, '1') } catch { /* ignore */ } }}
            className={`wt-card group ${wide ? 'wt-wide sm:col-span-2' : ''}${pulse ? ' wt-has-pulse' : ''}`} style={{ ['--i' as string]: i } as React.CSSProperties}>
            <span className="wt-in">
              <svg className="wt-lat" aria-hidden="true"><rect width="100%" height="100%" fill="url(#wt-dots-card)" /></svg>
              {hud && <Brackets corners="diag" />}
              <span className="wt-top">
                <span className="wt-idx">{String(i + 1).padStart(2, '0')}{ro[href] && <em className="hd-ro">{ro[href]}</em>}</span>
                <ArrowUpRight size={18} className="wt-arrow" />
              </span>
              <span className="wt-main">
                <Emblem Icon={Icon} />
                <span className="min-w-0">
                  <span className="wt-label">{label}</span>
                  <span className="wt-note">{note}</span>
                </span>
              </span>
              {pulse && <Pulse />}
              <span className="wt-bar" aria-hidden="true" />
            </span>
          </a>
        )})}
      </div>}
    </section>
  )
}
