'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react'
import { PageShell } from '@/components/ui/PageShell'
import { ShotGallery } from '@/components/ui/ShotGallery'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import { categoryLabel } from '@/components/pages/portfolio-labels'
import type { PortfolioMeta, PortfolioPageText, PortfolioProject } from '@/lib/portfolio'
import s from './portfolio.module.css'

function SectionHead({ n, title }: { n: number; title: string }) {
  return (
    <div className="mb-6 flex items-baseline gap-4 border-b pb-4" style={{ borderColor: 'var(--line)' }}>
      <span className="t-eyebrow">{String(n).padStart(2, '0')} /</span>
      <h2 className="t-display text-2xl sm:text-3xl">{title}</h2>
    </div>
  )
}

export function PortfolioProjectView({ p, prev, next, related, page }: { p: PortfolioProject; prev: PortfolioMeta; next: PortfolioMeta; related: PortfolioMeta[]; page: { en: PortfolioPageText; id: PortfolioPageText } }) {
  const { locale } = useLanguage()
  const c = p[locale]
  const pg = page[locale]
  const id = locale === 'id'
  const body = { color: 'var(--body-text)' }

  const copy = id
    ? { gallery: 'Tampilan proyek', overview: 'Gambaran umum', approach: 'Tantangan dan solusi', features: 'Fitur utama', results: 'Hasil', stack: 'Teknologi',
        client: 'Klien', year: 'Tahun', role: 'Peran', duration: 'Durasi', category: 'Bidang', visit: 'Lihat situs', all: 'Semua proyek', prev: 'Sebelumnya', next: 'Berikutnya', related: 'Proyek lain',
        challenge: 'Tantangan', solution: 'Solusi' }
    : { gallery: 'Project views', overview: 'Overview', approach: 'Challenge and solution', features: 'Key features', results: 'Results', stack: 'Technology',
        client: 'Client', year: 'Year', role: 'Role', duration: 'Duration', category: 'Discipline', visit: 'Visit site', all: 'All projects', prev: 'Previous', next: 'Next', related: 'More projects',
        challenge: 'Challenge', solution: 'Solution' }

  // sections that have content, in page order (drives the side index)
  const sections = [
    p.screenshots.length ? { id: 'gallery', label: copy.gallery } : null,
    c.overview?.length ? { id: 'overview', label: copy.overview } : null,
    c.challenge || c.solution ? { id: 'approach', label: copy.approach } : null,
    c.features?.length ? { id: 'features', label: copy.features } : null,
    c.results?.length ? { id: 'results', label: copy.results } : null,
    p.stack.length ? { id: 'stack', label: copy.stack } : null,
  ].filter(Boolean) as { id: string; label: string }[]
  const n = (key: string) => sections.findIndex(x => x.id === key) + 1

  const [active, setActive] = useState(sections[0]?.id ?? '')
  useEffect(() => {
    const els = sections.map(x => document.getElementById(x.id)).filter(Boolean) as HTMLElement[]
    const io = new IntersectionObserver(
      entries => { for (const e of entries) if (e.isIntersecting) setActive(e.target.id) },
      { rootMargin: '-35% 0px -55% 0px' },
    )
    els.forEach(el => io.observe(el))
    return () => io.disconnect()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p.slug])

  const meta: [string, string][] = ([
    [copy.client, p.client],
    [copy.category, categoryLabel(p.category, locale)],
    [copy.year, p.year],
    [copy.role, c.role],
    [copy.duration, c.duration],
  ] as [string, string][]).filter(([, v]) => v)

  return (
    <PageShell eyebrow={`${pg.eyebrow} · ${c.industry}`} title={c.title} footerLink={{ href: '/portfolio/', label: copy.all }}>
      <p className="max-w-2xl text-lg font-light leading-relaxed sm:text-xl" style={body}>{c.tagline}</p>

      <dl className={s.meta}>
        {meta.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
      </dl>
      {p.url && (
        <div className="mt-6"><a href={p.url} target="_blank" rel="noopener noreferrer" className="btn">{copy.visit} <ArrowUpRight size={14} /></a></div>
      )}

      <div className="mt-14 grid grid-cols-1 gap-12 lg:grid-cols-[200px_1fr] lg:gap-16">
        <aside className="hidden lg:block">
          <div className="sticky top-32">
            <nav aria-label="Sections">
              <ul className="m-0 list-none space-y-1 p-0">
                {sections.map((x, i) => (
                  <li key={x.id}><a href={`#${x.id}`} className={`arch-toc ${active === x.id ? 'on' : ''}`}><span>{String(i + 1).padStart(2, '0')}</span>{x.label}</a></li>
                ))}
              </ul>
            </nav>
            <nav aria-label="Projects" className="arch-side">
              <Link href={`/portfolio/${prev.slug}/`}><span className="t-eyebrow flex items-center gap-2"><ArrowLeft size={12} /> {copy.prev}</span><span className="nm">{prev[locale].title}</span></Link>
              <Link href={`/portfolio/${next.slug}/`}><span className="t-eyebrow flex items-center gap-2">{copy.next} <ArrowRight size={12} /></span><span className="nm">{next[locale].title}</span></Link>
              <Link href="/portfolio/" className="all"><ArrowLeft size={13} /><span className="t-eyebrow">{copy.all}</span></Link>
            </nav>
          </div>
        </aside>

        <div className="min-w-0 space-y-20">
          {p.screenshots.length > 0 && (
            <section id="gallery" className="scroll-mt-28">
              <SectionHead n={n('gallery')} title={copy.gallery} />
              <ShotGallery label={c.title} shots={p.screenshots.map(x => ({ src: x.src, caption: x[locale] || c.title }))} />
            </section>
          )}

          {c.overview?.length > 0 && (
            <section id="overview" className="scroll-mt-28">
              <SectionHead n={n('overview')} title={copy.overview} />
              <div className="space-y-5 text-[1.05rem] leading-[1.8]" style={body}>{c.overview.map((x, i) => <p key={i}>{x}</p>)}</div>
            </section>
          )}

          {(c.challenge || c.solution) && (
            <section id="approach" className="scroll-mt-28">
              <SectionHead n={n('approach')} title={copy.approach} />
              <div className={s.split}>
                {c.challenge && <div className={s.panel}><p className="t-eyebrow">{copy.challenge}</p><p className="mt-3 text-[0.98rem] leading-[1.8]" style={body}>{c.challenge}</p></div>}
                {c.solution && <div className={s.panel}><p className="t-eyebrow">{copy.solution}</p><p className="mt-3 text-[0.98rem] leading-[1.8]" style={body}>{c.solution}</p></div>}
              </div>
            </section>
          )}

          {c.features?.length > 0 && (
            <section id="features" className="scroll-mt-28">
              <SectionHead n={n('features')} title={copy.features} />
              <ul className="sv-grid">
                {c.features.map((f, i) => (
                  <li key={f.title} className="sv-item">
                    <span className="t-eyebrow">{String(i + 1).padStart(2, '0')}</span>
                    <h3 className="mt-2 text-[1.05rem] font-normal tracking-tight">{f.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed" style={{ color: 'var(--muted)' }}>{f.text}</p>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {c.results?.length > 0 && (
            <section id="results" className="scroll-mt-28">
              <SectionHead n={n('results')} title={copy.results} />
              <div className={s.results}>{c.results.map(r => <div key={r.label} className={s.res}><b>{r.value}</b><span>{r.label}</span></div>)}</div>
            </section>
          )}

          {p.stack.length > 0 && (
            <section id="stack" className="scroll-mt-28">
              <SectionHead n={n('stack')} title={copy.stack} />
              <div className="flex flex-wrap gap-2">{p.stack.map(t => <span key={t} className="chip">{t}</span>)}</div>
            </section>
          )}

          <aside className="svc-cta">
            <div>
              <h2 className="text-[clamp(1.5rem,3vw,2.1rem)] font-light tracking-tight">{pg.ctaTitle}</h2>
              <p className="mt-3 max-w-md text-sm leading-relaxed" style={{ color: 'var(--muted)' }}>{pg.ctaText}</p>
            </div>
            <Link href="/contact/" className="btn btn-solid shrink-0">{pg.ctaButton} <ArrowUpRight size={14} /></Link>
          </aside>

          {related.length > 0 && (
            <section>
              <p className="t-eyebrow">{copy.related}</p>
              <div className="mt-4 grid gap-4 sm:grid-cols-3">
                {related.map(r => (
                  <Link key={r.slug} href={`/portfolio/${r.slug}/`} className="arch-pn">
                    <span className="t-eyebrow">{categoryLabel(r.category, locale)}</span>
                    <span className="mt-2 block text-lg font-light tracking-tight">{r[locale].title}</span>
                    <span className="mt-2 block text-sm leading-relaxed" style={{ color: 'var(--muted)' }}>{r[locale].tagline}</span>
                  </Link>
                ))}
              </div>
            </section>
          )}

          <div className="grid gap-4 border-t pt-10 sm:grid-cols-2" style={{ borderColor: 'var(--line)' }}>
            <Link href={`/portfolio/${prev.slug}/`} className="arch-pn">
              <span className="t-eyebrow flex items-center gap-2"><ArrowLeft size={13} /> {copy.prev}</span>
              <span className="mt-2 block text-xl font-light tracking-tight">{prev[locale].title}</span>
            </Link>
            <Link href={`/portfolio/${next.slug}/`} className="arch-pn sm:text-right">
              <span className="t-eyebrow flex items-center gap-2 sm:justify-end">{copy.next} <ArrowRight size={13} /></span>
              <span className="mt-2 block text-xl font-light tracking-tight">{next[locale].title}</span>
            </Link>
          </div>
        </div>
      </div>
    </PageShell>
  )
}
