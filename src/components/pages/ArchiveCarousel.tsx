'use client'

import { useEffect, useRef } from 'react'
import Link from 'next/link'
import { ArrowUpRight, ChevronLeft, ChevronRight } from 'lucide-react'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import type { ProjectMeta } from '@/lib/archive'

const COPY = {
  en: { title: 'More projects', prev: 'Slide left, faster', next: 'Slide right, faster' },
  id: { title: 'Proyek lainnya', prev: 'Geser ke kiri, lebih cepat', next: 'Geser ke kanan, lebih cepat' },
} as const

const BASE = 36      // auto-slide speed, px per second
const KICK = 520     // extra speed added by one arrow click (decays back to BASE)
const MAX_BOOST = 1500
const DECAY = 1.6    // boost decay rate per second

/** Looping, auto-sliding row of cards. The arrows reverse/steer the direction and add a burst of speed. */
export function ArchiveCarousel({ items, startAt }: { items: ProjectMeta[]; startAt: number }) {
  const { locale, t } = useLanguage()
  const c = COPY[locale]
  const a = t.archive
  const box = useRef<HTMLDivElement>(null)
  const st = useRef({ dir: 1, boost: 0, paused: false, reduce: false, resume: 0 as ReturnType<typeof setTimeout> | 0 })

  useEffect(() => {
    const el = box.current
    if (!el) return
    const s = st.current
    s.reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (s.reduce) return
    let raf = 0, last = 0, acc = 0
    const tick = (now: number) => {
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 0)
      last = now
      s.boost *= Math.exp(-DECAY * dt)
      if (s.boost < 1) s.boost = 0
      acc += ((s.paused ? 0 : BASE) + s.boost) * s.dir * dt
      const whole = Math.trunc(acc)
      if (whole) { el.scrollLeft += whole; acc -= whole }
      const half = el.scrollWidth / 2          // the track holds the cards twice
      if (el.scrollLeft >= half) el.scrollLeft -= half
      else if (el.scrollLeft <= 0 && s.dir < 0) el.scrollLeft += half
      raf = requestAnimationFrame(tick)
    }
    el.scrollLeft = 1
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])

  const go = (dir: 1 | -1) => {
    const s = st.current
    if (s.reduce) { box.current?.scrollBy({ left: dir * 340, behavior: 'smooth' }); return }
    s.dir = dir
    s.boost = Math.min(MAX_BOOST, s.boost + KICK)
  }
  const pause = () => { const s = st.current; if (s.resume) clearTimeout(s.resume); s.paused = true }
  const resume = (delay = 0) => { const s = st.current; if (s.resume) clearTimeout(s.resume); s.resume = setTimeout(() => { s.paused = false }, delay) }

  const card = (p: ProjectMeta, i: number, clone: boolean) => {
    const x = p[locale]
    return (
      <Link
        key={`${clone ? 'c' : 'o'}-${p.slug}`}
        href={`/archive/${p.slug}/`}
        className="arch-card group"
        {...(clone ? { 'aria-hidden': true, tabIndex: -1 } : {})}
      >
        <span className="t-eyebrow">{String(startAt + i + 1).padStart(2, '0')} · {x.category}</span>
        <span className="lbl mt-3 block text-[1.5rem] font-light tracking-tight">{p.name}</span>
        <span className="arch-card-sum mt-3 text-sm leading-relaxed" style={{ color: 'var(--muted)' }}>{x.summary}</span>
        <span className="mt-auto flex items-center gap-2 pt-5 t-eyebrow">{a.view} <ArrowUpRight size={14} /></span>
      </Link>
    )
  }

  return (
    <section className="mt-16" aria-label={c.title}>
      <div className="flex items-center justify-between gap-4">
        <h2 className="t-eyebrow m-0">{c.title}</h2>
        <div className="flex gap-2">
          <button type="button" className="arch-car-btn" onClick={() => go(-1)} aria-label={c.prev}><ChevronLeft size={18} /></button>
          <button type="button" className="arch-car-btn" onClick={() => go(1)} aria-label={c.next}><ChevronRight size={18} /></button>
        </div>
      </div>
      <div
        ref={box}
        className="arch-car mt-5"
        onMouseEnter={pause} onMouseLeave={() => resume(0)}
        onFocusCapture={pause} onBlurCapture={() => resume(0)}
        onTouchStart={pause} onTouchEnd={() => resume(2500)}
      >
        <div className="arch-car-track">
          {items.map((p, i) => card(p, i, false))}
          {items.map((p, i) => card(p, i, true))}
        </div>
      </div>
    </section>
  )
}
