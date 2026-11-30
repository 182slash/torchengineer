'use client'

import { useEffect, useRef } from 'react'
import { orbBridge, type OrbOverlay } from '@/lib/orb-bridge'

/** Shared, mutable energy value — nav items can gently "excite" the mark on hover. */
export const orbState = { energy: 0 }

type Props = { className?: string }

/* ───────────────────────── math ───────────────────────── */

const TAU = Math.PI * 2
const D2R = Math.PI / 180
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
const ease = (u: number) => 1 - (1 - u) ** 3
const MONO = 'ui-monospace, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace'
const MATH = '"Cambria Math", "STIX Two Math", "Times New Roman", Georgia, serif'

type Mat = Float64Array // 3x3, row-major
const newMat = (): Mat => new Float64Array(9)
const rotX = (m: Mat, a: number) => { const c = Math.cos(a), s = Math.sin(a); m[0] = 1; m[1] = 0; m[2] = 0; m[3] = 0; m[4] = c; m[5] = -s; m[6] = 0; m[7] = s; m[8] = c }
const rotY = (m: Mat, a: number) => { const c = Math.cos(a), s = Math.sin(a); m[0] = c; m[1] = 0; m[2] = s; m[3] = 0; m[4] = 1; m[5] = 0; m[6] = -s; m[7] = 0; m[8] = c }
const rotZ = (m: Mat, a: number) => { const c = Math.cos(a), s = Math.sin(a); m[0] = c; m[1] = -s; m[2] = 0; m[3] = s; m[4] = c; m[5] = 0; m[6] = 0; m[7] = 0; m[8] = 1 }
/** o = a · b  (o must not alias a or b) */
const mul = (o: Mat, a: Mat, b: Mat) => {
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) o[r * 3 + c] = a[r * 3] * b[c] + a[r * 3 + 1] * b[3 + c] + a[r * 3 + 2] * b[6 + c]
}

/** engineering notation: 0.0123 → "12.30 mJ" */
function eng(v: number, unit: string, d = 2): string {
  const a = Math.abs(v)
  const sc: [number, string] = a >= 1 || a === 0 ? [1, ''] : a >= 1e-3 ? [1e3, 'm'] : a >= 1e-6 ? [1e6, 'µ'] : [1e9, 'n']
  return `${(v * sc[0]).toFixed(d)} ${sc[1]}${unit}`
}
/** digits roll into place; everything else stays */
function scramble(target: string, p: number): string {
  const keep = Math.floor(p * target.length)
  let out = ''
  for (let i = 0; i < target.length; i++) { const c = target[i]; out += i < keep || !/\d/.test(c) ? c : String((Math.random() * 10) | 0) }
  return out
}
const sgn = (v: number) => (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(2)
const I_NODE = 1.04e-7 // moment of inertia of a node sphere, kg·m² (read-outs only)

/** formulas engraved in each plate's frame, one discipline per plate: mechanics, information, waves */
const STREAMS = [
  'F = ma   ·   τ = I·α   ·   L = r × mv   ·   v² = GM(2/r − 1/a)   ·   T² = 4π²a³/GM   ·   E = −GMm/2a   ·   dA/dt = L/2m   ·   ',
  'C = B·log₂(1 + S/N)   ·   H = −Σ p·log₂ p   ·   P(A|B) = P(B|A)P(A)/P(B)   ·   Q(s,a) ← r + γ·max Q(s′,a′)   ·   π* = argmax E[Σ γᵗ·r]   ·   ',
  '∇×E = −∂B/∂t   ·   ∇·B = 0   ·   iħ ∂ψ/∂t = Ĥψ   ·   ψ = A·e^{i(kx − ωt)}   ·   E = hν   ·   λ = c/ν   ·   Δx·Δp ≥ ħ/2   ·   ',
]
const STREAM_V = [13, 17, 11] // px / s
const LINK_FORMULAS = ['∂²ψ/∂t² = c²∇²ψ', 'τ = d / c']

/* ───────────────────────── wire-frame geometry ───────────────────────── */

type W = 0 | 1 | 2 // line weight: 0 hairline, 1 normal, 2 strong
type Poly = { p: Float32Array; n: number; closed: boolean; w: W }

class Geo {
  polys: Poly[] = []
  add(pts: number[], closed: boolean, w: W) {
    this.polys.push({ p: Float32Array.from(pts), n: pts.length / 3, closed, w })
  }
  seg(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, w: W) {
    this.add([x0, y0, z0, x1, y1, z1], false, w)
  }
}

/* ───────────────────────── the mark (own frame, faces +z) ─────────────────────────
 * Measured from the supplied artwork (2545 × 2576 px): three 714 px squares with a 64 px stroke,
 * three Ø332 px nodes and two 57 px links. LS converts artwork pixels to scene units (the mark is 1.9 tall).
 */
const LS = 0.95 / 1073.5
const lx = (px: number) => (px - 1260) * LS
const ly = (py: number) => (py - 1287.5) * LS
const SQ_H = 357 * LS // square half size (outer edge)
const SQ_T = 64 * LS // square stroke
const NODE_R = 166 * LS // node radius
const LINK_HW = 28.5 * LS // link half width
const PLATE_Z = 0.05 // half thickness of a square plate
const LINK_Z = 0.03 // half thickness of a link bar
const SQUARES: Array<[number, number]> = [[lx(597), ly(1289)], [lx(1922), ly(569)], [lx(1922), ly(2004)]] // left, top-right, bottom-right
const NODES: Array<[number, number]> = [[lx(919), ly(1283)], [lx(1593), ly(569)], [lx(1574), ly(2006)]] // hub, top, bottom
const LINKS: Array<[number, number]> = [[0, 1], [0, 2]] // hub → top, hub → bottom
// the mark is locked face-front; this tiny fixed lean only gives the plates their thickness (set both to 0 for perfectly flat)
const LOCK_YAW = -0.085, LOCK_PIT = -0.055

/** one square of the mark: a bolted plate with mitred corners, a mid-stroke line and a ruler scale on its outer edge */
function buildPlate(small: boolean): Geo {
  const g = new Geo()
  const o = SQ_H, i = SQ_H - SQ_T, m = (o + i) / 2, z = PLATE_Z
  const loop = (r: number, zz: number, w: W) => g.add([-r, -r, zz, r, -r, zz, r, r, zz, -r, r, zz], true, w)
  loop(o, z, 2); loop(i, z, 2); loop(o, -z, 1); loop(i, -z, 1); loop(m, z, 0)
  const ngon = (x: number, y: number, r: number, n: number, w: W) => {
    const pts: number[] = []
    for (let k = 0; k < n; k++) { const a = (TAU * k) / n + Math.PI / n; pts.push(x + Math.cos(a) * r, y + Math.sin(a) * r, z + 0.002) }
    g.add(pts, true, w)
  }
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
    g.seg(sx * o, sy * o, -z, sx * o, sy * o, z, 1) // through-edges
    g.seg(sx * i, sy * i, -z, sx * i, sy * i, z, 0)
    g.seg(sx * i, sy * i, z, sx * o, sy * o, z, 0) // mitre joints, front and back
    g.seg(sx * i, sy * i, -z, sx * o, sy * o, -z, 0)
    ngon(sx * m, sy * m, 0.021, 6, 2) // hex bolt
    if (!small) ngon(sx * m, sy * m, 0.009, 8, 1)
  }
  // ruler scale along the outer edge
  const N = small ? 12 : 24
  for (let k = 0; k <= N; k++) {
    const u = -o + (2 * o * k) / N, major = k % 6 === 0
    const l = major ? 0.054 : k % 2 === 0 ? 0.03 : 0.017, w: W = major ? 1 : 0
    g.seg(u, -o, 0, u, -o - l, 0, w); g.seg(u, o, 0, u, o + l, 0, w)
    g.seg(-o, u, 0, -o - l, u, 0, w); g.seg(o, u, 0, o + l, u, 0, w)
  }
  return g
}

/** one node: a small segmented sphere, pole towards the viewer, with a belt scale on its equator */
function buildNode(small: boolean): Geo {
  const g = new Geo()
  const sp = (th: number, ph: number, r = 1): [number, number, number] => [NODE_R * r * Math.sin(th) * Math.cos(ph), NODE_R * r * Math.sin(th) * Math.sin(ph), NODE_R * r * Math.cos(th)]
  const nr = small ? 32 : 52
  for (const d of [30, 52, 72, 90, 108, 128, 150]) {
    const th = d * D2R, pts: number[] = []
    for (let i = 0; i < nr; i++) pts.push(...sp(th, (TAU * i) / nr))
    g.add(pts, true, d === 90 ? 2 : d === 52 || d === 128 ? 1 : 0)
  }
  const nm = small ? 8 : 12, ns = 12
  for (let j = 0; j < nm; j++) {
    const ph = (TAU * j) / nm, pts: number[] = []
    for (let i = 0; i <= ns; i++) pts.push(...sp(8 * D2R + (164 * D2R * i) / ns, ph))
    g.add(pts, false, j % 3 === 0 ? 1 : 0)
  }
  for (let i = 0; i < 48; i++) {
    const ph = i * 7.5 * D2R, major = i % 6 === 0
    const l = major ? 0.32 : i % 2 === 0 ? 0.16 : 0.09
    const a = sp(Math.PI / 2, ph, 1), b = sp(Math.PI / 2, ph, 1 + l)
    g.seg(a[0], a[1], a[2], b[0], b[1], b[2], major ? 2 : 1)
  }
  return g
}

/**
 * Blueprint Torch mark (Canvas 2D, no dependencies) — locked face-front and centred.
 * Three bolted square plates with mitred corners and ruler scales, three segmented sphere nodes with belt scales and
 * two ribbed bus links, all drawn as soft depth-shaded blueprint lines.
 * It assembles itself on load, then idles calmly: a signal leaves the hub, runs down both links and lights each node
 * and its plate; the node spheres turn slowly. Hovering a nav item quickens it a touch.
 * The maths lives on the boxes: formulas are engraved in each plate's frame and scroll slowly around it, a light traces
 * the frame when its node fires, each link carries a travelling wave, and every plate has a title block of live physics
 * read-outs (ω, E = ½Iω², L = Iω · Shannon capacity, entropy · wave phase, wavelength) driven by the animation's real state.
 * Pauses off-screen, honours prefers-reduced-motion. Black & white, follows the light/dark theme.
 */
export function Orb({ className }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const host = canvas?.parentElement
    if (!canvas || !host) return
    const mainCtx = canvas.getContext('2d')
    if (!mainCtx) return
    let ctx: CanvasRenderingContext2D = mainCtx // swapped to the overlay's context for the transition's live copy

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let w = 0, h = 0, dpr = 1, cx = 0, cy = 0, U = 160, small = false, sc = 1
    let raf = 0, visible = true
    const nav = navigator as Navigator & { deviceMemory?: number }
    const weak = (nav.hardwareConcurrency > 0 && nav.hardwareConcurrency <= 4) || (!!nav.deviceMemory && nav.deviceMemory <= 4)
    let lastDraw = 0 // small screens are capped at ~30 fps
    const persp = 4.6
    let ink = '255,255,255', bgc = '0,0,0'

    let plateGeo = new Geo(), nodeGeo = new Geo()
    let builtFor: boolean | null = null

    /* theme-switch overlay: a second, live copy of the mark in the OLD theme's colours (see lib/orb-bridge.ts) */
    let ov: { cv: HTMLCanvasElement; c: CanvasRenderingContext2D; light: boolean; fresh: boolean } | null = null

    /* live state */
    let boost = 0, cyc = 0, linkPhase = 0, wp = 0, streamT = 0, tNow = 0
    const fls = [0, 0, 0] // per-box flash: each plate shines in turn
    const nfl = [0, 0, 0] // per-node glow
    // the exact moments the light ARRIVES at each box's circle (they match the ends of the travelling pulses below):
    // hub box ← top link at 0.50 and ← bottom link at 0.98, top box at 0.30, bottom box at 0.74
    const ARR: number[][] = [[0.5, 0.98], [0.3], [0.74]]
    const hitAt = [-1, -1, -1] // when the energy last reached each box
    const spin = [0.4, 2.1, 3.7], omega = [0, 0, 0] // node spin angle (rad) and rate (rad/s)

    /* matrices */
    const Ml = newMat(), Mt = newMat(), Mu = newMat(), Mq = newMat(), Mr = newMat()
    const sv = [0, 0, 0], p2 = [0, 0], p3 = [0, 0], O0 = [0, 0, 0]

    /* batched, depth-bucketed stroking */
    const NB = 6, ZMIN = -2.3, ZMAX = 1.6
    const BIN_A = [0.16, 0.24, 0.34, 0.48, 0.66, 0.9]
    const W_MUL = [0.62, 1, 1.45]
    const W_LW = [0.7, 0.85, 1.1]
    let paths: Path2D[] = []
    const used = new Uint8Array(NB * 3)
    let extras: Array<{ p: Path2D; a: number; lw: number }> = []
    const SX = new Float32Array(1024), SY = new Float32Array(1024), SZ = new Float32Array(1024)
    let zb = 0 // depth bias: the mark is drawn as if it sat in front, so its lines stay crisp

    const begin = () => {
      if (paths.length !== NB * 3) { paths = []; for (let i = 0; i < NB * 3; i++) paths.push(new Path2D()) }
      else for (let i = 0; i < NB * 3; i++) if (used[i]) paths[i] = new Path2D()
      used.fill(0)
      extras = []
    }
    const flush = () => {
      for (let wi = 0; wi < 3; wi++) {
        ctx.lineWidth = W_LW[wi]
        for (let z = 0; z < NB; z++) {
          const i = z + NB * wi
          if (!used[i]) continue
          ctx.strokeStyle = `rgba(${ink},${Math.min(1, BIN_A[z] * W_MUL[wi])})`
          ctx.stroke(paths[i])
        }
      }
      for (const e of extras) { ctx.lineWidth = e.lw; ctx.strokeStyle = `rgba(${ink},${e.a})`; ctx.stroke(e.p) }
    }
    const bin = (zc: number) => clamp((((zc + zb - ZMIN) / (ZMAX - ZMIN)) * NB) | 0, 0, NB - 1)

    const emitPoly = (P: Poly, m: Mat, ox: number, oy: number, oz: number, gf = 1) => {
      const n = P.n, p = P.p
      for (let i = 0; i < n; i++) {
        const x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2]
        const X = m[0] * x + m[1] * y + m[2] * z + ox, Y = m[3] * x + m[4] * y + m[5] * z + oy, Z = m[6] * x + m[7] * y + m[8] * z + oz
        const k = persp / (persp - Z)
        SX[i] = cx + X * U * k; SY[i] = cy + Y * U * k; SZ[i] = Z
      }
      const segs = P.closed ? n : n - 1
      const lim = segs * gf // growth: only the first part of the line is drawn
      let last = -1
      for (let s = 0; s < segs && s < lim; s++) {
        const a = s, b = s + 1 === n ? 0 : s + 1, fr = Math.min(1, lim - s)
        const bi = bin((SZ[a] + SZ[b]) * 0.5) + NB * P.w
        const path = paths[bi]
        if (bi !== last) { path.moveTo(SX[a], SY[a]); last = bi; used[bi] = 1 }
        path.lineTo(SX[a] + (SX[b] - SX[a]) * fr, SY[a] + (SY[b] - SY[a]) * fr)
      }
    }
    /** gr = growth 0..1: every line starts at 10 % of its length and draws itself out to 100 %, each a little after the last */
    const emitGeo = (g: Geo, m: Mat, ox = 0, oy = 0, oz = 0, gr = 1) => {
      if (gr >= 0.999) { for (const P of g.polys) emitPoly(P, m, ox, oy, oz); return }
      if (gr <= 0) return
      const np = g.polys.length
      for (let i = 0; i < np; i++) {
        const f = clamp(gr * 1.4 - (i / np) * 0.4, 0, 1)
        if (f > 0) emitPoly(g.polys[i], m, ox, oy, oz, 0.1 + 0.9 * f)
      }
    }
    const emitPts = (pts: number[], closed: boolean, wt: W, m: Mat, ox = 0, oy = 0, oz = 0) =>
      emitPoly({ p: Float32Array.from(pts), n: pts.length / 3, closed, w: wt }, m, ox, oy, oz)
    const emitSeg = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, wt: W, m: Mat) => {
      const X0 = m[0] * x0 + m[1] * y0 + m[2] * z0, Y0 = m[3] * x0 + m[4] * y0 + m[5] * z0, Z0 = m[6] * x0 + m[7] * y0 + m[8] * z0
      const X1 = m[0] * x1 + m[1] * y1 + m[2] * z1, Y1 = m[3] * x1 + m[4] * y1 + m[5] * z1, Z1 = m[6] * x1 + m[7] * y1 + m[8] * z1
      const k0 = persp / (persp - Z0), k1 = persp / (persp - Z1)
      const bi = bin((Z0 + Z1) * 0.5) + NB * wt
      used[bi] = 1
      paths[bi].moveTo(cx + X0 * U * k0, cy + Y0 * U * k0)
      paths[bi].lineTo(cx + X1 * U * k1, cy + Y1 * U * k1)
    }
    const emitCustom = (pts: number[], closed: boolean, m: Mat, ox: number, oy: number, oz: number, a: number, lw: number) => {
      const p = new Path2D()
      const n = pts.length / 3
      for (let i = 0; i < n; i++) {
        const x = pts[i * 3], y = pts[i * 3 + 1], z = pts[i * 3 + 2]
        const X = m[0] * x + m[1] * y + m[2] * z + ox, Y = m[3] * x + m[4] * y + m[5] * z + oy, Z = m[6] * x + m[7] * y + m[8] * z + oz
        const k = persp / (persp - Z)
        if (i === 0) p.moveTo(cx + X * U * k, cy + Y * U * k); else p.lineTo(cx + X * U * k, cy + Y * U * k)
      }
      if (closed) p.closePath()
      extras.push({ p, a, lw })
    }
    /** m · (x,y,z) into out */
    const xf = (m: Mat, x: number, y: number, z: number, out: number[]) => {
      out[0] = m[0] * x + m[1] * y + m[2] * z; out[1] = m[3] * x + m[4] * y + m[5] * z; out[2] = m[6] * x + m[7] * y + m[8] * z
    }
    const projTo = (X: number, Y: number, Z: number, out: number[]) => {
      const k = persp / (persp - Z)
      out[0] = cx + X * U * k; out[1] = cy + Y * U * k
      return Z
    }
    /** project a point of a part placed with matrix m at camera-space offset o; returns its depth */
    const projP = (m: Mat, o: number[], x: number, y: number, z: number, out: number[]) => {
      const X = m[0] * x + m[1] * y + m[2] * z + o[0], Y = m[3] * x + m[4] * y + m[5] * z + o[1], Z = m[6] * x + m[7] * y + m[8] * z + o[2]
      return projTo(X, Y, Z, out)
    }
    const quad = (m: Mat, o: number[], pts: number[], path: Path2D) => {
      for (let i = 0; i < pts.length; i += 3) {
        projP(m, o, pts[i], pts[i + 1], pts[i + 2], p2)
        if (i === 0) path.moveTo(p2[0], p2[1]); else path.lineTo(p2[0], p2[1])
      }
      path.closePath()
    }
    const loopPts = (r: number, z: number) => [-r, -r, z, r, -r, z, r, r, z, -r, r, z]

    /* ── live read-outs on the boxes ── */
    const cap = (i: number, t: number) => 2.4 * Math.log2(1 + Math.pow(10, (13 + 17 * fls[i] + 1.5 * Math.sin(t / 1.7 + i)) / 10))
    const entropy = () => {
      const q = fls.map(f => 0.35 + f), sum = q[0] + q[1] + q[2]
      return -q.reduce((a, x) => a + (x / sum) * Math.log2(x / sum), 0)
    }
    const wrapPi = (v: number) => ((((v + Math.PI) % TAU) + TAU) % TAU) - Math.PI
    type Pair = { f: string; val: () => string; target: string; shown: string; start: number; dur: number; next: number; lastRoll: number }
    const mkPair = (f: string, val: () => string): Pair => ({ f, val, target: '', shown: '', start: 0, dur: 700, next: 0, lastRoll: 0 })
    const PAIRS: Pair[][] = [
      [mkPair('ω = dθ/dt', () => `${omega[0].toFixed(3)} rad/s`), mkPair('E = ½Iω²', () => eng(0.5 * I_NODE * omega[0] ** 2, 'J')), mkPair('L = Iω', () => eng(I_NODE * omega[0], 'N·m·s'))],
      [mkPair('C = B·log₂(1+S/N)', () => `${cap(1, tNow * 1000).toFixed(1)} Gb/s`), mkPair('H = −Σp·log₂p', () => `${entropy().toFixed(2)} bit`)],
      [mkPair('φ = kx − ωt', () => `${sgn(wrapPi(-wp))} rad`), mkPair('λ = c/ν', () => `${(29.979 / (2.4 + 0.12 * fls[2])).toFixed(2)} cm`)],
    ]
    const wcache = new Map<string, number>()
    const mw = (str: string) => { const k = ctx.font + '|' + str; let v = wcache.get(k); if (v === undefined) { v = ctx.measureText(str).width; if (wcache.size > 300) wcache.clear(); wcache.set(k, v) } return v }
    /** point on a square outline of half-size r, f ∈ [0,1), clockwise from the top-left corner */
    const perim = (r: number, f: number, out: number[]) => {
      const u = (((f % 1) + 1) % 1) * 4, side = Math.floor(u), q = (u - side) * 2 * r - r
      if (side === 0) { out[0] = q; out[1] = -r } else if (side === 1) { out[0] = r; out[1] = q } else if (side === 2) { out[0] = -q; out[1] = r } else { out[0] = -r; out[1] = -q }
    }
    const pp = [0, 0]

    const setup = () => {
      if (builtFor === small) return
      builtFor = small
      plateGeo = buildPlate(small); nodeGeo = buildNode(small)
    }

    /** the first layout slot that is actually showing (the phone spacer is display:none on desktop and vice versa) */
    const findAnchor = (): Element | null => {
      for (const e of Array.from(host.querySelectorAll('[data-orb-anchor]'))) if (e.getBoundingClientRect().height > 0) return e
      return null
    }
    const resize = () => {
      const r = host.getBoundingClientRect()
      w = Math.max(1, r.width); h = Math.max(1, r.height)
      dpr = weak ? 1 : Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr)
      canvas.style.width = w + 'px'; canvas.style.height = h + 'px'
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      small = w < 1024
      if (small) {
        const R = Math.min(w * 0.3, w >= 640 ? 180 : 130)
        cx = w / 2; cy = R * 1.42 + 95
        // centre the mark on the layout's spacer so it sits right above the headline
        const a = findAnchor()
        U = R * 0.84
        if (a) {
          const ar = a.getBoundingClientRect()
          if (ar.height > 0) {
            cy = ar.top - r.top + ar.height / 2
            // sized to sit in the slot with breathing space all round, large enough for the engraved formulas to stay legible
            U = Math.max(U, Math.min((ar.height - 40) / 2.1, (w - 70) / 2.0))
          }
        }
      } else {
        // desktop: the mark is smaller than it used to be (it was 0.27 of the short side) so the NanoLab bar fits under it;
        // when the layout offers a slot (data-orb-anchor, the middle cell above the bar) it is centred and fitted inside it
        cx = w / 2; cy = h * 0.4; U = Math.min(w, h) * 0.2
        const a = findAnchor()
        if (a) {
          const ar = a.getBoundingClientRect()
          cy = ar.top - r.top + ar.height / 2
          U = Math.max(60, Math.min(U, (ar.height - 28) / 2.2))
        }
      }
      sc = clamp(U / 175, 0.7, 1.25)
      setup()
    }
    const ro = new ResizeObserver(resize); ro.observe(host); host.querySelectorAll('[data-orb-anchor]').forEach(e => ro.observe(e)); resize()
    const io = new IntersectionObserver(([en]) => { visible = en.isIntersecting })
    io.observe(host)

    const t0 = performance.now()
    let last = t0
    rotY(Mt, LOCK_YAW); rotX(Mu, LOCK_PIT); mul(Ml, Mu, Mt) // the locked pose, fixed for good

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame)
      if (!visible) return
      if (small && !(ov && ov.fresh) && now - lastDraw < 30) return // ~30 fps on phones/tablets; desktop stays at full rate
      lastDraw = now
      const dt = Math.min(0.05, (now - last) / 1000); last = now
      const light = document.documentElement.dataset.theme === 'light'
      const t = reduce ? 9 : (now - t0) / 1000
      const gA = reduce ? 1 : clamp(t / 0.9, 0, 1)
      boost += (orbState.energy - boost) * (1 - Math.exp(-dt * 3.5))
      const speed = 1 + 0.9 * boost

      /* growth on load: every line draws itself from 10 % to 100 % — hub node, links, plates, branch nodes */
      const pr = (d: number, D: number) => clamp((t - d) / D, 0, 1)
      const pPlate = [ease(pr(0.45, 1.5)), ease(pr(0.7, 1.5)), ease(pr(0.95, 1.5))]
      const pLink = [ease(pr(0.5, 1.2)), ease(pr(0.75, 1.2))]
      const pNode = [ease(pr(0, 1.1)), ease(pr(1.1, 1.0)), ease(pr(1.35, 1.0))]

      /* signal cycle: the hub fires, packets run down both links, each node lights its plate */
      const prevCyc = cyc
      if (reduce) cyc = 0.3
      else if (t > 2.6) cyc = (cyc + (dt * speed) / 11) % 1
      const fl = (tp: number) => { let d = cyc - tp; if (d < 0) d += 1; return Math.exp(-d * 6) }
      // the moment the energy arrives at a box: its readouts scramble into fresh values
      if (!reduce && t > 2.6) for (let i = 0; i < 3; i++) {
        for (const tp of ARR[i]) {
          if (prevCyc <= cyc ? prevCyc < tp && tp <= cyc : tp > prevCyc || tp <= cyc) hitAt[i] = now
        }
      }
      // each box shines at the moment the light reaches its circle (the hub box twice per loop: once from each link)
      for (let i = 0; i < 3; i++) fls[i] = Math.max(...ARR[i].map(fl))
      nfl[0] = Math.max(fls[0], 0.5 * fl(0.04)); nfl[1] = fls[1]; nfl[2] = fls[2]
      linkPhase += dt * 0.9 * speed
      tNow = t
      wp += dt * 3.1 * speed
      streamT += dt * speed
      for (let i = 0; i < 3; i++) { omega[i] = 0.28 * [1, 1.18, 0.86][i] * (1 + 1.4 * boost); if (!reduce) spin[i] += (i === 1 ? -1 : 1) * omega[i] * dt }

      /** one full paint of the mark into the current `ctx`, in the light or dark palette */
      const drawScene = (light: boolean) => {
        ink = light ? '17,17,17' : '255,255,255'; bgc = light ? '255,255,255' : '0,0,0'
        ctx.clearRect(0, 0, w, h)
        ctx.globalAlpha = 1
        ctx.lineJoin = 'round'
        ctx.lineCap = 'butt'
        zb = 0.96 // the mark is drawn as if it sat in front, so its lines stay crisp

        const fsF = clamp(SQ_T * U * 0.6, 0, 9)
        const fsR = small ? Math.max(fsF, 6) : fsF // read-outs get a touch more size on phones
        const showText = fsF >= 4.4
        const tA = reduce ? 1 : clamp((t - 2.3) / 1.2, 0, 1)

        /* ═══ square plates: fly in with a little twist, light up when their node receives a signal ═══ */
        for (let i = 0; i < 3; i++) {
          const p = pPlate[i]
          if (p < 0.002) continue
          const fx = SQUARES[i][0], fy = SQUARES[i][1]
          for (let k = 0; k < 9; k++) Mq[k] = Ml[k]
          xf(Ml, fx, fy, 0, sv)
          ctx.globalAlpha = gA
          const face = new Path2D()
          quad(Mq, sv, loopPts(SQ_H, PLATE_Z), face); quad(Mq, sv, loopPts(SQ_H - SQ_T, PLATE_Z), face)
          const fa = clamp((p - 0.45) / 0.55, 0, 1) // the faces fill in once the lines have drawn
          ctx.fillStyle = `rgba(${bgc},${0.7 * fa})`; ctx.fill(face, 'evenodd')
          ctx.fillStyle = `rgba(${ink},${(0.045 + 0.2 * fls[i]) * fa})`; ctx.fill(face, 'evenodd')
          begin()
          emitGeo(plateGeo, Mq, sv[0], sv[1], sv[2], p)
          if (fls[i] > 0.03 && p > 0.99) {
            emitCustom(loopPts(SQ_H, PLATE_Z + 0.003), true, Mq, sv[0], sv[1], sv[2], Math.min(1, 0.9 * fls[i]), 1.6)
            emitCustom(loopPts(SQ_H - SQ_T, PLATE_Z + 0.003), true, Mq, sv[0], sv[1], sv[2], Math.min(1, 0.9 * fls[i]), 1.6)
          }
          flush()

          if (p < 0.99) continue
          /* formulas on the box: drawn on the plate's face (affine from the locked pose); local units are screen px at scale U */
          ctx.globalAlpha = gA * tA
          xf(Ml, fx, fy, PLATE_Z, sv)
          const k = persp / (persp - sv[2])
          ctx.save()
          ctx.transform(Ml[0] * k, Ml[3] * k, Ml[1] * k, Ml[4] * k, cx + sv[0] * U * k, cy + sv[1] * U * k)
          const o = SQ_H, m = SQ_H - SQ_T / 2
          // a light traces the outer frame after the node fires
          let ud = 1; for (const a of ARR[i]) { let d = cyc - a; if (d < 0) d += 1; if (d < ud) ud = d } // time since the latest arrival
          const u = reduce ? -1 : ud / 0.4
          if (u > 0 && u < 1) {
            const N = 16, fade = Math.min(1, u * 6, (1 - u) * 3)
            ctx.lineWidth = 1.5
            for (let kk = 0; kk < N; kk++) {
              perim(o, u - (kk / N) * 0.18, pp); const x0 = pp[0] * U, y0 = pp[1] * U
              perim(o, u - ((kk + 1) / N) * 0.18, pp)
              ctx.strokeStyle = `rgba(${ink},${0.85 * fade * (1 - kk / N) ** 1.6})`
              ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(pp[0] * U, pp[1] * U); ctx.stroke()
            }
          }
          if (showText) {
            ctx.textBaseline = 'middle'; ctx.textAlign = 'left'
            // engraving: one stream, drawn once per side of the frame and clipped to it
            ctx.font = `italic ${fsF}px ${MATH}`
            const P = mw(STREAMS[i]), len = 2 * m * U, scroll = reduce ? 0 : streamT * STREAM_V[i]
            for (let sd = 0; sd < 4; sd++) {
              ctx.save()
              const corner = [[-m, -m], [m, -m], [m, m], [-m, m]][sd]
              ctx.translate(corner[0] * U, corner[1] * U); ctx.rotate((sd * Math.PI) / 2)
              ctx.beginPath(); ctx.rect(0, -SQ_T * U * 0.5, len, SQ_T * U); ctx.clip()
              ctx.fillStyle = `rgba(${ink},${0.4 + 0.35 * fls[i]})`
              let x = ((((scroll - sd * len) % P) + P) % P) - P
              for (; x < len; x += P) ctx.fillText(STREAMS[i], x, 0.5)
              ctx.restore()
            }
            // title block in the free strip beside the node, reading upwards
            const inner = SQ_H - SQ_T, ndx = NODES[i][0] - fx
            const x0 = i === 0 ? -inner : ndx + NODE_R * 1.12, x1 = i === 0 ? ndx - NODE_R * 1.12 : inner
            const wpx = (x1 - x0 - (small ? 0.012 : 0.03)) * U, lh = fsR * (small ? 1.25 : 1.45)
            const pairs = PAIRS[i], rows = Math.min(pairs.length, Math.floor(wpx / (lh * 2)))
            if (rows >= 1) {
              ctx.translate(((x0 + x1) / 2) * U, 0); ctx.rotate(-Math.PI / 2)
              ctx.textAlign = 'center'
              const top = -((rows * 2 - 1) * lh) / 2
              for (let r = 0; r < rows; r++) {
                const P2 = pairs[r]
                if (!P2.target) { P2.target = P2.shown = P2.val() } // first appearance: quiet, no scramble
                if (hitAt[i] > 0 && P2.start < hitAt[i] + r * 140) {
                  // energy has just hit this box: fetch fresh values and let the digits roll in
                  P2.target = P2.val(); P2.start = hitAt[i] + r * 140; P2.dur = 650 + r * 120
                }
                if (reduce) P2.shown = P2.target
                else {
                  const pr2 = (now - P2.start) / P2.dur
                  if (pr2 >= 1) P2.shown = P2.target
                  else if (pr2 >= 0 && now - P2.lastRoll > 45) { P2.shown = scramble(P2.target, pr2); P2.lastRoll = now }
                }
                const y = top + r * 2 * lh
                ctx.font = `italic ${fsR}px ${MATH}`; ctx.fillStyle = `rgba(${ink},0.5)`; ctx.fillText(P2.f, 0, y)
                ctx.font = `${fsR}px ${MONO}`; ctx.fillStyle = `rgba(${ink},0.88)`; ctx.fillText(P2.shown, 0, y + lh)
              }
            }
          }
          ctx.restore()
        }

        /* ═══ links: ribbed bus bars growing out of the hub, ribs scroll away from it; a wave travels inside ═══ */
        for (let l = 0; l < 2; l++) {
          const p = pLink[l]
          if (p < 0.002) continue
          const a = LINKS[l][0], b = LINKS[l][1]
          const ax = NODES[a][0], ay = NODES[a][1], dx = NODES[b][0] - ax, dy = NODES[b][1] - ay
          const L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, nx = -uy * LINK_HW, ny = ux * LINK_HW
          const Lg = L * p
          ctx.globalAlpha = gA * Math.min(1, p * 2)
          const face = new Path2D()
          quad(Ml, O0, [ax - nx, ay - ny, LINK_Z, ax + nx, ay + ny, LINK_Z, ax + ux * Lg + nx, ay + uy * Lg + ny, LINK_Z, ax + ux * Lg - nx, ay + uy * Lg - ny, LINK_Z], face)
          ctx.fillStyle = `rgba(${bgc},0.7)`; ctx.fill(face)
          ctx.fillStyle = `rgba(${ink},0.06)`; ctx.fill(face)
          begin()
          for (const sn of [-1, 1]) for (const sz of [-1, 1]) {
            emitSeg(ax + nx * sn, ay + ny * sn, sz * LINK_Z, ax + ux * Lg + nx * sn, ay + uy * Lg + ny * sn, sz * LINK_Z, sz > 0 ? 2 : 1, Ml)
          }
          emitSeg(ax, ay, LINK_Z, ax + ux * Lg, ay + uy * Lg, LINK_Z, 0, Ml)
          const spc = 0.085
          for (let s = (linkPhase % 1) * spc; s < Lg; s += spc) {
            if (s < NODE_R * 0.8 || s > L - NODE_R * 0.8) continue
            const x = ax + ux * s, y = ay + uy * s
            emitPts([x - nx, y - ny, -LINK_Z, x + nx, y + ny, -LINK_Z, x + nx, y + ny, LINK_Z, x - nx, y - ny, LINK_Z], true, 0, Ml)
          }
          flush()
          if (p < 0.99) continue
          // energy transfer as light only (no dots): the shine swells along the bar's core and both rails, with a soft halo
          const sPos: number[] = [], sAmp: number[] = []
          const hop = (u: number, rev: boolean) => {
            if (u <= 0 || u >= 1) return
            const e = u * u * (3 - 2 * u)
            sPos.push(rev ? 1 - e : e); sAmp.push(Math.min(1, u * 5, (1 - u) * 5))
          }
          if (l === 0) { hop((cyc - 0.04) / 0.26, false); hop((cyc - 0.33) / 0.17, true) }
          else { hop((cyc - 0.5) / 0.24, false); hop((cyc - 0.8) / 0.18, true) }
          // energy transfer as light moving *through* the pipe, seen from outside: the pipe wall itself glows softly where the
          // energy is, brightest along the pipe's centre line and easing off towards both rails (like a lit translucent tube),
          // with long feathered ends so it reads as a gentle swell of light, not a shape. Clipped to the pipe, so it never crosses the outline.
          const ra = NODE_R * 1.05, rb = L - NODE_R * 1.05
          const tubeZ = LINK_Z + 0.008
          const pA = [0, 0], pB = [0, 0], pC = [0, 0]
          const tube = new Path2D()
          {
            const k = LINK_HW * 0.97, qx = -uy * k, qy = ux * k
            quad(Ml, O0, [
              ax + ux * NODE_R * 0.6 - qx, ay + uy * NODE_R * 0.6 - qy, tubeZ, ax + ux * NODE_R * 0.6 + qx, ay + uy * NODE_R * 0.6 + qy, tubeZ,
              ax + ux * (L - NODE_R * 0.6) + qx, ay + uy * (L - NODE_R * 0.6) + qy, tubeZ, ax + ux * (L - NODE_R * 0.6) - qx, ay + uy * (L - NODE_R * 0.6) - qy, tubeZ,
            ], tube)
          }
          const GLOW: Array<{ len: number; wid: number; a: number }> = [
            { len: 0.3, wid: 1.2, a: 0.2 },   // long, faint swell through the wall
            { len: 0.17, wid: 1.15, a: 0.4 }, // main body of the light
          ]
          ctx.save()
          ctx.clip(tube)
          ctx.globalCompositeOperation = light ? 'source-over' : 'lighter'
          for (let j = 0; j < sPos.length; j++) {
            const s2 = ra + (rb - ra) * sPos[j]
            projP(Ml, O0, ax + ux * s2, ay + uy * s2, tubeZ, pC)
            projP(Ml, O0, ax + ux * (s2 - 0.01), ay + uy * (s2 - 0.01), tubeZ, pA)
            projP(Ml, O0, ax + ux * (s2 + 0.01), ay + uy * (s2 + 0.01), tubeZ, pB)
            const ang = Math.atan2(pB[1] - pA[1], pB[0] - pA[0])
            for (const e of GLOW) {
              const R = e.len * U, ratio = (LINK_HW * U * e.wid) / R
              const pk = sAmp[j] * e.a * (light ? 0.8 : 1)
              ctx.save()
              ctx.translate(pC[0], pC[1]); ctx.rotate(ang); ctx.scale(1, ratio)
              const gl = ctx.createRadialGradient(0, 0, 0, 0, 0, R)
              gl.addColorStop(0, `rgba(${ink},${pk})`)
              gl.addColorStop(0.25, `rgba(${ink},${pk * 0.85})`)
              gl.addColorStop(0.5, `rgba(${ink},${pk * 0.5})`)
              gl.addColorStop(0.75, `rgba(${ink},${pk * 0.18})`)
              gl.addColorStop(1, `rgba(${ink},0)`)
              ctx.fillStyle = gl
              ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.fill()
              ctx.restore()
            }
          }
          ctx.restore()
          if (showText) {
            const sgnl = l === 0 ? 1 : -1
            projP(Ml, O0, ax + dx / 2 - uy * sgnl * 0.085, ay + dy / 2 + ux * sgnl * 0.085, LINK_Z, p2)
            let ang = Math.atan2(dy, dx); if (Math.cos(ang) < 0) ang += Math.PI
            ctx.save(); ctx.translate(p2[0], p2[1]); ctx.rotate(ang)
            ctx.font = `italic ${fsF}px ${MATH}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
            ctx.fillStyle = `rgba(${ink},${0.5 * tA})`; ctx.fillText(LINK_FORMULAS[l], 0, 0)
            ctx.restore()
          }
        }

        /* ═══ nodes: segmented spheres turning at their real spin rate, glowing when a signal lands ═══ */
        for (let i = 0; i < 3; i++) {
          const p = pNode[i]
          if (p < 0.002) continue
          const s = 1
          rotZ(Mt, spin[i]); mul(Mr, Ml, Mt)
          for (let k = 0; k < 9; k++) Mq[k] = Mr[k]
          xf(Ml, NODES[i][0], NODES[i][1], 0, sv)
          projTo(sv[0], sv[1], sv[2], p2)
          const rad = NODE_R * s * U * (persp / (persp - sv[2]))
          ctx.globalAlpha = gA * clamp((p - 0.3) / 0.7, 0, 1)
          ctx.fillStyle = `rgba(${bgc},0.84)`
          ctx.beginPath(); ctx.arc(p2[0], p2[1], rad * 1.04, 0, TAU); ctx.fill()
          const g0 = 0.3 + 0.55 * nfl[i] + 0.12 * boost + 0.05 * Math.sin(t * 1.1 + i * 2.1)
          const gr = ctx.createRadialGradient(p2[0], p2[1], 0, p2[0], p2[1], rad)
          gr.addColorStop(0, `rgba(${ink},${Math.min(1, g0)})`)
          gr.addColorStop(0.6, `rgba(${ink},${Math.min(1, g0 * 0.42)})`)
          gr.addColorStop(1, `rgba(${ink},${Math.min(1, g0 * 0.14)})`)
          ctx.fillStyle = gr
          ctx.beginPath(); ctx.arc(p2[0], p2[1], rad, 0, TAU); ctx.fill()
          ctx.globalAlpha = gA
          begin()
          emitGeo(nodeGeo, Mq, sv[0], sv[1], sv[2], p)
          flush()
        }

        ctx.globalAlpha = 1
        zb = 0
      }

      drawScene(light)
      if (ov) {
        // transition running: also paint a live copy in the OLD theme's colours into the viewport-sized overlay,
        // positioned over this canvas, so the mark keeps moving inside the part of the old page that has not crumbled yet
        const live = ov
        const k = live.cv.width / Math.max(1, window.innerWidth)
        const hr = host.getBoundingClientRect()
        ctx = live.c
        ctx.setTransform(1, 0, 0, 1, 0, 0)
        ctx.clearRect(0, 0, live.cv.width, live.cv.height)
        ctx.save()
        ctx.setTransform(k, 0, 0, k, hr.left * k, hr.top * k)
        ctx.beginPath(); ctx.rect(0, 0, w, h); ctx.clip()
        drawScene(live.light)
        ctx.restore()
        ctx = mainCtx
        live.fresh = false
      }
    }
    raf = requestAnimationFrame(frame)

    const overlay: OrbOverlay = {
      begin: (cv, oldThemeIsLight) => {
        const c = cv.getContext('2d')
        if (!c) return false
        cv.width = Math.max(1, Math.round(window.innerWidth * dpr)); cv.height = Math.max(1, Math.round(window.innerHeight * dpr))
        ov = { cv, c, light: oldThemeIsLight, fresh: true }
        return true
      },
      end: () => { ov = null },
    }
    orbBridge.overlay = overlay

    return () => {
      cancelAnimationFrame(raf); ro.disconnect(); io.disconnect()
      ov = null
      if (orbBridge.overlay === overlay) orbBridge.overlay = null
    }
  }, [])

  return <canvas ref={canvasRef} className={className} aria-hidden="true" data-orb-canvas="" />
}