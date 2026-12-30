'use client'

import Link from 'next/link'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { PageShell } from '@/components/ui/PageShell'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import type { Article, ArticleMeta } from '@/lib/articles'

export function ArticleView({ art, index: i, prev, next }: { art: Article; index: number; prev: ArticleMeta; next: ArticleMeta }) {
  const { t, locale } = useLanguage()
  const a = t.articles
  const nav = locale === 'id' ? { prev: 'Sebelumnya', next: 'Berikutnya', all: 'Semua artikel' } : { prev: 'Previous', next: 'Next', all: 'All articles' }
  const c = art[locale]
  const date = new Date(art.date + 'T00:00:00').toLocaleDateString(locale === 'id' ? 'id-ID' : 'en-GB', { day: '2-digit', month: 'long', year: 'numeric' })

  return (
    <PageShell donate
      eyebrow={`${a.eyebrow} · ${String(i + 1).padStart(2, '0')}`}
      title={<span className="art-h1">{c.title}</span>}
      footerLink={{ href: '/articles/', label: a.back }}
    >
      <div className="art-detail">
        <p className="t-eyebrow flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="chip">{c.topic}</span><span>{date}</span><span>· {art.readMin} {a.minRead}</span>
        </p>

        <figure className="art-plate art-plate-hero mt-8">
          <img src={art.image} alt={art.imageAlt[locale]} width={1600} height={1000} loading="eager" />
        </figure>

        <div className="art-body mt-12">
          <p className="art-dek">{c.dek}</p>
          <div className="art-text">
            {c.body.map((p, k) => <p key={k}>{p}</p>)}
          </div>
          <aside className="art-take">
            <p className="t-eyebrow">{a.takeaways}</p>
            <ul className="m-0 mt-4 list-none p-0">
              {c.takeaways.map((tk, k) => (
                <li key={k}><span className="t-eyebrow">{String(k + 1).padStart(2, '0')}</span><span>{tk}</span></li>
              ))}
            </ul>
            <nav className="art-nav" aria-label={a.eyebrow}>
              <Link href={`/articles/${prev.slug}/`} className="art-nav-btn" rel="prev" title={prev[locale].title}><ArrowLeft size={13} /> {nav.prev}</Link>
              <Link href={`/articles/${next.slug}/`} className="art-nav-btn" rel="next" title={next[locale].title}>{nav.next} <ArrowRight size={13} /></Link>
              <Link href="/articles/" className="art-nav-btn art-nav-all">{nav.all}</Link>
            </nav>
          </aside>
        </div>

        <p className="t-eyebrow mt-12" style={{ color: 'var(--faint)', textTransform: 'none', letterSpacing: '.04em' }}>{a.note}</p>

        <div className="mt-14 grid gap-4 sm:grid-cols-2">
          <Link href={`/articles/${prev.slug}/`} className="arch-pn">
            <span className="t-eyebrow flex items-center gap-2"><ArrowLeft size={13} /> {a.prev}</span>
            <span className="mt-2 block text-lg font-light leading-snug">{prev[locale].title}</span>
          </Link>
          <Link href={`/articles/${next.slug}/`} className="arch-pn sm:text-right">
            <span className="t-eyebrow flex items-center gap-2 sm:justify-end">{a.next} <ArrowRight size={13} /></span>
            <span className="mt-2 block text-lg font-light leading-snug">{next[locale].title}</span>
          </Link>
        </div>
      </div>
    </PageShell>
  )
}
