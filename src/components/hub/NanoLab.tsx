'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { TOOLS } from '@/lib/tools'
import { useLanguage } from '@/lib/i18n/LanguageContext'

/**
 * NanoLab: the home page's free-tools bar, between the logo animation and the headline.
 * Styled as a small terminal instrument in the site's mono / ASCII language:
 *   - ">_ NanoLab" on the left (a link to /tools/), an ASCII "->" to the same page on the right (the arrow grows a tail on hover);
 *   - between them the free tools step through a "detent" carousel, each one as a numbered entry "01 icon HASH":
 *       hold on a tool (it is bright and its name has just decoded out of random ASCII glyphs)
 *       -> sudden, fast slide with a little motion blur -> it lands on the next tool with a tiny overshoot -> hold again, forever.
 *     The corner-bracket selector at the centre "hunts" while sliding (opens up) and snaps shut on the new tool when it lands;
 *     the ASCII ruler rails on the top / bottom edge are tied to the slide, so they tick along like a dial;
 *   - the tool at the centre is bright, the others are dimmed (--c per item, computed from the slide position, no DOM reads);
 *   - no outline at the left / right ends: the glass wash and the rails fade out smoothly instead. No glow anywhere on the bar.
 * The list comes from TOOLS (src/lib/tools.ts), so a new tool shows up here by itself.
 * Everything is driven by one small rAF loop (it only advances while the bar is on screen and not hovered / focused).
 * Reduced motion: no loop, no selector; the row can be scrolled by hand.
 */
const GLYPHS = '.:-=+*#%@/|<>_'

/** Hover / focus "decode": letters resolve left to right out of random ASCII glyphs. */
function useDecode(text: string) {
  const [out, setOut] = useState(text)
  const raf = useRef(0)
  useEffect(() => { setOut(text) }, [text])
  useEffect(() => () => cancelAnimationFrame(raf.current), [])
  const run = () => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    cancelAnimationFrame(raf.current)
    const t0 = performance.now()
    const step = (now: number) => {
      const e = now - t0
      let done = true, s = ''
      for (let i = 0; i < text.length; i++) {
        const ch = text[i]
        if (ch === ' ' || e > 120 + i * 38) s += ch
        else { done = false; s += GLYPHS[Math.floor(Math.random() * GLYPHS.length)] }
      }
      setOut(s)
      if (!done) raf.current = requestAnimationFrame(step)
    }
    raf.current = requestAnimationFrame(step)
  }
  const stop = () => { cancelAnimationFrame(raf.current); setOut(text) }
  return { out, run, stop }
}

type ToolItem = (typeof TOOLS)[number]

function ToolLink({ tool, index, hidden }: { tool: ToolItem; index: number; hidden: boolean }) {
  const { locale } = useLanguage()
  const { Icon } = tool
  const label = tool[locale].short
  const { out, run, stop } = useDecode(label)
  // the carousel (below) fires "nl-on" on a tool when it lands in the centre: decode its name
  const ref = useRef<HTMLAnchorElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    el.addEventListener('nl-on', run)
    return () => el.removeEventListener('nl-on', run)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [label])
  return (
    <Link
      ref={ref}
      href={tool.path}
      className="nl-item"
      aria-label={hidden ? undefined : tool[locale].name}
      aria-hidden={hidden || undefined}
      tabIndex={hidden ? -1 : undefined}
      onMouseEnter={run} onMouseLeave={stop} onFocus={run} onBlur={stop}
    >
      <span className="nl-ix" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
      <Icon size={15} strokeWidth={1.6} aria-hidden="true" />
      <span className="nl-tx">{out}</span>
    </Link>
  )
}

export function NanoLab({ className = '' }: { className?: string }) {
  const { locale } = useLanguage()
  const id = locale === 'id'
  const caption = id ? 'Alat web gratis' : 'Free web tools'

  const items = (hidden: boolean) => TOOLS.map((t, i) => <ToolLink key={t.slug} tool={t} index={i} hidden={hidden} />)

  const rootRef = useRef<HTMLElement>(null)
  const viewRef = useRef<HTMLDivElement>(null)
  const trackRef = useRef<HTMLDivElement>(null)
  const reticleRef = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    const root = rootRef.current, view = viewRef.current, track = trackRef.current, reticle = reticleRef.current
    if (!root || !view || !track || !reticle) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { track.dataset.ready = '1'; return }

    const HOLD = 1900, SLIDE = 820                     // ms: stay on a tool / travel to the next one
    const sets = track.querySelectorAll<HTMLElement>('.nl-set')
    const all = Array.from(track.querySelectorAll<HTMLElement>('.nl-item'))
    const n = all.length / 2
    let centers: number[] = [], setW = 0, viewW = 0, R = 120
    const measure = () => {
      viewW = view.clientWidth
      setW = sets[1].offsetLeft
      centers = all.map(el => el.offsetLeft + el.offsetWidth / 2)   // offsets are relative to the track, so the 2nd copy is measured in place
      R = Math.max(80, Math.min(170, viewW * 0.17))
    }
    const xFor = (i: number) => viewW / 2 - (i < n ? centers[i] : centers[0] + setW)   // index n is the first tool of the 2nd copy
    const elFor = (i: number) => all[i < n ? i : n]
    // easeOutBack with a small overshoot: a quick start, then a soft mechanical settle
    const ease = (u: number) => { const c1 = 0.9, c3 = c1 + 1, v = u - 1; return 1 + c3 * v * v * v + c1 * v * v }

    let cur = 0, phase: 'hold' | 'slide' = 'hold', t = 0, x = 0, prevX = NaN, hovering = false, visible = true, raf = 0, last = performance.now()
    let ra: Animation | null = null
    const reticleAnim = (frames: Keyframe[], duration: number) => { ra?.cancel(); ra = reticle.animate(frames, { duration, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'forwards' }) }
    const TR = 'translate(-50%, -50%)'

    const arrive = () => {
      const el = elFor(cur)
      el.dataset.on = '1'
      el.dispatchEvent(new Event('nl-on'))
      reticleAnim([
        { transform: `${TR} scale(1.16, 1.08)`, opacity: 0.5 },
        { transform: `${TR} scale(.94, .9)`, opacity: 1, offset: 0.55 },
        { transform: `${TR} scale(1, 1)`, opacity: 1 },
      ], 560)
    }
    const depart = () => {
      delete elFor(cur).dataset.on
      reticleAnim([{ transform: `${TR} scale(1, 1)`, opacity: 1 }, { transform: `${TR} scale(1.16, 1.08)`, opacity: 0.5 }], 240)
    }

    const render = (changed: boolean) => {
      track.style.transform = `translate3d(${x.toFixed(2)}px, 0, 0)`
      root.style.setProperty('--nl-x', `${x.toFixed(2)}px`)
      const v = Math.abs(x - (Number.isNaN(prevX) ? x : prevX))
      const blur = Math.min(2.2, v * 0.11)
      track.style.filter = blur > 0.15 ? `blur(${blur.toFixed(2)}px)` : ''
      if (changed) {
        for (let k = 0; k < all.length; k++) {
          const d = Math.abs(x + centers[k] - viewW / 2)
          let c = 1 - d / R
          c = c <= 0 ? 0 : c * c * (3 - 2 * c)
          const s = c.toFixed(3)
          if (all[k].dataset.c !== s) { all[k].dataset.c = s; all[k].style.setProperty('--c', s) }
        }
      }
      prevX = x
    }

    const tick = (now: number) => {
      const dt = Math.min(50, now - last); last = now
      if (visible && !(hovering && phase === 'hold')) {
        t += dt
        if (phase === 'hold' && t >= HOLD) {
          if (cur === n) { cur = 0; prevX = NaN }              // identical copy: jump back without anyone noticing
          depart(); phase = 'slide'; t = 0
        }
        if (phase === 'slide') {
          const u = Math.min(1, t / SLIDE)
          x = xFor(cur) + (xFor(cur + 1) - xFor(cur)) * ease(u)
          if (u >= 1) { cur += 1; phase = 'hold'; t = 0; arrive() }
        } else {
          x = xFor(cur)
        }
      } else if (phase === 'hold') {
        x = xFor(cur)
      }
      const moved = x !== prevX
      if (moved || Number.isNaN(prevX)) render(true)
      raf = requestAnimationFrame(tick)
    }

    const start = () => {
      measure(); x = xFor(cur); prevX = NaN; render(true)
      elFor(cur).dataset.on = '1'
      track.dataset.ready = '1'
    }
    start()
    const ro = new ResizeObserver(() => { measure(); if (phase === 'hold') { x = xFor(cur); render(true) } })
    ro.observe(view)
    document.fonts?.ready.then(() => { measure(); if (phase === 'hold') { x = xFor(cur); render(true) } })
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting })
    io.observe(root)
    const over = () => { hovering = true }, out = () => { hovering = false }
    root.addEventListener('pointerenter', over); root.addEventListener('pointerleave', out)
    root.addEventListener('focusin', over); root.addEventListener('focusout', out)
    raf = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); ra?.cancel()
      root.removeEventListener('pointerenter', over); root.removeEventListener('pointerleave', out)
      root.removeEventListener('focusin', over); root.removeEventListener('focusout', out)
    }
  }, [])

  return (
    <section ref={rootRef} aria-label={`NanoLab: ${caption}`} className={`nl ${className}`}>
      <Link href="/tools/" className="nl-label" aria-label={id ? 'NanoLab: buka semua alat gratis' : 'NanoLab: open all free tools'}>
        <span className="nl-prompt" aria-hidden="true">&gt;_</span>
        <span className="nl-name">NanoLab</span>
      </Link>
      <div className="nl-view" ref={viewRef}>
        <span className="nl-reticle" aria-hidden="true" ref={reticleRef} />
        <div className="nl-track" ref={trackRef}>
          <div className="nl-set">{items(false)}</div>
          <div className="nl-set nl-dup" aria-hidden="true">{items(true)}</div>
        </div>
      </div>
      <Link href="/tools/" className="nl-all" aria-label={id ? 'Lihat semua alat gratis' : 'View all free tools'}>
        <span className="nl-tail" aria-hidden="true">----</span><span aria-hidden="true">&gt;</span>
      </Link>
    </section>
  )
}
