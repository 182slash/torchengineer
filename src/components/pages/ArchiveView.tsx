'use client'

import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { PageShell } from '@/components/ui/PageShell'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import type { ProjectMeta } from '@/lib/archive'
import { ArchiveCarousel } from '@/components/pages/ArchiveCarousel'
import { ArticlesPager } from '@/components/pages/ArticlesPager'

type Props = { items: ProjectMeta[]; carousel: ProjectMeta[]; total: number; pages: number }

// The newest projects are listed in full; the next ones slide in the carousel; the rest are on /archive/page/N/.
export function ArchiveView({ items, carousel, total, pages }: Props) {
  const { t, locale } = useLanguage()
  const a = t.archive
  return (
    <PageShell eyebrow={a.eyebrow} title={a.title}>
      <p className="max-w-2xl text-[1.05rem] leading-[1.8]" style={{ color: 'var(--body-text)' }}>{a.intro}</p>
      <p className="t-eyebrow mt-10">{String(total).padStart(2, '0')} {a.count}</p>
      <ul className="m-0 mt-6 list-none border-t p-0" style={{ borderColor: 'var(--line)' }}>
        {items.map((p, i) => {
          const c = p[locale]
          return (
            <li key={p.slug}>
              <Link href={`/archive/${p.slug}/`} className="arch-row group">
                <span className="idx t-eyebrow">{String(i + 1).padStart(2, '0')}</span>
                <span className="min-w-0">
                  <span className="t-eyebrow block">{c.category}</span>
                  <span className="lbl mt-2 block">{p.name}</span>
                  <span className="mt-3 block max-w-xl text-sm leading-relaxed" style={{ color: 'var(--muted)' }}>{c.summary}</span>
                  <span className="mt-4 flex flex-wrap gap-2">
                    {c.stack.map(s => <span key={s} className="chip">{s}</span>)}
                  </span>
                </span>
                <span className="arr"><span className="txt t-eyebrow hidden sm:inline">{a.view}</span><span className="dot"><ArrowUpRight size={18} strokeWidth={1.5} /></span></span>
              </Link>
            </li>
          )
        })}
      </ul>
      {carousel.length > 0 && <ArchiveCarousel items={carousel} startAt={items.length} />}
      <ArticlesPager page={1} pages={pages} base="/archive" section="archive" />
    </PageShell>
  )
}
