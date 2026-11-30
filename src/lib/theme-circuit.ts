/**
 * Dark <-> light theme switch with a generative motherboard / PCB circuit transition. Greyscale only.
 *
 * How it works
 *  1. The View Transitions API snapshots the OLD theme. The NEW theme is applied underneath it, live.
 *  2. A fresh circuit board is generated on every click and baked into a greyscale "reveal-time" map
 *     (see buildCircuitMap): value 0 = the old page is cut away first, value 1 = last.
 *       - copper traces (octilinear 45° / 90° routing, parallel buses, branches) grow outward from the toggle and are
 *         cut through the old page first, racing ahead of the main front;
 *       - chips (QFP packages with pins, die cavity and outline, plus small SMD parts) and via pads are carved as blocks;
 *       - the remaining board substrate falls away behind them in an octagonal, tile-by-tile front.
 *  3. An SVG filter thresholds the old snapshot against that map while a threshold sweeps 0 -> 1. A thin mid-grey rim is
 *     kept along the cut edge, so the circuit reads as etched lines. Only the old/new page colours and that grey are
 *     ever shown: black, white and greys.
 *
 * Browsers without View Transitions, and users with "reduce motion", get the plain cross-fade (the caller falls back
 * when this returns false).
 *
 * The logo orb keeps moving the whole time (see lib/orb-bridge.ts). The old page is a frozen screenshot, so the orb is
 * left out of it and a LIVE copy of the orb (old colours) is drawn in its own overlay layer, cut by the very same filter.
 */
import { orbBridge } from '@/lib/orb-bridge'

export const SWEEP_MS = 1900   // time for the cut front to cross the page
const VT_MS = 2100             // view-transition lifetime (>= SWEEP_MS)
const RIM = 0.011              // width of the grey rim along the cut edge, in map-value units (thin = reads as an etched line)
const RIM_COLOR = '#808080'
const T_START = -(RIM + 0.03) // threshold range swept across the 0..1 map
const T_END = 1.06
const SLOPE = 140              // edge hardness of the cut (kept well above 1/RIM so the rim stays a clean line)

// A cell is fully gone once the threshold `t` is >= its value; the last cell has value ~1 (one extra 1/255 covers the
// 8-bit quantisation of the map). The sweep ends at the exact moment t reaches that, so the old page is entirely gone.
const T_LAST = 1 + 1 / 255

// gentle ease: mostly sine ease-in-out, with a linear part so traces start shooting out right away
const ease = (p: number) => 0.35 * p + 0.65 * (0.5 - Math.cos(Math.PI * p) / 2)
const thresholdAt = (p: number) => T_START + (T_END - T_START) * ease(p)
const FRONT_END_P = (() => {
  let lo = 0, hi = 1
  for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (thresholdAt(m) < T_LAST) lo = m; else hi = m }
  return hi
})()
const FRONT_END_MS = SWEEP_MS * FRONT_END_P

type VT = { ready: Promise<void>; finished: Promise<void>; skipTransition: () => void }
type DocWithVT = Document & { startViewTransition?: (cb: () => void | Promise<void>) => VT }

export type Origin = { x: number; y: number }

let cancelActive: (() => void) | null = null

export function canCircuit(): boolean {
  if (typeof document === 'undefined' || typeof window === 'undefined') return false
  if (typeof (document as DocWithVT).startViewTransition !== 'function') return false
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false
  return true
}

const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x)
const rnd = Math.random

// 8 octilinear routing directions, index = angle / 45°
const DIRS: ReadonlyArray<readonly [number, number]> = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]]
const wrapDir = (d: number) => (d + 8) % 8

type Pt = [number, number]
type Walker = { x: number; y: number; dir: number; id: number; life: number; depth: number; pts: Pt[]; lanes: number[] }

/** Shifts a polyline sideways (central-difference normals) to make parallel bus lanes. */
function offsetPts(pts: Pt[], off: number): Pt[] {
  const n = pts.length
  return pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)]
    const tx = b[0] - a[0], ty = b[1] - a[1]
    const l = Math.hypot(tx, ty) || 1
    return [p[0] + (-ty / l) * off, p[1] + (tx / l) * off] as Pt
  })
}

/**
 * Generates the circuit board as a greyscale reveal-time map. The RED channel holds the INVERTED value (255 - 255*v), so
 * an unpainted/unloaded map means "old page stays". Returns null if no 2D canvas is available.
 */
function buildCircuitMap(W: number, H: number, origin: Origin): HTMLCanvasElement | null {
  // map resolution: ~640px on the long side (the browser upscales it when the filter is applied)
  const s = Math.max(2, Math.ceil(Math.max(W, H) / 640))
  const cw = Math.max(16, Math.ceil(W / s)), ch = Math.max(16, Math.ceil(H / s))
  const ox = origin.x / s, oy = origin.y / s

  const cv = document.createElement('canvas')
  cv.width = cw; cv.height = ch
  // CPU-backed on purpose: toDataURL() on a GPU-backed canvas is a synchronous GPU read-back that can block the main
  // thread (and with it the orb) for a long time at the moment of the click
  const ctx = cv.getContext('2d', { willReadFrequently: true })
  if (!ctx) return null

  const P = Math.max(5, Math.round(cw / 96))          // routing pitch in map px
  const gw = Math.ceil(cw / P), gh = Math.ceil(ch / P)
  const LW = Math.max(1.3, P * 0.24)                  // trace width in map px
  const LEAD = 0.2                                    // traces are cut this far (in map value) ahead of the substrate front

  // octagonal distance: the substrate front gets 45° chamfered corners, like a PCB outline
  const oct = (x: number, y: number) => {
    const ax = Math.abs(x - ox), ay = Math.abs(y - oy)
    return Math.max(ax, ay, (ax + ay) * 0.7071)
  }
  const maxOct = Math.max(oct(0, 0), oct(cw, 0), oct(0, ch), oct(cw, ch), 1)
  const vBase = (x: number, y: number) => 0.3 + 0.7 * (oct(x, y) / maxOct)
  const vTrace = (x: number, y: number) => Math.max(0.02, vBase(x, y) - LEAD)
  const col = (v: number) => `rgb(${Math.round((1 - clamp01(v)) * 255)},0,0)`
  const cell = (gx: number, gy: number): Pt => [(gx + 0.5) * P, (gy + 0.5) * P]

  // ── substrate: fine tile-by-tile front with a hint of per-tile jitter (fine tiles keep the front a crisp, even line) ──
  ctx.globalCompositeOperation = 'source-over'
  ctx.fillStyle = 'rgb(0,0,0)'
  ctx.fillRect(0, 0, cw, ch)
  const T = Math.max(2, Math.round(P / 2))
  const tw = Math.ceil(cw / T), th = Math.ceil(ch / T)
  for (let ty = 0; ty < th; ty++) {
    for (let tx = 0; tx < tw; tx++) {
      ctx.fillStyle = col(vBase((tx + 0.5) * T, (ty + 0.5) * T) + (rnd() - 0.5) * 0.006)
      ctx.fillRect(tx * T, ty * T, T, T)
    }
  }

  // occupancy: 0 free, -1 chip, -2 origin pad (open to everyone), >0 trace owner id
  const ROOT = -2
  const owner = new Int16Array(gw * gh)
  const gox = Math.min(gw - 1, Math.max(0, Math.floor(ox / P)))
  const goy = Math.min(gh - 1, Math.max(0, Math.floor(oy / P)))
  owner[goy * gw + gox] = ROOT

  // ── chips ──
  type Chip = { x: number; y: number; w: number; h: number; small: boolean }
  const chips: Chip[] = []
  const want = Math.floor((gw * gh) / 150)
  for (let n = 0; n < want * 8 && chips.length < want; n++) {
    const small = rnd() < 0.35
    let w: number, h: number
    if (small) { const horiz = rnd() < 0.5; w = horiz ? 2 : 1; h = horiz ? 1 : 2 }
    else { w = 3 + Math.floor(rnd() * 5); h = 3 + Math.floor(rnd() * 4) }
    if (gw - w - 2 < 1 || gh - h - 2 < 1) continue
    const x = 1 + Math.floor(rnd() * (gw - w - 2)), y = 1 + Math.floor(rnd() * (gh - h - 2))
    const dx = Math.max(x - gox, 0, gox - (x + w - 1)), dy = Math.max(y - goy, 0, goy - (y + h - 1))
    if (Math.hypot(dx, dy) < 5) continue                       // keep the area around the toggle clear
    let ok = true
    for (let yy = y - 1; yy <= y + h && ok; yy++) for (let xx = x - 1; xx <= x + w; xx++) {
      if (xx < 0 || yy < 0 || xx >= gw || yy >= gh || owner[yy * gw + xx] !== 0) { ok = false; break }
    }
    if (!ok) continue
    for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) owner[yy * gw + xx] = -1
    chips.push({ x, y, w, h, small })
  }

  // ── trace routing: octilinear walkers that fan out from the origin and branch ──
  const free = (gx: number, gy: number, id: number) => {
    if (gx < 0 || gy < 0 || gx >= gw || gy >= gh) return false
    const o = owner[gy * gw + gx]
    return o === 0 || o === id || o === ROOT
  }
  const crossesOther = (x: number, y: number, dx: number, dy: number, id: number) => {
    if (dx === 0 || dy === 0) return false
    const a = owner[y * gw + (x + dx)], b = owner[(y + dy) * gw + x]
    return a > 0 && a === b && a !== id            // would slip through the corner of another diagonal trace
  }
  const align = (d: number, x: number, y: number) => {
    const rx = x - gox, ry = y - goy
    const rl = Math.hypot(rx, ry) || 1
    return (DIRS[d][0] * rx + DIRS[d][1] * ry) / (Math.hypot(DIRS[d][0], DIRS[d][1]) * rl)
  }
  const pickTurn = (w: Walker) => {
    const opts: Array<[number, number]> = [[0, 0.5], [1, 0.25], [-1, 0.25], [2, 0.04], [-2, 0.04]]
    let total = 0
    const weighted = opts.map(([dd, base]) => {
      const d = wrapDir(w.dir + dd)
      const wt = base * Math.max(0.12, 0.55 + align(d, w.x, w.y))   // prefer heading outward
      total += wt
      return [d, wt] as [number, number]
    })
    let r = rnd() * total
    for (const [d, wt] of weighted) { r -= wt; if (r <= 0) return d }
    return w.dir
  }
  const canStep = (w: Walker, d: number) => {
    const [dx, dy] = DIRS[d]
    const nx = w.x + dx, ny = w.y + dy
    return free(nx, ny, w.id) && !crossesOther(w.x, w.y, dx, dy, w.id)
  }

  const walkers: Walker[] = []
  const pads: Pt[] = []
  let nextId = 1
  let used = 0
  const budget = Math.floor(gw * gh * 0.2)

  const newLanes = () => { const r = rnd(); return r < 0.4 ? [] : r < 0.7 ? [0.5 * P] : [-0.5 * P, 0.5 * P] }
  for (let d = 0; d < 8; d++) {
    let room = 0
    while (free(gox + DIRS[d][0] * (room + 1), goy + DIRS[d][1] * (room + 1), -99)) room++
    if (room < 5) continue
    walkers.push({ x: gox, y: goy, dir: d, id: nextId++, life: 14 + Math.floor(rnd() * 10), depth: 0, pts: [cell(gox, goy)], lanes: newLanes() })
  }

  let active = walkers.slice()
  for (let guard = 0; active.length && used < budget && guard < 500; guard++) {
    const next: Walker[] = []
    for (const w of active) {
      if (used >= budget) break
      const len = 2 + Math.floor(rnd() * 5)
      let hit = false, stuck = false
      for (let i = 0; i < len; i++) {
        if (!canStep(w, w.dir)) {
          // blocked: try to route around by turning, otherwise end here
          const alt = [1, -1, 2, -2].map(dd => wrapDir(w.dir + dd)).filter(d => canStep(w, d) && align(d, w.x, w.y) > -0.5)
          if (alt.length) { w.dir = alt[Math.floor(rnd() * alt.length)]; continue }
          const nx = w.x + DIRS[w.dir][0], ny = w.y + DIRS[w.dir][1]
          hit = nx >= 0 && ny >= 0 && nx < gw && ny < gh      // ran into a chip / trace (not the screen edge)
          stuck = true
          break
        }
        w.x += DIRS[w.dir][0]; w.y += DIRS[w.dir][1]
        const k = w.y * gw + w.x
        if (owner[k] === 0) owner[k] = w.id
        w.pts.push(cell(w.x, w.y))
        used++
      }
      w.life--
      if (stuck || w.life <= 0) {
        if (hit || w.life <= 0) pads.push(cell(w.x, w.y))
        continue
      }
      w.dir = pickTurn(w)
      if (w.depth < 3 && used < budget * 0.85 && w.life > 2 && rnd() < 0.34) {
        const sign = rnd() < 0.5 ? -1 : 1
        const cd = wrapDir(w.dir + sign * (rnd() < 0.6 ? 1 : 2))
        if (align(cd, w.x, w.y) > -0.2) {
          const child: Walker = { x: w.x, y: w.y, dir: cd, id: nextId++, life: Math.floor(w.life * 0.55) + 3, depth: w.depth + 1, pts: [cell(w.x, w.y)], lanes: [] }
          walkers.push(child); next.push(child)
        }
      }
      next.push(w)
    }
    active = next
  }

  // ── paint: chips ──
  for (const c of chips) {
    const cx = (c.x + c.w / 2) * P, cy = (c.y + c.h / 2) * P
    const vb = vBase(cx, cy)
    ctx.globalCompositeOperation = 'source-over'
    if (c.small) {                                        // SMD part: a small window that opens just ahead of the front
      ctx.fillStyle = col(vb - 0.1)
      ctx.fillRect(c.x * P, c.y * P, c.w * P, c.h * P)
      continue
    }
    ctx.fillStyle = col(vb)
    ctx.fillRect(c.x * P, c.y * P, c.w * P, c.h * P)
    if (c.w >= 4 && c.h >= 4) {                           // die cavity: outlasts the package body, but only briefly
      ctx.fillStyle = col(vb + 0.06)
      ctx.fillRect((c.x + 1) * P, (c.y + 1) * P, (c.w - 2) * P, (c.h - 2) * P)
    }
    ctx.globalCompositeOperation = 'lighten'
    ctx.lineWidth = LW; ctx.lineCap = 'butt'
    ctx.strokeStyle = col(vb - 0.07)                      // outline is cut first, leaving the body as an island
    ctx.strokeRect(c.x * P, c.y * P, c.w * P, c.h * P)
    // pins
    const mode = rnd() < 0.5 ? 'lr' : rnd() < 0.5 ? 'tb' : 'all'
    ctx.lineWidth = LW * 0.8
    const pin = (x0: number, y0: number, x1: number, y1: number) => {
      ctx.strokeStyle = col(vTrace(x1, y1))
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke()
    }
    for (let i = 0; i < c.h; i++) {
      const y = (c.y + i + 0.5) * P
      if (mode !== 'tb') { pin(c.x * P, y, (c.x - 0.9) * P, y); pin((c.x + c.w) * P, y, (c.x + c.w + 0.9) * P, y) }
    }
    for (let i = 0; i < c.w; i++) {
      const x = (c.x + i + 0.5) * P
      if (mode !== 'lr') { pin(x, c.y * P, x, (c.y - 0.9) * P); pin(x, (c.y + c.h) * P, x, (c.y + c.h + 0.9) * P) }
    }
  }

  // ── paint: traces (main bus + parallel lanes) ──
  ctx.globalCompositeOperation = 'lighten'
  ctx.lineWidth = LW; ctx.lineCap = 'round'; ctx.lineJoin = 'round'
  const strokePath = (pts: Pt[]) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1]
      ctx.strokeStyle = col(vTrace((a[0] + b[0]) / 2, (a[1] + b[1]) / 2))
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke()
    }
  }
  for (const w of walkers) {
    if (w.pts.length < 2) continue
    strokePath(w.pts)
    for (const off of w.lanes) strokePath(offsetPts(w.pts, off))
  }

  // ── paint: via pads (ring with a drilled hole that goes last) and the power pad under the toggle ──
  const pad = (x: number, y: number, r: number, hole: number, v: number) => {
    ctx.globalCompositeOperation = 'lighten'
    ctx.fillStyle = col(v)
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill()
    ctx.globalCompositeOperation = 'source-over'
    ctx.fillStyle = col(vBase(x, y) + 0.08)
    ctx.beginPath(); ctx.arc(x, y, hole, 0, Math.PI * 2); ctx.fill()
  }
  for (const [x, y] of pads) pad(x, y, P * 0.55, P * 0.2, vTrace(x, y))
  ctx.globalCompositeOperation = 'lighten'
  ctx.strokeStyle = col(0.04); ctx.lineWidth = LW
  ctx.beginPath(); ctx.arc(ox, oy, P * 1.3, 0, Math.PI * 2); ctx.stroke()
  ctx.globalCompositeOperation = 'source-over'

  return cv
}

/**
 * Runs the transition. `apply` must switch the theme synchronously (it is called inside the view transition so the
 * browser can snapshot the old page first).
 *
 * Returns false (and does nothing) when the effect is unavailable; the caller should then switch the theme itself.
 */
export function circuitTheme(origin: Origin, apply: () => void): boolean {
  if (!canCircuit()) return false
  cancelActive?.()

  let applied = false
  // the real orb canvas is hidden while the OLD page is captured (a live copy stands in for it); it must be visible again
  // in the NEW snapshot, so the class is dropped right after the theme has been applied
  const runApply = () => { if (!applied) { applied = true; apply(); root.classList.remove('td-orb-hide') } }

  const root = document.documentElement
  const W = window.innerWidth, H = window.innerHeight

  const mapCanvas = buildCircuitMap(W, H, origin)
  if (!mapCanvas) return false
  const mapUrl = mapCanvas.toDataURL('image/png')

  // ── filter: old page kept where the map value > threshold; a grey rim hugs the cut edge ──
  const NS = 'http://www.w3.org/2000/svg'
  const svg = document.createElementNS(NS, 'svg')
  svg.setAttribute('width', '0'); svg.setAttribute('height', '0'); svg.setAttribute('aria-hidden', 'true')
  svg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden;pointer-events:none'
  const ramp = (id: string) =>
    `<feComponentTransfer in="u" result="${id}"><feFuncA id="${id}-f" type="linear" slope="${-SLOPE}" intercept="${SLOPE * (1 - T_START)}"/></feComponentTransfer>`
  svg.innerHTML =
    '<filter id="td-filter" x="0" y="0" width="1" height="1" filterUnits="objectBoundingBox" primitiveUnits="objectBoundingBox" color-interpolation-filters="sRGB">' +
    `<feImage href="${mapUrl}" x="0" y="0" width="1" height="1" preserveAspectRatio="none" result="m"/>` +
    '<feColorMatrix in="m" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  1 0 0 0 0" result="u"/>' +
    ramp('k') +                                   // not yet cut at all (value > t)
    ramp('k2') +                                  // not yet cut, with the rim removed (value > t + RIM)
    '<feComposite in="k" in2="k2" operator="out" result="band"/>' +
    `<feFlood flood-color="${RIM_COLOR}" result="g"/>` +
    '<feComposite in="g" in2="band" operator="in" result="rim"/>' +
    '<feComposite in="SourceGraphic" in2="k2" operator="in" result="page"/>' +
    '<feMerge><feMergeNode in="rim"/><feMergeNode in="page"/></feMerge></filter>'
  const rampK = svg.querySelector('#k-f') as SVGElement
  const rampK2 = svg.querySelector('#k2-f') as SVGElement

  // live copy of the orb (old colours): its own view-transition layer, filtered like the old page.
  // Its pixel size is set by the orb itself when it starts drawing into it.
  const orbCanvas = document.createElement('canvas')
  orbCanvas.setAttribute('aria-hidden', 'true')
  orbCanvas.style.cssText = `position:fixed;left:0;top:0;width:${W}px;height:${H}px;z-index:2147482999;pointer-events:none;view-transition-name:td-orb`
  let orbLive = false

  let raf = 0
  let vt: VT | null = null
  let done = false
  let tStart = 0
  let vtRunning = true

  const stopOrbLive = () => {
    if (orbLive) { orbLive = false; orbBridge.overlay?.end() }
    orbCanvas.remove()
  }
  const cleanup = () => {
    if (done) return
    done = true
    cancelAnimationFrame(raf)
    root.classList.remove('td-run', 'td-orb-hide')
    root.style.removeProperty('--td-ms')
    stopOrbLive()
    svg.remove()
    if (cancelActive === cancel) cancelActive = null
  }
  const cancel = () => {
    runApply()
    try { vt?.skipTransition() } catch { /* already finished */ }
    cleanup()
  }
  cancelActive = cancel

  const frame = (now: number) => {
    if (done) return

    // The cut has reached the last corner: the old page is completely gone, so end the transition.
    if (now - tStart >= FRONT_END_MS) {
      try { vt?.skipTransition() } catch { /* already finished */ }
      cleanup()
      return
    }

    if (vtRunning) {
      const t = thresholdAt(Math.min(1, (now - tStart) / SWEEP_MS))
      rampK.setAttribute('intercept', String(SLOPE * (1 - t)))
      rampK2.setAttribute('intercept', String(SLOPE * (1 - (t + RIM))))
      raf = requestAnimationFrame(frame)
    } else cleanup()
  }

  // ── go ──
  void (async () => {
    try {
      // let the map image decode so the filter has it on the very first frame
      const probe = new Image()
      probe.src = mapUrl
      await probe.decode().catch(() => undefined)

      document.body.appendChild(svg)
      // orb: from the next frame on a live old-colour copy is drawn into orbCanvas and the real canvas is hidden, so the
      // OLD snapshot has no (frozen) orb in it. Both happen in the same frame, so the mark never blinks.
      if (orbBridge.overlay?.begin(orbCanvas, root.dataset.theme === 'light')) {
        orbLive = true
        document.body.appendChild(orbCanvas)
        root.classList.add('td-orb-hide')
      }
      root.style.setProperty('--td-ms', VT_MS + 'ms')
      root.classList.add('td-run')
      await new Promise<void>(r => requestAnimationFrame(() => r()))
      if (done) { runApply(); return }

      vt = (document as DocWithVT).startViewTransition!(() => { runApply() })
      const onFinished = () => {
        vtRunning = false; stopOrbLive(); root.classList.remove('td-run', 'td-orb-hide')
      }
      vt.finished.then(onFinished, onFinished)
      vt.ready.then(() => {
        tStart = performance.now()
        raf = requestAnimationFrame(frame)
      }, () => { vtRunning = false; tStart = performance.now(); raf = requestAnimationFrame(frame) })
    } catch {
      runApply()
      cleanup()
    }
  })()

  return true
}
