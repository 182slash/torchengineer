'use client'

import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { PageShell } from '@/components/ui/PageShell'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import { ArticleCarousel } from '@/components/pages/ArticleCarousel'
import { ArticlesPager } from '@/components/pages/ArticlesPager'
import type { ArticleMeta } from '@/lib/articles'

const fmt = (d: string, locale: string) =>
  new Date(d + 'T00:00:00').toLocaleDateString(locale === 'id' ? 'id-ID' : 'en-GB', { day: '2-digit', month: 'short', year: 'numeric' })

type Props = { items: ArticleMeta[]; carousel: ArticleMeta[]; pages: number }

export function ArticlesView({ items, carousel, pages }: Props) {
  const { t, locale } = useLanguage()
  const a = t.articles
  const [lead, ...rest] = items
  const topics = [...new Set(items.map(x => x[locale].topic))]

  const Meta = ({ x }: { x: ArticleMeta }) => (
    <span className="t-eyebrow flex flex-wrap items-center gap-x-3 gap-y-1">
      <span className="chip">{x[locale].topic}</span>
      <span>{fmt(x.date, locale)}</span>
      <span>· {x.readMin} {a.minRead}</span>
    </span>
  )

  return (
    <PageShell donate eyebrow={a.eyebrow} title={a.title}>
      <p className="max-w-2xl text-[1.05rem] leading-[1.8]" style={{ color: 'var(--body-text)' }}>{a.intro}</p>

      {/* topic ticker */}
      <div className="art-ticker mt-10" aria-hidden="true">
        <div className="art-ticker-track">
          {[...topics, ...topics, ...topics, ...topics].map((tp, i) => (
            <span key={i}>{tp}<i /></span>
          ))}
        </div>
      </div>

      {/* lead story */}
      <Link href={`/articles/${lead.slug}/`} className="art-lead group mt-12 block">
        <span className="art-num art-num-lead" aria-hidden="true">01</span>
        <span className="art-lead-grid">
          <span className="art-plate art-plate-lead">
            <img src={lead.image} alt={lead.imageAlt[locale]} width={1600} height={1000} loading="eager" />
            <span className="art-tag t-eyebrow">{a.lead}</span>
            <span className="art-tag r t-eyebrow">{a.issue}</span>
          </span>
          <span className="art-lead-copy">
            <Meta x={lead} />
            <span className="art-lead-title mt-5 block">{lead[locale].title}</span>
            <span className="mt-5 block max-w-xl text-[1.02rem] leading-[1.75]" style={{ color: 'var(--body-text-soft)' }}>{lead[locale].dek}</span>
            <span className="btn mt-8 self-start">{a.read} <ArrowUpRight size={15} /></span>
          </span>
        </span>
      </Link>

      {/* the rest: staggered rows */}
      <ol className="m-0 mt-24 list-none p-0">
        {rest.map((x, i) => (
          <li key={x.slug}>
            <Link href={`/articles/${x.slug}/`} className={`art-row group ${i % 2 ? 'flip' : ''}`}>
              <span className="art-num" aria-hidden="true">{String(i + 2).padStart(2, '0')}</span>
              <span className="art-plate">
                <img src={x.image} alt={x.imageAlt[locale]} width={1600} height={1000} loading="lazy" />
              </span>
              <span className="art-copy">
                <Meta x={x} />
                <span className="art-title mt-4 block">{x[locale].title}</span>
                <span className="mt-4 block max-w-md text-sm leading-relaxed" style={{ color: 'var(--muted)' }}>{x[locale].dek}</span>
                <span className="art-more t-eyebrow mt-6 inline-flex items-center gap-2">{a.read} <ArrowUpRight size={15} /></span>
              </span>
            </Link>
          </li>
        ))}
      </ol>

      {carousel.length > 0 && <ArticleCarousel items={carousel} startAt={items.length} />}
      <ArticlesPager page={1} pages={pages} />

      <p className="t-eyebrow mx-auto mt-16 max-w-xl text-center" style={{ color: 'var(--faint)', textTransform: 'none', letterSpacing: '.04em' }}>{a.note}</p>
    </PageShell>
  )
}
