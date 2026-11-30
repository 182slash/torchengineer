'use client'

import { useEffect } from 'react'
import { captureInstallPrompt } from '@/components/ui/InstallApp'

/** Registers the service worker (public/sw.js) in production only, once the page has loaded, and hands it the current page + the files this
 *  page loaded so that page works offline straight away. No UI. */
export function PwaRegister() {
  useEffect(() => {
    captureInstallPrompt()   // keep the one-time install event for the WatchTower Install button, which mounts later (after the admin unlock)
    if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return
    const start = () => {
      navigator.serviceWorker.register('/sw.js', { scope: '/', updateViaCache: 'none' })
        .then(() => navigator.serviceWorker.ready)
        .then(reg => {
          const files = performance.getEntriesByType('resource').map(e => e.name).filter(u => u.startsWith(location.origin))
          reg.active?.postMessage({ type: 'CACHE_URLS', page: location.href, urls: [location.href, ...files] })
        })
        .catch(() => { /* a failed registration just means no offline mode */ })
    }
    if (document.readyState === 'complete') start(); else window.addEventListener('load', start, { once: true })
  }, [])
  return null
}
