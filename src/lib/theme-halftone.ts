/**
 * Dark <-> light theme switch with a halftone-dot transition. Black and white only.
 *
 * How it works
 *  1. The View Transitions API snapshots the OLD theme. The NEW theme is applied underneath it, live.
 *  2. The old snapshot is cut into a square grid of round dots by an SVG filter. Each dot starts big enough to merge
 *     with its neighbours (so the old page looks untouched), then shrinks to nothing. The moment a dot starts to shrink
 *     depends on its distance from the toggle, so a front travels outward and, behind it, the dot size falls off
 *     smoothly: big dots far from the toggle, tiny ones near it, exactly like a halftone gradient.
 *  3. Nothing is painted: the only colours on screen are the two page themes. The new page shows through the gaps
 *     between the dots.
 *
 * The filter is driven by a 2-channel map, baked once per click (see buildHalftoneMap):
 *     R = the cell's start time (0 = nearest the toggle, 1 = farthest corner), constant over each dot cell;
 *     G = distance from the cell centre (0 at the centre, 1 at the cell corner), i.e. the cone every dot is cut from.
 *   A pixel of the old page is kept while   RADIUS_0 - GAIN * (t - R) - G  is above zero,   where t is the moving
 *   threshold. That is linear in R, G and t, so a single feComposite "arithmetic" primitive evaluates it and the whole
 *   animation is one attribute (k4) updated per frame.
 *
 * Browsers without View Transitions, and users with "reduce motion", get the plain cross-fade (the caller falls back
 * when this returns false).
 *
 * The logo orb keeps moving the whole time (see lib/orb-bridge.ts). The old page is a frozen screenshot, so the orb is
 * left out of it and a LIVE copy of the orb (old colours) is drawn in its own overlay layer, cut by the very same
 * filter.
 */
import { orbBridge } from '@/lib/orb-bridge'

export const SWEEP_MS = 1500   // time for the dots to shrink away across the whole page
const VT_MS = 1700             // view-transition lifetime (>= SWEEP_MS)
const RADIUS_0 = 1.1           // dot radius while untouched, in cell-corner units (>1: dots overlap, the page is solid)
const GAIN = 3.2               // how fast a dot shrinks once its turn comes: a dot lives 1/GAIN of the sweep range
const SLOPE = 26               // edge softness of a dot (higher = crisper); ~0.4 css px at the usual cell size
const T_START = -0.02          // threshold range swept across the 0..1 start-time map
const T_FIN = 1 + RADIUS_0 / GAIN   // threshold at which even the last dot (start time 1) has vanished
const MAP_LONG_SIDE = 1600     // the map is at most ~1600px on its long side (the browser upscales it when needed)

// gentle ease: sine ease-in-out with a linear part, so the first dots start shrinking right away
const ease = (p: number) => 0.4 * p + 0.6 * (0.5 - Math.cos(Math.PI * p) / 2)
const thresholdAt = (p: number) => T_START + (T_FIN + 0.02 - T_START) * ease(p)
// the exact moment the last dot is gone (threshold reaches T_FIN): the transition ends there
const FRONT_END_P = (() => {
  let lo = 0, hi = 1
  for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (thresholdAt(m) < T_FIN + 0.002) lo = m; else hi = m }
  return hi
})()
const FRONT_END_MS = SWEEP_MS * FRONT_END_P

type VT = { ready: Promise<void>; finished: Promise<void>; skipTransition: () => void }
type DocWithVT = Document & { startViewTransition?: (cb: () => void | Promise<void>) => VT }

export type Origin = { x: number; y: number }

let cancelActive: (() => void) | null = null

export function canHalftone(): boolean {
  if (typeof document === 'undefined' || typeof window === 'undefined') return false
  if (typeof (document as DocWithVT).startViewTransition !== 'function') return false
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false
  return true
}

const clamp = (x: number, lo: number, hi: number) => (x < lo ? lo : x > hi ? hi : x)

/**
 * Bakes the dot grid into a map canvas (R = cell start time, G = distance from cell centre, B unused, opaque).
 * Returns null if no 2D canvas is available.
 *
 * Exported only so the layout can be previewed in tests; the app calls halftoneTheme().
 */
export function buildHalftoneMap(W: number, H: number, origin: Origin): HTMLCanvasElement | null {
  const s = Math.max(1, Math.ceil(Math.max(W, H) / MAP_LONG_SIDE))
  const cw = Math.max(16, Math.ceil(W / s)), ch = Math.max(16, Math.ceil(H / s))
  const ox = origin.x / s, oy = origin.y / s

  const cv = document.createElement('canvas')
  cv.width = cw; cv.height = ch
  // CPU-backed on purpose: toDataURL() on a GPU-backed canvas is a synchronous GPU read-back that can block the main
  // thread (and with it the orb) for a long time at the moment of the click
  const ctx = cv.getContext('2d', { willReadFrequently: true })
  if (!ctx) return null

  // dot pitch: ~10-15 css px, so a phone gets roughly as many dots across as the reference halftone
  const cell = clamp(W / 110, 9, 15) / s
  const cornerR = cell * Math.SQRT1_2                      // centre -> corner of a cell
  const maxD = Math.max(Math.hypot(ox, oy), Math.hypot(cw - ox, oy), Math.hypot(ox, ch - oy), Math.hypot(cw - ox, ch - oy), 1)

  const img = ctx.createImageData(cw, ch)
  const d = img.data
  // per-column cell centre and its x offset; per-row likewise
  const colC = new Float32Array(cw), colDx = new Float32Array(cw)
  for (let x = 0; x < cw; x++) { const c = (Math.floor(x / cell) + 0.5) * cell; colC[x] = c; colDx[x] = x + 0.5 - c }
  for (let y = 0, o = 0; y < ch; y++) {
    const cy = (Math.floor(y / cell) + 0.5) * cell
    const dy = y + 0.5 - cy
    for (let x = 0; x < cw; x++, o += 4) {
      const cx = colC[x]
      // start time grows with the cell's distance from the toggle (a circular front, like a ripple)
      const v = Math.min(1, Math.hypot(cx - ox, cy - oy) / maxD)
      const g = Math.min(1, Math.hypot(colDx[x], dy) / cornerR)
      d[o] = Math.round(v * 255)
      d[o + 1] = Math.round(g * 255)
      d[o + 2] = 0
      d[o + 3] = 255
    }
  }
  ctx.putImageData(img, 0, 0)
  return cv
}

let prepared: { key: string; mapUrl: string } | null = null
let pendingKey: string | null = null
const keyOf = (W: number, H: number, o: Origin) => `${W}x${H}@${Math.round(o.x)},${Math.round(o.y)}`

/** Bakes the map while the browser is idle, so the click itself is instant. Safe to call repeatedly. */
export function prepareHalftone(origin: Origin): void {
  if (!canHalftone()) return
  const W = window.innerWidth, H = window.innerHeight
  const key = keyOf(W, H, origin)
  if (prepared?.key === key || pendingKey === key) return
  pendingKey = key
  const build = () => {
    if (pendingKey === key) pendingKey = null
    if (window.innerWidth !== W || window.innerHeight !== H) return      // the window changed meanwhile
    try {
      const c = buildHalftoneMap(W, H, origin)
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
export function halftoneTheme(origin: Origin, apply: () => void): boolean {
  if (!canHalftone()) return false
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
    const mapCanvas = buildHalftoneMap(W, H, origin)
    if (!mapCanvas) return false
    mapUrl = mapCanvas.toDataURL('image/png')
  }
  prepared = null

  // ── filter: keep = clamp(SLOPE * (RADIUS_0 - GAIN*t + GAIN*R - G)), old page * keep ──
  const NS = 'http://www.w3.org/2000/svg'
  const svg = document.createElementNS(NS, 'svg')
  svg.setAttribute('width', '0'); svg.setAttribute('height', '0'); svg.setAttribute('aria-hidden', 'true')
  svg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden;pointer-events:none'
  const chan = (row: string, id: string) =>      // moves one map channel into alpha
    `<feColorMatrix in="m" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  ${row}" result="${id}"/>`
  svg.innerHTML =
    '<filter id="td-filter" x="0" y="0" width="1" height="1" filterUnits="objectBoundingBox" primitiveUnits="objectBoundingBox" color-interpolation-filters="sRGB">' +
    `<feImage href="${mapUrl}" x="0" y="0" width="1" height="1" preserveAspectRatio="none" result="m"/>` +
    chan('1 0 0 0 0', 'start') + chan('0 1 0 0 0', 'dist') +
    `<feComposite id="td-k" in="start" in2="dist" operator="arithmetic" k1="0" k2="${SLOPE * GAIN}" k3="${-SLOPE}" k4="${SLOPE * (RADIUS_0 - GAIN * T_START)}" result="keep"/>` +
    '<feComposite in="SourceGraphic" in2="keep" operator="in"/></filter>'
  const dots = svg.querySelector('#td-k') as SVGElement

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
    prepareHalftone(origin)                        // have the next map ready for the next switch
  }
  const cancel = () => {
    runApply()
    try { vt?.skipTransition() } catch { /* already finished */ }
    cleanup()
  }
  cancelActive = cancel

  const frame = (now: number) => {
    if (done) return

    // The last dot has vanished: the old page is completely gone, so end the transition.
    if (now - tStart >= FRONT_END_MS) {
      try { vt?.skipTransition() } catch { /* already finished */ }
      cleanup()
      return
    }

    if (vtRunning) {
      const t = thresholdAt(Math.min(1, (now - tStart) / SWEEP_MS))
      dots.setAttribute('k4', String(SLOPE * (RADIUS_0 - GAIN * t)))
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
