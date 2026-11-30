'use client'

import { useEffect } from 'react'
import { usePathname } from 'next/navigation'
import { READS_URL, targetOf } from '@/lib/reads'

const BEAT_MS = 5000      // one heartbeat per 5 s of active reading

function visitorId(): string {
  try {
    let id = sessionStorage.getItem('torch_reads_vid')
    if (!id) {
      id = (crypto.randomUUID && crypto.randomUUID()) || `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`
      sessionStorage.setItem('torch_reads_vid', id)
    }
    return id
  } catch {
    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`
  }
}

/**
 * Counts real reading time on a project page or an article page.
 * A heartbeat is sent every 5 s while the tab is visible. Idle time counts too (no scroll or click needed);
 * a tab in the background does not count.
 * Anonymous: a random per-tab id, no cookies, no personal data.
 */
export function ReadTracker() {
  const target = targetOf(usePathname())
  const scope = target?.scope
  const slug = target?.slug

  useEffect(() => {
    if (!READS_URL || !scope || !slug) return
    const visitor = visitorId()
    const beat = () => {
      if (document.visibilityState !== 'visible') return
      try {
        // text/plain keeps it a "simple" CORS request (no preflight); keepalive lets it finish on navigation
        fetch(`${READS_URL}/api/beat`, {
          method: 'POST', keepalive: true, headers: { 'Content-Type': 'text/plain' },
          body: JSON.stringify({ scope, slug, visitor }),
        }).catch(() => {})
      } catch { /* ignore */ }
    }
    const id = setInterval(beat, BEAT_MS)
    return () => clearInterval(id)
  }, [scope, slug])

  return null
}
