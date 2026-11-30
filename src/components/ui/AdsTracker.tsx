'use client'

import { useEffect } from 'react'
import { ADS_EXCLUDED_PATHS, GADS_CONVERSION_READY, GADS_WA_SEND_TO } from '@/lib/ads'

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void
  }
}

// every kind of WhatsApp link used on the site (wa.me, api.whatsapp.com, whatsapp://)
const WA_LINK = /^(https?:\/\/)?(wa\.me|api\.whatsapp\.com|chat\.whatsapp\.com)\b|^whatsapp:/i

/**
 * Sends a Google Ads conversion ("Klik WhatsApp") whenever a visitor taps ANY WhatsApp link on the public site.
 * One delegated listener covers every button (floating, home bar, contact, about) without touching them, so links and
 * behaviour stay exactly the same. Admin screens are skipped, and a double tap within 1.5s counts once.
 */
export function AdsTracker() {
  useEffect(() => {
    if (!GADS_CONVERSION_READY) return
    let last = 0

    const onClick = (e: MouseEvent) => {
      const target = e.target
      if (!(target instanceof Element)) return
      const a = target.closest('a')
      if (!a) return
      const href = a.getAttribute('href') || ''
      if (!WA_LINK.test(href)) return

      const first = window.location.pathname.split('/').filter(Boolean)[0] ?? ''
      if (ADS_EXCLUDED_PATHS.includes(first)) return

      const now = Date.now()
      if (now - last < 1500) return
      last = now

      try {
        if (typeof window.gtag === 'function') {
          window.gtag('event', 'conversion', { send_to: GADS_WA_SEND_TO, transport_type: 'beacon' })
        }
      } catch { /* tracking must never break the link */ }
    }

    // capture phase: runs before anything else can stop the event
    document.addEventListener('click', onClick, true)
    return () => document.removeEventListener('click', onClick, true)
  }, [])

  return null
}