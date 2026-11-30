'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, ArrowRight, ArrowUpRight, Lock } from 'lucide-react'
import { PageShell } from '@/components/ui/PageShell'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import { IvssFlow } from '@/components/ui/IvssFlow'
import { AiAutomationFlow } from '@/components/ui/AiAutomationFlow'
import { MechanismFlow, type MechanismVariant } from '@/components/ui/MechanismFlow'
import type { Project, ProjectMeta } from '@/lib/archive'

const IDS = ['overview', 'concept', 'structure', 'approach', 'confidentiality'] as const

function isMechanismVariant(value: string | undefined): value is MechanismVariant {
  return value === 'signaldesk' || value === 'flowpilot' || value === 'fleetpulse' || value === 'carepath' || value === 'gridsense' || value === 'intelgraph' || value === 'dataflow'
}

function SectionHead({ n, title }: { n: number; title: string }) {
  return (
    <div className="mb-6 flex items-baseline gap-4 border-b pb-4" style={{ borderColor: 'var(--line)' }}>
      <span className="t-eyebrow">{String(n).padStart(2, '0')} /</span>
      <h2 className="t-display text-2xl sm:text-3xl">{title}</h2>
    </div>
  )
}

export function ProjectView({ p, prev, next }: { p: Project; prev: ProjectMeta; next: ProjectMeta }) {
  const { t, locale } = useLanguage()
  const a = t.archive
  const c = p[locale]
  const [active, setActive] = useState<string>(IDS[0])

  useEffect(() => {
    const els = IDS.map(id => document.getElementById(id)).filter(Boolean) as HTMLElement[]
    const io = new IntersectionObserver(
      entries => { for (const e of entries) if (e.isIntersecting) setActive(e.target.id) },
      { rootMargin: '-35% 0px -55% 0px' },
    )
    els.forEach(el => io.observe(el))
    return () => io.disconnect()
  }, [])

  const names = [a.sections.overview, a.sections.concept, a.sections.structure, a.sections.approach, a.sections.confidentiality]
  const body = { color: 'var(--body-text)' }

  return (
    <PageShell eyebrow={`${a.eyebrow} · ${c.category}`} title={p.name}>
      {/* confidentiality statement (top) */}
      <aside className="mb-14 flex gap-4 rounded-xl border p-5 sm:p-6" style={{ borderColor: 'var(--line-strong)', background: 'rgba(var(--ink),.03)' }}>
        <Lock size={16} className="mt-1 shrink-0" style={{ color: 'var(--muted)' }} />
        <div>
          <p className="t-eyebrow">{a.noticeLabel}</p>
          <p className="mt-2 text-sm leading-[1.75]" style={body}>{a.notice}</p>
        </div>
      </aside>

      <div className="grid grid-cols-1 gap-12 lg:grid-cols-[200px_1fr] lg:gap-16">
        {/* section index */}
        <aside className="hidden lg:block">
          <div className="sticky top-32">
            <nav aria-label="Sections">
              <ul className="m-0 list-none space-y-1 p-0">
                {IDS.map((id, i) => (
                  <li key={id}>
                    <a href={`#${id}`} className={`arch-toc ${active === id ? 'on' : ''}`}>
                      <span>{String(i + 1).padStart(2, '0')}</span>{names[i]}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
            <nav aria-label="Projects" className="arch-side">
              <Link href={`/archive/${prev.slug}/`}>
                <span className="t-eyebrow flex items-center gap-2"><ArrowLeft size={12} /> {a.prev}</span>
                <span className="nm">{prev.name}</span>
              </Link>
              <Link href={`/archive/${next.slug}/`}>
                <span className="t-eyebrow flex items-center gap-2">{a.next} <ArrowRight size={12} /></span>
                <span className="nm">{next.name}</span>
              </Link>
              <Link href="/archive/" className="all">
                <ArrowLeft size={13} /><span className="t-eyebrow">{a.back}</span>
              </Link>
            </nav>
          </div>
        </aside>

        <div className="min-w-0 space-y-20">
          {/* 01 */}
          <section id="overview" className="scroll-mt-28">
            <SectionHead n={1} title={a.sections.overview} />
            <div className="space-y-5 text-[1.05rem] leading-[1.8]" style={body}>
              {c.overview.map((x, i) => <p key={i}>{x}</p>)}
            </div>
          </section>

          {/* 02 */}
          <section id="concept" className="scroll-mt-28">
            <SectionHead n={2} title={a.sections.concept} />
            <p className="text-xl font-light leading-snug tracking-tight sm:text-2xl">{c.concept.vision}</p>
            <p className="t-eyebrow mt-10">{a.problems}</p>
            <ul className="m-0 mt-3 list-none p-0">
              {c.concept.problems.map((x, i) => (
                <li key={i} className="flex gap-4 border-b py-3 text-[0.98rem]" style={{ borderColor: 'var(--line)', ...body }}>
                  <span className="t-eyebrow pt-1">{String(i + 1).padStart(2, '0')}</span>{x}
                </li>
              ))}
            </ul>
            <p className="mt-8 text-[1.05rem] leading-[1.8]" style={body}>{c.concept.approach}</p>
          </section>

          {/* 03 */}
          <section id="structure" className="scroll-mt-28">
            <SectionHead n={3} title={a.sections.structure} />
            {p.illustration === 'ivss' && c.structure.flow && (
              <div className="mb-10"><IvssFlow steps={c.structure.flow} /></div>
            )}
            {p.illustration === 'ai-automation' && c.structure.flow && (
              <div className="mb-10"><AiAutomationFlow steps={c.structure.flow} /></div>
            )}
            {isMechanismVariant(p.illustration) && c.structure.flow && (
              <div className="mb-10"><MechanismFlow variant={p.illustration} steps={c.structure.flow} locale={locale} /></div>
            )}
            <div className="sys">
              {c.structure.layers.map((l, i) => (
                <div key={l.label}>
                  {i > 0 && <div className="sys-link" aria-hidden="true" />}
                  <div className="sys-layer">
                    <span className="t-eyebrow sys-label">{l.label}</span>
                    <div className="sys-nodes">
                      {l.items.map(it => <span key={it} className="sys-node">{it}</span>)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <p className="t-eyebrow mt-5">{c.structure.caption}</p>
          </section>

          {/* 04 */}
          <section id="approach" className="scroll-mt-28">
            <SectionHead n={4} title={a.sections.approach} />
            <p className="text-[1.05rem] leading-[1.8]" style={body}>{c.approach.intro}</p>
            <p className="t-eyebrow mt-8">{a.principles}</p>
            <ul className="m-0 mt-3 list-none p-0">
              {c.approach.principles.map(x => (
                <li key={x} className="flex gap-3 border-b py-3 text-[0.98rem]" style={{ borderColor: 'var(--line)', ...body }}>
                  <span style={{ color: 'var(--faint)' }}>·</span>{x}
                </li>
              ))}
            </ul>
            <p className="t-eyebrow mt-8">{a.stack}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {c.approach.stack.map(s => <span key={s} className="chip">{s}</span>)}
            </div>
          </section>

          {/* 05 */}
          <section id="confidentiality" className="scroll-mt-28">
            <SectionHead n={5} title={a.sections.confidentiality} />
            <p className="text-[1.05rem] leading-[1.8]" style={body}>{a.confidentialityBody}</p>
            <Link href="/contact/" className="btn mt-8">{a.ask} <ArrowUpRight size={15} /></Link>
          </section>

          {/* prev / next */}
          <div className="grid gap-4 border-t pt-10 sm:grid-cols-2" style={{ borderColor: 'var(--line)' }}>
            <Link href={`/archive/${prev.slug}/`} className="arch-pn">
              <span className="t-eyebrow flex items-center gap-2"><ArrowLeft size={13} /> {a.prev}</span>
              <span className="mt-2 block text-xl font-light tracking-tight">{prev.name}</span>
            </Link>
            <Link href={`/archive/${next.slug}/`} className="arch-pn sm:text-right">
              <span className="t-eyebrow flex items-center gap-2 sm:justify-end">{a.next} <ArrowRight size={13} /></span>
              <span className="mt-2 block text-xl font-light tracking-tight">{next.name}</span>
            </Link>
          </div>
          <Link href="/archive/" className="t-eyebrow inline-flex items-center gap-2 hover:text-white"><ArrowLeft size={13} /> {a.back}</Link>
        </div>
      </div>
    </PageShell>
  )
}
