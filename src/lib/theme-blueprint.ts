/**
 * Dark <-> light theme switch with a soft-line blueprint transition. Black and white only.
 *
 * How it works
 *  1. The View Transitions API snapshots the OLD theme. The NEW theme is applied underneath it, live.
 *  2. A fresh drafting sheet is generated on every click and baked into a 3-channel map (see buildBlueprintMap):
 *       R = substrate reveal time (inverted): a soft, circular front growing out of the toggle, like a compass sweep;
 *       G = hairline coverage: a soft anti-aliased drawing of the sheet, at a constant thin width;
 *       B = hairline reveal time: when each piece of each line is etched into the old page.
 *     The hairlines are centre lines and a compass ring at the toggle, the drafting grid, radial construction lines,
 *     compass arcs with a protractor scale, dimension lines with arrowheads, a few circle callouts, and the sheet border
 *     with zone ticks and a title block. They are drawn outward from the toggle (arcs and dimension lines like a pen
 *     moving along them) and keep their thin width until the front swallows them.
 *  3. An SVG filter decides, per pixel, whether the old page or the new page shows: the old page is kept where the
 *     substrate front has not arrived yet, minus the hairlines that are already etched. Nothing is ever painted, so the
 *     only colours on screen are the two page themes, black and white (plus the soft anti-aliased edge between them).
 *
 * Browsers without View Transitions, and users with "reduce motion", get the plain cross-fade (the caller falls back
 * when this returns false).
 *
 * The logo orb keeps moving the whole time (see lib/orb-bridge.ts). The old page is a frozen screenshot, so the orb is
 * left out of it and a LIVE copy of the orb (old colours) is drawn in its own overlay layer, cut by the very same
 * filter.
 */
import { orbBridge } from '@/lib/orb-bridge'

export const SWEEP_MS = 1800   // time for the cut front to cross the page
const VT_MS = 2000             // view-transition lifetime (>= SWEEP_MS)
const T_START = -0.02          // threshold range swept across the 0..1 map
const T_END = 1.06
const SLOPE = 90               // edge softness of the substrate front: lower = softer
const LINE_SLOPE = 50          // softness of a hairline's pen tip as it is drawn: lower = longer fade-in along the line
const LINE_GAIN = 1.7          // pushes the (soft, anti-aliased) hairline coverage towards a full cut at its centre
const MAP_LONG_SIDE = 960      // the map is ~960px on its long side (the browser upscales it when the filter is applied)

// A cell is fully gone once the threshold `t` is >= its value; the last cell has value ~1 (one extra 1/255 covers the
// 8-bit quantisation of the map). The sweep ends at the exact moment t reaches that, so the old page is entirely gone.
const T_LAST = 1 + 1 / 255

// gentle ease: sine ease-in-out with a linear part, so the first hairlines start shooting out right away
const ease = (p: number) => 0.4 * p + 0.6 * (0.5 - Math.cos(Math.PI * p) / 2)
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

export function canBlueprint(): boolean {
  if (typeof document === 'undefined' || typeof window === 'undefined') return false
  if (typeof (document as DocWithVT).startViewTransition !== 'function') return false
  if (typeof Path2D === 'undefined') return false
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false
  return true
}

const clamp = (x: number, lo: number, hi: number) => (x < lo ? lo : x > hi ? hi : x)
const clamp01 = (x: number) => clamp(x, 0, 1)
const rnd = Math.random
const rr = (a: number, b: number) => a + rnd() * (b - a)
const pick = <T>(a: readonly T[]): T => a[Math.floor(rnd() * a.length)]
const TAU = Math.PI * 2
const DEG = Math.PI / 180

type LineOpt = {
  /** how far (in map value) the line is cut ahead of the substrate front at its position */
  lead: number
  /** stroke width in map px */
  w?: number
  /** alternating on/off lengths in map px, e.g. [12, 4] = dashed, [18, 4, 3, 4] = centre line (dash-dot) */
  dash?: readonly number[]
  /** extra delay along the line (0..grow, in map value): the line is drawn from its start to its end */
  grow?: number
}

/**
 * Generates the blueprint sheet as a 3-channel map (all values 0..1, 0 = cut first, 1 = cut last):
 *   R  substrate reveal time, INVERTED (255 - 255*v), so an unpainted/unloaded map means "old page stays";
 *   G  hairline coverage (0 = no line, 255 = line centre), anti-aliased with a soft shoulder;
 *   B  hairline reveal time (255*v), valid wherever G > 0 and extended a few px around every line so that bilinear
 *      upscaling of the map never mixes it with the empty background.
 * Returns null if no 2D canvas is available.
 *
 * Exported only so the layout can be previewed in tests; the app calls blueprintTheme().
 */
export function buildBlueprintMap(W: number, H: number, origin: Origin): HTMLCanvasElement | null {
  const s = Math.max(1, Math.ceil(Math.max(W, H) / MAP_LONG_SIDE))
  const cw = Math.max(16, Math.ceil(W / s)), ch = Math.max(16, Math.ceil(H / s))
  const ox = origin.x / s, oy = origin.y / s

  const cv = document.createElement('canvas')
  cv.width = cw; cv.height = ch
  // CPU-backed on purpose: toDataURL() on a GPU-backed canvas is a synchronous GPU read-back that can block the main
  // thread (and with it the orb) for a long time at the moment of the click
  const ctx = cv.getContext('2d', { willReadFrequently: true })
  if (!ctx) return null

  // drafting unit (map px): ~32 css px on desktop, ~16 on phones
  const U = Math.max(8, Math.round(clamp(W / 60, 16, 34) / s))
  const STEP = Math.max(5, Math.round(U * 0.35))              // pieces a line is cut into (each gets its own reveal time)
  const HAIR = 0.85, MID = 1.25                               // stroke widths in map px (the soft shoulder adds to this)
  const maxD = Math.max(Math.hypot(ox, oy), Math.hypot(cw - ox, oy), Math.hypot(ox, ch - oy), Math.hypot(cw - ox, ch - oy), 1)

  // substrate reveal time: a circular front growing out of the toggle (distance 0 -> 0.3, farthest corner -> 1)
  const vBase = (x: number, y: number) => 0.3 + 0.7 * Math.min(1, Math.sqrt((x - ox) * (x - ox) + (y - oy) * (y - oy)) / maxD)
  const vAt = (x: number, y: number, lead: number) => Math.max(0, vBase(x, y) - lead)

  // ── substrate (R channel): one smooth ramp, no tiles and no noise ──
  const sub = new Uint8ClampedArray(cw * ch)
  const dx2 = new Float32Array(cw)
  for (let x = 0; x < cw; x++) dx2[x] = (x + 0.5 - ox) * (x + 0.5 - ox)
  for (let y = 0, i = 0; y < ch; y++) {
    const dy2 = (y + 0.5 - oy) * (y + 0.5 - oy)
    for (let x = 0; x < cw; x++, i++) sub[i] = Math.round((1 - (0.3 + 0.7 * Math.min(1, Math.sqrt(dx2[x] + dy2) / maxD))) * 255)
  }

  // ── hairlines: geometry is collected, then drawn once into two scratch canvases ──
  //   coverage canvas: every line, one stroke per width (so crossings are not brighter);
  //   time canvas: the same geometry, one fat stroke per (reveal value, width), earliest value wins where they overlap.
  type Pen = { moveTo: (x: number, y: number) => void; lineTo: (x: number, y: number) => void; arc: (x: number, y: number, r: number, a0: number, a1: number, acw: boolean) => void }
  const covPaths = new Map<number, { w: number; path: Path2D }>()
  const timePaths = new Map<number, { b: number; w: number; path: Path2D }>()
  const covFor = (w: number) => {
    const k = Math.round(w * 2)
    let e = covPaths.get(k)
    if (!e) { e = { w, path: new Path2D() }; covPaths.set(k, e) }
    return e.path
  }
  const timeFor = (v: number, w: number) => {
    const b = Math.round(clamp01(v) * 255)
    const key = b * 16 + Math.round(w * 2)
    let e = timePaths.get(key)
    if (!e) { e = { b, w, path: new Path2D() }; timePaths.set(key, e) }
    return e.path
  }
  /** One short stroke that goes into both canvases (ticks, marks). */
  const pathFor = (v: number, w: number): Pen => {
    const tp = timeFor(v, w), cp = covFor(w)
    return {
      moveTo: (x, y) => { tp.moveTo(x, y); cp.moveTo(x, y) },
      lineTo: (x, y) => { tp.lineTo(x, y); cp.lineTo(x, y) },
      arc: (x, y, r, a0, a1, acw) => { tp.arc(x, y, r, a0, a1, acw); cp.arc(x, y, r, a0, a1, acw) },
    }
  }
  const seg = (x0: number, y0: number, x1: number, y1: number, v: number, w: number) => {
    const p = pathFor(v, w); p.moveTo(x0, y0); p.lineTo(x1, y1)
  }

  /**
   * Walks a curve of total length L. For every stretch that is drawn (all of it, or each dash of a dash pattern)
   * whole(a, b) is called once, for the coverage canvas; a solid line is also cut into short pieces, piece(a, b), so
   * that every piece can get its own reveal time and the line is drawn progressively.
   */
  const run = (L: number, o: LineOpt, piece: (a: number, b: number) => void, whole: (a: number, b: number) => void) => {
    if (L < 0.5) return
    if (o.dash && o.dash.length) {
      const pat = o.dash
      for (let a = 0, k = 0; a < L; k++) {
        const d = Math.max(0.5, pat[k % pat.length])
        if (k % 2 === 0) { const b = Math.min(L, a + d); whole(a, b); piece(a, b) }
        a += d
      }
    } else {
      whole(0, L)
      for (let a = 0; a < L; a += STEP) piece(a, Math.min(L, a + STEP))
    }
  }

  const line = (x0: number, y0: number, x1: number, y1: number, o: LineOpt) => {
    const L = Math.hypot(x1 - x0, y1 - y0)
    if (L < 0.5) return
    const ux = (x1 - x0) / L, uy = (y1 - y0) / L
    const w = o.w ?? HAIR
    const cp = covFor(w)
    run(L, o, (a, b) => {
      const m = (a + b) / 2
      const v = vAt(x0 + ux * m, y0 + uy * m, o.lead) + (o.grow ?? 0) * (m / L)
      const tp = timeFor(v, w)
      tp.moveTo(x0 + ux * a, y0 + uy * a); tp.lineTo(x0 + ux * b, y0 + uy * b)
    }, (a, b) => { cp.moveTo(x0 + ux * a, y0 + uy * a); cp.lineTo(x0 + ux * b, y0 + uy * b) })
  }

  /** Circular arc from angle a0 to a1 (radians, y points down). Drawn progressively from a0 to a1. */
  const arc = (cx: number, cy: number, r: number, a0: number, a1: number, o: LineOpt) => {
    const span = a1 - a0
    const L = Math.abs(span) * r
    const w = o.w ?? HAIR
    const cp = covFor(w)
    run(L, o, (a, b) => {
      const aa = a0 + span * (a / L), ab = a0 + span * (b / L), am = (aa + ab) / 2
      const v = vAt(cx + Math.cos(am) * r, cy + Math.sin(am) * r, o.lead) + (o.grow ?? 0) * ((a + b) / 2 / L)
      const tp = timeFor(v, w)
      tp.moveTo(cx + Math.cos(aa) * r, cy + Math.sin(aa) * r)
      tp.arc(cx, cy, r, aa, ab, ab < aa)
    }, (a, b) => {
      const aa = a0 + span * (a / L), ab = a0 + span * (b / L)
      cp.moveTo(cx + Math.cos(aa) * r, cy + Math.sin(aa) * r)
      cp.arc(cx, cy, r, aa, ab, ab < aa)
    })
  }

  const rect = (x0: number, y0: number, x1: number, y1: number, o: LineOpt) => {
    line(x0, y0, x1, y0, o); line(x1, y0, x1, y1, o); line(x1, y1, x0, y1, o); line(x0, y1, x0, y0, o)
  }

  // a small "+" mark
  const plus = (x: number, y: number, arm: number, v: number, w = HAIR) => {
    const p = pathFor(v, w)
    p.moveTo(x - arm, y); p.lineTo(x + arm, y); p.moveTo(x, y - arm); p.lineTo(x, y + arm)
  }

  // distance along a ray from (x, y) in direction (dx, dy) to the edge of the sheet
  const rayLen = (x: number, y: number, dx: number, dy: number) => {
    let t = Infinity
    if (dx > 1e-6) t = Math.min(t, (cw - x) / dx); else if (dx < -1e-6) t = Math.min(t, -x / dx)
    if (dy > 1e-6) t = Math.min(t, (ch - y) / dy); else if (dy < -1e-6) t = Math.min(t, -y / dy)
    return Number.isFinite(t) ? Math.max(0, t) : 0
  }

  const dashDot = [U * 1.5, U * 0.2, 2, U * 0.2] as const
  const mod = (n: number, m: number) => ((n % m) + m) % m

  // ── 1. the toggle: compass rings (the very first thing cut) + long centre lines through it ──
  arc(ox, oy, U * 0.55, 0, TAU, { lead: 2, w: MID })
  const spin = rr(0, TAU)
  arc(ox, oy, U * 1.05, spin, spin + TAU, { lead: 2, w: HAIR, dash: [U * 0.45, U * 0.2] })
  plus(ox, oy, U * 0.3, 0, HAIR)
  line(0, oy, cw, oy, { lead: 0.34, dash: dashDot })
  line(ox, 0, ox, ch, { lead: 0.34, dash: dashDot })

  // ── 2. drafting grid: hairlines every 4 units (major), small "+" marks where the minor lines would cross ──
  const iMin = -Math.ceil(ox / U), iMax = Math.ceil((cw - ox) / U)
  const jMin = -Math.ceil(oy / U), jMax = Math.ceil((ch - oy) / U)
  const arm = Math.max(1.5, U * 0.14)
  for (let i = iMin; i <= iMax; i++) {
    const x = ox + i * U
    if (i !== 0 && mod(i, 4) === 0) line(x, 0, x, ch, { lead: 0.22 })
  }
  for (let j = jMin; j <= jMax; j++) {
    const y = oy + j * U
    if (j !== 0 && mod(j, 4) === 0) line(0, y, cw, y, { lead: 0.22 })
  }
  for (let i = iMin; i <= iMax; i++) {
    if (mod(i, 4) === 0) continue
    const x = ox + i * U
    for (let j = jMin; j <= jMax; j++) {
      if (mod(j, 4) === 0) continue
      const y = oy + j * U
      plus(x, y, arm, vAt(x, y, 0.07))
    }
  }

  // ── 3. radial construction lines every 15 degrees (a random subset), dashed or solid ──
  const dashes: ReadonlyArray<readonly number[] | undefined> = [undefined, [U * 1.2, U * 0.4], [U * 0.5, U * 0.3], dashDot]
  const angles: number[] = []
  for (let k = 0; k < 24; k++) if (k % 6 !== 0) angles.push(k * 15)      // 0/90/180/270 are the centre lines
  for (let n = 0; n < 7 && angles.length; n++) {
    const deg = angles.splice(Math.floor(rnd() * angles.length), 1)[0]
    const dx = Math.cos(deg * DEG), dy = Math.sin(deg * DEG)
    const r0 = U * rr(1.4, 2.6)
    const L = rayLen(ox, oy, dx, dy)
    if (L > r0 + U) line(ox + dx * r0, oy + dy * r0, ox + dx * L, oy + dy * L, { lead: rr(0.24, 0.3), dash: pick(dashes) })
  }

  // ── 4. compass arcs facing the middle of the sheet, drawn progressively, with a protractor scale on one of them ──
  const faceA = Math.atan2(ch / 2 - oy, cw / 2 - ox)
  const rings = 6
  for (let k = 0; k < rings; k++) {
    const r = maxD * (0.1 + (0.8 * (k + rnd() * 0.5)) / rings)
    const half = rr(24, 62) * DEG
    const c = faceA + rr(-35, 35) * DEG
    const fwd = rnd() < 0.5
    arc(ox, oy, r, fwd ? c - half : c + half, fwd ? c + half : c - half, { lead: 0.2, w: k % 3 === 0 ? MID : HAIR, dash: k % 2 ? [U * 1.4, U * 0.3] : undefined, grow: 0.1 })
  }
  {
    const rp = maxD * 0.22, half = 62 * DEG
    arc(ox, oy, rp, faceA - half, faceA + half, { lead: 0.2, w: HAIR, grow: 0.1 })
    const n = 40
    for (let k = 0; k <= n; k++) {
      const a = faceA - half + (2 * half * k) / n
      const major = k % 5 === 0
      const len = major ? U * 0.5 : U * 0.25
      const c = Math.cos(a), sn = Math.sin(a)
      seg(ox + c * rp, oy + sn * rp, ox + c * (rp + len), oy + sn * (rp + len), vAt(ox + c * rp, oy + sn * rp, 0.2) + 0.1 * (k / n), HAIR)
    }
  }

  // ── 5. sheet border (zone ticks + registration marks) and a title block in the lower corner ──
  const M = Math.max(6, Math.round(U * 0.6))
  const fx0 = M, fy0 = M, fx1 = cw - M, fy1 = ch - M
  rect(fx0, fy0, fx1, fy1, { lead: 0.16, w: MID })
  const tick = Math.max(3, U * 0.25)
  for (let i = iMin; i <= iMax; i++) {
    const x = ox + i * U
    if (x <= fx0 + U * 0.5 || x >= fx1 - U * 0.5) continue
    const t = mod(i, 4) === 0 ? tick * 2 : tick
    seg(x, fy0, x, fy0 + t, vAt(x, fy0, 0.14), HAIR); seg(x, fy1, x, fy1 - t, vAt(x, fy1, 0.14), HAIR)
  }
  for (let j = jMin; j <= jMax; j++) {
    const y = oy + j * U
    if (y <= fy0 + U * 0.5 || y >= fy1 - U * 0.5) continue
    const t = mod(j, 4) === 0 ? tick * 2 : tick
    seg(fx0, y, fx0 + t, y, vAt(fx0, y, 0.14), HAIR); seg(fx1, y, fx1 - t, y, vAt(fx1, y, 0.14), HAIR)
  }
  for (const [x, y] of [[fx0, fy0], [fx1, fy0], [fx0, fy1], [fx1, fy1]] as const) {
    arc(x, y, U * 0.38, 0, TAU, { lead: 0.14 })
    line(x - U * 0.8, y, x + U * 0.8, y, { lead: 0.14 })
    line(x, y - U * 0.8, x, y + U * 0.8, { lead: 0.14 })
  }
  {
    const tw = Math.min(cw * 0.4, U * 11), th = U * 3
    const x1 = fx1 - U * 0.7, y1 = fy1 - U * 0.7, x0 = x1 - tw, y0 = y1 - th
    const o: LineOpt = { lead: 0.1 }
    rect(x0, y0, x1, y1, { lead: 0.1, w: MID })
    line(x0, y0 + th / 3, x1, y0 + th / 3, o)
    line(x0 + tw * 0.58, y0 + th / 3, x0 + tw * 0.58, y1, o)
    for (const [fx, fy, fl] of [[0.06, 0.18, 0.5], [0.06, 0.55, 0.38], [0.06, 0.82, 0.3], [0.64, 0.55, 0.24], [0.64, 0.82, 0.3]] as const) {
      const lx = x0 + tw * fx, ly = y0 + th * fy
      line(lx, ly, lx + tw * fl, ly, { lead: 0.1 })
    }
  }

  // ── 6. dimension lines: extension lines, open arrowheads, a text box in the middle; drawn from one end to the other ──
  const dim = (ax: number, ay: number, bx: number, by: number, off: number) => {
    const L = Math.hypot(bx - ax, by - ay)
    if (L < U * 3) return
    const ux = (bx - ax) / L, uy = (by - ay) / L
    const nx = -uy * Math.sign(off), ny = ux * Math.sign(off), d = Math.abs(off)
    const x0 = ax + nx * d, y0 = ay + ny * d, x1 = bx + nx * d, y1 = by + ny * d
    const lead = 0.15, grow = 0.07
    const o: LineOpt = { lead, grow }
    line(ax + nx * U * 0.2, ay + ny * U * 0.2, x0 + nx * U * 0.35, y0 + ny * U * 0.35, { lead })                       // extension lines
    line(bx + nx * U * 0.2, by + ny * U * 0.2, x1 + nx * U * 0.35, y1 + ny * U * 0.35, { lead, grow })
    const gap = Math.min(L * 0.4, U * 3.4)
    const ga = (L - gap) / 2, gb = (L + gap) / 2
    line(x0, y0, x0 + ux * ga, y0 + uy * ga, o)                                                                        // dimension line, broken by the text box
    line(x0 + ux * gb, y0 + uy * gb, x1, y1, { lead, grow })
    const mx = x0 + ux * (L / 2), my = y0 + uy * (L / 2)                                                              // text box with a "text" stroke
    const hw = gap / 2 - 1, hh = U * 0.3
    const corner = (sx: number, sy: number) => [mx + ux * hw * sx + nx * hh * sy, my + uy * hw * sx + ny * hh * sy] as const
    const [c0, c1, c2, c3] = [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)]
    for (const [p, q] of [[c0, c1], [c1, c2], [c2, c3], [c3, c0]] as const) line(p[0], p[1], q[0], q[1], { lead, grow })
    line(mx - ux * hw * 0.55, my - uy * hw * 0.55, mx + ux * hw * 0.55, my + uy * hw * 0.55, { lead, grow })
    for (const [px0, py0, dir] of [[x0, y0, 1], [x1, y1, -1]] as const) {                                              // open arrowheads
      const al = U * 0.6
      for (const sg of [-1, 1]) {
        const ang = Math.atan2(uy, ux) + (dir === 1 ? 0 : Math.PI) + sg * 20 * DEG
        line(px0, py0, px0 + Math.cos(ang) * al, py0 + Math.sin(ang) * al, { lead })
      }
    }
  }
  {
    const n = clamp(Math.round((cw * ch) / (U * U * 130)), 3, 7)
    for (let k = 0; k < n; k++) {
      const horiz = rnd() < 0.5
      const L = U * rr(6, 15)
      const ax = rr(fx0 + U * 2, Math.max(fx0 + U * 2.1, fx1 - U * 2 - (horiz ? L : 0)))
      const ay = rr(fy0 + U * 2, Math.max(fy0 + U * 2.1, fy1 - U * 2 - (horiz ? 0 : L)))
      if (Math.hypot(ax - ox, ay - oy) < U * 4) continue
      const off = (rnd() < 0.5 ? -1 : 1) * U * rr(1.3, 2.4)
      dim(ax, ay, horiz ? ax + L : ax, horiz ? ay : ay + L, off)
    }
  }

  // ── 7. circle callouts: a circle with centre lines and a leader line ending in a numbered balloon ──
  {
    const n = clamp(Math.round((cw * ch) / (U * U * 420)), 1, 3)
    for (let k = 0; k < n; k++) {
      const r = U * rr(1.4, 3)
      const cx = rr(fx0 + U * 4.5, Math.max(fx0 + U * 4.6, fx1 - U * 4.5)), cy = rr(fy0 + U * 4.5, Math.max(fy0 + U * 4.6, fy1 - U * 4.5))
      if (Math.hypot(cx - ox, cy - oy) < U * 6) continue
      const a0 = rr(0, TAU)
      arc(cx, cy, r, a0, a0 + TAU, { lead: 0.12, w: MID, grow: 0.08 })
      arc(cx, cy, r * 0.5, a0 + Math.PI, a0 + Math.PI + TAU, { lead: 0.12, dash: [U * 0.5, U * 0.25], grow: 0.08 })
      const e = r * 1.4
      line(cx - e, cy, cx + e, cy, { lead: 0.13, dash: [r * 0.8, 3, 2, 3] })
      line(cx, cy - e, cx, cy + e, { lead: 0.13, dash: [r * 0.8, 3, 2, 3] })
      const ang = pick([-45, -135, 45, 135]) * DEG
      const lx0 = cx + Math.cos(ang) * r, ly0 = cy + Math.sin(ang) * r
      const lx1 = cx + Math.cos(ang) * (r + U * 2.2), ly1 = cy + Math.sin(ang) * (r + U * 2.2)
      const sx = Math.cos(ang) >= 0 ? 1 : -1, br = U * 0.6
      line(lx0, ly0, lx1, ly1, { lead: 0.12, grow: 0.06 })
      line(lx1, ly1, lx1 + sx * U * 0.8, ly1, { lead: 0.12, grow: 0.06 })
      arc(lx1 + sx * (U * 0.8 + br), ly1, br, 0, TAU, { lead: 0.12 })
    }
  }

  // ── paint ──
  const scratch = (fill: string, k: number) => {    // k = resolution factor against the map
    const c = document.createElement('canvas')
    c.width = Math.ceil(cw * k); c.height = Math.ceil(ch * k)
    const g = c.getContext('2d', { willReadFrequently: true })
    if (!g) return null
    g.fillStyle = fill; g.fillRect(0, 0, c.width, c.height)
    g.setTransform(k, 0, 0, k, 0, 0)                // geometry is in map px whatever the canvas resolution
    g.lineCap = 'round'; g.lineJoin = 'round'
    return g
  }
  const cov = scratch('rgb(0,0,0)', 1)
  const tim = scratch('rgb(0,0,255)', 0.5)           // 255 = "never": an unpainted pixel is not cut by a line. Half resolution is enough: it is a plateau a few px wide around each line
  if (!cov || !tim) return null

  cov.globalCompositeOperation = 'lighten'
  for (const e of covPaths.values()) {               // soft shoulder first, then the core
    cov.strokeStyle = 'rgb(0,70,0)'; cov.lineWidth = e.w + 2.2; cov.stroke(e.path)
  }
  for (const e of covPaths.values()) {
    cov.strokeStyle = 'rgb(0,255,0)'; cov.lineWidth = e.w; cov.stroke(e.path)
  }
  tim.globalCompositeOperation = 'darken'
  for (const e of timePaths.values()) {
    tim.strokeStyle = `rgb(0,0,${e.b})`; tim.lineWidth = e.w + 7; tim.stroke(e.path)
  }

  const tw = tim.canvas.width
  const cd = cov.getImageData(0, 0, cw, ch).data, td = tim.getImageData(0, 0, tw, tim.canvas.height).data
  const out = ctx.createImageData(cw, ch)
  const od = out.data
  for (let y = 0, i = 0, k = 0; y < ch; y++) {
    const trow = (y >> 1) * tw
    for (let x = 0; x < cw; x++, i++, k += 4) {
      od[k] = sub[i]; od[k + 1] = cd[k + 1]; od[k + 2] = td[(trow + (x >> 1)) * 4 + 2]; od[k + 3] = 255
    }
  }
  ctx.putImageData(out, 0, 0)

  return cv
}

// The sheet is generated (and PNG-encoded) ahead of time while the browser is idle, so the click itself does not have
// to stall the page and the orb. One sheet is kept; it is used once, so every switch still draws a different sheet.
let prepared: { key: string; mapUrl: string } | null = null
let pendingKey: string | null = null
const keyOf = (W: number, H: number, o: Origin) => `${W}x${H}@${Math.round(o.x)},${Math.round(o.y)}`

export function prepareBlueprint(origin: Origin): void {
  if (!canBlueprint()) return
  const W = window.innerWidth, H = window.innerHeight
  const key = keyOf(W, H, origin)
  if (prepared?.key === key || pendingKey === key) return
  pendingKey = key
  const build = () => {
    if (pendingKey === key) pendingKey = null
    if (window.innerWidth !== W || window.innerHeight !== H) return      // the window changed meanwhile
    try {
      const c = buildBlueprintMap(W, H, origin)
      if (c) prepared = { key, mapUrl: c.toDataURL('image/png') }
    } catch { /* the click will build it instead */ }
  }
  const ric = (window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback
  if (ric) ric(build, { timeout: 3000 }); else window.setTimeout(build, 500)
}

/**
 * Runs the transition. `apply` must switch the theme synchronously (it is called inside the view transition so the
 * browser can snapshot the old page first).
 *
 * Returns false (and does nothing) when the effect is unavailable; the caller should then switch the theme itself.
 */
export function blueprintTheme(origin: Origin, apply: () => void): boolean {
  if (!canBlueprint()) return false
  cancelActive?.()

  let applied = false
  // the real orb canvas is hidden while the OLD page is captured (a live copy stands in for it); it must be visible again
  // in the NEW snapshot, so the class is dropped right after the theme has been applied
  const runApply = () => { if (!applied) { applied = true; apply(); root.classList.remove('td-orb-hide') } }

  const root = document.documentElement
  const W = window.innerWidth, H = window.innerHeight

  let mapUrl: string
  if (prepared && prepared.key === keyOf(W, H, origin)) mapUrl = prepared.mapUrl
  else {
    const mapCanvas = buildBlueprintMap(W, H, origin)
    if (!mapCanvas) return false
    mapUrl = mapCanvas.toDataURL('image/png')
  }
  prepared = null

  // ── filter: the old page is kept where the substrate front has not arrived (R), except where a hairline (G) has
  //    already been etched (its reveal time in B is behind the threshold) ──
  const NS = 'http://www.w3.org/2000/svg'
  const svg = document.createElementNS(NS, 'svg')
  svg.setAttribute('width', '0'); svg.setAttribute('height', '0'); svg.setAttribute('aria-hidden', 'true')
  svg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden;pointer-events:none'
  const chan = (c: 'r' | 'g' | 'b', id: string) => {      // moves one map channel into alpha
    const row = { r: '1 0 0 0 0', g: '0 1 0 0 0', b: '0 0 1 0 0' }[c]
    return `<feColorMatrix in="m" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  ${row}" result="${id}"/>`
  }
  svg.innerHTML =
    '<filter id="td-filter" x="0" y="0" width="1" height="1" filterUnits="objectBoundingBox" primitiveUnits="objectBoundingBox" color-interpolation-filters="sRGB">' +
    `<feImage href="${mapUrl}" x="0" y="0" width="1" height="1" preserveAspectRatio="none" result="m"/>` +
    chan('r', 'ru') + chan('g', 'gu') + chan('b', 'bu') +
    // substrate: kept while its reveal time (1 - R) is ahead of the threshold
    `<feComponentTransfer in="ru" result="keep"><feFuncA id="td-k" type="linear" slope="${-SLOPE}" intercept="${SLOPE * (1 - T_START)}"/></feComponentTransfer>` +
    // hairlines: coverage (G, with a little gain) times "already etched" (threshold has passed B)
    `<feComponentTransfer in="gu" result="cover"><feFuncA type="linear" slope="${LINE_GAIN}" intercept="0"/></feComponentTransfer>` +
    `<feComponentTransfer in="bu" result="etched"><feFuncA id="td-e" type="linear" slope="${-LINE_SLOPE}" intercept="${LINE_SLOPE * T_START}"/></feComponentTransfer>` +
    '<feComposite in="cover" in2="etched" operator="in" result="slit"/>' +
    '<feComposite in="SourceGraphic" in2="keep" operator="in" result="page"/>' +
    '<feComposite in="page" in2="slit" operator="out"/></filter>'
  const rampK = svg.querySelector('#td-k') as SVGElement
  const rampE = svg.querySelector('#td-e') as SVGElement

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
    prepareBlueprint(origin)                       // have the next sheet ready for the next switch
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
      rampE.setAttribute('intercept', String(LINE_SLOPE * t))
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
