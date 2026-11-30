'use client'

import Link from 'next/link'
import { ArrowUpRight, Mail, MessageCircle } from 'lucide-react'
import { PageShell } from '@/components/ui/PageShell'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import { ABOUT, EXPERTISE_MAP, QUOTES } from '@/lib/about-content'
import { SmokeQuotes } from '@/components/ui/SmokeQuotes'

type Project = { slug: string; name: string; en: string; id: string }
type Service = { slug: string; en: string; id: string }

const line = { borderColor: 'var(--line)' } as const
const soft = { color: 'var(--body-text)' } as const

export function AboutView({ projects, services }: { projects: Project[]; services: Service[] }) {
  const { locale } = useLanguage()
  const a = ABOUT[locale]
  const svcName = (slug: string) => services.find(s => s.slug === slug)?.[locale] ?? slug

  return (
    <PageShell
      eyebrow={a.eyebrow}
      title={<>{a.title1}.<br /><span style={{ color: 'var(--faint)' }}>{a.title2}.</span></>}
    >
      <div className="space-y-28 lg:space-y-36">
        {/* 01 · Introduction */}
        <section className="grid gap-10 lg:grid-cols-[1fr_1fr] lg:gap-20">
          <p className="text-[clamp(1.25rem,2.4vw,1.75rem)] font-light leading-[1.5] tracking-tight">{a.intro}</p>
          <div className="space-y-8">
            <p className="border-l pl-5 text-[1.05rem] leading-[1.8]" style={{ ...soft, borderColor: 'var(--line-strong)' }}>{a.stands}</p>
            <div className="flex flex-wrap gap-3">
              <Link href="/contact/" className="btn btn-solid">{a.ctaPrimary} <ArrowUpRight size={14} /></Link>
              <Link href="/archive/" className="btn">{a.ctaSecondary}</Link>
            </div>
          </div>
        </section>

        {/* 02 · Who we are */}
        <Section no="01" label={a.nav.who} title={a.who.heading}>
          <div className="grid gap-12 lg:grid-cols-[1.1fr_0.9fr] lg:gap-16">
            <div className="space-y-6 text-[1.05rem] leading-[1.8]" style={soft}>
              {a.who.paras.map((p, i) => <p key={i}>{p}</p>)}
              <dl className="grid gap-px overflow-hidden rounded-2xl border sm:grid-cols-3" style={{ ...line, background: 'var(--line)' }}>
                {a.who.facts.map(f => (
                  <div key={f.k} className="p-5" style={{ background: 'var(--bg)' }}>
                    <dt className="t-eyebrow">{f.k}</dt>
                    <dd className="mt-2 text-sm text-[var(--fg)]">{f.v}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <LayerDiagram caption={a.layers.caption} items={a.layers.items} />
          </div>
        </Section>

        {/* 03 · Mission & vision */}
        <Section no="02" label={a.nav.mission}>
          <div className="grid gap-px overflow-hidden rounded-2xl border md:grid-cols-2" style={{ ...line, background: 'var(--line)' }}>
            {[[a.mission.missionLabel, a.mission.mission], [a.mission.visionLabel, a.mission.vision]].map(([k, v]) => (
              <div key={k} className="p-8 sm:p-10" style={{ background: 'var(--bg)' }}>
                <p className="t-eyebrow">{k}</p>
                <p className="mt-5 text-[clamp(1.1rem,1.8vw,1.35rem)] font-light leading-[1.65]">{v}</p>
              </div>
            ))}
          </div>
        </Section>

        {/* 04 · Expertise */}
        <Section no="03" label={a.nav.expertise} title={a.expertise.heading} lead={a.expertise.lead}>
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {EXPERTISE_MAP.map((e, i) => {
              const d = a.expertise.areas[e.key]
              return (
                <div key={e.key} className="flex flex-col rounded-2xl border p-6" style={line}>
                  <span className="t-eyebrow tabular-nums">{String(i + 1).padStart(2, '0')}</span>
                  <h3 className="mt-4 text-lg font-medium leading-snug">{d.name}</h3>
                  <p className="mt-3 text-sm leading-[1.7]" style={soft}>{d.text}</p>
                  <ul className="mt-auto flex flex-wrap gap-2 pt-5">
                    {e.services.map(s => (
                      <li key={s}>
                        <Link href={`/services/${s}/`} className="t-eyebrow inline-block rounded-full border px-3 py-1.5 transition-colors hover:bg-white hover:text-black" style={line}>{svcName(s)}</Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )
            })}
          </div>
          <div className="mt-8"><Link href="/services/" className="btn">{a.expertise.more} <ArrowUpRight size={14} /></Link></div>
        </Section>

        {/* 05 · Philosophy */}
        <Section no="04" label={a.nav.philosophy} title={a.philosophy.heading} lead={a.philosophy.lead}>
          <ol className="divide-y border-y" style={line}>
            {a.philosophy.items.map((p, i) => (
              <li key={p.name} className="grid gap-3 py-7 md:grid-cols-[4rem_1fr_1.4fr] md:gap-8">
                <span className="t-eyebrow tabular-nums">{String(i + 1).padStart(2, '0')}</span>
                <h3 className="text-xl font-light tracking-tight">{p.name}</h3>
                <p className="leading-[1.75]" style={soft}>{p.text}</p>
              </li>
            ))}
          </ol>
        </Section>

        {/* 06 · Track record */}
        <Section no="05" label={a.nav.record} title={a.record.heading} lead={a.record.lead}>
          <p className="t-eyebrow mb-5">{a.record.projectsLabel} · {projects.length}</p>
          <ul className="grid gap-px overflow-hidden rounded-2xl border sm:grid-cols-2 lg:grid-cols-3" style={{ ...line, background: 'var(--line)' }}>
            {projects.map(p => (
              <li key={p.slug} style={{ background: 'var(--bg)' }}>
                <Link href={`/archive/${p.slug}/`} className="group flex h-full items-start justify-between gap-3 p-5 transition-colors hover:bg-white hover:text-black">
                  <span>
                    <span className="block font-medium leading-snug">{p.name}</span>
                    <span className="mt-1 block text-xs opacity-60">{p[locale]}</span>
                  </span>
                  <ArrowUpRight size={15} className="mt-0.5 shrink-0 opacity-50 transition-opacity group-hover:opacity-100" />
                </Link>
              </li>
            ))}
            {Array.from({ length: (3 - (projects.length % 3)) % 3 }).map((_, i) => (
              <li key={`f3-${i}`} aria-hidden className="hidden lg:block" style={{ background: 'var(--bg)' }} />
            ))}
            {projects.length % 2 === 1 && <li aria-hidden className="hidden sm:block lg:hidden" style={{ background: 'var(--bg)' }} />}
          </ul>
          <p className="mt-6 max-w-3xl text-sm leading-[1.7]" style={soft}>{a.record.countLine(projects.length)}</p>
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
            <Link href="/archive/" className="btn">{a.record.allProjects} <ArrowUpRight size={14} /></Link>
            <span className="text-xs" style={{ color: 'var(--faint)' }}>{a.record.note}</span>
          </div>
        </Section>

        {/* 08 · Closing */}
        <section className="border-t pt-20 text-center" style={line}>
          <SmokeQuotes quotes={QUOTES} />
          <div className="mt-12 flex flex-wrap justify-center gap-3">
            <Link href="/contact/" className="btn btn-solid">{a.closing.cta} <ArrowUpRight size={14} /></Link>
            <a href="mailto:support@torchengineer.com" className="btn"><Mail size={14} /> {a.closing.email}</a>
            <a href="https://wa.me/6285121661116" target="_blank" rel="noopener noreferrer" className="btn"><MessageCircle size={14} /> {a.closing.whatsapp}</a>
          </div>
        </section>
      </div>
    </PageShell>
  )
}

function Section({ no, label, title, lead, children }: { no: string; label: string; title?: string; lead?: string; children: React.ReactNode }) {
  return (
    <section>
      <div className="mb-10 flex items-center gap-4">
        <span className="t-eyebrow tabular-nums">{no}</span>
        <span className="h-px w-10" style={{ background: 'var(--line-strong)' }} />
        <span className="t-eyebrow">{label}</span>
      </div>
      {title && <h2 className="max-w-3xl text-[clamp(1.8rem,4vw,3rem)] font-light leading-[1.15] tracking-tight">{title}</h2>}
      {lead && <p className="mt-4 max-w-2xl text-[1.05rem] leading-[1.75]" style={soft}>{lead}</p>}
      <div className={title || lead ? 'mt-12' : ''}>{children}</div>
    </section>
  )
}

/** Blueprint-style stacked plates: one per layer of the stack, bottom (network) to top (automation & AI). */
function LayerDiagram({ caption, items }: { caption: string; items: string[] }) {
  const step = 44, top = 14, n = items.length
  return (
    <figure className="lg:sticky lg:top-32 lg:self-start">
      <svg viewBox={`0 0 500 ${top + step * (n - 1) + 80}`} className="w-full" role="img" aria-label={caption}>
        {items.map((label, i) => {
          const y = top + (n - 1 - i) * step            // i = 0 is the bottom plate
          const fy = y + 0
          return (
            <g key={label}>
              <polygon points={`10,${fy + 26} 120,${fy} 230,${fy + 26} 120,${fy + 52}`} fill="var(--bg)" stroke="var(--fg)" strokeWidth="1.1" strokeLinejoin="round" />
              <polygon points={`120,${fy + 52} 230,${fy + 26} 230,${fy + 34} 120,${fy + 60}`} fill="none" stroke="var(--fg)" strokeWidth="1" opacity="0.5" />
              <polygon points={`10,${fy + 26} 120,${fy + 52} 120,${fy + 60} 10,${fy + 34}`} fill="none" stroke="var(--fg)" strokeWidth="1" opacity="0.5" />
              <line x1="230" y1={fy + 26} x2="262" y2={fy + 26} stroke="var(--fg)" strokeWidth="0.8" strokeDasharray="3 3" opacity="0.6" />
              <circle cx="262" cy={fy + 26} r="2.2" fill="var(--fg)" />
              <text x="272" y={fy + 30} fill="var(--fg)" fontSize="11.5" fontFamily="var(--font-mono)">{label}</text>
            </g>
          )
        })}
      </svg>
      <figcaption className="t-eyebrow mt-4 text-center">{caption}</figcaption>
    </figure>
  )
}
