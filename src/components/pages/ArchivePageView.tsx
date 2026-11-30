'use client'

import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { PageShell } from '@/components/ui/PageShell'
import { ArticlesPager } from '@/components/pages/ArticlesPager'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import type { ProjectMeta } from '@/lib/archive'

/** Older projects, 12 per static page (/archive/page/N/). */
export function ArchivePageView({ items, page, pages, startAt }: { items: ProjectMeta[]; page: number; pages: number; startAt: number }) {
  const { t, locale } = useLanguage()
  const a = t.archive
  return (
    <PageShell eyebrow={`${a.eyebrow} · ${a.page} ${page}`} title={a.older} footerLink={{ href: '/archive/', label: a.back }}>
      <ul className="m-0 list-none border-t p-0" style={{ borderColor: 'var(--line)' }}>
        {items.map((p, i) => {
          const c = p[locale]
          return (
            <li key={p.slug}>
              <Link href={`/archive/${p.slug}/`} className="arch-row group">
                <span className="idx t-eyebrow">{String(startAt + i + 1).padStart(2, '0')}</span>
                <span className="min-w-0">
                  <span className="t-eyebrow block">{c.category}</span>
                  <span className="lbl mt-2 block">{p.name}</span>
                  <span className="mt-3 block max-w-xl text-sm leading-relaxed" style={{ color: 'var(--muted)' }}>{c.summary}</span>
                  <span className="mt-4 flex flex-wrap gap-2">{c.stack.map(s => <span key={s} className="chip">{s}</span>)}</span>
                </span>
                <span className="arr"><span className="txt t-eyebrow hidden sm:inline">{a.view}</span><span className="dot"><ArrowUpRight size={18} strokeWidth={1.5} /></span></span>
              </Link>
            </li>
          )
        })}
      </ul>
      <ArticlesPager page={page} pages={pages} base="/archive" section="archive" />
    </PageShell>
  )
}
