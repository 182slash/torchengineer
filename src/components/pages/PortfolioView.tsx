'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { ArrowUpRight, Pin } from 'lucide-react'
import { PageShell } from '@/components/ui/PageShell'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import { categoryLabel } from '@/components/pages/portfolio-labels'
import type { PortfolioMeta, PortfolioPageText } from '@/lib/portfolio'
import s from './portfolio.module.css'

export function PortfolioView({ projects, page }: { projects: PortfolioMeta[]; page: { en: PortfolioPageText; id: PortfolioPageText } }) {
  const { locale } = useLanguage()
  const p = page[locale]
  const id = locale === 'id'
  const [cat, setCat] = useState('all')

  const cats = useMemo(() => Array.from(new Set(projects.map(x => x.category))), [projects])
  const shown = cat === 'all' ? projects : projects.filter(x => x.category === cat)
  const since = projects.reduce((m, x) => (x.year && x.year < m ? x.year : m), '9999')
  const stats = [
    { n: String(projects.length).padStart(2, '0'), l: id ? 'Proyek' : 'Projects' },
    ...(cats.length > 1 ? [{ n: String(cats.length).padStart(2, '0'), l: id ? 'Bidang' : 'Disciplines' }] : []),   // the portfolio is website-only, so this stat only appears if a second category is ever added
    ...(since !== '9999' ? [{ n: since, l: id ? 'Sejak' : 'Since' }] : []),
  ]

  return (
    <PageShell eyebrow={p.eyebrow} title={p.title} footerLink={{ href: '/contact/', label: p.ctaButton }}>
      <p className="max-w-2xl text-lg font-light leading-relaxed sm:text-xl" style={{ color: 'var(--body-text)' }}>{p.intro}</p>

      <div className={s.stats}>
        {stats.map(x => <div key={x.l} className={s.stat}><b>{x.n}</b><span className="t-eyebrow">{x.l}</span></div>)}
      </div>

      {cats.length > 1 && (
        <div className={s.filters} role="group" aria-label={id ? 'Filter kategori' : 'Filter by category'}>
          {['all', ...cats].map(k => (
            <button key={k} type="button" className={`chip chip-btn ${cat === k ? 'on' : ''}`} aria-pressed={cat === k} onClick={() => setCat(k)}>
              {k === 'all' ? p.filterAll : categoryLabel(k, locale)}
            </button>
          ))}
        </div>
      )}

      {shown.length === 0 ? <p className={s.empty}>{p.empty}</p> : (
        <div className={s.grid}>
          {shown.map(x => (
            <Link key={x.slug} href={`/portfolio/${x.slug}/`} className={s.card}>
              <div className={s.thumb}>
                <span className={s.badge}>{categoryLabel(x.category, locale)}</span>
                {x.pinned && <span className={s.pin}><Pin size={10} /> {id ? 'Disematkan' : 'Pinned'}</span>}
                {x.cover && /* eslint-disable-next-line @next/next/no-img-element */ <img src={x.cover} alt={x[locale].title} loading="lazy" />}
              </div>
              <div className={s.cbody}>
                <div className={s.cmeta}>
                  <span className="t-eyebrow">{x[locale].industry}</span>
                  <span className="t-eyebrow">{x.year}</span>
                </div>
                <h2 className={s.ctitle}>{x[locale].title}</h2>
                <p className={s.ctag}>{x[locale].tagline}</p>
                <div className={s.chips}>
                  {x.stack.slice(0, 4).map(t => <span key={t} className="chip">{t}</span>)}
                  {x.stack.length > 4 && <span className="chip">+{x.stack.length - 4}</span>}
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}

      <aside className="svc-cta mt-20">
        <div>
          <h2 className="text-[clamp(1.5rem,3vw,2.1rem)] font-light tracking-tight">{p.ctaTitle}</h2>
          <p className="mt-3 max-w-md text-sm leading-relaxed" style={{ color: 'var(--muted)' }}>{p.ctaText}</p>
        </div>
        <Link href="/contact/" className="btn btn-solid shrink-0">{p.ctaButton} <ArrowUpRight size={14} /></Link>
      </aside>
    </PageShell>
  )
}
