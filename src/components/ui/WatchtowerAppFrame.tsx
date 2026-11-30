'use client'

import { useEffect, useLayoutEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { usePathname, useRouter } from 'next/navigation'
import { LayoutGrid, Menu, ShieldCheck, Wifi, WifiOff } from 'lucide-react'
import { SHORTCUTS } from '@/lib/watchtower-modules'
import { useDesktopApp } from '@/components/ui/DesktopAppChrome'
import { FROM_CC_KEY } from '@/components/ui/BackToCommand'
import { AUTH_EVENT, isUnlocked } from '@/lib/admin-auth'
import { ADMIN_PATHS } from '@/lib/desktop-app'

/** Installed desktop app only: the left navigation pane and the bottom status bar of the WatchTower window. Mounted ONCE in app/layout.tsx, so it stays
 *  on screen on the hub and on every other admin page (Billing, Leads, Monitor...) with the current module highlighted; it shows only while this tab is
 *  unlocked. In a normal browser tab, on a phone or a tablet it renders nothing. Both parts are portalled to <body> so no ancestor (stacking context,
 *  overflow) can affect them. Look + layout: globals.css, "Desktop app (installed PWA)". */

const PREF_KEY = 'torch_wt_nav'
const NARROW = '(max-width: 1179px)'   // below this the pane is the icon rail; the hamburger opens it as a flyout over the page

export function WatchtowerAppFrame() {
  const desktop = useDesktopApp()
  const pathname = usePathname() || ''
  const router = useRouter()
  const [unlocked, setUnlocked] = useState(false)
  useEffect(() => {
    const check = () => setUnlocked(isUnlocked())
    check()
    window.addEventListener(AUTH_EVENT, check)
    window.addEventListener('focus', check)
    return () => { window.removeEventListener(AUTH_EVENT, check); window.removeEventListener('focus', check) }
  }, [pathname])
  const app = desktop && unlocked && ADMIN_PATHS.includes(pathname.split('/')[1] ?? '')
  const [pref, setPref] = useState<'open' | 'rail'>('open')
  const [narrow, setNarrow] = useState(false)
  const [fly, setFly] = useState(false)

  useEffect(() => {
    try { if (localStorage.getItem(PREF_KEY) === 'rail') setPref('rail') } catch { /* default: open */ }
    const mq = window.matchMedia(NARROW)
    const on = () => { setNarrow(mq.matches); setFly(false) }
    on()
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])
  useEffect(() => {
    if (!fly) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setFly(false) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [fly])

  const rail = pref === 'rail' || narrow
  // tell the stylesheet how much room the pane + status bar take (the page area is positioned from these two numbers)
  useLayoutEffect(() => {
    if (!app) return
    const root = document.documentElement
    root.setAttribute('data-nav', rail ? 'rail' : 'open')
    return () => root.removeAttribute('data-nav')
  }, [app, rail])

  if (!app) return null
  const go = (href: string) => { try { sessionStorage.setItem(FROM_CC_KEY, '1') } catch { /* only the back pill is lost */ } setFly(false); if (pathname !== href) router.push(href) }
  const home = pathname === '/watchtower/' || pathname === '/command-center/'
  const toggle = () => {
    if (narrow) { setFly(f => !f); return }
    const next = pref === 'open' ? 'rail' : 'open'
    setPref(next)
    try { localStorage.setItem(PREF_KEY, next) } catch { /* not remembered */ }
  }
  const showLabels = !rail || fly

  return createPortal(
    <>
      {fly && <div className="app-scrim" onClick={() => setFly(false)} />}
      <nav className={`app-nav app-ui${rail ? ' is-rail' : ''}${fly ? ' is-fly' : ''}`} aria-label="WatchTower modules">
        <button type="button" className="app-nav-item app-nav-burger" onClick={toggle} aria-label={showLabels ? 'Collapse navigation' : 'Expand navigation'} aria-expanded={showLabels} title={showLabels ? 'Collapse navigation' : 'Expand navigation'}>
          <Menu size={17} strokeWidth={1.7} />
        </button>
        <div className="app-nav-scroll">
          <a href="/watchtower/" className="app-nav-item" aria-current={home ? 'page' : undefined} title="Overview"
            onClick={e => { if (e.button === 0 && !e.ctrlKey && !e.metaKey && !e.shiftKey) { e.preventDefault(); go('/watchtower/') } }}><LayoutGrid size={17} strokeWidth={1.6} /><span className="app-nav-lbl">Overview</span></a>
          <p className="app-nav-head t-eyebrow">Modules</p>
          {SHORTCUTS.map(({ href, label, Icon }, i) => (
            <a key={href} href={href} className="app-nav-item" title={label} aria-current={pathname.startsWith(href) ? 'page' : undefined}
              onClick={e => { if (e.button === 0 && !e.ctrlKey && !e.metaKey && !e.shiftKey) { e.preventDefault(); go(href) } }}>
              <Icon size={17} strokeWidth={1.6} />
              <span className="app-nav-lbl">{label}</span>
              <span className="app-nav-idx" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
            </a>
          ))}
        </div>
        <div className="app-nav-foot" title="Administrator · secure session">
          <span className="app-nav-av" aria-hidden="true"><ShieldCheck size={16} strokeWidth={1.6} /></span>
          <span className="app-nav-who"><b>Administrator</b><small><span className="wt-dot" aria-hidden="true" /> Secure session</small></span>
        </div>
      </nav>
      <StatusBar modules={SHORTCUTS.length} />
    </>,
    document.body,
  )
}

function StatusBar({ modules }: { modules: number }) {
  const [online, setOnline] = useState(true)
  const [now, setNow] = useState('')
  useEffect(() => {
    const up = () => setOnline(navigator.onLine)
    up()
    window.addEventListener('online', up); window.addEventListener('offline', up)
    const fmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })
    const tick = () => setNow(fmt.format(new Date()))
    tick()
    const t = window.setInterval(tick, 1000)
    return () => { window.removeEventListener('online', up); window.removeEventListener('offline', up); window.clearInterval(t) }
  }, [])
  return (
    <footer className="app-sb app-ui" role="status">
      <span className="app-sb-i">{online ? <Wifi size={12} strokeWidth={1.8} /> : <WifiOff size={12} strokeWidth={1.8} />} {online ? 'Online' : 'Offline'}</span>
      <span className="app-sb-i">{String(modules).padStart(2, '0')} modules</span>
      <span className="app-sb-sp" />
      <span className="app-sb-i">Torch Engineer</span>
      <span className="app-sb-i tabular-nums">WIB {now || '--:--:--'}</span>
    </footer>
  )
}
