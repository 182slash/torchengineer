'use client'

import Link from 'next/link'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { useLanguage } from '@/lib/i18n/LanguageContext'

export const pageHref = (n: number, base = '/articles') => (n <= 1 ? `${base}/` : `${base}/page/${n}/`)

/** Prev / numbered / next links between the static list pages. */
export function ArticlesPager({ page, pages, base = '/articles', section = 'articles' }: { page: number; pages: number; base?: string; section?: 'articles' | 'archive' }) {
  const { t } = useLanguage()
  const a = { ...t.articles, ...(section === 'archive' ? { more: t.archive.older, page: t.archive.page, prev: t.archive.prev, next: t.archive.next } : {}) }
  if (pages <= 1) return null
  const nums = new Set<number>([1, pages, page - 1, page, page + 1])
  const shown = [...nums].filter(n => n >= 1 && n <= pages).sort((x, y) => x - y)
  return (
    <nav className="art-pager mt-16" aria-label={a.more}>
      {page > 1 && <Link href={pageHref(page - 1, base)} rel="prev" className="art-nav-btn"><ArrowLeft size={13} /> {a.prev}</Link>}
      <span className="art-pager-nums">
        {shown.map((n, i) => (
          <span key={n} className="contents">
            {i > 0 && n - shown[i - 1] > 1 && <span className="t-eyebrow" aria-hidden="true">...</span>}
            <Link href={pageHref(n, base)} className={`art-pager-n ${n === page ? 'on' : ''}`} aria-current={n === page ? 'page' : undefined} aria-label={`${a.page} ${n}`}>{n}</Link>
          </span>
        ))}
      </span>
      {page < pages && <Link href={pageHref(page + 1, base)} rel="next" className="art-nav-btn">{a.next} <ArrowRight size={13} /></Link>}
    </nav>
  )
}
