'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useLanguage } from '@/lib/i18n/LanguageContext'

/** Pages that appear in the home "Navigate" list. The side nav shows only inside these sections. */
export const SIDE_NAV_ITEMS = ['about', 'services', 'archive', 'hardware', 'articles', 'contact'] as const

export function sectionOf(pathname: string | null): string | null {
  const seg = (pathname || '').split('/').filter(Boolean)[0]
  return (SIDE_NAV_ITEMS as readonly string[]).includes(seg) ? seg : null
}

/** Desktop-only floating, fixed left navigation for the inner pages (mirrors the home "Navigate" list). */
export function PageSideNav() {
  const { t } = useLanguage()
  const pathname = usePathname()
  const current = sectionOf(pathname)
  if (!current) return null

  const items = SIDE_NAV_ITEMS.map(key => ({ key, href: `/${key}/`, label: t.nav[key] }))

  return (
    <nav aria-label={t.hub.navLabel} className="side-nav hidden lg:block">
      <p className="t-eyebrow side-nav-title">{t.hub.navLabel}</p>
      <ul className="m-0 list-none p-0">
        {items.map((n, i) => (
          <li key={n.key}>
            <Link href={n.href} className={`side-nav-row ${current === n.key ? 'on' : ''}`} aria-current={current === n.key ? 'page' : undefined}>
              <span className="idx">0{i + 1}</span>
              <span className="lbl">{n.label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}
