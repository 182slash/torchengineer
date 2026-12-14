'use client'

import { useEffect, useState } from 'react'
import { Moon, Sun } from 'lucide-react'

export type Theme = 'dark' | 'light'
export const THEME_KEY = 'torch_theme'
const THEME_EVENT = 'torch-theme-change'

const currentTheme = (): Theme => (document.documentElement.dataset.theme === 'light' ? 'light' : 'dark')

/** Dark is the default; the saved choice (if any) wins. `animate` plays a short colour cross-fade (off by default). */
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
 * Switching is instant (no transition animation): it just flips <html data-theme>, which keeps it as light as possible.
 */
export function ThemeToggle({ className = '' }: { className?: string }) {
  const [theme, setTheme] = useState<Theme>('dark')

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
    return () => {
      window.removeEventListener('storage', onStorage); window.removeEventListener(THEME_EVENT, onChange)
    }
  }, [])

  const choose = (next: Theme) => {
    if (next === currentTheme()) return
    try { localStorage.setItem(THEME_KEY, next) } catch { /* private mode */ }
    applyTheme(next)
    setTheme(next)
    window.dispatchEvent(new Event(THEME_EVENT))
  }

  return (
    <div className={`seg theme-toggle ${className}`} role="group" aria-label="Theme">
      <button type="button" data-t="dark" aria-pressed={theme === 'dark'} aria-label="Dark theme" title="Dark" onClick={() => choose('dark')}>
        <Moon size={14} strokeWidth={2.2} />
      </button>
      <button type="button" data-t="light" aria-pressed={theme === 'light'} aria-label="Light theme" title="Light" onClick={() => choose('light')}>
        <Sun size={14} strokeWidth={2.2} />
      </button>
    </div>
  )
}