'use client'

import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'
import { ArrowLeft, ArrowRight, LayoutGrid, RotateCw, Search } from 'lucide-react'
import { LanguageToggle } from '@/components/ui/LanguageToggle'
import { ThemeToggle } from '@/components/ui/ThemeToggle'
import { FROM_CC_KEY } from '@/components/ui/BackToCommand'
import { SHORTCUTS } from '@/lib/watchtower-modules'
import { syncDesktopApp } from '@/lib/desktop-app'

/** The installed desktop app only (see lib/desktop-app.ts): a native-style title bar drawn by the page itself. Renders nothing in a normal
 *  browser tab, on a phone or on a tablet, so the website behaves exactly as before there.
 *  Layout, colours and every other rule for it live in globals.css under "Desktop app (installed PWA)". */

/** true only inside the installed desktop app. First render is always false (same as the server), so hydration is never affected. */
export function useDesktopApp(): boolean {
  const [on, setOn] = useState(false)
  const pathname = usePathname()   // an in-app navigation can move between an admin page and a public one
  useEffect(() => { setOn(syncDesktopApp()) }, [pathname])
  useEffect(() => {
    const sync = () => setOn(syncDesktopApp())
    const mqs = ['(display-mode: standalone)', '(display-mode: window-controls-overlay)'].map(q => window.matchMedia(q))
    mqs.forEach(m => m.addEventListener('change', sync))
    const wco = (navigator as Navigator & { windowControlsOverlay?: EventTarget }).windowControlsOverlay
    wco?.addEventListener('geometrychange', sync)
    return () => { mqs.forEach(m => m.removeEventListener('change', sync)); wco?.removeEventListener('geometrychange', sync) }
  }, [])
  return on
}

/** Open an admin page the way the WatchTower cards do (so the "back to WatchTower" pill logic keeps working). */
export function openModule(href: string) {
  try { sessionStorage.setItem(FROM_CC_KEY, '1') } catch { /* private mode: only the back pill is lost */ }
  if (location.pathname !== href) location.assign(href)
}

const HOME = { href: '/watchtower/', label: 'WatchTower overview', note: 'All modules', Icon: LayoutGrid }

function crumbOf(pathname: string | null): string | null {
  const seg = (pathname || '').split('/').filter(Boolean)[0]
  if (!seg || seg === 'watchtower' || seg === 'command-center') return null
  const m = SHORTCUTS.find(s => s.href === `/${seg}/`)
  return m ? m.label : seg.replace(/-/g, ' ').replace(/^\w/, c => c.toUpperCase())
}

type HistoryNav = { canGoBack?: boolean; canGoForward?: boolean }

export function DesktopAppChrome() {
  const on = useDesktopApp()
  return on ? <TitleBar /> : null
}

function TitleBar() {
  const pathname = usePathname()
  const crumb = crumbOf(pathname)
  const [hist, setHist] = useState({ back: true, fwd: false })
  useEffect(() => {
    const nav = (window as unknown as { navigation?: HistoryNav }).navigation   // Chromium only; elsewhere both arrows stay enabled
    if (nav && typeof nav.canGoBack === 'boolean') setHist({ back: !!nav.canGoBack, fwd: !!nav.canGoForward })
  }, [pathname])

  return (
    <header className="app-tb app-ui" aria-label="WatchTower">
      <div className="app-tb-in">
        <div className="app-nd flex items-center gap-0.5">
          <button type="button" className="app-btn" aria-label="Back" title="Back (Alt+Left)" disabled={!hist.back} onClick={() => history.back()}><ArrowLeft size={15} strokeWidth={1.8} /></button>
          <button type="button" className="app-btn" aria-label="Forward" title="Forward (Alt+Right)" disabled={!hist.fwd} onClick={() => history.forward()}><ArrowRight size={15} strokeWidth={1.8} /></button>
          <button type="button" className="app-btn" aria-label="Reload" title="Reload (Ctrl+R)" onClick={() => location.reload()}><RotateCw size={14} strokeWidth={1.8} /></button>
        </div>
        <a href="/watchtower/" className="app-brand app-nd" aria-label="WatchTower home">
          <img src="/icon-admin-192.png" alt="" width="18" height="18" draggable={false} />
          <span className="app-brand-name">WatchTower</span>
          {crumb && <span className="app-crumb"><span aria-hidden="true">/</span> {crumb}</span>}
        </a>
        <div className="app-tb-mid"><AppSearch /></div>
        <div className="app-nd app-tb-right">
          <LanguageToggle />
          <ThemeToggle />
        </div>
      </div>
    </header>
  )
}

/** Title-bar search = a command palette for the modules: type, arrow keys, Enter. Ctrl+K focuses it from anywhere in the app. */
function AppSearch() {
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const [at, setAt] = useState(0)
  const input = useRef<HTMLInputElement>(null)
  const id = useId()

  const list = useMemo(() => {
    const all = [HOME, ...SHORTCUTS]
    const t = q.trim().toLowerCase()
    return t ? all.filter(s => `${s.label} ${s.note} ${s.href}`.toLowerCase().includes(t)) : all
  }, [q])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); input.current?.focus(); input.current?.select() }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  useEffect(() => { setAt(0) }, [q])

  const close = () => { setOpen(false); setQ('') }
  const pick = (href: string) => { close(); input.current?.blur(); openModule(href) }
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setAt(i => Math.min(list.length - 1, i + 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setAt(i => Math.max(0, i - 1)) }
    else if (e.key === 'Enter' && list[at]) { e.preventDefault(); pick(list[at].href) }
    else if (e.key === 'Escape') { close(); input.current?.blur() }
  }

  return (
    <div className="app-search app-nd" role="search">
      <Search size={14} strokeWidth={1.8} aria-hidden="true" />
      <input
        ref={input} value={q} type="text" spellCheck={false} autoComplete="off" placeholder="Search modules"
        role="combobox" aria-expanded={open} aria-controls={id} aria-autocomplete="list" aria-label="Search modules"
        onChange={e => { setQ(e.target.value); setOpen(true) }} onFocus={() => setOpen(true)}
        onBlur={() => { setOpen(false); setQ('') }} onKeyDown={onKeyDown}
      />
      <kbd aria-hidden="true">Ctrl K</kbd>
      {open && (
        <ul id={id} role="listbox" className="app-pop">
          {list.length === 0 && <li className="app-pop-empty">No module matches “{q}”</li>}
          {list.map(({ href, label, note, Icon }, i) => (
            <li key={href} role="option" aria-selected={i === at}>
              <a href={href} className={`app-pop-row${i === at ? ' on' : ''}`} tabIndex={-1}
                onMouseDown={e => e.preventDefault()} onMouseEnter={() => setAt(i)}
                onClick={e => { e.preventDefault(); pick(href) }}>
                <Icon size={16} strokeWidth={1.6} aria-hidden="true" />
                <span className="min-w-0"><b>{label}</b><small>{note}</small></span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
