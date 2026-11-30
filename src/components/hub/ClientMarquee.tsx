'use client'

import { useEffect, useRef } from 'react'

/**
 * Desktop home: client logos drifting under the headline.
 *
 * Look: the same halftone-dot language as the dark/light theme switch. Logos are crisp in the middle of the strip; as
 * they drift toward either end they break up into a square grid of round dots that shrink away to nothing, and they
 * re-form out of dots on the other side. No outlines, no rules, no text - just the logos and the dots.
 *
 * ADD A CLIENT = drop a transparent white-on-clear PNG in /public/clients/ and add one line to CLIENTS
 * (w/h = the image size; it is tinted with the theme colour, so the PNG itself can stay white).
 *
 * Drawn on one small <canvas> (self-contained, no stylesheet needed). It pauses when off-screen, slows down on hover,
 * follows the theme colour live, and holds still for "reduce motion".
 */
const CLIENTS: { name: string; file: string; w: number; h: number; k?: number }[] = [
  { name: 'NTRL', file: 'ntrl', w: 225, h: 225, k: 1.2 },
  { name: 'KILMS', file: 'kilms', w: 369, h: 215 },
  { name: 'PotuPartners', file: 'potupartners', w: 169, h: 102 },
]

const H = 26            // logo height in px; width follows each logo's ratio
const GAP = 76          // space between two logos
const CH = 68           // strip height
const MAX_W = 500       // strip width (shrinks to fit its container)
const SPEED = 26        // px per second
const CELL = 2        // halftone grid pitch in css px
const DOT_GAIN = 1.22   // full-size dot radius, in cell-half units (>1 lets dots merge so the logo stays readable)
const CRISP = [0.4, 0.58]   // distance from centre (0..1) where the sharp logo starts / finishes fading out
const DOTS = [0.4, 0.56]   // ...where the dots start to appear (they fully take over by the second number)
const GONE = [0.68, 1]     // ...where the dots shrink to nothing

const clamp = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v)
const smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }

type Slot = { img: HTMLImageElement; x: number; w: number; h: number }

export function ClientMarquee() {
  const box = useRef<HTMLDivElement>(null)
  const cv = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const boxEl = box.current, canvas = cv.current
    if (!boxEl || !canvas) return
    const ctx = canvas.getContext('2d')
    const off = document.createElement('canvas')           // the whole strip, crisp, in the theme colour
    const octx = off.getContext('2d')
    const small = document.createElement('canvas')         // the strip averaged down to one pixel per dot
    const sctx = small.getContext('2d', { willReadFrequently: true })
    if (!ctx || !octx || !sctx) return

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let W = 0, dpr = 1, gw = 0, gh = 0
    let slots: Slot[] = [], total = 1, cycle = 1
    let fade: CanvasGradient | null = null
    let color = '#fff'
    let scroll = 0, speed = 1, target = 1, last = 0, raf = 0
    let visible = true, alive = true
    const imgs: HTMLImageElement[] = []
    let loaded = 0

    const readColor = () => { color = getComputedStyle(document.documentElement).getPropertyValue('--fg').trim() || '#fff' }

    // lay the logos out in a row, repeated until the row is wider than the strip (so the wrap-around never shows a gap)
    const layout = () => {
      const items = CLIENTS.map((c, i) => {
        const h = Math.round(H * (c.k ?? 1))
        return { img: imgs[i], w: Math.round((h * c.w) / c.h), h }
      }).filter(it => it.img && it.img.complete && it.img.naturalWidth > 0)
      if (!items.length) { slots = []; return }
      cycle = items.reduce((s, it) => s + it.w + GAP, 0)
      const widest = Math.max(...items.map(it => it.w))
      const reps = reduce ? 1 : Math.max(2, Math.ceil((W + widest + GAP) / cycle) + 1)
      slots = []
      let x = 0
      for (let r = 0; r < reps; r++) for (const it of items) { slots.push({ ...it, x }); x += it.w + GAP }
      total = reduce ? W + 4000 : reps * cycle
      if (reduce) scroll = -(W - (cycle - GAP)) / 2      // hold the first set centred
    }

    const size = () => {
      W = Math.max(1, Math.min(MAX_W, Math.floor(boxEl.clientWidth)))
      dpr = Math.min(2, window.devicePixelRatio || 1)
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(CH * dpr)
      canvas.style.width = W + 'px'; canvas.style.height = CH + 'px'
      off.width = canvas.width; off.height = canvas.height
      gw = Math.ceil(W / CELL); gh = Math.ceil(CH / CELL)
      small.width = gw; small.height = gh
      sctx.imageSmoothingEnabled = true; sctx.imageSmoothingQuality = 'high'
      // sharp-logo mask: 1 in the middle, easing to 0 toward both ends
      const g = ctx.createLinearGradient(0, 0, W, 0)
      for (let i = 0; i <= 28; i++) { const u = i / 28; g.addColorStop(u, `rgba(0,0,0,${1 - smooth(CRISP[0], CRISP[1], Math.abs(u - 0.5) * 2)})`) }
      fade = g
      layout()
    }

    const draw = () => {
      if (!slots.length || !fade) return
      // 1. all logos, sharp, in the theme colour
      octx.setTransform(dpr, 0, 0, dpr, 0, 0)
      octx.globalCompositeOperation = 'source-over'
      octx.clearRect(0, 0, W, CH)
      for (const s of slots) {
        let x = (((s.x - scroll) % total) + total) % total
        if (x > W) x -= total
        if (x + s.w < 0) continue
        octx.drawImage(s.img, x, (CH - s.h) / 2, s.w, s.h)
      }
      octx.globalCompositeOperation = 'source-in'
      octx.fillStyle = color
      octx.fillRect(0, 0, W, CH)

      // 2. the sharp strip, faded out toward both ends
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.globalCompositeOperation = 'source-over'
      ctx.globalAlpha = 1
      ctx.clearRect(0, 0, W, CH)
      ctx.drawImage(off, 0, 0, W, CH)
      ctx.globalCompositeOperation = 'destination-in'
      ctx.fillStyle = fade
      ctx.fillRect(0, 0, W, CH)
      ctx.globalCompositeOperation = 'source-over'

      // 3. the same strip as round halftone dots: they take over where the sharp logo fades, then shrink to nothing
      sctx.clearRect(0, 0, gw, gh)
      sctx.drawImage(off, 0, 0, gw, gh)
      const px = sctx.getImageData(0, 0, gw, gh).data
      ctx.fillStyle = color
      const mid = W / 2
      for (let gx = 0; gx < gw; gx++) {
        const cx = (gx + 0.5) * CELL
        const d = Math.abs(cx - mid) / mid
        const appear = smooth(DOTS[0], DOTS[1], d)
        if (appear < 0.02) continue
        const vanish = 1 - smooth(GONE[0], GONE[1], d)
        if (vanish < 0.02) continue
        ctx.globalAlpha = appear
        ctx.beginPath()
        for (let gy = 0; gy < gh; gy++) {
          const a = px[(gy * gw + gx) * 4 + 3] / 255
          if (a < 0.07) continue
          const r = (CELL / 2) * DOT_GAIN * Math.sqrt(a) * vanish
          if (r < 0.12) continue
          const cy = (gy + 0.5) * CELL
          ctx.moveTo(cx + r, cy)
          ctx.arc(cx, cy, r, 0, Math.PI * 2)
        }
        ctx.fill()
      }
      ctx.globalAlpha = 1
    }

    const tick = (now: number) => {
      raf = 0
      if (!alive || !visible) return
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 0)
      last = now
      speed += (target - speed) * (1 - Math.exp(-dt * 3.5))   // ease into / out of the hover slow-down
      scroll += SPEED * speed * dt
      draw()
      raf = requestAnimationFrame(tick)
    }
    const start = () => { if (!reduce && !raf && alive && visible) { last = 0; raf = requestAnimationFrame(tick) } }

    // load the logos, then start
    CLIENTS.forEach((c, i) => {
      const im = new Image()
      im.decoding = 'async'
      const done = () => {
        loaded++
        if (loaded === CLIENTS.length && alive) { layout(); draw(); start() }
      }
      im.onload = done; im.onerror = done
      im.src = `/clients/${c.file}.png`
      imgs[i] = im
    })

    readColor(); size()
    const ro = new ResizeObserver(() => { size(); draw() })
    ro.observe(boxEl)
    const mo = new MutationObserver(() => { readColor(); if (reduce || !raf) draw() })
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'class'] })
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) start() })
    io.observe(boxEl)
    const slow = () => { target = 0.22 }
    const go = () => { target = 1 }
    boxEl.addEventListener('mouseenter', slow)
    boxEl.addEventListener('mouseleave', go)

    return () => {
      alive = false
      cancelAnimationFrame(raf)
      ro.disconnect(); mo.disconnect(); io.disconnect()
      boxEl.removeEventListener('mouseenter', slow)
      boxEl.removeEventListener('mouseleave', go)
    }
  }, [])

  return (
    <div ref={box} className="hidden lg:block" style={{ marginTop: '1.1rem', width: '100%', maxWidth: MAX_W, marginInline: 'auto', height: CH }}>
      <canvas
        ref={cv}
        role="img"
        aria-label={CLIENTS.map(c => c.name).join(', ')}
        style={{ display: 'block', margin: '0 auto', border: 0, outline: 0, opacity: 0.9 }}
      />
    </div>
  )
}
