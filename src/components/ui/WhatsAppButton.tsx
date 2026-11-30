'use client'

import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import { useLanguage } from '@/lib/i18n/LanguageContext'

export const WA_NUMBER = '6285121661116'
// internal / admin screens never show the floating button
const HIDDEN = ['chat', 'watchtower', 'command-center', 'billing', 'finance', 'clients', 'notes', 'outreach', 'quick-reply', 'live-stats', 'recurring', 'connection', 'partnership', 'website-form', 'preview', 'leads', 'monitor', 'site-tools']
const PEEK_KEY = 'torch_wa_peek'

// On the home page (desktop) the button lives inside the action column as <WhatsAppBar />, so the floating one steps aside there.
// If the live chat is enabled that column shows the chat button instead, and the floating button stays.
const INLINE_ON_HOME = !process.env.NEXT_PUBLIC_SOCKET_URL

const COPY = {
  en: { label: 'Chat on WhatsApp', sent: 'Sent', aria: 'Chat with Torch on WhatsApp', text: 'Hello, May I consult with you about digital solution for my business?.' },
  id: { label: 'Chat via WhatsApp', sent: 'Terkirim', aria: 'Chat dengan Torch lewat WhatsApp', text: 'Halo, saya ingin berkonsultasi terkait solusi digital untuk bisnis saya .' },
}

export function WhatsAppGlyph({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.14-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.61-.92-2.2-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.21 3.07.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.23 1.36.2 1.87.12.57-.08 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35zM12.05 21.8h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 0 1-1.51-5.26c0-5.45 4.44-9.88 9.89-9.88a9.82 9.82 0 0 1 6.99 2.9 9.82 9.82 0 0 1 2.89 6.99c0 5.45-4.44 9.88-9.88 9.88zM20.52 3.45A11.8 11.8 0 0 0 12.05 0C5.5 0 .16 5.34.16 11.89c0 2.1.55 4.14 1.59 5.95L.06 24l6.3-1.65a11.88 11.88 0 0 0 5.68 1.45h.01c6.55 0 11.89-5.34 11.89-11.9 0-3.18-1.24-6.16-3.48-8.4z" />
    </svg>
  )
}

/**
 * Floating WhatsApp button, monochrome so it follows the dark/light theme.
 * Desktop: bottom-right corner (the left corner belongs to the WatchTower shortcut); on the home page it is replaced by <WhatsAppBar />.
 * Mobile: bottom-right, lifted above the fixed bottom "Connect" bar (see .wa-fab in globals.css).
 * Idle motion: slow float + two staggered breathing rings. While the label is out (hover, focus or the one-time peek) the rings stop.
 */
export function WhatsAppButton() {
  const { locale } = useLanguage()
  const path = (usePathname() || '').split('/').filter(Boolean)[0] ?? ''
  const [ready, setReady] = useState(false)
  const [peek, setPeek] = useState(false)
  const [typing, setTyping] = useState(false)

  // entrance after the page has settled
  useEffect(() => {
    const t = setTimeout(() => setReady(true), 1200)
    return () => clearTimeout(t)
  }, [])

  // one gentle label "peek" per session
  useEffect(() => {
    if (!ready) return
    try { if (sessionStorage.getItem(PEEK_KEY)) return; sessionStorage.setItem(PEEK_KEY, '1') } catch { /* private mode: just peek */ }
    const a = setTimeout(() => setPeek(true), 1400)
    const b = setTimeout(() => setPeek(false), 5200)
    return () => { clearTimeout(a); clearTimeout(b) }
  }, [ready])

  // tuck away while a field is focused (on-screen keyboard), same as the mobile bottom bar
  useEffect(() => {
    const isField = (el: EventTarget | null) => el instanceof HTMLElement && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)
    const onIn = (e: FocusEvent) => { if (isField(e.target)) setTyping(true) }
    const onOut = () => setTyping(false)
    document.addEventListener('focusin', onIn)
    document.addEventListener('focusout', onOut)
    return () => { document.removeEventListener('focusin', onIn); document.removeEventListener('focusout', onOut) }
  }, [])

  if (HIDDEN.includes(path)) return null
  const c = COPY[locale === 'en' ? 'en' : 'id']
  const href = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(c.text)}`

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={c.aria}
      className={`wa-fab ${ready ? 'in' : ''} ${peek ? 'peek' : ''} ${typing ? 'away' : ''} ${path === '' && INLINE_ON_HOME ? 'wa-home' : ''}`}
    >
      <span className="wa-label t-eyebrow">{c.label}</span>
      <span className="wa-btn">
        <i className="wa-ring" aria-hidden="true" />
        <i className="wa-ring r2" aria-hidden="true" />
        <WhatsAppGlyph size={22} />
      </span>
    </a>
  )
}

/**
 * Home page, desktop: the WhatsApp slot of the action column. Idle it is a round button exactly as tall as its neighbours
 * (--hub-btn-h) with the breathing rings; on hover / focus the rings stop and the circle stretches left to the full width of
 * the column, so it reads as the same bar as "Start a project" and "Email us".
 */
export function WhatsAppBar() {
  const { locale } = useLanguage()
  const c = COPY[locale === 'en' ? 'en' : 'id']
  return (
    <div className="wa-bar-slot">
      <a
        href={`https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(c.text)}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={c.aria}
        className="wa-bar"
      >
        <i className="wa-ring" aria-hidden="true" />
        <i className="wa-ring r2" aria-hidden="true" />
        <span className="wa-stage">
          <span className="wa-t wa-t1">WhatsApp</span>
          <span className="wa-t wa-t3" aria-hidden="true"><span className="wa-dots"><b /><b /><b /></span></span>
          <span className="wa-t wa-t2" aria-hidden="true">
            {c.sent}
            <svg className="wa-ticks" viewBox="0 0 20 12" aria-hidden="true">
              <path className="wa-tk1" pathLength="1" d="M1.5 6.6 4.9 10 11.6 2" />
              <path className="wa-tk2" pathLength="1" d="M8 9.4 9.2 10.6 16.6 2" />
            </svg>
          </span>
        </span>
        <span className="wa-bar-ico"><WhatsAppGlyph size={20} /></span>
      </a>
    </div>
  )
}
