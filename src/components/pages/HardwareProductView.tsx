'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, ArrowRight, ArrowUpRight, Check } from 'lucide-react'
import { PageShell } from '@/components/ui/PageShell'
import { HwImage } from '@/components/ui/HwImage'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import { CATEGORIES, PRODUCTS, drawingImage, thumbImage, tx, viewerImages } from '@/lib/hardware'

function Head({ n, title }: { n: string; title: string }) {
  return (
    <div className="hw-head">
      <span className="t-eyebrow">{n}</span>
      <h2 className="t-display">{title}</h2>
    </div>
  )
}

export function HardwareProductView({ slug }: { slug: string }) {
  const { t, locale } = useLanguage()
  const h = t.hardware
  const p = PRODUCTS.find(x => x.slug === slug)!
  const imgs = useMemo(() => viewerImages(slug), [slug])
  const drawing = drawingImage(slug)
  const [view, setView] = useState(0)
  const [group, setGroup] = useState(0) // index, or -1 = all
  const [active, setActive] = useState('overview')
  const body = { color: 'var(--body-text)' }

  const hasLayout = !!(p.layout?.length || p.accessories?.length || imgs.length > 1 || drawing)
  const sections = [
    { id: 'overview', name: h.sections.overview },
    { id: 'features', name: h.sections.features },
    { id: 'specs', name: h.sections.specs },
    ...(p.standards?.length ? [{ id: 'standards', name: h.sections.standards }] : []),
    ...(hasLayout ? [{ id: 'layout', name: h.sections.layout }] : []),
    { id: 'certs', name: h.sections.certs },
  ]

  useEffect(() => {
    setView(0); setGroup(0)
  }, [slug])

  useEffect(() => {
    const els = sections.map(s => document.getElementById(s.id)).filter(Boolean) as HTMLElement[]
    const io = new IntersectionObserver(
      entries => { for (const e of entries) if (e.isIntersecting) setActive(e.target.id) },
      { rootMargin: '-30% 0px -60% 0px' },
    )
    els.forEach(el => io.observe(el))
    return () => io.disconnect()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug])

  const others = PRODUCTS.filter(x => x.slug !== slug)
  const idx = PRODUCTS.findIndex(x => x.slug === slug)
  const prev = PRODUCTS[(idx - 1 + PRODUCTS.length) % PRODUCTS.length]
  const next = PRODUCTS[(idx + 1) % PRODUCTS.length]
  const current = imgs[Math.min(view, Math.max(imgs.length - 1, 0))]
  const shown = group === -1 ? p.groups : [p.groups[group]]
  const front = imgs.find(i => i.key === 'front')
  const back = imgs.find(i => i.key === 'back')

  return (
    <PageShell eyebrow={`${h.eyebrow} · ${CATEGORIES[p.category][locale]}`} title={<span className="sr-only">{p.model}</span>}>
      {/* ── HERO PLATE ── */}
      <section className="hw-hero -mt-14 lg:-mt-20">
        <span className="hw-ghost" aria-hidden="true">{p.model}</span>
        <div className="hw-hero-grid">
          <div>
            <HwImage src={current?.src} alt={`${p.model}, ${current?.label[locale] ?? ''}`} label={h.noPhoto} className="hw-stage-lg" eager />
            {imgs.length > 1 && (
              <div className="mt-4 flex flex-wrap items-center gap-2" role="tablist" aria-label={h.views}>
                {imgs.map((im, i) => (
                  <button key={im.key} type="button" role="tab" aria-selected={i === view} className={`chip chip-btn ${i === view ? 'on' : ''}`} onClick={() => setView(i)}>{im.label[locale]}</button>
                ))}
              </div>
            )}
          </div>

          <div className="hw-hero-info">
            <p className="t-eyebrow">{CATEGORIES[p.category][locale]}</p>
            <p className="hw-title" aria-hidden="true">{p.model}</p>
            <p className="mt-3 text-lg font-light leading-snug tracking-tight">{p.name[locale]}</p>
            <p className="mt-4 text-[0.98rem] leading-[1.75]" style={{ color: 'var(--muted)' }}>{p.tagline[locale]}</p>

            <dl className="hw-readout">
              {p.stats.map(s => (
                <div key={s.label.en}>
                  <dt className="t-eyebrow">{s.label[locale]}</dt>
                  <dd>{s.value}</dd>
                </div>
              ))}
            </dl>

            <div className="mt-6 flex flex-wrap gap-2">
              {p.interfaces.map(s => <span key={s} className="chip">{s}</span>)}
            </div>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href={`/hardware/order/?product=${p.slug}`} className="btn btn-solid">{h.ask} <ArrowUpRight size={15} /></Link>
              <a href="#specs" className="btn">{h.sections.specs} <ArrowRight size={14} /></a>
            </div>
          </div>
        </div>
      </section>

      {/* ── SECTION STRIP ── */}
      <nav className="hw-strip" aria-label={h.jump}>
        {sections.map((s, i) => (
          <a key={s.id} href={`#${s.id}`} className={active === s.id ? 'on' : ''}>
            <span>{String(i + 1).padStart(2, '0')}</span>{s.name}
          </a>
        ))}
      </nav>

      <div className="grid grid-cols-1 gap-12 pt-16 lg:grid-cols-[200px_1fr] lg:gap-16">
        {/* floating previous / next / back (desktop) */}
        <aside className="hidden lg:block">
          <div className="sticky top-40">
            <nav aria-label="Products" className="arch-side" style={{ marginTop: 0, paddingTop: 0, borderTop: 0 }}>
              <Link href={`/hardware/${prev.slug}/`}>
                <span className="t-eyebrow flex items-center gap-2"><ArrowLeft size={12} /> {h.prev}</span>
                <span className="nm">{prev.model}</span>
              </Link>
              <Link href={`/hardware/${next.slug}/`}>
                <span className="t-eyebrow flex items-center gap-2">{h.next} <ArrowRight size={12} /></span>
                <span className="nm">{next.model}</span>
              </Link>
              <Link href="/hardware/" className="all">
                <ArrowLeft size={13} /><span className="t-eyebrow">{h.back}</span>
              </Link>
            </nav>
          </div>
        </aside>

        <div className="min-w-0 space-y-24">
        {/* overview */}
        <section id="overview" className="scroll-mt-32">
          <Head n="01" title={h.sections.overview} />
          <div className="grid gap-8 lg:grid-cols-[1.4fr_1fr] lg:gap-14">
            <p className="text-xl font-light leading-snug tracking-tight sm:text-2xl">{p.overview[0][locale]}</p>
            <div className="space-y-5 text-[1rem] leading-[1.8]" style={body}>
              {p.overview.slice(1).map((x, i) => <p key={i}>{x[locale]}</p>)}
            </div>
          </div>
        </section>

        {/* features */}
        <section id="features" className="scroll-mt-32">
          <Head n="02" title={h.sections.features} />
          <ul className="hw-feat m-0 list-none p-0">
            {p.features.map((f, i) => (
              <li key={f.title.en}>
                <span className="t-eyebrow">{String(i + 1).padStart(2, '0')}</span>
                <p className="mt-3 text-[1.05rem]">{f.title[locale]}</p>
                <p className="mt-2 text-[0.92rem] leading-[1.7]" style={{ color: 'var(--muted)' }}>{f.text[locale]}</p>
              </li>
            ))}
          </ul>
        </section>

        {/* specs, tabbed panel */}
        <section id="specs" className="scroll-mt-32">
          <Head n="03" title={h.sections.specs} />
          <div className="hw-specs">
            <div className="hw-spec-tabs" role="tablist" aria-orientation="vertical">
              {p.groups.map((g, i) => (
                <button key={g.label.en} type="button" role="tab" aria-selected={group === i} className={group === i ? 'on' : ''} onClick={() => setGroup(i)}>
                  <span>{String(i + 1).padStart(2, '0')}</span>{g.label[locale]}
                </button>
              ))}
              <button type="button" role="tab" aria-selected={group === -1} className={group === -1 ? 'on' : ''} onClick={() => setGroup(-1)}>
                <span>··</span>{h.all}
              </button>
            </div>
            <div className="hw-spec-body">
              {shown.map(g => (
                <div key={g.label.en} className="mb-8 last:mb-0">
                  {group === -1 && <p className="t-eyebrow mb-3">{g.label[locale]}</p>}
                  <dl className="m-0 border-t" style={{ borderColor: 'var(--line-strong)' }}>
                    {g.rows.map(r => (
                      <div key={r.k.en} className="spec-row">
                        <dt>{r.k[locale]}</dt>
                        <dd>{tx(r.v, locale)}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* standards */}
        {p.standards?.length ? (
          <section id="standards" className="scroll-mt-32">
            <Head n={String(sections.findIndex(s => s.id === 'standards') + 1).padStart(2, '0')} title={h.sections.standards} />
            <p className="max-w-2xl text-[1rem] leading-[1.8]" style={body}>{h.standardsNote.replace('{n}', String(p.standards.length))}</p>
            <div className="mt-6 flex flex-wrap gap-2">
              {p.standards.map(s => <span key={s} className="chip">{s}</span>)}
            </div>
          </section>
        ) : null}

        {/* ports & layout */}
        {hasLayout ? (
          <section id="layout" className="scroll-mt-32">
            <Head n={String(sections.findIndex(s => s.id === 'layout') + 1).padStart(2, '0')} title={h.sections.layout} />
            {(front || back) && (
              <div className="grid gap-5 sm:grid-cols-2">
                {[front, back].filter(Boolean).map(im => (
                  <figure key={im!.key} className="m-0">
                    <HwImage src={im!.src} alt={`${p.model}, ${im!.label[locale]}`} label={h.noPhoto} />
                    <figcaption className="t-eyebrow mt-3">{im!.label[locale]}</figcaption>
                  </figure>
                ))}
              </div>
            )}
            {p.layout?.length ? (
              <div className={`grid gap-4 ${p.layout.length > 1 ? 'md:grid-cols-2' : ''} ${front || back ? 'mt-8' : ''}`}>
                {p.layout.map(l => (
                  <div key={l.label.en} className="sys-layer">
                    <span className="t-eyebrow sys-label">{l.label[locale]}</span>
                    <div className="sys-nodes">
                      {l.items.map(it => <span key={it.en} className="sys-node">{it[locale]}</span>)}
                    </div>
                  </div>
                ))}
              </div>
            ) : null}
            {p.accessories?.length ? (
              <>
                <p className="t-eyebrow mt-8">{h.accessories}</p>
                <div className="mt-3 flex flex-wrap gap-2">{p.accessories.map(s => <span key={s} className="chip">{s}</span>)}</div>
              </>
            ) : null}
            {drawing && (
              <figure className="m-0 mt-8">
                <HwImage src={drawing.src} alt={`${p.model}, ${h.drawing}`} label={h.noPhoto} className="hw-stage-wide" />
                <figcaption className="t-eyebrow mt-3">{h.drawing}</figcaption>
              </figure>
            )}
          </section>
        ) : null}

        {/* certs */}
        <section id="certs" className="scroll-mt-32">
          <Head n={String(sections.length).padStart(2, '0')} title={h.sections.certs} />
          <ul className="hw-certs m-0 list-none p-0">
            {p.certs.map(c => (
              <li key={c}><Check size={14} />{c}</li>
            ))}
          </ul>
        </section>

        {/* more hardware */}
        <section aria-label={h.more}>
          <div className="mb-5 flex items-end justify-between border-b pb-4" style={{ borderColor: 'var(--line)' }}>
            <h2 className="t-display text-2xl sm:text-3xl">{h.more}</h2>
            <Link href="/hardware/" className="t-eyebrow inline-flex items-center gap-2 hover:text-white">{h.back} <ArrowRight size={13} /></Link>
          </div>
          <div className="hw-rail">
            {others.map(o => (
              <Link key={o.slug} href={`/hardware/${o.slug}/`} className="hw-mini-card">
                <HwImage src={thumbImage(o.slug)?.src} alt={o.model} label={h.noPhoto} />
                <span className="hw-model sm">{o.model}</span>
                <span className="t-eyebrow">{CATEGORIES[o.category][locale]}</span>
              </Link>
            ))}
          </div>
        </section>

        {/* previous / next */}
        <div className="grid gap-4 border-t pt-10 sm:grid-cols-2" style={{ borderColor: 'var(--line)' }}>
          <Link href={`/hardware/${prev.slug}/`} className="arch-pn">
            <span className="t-eyebrow flex items-center gap-2"><ArrowLeft size={13} /> {h.prev}</span>
            <span className="mt-2 block text-xl font-light tracking-tight">{prev.model}</span>
          </Link>
          <Link href={`/hardware/${next.slug}/`} className="arch-pn sm:text-right">
            <span className="t-eyebrow flex items-center gap-2 sm:justify-end">{h.next} <ArrowRight size={13} /></span>
            <span className="mt-2 block text-xl font-light tracking-tight">{next.model}</span>
          </Link>
        </div>
        <Link href="/hardware/" className="t-eyebrow inline-flex items-center gap-2 hover:text-white"><ArrowLeft size={13} /> {h.back}</Link>
        </div>
      </div>
    </PageShell>
  )
}
