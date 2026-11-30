'use client'

import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import { LayoutGrid } from 'lucide-react'
import { isUnlocked } from '@/lib/admin-auth'

/** Set by the WatchTower shortcuts; read here so the back button only shows on pages opened from there. */
export const FROM_CC_KEY = 'torch_from_cc'
const TARGETS = ['billing', 'partnership', 'website-form', 'chat', 'clients', 'notes', 'outreach', 'quick-reply', 'live-stats', 'recurring', 'finance', 'connection', 'leads', 'monitor', 'site-tools']

export function BackToCommand() {
  const path = (usePathname() || '').split('/').filter(Boolean)[0] ?? ''
  const [show, setShow] = useState(false)
  useEffect(() => {
    try { // shown on these pages for anyone unlocked in this tab (unlocking happens in WatchTower / Billing) or sent from a WatchTower shortcut
    setShow(TARGETS.includes(path) && (sessionStorage.getItem(FROM_CC_KEY) === '1' || isUnlocked())) } catch { setShow(false) }
  }, [path])
  if (!show) return null
  return (
    <a
      href="/watchtower/"
      className="bt-pill t-eyebrow fixed bottom-24 left-4 z-[9999] lg:bottom-4 inline-flex items-center gap-2 rounded-full border px-4 py-2.5 backdrop-blur-md transition-colors hover:bg-white hover:text-black"
      style={{ borderColor: 'var(--line-strong)', background: 'var(--glass)', color: 'var(--fg)', marginBottom: 'env(safe-area-inset-bottom)' }}
    >
      <LayoutGrid size={13} /> WatchTower
    </a>
  )
}
