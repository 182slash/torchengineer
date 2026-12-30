'use client'

import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { PageShell } from '@/components/ui/PageShell'
import { ArtThumb } from '@/components/ui/ArtThumb'
import { ArticlesPager } from '@/components/pages/ArticlesPager'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import type { ArticleMeta } from '@/lib/articles'

const fmt = (d: string, locale: string) =>
  new Date(d + 'T00:00:00').toLocaleDateString(locale === 'id' ? 'id-ID' : 'en-GB', { day: '2-digit', month: 'short', year: 'numeric' })

/** Older articles, 12 per static page (/articles/page/N/). */
export function ArticlesPageView({ items, page, pages, startAt }: { items: ArticleMeta[]; page: number; pages: number; startAt: number }) {
  const { t, locale } = useLanguage()
  const a = t.articles
  return (
    <PageShell donate eyebrow={`${a.eyebrow} · ${a.page} ${page}`} title={a.older} footerLink={{ href: '/articles/', label: a.back }}>
      <ul className="art-grid m-0 list-none p-0">
        {items.map((x, i) => (
          <li key={x.slug}>
            <Link href={`/articles/${x.slug}/`} className="art-card group">
              <span className="art-plate art-card-img"><ArtThumb a={x} locale={locale} /></span>
              <span className="t-eyebrow mt-4">{String(startAt + i + 1).padStart(2, '0')} · {x[locale].topic} · {fmt(x.date, locale)}</span>
              <span className="mt-2 block text-[1.2rem] font-light leading-snug tracking-tight">{x[locale].title}</span>
              <span className="mt-3 block text-sm leading-relaxed" style={{ color: 'var(--muted)' }}>{x[locale].dek}</span>
              <span className="mt-auto flex items-center gap-2 pt-4 t-eyebrow">{a.read} <ArrowUpRight size={14} /></span>
            </Link>
          </li>
        ))}
      </ul>
      <ArticlesPager page={page} pages={pages} />
    </PageShell>
  )
}
