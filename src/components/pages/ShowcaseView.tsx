'use client'

import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { ArrowUpRight, Globe, Instagram, Pin } from 'lucide-react'
import { PageShell } from '@/components/ui/PageShell'
import data from '@/content/showcase.json'
import s from './showcase.module.css'

type Loc = { name: string; aka: string; sectorLabel: string; line: string; concept: string; tags: string[] }
type Links = { instagram: string; site: string; handle: string; domain: string }
type Client = { links?: Links; slug: string; motif: string; accent: string; photo?: string; logo: string; cardLogo?: string; theme?: string; web?: { url: string; domain: string }; sector: string; style?: 'glass' | 'brutal'; en: Loc }
const CLIENTS = data.clients as Client[]
const SECTORS: Record<string, string> = { entertainment: 'Entertainment', legal: 'Legal', finance: 'Finance', home: 'Home services', logistics: 'Logistics' }

/** One abstract drawing per client concept. Pure SVG in the card's accent (currentColor); hover animates it. */
function Motif({ kind }: { kind: string }) {
  const V = '0 0 320 200'
  switch (kind) {
    case 'punk': return (
      <svg viewBox={V} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <g fill="currentColor" opacity=".9"><path className={s.slide} d="M-10 150 L30 110 L60 150 L100 105 L135 150 L175 100 L210 150 L250 105 L285 150 L330 100 L330 210 L-10 210Z" opacity=".35" /><path d="M-10 175 L30 140 L60 175 L100 135 L135 175 L175 130 L210 175 L250 135 L285 175 L330 130 L330 210 L-10 210Z" /></g>
        <g stroke="currentColor" strokeWidth="2" opacity=".5">{[40, 80, 120, 160, 200, 240, 280].map(x => <path key={x} d={`M${x} 20 v${30 + (x % 3) * 12}`} />)}</g>
        <text x="160" y="92" textAnchor="middle" fontSize="64" fontWeight="800" letterSpacing="6" fill="none" stroke="currentColor" strokeWidth="2">NTRL</text>
      </svg>)
    case 'law': return (
      <svg viewBox={V} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <g fill="none" stroke="currentColor" strokeWidth="2" opacity=".85">
          <path d="M70 40 H250 L160 12Z" /><path d="M60 170 H260" /><path d="M70 150 H250" />
          {[88, 124, 160, 196, 232].map(x => <path key={x} d={`M${x} 48 V142`} strokeWidth="7" opacity=".6" />)}
        </g>
        <g className={s.pulse} fill="none" stroke="currentColor" strokeWidth="1.5" opacity=".35"><circle cx="160" cy="95" r="86" /><circle cx="160" cy="95" r="64" /></g>
      </svg>)
    case 'crest': return (
      <svg viewBox={V} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <g className={s.spin} fill="none" stroke="currentColor" opacity=".5">{[0, 1, 2, 3, 4, 5].map(i => <rect key={i} x="110" y="45" width="100" height="100" rx="6" transform={`rotate(${i * 15} 160 95)`} strokeWidth="1.2" />)}</g>
        <text x="160" y="124" textAnchor="middle" fontSize="92" fontWeight="300" fill="currentColor" opacity=".95" fontFamily="Georgia, serif">P</text>
        <path d="M60 175 H260" stroke="currentColor" strokeWidth="1.5" opacity=".6" />
      </svg>)
    case 'bars': return (
      <svg viewBox={V} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <g fill="currentColor">{[34, 58, 46, 82, 70, 112, 96, 140].map((h, i) => <rect key={i} className={s.rise} x={50 + i * 27} y={170 - h} width="16" height={h} rx="3" opacity={0.35 + i * 0.08} style={{ animationDelay: `${i * 0.08}s` }} />)}</g>
        <path d="M44 150 L100 118 L150 128 L205 78 L258 50" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" opacity=".85" /><circle cx="258" cy="50" r="5" fill="#fff" />
        <path d="M40 172 H280" stroke="currentColor" strokeWidth="1.5" opacity=".6" />
      </svg>)
    case 'sun': return (
      <svg viewBox={V} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <g className={s.spin} stroke="currentColor" strokeWidth="4" strokeLinecap="round" opacity=".85">{Array.from({ length: 16 }, (_, i) => <path key={i} d="M160 100 m0 -62 v-18" transform={`rotate(${i * 22.5} 160 100)`} />)}</g>
        <circle className={s.pulse} cx="160" cy="100" r="34" fill="currentColor" />
        <path d="M60 170 q50 -18 100 0 t100 0" fill="none" stroke="currentColor" strokeWidth="2.5" opacity=".6" />
      </svg>)
    default: return null
  }
}

/** A card whose bottom-right corner is cut away (a notch). The link buttons sit in the notch as their own pills, separated from the card
 *  by an empty gap. The notch outline is an exact offset of the buttons' outline: its inner curve shares the centre of the first button's
 *  rounded end (radius = button radius + gap), so card and buttons follow each other's shape. The outline is an SVG path rebuilt from the
 *  measured sizes, so it stays exact at any width. `glass` = frosted glass (rounded); `brutal` = hard edges, thick outline, offset shadow. */
const GAP = 14
type Dim = { w: number; h: number; bw: number; bh: number }
function notchPath(w: number, h: number, nw: number, nh: number, R: number, r: number, rc: number) {
  return `M${R} 0H${w - R}A${R} ${R} 0 0 1 ${w} ${R}V${h - nh - r}A${r} ${r} 0 0 1 ${w - r} ${h - nh}H${w - nw + rc}A${rc} ${rc} 0 0 0 ${w - nw} ${h - nh + rc}V${h - r}A${r} ${r} 0 0 1 ${w - nw - r} ${h}H${R}A${R} ${R} 0 0 1 0 ${h - R}V${R}A${R} ${R} 0 0 1 ${R} 0Z`
}
function shape(d: Dim, brutal: boolean) {
  const nw = d.bw + GAP, nh = d.bh + GAP
  if (brutal) return notchPath(d.w, d.h, nw, nh, 0, 0, 0)
  const R = 28
  const rc = d.bh / 2 + GAP                       // concentric with the button's rounded end
  const r = Math.max(4, Math.min(R, nh - rc))     // convex corner under the concave curve: whatever vertical room is left (smooth S-curve)
  return notchPath(d.w, d.h, nw, nh, R, r, rc)
}
function NotchCard({ links, brutal, children }: { links?: Links; brutal: boolean; children: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null), btns = useRef<HTMLDivElement>(null)
  const [d, setD] = useState<Dim | null>(null)
  useLayoutEffect(() => {
    const b = box.current, k = btns.current
    const measure = () => { if (b) setD({ w: b.offsetWidth, h: b.offsetHeight, bw: k ? k.offsetWidth : 0, bh: k ? k.offsetHeight : 0 }) }
    measure()
    const ro = new ResizeObserver(measure); if (b) ro.observe(b); if (k) ro.observe(k)
    return () => ro.disconnect()
  }, [])
  const path = d && d.bw ? shape(d, brutal) : d ? notchPath(d.w, d.h, 0.001, 0.001, brutal ? 0 : 28, 0, 0) : ''
  const nw = d && d.bw ? d.bw + GAP : 0, nh = d && d.bh ? d.bh + GAP : 0
  return (
    <div ref={box} className={`${s.gcard} ${brutal ? s.brutalCard : ''}`} style={{ ['--nw' as string]: `${nw}px`, ['--nh' as string]: `${nh}px` } as React.CSSProperties}>
      {!brutal && <div className={s.gglass} style={{ clipPath: path ? `path('${path}')` : undefined, opacity: d ? 1 : 0 }} />}
      {d && (
        <svg className={s.gline} width={d.w} height={d.h} viewBox={`0 0 ${d.w} ${d.h}`} aria-hidden="true">
          {brutal && <path d={path} className={s.bshadow} transform="translate(9 9)" />}
          <path d={path} className={brutal ? s.bfill : s.gstroke} />
        </svg>
      )}
      <div className={s.gbody}>{children}</div>
      {links && (
        <div ref={btns} className={s.gbtns}>
          <a className={brutal ? s.bpill : s.gpill} href={links.instagram} target="_blank" rel="noopener noreferrer" aria-label={`Instagram ${links.handle}`}><Instagram size={15} /> <span>Instagram</span><ArrowUpRight size={13} /></a>
          <a className={brutal ? s.bpill : s.gpill} href={links.site} target="_blank" rel="noopener noreferrer" aria-label={`Visit ${links.domain}`}><Globe size={15} /> <span>{links.domain}</span><ArrowUpRight size={13} /></a>
        </div>
      )}
    </div>
  )
}


/** Regular card with a notch cut from its top-right corner; the website button sits in the notch as its own solid pill, separated from the
 *  card by an empty gap (same construction as the KILMS card, mirrored to the top, flat colours - no glass). Card edge = clip-path + SVG outline. */
function topNotchPath(w: number, h: number, nw: number, nh: number, R: number, r: number, rc: number) {
  return `M${R} 0H${w - nw - r}A${r} ${r} 0 0 1 ${w - nw} ${r}V${nh - rc}A${rc} ${rc} 0 0 0 ${w - nw + rc} ${nh}H${w - r}A${r} ${r} 0 0 1 ${w} ${nh + r}V${h - R}A${R} ${R} 0 0 1 ${w - R} ${h}H${R}A${R} ${R} 0 0 1 0 ${h - R}V${R}A${R} ${R} 0 0 1 ${R} 0Z`
}
function TopNotchCard({ web, className, style, children }: { web: { url: string; domain: string }; className: string; style: React.CSSProperties; children: React.ReactNode }) {
  const box = useRef<HTMLElement>(null), btn = useRef<HTMLAnchorElement>(null)
  const [d, setD] = useState<Dim | null>(null)
  useLayoutEffect(() => {
    const b = box.current, k = btn.current
    const measure = () => { if (b && k) setD({ w: b.offsetWidth, h: b.offsetHeight, bw: k.offsetWidth, bh: k.offsetHeight }) }
    measure()
    const ro = new ResizeObserver(measure); if (b) ro.observe(b); if (k) ro.observe(k)
    return () => ro.disconnect()
  }, [])
  const R = 18
  let path = ''
  if (d) {
    const nw = d.bw + GAP, nh = d.bh + GAP, rc = d.bh / 2 + GAP
    path = topNotchPath(d.w, d.h, nw, nh, R, Math.max(4, Math.min(R, nh - rc)), rc)
  }
  return (
    <div className={s.twrap} style={style}>
      <article ref={box} className={`${className} ${s.tclip}`} style={path ? { clipPath: `path('${path}')` } : undefined}>{children}</article>
      {d && <svg className={s.tline} width={d.w} height={d.h} viewBox={`0 0 ${d.w} ${d.h}`} aria-hidden="true"><path d={path} className={s.tstroke} /></svg>}
      <a ref={btn} className={s.tbtn} href={web.url} target="_blank" rel="noopener noreferrer" aria-label={`Visit ${web.domain}`}><Globe size={15} /> <span>{web.domain}</span><ArrowUpRight size={13} /></a>
    </div>
  )
}

export function ShowcaseView() {
  const p = data.page.en
  const [cat, setCat] = useState('all')
  const sectors = useMemo(() => Array.from(new Set(CLIENTS.map(c => c.sector))), [])
  const shown = CLIENTS.filter(c => cat === 'all' || c.sector === cat)
  const leads = shown.filter(c => c.photo)
  const rest = shown.filter(c => !c.photo)
  const css = (c: Client) => ({ ['--ac' as string]: c.accent }) as React.CSSProperties

  return (
    <PageShell wide eyebrow={p.eyebrow} title={p.title} footerLink={{ href: '/contact/', label: p.ctaButton }}>
      <p className="max-w-2xl text-lg font-light leading-relaxed sm:text-xl" style={{ color: 'var(--body-text)' }}>{p.intro}</p>
      <div className={s.chips} role="group" aria-label="Filter by sector">
        {['all', ...sectors].map(k => (
          <button key={k} type="button" className={`chip chip-btn ${cat === k ? 'on' : ''}`} aria-pressed={cat === k} onClick={() => setCat(k)}>
            {k === 'all' ? p.all : SECTORS[k] ?? k}
          </button>
        ))}
      </div>
      <p className={s.note}>{p.note}</p>

      {leads.map(lead => { const t = lead.en; return (
        <article key={lead.slug} className={`${s.feature} ${lead.style === 'brutal' ? s.brutalFeature : ''}`} style={css(lead)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className={s.photo} src={lead.photo} alt={`${t.name} ${t.aka}`.trim()} />
          <span className={`${s.tag} ${s.pinBadge}`}><Pin size={10} className="mr-1 inline" /> Featured</span>
          <div className={s.fbody}>
            <NotchCard links={lead.links} brutal={lead.style === 'brutal'}>
              <span className={s.aka}>{t.sectorLabel}</span>
              <h2 className={s.big}>{t.name}{t.aka && <span className="block text-[.32em] font-light tracking-[.04em]" style={{ color: 'var(--ac)' }}>{t.aka}</span>}</h2>
              <p className={s.line}>{t.line}</p>
              <p className={s.fcon}>{t.concept}</p>
              <div className={`flex flex-wrap gap-2 ${s.gtags}`}>{t.tags.map(x => <span key={x} className={`chip ${s.gchip}`}>{x}</span>)}</div>
            </NotchCard>
          </div>
        </article>) })}

      <div className={s.grid}>
        {rest.map(c => { const t = c.en
          const body = (<>
            <div className={`${s.art} ${c.cardLogo ? s.artLogo : ''}`}>
              <span className={s.tag}>{p.concept}</span>
              {c.cardLogo
                ? /* eslint-disable-next-line @next/next/no-img-element */ <img className={s.mark} src={c.cardLogo} alt={t.name} />
                : <Motif kind={c.motif} />}
              {!c.cardLogo && c.logo ? /* eslint-disable-next-line @next/next/no-img-element */ <img className={s.logo} src={c.logo} alt="" /> : null}
            </div>
            <div className={s.cbody}>
              <div className={s.cmeta}><span className="t-eyebrow">{t.sectorLabel}</span></div>
              <h2 className={s.cname}>{t.name}{t.aka && <span className="block text-xs font-normal opacity-60" style={{ fontFamily: 'var(--font-mono)', letterSpacing: '.12em', textTransform: 'uppercase' }}>{t.aka}</span>}</h2>
              <p className={s.cline}>{t.line}</p>
              <p className={s.ccon}>{t.concept}</p>
              <div className={s.built}><p className="t-eyebrow mb-2">{p.built}</p><div className="flex flex-wrap gap-2">{t.tags.map(x => <span key={x} className="chip">{x}</span>)}</div></div>
            </div>
          </>)
          const cls = `${s.card} ${c.theme ? s[`t_${c.theme}`] : ''}`
          return c.web
            ? <TopNotchCard key={c.slug} web={c.web} className={cls} style={css(c)}>{body}</TopNotchCard>
            : <article key={c.slug} className={cls} style={css(c)}>{body}</article>
        })}
        {cat === 'all' && (
          <aside className={s.cta}>
            <h2 className="text-[clamp(1.4rem,2.6vw,1.9rem)] font-light tracking-tight">{p.cta}</h2>
            <p className="text-sm leading-relaxed" style={{ color: 'var(--muted)' }}>{p.ctaText}</p>
            <Link href="/contact/" className="btn btn-solid self-start">{p.ctaButton} <ArrowUpRight size={14} /></Link>
          </aside>
        )}
      </div>
    </PageShell>
  )
}
