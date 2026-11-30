/**
 * Dark <-> light theme switch with a burn-away wipe transition.
 *
 * How it works
 *  1. The View Transitions API snapshots the OLD theme. The NEW theme is applied underneath it, live.
 *  2. The old snapshot is eroded by an SVG filter: a noise + distance map (sweeping outward from the toggle)
 *     is thresholded against a moving value, so the old page burns away along an organic, flame-like front and the
 *     new theme shows through. That wipe is the whole effect: there are no particles. The moment the front reaches
 *     the last corner (FRONT_END_MS) the transition ends.
 *
 * Browsers without View Transitions, and users with "reduce motion", get the previous plain cross-fade
 * (the caller falls back when this returns false).
 *
 * The logo orb keeps moving the whole time (see lib/orb-bridge.ts). The old page is a frozen screenshot, so the orb is
 * left out of it and a LIVE copy of the orb (old colours) is drawn in its own overlay layer, eroded by the very same
 * filter as the old page. The orb that lives in the new page (new colours) shows through wherever the old page crumbled.
 */
import { orbBridge } from '@/lib/orb-bridge'

export const SWEEP_MS = 1600   // old page burns away
const VT_MS = 1800             // view-transition lifetime (>= SWEEP_MS)
const T_START = -0.03          // threshold range swept across the 0..1 distance/noise map
const T_END = 1.06
const SLOPE = 44               // edge hardness of the wipe front

// The distance/noise map is normalised to 0..1 and a cell is fully gone once the threshold `t` is >= its value, so the
// LAST cell (value 1, the corner farthest from the toggle) disappears when t reaches 1, not at T_END (which overshoots
// so the ramp has room to finish). One extra map step (1/255) covers the 8-bit quantisation of the map.
// Solving T_START + (T_END - T_START) * easeInOut(p) = T_LAST for p gives the exact moment the sweep reaches the corner;
// at that instant the old page is completely gone and the view transition is ended.
const T_LAST = 1 + 1 / 255
const FRONT_END_MS = (SWEEP_MS * Math.acos(1 - 2 * ((T_LAST - T_START) / (T_END - T_START)))) / Math.PI

type VT = { ready: Promise<void>; finished: Promise<void>; skipTransition: () => void }
type DocWithVT = Document & { startViewTransition?: (cb: () => void | Promise<void>) => VT }

export type Origin = { x: number; y: number }

let cancelActive: (() => void) | null = null

export function canDisintegrate(): boolean {
  if (typeof document === 'undefined' || typeof window === 'undefined') return false
  if (typeof (document as DocWithVT).startViewTransition !== 'function') return false
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false
  return true
}

// gentle ease-in-out (sine) so the sweep reads as a steady burn rather than a sudden burst
const easeInOut = (p: number) => 0.5 - Math.cos(Math.PI * p) / 2
const smooth = (x: number) => x * x * (3 - 2 * x)

/**
 * Runs the transition. `apply` must switch the theme synchronously (it is called inside the view transition so the
 * browser can snapshot the old page first).
 *
 * Returns false (and does nothing) when the effect is unavailable; the caller should then switch the theme itself.
 */
export function disintegrateTheme(origin: Origin, apply: () => void): boolean {
  if (!canDisintegrate()) return false
  cancelActive?.()

  let applied = false
  // the real orb canvas is hidden while the OLD page is captured (a live copy stands in for it); it must be visible again
  // in the NEW snapshot, so the class is dropped right after the theme has been applied
  const runApply = () => { if (!applied) { applied = true; apply(); root.classList.remove('td-orb-hide') } }

  const root = document.documentElement
  const W = window.innerWidth, H = window.innerHeight
  const cell = Math.max(3, Math.ceil(Math.max(W, H) / 300))
  const cw = Math.ceil(W / cell), ch = Math.ceil(H / cell)

  // ── 1. distance + noise map (value 0 = burns first). Stored inverted so that an unloaded map means "old page stays" ──
  const cells = cw * ch
  const v = new Float32Array(cells)
  // smooth value noise on a few coarse grids (no per-cell randomness: that is what reads as speckles / particles).
  // Big octave = wide flame tongues, small octave = licks along the edge.
  const octave = (step: number) => {
    const gw = Math.ceil(cw / step) + 2, gh = Math.ceil(ch / step) + 2
    const g = new Float32Array(gw * gh)
    for (let i = 0; i < g.length; i++) g[i] = Math.random()
    return (i: number, j: number) => {
      const gx = i / step, gy = j / step
      const x0 = Math.floor(gx), y0 = Math.floor(gy)
      const fx = smooth(gx - x0), fy = smooth(gy - y0)
      const a = g[y0 * gw + x0], b = g[y0 * gw + x0 + 1], c = g[(y0 + 1) * gw + x0], e = g[(y0 + 1) * gw + x0 + 1]
      return a + (b - a) * fx + (c - a) * fy + (a - b - c + e) * fx * fy
    }
  }
  const nBig = octave(26), nMid = octave(11), nSmall = octave(5)
  const maxD = Math.max(
    Math.hypot(origin.x, origin.y), Math.hypot(W - origin.x, origin.y),
    Math.hypot(origin.x, H - origin.y), Math.hypot(W - origin.x, H - origin.y), 1,
  )
  let lo = Infinity, hi = -Infinity
  for (let j = 0; j < ch; j++) {
    for (let i = 0; i < cw; i++) {
      const px = (i + 0.5) * (W / cw), py = (j + 0.5) * (H / ch)
      const d = Math.hypot(px - origin.x, py - origin.y) / maxD
      const noise = 0.55 * nBig(i, j) + 0.3 * nMid(i, j) + 0.15 * nSmall(i, j)
      const val = 0.68 * d + 0.32 * noise
      v[j * cw + i] = val
      if (val < lo) lo = val
      if (val > hi) hi = val
    }
  }
  const mapCanvas = document.createElement('canvas')
  mapCanvas.width = cw; mapCanvas.height = ch
  // CPU-backed on purpose: toDataURL() on a GPU-backed canvas is a synchronous GPU read-back that can block the main thread
  // (and with it the orb) for a long time at the moment of the click
  const mctx = mapCanvas.getContext('2d', { willReadFrequently: true })
  if (!mctx) return false
  const img = mctx.createImageData(cw, ch)
  for (let i = 0; i < cells; i++) {
    const q = Math.round(((v[i] - lo) / (hi - lo || 1)) * 255)
    const o = i * 4
    img.data[o] = 255 - q; img.data[o + 3] = 255   // red channel = inverted value
  }
  mctx.putImageData(img, 0, 0)
  const mapUrl = mapCanvas.toDataURL('image/png')

  // ── 2. DOM: filter ──
  const NS = 'http://www.w3.org/2000/svg'
  const svg = document.createElementNS(NS, 'svg')
  svg.setAttribute('width', '0'); svg.setAttribute('height', '0'); svg.setAttribute('aria-hidden', 'true')
  svg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden;pointer-events:none'
  svg.innerHTML =
    '<filter id="td-filter" x="0" y="0" width="1" height="1" filterUnits="objectBoundingBox" primitiveUnits="objectBoundingBox" color-interpolation-filters="sRGB">' +
    `<feImage href="${mapUrl}" x="0" y="0" width="1" height="1" preserveAspectRatio="none" result="m"/>` +
    '<feColorMatrix in="m" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  1 0 0 0 0" result="u"/>' +
    '<feComponentTransfer in="u" result="k"><feFuncA id="td-ramp" type="linear" slope="' + (-SLOPE) + '" intercept="' + SLOPE * (1 - T_START) + '"/></feComponentTransfer>' +
    '<feComposite in="SourceGraphic" in2="k" operator="in"/></filter>'
  const ramp = svg.querySelector('#td-ramp') as SVGElement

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

    // The sweep has reached the last corner: the old page is completely gone, so end the transition.
    if (now - tStart >= FRONT_END_MS) {
      try { vt?.skipTransition() } catch { /* already finished */ }
      cleanup()
      return
    }

    // erode the old page
    if (vtRunning) {
      const p = Math.min(1, (now - tStart) / SWEEP_MS)
      const t = T_START + (T_END - T_START) * easeInOut(p)
      ramp.setAttribute('intercept', String(SLOPE * (1 - t)))
      raf = requestAnimationFrame(frame)
    } else cleanup()
  }

  // ── 3. go ──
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
