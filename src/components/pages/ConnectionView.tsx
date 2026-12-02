'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ArrowUpRight, Maximize2, Search, X } from 'lucide-react'
import { PageShell } from '@/components/ui/PageShell'
import { WatchtowerBackdrop } from '@/components/ui/WatchtowerBackdrop'
import { Gate } from '@/components/pages/BillingView'
import { isUnlocked } from '@/lib/admin-auth'
import { REMOTE, adminCall, clientCode, loadClients, noteClientIds, type Client, type InvoiceRec, type NoteRec, type Plan } from '@/lib/admin-data'

// Connection (/connection/): an Obsidian-style graph of how the admin records hang together.
// Only four kinds of node: Clients (the hubs), Notes, Billing (invoices / receipts) and Recurring plans.
// Links are the real ones in the data: note -> client (picked on the note or written as [[Client]]), invoice -> client,
// invoice -> recurring plan it was generated from, plan -> client. Drawn with the site's own look: black / white, hairlines,
// mono labels, hexagon hubs. No graph library: a small force simulation on a canvas.

type Kind = 'client' | 'note' | 'invoice' | 'plan'
type GNode = {
  id: string; kind: Kind; label: string; meta: [string, string][]; href: string
  x: number; y: number; vx: number; vy: number; r: number; deg: number
  pinned: boolean; dim?: boolean; style: 'solid' | 'outline' | 'dashed' | 'faint'
}
type GLink = { a: string; b: string; weak: boolean }

const KINDS: { kind: Kind; label: string }[] = [
  { kind: 'client', label: 'Clients' },
  { kind: 'note', label: 'Notes' },
  { kind: 'invoice', label: 'Billing' },
  { kind: 'plan', label: 'Recurring' },
]
const KIND_NAME: Record<Kind, string> = { client: 'Client', note: 'Note', invoice: 'Billing', plan: 'Recurring plan' }
/** One size for every node, taken from the note as it renders today (base 6 + one link ≈ 6.9). Change this single number to resize the whole graph. */
const NODE_R = 6.9

export function ConnectionView() {
  const [auth, setAuth] = useState<'check' | 'locked' | 'open'>('check')
  useEffect(() => { setAuth(isUnlocked() ? 'open' : 'locked') }, [])
  return (
    <PageShell narrow={auth !== 'open'} wide={auth === 'open'} compact eyebrow="Admin" title="Connection" backdrop={<WatchtowerBackdrop />}>
      {auth === 'open' ? <Graph /> : auth === 'locked' ? <Gate onOpen={() => setAuth('open')} /> : null}
    </PageShell>
  )
}

const short = (s: string, n = 24) => (s.length > n ? s.slice(0, n - 1) + '…' : s)
const fmtDate = (iso: string) => { const d = new Date(iso); return isNaN(+d) ? '' : d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) }

function buildGraph(clients: Client[], notes: NoteRec[], invoices: InvoiceRec[], plans: Plan[]) {
  const nodes: GNode[] = []
  const links: GLink[] = []
  const have = new Set<string>()
  const seen = new Set<string>()
  const add = (n: Omit<GNode, 'x' | 'y' | 'vx' | 'vy' | 'deg' | 'r'>) => {
    const a = Math.random() * Math.PI * 2, d = 40 + Math.random() * 160
    nodes.push({ ...n, x: Math.cos(a) * d, y: Math.sin(a) * d, vx: 0, vy: 0, deg: 0, r: NODE_R })
    have.add(n.id)
  }
  const link = (a: string, b: string, weak = false) => {
    const key = a < b ? a + '|' + b : b + '|' + a
    if (seen.has(key) || !have.has(a) || !have.has(b)) return
    seen.add(key); links.push({ a, b, weak })
  }

  for (const c of clients) add({ id: 'c:' + c.id, kind: 'client', label: c.name || clientCode(c), href: `/clients/?open=${encodeURIComponent(c.id)}`, pinned: false, style: 'solid',
    meta: [['Code', clientCode(c)], ['Company', c.company], ['Status', c.status], ['Service', c.service], ['Project', c.project]] })
  for (const n of notes) add({ id: 'n:' + n.id, kind: 'note', label: n.title.trim() || 'Untitled note', href: `/notes/?open=${encodeURIComponent(n.id)}`, pinned: !!n.pinned, style: 'outline',
    meta: [['Updated', fmtDate(n.updatedAt)], ['Pinned', n.pinned ? 'Yes' : '']] })
  for (const p of plans) add({ id: 'p:' + p.id, kind: 'plan', label: `${p.cycle[0].toUpperCase()}${p.cycle.slice(1)} · ${p.client?.name || 'plan'}`, href: '/recurring/', pinned: false, style: p.active ? 'solid' : 'faint',
    meta: [['Cycle', p.cycle], ['Next due', p.nextDue ? fmtDate(p.nextDue + 'T00:00:00') : ''], ['Status', p.active ? 'Active' : 'Paused'], ['Project', p.projectName], ['Invoices made', String(p.generated ?? 0)]] })
  for (const i of invoices) add({ id: 'i:' + i.id, kind: 'invoice', label: i.number || `#${i.no}`, href: '/billing/', pinned: false, style: i.status === 'paid' ? 'solid' : i.status === 'draft' ? 'dashed' : 'outline',
    meta: [['Type', i.kind === 'receipt' ? 'Receipt' : 'Invoice'], ['Status', i.status[0].toUpperCase() + i.status.slice(1)], ['Created', fmtDate(i.createdAt)]] })

  for (const n of notes) for (const cid of noteClientIds({ clientIds: n.clientIds ?? [], title: n.title, body: n.body }, clients)) link('n:' + n.id, 'c:' + cid)
  for (const p of plans) if (p.clientId) link('p:' + p.id, 'c:' + p.clientId)
  for (const i of invoices) { if (i.clientId) link('i:' + i.id, 'c:' + i.clientId); if (i.planId) link('i:' + i.id, 'p:' + i.planId, true) }

  const deg = new Map<string, number>()
  for (const l of links) { deg.set(l.a, (deg.get(l.a) ?? 0) + 1); deg.set(l.b, (deg.get(l.b) ?? 0) + 1) }
  for (const n of nodes) n.deg = deg.get(n.id) ?? 0
  return { nodes, links }
}

/** Also used, embedded, by the WatchTower desktop dashboard (components/ui/WatchtowerDash.tsx). It only needs a parent that gives .cn-box a height. */
export function Graph() {
  const [data, setData] = useState<{ nodes: GNode[]; links: GLink[] } | null>(null)
  const [err, setErr] = useState('')
  const [on, setOn] = useState<Record<Kind, boolean>>({ client: true, note: true, invoice: true, plan: true })
  const [query, setQuery] = useState('')
  const [sel, setSel] = useState<string | null>(null)

  useEffect(() => {
    if (!REMOTE) return
    let stop = false
    ;(async () => {
      const [c, n, i, p] = await Promise.all([loadClients(), adminCall<{ notes: NoteRec[] }>('notes'), adminCall<{ invoices: InvoiceRec[] }>('invoices'), adminCall<{ plans: Plan[] }>('recurring')])
      if (stop) return
      if (!c && !n.ok && !i.ok && !p.ok) { setErr('Cannot reach the server.'); return }
      setData(buildGraph(c ?? [], n.ok ? n.data.notes : [], i.ok ? i.data.invoices : [], p.ok ? p.data.plans : []))
    })()
    return () => { stop = true }
  }, [])

  if (!REMOTE) return <p className="max-w-xl text-[1.05rem] leading-[1.8]" style={{ color: 'var(--body-text)' }}>The graph is built from the database, so it needs the reads-api. Set <code>NEXT_PUBLIC_READS_URL</code> and rebuild (see reads-api/README.md).</p>
  if (err) return <p role="alert" className="t-eyebrow">{err}</p>
  if (!data) return <p className="t-eyebrow">Loading connections…</p>
  if (!data.nodes.length) return <p className="max-w-xl text-[1.05rem] leading-[1.8]" style={{ color: 'var(--body-text)' }}>Nothing to connect yet. Add a client, then link notes, invoices and recurring plans to it.</p>
  return <Canvas data={data} on={on} setOn={setOn} query={query} setQuery={setQuery} sel={sel} setSel={setSel} />
}

/** Tiny shape icon, the same shape the node has in the graph.
 *  Every kind sits in the same 10×10 box (3→13 of the 16 viewBox), i.e. the note square's size, so the four icons read as one set. */
function Shape({ kind, size = 14 }: { kind: Kind; size?: number }) {
  const s = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.4, strokeLinejoin: 'round' } as const
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden="true" style={{ display: 'block', flex: 'none' }}>
      {kind === 'client' && <polygon points="8,3 12.33,5.5 12.33,10.5 8,13 3.67,10.5 3.67,5.5" {...s} fill="currentColor" />}
      {kind === 'note' && <rect x="3" y="3" width="10" height="10" rx="2" {...s} />}
      {kind === 'invoice' && <circle cx="8" cy="8" r="5" {...s} />}
      {kind === 'plan' && <polygon points="8,3 13,8 8,13 3,8" {...s} />}
    </svg>
  )
}

type CanvasProps = {
  data: { nodes: GNode[]; links: GLink[] }
  on: Record<Kind, boolean>; setOn: React.Dispatch<React.SetStateAction<Record<Kind, boolean>>>
  query: string; setQuery: (q: string) => void
  sel: string | null; setSel: (id: string | null) => void
}

function Canvas({ data, on, setOn, query, setQuery, sel, setSel }: CanvasProps) {
  const wrap = useRef<HTMLDivElement>(null)
  const cv = useRef<HTMLCanvasElement>(null)
  const byId = useMemo(() => new Map(data.nodes.map(n => [n.id, n])), [data])
  const adj = useMemo(() => {
    const m = new Map<string, Set<string>>()
    for (const l of data.links) { (m.get(l.a) ?? m.set(l.a, new Set()).get(l.a)!).add(l.b); (m.get(l.b) ?? m.set(l.b, new Set()).get(l.b)!).add(l.a) }
    return m
  }, [data])
  const counts = useMemo(() => { const c: Record<Kind, number> = { client: 0, note: 0, invoice: 0, plan: 0 }; for (const n of data.nodes) c[n.kind]++; return c }, [data])

  // everything the animation loop reads lives in refs so React re-renders never restart it
  const st = useRef({
    view: { x: 0, y: 0, k: 1 }, alpha: 1, ticks: 0, dirty: true, auto: true, hover: null as string | null,
    on, query: '', sel: null as string | null, vis: [] as GNode[], visLinks: [] as GLink[], size: { w: 600, h: 520, dpr: 1 },
    pal: { fg: '#fff', bg: '#000', ink: '255,255,255' }, drag: null as null | { id: string; moved: boolean }, reduce: false,
  })
  const s = st.current
  s.on = on; s.query = query.trim().toLowerCase(); s.sel = sel

  // visible set: follows the chips; a node is shown only when its kind is on
  useEffect(() => {
    s.vis = data.nodes.filter(n => on[n.kind])
    const ids = new Set(s.vis.map(n => n.id))
    s.visLinks = data.links.filter(l => ids.has(l.a) && ids.has(l.b))
    s.alpha = Math.max(s.alpha, 0.5); s.auto = true; s.dirty = true
    if (sel && !ids.has(sel)) setSel(null)
  }, [data, on]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { s.dirty = true }, [query, sel]) // eslint-disable-line react-hooks/exhaustive-deps

  const fit = useCallback((snap = false) => {
    const { vis, size, view } = s
    if (!vis.length) return
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity
    for (const n of vis) { x0 = Math.min(x0, n.x - n.r); y0 = Math.min(y0, n.y - n.r); x1 = Math.max(x1, n.x + n.r); y1 = Math.max(y1, n.y + n.r + 14) }
    const pad = 70
    const k = Math.max(0.25, Math.min(1.5, Math.min(size.w / (x1 - x0 + pad * 2), size.h / (y1 - y0 + pad * 2))))
    const tx = size.w / 2 - ((x0 + x1) / 2) * k, ty = size.h / 2 - ((y0 + y1) / 2) * k
    const f = snap ? 1 : 0.14
    view.k += (k - view.k) * f; view.x += (tx - view.x) * f; view.y += (ty - view.y) * f
    s.dirty = true
  }, [s])

  const focusOn = useCallback((id: string) => {
    const n = byId.get(id); if (!n) return
    s.auto = false
    s.view.k = Math.max(s.view.k, 1.1)
    s.view.x = s.size.w / 2 - n.x * s.view.k; s.view.y = s.size.h / 2 - n.y * s.view.k
    setSel(id); s.dirty = true
  }, [byId, s, setSel])

  useEffect(() => {
    const canvas = cv.current!, box = wrap.current!
    const ctx = canvas.getContext('2d')!
    s.reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    const readPalette = () => {
      const c = getComputedStyle(document.documentElement)
      s.pal = { fg: c.getPropertyValue('--fg').trim() || '#fff', bg: c.getPropertyValue('--bg').trim() || '#000', ink: (c.getPropertyValue('--ink').trim() || '255,255,255').replace(/\s/g, '') }
      s.dirty = true
    }
    readPalette()
    const mo = new MutationObserver(readPalette); mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })

    const resize = () => {
      const r = box.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1)
      s.size = { w: r.width, h: r.height, dpr }
      canvas.width = Math.round(r.width * dpr); canvas.height = Math.round(r.height * dpr)
      s.dirty = true
    }
    resize()
    const ro = new ResizeObserver(resize); ro.observe(box)

    /* ── force simulation ─────────────────────────────────────────────── */
    const tick = () => {
      const { vis, visLinks } = s, a = s.alpha, n = vis.length
      const idx = new Map<string, GNode>(); for (const v of vis) idx.set(v.id, v)
      for (let i = 0; i < n; i++) {
        const p = vis[i]
        for (let j = i + 1; j < n; j++) {
          const q = vis[j]
          let dx = q.x - p.x, dy = q.y - p.y, d2 = dx * dx + dy * dy
          if (d2 > 90000) continue
          if (d2 < 1) { dx = Math.random() - 0.5; dy = Math.random() - 0.5; d2 = 1 }
          const d = Math.sqrt(d2), minD = p.r + q.r + 14
          let f = (2400 * a) / d2
          if (d < minD) f += (minD - d) * 0.08
          const fx = (dx / d) * f, fy = (dy / d) * f
          p.vx -= fx; p.vy -= fy; q.vx += fx; q.vy += fy
        }
      }
      for (const l of visLinks) {
        const p = idx.get(l.a), q = idx.get(l.b); if (!p || !q) continue
        const dx = q.x - p.x, dy = q.y - p.y, d = Math.sqrt(dx * dx + dy * dy) || 1
        const want = (l.weak ? 70 : 62) + p.r + q.r
        const f = (d - want) * (l.weak ? 0.012 : 0.03) * Math.max(a, 0.15)
        const fx = (dx / d) * f, fy = (dy / d) * f
        p.vx += fx; p.vy += fy; q.vx -= fx; q.vy -= fy
      }
      for (const v of vis) {
        const g = v.deg === 0 ? 0.035 : 0.012   // loose records drift toward the middle instead of flying away
        v.vx -= v.x * g * a; v.vy -= v.y * g * a
        if (s.drag?.id === v.id) { v.vx = 0; v.vy = 0; continue }
        v.vx *= 0.62; v.vy *= 0.62; v.x += v.vx; v.y += v.vy
      }
      s.alpha *= 0.985; s.ticks++
    }
    if (s.reduce) { s.alpha = 1; for (let i = 0; i < 320; i++) tick(); s.alpha = 0; fit(true) }

    /* ── drawing ──────────────────────────────────────────────────────── */
    const rgba = (a: number) => `rgba(${s.pal.ink},${a})`
    const shape = (n: GNode, x: number, y: number, r: number) => {
      const e = r * 0.92   // half-extent shared by every shape = the note square's half-side, so all kinds read at one size
      ctx.beginPath()
      if (n.kind === 'client') { for (let i = 0; i < 6; i++) { const t = (Math.PI / 3) * i - Math.PI / 2; ctx[i ? 'lineTo' : 'moveTo'](x + Math.cos(t) * e, y + Math.sin(t) * e) }; ctx.closePath() }
      else if (n.kind === 'note') { const c = e * 0.35; ctx.moveTo(x - e + c, y - e); ctx.arcTo(x + e, y - e, x + e, y + e, c); ctx.arcTo(x + e, y + e, x - e, y + e, c); ctx.arcTo(x - e, y + e, x - e, y - e, c); ctx.arcTo(x - e, y - e, x + e, y - e, c); ctx.closePath() }
      else if (n.kind === 'plan') { ctx.moveTo(x, y - e); ctx.lineTo(x + e, y); ctx.lineTo(x, y + e); ctx.lineTo(x - e, y); ctx.closePath() }
      else ctx.arc(x, y, e, 0, Math.PI * 2)
    }

    const focusSet = (): Set<string> | null => {
      const q = s.query
      if (q) { const m = new Set<string>(); for (const v of s.vis) if (v.label.toLowerCase().includes(q) || v.meta.some(([, val]) => val && val.toLowerCase().includes(q))) m.add(v.id); return m }
      const id = s.hover ?? s.sel
      if (!id) return null
      const m = new Set<string>([id]); adj.get(id)?.forEach(x => m.add(x)); return m
    }

    const draw = (time: number) => {
      const { w, h, dpr } = s.size, { x: vx, y: vy, k } = s.view
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h)

      // blueprint dot lattice that pans and zooms with the graph
      const step = 40 * k
      if (step > 12) {
        ctx.fillStyle = rgba(0.16)
        const ox = ((vx % step) + step) % step, oy = ((vy % step) + step) % step
        for (let x = ox; x < w; x += step) for (let y = oy; y < h; y += step) ctx.fillRect(Math.round(x) - 0.5, Math.round(y) - 0.5, 1.5, 1.5)
      }

      ctx.save(); ctx.translate(vx, vy); ctx.scale(k, k)
      const fs = focusSet(), live = s.hover ?? s.sel
      const idx = new Map<string, GNode>(); for (const v of s.vis) idx.set(v.id, v)

      // links
      ctx.lineCap = 'round'
      for (const l of s.visLinks) {
        const p = idx.get(l.a), q = idx.get(l.b); if (!p || !q) continue
        const hot = !!live && (l.a === live || l.b === live)
        const inFocus = !fs || (fs.has(l.a) && fs.has(l.b))
        ctx.strokeStyle = hot ? rgba(0.95) : rgba(inFocus ? (l.weak ? 0.2 : 0.3) : 0.07)
        ctx.lineWidth = (hot ? 1.6 : 1) / k
        ctx.setLineDash(l.weak ? [4 / k, 4 / k] : [])
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke()
      }
      ctx.setLineDash([])

      // nodes
      ctx.font = `${10.5 / k}px ui-monospace, 'SF Mono', Menlo, Consolas, monospace`; ctx.textAlign = 'center'; ctx.textBaseline = 'top'
      for (const n of s.vis) {
        const inFocus = !fs || fs.has(n.id), isLive = n.id === live, isSel = n.id === s.sel
        const alpha = inFocus ? 1 : 0.18
        ctx.globalAlpha = alpha
        shape(n, n.x, n.y, n.r)
        ctx.fillStyle = n.style === 'solid' ? s.pal.fg : s.pal.bg
        ctx.fill()
        ctx.lineWidth = (isLive ? 2 : 1.3) / k
        ctx.setLineDash(n.style === 'dashed' ? [3 / k, 2.5 / k] : [])
        ctx.strokeStyle = n.style === 'faint' ? rgba(0.45) : s.pal.fg
        ctx.stroke(); ctx.setLineDash([])
        if (n.kind === 'client') { ctx.beginPath(); ctx.arc(n.x, n.y, Math.max(1.4, n.r * 0.2), 0, Math.PI * 2); ctx.fillStyle = s.pal.bg; ctx.fill() }   // hub eye
        if (n.kind === 'note' && n.pinned) { ctx.beginPath(); ctx.arc(n.x, n.y, 1.8, 0, Math.PI * 2); ctx.fillStyle = s.pal.fg; ctx.fill() }
        if (isSel) { // pulsing ring around the open node
          const pr = n.r + 6 + ((time / 90) % 8)
          ctx.globalAlpha = 0.6 * (1 - ((time / 90) % 8) / 8); ctx.strokeStyle = s.pal.fg; ctx.lineWidth = 1 / k
          ctx.beginPath(); ctx.arc(n.x, n.y, pr, 0, Math.PI * 2); ctx.stroke()
        }
        ctx.globalAlpha = alpha
        if (n.kind === 'client' || isLive || (fs && inFocus) || k > 1.05) {   // labels: hubs always, the rest when zoomed in or related
          ctx.fillStyle = rgba(n.kind === 'client' || isLive ? 1 : 0.78)
          ctx.fillText(short(n.label), n.x, n.y + n.r + 5 / k)
        }
      }
      ctx.globalAlpha = 1; ctx.restore()
    }

    /* ── loop: simulates while settling, draws only when something changed ── */
    let raf = 0
    const loop = (time: number) => {
      raf = requestAnimationFrame(loop)
      if (s.alpha > 0.004 && !s.reduce) { tick(); tick(); s.dirty = true }
      else if (s.drag) s.dirty = true
      if (s.auto && s.ticks > 4) { if (s.alpha > 0.004 || s.ticks < 200) fit(s.ticks < 6) }
      if (s.sel) s.dirty = true
      if (s.dirty) { s.dirty = false; draw(time) }
    }
    raf = requestAnimationFrame(loop)

    /* ── pointer: drag a node, pan the canvas, wheel / pinch to zoom ──── */
    const world = (e: { clientX: number; clientY: number }) => { const r = canvas.getBoundingClientRect(); return { sx: e.clientX - r.left, sy: e.clientY - r.top, x: (e.clientX - r.left - s.view.x) / s.view.k, y: (e.clientY - r.top - s.view.y) / s.view.k } }
    const hit = (x: number, y: number, slop: number) => { for (let i = s.vis.length - 1; i >= 0; i--) { const n = s.vis[i]; if (Math.hypot(n.x - x, n.y - y) <= n.r + slop / s.view.k) return n } return null }
    const zoomAt = (sx: number, sy: number, f: number) => {
      const v = s.view, k = Math.max(0.2, Math.min(3.5, v.k * f)), r = k / v.k
      v.x = sx - (sx - v.x) * r; v.y = sy - (sy - v.y) * r; v.k = k; s.auto = false; s.dirty = true
    }
    const ptrs = new Map<number, { x: number; y: number }>()
    let pan: { x: number; y: number; vx: number; vy: number; moved: boolean } | null = null
    let pinch = 0

    const down = (e: PointerEvent) => {
      canvas.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY })
      if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y); s.drag = null; pan = null; return }
      const w = world(e), n = hit(w.x, w.y, e.pointerType === 'mouse' ? 3 : 10)
      if (n) { s.drag = { id: n.id, moved: false }; s.alpha = Math.max(s.alpha, 0.35) }
      else pan = { x: e.clientX, y: e.clientY, vx: s.view.x, vy: s.view.y, moved: false }
    }
    const move = (e: PointerEvent) => {
      const prev = ptrs.get(e.pointerId)
      if (prev) ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY })
      if (ptrs.size === 2) {
        const [a, b] = [...ptrs.values()], d = Math.hypot(a.x - b.x, a.y - b.y), r = canvas.getBoundingClientRect()
        if (pinch) zoomAt((a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top, d / pinch)
        pinch = d; return
      }
      const w = world(e)
      if (s.drag) {
        const n = byId.get(s.drag.id); if (!n) return
        if (Math.hypot(w.x - n.x, w.y - n.y) > 2) s.drag.moved = true
        n.x = w.x; n.y = w.y; n.vx = 0; n.vy = 0; s.alpha = Math.max(s.alpha, 0.3); s.auto = false; s.dirty = true
      } else if (pan) {
        const dx = e.clientX - pan.x, dy = e.clientY - pan.y
        if (Math.abs(dx) + Math.abs(dy) > 3) pan.moved = true
        s.view.x = pan.vx + dx; s.view.y = pan.vy + dy; s.auto = false; s.dirty = true
      } else if (e.pointerType === 'mouse') {
        const n = hit(w.x, w.y, 3), id = n ? n.id : null
        if (id !== s.hover) { s.hover = id; canvas.style.cursor = id ? 'pointer' : 'grab'; s.dirty = true }
      }
    }
    const up = (e: PointerEvent) => {
      ptrs.delete(e.pointerId); if (ptrs.size < 2) pinch = 0
      if (s.drag) { const d = s.drag; s.drag = null; if (!d.moved) setSel(s.sel === d.id ? null : d.id) }
      else if (pan) { if (!pan.moved) setSel(null); pan = null }
      s.dirty = true
    }
    const leave = () => { if (s.hover) { s.hover = null; s.dirty = true } }
    const wheel = (e: WheelEvent) => { e.preventDefault(); const w = world(e); zoomAt(w.sx, w.sy, Math.exp(-e.deltaY * 0.0015)) }

    canvas.style.cursor = 'grab'
    canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', move)
    canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); canvas.addEventListener('pointerleave', leave)
    canvas.addEventListener('wheel', wheel, { passive: false })
    return () => {
      cancelAnimationFrame(raf); ro.disconnect(); mo.disconnect()
      canvas.removeEventListener('pointerdown', down); canvas.removeEventListener('pointermove', move)
      canvas.removeEventListener('pointerup', up); canvas.removeEventListener('pointercancel', up); canvas.removeEventListener('pointerleave', leave)
      canvas.removeEventListener('wheel', wheel)
    }
  }, [adj, byId, fit, s, setSel])

  const node = sel ? byId.get(sel) ?? null : null
  const related = node ? [...(adj.get(node.id) ?? [])].map(id => byId.get(id)!).filter(n => n && on[n.kind]) : []
  const links = data.links.filter(l => on[byId.get(l.a)!.kind] && on[byId.get(l.b)!.kind]).length
  const onSearchKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== 'Enter') return
    const q = query.trim().toLowerCase(); if (!q) return
    const hit = s.vis.find(n => n.label.toLowerCase().includes(q) || n.meta.some(([, v]) => v && v.toLowerCase().includes(q)))
    if (hit) focusOn(hit.id)
  }

  return (
    <section>
      <div className="flex flex-wrap items-center gap-2">
        {KINDS.map(({ kind, label }) => (
          <button key={kind} type="button" aria-pressed={on[kind]} onClick={() => setOn(o => ({ ...o, [kind]: !o[kind] }))}
            className={`cn-chip ${on[kind] ? 'on' : ''}`}>
            <span className="cn-tile"><Shape kind={kind} /></span>
            <span className="cn-label">{label}</span>
            <span className="cn-count">{counts[kind]}</span>
          </button>
        ))}
        <label className="cn-search">
          <Search size={13} aria-hidden="true" />
          <input value={query} onChange={e => setQuery(e.target.value)} onKeyDown={onSearchKey} placeholder="Search the graph" aria-label="Search the graph" />
          {query && <button type="button" onClick={() => setQuery('')} aria-label="Clear search"><X size={13} /></button>}
        </label>
        <button type="button" onClick={() => { s.auto = true; s.ticks = 5; fit(true) }} className="cn-chip cn-chip-plain" aria-label="Fit the graph to the screen"><Maximize2 size={13} aria-hidden="true" /> <span className="cn-label">Fit</span></button>
      </div>
      <p className="t-eyebrow mt-3" style={{ color: 'var(--faint)' }}>{data.nodes.filter(n => on[n.kind]).length} nodes · {links} links · drag to move, scroll or pinch to zoom</p>

      <div ref={wrap} className="cn-box mt-4">
        <canvas ref={cv} className="cn-canvas" role="img" aria-label="Graph of clients, notes, billing and recurring invoices and how they connect" />
        <span className="wt-crop tl" /><span className="wt-crop tr" /><span className="wt-crop bl" /><span className="wt-crop br" />

        {node && (
          <aside className="cn-panel rise" aria-live="polite">
            <div className="flex items-start justify-between gap-3">
              <p className="t-eyebrow inline-flex items-center gap-2"><Shape kind={node.kind} /> {KIND_NAME[node.kind]}</p>
              <button type="button" onClick={() => setSel(null)} aria-label="Close" className="cn-x"><X size={14} /></button>
            </div>
            <p className="mt-2 text-[1.05rem] font-medium leading-snug" style={{ overflowWrap: 'anywhere' }}>{node.label}</p>
            <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-[.82rem]">
              {node.meta.filter(([, v]) => v).map(([k, v]) => (<div key={k} className="contents"><dt style={{ color: 'var(--faint)' }}>{k}</dt><dd className="m-0" style={{ overflowWrap: 'anywhere' }}>{v}</dd></div>))}
            </dl>
            {related.length > 0 && (
              <div className="mt-3 border-t pt-3" style={{ borderColor: 'var(--line)' }}>
                <p className="t-eyebrow" style={{ color: 'var(--faint)' }}>Connected · {related.length}</p>
                <ul className="m-0 mt-2 max-h-28 list-none overflow-y-auto p-0">
                  {related.map(r => (
                    <li key={r.id}><button type="button" onClick={() => focusOn(r.id)} className="cn-rel"><Shape kind={r.kind} size={12} /><span className="truncate">{r.label}</span></button></li>
                  ))}
                </ul>
              </div>
            )}
            <a href={node.href} className="btn mt-4 w-full justify-center">Open <ArrowUpRight size={14} /></a>
          </aside>
        )}
      </div>
    </section>
  )
}
