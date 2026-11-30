'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { ArrowUpRight, Search } from 'lucide-react'
import { PageShell } from '@/components/ui/PageShell'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import type { ProjectMeta } from '@/lib/archive'
import type { ServiceMeta } from '@/lib/services'
import type { ArticleMeta } from '@/lib/articles'
import { PRODUCTS as HARDWARE } from '@/lib/hardware'

const EMAIL = 'support@torchengineer.com'

/* ───────────────────────── Privacy: a policy "dossier" ─────────────────────────
   At-a-glance tiles, a sticky scroll-spy index, numbered clauses, a closing contact card. */
export function PrivacyView() {
  const { t } = useLanguage()
  const l = t.legal
  const [on, setOn] = useState(0)

  useEffect(() => {
    const els = l.sections.map((_, i) => document.getElementById(`clause-${i}`)).filter(Boolean) as HTMLElement[]
    if (!('IntersectionObserver' in window)) return
    const io = new IntersectionObserver(
      entries => {
        const seen = entries.filter(e => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0]
        if (seen) setOn(Number(seen.target.id.replace('clause-', '')))
      },
      { rootMargin: '-20% 0px -65% 0px' },
    )
    els.forEach(el => io.observe(el))
    return () => io.disconnect()
  }, [l.sections])

  return (
    <PageShell eyebrow={l.privacy} title={l.privacy}>
      <div className="pv-lead">
        <p className="max-w-xl text-lg font-light leading-relaxed sm:text-xl" style={{ color: 'var(--body-text)' }}>{l.privacyIntro}</p>
        <p className="t-eyebrow pv-stamp">{l.updated}</p>
      </div>

      <div className="pv-glance" role="list">
        {l.glance.map(g => (
          <div key={g.k} role="listitem" className="hw-stat">
            <p className="t-eyebrow">{g.k}</p>
            <p className="v">{g.v}</p>
            <p className="mt-2 text-[.82rem] leading-relaxed" style={{ color: 'var(--muted)' }}>{g.d}</p>
          </div>
        ))}
      </div>

      <div className="pv-body">
        <nav aria-label={l.onThisPage} className="pv-toc">
          <p className="t-eyebrow mb-3 hidden lg:block">{l.onThisPage}</p>
          <ol>
            {l.sections.map((s, i) => (
              <li key={i}>
                <a href={`#clause-${i}`} className={`arch-toc ${on === i ? 'on' : ''}`} aria-current={on === i ? 'true' : undefined}>
                  <span>{String(i + 1).padStart(2, '0')}</span>{s.h}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <div>
          {l.sections.map((s, i) => (
            <section key={i} id={`clause-${i}`} className="pv-clause scroll-mt-24" aria-labelledby={`clause-h-${i}`}>
              <span className="pv-num" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
              <div>
                <h2 id={`clause-h-${i}`} className="text-[clamp(1.35rem,2.6vw,1.8rem)] font-light tracking-tight">{s.h}</h2>
                {s.p.length > 1 ? (
                  <ul className="svc-list mt-5">
                    {s.p.map((x, k) => (
                      <li key={k}><p className="text-[.98rem] leading-[1.75]" style={{ color: 'var(--body-text-soft)' }}>{x}</p></li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-4 max-w-[62ch] text-[.98rem] leading-[1.8]" style={{ color: 'var(--body-text-soft)' }}>{s.p[0]}</p>
                )}
              </div>
            </section>
          ))}

          <aside className="svc-cta mt-14">
            <div>
              <h2 className="text-[clamp(1.4rem,2.8vw,1.9rem)] font-light tracking-tight">{l.questionsTitle}</h2>
              <p className="mt-3 max-w-md text-sm leading-relaxed" style={{ color: 'var(--muted)' }}>{l.questionsText}</p>
            </div>
            <a href={`mailto:${EMAIL}`} className="btn btn-solid shrink-0">{EMAIL} <ArrowUpRight size={14} /></a>
          </aside>
        </div>
      </div>
    </PageShell>
  )
}

/* ───────────────────────── Sitemap: a searchable site index ─────────────────────────
   Live filter, group chips, large page tiles, then dense indexed lists with the real path in mono. */
type Entry = { href: string; label: string }
type Group = { key: string; title: string; links: Entry[]; tiles?: boolean }

export function SitemapView({ services, articles, projects }: { services: ServiceMeta[]; articles: ArticleMeta[]; projects: ProjectMeta[] }) {
  const { t, locale } = useLanguage()
  const l = t.legal
  const [q, setQ] = useState('')
  const [only, setOnly] = useState('all')

  const groups: Group[] = useMemo(() => [
    {
      key: 'pages', title: l.pages, tiles: true,
      links: [
        { href: '/', label: t.nav.home },
        { href: '/about/', label: t.nav.about },
        { href: '/services/', label: t.nav.services },
        { href: '/portfolio/', label: t.nav.portfolio },
        { href: '/archive/', label: t.nav.archive },
        { href: '/hardware/', label: t.nav.hardware },
        { href: '/articles/', label: t.nav.articles },
        { href: '/contact/', label: t.nav.contact },
        { href: '/privacy/', label: l.privacy },
      ],
    },
    { key: 'services', title: t.nav.services, links: services.map(v => ({ href: `/services/${v.slug}/`, label: v[locale].name })) },
    { key: 'articles', title: l.articlesLabel, links: articles.map(a => ({ href: `/articles/${a.slug}/`, label: a[locale].title })) },
    { key: 'projects', title: l.projectsLabel, links: projects.map(p => ({ href: `/archive/${p.slug}/`, label: p.name })) },
    { key: 'hardware', title: l.hardwareLabel, links: HARDWARE.map(h => ({ href: `/hardware/${h.slug}/`, label: h.model })) },
  ], [t, l, locale, services, articles, projects])

  const needle = q.trim().toLowerCase()
  const shown = groups
    .filter(g => only === 'all' || g.key === only)
    .map(g => ({ ...g, links: needle ? g.links.filter(x => x.label.toLowerCase().includes(needle) || x.href.includes(needle)) : g.links }))
    .filter(g => g.links.length)
  const total = groups.reduce((n, g) => n + g.links.length, 0)

  return (
    <PageShell eyebrow={l.sitemap} title={l.sitemap}>
      <div className="sm-top">
        <p className="max-w-xl text-lg font-light leading-relaxed sm:text-xl" style={{ color: 'var(--body-text)' }}>{l.sitemapIntro}</p>
        <p className="sm-total" aria-hidden="true"><span>{total}</span><em className="t-eyebrow">{l.links}</em></p>
      </div>

      <div className="sm-find mt-10">
        <Search size={16} aria-hidden="true" style={{ color: 'var(--muted)' }} />
        <input
          type="search" value={q} onChange={e => setQ(e.target.value)}
          placeholder={l.find} aria-label={l.find} autoComplete="off" className="field sm-input"
        />
      </div>

      <div className="svc-jump mt-5" role="group" aria-label={l.sitemap}>
        {[{ key: 'all', title: l.all, n: total }, ...groups.map(g => ({ key: g.key, title: g.title, n: g.links.length }))].map(c => (
          <button key={c.key} type="button" aria-pressed={only === c.key} onClick={() => setOnly(c.key)} className={`chip chip-btn ${only === c.key ? 'on' : ''}`}>
            {c.title} · {c.n}
          </button>
        ))}
      </div>

      <div className="mt-14 space-y-16 lg:mt-20 lg:space-y-24" aria-live="polite">
        {shown.length === 0 && <p style={{ color: 'var(--muted)' }}>{l.noResults}</p>}
        {shown.map(g => (
          <section key={g.key} aria-labelledby={`sm-${g.key}`}>
            <header className="sm-head">
              <h2 id={`sm-${g.key}`} className="text-[clamp(1.5rem,3.2vw,2.2rem)] font-light tracking-tight">{g.title}</h2>
              <span className="t-eyebrow">{String(g.links.length).padStart(2, '0')} {l.links}</span>
            </header>

            {g.tiles ? (
              <div className="sm-tiles">
                {g.links.map((x, i) => (
                  <Link key={x.href} href={x.href} className="sm-tile">
                    <span className="t-eyebrow">{String(i + 1).padStart(2, '0')}</span>
                    <span className="lbl">{x.label}</span>
                    <span className="sm-path">{x.href}</span>
                    <ArrowUpRight size={16} className="arr" aria-hidden="true" />
                  </Link>
                ))}
              </div>
            ) : (
              <ul className="sm-list">
                {g.links.map((x, i) => (
                  <li key={x.href}>
                    <Link href={x.href} className="sm-row">
                      <span className="idx">{String(i + 1).padStart(2, '0')}</span>
                      <span className="sm-lbl">{x.label}</span>
                      <ArrowUpRight size={14} className="arr" aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>
    </PageShell>
  )
}
