// Draws an invoice / receipt on a canvas in the site's own look (black or white, mono eyebrow labels, light
// display type, hairline rules, pill outline), and turns the canvas into a PNG or a PDF. No libraries: the PDF is a
// single page holding the rendered image. Browser only.
// Every page sits on a very soft security background (a motherboard-circuit, Vitruvian hardware-layer, blueprint or guilloché line pattern, each with a concept of its own, plus fine grain and a microprint frame).
// It is generated from the document number, so no two documents carry the same pattern and a copy is hard to imitate.
import { BILLING_COMPANY } from '@/lib/billing-config'
import { BL, money, type DocModel, type PatternStyle } from '@/lib/billing'

export type Theme = 'dark' | 'light'

// Same tokens as :root / :root[data-theme='light'] in app/globals.css
const TOKENS: Record<Theme, { bg: string; fg: string; muted: string; faint: string; line: string; strong: string }> = {
  dark: { bg: '#000000', fg: '#ffffff', muted: 'rgba(255,255,255,0.62)', faint: 'rgba(255,255,255,0.42)', line: 'rgba(255,255,255,0.14)', strong: 'rgba(255,255,255,0.4)' },
  light: { bg: '#ffffff', fg: '#111111', muted: 'rgba(17,17,17,0.64)', faint: 'rgba(17,17,17,0.46)', line: 'rgba(17,17,17,0.14)', strong: 'rgba(17,17,17,0.4)' },
}
const FALLBACK_SANS = "'Helvetica Neue', Helvetica, 'Inter', 'Segoe UI', system-ui, -apple-system, Arial, sans-serif"
const FALLBACK_MONO = "ui-monospace, 'SF Mono', 'JetBrains Mono', Menlo, Consolas, 'Liberation Mono', monospace"

const W = 1240            // logical width = A4 at 150 dpi
const MIN_H = 1754        // A4 height; taller when there are many charges
const M = 92              // page margin
const CW = W - M * 2      // content width
export const LOGO_SRC = '/torch-logo.png'
const LOGO_RATIO = 1671 / 542

type Ctx = CanvasRenderingContext2D

function fontVars() {
  const cs = getComputedStyle(document.documentElement)
  return { sans: cs.getPropertyValue('--font-sans').trim() || FALLBACK_SANS, mono: cs.getPropertyValue('--font-mono').trim() || FALLBACK_MONO }
}

/** Text with letter-spacing, drawn character by character (canvas letterSpacing is not available everywhere). */
function spaced(ctx: Ctx, text: string, x: number, y: number, spacing: number, align: 'left' | 'right' = 'left'): number {
  const chars = Array.from(text)
  const widths = chars.map(c => ctx.measureText(c).width)
  const total = widths.reduce((a, b) => a + b, 0) + spacing * Math.max(0, chars.length - 1)
  let cx = align === 'right' ? x - total : x
  chars.forEach((c, i) => { ctx.fillText(c, cx, y); cx += widths[i] + spacing })
  return total
}

function spacedWidth(ctx: Ctx, text: string, spacing: number): number {
  const chars = Array.from(text)
  return chars.reduce((a, c) => a + ctx.measureText(c).width, 0) + spacing * Math.max(0, chars.length - 1)
}

function wrap(ctx: Ctx, text: string, maxW: number): string[] {
  const out: string[] = []
  for (const para of text.split(/\r?\n/)) {
    if (!para.trim()) { out.push(''); continue }
    let line = ''
    for (const word of para.split(/\s+/)) {
      const test = line ? `${line} ${word}` : word
      if (ctx.measureText(test).width <= maxW) { line = test; continue }
      if (line) out.push(line)
      // a single word wider than the column: break it by characters
      let chunk = ''
      for (const ch of Array.from(word)) {
        if (ctx.measureText(chunk + ch).width > maxW && chunk) { out.push(chunk); chunk = ch } else chunk += ch
      }
      line = chunk
    }
    if (line) out.push(line)
  }
  return out
}

function pill(ctx: Ctx, x: number, y: number, w: number, h: number) {
  const r = h / 2
  ctx.beginPath()
  ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.arc(x + w - r, y + r, r, -Math.PI / 2, Math.PI / 2)
  ctx.lineTo(x + r, y + h); ctx.arc(x + r, y + r, r, Math.PI / 2, Math.PI * 1.5); ctx.closePath()
}

/** The white logo artwork, recoloured to the theme's foreground colour (works without ctx.filter, which Safari lacks). */
function tintedLogo(logo: HTMLImageElement, w: number, h: number, color: string): HTMLCanvasElement {
  const c = document.createElement('canvas')
  c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h))
  const g = c.getContext('2d')!
  g.drawImage(logo, 0, 0, c.width, c.height)
  g.globalCompositeOperation = 'source-in'
  g.fillStyle = color; g.fillRect(0, 0, c.width, c.height)
  return c
}

/* ── security background ──────────────────────────────────────────────────────────────────────────────────────────
   Drawn once per (document number, theme, size) onto an offscreen canvas and reused, so typing in the form stays fast.
   Everything is a hairline at a few percent opacity: it reads as texture, never as noise behind the text. */

const INK: Record<Theme, string> = { dark: '255,255,255', light: '17,17,17' }

function fnv1a(str: string): number {
  let h = 2166136261
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) }
  return h >>> 0
}
function mulberry32(a: number) {
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const grainTiles: Partial<Record<Theme, HTMLCanvasElement>> = {}
/** A tile of fine, uneven grain (per-pixel alpha in the theme's ink colour). */
function grainTile(theme: Theme): HTMLCanvasElement {
  const hit = grainTiles[theme]; if (hit) return hit
  const S = 384, c = document.createElement('canvas'); c.width = c.height = S
  const g = c.getContext('2d')!, img = g.createImageData(S, S), rnd = mulberry32(0x70c4)
  const [r, gr, b] = INK[theme].split(',').map(Number)
  for (let i = 0; i < S * S; i++) {
    img.data[i * 4] = r; img.data[i * 4 + 1] = gr; img.data[i * 4 + 2] = b
    img.data[i * 4 + 3] = Math.round(Math.pow(rnd(), 2.6) * (theme === 'dark' ? 13 : 10))
  }
  g.putImageData(img, 0, 0)
  return (grainTiles[theme] = c)
}

/** Tiny repeated text between the two frame lines. It prints as a dotted line and falls apart when copied or scanned. */
function microprint(g: Ctx, text: string, x: number, y: number, length: number, color: string, mono: string, rotate = 0) {
  g.save(); g.translate(x, y); g.rotate(rotate)
  g.font = `400 6.5px ${mono}`; g.fillStyle = color; g.textBaseline = 'alphabetic'; g.textAlign = 'left'
  const chars = Array.from(text), sp = 1.35, widths = chars.map(c => g.measureText(c).width + sp)
  let cx = 0, i = 0
  while (cx < length) { const w = widths[i % chars.length]; if (cx + w > length) break; g.fillText(chars[i % chars.length], cx, 0); cx += w; i++ }
  g.restore()
}

/* ── style-specific pieces ────────────────────────────────────────────────────────────────────────────────────── */

type Comp = { g: Ctx; w: number; h: number; ink: string; k: number; rnd: () => number; pick: (a: number, b: number) => number; scale: number; mono: string; seed: string }

/** Draws something in page coordinates on its own layer, then fades it out toward the rim before laying it on the sheet. */
function softPatch(out: Ctx, cx: number, cy: number, radius: number, scale: number, draw: (L: Ctx) => void) {
  const size = Math.ceil(radius * 2), layer = document.createElement('canvas')
  layer.width = Math.round(size * scale); layer.height = Math.round(size * scale)
  const L = layer.getContext('2d')!; L.scale(scale, scale); L.translate(-(cx - radius), -(cy - radius))
  draw(L)
  L.globalCompositeOperation = 'destination-in'
  const fade = L.createRadialGradient(cx, cy, 0, cx, cy, radius)
  fade.addColorStop(0, 'rgba(0,0,0,1)'); fade.addColorStop(0.55, 'rgba(0,0,0,0.6)'); fade.addColorStop(1, 'rgba(0,0,0,0)')
  L.fillStyle = fade; L.fillRect(cx - radius, cy - radius, size, size)
  out.drawImage(layer, cx - radius, cy - radius, size, size)
}

/* ── motherboard circuit ───────────────────────────────────────────────────────────────────────────────────────── */
// A board and nothing else: a CPU socket, a bank of memory slots, a chipset and an expansion slot joined by parallel buses that bend at
// 45° and 90° corners, length-matched serpentine traces, single traces with pads and vias, VRM capacitors and inductors, small ICs and
// SMD parts with silkscreen labels. The soft side is copper-pour hatching, and keep-out contours round the socket.

const DIRS: [number, number][] = Array.from({ length: 8 }, (_, i) => [Math.cos((i * Math.PI) / 4), Math.sin((i * Math.PI) / 4)])   // 0 = east, then clockwise in 45° steps

/** A trace route: straight runs joined by 45° bends (now and then a 90° corner), stopped where it reaches the edge of the sheet. */
function route(rnd: () => number, x: number, y: number, dir: number, w: number, h: number, legs: number): [number, number][] {
  const pts: [number, number][] = [[x, y]], lo = 58
  for (let i = 0; i < legs; i++) {
    const [dx, dy] = DIRS[dir], len = 70 + rnd() * 190
    const tx = dx > 1e-6 ? (w - lo - x) / dx : dx < -1e-6 ? (lo - x) / dx : Infinity
    const ty = dy > 1e-6 ? (h - lo - y) / dy : dy < -1e-6 ? (lo - y) / dy : Infinity
    const tMax = Math.min(tx, ty)
    if (tMax < 70) break
    const run = Math.min(len, tMax)
    x += dx * run; y += dy * run; pts.push([x, y])
    if (run < len) break
    const r = rnd()
    dir = (dir + (r < 0.36 ? 1 : r < 0.72 ? -1 : r < 0.86 ? 2 : -2) + 8) % 8
  }
  return pts
}

/** A bus: n parallel strands (sp apart) along the route, with concentric rounded corners and a pad ring on the far end of each strand. */
function bus(g: Ctx, pts: [number, number][], n: number, sp: number, ink: string, alpha: number, pads: boolean) {
  const m = pts.length - 1; if (m < 1) return
  const R = 16, d: [number, number][] = [], nr: [number, number][] = []
  for (let i = 0; i < m; i++) { const dx = pts[i + 1][0] - pts[i][0], dy = pts[i + 1][1] - pts[i][1], L = Math.hypot(dx, dy); d.push([dx / L, dy / L]); nr.push([-dy / L, dx / L]) }
  g.lineWidth = 0.65; g.lineJoin = 'round'; g.strokeStyle = `rgba(${ink},${alpha})`
  const corner = (j: number, o: number): [number, number] => {
    const a = nr[j - 1], b = nr[j], c = 1 + a[0] * b[0] + a[1] * b[1]
    return [pts[j][0] + ((a[0] + b[0]) * o) / c, pts[j][1] + ((a[1] + b[1]) * o) / c]
  }
  for (let i = 0; i < n; i++) {
    const o = (i - (n - 1) / 2) * sp
    g.beginPath(); g.moveTo(pts[0][0] + nr[0][0] * o, pts[0][1] + nr[0][1] * o)
    for (let j = 1; j < m; j++) {
      const [cx, cy] = corner(j, o), [nx, ny] = j + 1 < m ? corner(j + 1, o) : [pts[m][0] + nr[m - 1][0] * o, pts[m][1] + nr[m - 1][1] * o]
      const cross = d[j - 1][0] * d[j][1] - d[j - 1][1] * d[j][0]
      g.arcTo(cx, cy, nx, ny, Math.max(2, R - o * Math.sign(cross)))
    }
    const ex = pts[m][0] + nr[m - 1][0] * o, ey = pts[m][1] + nr[m - 1][1] * o
    g.lineTo(ex, ey); g.stroke()
    if (pads) { g.beginPath(); g.arc(ex, ey, 2.6, 0, Math.PI * 2); g.stroke() }
  }
}

/** A small IC: a square body with pins on all four sides and a pin-1 dot. */
function chip(g: Ctx, x: number, y: number, s: number, ink: string, alpha: number) {
  g.lineWidth = 0.65; g.strokeStyle = `rgba(${ink},${alpha})`; g.beginPath()
  g.rect(x - s / 2, y - s / 2, s, s)
  const pitch = 6
  for (let p = -s / 2 + pitch; p < s / 2 - 2; p += pitch) { g.moveTo(x + p, y - s / 2); g.lineTo(x + p, y - s / 2 - 5); g.moveTo(x + p, y + s / 2); g.lineTo(x + p, y + s / 2 + 5); g.moveTo(x - s / 2, y + p); g.lineTo(x - s / 2 - 5, y + p); g.moveTo(x + s / 2, y + p); g.lineTo(x + s / 2 + 5, y + p) }
  g.moveTo(x - s / 2 + 8, y - s / 2 + 6); g.arc(x - s / 2 + 6, y - s / 2 + 6, 2, 0, Math.PI * 2)
  g.stroke()
}

/** Two SMD pads with a body between them (a resistor or a capacitor), turned by rot. */
function smd(g: Ctx, x: number, y: number, rot: number, ink: string, alpha: number) {
  g.save(); g.translate(x, y); g.rotate(rot); g.lineWidth = 0.6; g.strokeStyle = `rgba(${ink},${alpha})`
  g.strokeRect(-9, -3.5, 5, 7); g.strokeRect(4, -3.5, 5, 7); g.strokeRect(-4, -2.5, 8, 5)
  g.restore()
}

const TAU = Math.PI * 2

/** A rounded rectangle as a path (the caller strokes it). */
function rrect(g: Ctx, x: number, y: number, w: number, h: number, r: number) {
  r = Math.min(r, w / 2, h / 2)
  g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath()
}

/** A CPU socket: three nested frame outlines with a key corner, pin ticks on every edge, a ring of contact dots round a chamfered heat-spreader, and a die with its cores. */
function cpuSocket(g: Ctx, cx: number, cy: number, s: number, ink: string, alpha: number) {
  const h = s / 2, sp = s * 0.34, c = 13, die = s * 0.15
  g.save(); g.lineJoin = 'round'; g.lineWidth = 0.65; g.strokeStyle = `rgba(${ink},${alpha})`; g.beginPath()
  for (let i = 0; i < 3; i++) rrect(g, cx - h + i * 5, cy - h + i * 5, s - i * 10, s - i * 10, 8 - i * 2)
  g.moveTo(cx - h + 22, cy - h + 22); g.lineTo(cx - h + 42, cy - h + 22); g.lineTo(cx - h + 22, cy - h + 42); g.closePath()              // key corner
  for (let p = -h + 14; p <= h - 14; p += 9) {                                                                                          // pin ticks outside every edge
    g.moveTo(cx + p, cy - h); g.lineTo(cx + p, cy - h - 6); g.moveTo(cx + p, cy + h); g.lineTo(cx + p, cy + h + 6)
    g.moveTo(cx - h, cy + p); g.lineTo(cx - h - 6, cy + p); g.moveTo(cx + h, cy + p); g.lineTo(cx + h + 6, cy + p)
  }
  for (const e of [sp, sp - 4]) {                                                                                                       // heat-spreader, corners cut
    g.moveTo(cx - e + c, cy - e); g.lineTo(cx + e - c, cy - e); g.lineTo(cx + e, cy - e + c); g.lineTo(cx + e, cy + e - c)
    g.lineTo(cx + e - c, cy + e); g.lineTo(cx - e + c, cy + e); g.lineTo(cx - e, cy + e - c); g.lineTo(cx - e, cy - e + c); g.closePath()
  }
  g.rect(cx - die, cy - die, die * 2, die * 2)                                                                                          // die and a 3 × 3 grid of cores
  const cell = (die * 2 - 14) / 3
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) g.rect(cx - die + 7 + i * cell + 2, cy - die + 7 + j * cell + 2, cell - 4, cell - 4)
  g.stroke()
  g.fillStyle = `rgba(${ink},${alpha * 1.3})`; g.beginPath()                                                                            // contact dots round the spreader
  for (let x = -s * 0.43; x <= s * 0.43 + 0.1; x += 9) for (let y = -s * 0.43; y <= s * 0.43 + 0.1; y += 9) {
    if (Math.max(Math.abs(x), Math.abs(y)) < sp + 9) continue
    g.moveTo(cx + x + 0.9, cy + y); g.arc(cx + x, cy + y, 0.9, 0, TAU)
  }
  g.fill()
  g.restore()
}

/** A BGA chip: a double outline, a chamfered pin-1 corner and an n × n array of solder balls. */
function bga(g: Ctx, cx: number, cy: number, s: number, n: number, ink: string, alpha: number) {
  const h = s / 2, pitch = (s - 22) / (n - 1)
  g.lineWidth = 0.65; g.strokeStyle = `rgba(${ink},${alpha})`; g.beginPath()
  g.rect(cx - h, cy - h, s, s); g.rect(cx - h + 4, cy - h + 4, s - 8, s - 8)
  g.moveTo(cx - h, cy - h + 14); g.lineTo(cx - h + 14, cy - h)
  g.stroke(); g.lineWidth = 0.55; g.beginPath()
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const x = cx - h + 11 + i * pitch, y = cy - h + 11 + j * pitch; g.moveTo(x + 1.7, y); g.arc(x, y, 1.7, 0, TAU) }
  g.stroke()
}

/** A DIMM or expansion slot lying flat: the housing, a latch at each end, a comb of contacts and the key notch at keyAt (0..1). */
function dimm(g: Ctx, x: number, y: number, len: number, keyAt: number, ink: string, alpha: number) {
  g.lineWidth = 0.65; g.strokeStyle = `rgba(${ink},${alpha})`; g.beginPath()
  rrect(g, x, y, len, 12, 2); g.rect(x - 8, y + 2, 8, 8); g.rect(x + len, y + 2, 8, 8)
  const key = x + len * keyAt
  for (let t = x + 6; t < x + len - 4; t += 3.2) { if (Math.abs(t - key) < 3.5) continue; g.moveTo(t, y + 3); g.lineTo(t, y + 9) }
  g.moveTo(key - 1.8, y); g.lineTo(key - 1.8, y + 12); g.moveTo(key + 1.8, y); g.lineTo(key + 1.8, y + 12)
  g.stroke()
}

/** An electrolytic capacitor seen from above: can, inner ring and the polarity bar. */
function cap(g: Ctx, x: number, y: number, r: number, ink: string, alpha: number) {
  g.lineWidth = 0.65; g.strokeStyle = `rgba(${ink},${alpha})`; g.beginPath()
  g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); g.moveTo(x + r * 0.68, y); g.arc(x, y, r * 0.68, 0, TAU)
  g.moveTo(x - r * 0.38, y); g.lineTo(x + r * 0.38, y)
  g.stroke()
}

/** A moulded power inductor: rounded body, a winding ring and a terminal at each end. */
function ind(g: Ctx, x: number, y: number, s: number, ink: string, alpha: number) {
  g.lineWidth = 0.65; g.strokeStyle = `rgba(${ink},${alpha})`; g.beginPath()
  rrect(g, x - s / 2, y - s / 2, s, s, 4); g.moveTo(x + s * 0.3, y); g.arc(x, y, s * 0.3, 0, TAU); g.moveTo(x + s * 0.14, y); g.arc(x, y, s * 0.14, 0, TAU)
  g.rect(x - s / 2 - 5, y - 3, 5, 6); g.rect(x + s / 2, y - 3, 5, 6)
  g.stroke()
}

/** Soft keep-out contours: rounded outlines growing round a part, each a little fainter than the last. */
function keepout(g: Ctx, cx: number, cy: number, half: number, n: number, step: number, r0: number, ink: string, alpha: number) {
  g.lineWidth = 0.55
  for (let i = 1; i <= n; i++) {
    const e = half + i * step
    g.strokeStyle = `rgba(${ink},${alpha * (0.12 + 0.88 * Math.pow(1 - i / n, 1.3))})`
    g.beginPath(); rrect(g, cx - e, cy - e, e * 2, e * 2, r0 + i * step * 0.9); g.stroke()
  }
}

/** A mounting hole: drill, pad ring, a ring of stitching vias and the crosshair. */
function mountHole(g: Ctx, x: number, y: number, ink: string, alpha: number) {
  g.lineWidth = 0.65; g.strokeStyle = `rgba(${ink},${alpha})`; g.beginPath()
  for (const r of [4, 8, 13]) { g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU) }
  for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4, vx = x + Math.cos(a) * 10.5, vy = y + Math.sin(a) * 10.5; g.moveTo(vx + 1.1, vy); g.arc(vx, vy, 1.1, 0, TAU) }
  g.moveTo(x - 18, y); g.lineTo(x + 18, y); g.moveTo(x, y - 18); g.lineTo(x, y + 18)
  g.stroke()
}

/** The centre line of a length-matched serpentine: a lead-in, `bumps` square U-turns on alternating sides, a lead-out. dir must be even (axis-aligned). */
function serpentine(x: number, y: number, dir: number, bumps: number, amp: number, lead: number): [number, number][] {
  const bw = 46, gap = 54, th = (dir * Math.PI) / 4, c = Math.cos(th), s = Math.sin(th)
  const to = (u: number, v: number): [number, number] => [x + u * c - v * s, y + u * s + v * c]
  const pts: [number, number][] = [to(0, 0)]
  let u = lead
  for (let i = 0; i < bumps; i++) {
    const v = i % 2 ? amp : -amp
    pts.push(to(u, 0), to(u, v), to(u + bw, v), to(u + bw, 0))
    u += bw + gap
  }
  pts.push(to(u - gap + lead, 0))
  return pts
}

function composeCircuit({ g, w, h, ink, k, rnd, scale, mono }: Comp) {
  const J = (a: number) => (rnd() - 0.5) * a
  // the big parts, with a margin: random traces and small parts keep clear of them
  const solid: [number, number, number, number][] = []
  const block = (x0: number, y0: number, x1: number, y1: number) => { solid.push([x0 - 16, y0 - 16, x1 + 16, y1 + 16]) }
  const taken = (x: number, y: number) => solid.some(([a, b, c, d]) => x > a && x < c && y > b && y < d)
  // walks a polyline in small steps
  const along = (pts: [number, number][], f: (x: number, y: number) => void) => {
    f(pts[0][0], pts[0][1])
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0] = pts[i - 1], n = Math.max(1, Math.ceil(Math.hypot(pts[i][0] - x0, pts[i][1] - y0) / 6))
      for (let s = 1; s <= n; s++) f(x0 + ((pts[i][0] - x0) * s) / n, y0 + ((pts[i][1] - y0) * s) / n)
    }
  }
  // traces already drawn, on a coarse grid (a cell and its neighbours count as taken), so later traces do not run over or across them
  const used = new Set<number>()
  const cell = (x: number, y: number) => (Math.floor(x / 16) + 200) * 1000 + Math.floor(y / 16) + 200
  const mark = (pts: [number, number][]) => along(pts, (x, y) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) used.add(cell(x + a * 16, y + b * 16)) })
  // a route is clear when, beyond the first stretch (which leaves the edge of its own part), it meets no big part and no earlier trace
  const clear = (pts: [number, number][]) => {
    const [sx, sy] = pts[0]; let ok = true
    along(pts, (x, y) => { if (ok && Math.hypot(x - sx, y - sy) >= 40 && (taken(x, y) || used.has(cell(x, y)))) ok = false })
    return ok
  }
  const tryRoute = (make: () => [number, number][]): [number, number][] | null => {
    for (let t = 0; t < 8; t++) { const pts = make(); if (pts.length > 1 && clear(pts)) return pts }
    return null
  }
  const spot = (m: number): [number, number] => {
    let x = 0, y = 0
    for (let t = 0; t < 10; t++) { x = m + rnd() * (w - 2 * m); y = m + rnd() * (h - 2 * m); if (!taken(x, y)) break }
    return [x, y]
  }
  const run = (n: number, sp: number, a: number, pts: [number, number][]) => { bus(g, pts, n, sp, ink, a * k, true); mark(pts) }
  const label = (text: string, x: number, y: number, align: CanvasTextAlign = 'left') => {
    g.font = `400 7px ${mono}`; g.textAlign = align; g.textBaseline = 'alphabetic'; g.fillStyle = `rgba(${ink},${0.22 * k})`; g.fillText(text, x, y)
  }

  // 1 · soft side: copper-pour hatching in two patches
  for (const [px, py, pr] of [[w * 0.13, h * 0.79, 320], [w * 0.9, h * 0.2, 280]]) {
    softPatch(g, px, py, pr, scale, L => {
      L.lineWidth = 0.5; L.strokeStyle = `rgba(${ink},${0.1 * k})`; L.beginPath()
      for (let d = -pr * 2; d < pr * 2; d += 6.5) { L.moveTo(px - pr + d, py - pr); L.lineTo(px + pr + d, py + pr) }
      L.stroke()
    })
  }

  // 2 · the board: CPU socket (with soft keep-out contours), four memory slots, the chipset, an expansion slot and a VRM column
  const cs = 250, ch = cs / 2
  const cpu = { x: w * 0.58 + J(50), y: h * 0.47 + J(60) }
  block(cpu.x - ch - 8, cpu.y - ch - 8, cpu.x + ch + 8, cpu.y + ch + 8)
  keepout(g, cpu.x, cpu.y, ch + 6, 12, 4.5, 10, ink, 0.1 * k)
  cpuSocket(g, cpu.x, cpu.y, cs, ink, 0.16 * k)
  label('CPU1 · LGA', cpu.x - ch, cpu.y - ch - 14)

  const mx = w * 0.4 + J(30), my = h * 0.15 + J(24), dl = 420
  for (let i = 0; i < 4; i++) dimm(g, mx, my + i * 24, dl, 0.58, ink, 0.16 * k)
  block(mx - 10, my, mx + dl + 10, my + 84)
  label('DIMM A1–A4', mx, my - 8)

  const A: [number, number] = [cpu.x - 50, cpu.y + ch + 8], B: [number, number] = [A[0], cpu.y + ch + 80]
  const d = 90 + rnd() * 60, C: [number, number] = [B[0] - d, B[1] + d]
  const pch = { x: C[0] - 170 - rnd() * 60, y: C[1] }
  bga(g, pch.x, pch.y, 112, 9, ink, 0.16 * k)
  keepout(g, pch.x, pch.y, 56, 6, 4, 4, ink, 0.09 * k)
  block(pch.x - 56, pch.y - 56, pch.x + 56, pch.y + 56)
  label('U7 · PCH', pch.x - 56, pch.y - 66)

  const px0 = w * 0.3 + J(20), py0 = h * 0.885, pl = 560
  dimm(g, px0, py0, pl, 0.3, ink, 0.16 * k)
  block(px0 - 10, py0, px0 + pl + 10, py0 + 12)
  label('PCIe x16', px0, py0 + 28)

  const vx = cpu.x - ch - 62
  for (let i = 0; i < 6; i++) { cap(g, vx, cpu.y - 110 + i * 44, 13, ink, 0.17 * k); ind(g, vx - 40, cpu.y - 110 + i * 44, 22, ink, 0.17 * k) }
  block(vx - 54, cpu.y - 128, vx + 18, cpu.y + 128)
  label('VRM', vx - 54, cpu.y - 136)

  for (const [gx, gy] of [[w * 0.12, h * 0.3], [w * 0.8, h * 0.86]]) {                                           // two test-point matrices
    g.fillStyle = `rgba(${ink},${0.2 * k})`
    for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) { g.beginPath(); g.arc(gx + i * 8, gy + j * 8, 1, 0, TAU); g.fill() }
    g.lineWidth = 0.6; g.strokeStyle = `rgba(${ink},${0.17 * k})`; g.strokeRect(gx - 8, gy - 8, 80, 80)
    block(gx - 8, gy - 8, gx + 72, gy + 72)
  }

  // 3 · the main buses: two memory channels, CPU to chipset, CPU to the expansion slot, CPU to its VRM
  run(8, 4, 0.17, [[cpu.x - 30, cpu.y - ch - 8], [cpu.x - 30, my + 230], [cpu.x - 70, my + 190], [cpu.x - 70, my + 100]])
  run(6, 4, 0.17, [[cpu.x + 30, cpu.y - ch - 8], [cpu.x + 30, my + 250], [cpu.x + 90, my + 190], [cpu.x + 90, my + 100]])
  run(8, 4, 0.17, [A, B, C, [pch.x + 68, C[1]]])
  run(8, 4, 0.17, [[cpu.x + 40, cpu.y + ch + 8], [cpu.x + 40, cpu.y + ch + 250], [cpu.x + 80, cpu.y + ch + 290], [cpu.x + 80, py0 - 14]])
  for (const dy of [-50, 50]) run(5, 3.4, 0.16, [[vx + 17, cpu.y + dy], [cpu.x - ch - 8, cpu.y + dy]])

  // 4 · length-matched serpentine groups (their space is kept clear), then more buses leaving the parts at random
  for (const [x, y, dir, bumps, amp] of [[mx + dl + 14, my + 36, 0, 2, 52], [pch.x, pch.y - 64, 6, 3, 50], [cpu.x + ch + 8, cpu.y + 60, 0, 2, 48]]) {
    const pts = serpentine(x, y, dir, bumps, amp, 34)
    bus(g, pts, 3, 4.5, ink, 0.16 * k, true); mark(pts)
    block(Math.min(...pts.map(p => p[0])), Math.min(...pts.map(p => p[1])), Math.max(...pts.map(p => p[0])), Math.max(...pts.map(p => p[1])))
  }
  for (const [x, y, dir, n, legs] of [
    [cpu.x + ch + 8, cpu.y - 26, 0, 6, 4], [cpu.x + ch + 8, cpu.y - 76, 0, 4, 4],
    [mx - 14, my + 12, 4, 4, 4], [mx - 14, my + 60, 4, 3, 3],
    [pch.x - 62, pch.y + 10, 4, 5, 4], [pch.x + 12, pch.y + 62, 2, 4, 3],
  ]) {
    const pts = tryRoute(() => route(rnd, x, y, dir, w, h, legs))
    if (pts) { bus(g, pts, n, 4, ink, 0.15 * k, true); mark(pts) }
  }

  // 5 · single and double traces anywhere, each ending in a pad, with a via on a corner now and then
  for (let i = 0; i < 24; i++) {
    const dir = Math.floor(rnd() * 8), legs = 3 + Math.floor(rnd() * 4), x = 70 + rnd() * (w - 140), y = 70 + rnd() * (h - 140)
    const pts = taken(x, y) || used.has(cell(x, y)) ? null : tryRoute(() => route(rnd, x, y, dir, w, h, legs))
    if (!pts) continue
    bus(g, pts, rnd() < 0.5 ? 1 : 2, 5, ink, 0.12 * k, true); mark(pts)
    if (pts.length > 2 && rnd() < 0.6) { const [vx2, vy2] = pts[1]; g.lineWidth = 0.6; g.strokeStyle = `rgba(${ink},${0.2 * k})`; g.beginPath(); g.arc(vx2, vy2, 4.2, 0, TAU); g.moveTo(vx2 + 1.3, vy2); g.arc(vx2, vy2, 1.3, 0, TAU); g.stroke() }
  }

  // 6 · small parts: ICs, SMD pairs and silkscreen references
  for (let i = 0; i < 7; i++) { const [x, y] = spot(110); chip(g, x, y, 22 + rnd() * 16, ink, 0.17 * k) }
  const refs = ['R', 'C', 'U', 'L', 'Q', 'D']
  for (let i = 0; i < 38; i++) {
    const [x, y] = spot(90)
    smd(g, x, y, Math.floor(rnd() * 4) * (Math.PI / 4), ink, 0.17 * k)
    if (i % 2 === 0) label(`${refs[Math.floor(rnd() * refs.length)]}${1 + Math.floor(rnd() * 48)}`, x - 8, y - 9)
  }
}

/* ── Vitruvian hardware layer ──────────────────────────────────────────────────────────────────────────────────── */
// Leonardo's construction of a circle and a square, with the figure taken out and a machine put in its place: the circle holds the
// layers of a processor from the I/O ring in to the silicon die (bus fabric, memory, two caches, a ring of cores, the die squared
// into nested circles), the square is the board with its layers, pin rows and corner pads. Dashed proportion lines and tick scales
// run through both, with the layers named along the axis. Everything is a hairline, built from many fine concentric lines.

/** n concentric circles from r0 to r1 as one path. */
function rings(g: Ctx, cx: number, cy: number, r0: number, r1: number, n: number) {
  for (let i = 0; i < n; i++) { const r = n > 1 ? r0 + ((r1 - r0) * i) / (n - 1) : r0; g.moveTo(cx + r, cy); g.arc(cx, cy, r, 0, TAU) }
}

/** n radial lines between r0 and r1, the first at angle `phase`. */
function spokes(g: Ctx, cx: number, cy: number, r0: number, r1: number, n: number, phase: number) {
  for (let i = 0; i < n; i++) { const a = phase + (i * TAU) / n, c = Math.cos(a), s = Math.sin(a); g.moveTo(cx + c * r0, cy + s * r0); g.lineTo(cx + c * r1, cy + s * r1) }
}

/** A band of memory-like cells between two radii: the two edges and a middle ring, the spokes of the two halves offset like bricks. */
function cellBand(g: Ctx, cx: number, cy: number, r0: number, r1: number, n: number, phase: number) {
  const mid = (r0 + r1) / 2
  rings(g, cx, cy, r0, r0, 1); rings(g, cx, cy, mid, mid, 1); rings(g, cx, cy, r1, r1, 1)
  spokes(g, cx, cy, r0, mid, n, phase); spokes(g, cx, cy, mid, r1, n, phase + Math.PI / n)
}

/** Squaring the circle: a circle, the square whose corners sit on it, the circle inside that square, and so on inward. */
function squaredCircles(g: Ctx, cx: number, cy: number, r: number, steps: number) {
  let a = Math.PI / 4
  for (let i = 0; i < steps; i++) {
    g.moveTo(cx + r, cy); g.arc(cx, cy, r, 0, TAU)
    for (let j = 0; j < 4; j++) { const t = a + (j * Math.PI) / 2, x = cx + Math.cos(t) * r, y = cy + Math.sin(t) * r; if (j) g.lineTo(x, y); else g.moveTo(x, y) }
    g.closePath()
    r /= Math.SQRT2; a += Math.PI / 4
  }
}

/** A core block sitting on the ring at angle ang: three nested outlines, the long side along the ring. */
function coreBlock(g: Ctx, cx: number, cy: number, ang: number, rad: number, depth: number, width: number) {
  g.save(); g.translate(cx, cy); g.rotate(ang); g.translate(rad, 0)
  for (let i = 0; i < 3; i++) { const t = i * 4.5; g.rect(-depth / 2 + t, -width / 2 + t, depth - 2 * t, width - 2 * t) }
  g.restore()
}

/**
 * One Vitruvian drawing centred on (cx, cy). The square has the proportions of the original (side 1.77 R) and sits a little below the
 * circle's centre. full = false is the small version used as a mark in the corners: fewer layers, no scales, no notes.
 */
function vitruvian(g: Ctx, cx: number, cy: number, R: number, ink: string, k: number, rnd: () => number, mono: string, full: boolean, caption = '') {
  const A = (a: number) => `rgba(${ink},${a * k})`
  const half = R * 0.885, sy = cy + R * 0.1
  const stroke = (a: number, f: () => void) => { g.strokeStyle = A(a); g.beginPath(); f(); g.stroke() }
  g.save(); g.lineJoin = 'round'; g.lineWidth = full ? 0.6 : 0.5

  // 1 · a soft halo round the circle, fading outward
  if (full) for (let i = 1; i <= 12; i++) { g.strokeStyle = A(0.13 * Math.pow(1 - i / 13, 1.5)); g.beginPath(); g.arc(cx, cy, R + 8 + i * 5, 0, TAU); g.stroke() }

  // 2 · proportion lines (dashed): the axis, the two horizontals, the square's diagonals
  const ext = R * 1.16
  g.setLineDash([Math.max(3, R * 0.022), Math.max(2, R * 0.01)])
  stroke(0.1, () => {
    g.moveTo(cx, cy - ext); g.lineTo(cx, cy + ext); g.moveTo(cx - ext, cy); g.lineTo(cx + ext, cy); g.moveTo(cx - ext, sy); g.lineTo(cx + ext, sy)
    g.moveTo(cx - half, sy - half); g.lineTo(cx + half, sy + half); g.moveTo(cx + half, sy - half); g.lineTo(cx - half, sy + half)
  })
  g.setLineDash([])

  // 3 · the square: board layers as nested outlines, pin rows outside, a scale of eighths inside, a pad in each corner
  const layers = full ? 6 : 3, inset = full ? 6 : 3
  for (let i = 0; i < layers; i++) stroke(0.2 - i * (full ? 0.02 : 0.04), () => { g.rect(cx - half + i * inset, sy - half + i * inset, 2 * half - i * inset * 2, 2 * half - i * inset * 2) })
  if (full) {
    stroke(0.12, () => {
      for (let p = -half + 9; p < half - 4; p += 9) { g.moveTo(cx + p, sy - half); g.lineTo(cx + p, sy - half - 5); g.moveTo(cx + p, sy + half); g.lineTo(cx + p, sy + half + 5); g.moveTo(cx - half, sy + p); g.lineTo(cx - half - 5, sy + p); g.moveTo(cx + half, sy + p); g.lineTo(cx + half + 5, sy + p) }
    })
    stroke(0.2, () => {
      for (let i = 1; i < 8; i++) {
        const p = -half + (i * 2 * half) / 8, len = i === 4 ? 26 : 16
        g.moveTo(cx + p, sy - half + 36); g.lineTo(cx + p, sy - half + 36 + len); g.moveTo(cx + p, sy + half - 36); g.lineTo(cx + p, sy + half - 36 - len)
        g.moveTo(cx - half + 36, sy + p); g.lineTo(cx - half + 36 + len, sy + p); g.moveTo(cx + half - 36, sy + p); g.lineTo(cx + half - 36 - len, sy + p)
      }
    })
    stroke(0.22, () => {
      for (const sx of [-1, 1]) for (const sv of [-1, 1]) {
        const x = cx + sx * (half - 18), y = sy + sv * (half - 18)
        g.moveTo(x + 8, y); g.arc(x, y, 8, 0, TAU); g.moveTo(x + 3.6, y); g.arc(x, y, 3.6, 0, TAU); g.moveTo(x - 13, y); g.lineTo(x + 13, y); g.moveTo(x, y - 13); g.lineTo(x, y + 13)
      }
    })
  }

  // 4 · the circle: three edge lines and the I/O ring of pads on the outside
  stroke(0.22, () => rings(g, cx, cy, R, R, 1)); stroke(0.15, () => rings(g, cx, cy, R - R * 0.007, R - R * 0.007, 1)); stroke(0.1, () => rings(g, cx, cy, R - R * 0.014, R - R * 0.014, 1))
  if (full) { stroke(0.12, () => spokes(g, cx, cy, R, R + 6, 120, 0)); stroke(0.17, () => spokes(g, cx, cy, R, R + 13, 24, 0)) }

  // 5 · the layers, outside in: bus fabric (strands with bridges), memory, L3, L2, cores, die
  const ph = rnd() * Math.PI
  stroke(0.12, () => rings(g, cx, cy, R * 0.87, R * 0.93, full ? 5 : 3))
  stroke(0.2, () => spokes(g, cx, cy, R * 0.87, R * 0.93, full ? 16 : 8, ph))
  stroke(0.12, () => cellBand(g, cx, cy, R * 0.7, R * 0.82, full ? 96 : 40, ph))
  if (full) {
    stroke(0.13, () => cellBand(g, cx, cy, R * 0.57, R * 0.66, 48, ph * 1.3))
    stroke(0.14, () => cellBand(g, cx, cy, R * 0.46, R * 0.53, 24, ph * 0.7))
    stroke(0.2, () => { for (let i = 0; i < 8; i++) coreBlock(g, cx, cy, (i * Math.PI) / 4 + Math.PI / 8, R * 0.395, R * 0.1, R * 0.15) })
    stroke(0.1, () => rings(g, cx, cy, R * 0.32, R * 0.335, 2))
    stroke(0.12, () => rings(g, cx, cy, 3, R * 0.045, 14))
  }
  stroke(0.2, () => squaredCircles(g, cx, cy, R * (full ? 0.3 : 0.5), full ? 7 : 5))

  // 6 · notes along the axis and the caption under the figure
  if (full) {
    const note = (text: string, x: number, y: number, a: number, size: number, align: CanvasTextAlign = 'left') => {
      g.font = `400 ${size}px ${mono}`; g.fillStyle = A(a); g.textAlign = align; g.textBaseline = 'middle'; g.fillText(text, x, y)
    }
    const notes: [string, number][] = [['L7 · I/O + PACKAGE', 0.97], ['L6 · BUS FABRIC', 0.9], ['L5 · MEMORY', 0.76], ['L4 · CACHE L3', 0.615], ['L3 · CACHE L2', 0.495], ['L2 · CORES', 0.395], ['L1 · SILICON DIE', 0.2]]
    for (const [t, f] of notes) note(t, cx + 8, cy - R * f, 0.34, 7.5)
    note(caption, cx, sy + half + 34, 0.3, 8.5, 'center')
    note('CIRCLE = LOGIC · SQUARE = BOARD · LAYERS 1:8', cx, sy + half + 47, 0.24, 7.5, 'center')
  }
  g.restore()
}

function composeVitruvian({ g, w, h, ink, k, rnd, mono, seed }: Comp) {
  vitruvian(g, w * 0.5, h * 0.47, Math.min(500, w * 0.4), ink, k, rnd, mono, true, `FIG. ${seed.slice(-10)} · PROPORTIO HARDWARE`)
  vitruvian(g, w - 128, 136, 66, ink, k, rnd, mono, false)
  vitruvian(g, 128, h - 136, 66, ink, k, rnd, mono, false)
}

/* ── blueprint ─────────────────────────────────────────────────────────────────────────────────────────────────── */
// An engineering drawing sheet: a measured grid, a toothed flange in section, an isometric building, a stepped shaft,
// a protractor, dimension lines, callout balloons and zone marks on the border. Everything is a hairline at a low alpha.

function bpText(g: Ctx, mono: string, ink: string, alpha: number, text: string, x: number, y: number, size = 8, rot = 0, align: CanvasTextAlign = 'center') {
  g.save(); g.translate(x, y); g.rotate(rot)
  g.font = `400 ${size}px ${mono}`; g.fillStyle = `rgba(${ink},${alpha})`; g.textAlign = align; g.textBaseline = 'middle'; g.fillText(text, 0, 0)
  g.restore()
}

/** A small filled arrowhead whose tip is at (x, y) and which points along `ang`. */
function bpArrow(g: Ctx, x: number, y: number, ang: number, ink: string, alpha: number, len = 8) {
  g.fillStyle = `rgba(${ink},${alpha})`; g.beginPath(); g.moveTo(x, y)
  g.lineTo(x - Math.cos(ang - 0.22) * len, y - Math.sin(ang - 0.22) * len)
  g.lineTo(x - Math.cos(ang + 0.22) * len, y - Math.sin(ang + 0.22) * len)
  g.closePath(); g.fill()
}

/** A dimension: two extension lines, a line with arrowheads between them (pushed `off` px sideways) and the figure beside it. */
function bpDim(g: Ctx, x1: number, y1: number, x2: number, y2: number, off: number, label: string, mono: string, ink: string, alpha: number) {
  const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len, nx = -uy, ny = ux, sg = off < 0 ? -1 : 1
  const ax = x1 + nx * off, ay = y1 + ny * off, bx = x2 + nx * off, by = y2 + ny * off
  g.lineWidth = 0.6; g.strokeStyle = `rgba(${ink},${alpha})`; g.beginPath()
  g.moveTo(x1 + nx * sg * 3, y1 + ny * sg * 3); g.lineTo(ax + nx * sg * 6, ay + ny * sg * 6)
  g.moveTo(x2 + nx * sg * 3, y2 + ny * sg * 3); g.lineTo(bx + nx * sg * 6, by + ny * sg * 6)
  g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke()
  const ang = Math.atan2(dy, dx)
  bpArrow(g, ax, ay, ang + Math.PI, ink, alpha); bpArrow(g, bx, by, ang, ink, alpha)
  let rot = ang; if (rot > Math.PI / 2 || rot < -Math.PI / 2) rot += Math.PI
  bpText(g, mono, ink, alpha * 1.7, label, (ax + bx) / 2 - nx * sg * 7, (ay + by) / 2 - ny * sg * 7, 8, rot)
}

/** A numbered balloon with a leader line to the feature it points at. */
function bpBalloon(g: Ctx, x: number, y: number, n: string, tx: number, ty: number, mono: string, ink: string, alpha: number) {
  const a = Math.atan2(ty - y, tx - x)
  g.lineWidth = 0.6; g.strokeStyle = `rgba(${ink},${alpha})`
  g.beginPath(); g.arc(x, y, 10, 0, Math.PI * 2); g.moveTo(x + Math.cos(a) * 10, y + Math.sin(a) * 10); g.lineTo(tx, ty); g.stroke()
  g.beginPath(); g.arc(tx, ty, 1.6, 0, Math.PI * 2); g.fillStyle = `rgba(${ink},${alpha})`; g.fill()
  bpText(g, mono, ink, alpha * 1.8, n, x, y + 0.5, 9)
}

/** 45 degree section lines over a box; call inside a clip. */
function bpHatch(g: Ctx, x: number, y: number, w: number, h: number, gap: number, ink: string, alpha: number) {
  g.lineWidth = 0.5; g.strokeStyle = `rgba(${ink},${alpha})`; g.beginPath()
  for (let d = -h; d < w; d += gap) { g.moveTo(x + d, y + h); g.lineTo(x + d + h, y) }
  g.stroke()
}

function bpCircle(g: Ctx, cx: number, cy: number, r: number) { g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke() }

/** A toothed wheel outline: trapezoid teeth around a root circle. */
function bpGearPath(g: Ctx, cx: number, cy: number, R: number, teeth: number, depth: number, rot: number) {
  const step = (Math.PI * 2) / teeth, root = R - depth
  g.beginPath()
  for (let i = 0; i < teeth; i++) {
    const a = rot + i * step
    ;([[0, root], [0.14, root], [0.26, R], [0.5, R], [0.62, root]] as [number, number][]).forEach(([f, r], j) => {
      const x = cx + Math.cos(a + f * step) * r, y = cy + Math.sin(a + f * step) * r
      if (i === 0 && j === 0) g.moveTo(x, y); else g.lineTo(x, y)
    })
  }
  g.closePath()
}

/** A flange seen from the front: toothed rim, rings, a hatched sector in section, a bolt circle, centre lines and dimensions. */
function bpFlange(g: Ctx, cx: number, cy: number, R: number, rot: number, ink: string, k: number, mono: string) {
  const S = (a: number) => `rgba(${ink},${a * k})`
  g.lineJoin = 'round'; g.lineWidth = 0.75
  g.strokeStyle = S(0.26); bpGearPath(g, cx, cy, R, 40, R * 0.05, rot); g.stroke()
  g.strokeStyle = S(0.14); for (const f of [0.9, 0.86, 0.38, 0.16]) bpCircle(g, cx, cy, R * f)
  g.strokeStyle = S(0.24); bpCircle(g, cx, cy, R * 0.64); bpCircle(g, cx, cy, R * 0.3)
  // sections: two opposite sectors of the ring, hatched
  for (const a0 of [rot - 2.0, rot + Math.PI - 2.0]) {
    g.save(); g.beginPath(); g.arc(cx, cy, R * 0.86, a0, a0 + 1.15); g.arc(cx, cy, R * 0.64, a0 + 1.15, a0, true); g.closePath(); g.clip()
    bpHatch(g, cx - R, cy - R, R * 2, R * 2, 4.4, ink, 0.11 * k); g.restore()
  }
  // bolt circle with eight holes, each with its own cross
  g.setLineDash([9, 3]); g.strokeStyle = S(0.16); bpCircle(g, cx, cy, R * 0.75); g.setLineDash([])
  for (let i = 0; i < 8; i++) {
    const a = rot + (i * Math.PI) / 4 + Math.PI / 8, bx = cx + Math.cos(a) * R * 0.75, by = cy + Math.sin(a) * R * 0.75, r = R * 0.055
    g.strokeStyle = S(0.24); bpCircle(g, bx, by, r); g.strokeStyle = S(0.14); bpCircle(g, bx, by, r * 0.5)
    g.beginPath(); g.moveTo(bx - r * 1.7, by); g.lineTo(bx + r * 1.7, by); g.moveTo(bx, by - r * 1.7); g.lineTo(bx, by + r * 1.7); g.stroke()
  }
  // centre lines (long dash, short dash)
  g.setLineDash([26, 4, 3, 4]); g.strokeStyle = S(0.2); g.beginPath()
  g.moveTo(cx - R * 1.22, cy); g.lineTo(cx + R * 1.22, cy); g.moveTo(cx, cy - R * 1.22); g.lineTo(cx, cy + R * 1.22); g.stroke(); g.setLineDash([])
  // dimensions and a radius leader
  bpDim(g, cx - R, cy, cx + R, cy, R * 1.2, `Ø ${Math.round(R * 2)}`, mono, ink, 0.17 * k)
  bpDim(g, cx - R * 0.64, cy, cx + R * 0.64, cy, -R * 1.16, `Ø ${Math.round(R * 1.28)}`, mono, ink, 0.17 * k)
  const la = rot + 0.9
  g.strokeStyle = S(0.2); g.lineWidth = 0.6; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(la) * R * 0.86, cy + Math.sin(la) * R * 0.86); g.stroke()
  bpArrow(g, cx + Math.cos(la) * R * 0.86, cy + Math.sin(la) * R * 0.86, la, ink, 0.2 * k)
  bpText(g, mono, ink, 0.3 * k, `R ${Math.round(R * 0.86)}`, cx + Math.cos(la) * R * 0.5 + 12, cy + Math.sin(la) * R * 0.5 - 6, 8, la)
  bpBalloon(g, cx + R * 1.16, cy - R * 0.62, '1', cx + Math.cos(rot - 0.52) * R * 0.99, cy + Math.sin(rot - 0.52) * R * 0.99, mono, ink, 0.2 * k)
  bpBalloon(g, cx - R * 1.14, cy + R * 0.56, '2', cx + Math.cos(rot + 2.6) * R * 0.75, cy + Math.sin(rot + 2.6) * R * 0.75, mono, ink, 0.2 * k)
  bpText(g, mono, ink, 0.3 * k, 'SECTION A–A', cx, cy - R * 1.36, 9)
}

/** Isometric wireframe of stacked blocks on an isometric floor grid: hidden edges are dashed. */
function bpIso(g: Ctx, ox: number, oy: number, s: number, ink: string, k: number, mono: string) {
  const P = (x: number, y: number, z: number): [number, number] => [ox + (x - y) * 0.866 * s, oy + (x + y) * 0.5 * s - z * s]
  const S = (a: number) => `rgba(${ink},${a * k})`
  g.lineWidth = 0.5; g.strokeStyle = S(0.08); g.beginPath()
  for (let i = 0; i <= 10; i++) { const [a, b] = P(i, 0, 0), [c, d] = P(i, 8, 0); g.moveTo(a, b); g.lineTo(c, d) }
  for (let j = 0; j <= 8; j++) { const [a, b] = P(0, j, 0), [c, d] = P(10, j, 0); g.moveTo(a, b); g.lineTo(c, d) }
  g.stroke()
  const boxes: [number, number, number, number, number, number][] = [[1, 1, 0, 7, 5, 1.2], [2, 2, 1.2, 4, 3, 2], [5.4, 3, 1.2, 2, 2, 4.4], [1.2, 5.2, 1.2, 2.2, 0.8, 1.4]]
  const line = (pts: [number, number][]) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke() }
  g.lineJoin = 'round'
  for (const [x, y, z, a, b, c] of boxes) {
    const v = (i: number, j: number, l: number) => P(x + i * a, y + j * b, z + l * c)
    g.setLineDash([]); g.lineWidth = 0.75; g.strokeStyle = S(0.26)
    line([v(0, 0, 1), v(1, 0, 1), v(1, 1, 1), v(0, 1, 1), v(0, 0, 1)])
    line([v(1, 0, 1), v(1, 0, 0), v(1, 1, 0), v(1, 1, 1)]); line([v(0, 1, 1), v(0, 1, 0), v(1, 1, 0)])
    g.setLineDash([4, 3]); g.strokeStyle = S(0.13)
    line([v(1, 0, 0), v(0, 0, 0), v(0, 1, 0)]); line([v(0, 0, 0), v(0, 0, 1)]); g.setLineDash([])
  }
  const [p1x, p1y] = P(1, 6, 0), [p2x, p2y] = P(8, 6, 0), [q1x, q1y] = P(8, 1, 0), [q2x, q2y] = P(8, 6, 0)
  bpDim(g, p1x, p1y, p2x, p2y, 22, '5250', mono, ink, 0.17 * k)
  bpDim(g, q1x, q1y, q2x, q2y, -22, '3750', mono, ink, 0.17 * k)
  const [bx, by] = P(5.4 + 1, 3 + 1, 5.6)
  bpBalloon(g, bx + 60, by - 34, '3', bx, by, mono, ink, 0.2 * k)
  const [tx, ty] = P(0, 8.9, 0); bpText(g, mono, ink, 0.3 * k, 'ISOMETRIC VIEW · NTS', tx - 20, ty + 22, 9)
}

/** A stepped shaft in section: outline, hatched body, centre line and a chain of length dimensions. */
function bpShaft(g: Ctx, x0: number, cy: number, u: number, ink: string, k: number, mono: string) {
  const S = (a: number) => `rgba(${ink},${a * k})`
  const seg: [number, number][] = [[70, 34], [46, 46], [120, 58], [60, 42], [96, 30]]
  const L = seg.reduce((s, [l]) => s + l, 0) * u, rmax = 58 * u
  g.lineJoin = 'round'; g.lineWidth = 0.75; g.strokeStyle = S(0.26)
  g.beginPath(); let x = x0
  g.moveTo(x0, cy - seg[0][1] * u)
  seg.forEach(([l, r], i) => { g.lineTo(x, cy - r * u); x += l * u; g.lineTo(x, cy - r * u); if (seg[i + 1]) g.lineTo(x, cy - seg[i + 1][1] * u) })
  g.lineTo(x, cy + seg[seg.length - 1][1] * u)
  for (let i = seg.length - 1; i >= 0; i--) { const [l, r] = seg[i]; g.lineTo(x, cy + r * u); x -= l * u; g.lineTo(x, cy + r * u); if (i > 0) g.lineTo(x, cy + seg[i - 1][1] * u) }
  g.closePath(); g.stroke()
  g.save(); g.clip(); bpHatch(g, x0, cy - rmax, L, rmax * 2, 4.4, ink, 0.1 * k); g.restore()
  g.setLineDash([26, 4, 3, 4]); g.strokeStyle = S(0.2); g.beginPath(); g.moveTo(x0 - 30, cy); g.lineTo(x0 + L + 30, cy); g.stroke(); g.setLineDash([])
  x = x0
  seg.forEach(([l, r]) => {
    bpDim(g, x, cy + r * u, x + l * u, cy + r * u, (rmax - r * u) + 22, String(Math.round(l * 2.5)), mono, ink, 0.17 * k)
    bpText(g, mono, ink, 0.26 * k, `Ø${r * 2}`, x + (l * u) / 2, cy - r * u - 9, 7.5)
    x += l * u
  })
  bpDim(g, x0, cy + rmax, x0 + L, cy + rmax, rmax + 58, String(Math.round(seg.reduce((s, [l]) => s + l, 0) * 2.5)), mono, ink, 0.17 * k)
  bpText(g, mono, ink, 0.3 * k, 'SHAFT · SCALE 1:1', x0 + L / 2, cy - rmax - 30, 9)
}

/** A protractor arc: three scales with ticks every 2, 10 and 30 degrees, and figures at each 30. */
function bpProtractor(g: Ctx, cx: number, cy: number, r: number, a0: number, a1: number, ink: string, k: number, mono: string) {
  const S = (a: number) => `rgba(${ink},${a * k})`
  g.lineWidth = 0.7; g.strokeStyle = S(0.22)
  g.beginPath(); g.arc(cx, cy, r, a0, a1); g.stroke()
  g.strokeStyle = S(0.13); g.beginPath(); g.arc(cx, cy, r - 36, a0, a1); g.stroke(); g.beginPath(); g.arc(cx, cy, r + 14, a0, a1); g.stroke()
  g.lineWidth = 0.6; g.strokeStyle = S(0.22); g.beginPath()
  const deg = Math.PI / 180, span = Math.round((a1 - a0) / deg)
  for (let d = 0; d <= span; d += 2) {
    const a = a0 + d * deg, len = d % 30 === 0 ? 18 : d % 10 === 0 ? 11 : 5
    g.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); g.lineTo(cx + Math.cos(a) * (r - len), cy + Math.sin(a) * (r - len))
  }
  g.stroke()
  g.strokeStyle = S(0.09); g.beginPath()
  for (let d = 0; d <= span; d += 30) { const a = a0 + d * deg; g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * (r + 14), cy + Math.sin(a) * (r + 14)) }
  g.stroke()
  for (let d = 0; d <= span; d += 30) { const a = a0 + d * deg; bpText(g, mono, ink, 0.3 * k, `${d}°`, cx + Math.cos(a) * (r + 28), cy + Math.sin(a) * (r + 28), 8) }
}

function bpRegMark(g: Ctx, x: number, y: number, ink: string, alpha: number) {
  g.lineWidth = 0.6; g.strokeStyle = `rgba(${ink},${alpha})`; bpCircle(g, x, y, 5)
  g.beginPath(); g.moveTo(x - 10, y); g.lineTo(x + 10, y); g.moveTo(x, y - 10); g.lineTo(x, y + 10); g.stroke()
}

function composeBlueprint({ g, w, h, ink, k, rnd, mono, seed }: Comp) {
  const S = (a: number) => `rgba(${ink},${a * k})`
  // 1 · the sheet: a fine grid with a heavier line every fifth
  g.lineWidth = 0.5
  g.strokeStyle = S(0.05); g.beginPath()
  for (let x = 0; x <= w; x += 12) if (x % 60) { g.moveTo(x, 0); g.lineTo(x, h) }
  for (let y = 0; y <= h; y += 12) if (y % 60) { g.moveTo(0, y); g.lineTo(w, y) }
  g.stroke()
  g.strokeStyle = S(0.1); g.beginPath()
  for (let x = 0; x <= w; x += 60) { g.moveTo(x, 0); g.lineTo(x, h) }
  for (let y = 0; y <= h; y += 60) { g.moveTo(0, y); g.lineTo(w, y) }
  g.stroke()
  for (let y = 60; y < h; y += 180) for (let x = 60; x < w; x += 180) bpRegMark(g, x, y, ink, 0.12 * k)

  // 2 · construction circles and tangents behind the flange
  const fx = Math.round(w * 0.66 / 60) * 60, fy = Math.round(h * 0.62 / 60) * 60, rot = rnd() * 0.3
  g.setLineDash([14, 5]); g.lineWidth = 0.6; g.strokeStyle = S(0.1)
  bpCircle(g, fx, fy, 480); bpCircle(g, fx, fy, 560)
  g.setLineDash([]); g.strokeStyle = S(0.07); g.beginPath()
  for (const a of [-0.35, 0.2, 0.75, 2.4]) { g.moveTo(fx + Math.cos(a) * 80, fy + Math.sin(a) * 80); g.lineTo(fx + Math.cos(a) * 640, fy + Math.sin(a) * 640) }
  g.stroke()

  // 3 · the drawings
  bpFlange(g, fx, fy, 300, rot, ink, k, mono)
  bpIso(g, w * 0.2, h * 0.095, 36, ink, k, mono)
  bpShaft(g, Math.round(w * 0.07 / 12) * 12, Math.round(h * 0.828 / 12) * 12, 1.1, ink, k, mono)
  bpProtractor(g, w - 70, 70, 210, Math.PI * 0.5, Math.PI, ink, k, mono)
  bpBalloon(g, w * 0.5, h * 0.8, '4', w * 0.435, h * 0.84, mono, ink, 0.2 * k)

  // 4 · notes
  bpText(g, mono, ink, 0.3 * k, `DWG ${seed.slice(-10)}`, w * 0.5, h * 0.956, 8.5)
  bpText(g, mono, ink, 0.24 * k, 'ALL DIMENSIONS IN MM · ±0.1', w * 0.5, h * 0.956 + 13, 7.5)
  bpText(g, mono, ink, 0.3 * k, 'SCALE 1:2', fx, fy + 300 * 1.2 + 62, 9)
}

/* ── guilloché security print ──────────────────────────────────────────────────────────────────────────────────── */
// The engraved lace of banknotes and share certificates, which is hard to copy because its fine moiré breaks up in a scan: round
// rosettes built from overlapping circles and lobed hairline rings that drift out of step, a ring of microprint round the largest,
// and two crossed line screens that beat into a soft moiré. No waves, no ribbons: everything is radial or straight.

/** `n` equal circles whose centres sit on a ring of radius `d`: the classic spirograph flower (it reaches out to 2·d when rr = d). */
function flower(g: Ctx, cx: number, cy: number, d: number, rr: number, n: number, phase: number) {
  g.beginPath()
  for (let i = 0; i < n; i++) { const a = phase + (i * TAU) / n, x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d; g.moveTo(x + rr, y); g.arc(x, y, rr, 0, TAU) }
  g.stroke()
}

/** `rings` closed curves from r0 to r1, each with `lobes` swells; every ring is turned a little further than the last, so they weave into lace. */
function lobedRings(g: Ctx, cx: number, cy: number, r0: number, r1: number, rings: number, lobes: number, amp: number, twist: number) {
  const steps = 540
  for (let j = 0; j < rings; j++) {
    const f = rings > 1 ? j / (rings - 1) : 0, r = r0 + (r1 - r0) * f
    g.beginPath()
    for (let s = 0; s <= steps; s++) {
      const a = (s / steps) * TAU, rr = r + amp * Math.sin(lobes * a + j * twist), x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr
      if (s) g.lineTo(x, y); else g.moveTo(x, y)
    }
    g.closePath(); g.stroke()
  }
}

/** Text set round a circle, repeated to fill it. */
function ringText(g: Ctx, cx: number, cy: number, r: number, text: string, size: number, color: string, mono: string) {
  const base = Array.from(text), n = Math.floor((TAU * r) / (size * 0.6 + 1.4)), step = TAU / n
  g.save(); g.font = `400 ${size}px ${mono}`; g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'
  for (let i = 0; i < n; i++) {
    g.save(); g.translate(cx, cy); g.rotate(i * step); g.translate(r, 0); g.rotate(Math.PI / 2); g.fillText(base[i % base.length], 0, 0); g.restore()
  }
  g.restore()
}

/** One rosette: a spirograph flower in the middle, a lace of lobed rings round it and fine outlines at the rim. */
function rosette(g: Ctx, cx: number, cy: number, R: number, lobes: number, petals: number, ink: string, k: number, phase: number) {
  g.lineWidth = 0.5
  g.strokeStyle = `rgba(${ink},${0.17 * k})`; flower(g, cx, cy, R * 0.3, R * 0.3, petals, phase)
  g.strokeStyle = `rgba(${ink},${0.12 * k})`; flower(g, cx, cy, R * 0.18, R * 0.42, petals, phase + Math.PI / petals)
  g.strokeStyle = `rgba(${ink},${0.2 * k})`; lobedRings(g, cx, cy, R * 0.66, R * 0.94, 26, lobes, R * 0.05, 0.32)
  g.strokeStyle = `rgba(${ink},${0.2 * k})`; g.beginPath()
  for (const f of [0.05, 0.1, 0.6, 1, 1.04]) { g.moveTo(cx + R * f, cy); g.arc(cx, cy, R * f, 0, TAU) }
  g.stroke()
}

function composeGuilloche({ g, w, h, ink, k, rnd, pick, scale, mono, seed }: Comp) {
  const J = (a: number) => (rnd() - 0.5) * a

  // 1 · two patches of crossed line screens: their slight difference in angle beats into a soft moiré
  for (const [px, py, pr, deg] of [[w * 0.1, h * 0.52, 300, 52], [w * 0.9, h * 0.9, 270, 128]]) {
    softPatch(g, px, py, pr, scale, L => {
      L.lineWidth = 0.45; L.strokeStyle = `rgba(${ink},${0.1 * k})`
      for (const a of [deg, deg + 1.6]) {
        const rad = (a * Math.PI) / 180, c = Math.cos(rad), s = Math.sin(rad)
        L.beginPath()
        for (let d = -pr * 1.5; d < pr * 1.5; d += 4.6) { L.moveTo(px + c * -pr * 1.5 - s * d, py + s * -pr * 1.5 + c * d); L.lineTo(px + c * pr * 1.5 - s * d, py + s * pr * 1.5 + c * d) }
        L.stroke()
      }
    })
  }

  // 2 · the rosettes: one large, behind the middle of the sheet, and three smaller ones, each softly faded at its rim
  const main = { x: w * 0.66 + J(60), y: h * 0.56 + J(80), R: 340 }
  const small: [number, number, number][] = [[w * 0.17 + J(40), h * 0.13 + J(30), 175], [w * 0.2 + J(40), h * 0.87 + J(30), 215], [w * 0.92, h * 0.1 + J(30), 150]]
  const sets: [number, number, number][] = [[main.x, main.y, main.R], ...small]
  for (const [cx, cy, R] of sets) {
    const big = R === main.R, lobes = big ? pick(14, 22) : pick(9, 15), petals = big ? pick(32, 44) : pick(20, 30), phase = rnd() * TAU
    softPatch(g, cx, cy, R * 1.4, scale, L => rosette(L, cx, cy, R, lobes, petals, ink, k, phase))
  }

  // 3 · microprint set round the large rosette, with registration ticks at the four compass points
  ringText(g, main.x, main.y, main.R * 1.12, `TORCH ENGINEER · ${seed} · `, 6.5, `rgba(${ink},${0.22 * k})`, mono)
  g.lineWidth = 0.6; g.strokeStyle = `rgba(${ink},${0.2 * k})`; g.beginPath()
  for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2, c = Math.cos(a), s = Math.sin(a); g.moveTo(main.x + c * main.R * 1.18, main.y + s * main.R * 1.18); g.lineTo(main.x + c * main.R * 1.3, main.y + s * main.R * 1.3) }
  g.stroke()
  g.font = `400 7px ${mono}`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = `rgba(${ink},${0.22 * k})`
  g.fillText(`GUILLOCHÉ · ${seed.slice(-8)}`, main.x, main.y + main.R * 1.3 + 14)
}

const bgCache = new Map<string, HTMLCanvasElement>()

function securityBackground(seedText: string, theme: Theme, w: number, h: number, scale: number, mono: string, style: PatternStyle): HTMLCanvasElement {
  const key = `${style}|${theme}|${seedText}|${w}x${h}|${scale}`
  const hit = bgCache.get(key); if (hit) return hit
  const c = document.createElement('canvas'); c.width = Math.round(w * scale); c.height = Math.round(h * scale)
  const g = c.getContext('2d')!; g.scale(scale, scale)
  const ink = INK[theme], rnd = mulberry32(fnv1a(`${style}:${seedText}`))
  const k = theme === 'dark' ? 1.45 : 0.8   // light ink on black reads weaker than dark ink on white: balance the two themes
  const pick = (a: number, b: number) => a + Math.floor(rnd() * (b - a + 1))

  // 1 · fine grain over the whole sheet (all styles)
  g.fillStyle = g.createPattern(grainTile(theme), 'repeat')!
  g.save(); g.translate(-Math.floor(rnd() * 384), -Math.floor(rnd() * 384)); g.fillRect(0, 0, w + 384, h + 384); g.restore()

  // 2 · the style's own composition
  const comp: Comp = { g, w, h, ink, k, rnd, pick, scale, mono, seed: seedText }
  if (style === 'blueprint') composeBlueprint(comp)
  else if (style === 'vitruvian') composeVitruvian(comp)
  else if (style === 'guilloche') composeGuilloche(comp)
  else composeCircuit(comp)

  // 3 · frame: two hairlines and microprint between them (all styles), then corner marks and edge details that belong to the style's own concept
  const a = 30, b = 42
  g.lineWidth = 0.9
  g.strokeStyle = `rgba(${ink},0.075)`; g.strokeRect(a, a, w - a * 2, h - a * 2)
  g.strokeStyle = `rgba(${ink},0.05)`; g.strokeRect(b, b, w - b * 2, h - b * 2)
  const label = `TORCH ENGINEER · ORIGINAL DOCUMENT · ${seedText} · `
  const micro = `rgba(${ink},0.2)`, span = w - b * 2 - 30
  microprint(g, label, b + 15, a + 9, span, micro, mono)
  microprint(g, label, b + 15, h - a - 3, span, micro, mono)
  microprint(g, label, a + 3, b + 15, h - b * 2 - 30, micro, mono, Math.PI / 2)
  microprint(g, label, w - a - 3, b + 15, h - b * 2 - 30, micro, mono, Math.PI / 2)
  if (style === 'blueprint') {
    // drawing-sheet zones: tick marks on the outer margin with a number per column and a letter per row
    const cols = 10, rows = 12, cw = w / cols, rh = h / rows
    g.lineWidth = 0.7; g.strokeStyle = `rgba(${ink},0.16)`; g.beginPath()
    for (let i = 0; i <= cols; i++) { const x = i * cw; g.moveTo(x, 0); g.lineTo(x, a - 5); g.moveTo(x, h); g.lineTo(x, h - a + 5) }
    for (let j = 0; j <= rows; j++) { const y = j * rh; g.moveTo(0, y); g.lineTo(a - 5, y); g.moveTo(w, y); g.lineTo(w - a + 5, y) }
    g.stroke()
    for (let i = 0; i < cols; i++) for (const y of [14, h - 14]) bpText(g, mono, ink, 0.3, String(i + 1), (i + 0.5) * cw, y, 8)
    for (let j = 0; j < rows; j++) for (const x of [14, w - 14]) bpText(g, mono, ink, 0.3, String.fromCharCode(65 + j), x, (j + 0.5) * rh, 8)
    for (const [x, y] of [[a, a], [w - a, a], [a, h - a], [w - a, h - a]]) bpRegMark(g, x, y, ink, 0.2)
  } else if (style === 'vitruvian') {
    // a miniature circle-and-square in each corner, and a scale of eighths just inside the frame, top and bottom
    for (const [x, y] of [[a, a], [w - a, a], [a, h - a], [w - a, h - a]]) {
      g.lineWidth = 0.65; g.strokeStyle = `rgba(${ink},0.16)`; g.beginPath()
      g.moveTo(x + 11, y); g.arc(x, y, 11, 0, TAU); g.rect(x - 9.7, y - 9.7, 19.4, 19.4)
      g.moveTo(x - 16, y); g.lineTo(x + 16, y); g.moveTo(x, y - 16); g.lineTo(x, y + 16)
      g.stroke()
    }
    for (const y of [62, h - 62]) {
      g.lineWidth = 0.6; g.strokeStyle = `rgba(${ink},${0.1 * k})`; g.beginPath()
      g.moveTo(84, y); g.lineTo(w - 84, y)
      const span = w - 168
      for (let i = 0; i <= 96; i++) { const x = 84 + (span * i) / 96, len = i % 12 === 0 ? 9 : i % 6 === 0 ? 6 : i % 2 === 0 ? 4 : 2.5; g.moveTo(x, y - len); g.lineTo(x, y + len) }
      g.stroke()
    }
  } else if (style === 'guilloche') {
    // a tiny rosette in each corner, and a dotted security thread just inside the frame, top and bottom
    for (const [x, y] of [[a, a], [w - a, a], [a, h - a], [w - a, h - a]]) {
      g.lineWidth = 0.55; g.strokeStyle = `rgba(${ink},0.17)`; flower(g, x, y, 5.5, 5.5, 12, 0)
      g.beginPath(); g.moveTo(x + 13, y); g.arc(x, y, 13, 0, TAU); g.stroke()
    }
    g.lineWidth = 0.9; g.strokeStyle = `rgba(${ink},${0.12 * k})`; g.setLineDash([1.6, 3.4])
    for (const y of [62, h - 62]) { g.beginPath(); g.moveTo(84, y); g.lineTo(w - 84, y); g.stroke() }
    g.setLineDash([])
  } else {
    // a mounting hole in each corner, and a straight bus of six traces just inside the frame, top and bottom
    for (const [x, y] of [[a, a], [w - a, a], [a, h - a], [w - a, h - a]]) mountHole(g, x, y, ink, 0.16)
    bus(g, [[84, 62], [w - 84, 62]], 6, 3.2, ink, 0.08 * k, false)
    bus(g, [[84, h - 62], [w - 84, h - 62]], 6, 3.2, ink, 0.08 * k, false)
  }

  bgCache.set(key, c)
  if (bgCache.size > 8) bgCache.delete(bgCache.keys().next().value as string)
  return c
}

/** Lays the page out. With draw=false nothing is painted: it only measures, so the canvas can be given the right height. */
function paint(ctx: Ctx, m: DocModel, theme: Theme, logo: HTMLImageElement | null, scale: number, H: number, draw: boolean, pattern: PatternStyle): number {
  const T = TOKENS[theme]
  const { sans, mono } = fontVars()
  const L = BL[m.locale].doc
  const isReceipt = m.kind === 'receipt'
  const dash = L.dash

  const sansF = (px: number, weight = 400) => `${weight} ${px}px ${sans}`
  const monoF = (px: number) => `400 ${px}px ${mono}`
  const eyebrow = (text: string, x: number, y: number, color = T.muted, align: 'left' | 'right' = 'left', px = 15) => {
    ctx.font = monoF(px); ctx.fillStyle = color; ctx.textBaseline = 'alphabetic'
    if (draw) spaced(ctx, text.toUpperCase(), x, y, px * 0.22, align)
  }
  const rule = (y: number, color = T.line) => { if (!draw) return; ctx.fillStyle = color; ctx.fillRect(M, y, CW, 1.5) }
  const text = (s: string, x: number, y: number, font: string, color: string, align: CanvasTextAlign = 'left') => {
    ctx.font = font; ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'alphabetic'
    if (draw) ctx.fillText(s, x, y)
    ctx.textAlign = 'left'
  }

  if (draw) {
    ctx.setTransform(scale, 0, 0, scale, 0, 0)
    ctx.fillStyle = T.bg; ctx.fillRect(0, 0, W, H)
    ctx.drawImage(securityBackground(`${m.number || 'TORCH'}`, theme, W, H, scale, mono, pattern), 0, 0, W, H)
  }

  // ── header: logo left, document label + number right
  const logoH = 58, logoW = logoH * LOGO_RATIO
  if (draw && logo) ctx.drawImage(tintedLogo(logo, logoW * scale, logoH * scale, T.fg), M, M, logoW, logoH)
  else if (draw) text(BILLING_COMPANY.name, M, M + 44, sansF(46, 300), T.fg)
  eyebrow(L[m.kind], W - M, M + 22, T.muted, 'right')
  text(m.number || dash, W - M, M + 56, monoF(20), T.fg, 'right')
  let y = M + logoH + 40
  rule(y)

  // ── title (+ PAID pill on receipts)
  y += 120
  text(L[m.kind], M, y, sansF(92, 300), T.fg)
  if (isReceipt) {
    ctx.font = monoF(16)
    const label = L.stamp.toUpperCase(), tw = Array.from(label).reduce((a, c) => a + ctx.measureText(c).width + 3.5, -3.5)
    const pw = tw + 56, ph = 46, px = W - M - pw, py = y - 58
    if (draw) { ctx.strokeStyle = T.strong; ctx.lineWidth = 1.5; pill(ctx, px, py, pw, ph); ctx.stroke() }
    ctx.fillStyle = T.fg; if (draw) spaced(ctx, label, px + 28, py + 29, 3.5)
  }
  y += 70

  // ── who / details: two columns
  const colTop = y
  const rightX = M + 550
  // the label column is as wide as the longest label (e.g. "TANGGAL PEMBAYARAN"), so a label never runs into its value
  const rows = [...m.dates, ...m.details].filter(r => r.value.trim())
  ctx.font = monoF(13)
  const labelW = Math.max(0, ...rows.map(r => spacedWidth(ctx, r.label.toUpperCase(), 13 * 0.22)))
  const valX = rightX + Math.max(180, Math.ceil(labelW) + 34), valW = W - M - valX
  // left: billed to / received from
  eyebrow(isReceipt ? L.receivedFrom : L.billedTo, M, colTop)
  let ly = colTop + 48
  const c = m.client
  ctx.font = sansF(32, 400)
  for (const s of wrap(ctx, c.name || dash, 500)) { text(s, M, ly, sansF(32, 400), T.fg); ly += 42 }
  ctx.font = sansF(22, 400)
  for (const part of [c.company, c.address, c.email, c.phone]) {
    if (!part.trim()) continue
    ctx.font = sansF(22, 400)
    for (const s of wrap(ctx, part, 500)) { text(s, M, ly, sansF(22, 400), T.muted); ly += 32 }
  }
  // right: details
  eyebrow(L.details, rightX, colTop)
  let ry = colTop + 48
  for (const row of rows) {
    ctx.font = sansF(22, 400)
    const lines = wrap(ctx, row.value, valW)
    eyebrow(row.label, rightX, ry - 3, T.muted, 'left', 13)
    lines.forEach((s, i) => text(s, valX, ry + i * 32, sansF(22, 400), T.fg))
    ry += Math.max(1, lines.length) * 32 + 14
  }
  y = Math.max(ly, ry) + 52
  rule(y)

  // ── charges table
  y += 52
  eyebrow(isReceipt ? L.paymentFor : L.description, M, y)
  eyebrow(L.amount, W - M, y, T.muted, 'right')
  y += 22
  rule(y)
  const amountColW = 300
  const tableRows = m.lines.length ? m.lines : [{ desc: dash, amountMinor: 0 }]
  for (const row of tableRows) {
    ctx.font = sansF(26, 400)
    const lines = wrap(ctx, row.desc || dash, CW - amountColW - 30)
    const first = y + 52
    lines.forEach((s, i) => text(s, M, first + i * 36, sansF(26, 400), T.fg))
    text(m.lines.length ? money(row.amountMinor, m.cur) : dash, W - M, first, sansF(26, 400), T.fg, 'right')
    y = first + (lines.length - 1) * 36 + 30
    rule(y)
  }

  // ── total
  y += 74
  eyebrow(isReceipt ? L.amountPaid : L.total, W - M, y, T.muted, 'right')
  y += 80
  text(money(m.totalMinor, m.cur), W - M, y, sansF(76, 300), T.fg, 'right')
  y += 100

  // ── notes / payment instructions
  for (const [label, body] of [[L.payInfo, m.payInfo], [L.notes, m.notes]] as const) {
    if (!body.trim()) continue
    eyebrow(label, M, y)
    ctx.font = sansF(22, 400)
    const lines = wrap(ctx, body.trim(), 700)
    lines.forEach((s, i) => text(s, M, y + 44 + i * 33, sansF(22, 400), T.muted))
    y += 44 + lines.length * 33 + 44
  }

  // ── footer (pinned to the bottom of an A4 page, below the content on longer ones)
  const footH = 150
  const fy = Math.max(y + 40, MIN_H - M - footH)
  rule(fy)
  text(L.thanks, M, fy + 56, sansF(22, 300), T.fg)
  const info = [BILLING_COMPANY.legal, BILLING_COMPANY.email, BILLING_COMPANY.phone, BILLING_COMPANY.web, BILLING_COMPANY.location]
  info.forEach((s, i) => { ctx.font = monoF(15); ctx.fillStyle = i === 0 ? T.fg : T.muted; ctx.textAlign = 'left'; if (draw) spaced(ctx, s, W - M, fy + 40 + i * 26, 1.2, 'right') })
  return fy + footH + M - 40
}

/** Renders a document to a new canvas. scale 1 = preview, 2 = download (2480 px wide). */
export function renderDocument(model: DocModel, opts: { theme: Theme; logo: HTMLImageElement | null; scale: number; pattern?: PatternStyle }): HTMLCanvasElement {
  const pattern = opts.pattern ?? 'circuit'
  const probe = document.createElement('canvas').getContext('2d')!
  const H = Math.max(MIN_H, Math.ceil(paint(probe, model, opts.theme, opts.logo, 1, MIN_H, false, pattern)))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(W * opts.scale); canvas.height = Math.round(H * opts.scale)
  paint(canvas.getContext('2d')!, model, opts.theme, opts.logo, opts.scale, H, true, pattern)
  return canvas
}

export const loadLogo = () => new Promise<HTMLImageElement>((resolve, reject) => {
  const img = new Image(); img.onload = () => resolve(img); img.onerror = reject; img.src = LOGO_SRC
})

const toBlob = (canvas: HTMLCanvasElement, type: string, q?: number) =>
  new Promise<Blob>((res, rej) => canvas.toBlob(b => (b ? res(b) : rej(new Error('encode failed'))), type, q))

export const canvasToPng = (canvas: HTMLCanvasElement) => toBlob(canvas, 'image/png')

/** One-page PDF (A4 width) that holds the rendered page as a JPEG image. */
export async function canvasToPdf(canvas: HTMLCanvasElement): Promise<Blob> {
  const jpeg = new Uint8Array(await (await toBlob(canvas, 'image/jpeg', 0.95)).arrayBuffer())
  const pw = 595.28, ph = +(pw * canvas.height / canvas.width).toFixed(2)
  const enc = new TextEncoder()
  const chunks: Uint8Array[] = []
  const offsets: number[] = []
  let size = 0
  const add = (d: Uint8Array | string) => { const u = typeof d === 'string' ? enc.encode(d) : d; chunks.push(u); size += u.length }
  const obj = (n: number, body: (Uint8Array | string)[]) => { offsets[n] = size; add(`${n} 0 obj\n`); body.forEach(add); add('\nendobj\n') }

  add('%PDF-1.4\n')
  obj(1, ['<< /Type /Catalog /Pages 2 0 R >>'])
  obj(2, ['<< /Type /Pages /Kids [3 0 R] /Count 1 >>'])
  obj(3, [`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pw} ${ph}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`])
  obj(4, [`<< /Type /XObject /Subtype /Image /Width ${canvas.width} /Height ${canvas.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`, jpeg, '\nendstream'])
  const content = `q ${pw} 0 0 ${ph} 0 0 cm /Im0 Do Q`
  obj(5, [`<< /Length ${content.length} >>\nstream\n${content}\nendstream`])
  const xref = size
  add(`xref\n0 6\n0000000000 65535 f \n${[1, 2, 3, 4, 5].map(n => `${String(offsets[n]).padStart(10, '0')} 00000 n \n`).join('')}`)
  add(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`)
  return new Blob(chunks as BlobPart[], { type: 'application/pdf' })
}

export function saveBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url; a.download = filename
  document.body.appendChild(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 4000)
}
