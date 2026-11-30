'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, ArrowRight, ArrowUpRight, Plus } from 'lucide-react'
import { PageShell } from '@/components/ui/PageShell'
import { ServiceTechMap } from '@/components/ui/ServiceTechMap'
import { GROUPS } from '@/components/pages/ServicesView'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import type { Service, ServiceMeta } from '@/lib/services'

const IDS = ['how', 'overview', 'deliver', 'fit', 'engage', 'faq'] as const

function SectionHead({ n, title }: { n: number; title: string }) {
  return (
    <div className="mb-6 flex items-baseline gap-4 border-b pb-4" style={{ borderColor: 'var(--line)' }}>
      <span className="t-eyebrow">{String(n).padStart(2, '0')} /</span>
      <h2 className="t-display text-2xl sm:text-3xl">{title}</h2>
    </div>
  )
}

export function ServiceView({ s, prev, next, related }: { s: Service; prev: ServiceMeta; next: ServiceMeta; related: ServiceMeta[] }) {
  const { t, locale } = useLanguage()
  const c = s[locale]
  const id = locale === 'id'
  const [active, setActive] = useState<string>(IDS[0])
  const group = GROUPS.find(g => g.key === s.group)

  const copy = id
    ? {
        sections: ['Peta teknologi', 'Gambaran umum', 'Yang Anda terima', 'Cocok untuk siapa', 'Cara bekerja sama', 'Pertanyaan umum'],
        audience: 'Cocok untuk', cases: 'Contoh kasus', all: 'Semua layanan', prev: 'Sebelumnya', next: 'Berikutnya',
        related: 'Layanan terkait', ctaTitle: 'Punya kebutuhan di bidang ini?', ctaText: 'Ceritakan situasinya. Kami bantu menentukan langkah pertama yang paling masuk akal, tanpa kewajiban.',
        cta: 'Mulai percakapan', note: 'Ilustrasi memakai data simulasi.',
      }
    : {
        sections: ['Technology map', 'Overview', 'What you get', 'Who it is for', 'Ways to work together', 'Common questions'],
        audience: 'A good fit for', cases: 'Typical scenarios', all: 'All services', prev: 'Previous', next: 'Next',
        related: 'Related services', ctaTitle: 'Have a need in this area?', ctaText: 'Describe the situation. We will help you pick the most sensible first step, with no obligation.',
        cta: 'Start a conversation', note: 'The illustration uses simulated data.',
      }

  useEffect(() => {
    const els = IDS.map(x => document.getElementById(x)).filter(Boolean) as HTMLElement[]
    const io = new IntersectionObserver(
      entries => { for (const e of entries) if (e.isIntersecting) setActive(e.target.id) },
      { rootMargin: '-35% 0px -55% 0px' },
    )
    els.forEach(el => io.observe(el))
    return () => io.disconnect()
  }, [])

  const body = { color: 'var(--body-text)' }
  const eyebrow = `${t.services.eyebrow}${group ? ` · ${group.name[locale]}` : ''}`

  return (
    <PageShell eyebrow={eyebrow} title={c.name} footerLink={{ href: '/services/', label: copy.all }}>
      <p className="max-w-2xl text-lg font-light leading-relaxed sm:text-xl" style={body}>{c.tagline}</p>

      <div className="mt-14 grid grid-cols-1 gap-12 lg:grid-cols-[200px_1fr] lg:gap-16">
        {/* section index */}
        <aside className="hidden lg:block">
          <div className="sticky top-32">
            <nav aria-label="Sections">
              <ul className="m-0 list-none space-y-1 p-0">
                {IDS.map((x, i) => (
                  <li key={x}>
                    <a href={`#${x}`} className={`arch-toc ${active === x ? 'on' : ''}`}>
                      <span>{String(i + 1).padStart(2, '0')}</span>{copy.sections[i]}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
            <nav aria-label="Services" className="arch-side">
              <Link href={`/services/${prev.slug}/`}>
                <span className="t-eyebrow flex items-center gap-2"><ArrowLeft size={12} /> {copy.prev}</span>
                <span className="nm">{prev[locale].name}</span>
              </Link>
              <Link href={`/services/${next.slug}/`}>
                <span className="t-eyebrow flex items-center gap-2">{copy.next} <ArrowRight size={12} /></span>
                <span className="nm">{next[locale].name}</span>
              </Link>
              <Link href="/services/" className="all">
                <ArrowLeft size={13} /><span className="t-eyebrow">{copy.all}</span>
              </Link>
            </nav>
          </div>
        </aside>

        <div className="min-w-0 space-y-20">
          {/* 01 · animated illustration + process */}
          <section id="how" className="scroll-mt-28">
            <SectionHead n={1} title={copy.sections[0]} />
            <ServiceTechMap slug={s.slug} name={c.name} steps={c.process} locale={locale} />
          </section>

          {/* 02 */}
          <section id="overview" className="scroll-mt-28">
            <SectionHead n={2} title={copy.sections[1]} />
            <div className="space-y-5 text-[1.05rem] leading-[1.8]" style={body}>
              {c.overview.map((x, i) => <p key={i}>{x}</p>)}
            </div>
          </section>

          {/* 03 */}
          <section id="deliver" className="scroll-mt-28">
            <SectionHead n={3} title={copy.sections[2]} />
            <ul className="sv-grid">
              {c.deliverables.map((d, i) => (
                <li key={d.title} className="sv-item">
                  <span className="t-eyebrow">{String(i + 1).padStart(2, '0')}</span>
                  <h3 className="mt-2 text-[1.05rem] font-normal tracking-tight">{d.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed" style={{ color: 'var(--muted)' }}>{d.text}</p>
                </li>
              ))}
            </ul>
          </section>

          {/* 04 */}
          <section id="fit" className="scroll-mt-28">
            <SectionHead n={4} title={copy.sections[3]} />
            <p className="t-eyebrow">{copy.audience}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {c.audience.map(a => <span key={a} className="chip">{a}</span>)}
            </div>
            <p className="t-eyebrow mt-10">{copy.cases}</p>
            <ul className="m-0 mt-3 list-none p-0">
              {c.useCases.map((u, i) => (
                <li key={u} className="flex gap-4 border-b py-3 text-[0.98rem]" style={{ borderColor: 'var(--line)', ...body }}>
                  <span className="t-eyebrow pt-1">{String(i + 1).padStart(2, '0')}</span>{u}
                </li>
              ))}
            </ul>
          </section>

          {/* 05 */}
          <section id="engage" className="scroll-mt-28">
            <SectionHead n={5} title={copy.sections[4]} />
            <div className="grid gap-4 md:grid-cols-3">
              {c.engagement.map(e => (
                <div key={e.title} className="sv-card">
                  <h3 className="text-lg font-light tracking-tight">{e.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed" style={{ color: 'var(--muted)' }}>{e.text}</p>
                </div>
              ))}
            </div>
          </section>

          {/* 06 */}
          <section id="faq" className="scroll-mt-28">
            <SectionHead n={6} title={copy.sections[5]} />
            <div className="border-t" style={{ borderColor: 'var(--line)' }}>
              {c.faq.map(f => (
                <details key={f.q} className="sv-faq">
                  <summary>
                    <span>{f.q}</span>
                    <Plus size={16} strokeWidth={1.5} aria-hidden="true" />
                  </summary>
                  <p className="text-sm leading-[1.8]" style={body}>{f.a}</p>
                </details>
              ))}
            </div>
          </section>

          {/* CTA */}
          <aside className="svc-cta">
            <div>
              <h2 className="text-[clamp(1.5rem,3vw,2.1rem)] font-light tracking-tight">{copy.ctaTitle}</h2>
              <p className="mt-3 max-w-md text-sm leading-relaxed" style={{ color: 'var(--muted)' }}>{copy.ctaText}</p>
            </div>
            <Link href="/contact/" className="btn btn-solid shrink-0">{copy.cta} <ArrowUpRight size={14} /></Link>
          </aside>

          {/* related */}
          <section>
            <p className="t-eyebrow">{copy.related}</p>
            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              {related.map(r => (
                <Link key={r.slug} href={`/services/${r.slug}/`} className="arch-pn">
                  <span className="block text-lg font-light tracking-tight">{r[locale].name}</span>
                  <span className="mt-2 block text-sm leading-relaxed" style={{ color: 'var(--muted)' }}>{r[locale].tagline}</span>
                </Link>
              ))}
            </div>
          </section>

          {/* prev / next */}
          <div className="grid gap-4 border-t pt-10 sm:grid-cols-2" style={{ borderColor: 'var(--line)' }}>
            <Link href={`/services/${prev.slug}/`} className="arch-pn">
              <span className="t-eyebrow flex items-center gap-2"><ArrowLeft size={13} /> {copy.prev}</span>
              <span className="mt-2 block text-xl font-light tracking-tight">{prev[locale].name}</span>
            </Link>
            <Link href={`/services/${next.slug}/`} className="arch-pn sm:text-right">
              <span className="t-eyebrow flex items-center gap-2 sm:justify-end">{copy.next} <ArrowRight size={13} /></span>
              <span className="mt-2 block text-xl font-light tracking-tight">{next[locale].name}</span>
            </Link>
          </div>
        </div>
      </div>
    </PageShell>
  )
}
