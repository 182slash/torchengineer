'use client'

import { createContext, useContext, useEffect, useMemo, useState, useCallback } from 'react'
import { usePathname } from 'next/navigation'
import { translations, type Locale, type Translations } from './translations'

/**
 * LANGUAGE-LOCKED PAGES  —  NOTE FOR AI ASSISTANTS AND DEVELOPERS: DO NOT TRANSLATE THESE PAGES.
 *
 * A page listed here exists in ONE language only, on purpose. Do not add an English version, do not move its text into
 * lib/i18n/translations.ts, do not add `en`/`id` pairs for it and do not "fix" it to follow the EN/ID toggle.
 * While a locked page is open the whole site chrome (header, mobile header, search, buttons) is shown in the locked
 * language and the EN/ID toggle is hidden. The visitor's saved language is NOT changed, so every other page keeps
 * following their choice. Keys are the first path segment.
 *
 *   showcase      ->  'en'   hidden client showcase (src/components/pages/ShowcaseView.tsx, text in src/content/showcase.json).
 *                            English only. Owner's decision.
 *   website-form  ->  'id'   hidden website order form (src/components/pages/WebsiteOrderView.tsx, text in
 *                            src/lib/website-order.ts). Indonesian only. Owner's decision.
 */
export const LOCKED_LOCALES: Record<string, Locale> = { 'website-form': 'id', showcase: 'en' }

// English is the default for everyone. Only a language the visitor CHOSE with the EN/ID toggle is saved.
// (The old 'torch_locale' cookie also held auto-detected values, so it is deliberately ignored.)
const COOKIE_NAME = 'torch_locale_pref'
const COOKIE_MAX_AGE = 60 * 60 * 24 * 365 // 1 year

function readCookie(name: string): string | null {
  if (typeof document === 'undefined') return null
  const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`))
  return match ? decodeURIComponent(match[1]) : null
}

function writeCookie(name: string, value: string) {
  if (typeof document === 'undefined') return
  document.cookie = `${name}=${encodeURIComponent(value)}; max-age=${COOKIE_MAX_AGE}; path=/; SameSite=Lax`
}

interface LanguageContextValue {
  /** The language in effect: the visitor's choice, or the page's locked language (see LOCKED_LOCALES). */
  locale: Locale
  /** True on a language-locked page: the language cannot be switched there. */
  locked: boolean
  t: Translations
  setLocale: (locale: Locale) => void
  toggleLocale: () => void
  isReady: boolean
}

const LanguageContext = createContext<LanguageContextValue | null>(null)

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [choice, setLocaleState] = useState<Locale>('en')   // what the visitor picked (saved in the cookie)
  const [isReady, setIsReady] = useState(false)
  const lockedTo = LOCKED_LOCALES[(usePathname() || '').split('/').filter(Boolean)[0] ?? '']
  const locale: Locale = lockedTo ?? choice

  // On mount: use the visitor's manual choice if they made one, otherwise English (the default).
  useEffect(() => {
    const saved = readCookie(COOKIE_NAME)
    setLocaleState(saved === 'id' ? 'id' : 'en')
    setIsReady(true)
  }, [])

  // Reveal the page once the language is applied (layout.tsx hides it until then to avoid a flash of the wrong language).
  useEffect(() => {
    if (!isReady || typeof document === 'undefined') return
    const id = requestAnimationFrame(() => document.documentElement.removeAttribute('data-lang-pending'))
    return () => cancelAnimationFrame(id)
  }, [isReady])

  const setLocale = useCallback((next: Locale) => {
    if (lockedTo) return
    setLocaleState(next)
    writeCookie(COOKIE_NAME, next)
    if (typeof document !== 'undefined') {
      document.documentElement.lang = next
    }
  }, [lockedTo])

  const toggleLocale = useCallback(() => {
    if (lockedTo) return
    setLocaleState(prev => {
      const next: Locale = prev === 'en' ? 'id' : 'en'
      writeCookie(COOKIE_NAME, next)
      if (typeof document !== 'undefined') {
        document.documentElement.lang = next
      }
      return next
    })
  }, [lockedTo])

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = locale
    }
  }, [locale])

  const value = useMemo<LanguageContextValue>(
    () => ({ locale, locked: !!lockedTo, t: translations[locale], setLocale, toggleLocale, isReady }),
    [locale, lockedTo, setLocale, toggleLocale, isReady]
  )

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext)
  if (!ctx) throw new Error('useLanguage must be used within a LanguageProvider')
  return ctx
}
