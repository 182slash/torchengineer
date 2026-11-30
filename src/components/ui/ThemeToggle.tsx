'use client'

import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { Moon, Sun } from 'lucide-react'
import { halftoneTheme, prepareHalftone } from '@/lib/theme-halftone'

export type Theme = 'dark' | 'light'
export const THEME_KEY = 'torch_theme'
const THEME_EVENT = 'torch-theme-change'

const currentTheme = (): Theme => (document.documentElement.dataset.theme === 'light' ? 'light' : 'dark')

/** Dark is the default; the saved choice (if any) wins. */
export function applyTheme(theme: Theme, animate = false) {
  const root = document.documentElement
  if (animate) {
    root.classList.add('theme-anim')
    window.setTimeout(() => root.classList.remove('theme-anim'), 300)
  }
  root.dataset.theme = theme
  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta) meta.setAttribute('content', theme === 'light' ? '#ffffff' : '#000000')
}

/**
 * Dark/light switch. Both icons are always visible; the active theme's segment is filled. Active styling is driven by
 * <html data-theme> in CSS, so it is correct on first paint.
 *
 * Switching plays a halftone-dot transition (see lib/theme-halftone.ts): the old page is cut into a grid of round dots
 * that shrink away in a soft circular front growing out of the toggle (big dots far away, tiny ones near it, like a
 * halftone gradient), and the new theme shows through the gaps. Black and white only. Falls back to a quick cross-fade
 * when the browser has no View Transitions support or the user prefers reduced motion.
 */
export function ThemeToggle({ className = '' }: { className?: string }) {
  const [theme, setTheme] = useState<Theme>('dark')
  const groupRef = useRef<HTMLDivElement>(null)

  /** Centre of the whole switch: where the dots start shrinking from (null while this copy of the toggle is hidden). */
  const originOf = () => {
    const r = groupRef.current?.getBoundingClientRect()
    return r && r.width > 0 ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null
  }

  useEffect(() => {
    setTheme(currentTheme())
    const onStorage = (e: StorageEvent) => {
      if (e.key === THEME_KEY && (e.newValue === 'light' || e.newValue === 'dark')) {
        applyTheme(e.newValue); setTheme(e.newValue)
      }
    }
    // the header has two toggles (desktop + mobile); keep both in sync
    const onChange = () => setTheme(currentTheme())
    window.addEventListener('storage', onStorage)
    window.addEventListener(THEME_EVENT, onChange)

    // bake the next dot map while the browser is idle (again whenever the window is resized), so the click is instant
    let timer = 0
    const prepare = () => { window.clearTimeout(timer); timer = window.setTimeout(() => { const o = originOf(); if (o) prepareHalftone(o) }, 600) }
    prepare()
    window.addEventListener('resize', prepare)
    return () => {
      window.removeEventListener('storage', onStorage); window.removeEventListener(THEME_EVENT, onChange)
      window.removeEventListener('resize', prepare); window.clearTimeout(timer)
    }
  }, [])

  const choose = (next: Theme, e: React.MouseEvent<HTMLButtonElement>) => {
    if (next === currentTheme()) return
    try { localStorage.setItem(THEME_KEY, next) } catch { /* private mode */ }

    const origin = originOf() ?? (() => { const r = e.currentTarget.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 } })()
    const commit = () => {
      flushSync(() => { applyTheme(next); setTheme(next) })
      window.dispatchEvent(new Event(THEME_EVENT))
    }
    const played = halftoneTheme(origin, commit)
    if (!played) { applyTheme(next, true); setTheme(next); window.dispatchEvent(new Event(THEME_EVENT)) }
  }

  return (
    <div ref={groupRef} className={`seg theme-toggle ${className}`} role="group" aria-label="Theme">
      <button type="button" data-t="dark" aria-pressed={theme === 'dark'} aria-label="Dark theme" title="Dark" onClick={e => choose('dark', e)}>
        <Moon size={14} strokeWidth={2.2} />
      </button>
      <button type="button" data-t="light" aria-pressed={theme === 'light'} aria-label="Light theme" title="Light" onClick={e => choose('light', e)}>
        <Sun size={14} strokeWidth={2.2} />
      </button>
    </div>
  )
}
