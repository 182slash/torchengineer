'use client'

import { useLanguage } from '@/lib/i18n/LanguageContext'

/** Segmented EN / ID switch; the active language is filled. */
export function LanguageToggle({ className = '' }: { className?: string }) {
  const { locale, setLocale, locked } = useLanguage()
  if (locked) return null   // language-locked page (see LOCKED_LOCALES in lib/i18n/LanguageContext.tsx): nothing to switch
  const item = (code: 'en' | 'id') => (
    <button type="button" onClick={() => setLocale(code)} aria-pressed={locale === code} aria-label={code === 'en' ? 'English' : 'Bahasa Indonesia'}>
      {code.toUpperCase()}
    </button>
  )
  return (
    <div className={`seg lang-toggle ${className}`} role="group" aria-label="Language">
      {item('en')}
      {item('id')}
    </div>
  )
}
