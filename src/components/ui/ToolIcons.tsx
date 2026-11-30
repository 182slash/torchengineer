'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'
import { ChevronDown, LayoutGrid } from 'lucide-react'
import { TOOLS } from '@/lib/tools'
import { useLanguage } from '@/lib/i18n/LanguageContext'

/** Free tools, every one with its name beside its icon.
 *  variant "row"  : wrapping row of pills (home page, where the live clock used to be).
 *  variant "menu" : one "Free tools" button that opens the same list (top-right of inner pages, where a full row would not fit). */
export function ToolIcons({ variant = 'row' }: { variant?: 'row' | 'menu' }) {
  const { locale } = useLanguage()
  const path = usePathname() || ''
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => { setOpen(false) }, [path])
  useEffect(() => {
    if (!open) return
    const down = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false) }
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    window.addEventListener('mousedown', down); window.addEventListener('keydown', key)
    return () => { window.removeEventListener('mousedown', down); window.removeEventListener('keydown', key) }
  }, [open])
  const title = locale === 'id' ? 'Alat gratis' : 'Free tools'

  const links = TOOLS.map(({ slug, path: href, Icon, ...rest }) => {
    const on = path.startsWith(href)
    return (
      <Link key={slug} href={href} className={`tool-pill${on ? ' on' : ''}`} aria-label={rest[locale].name} aria-current={on ? 'page' : undefined}>
        <Icon size={16} strokeWidth={1.6} aria-hidden="true" />
        <span>{rest[locale].short}</span>
      </Link>
    )
  })

  if (variant === 'row') return <nav aria-label={title} className="tool-pills">{links}</nav>

  return (
    <div ref={box} className="tool-menu">
      <button type="button" className="tool-menu-btn" aria-expanded={open} aria-haspopup="true" onClick={() => setOpen(o => !o)}>
        <LayoutGrid size={15} strokeWidth={1.6} aria-hidden="true" /> <span>{title}</span> <ChevronDown size={13} aria-hidden="true" style={{ transform: open ? 'rotate(180deg)' : undefined, transition: 'transform .2s' }} />
      </button>
      {open && <nav aria-label={title} className="tool-menu-panel">{links}</nav>}
    </div>
  )
}
