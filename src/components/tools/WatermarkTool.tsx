'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { Download, ImagePlus, Trash2 } from 'lucide-react'
import { DropZone, Label, Seg, ToolShell, baseName, download, fmtBytes, useTx } from './ui'
import { makeZip } from './zip'
import { openPdf, renderPage } from './pdfjs'

// Watermark for images and PDFs, in the browser. One drawing routine (drawWatermark) is used for the live preview, the exported images
// and the PDF pages, so what you see is what you get. For PDFs the mark is drawn on a transparent picture the size of the page and
// placed on top of every page with pdf-lib, which also makes any alphabet or emoji work.

type Pos = 'tl' | 'tc' | 'tr' | 'ml' | 'mc' | 'mr' | 'bl' | 'bc' | 'br' | 'tile'
type Wm = {
  kind: 'text' | 'logo'; text: string; font: string; bold: boolean; color: string; logo: HTMLImageElement | null
  pos: Pos; size: number; opacity: number; rotate: number; margin: number; gap: number
}
const FONTS: Record<string, string> = { sans: 'Arial, Helvetica, sans-serif', serif: 'Georgia, "Times New Roman", serif', mono: '"Courier New", monospace' }

function stamp(wm: Wm, targetW: number): HTMLCanvasElement | null {
  if (wm.kind === 'logo') {
    const l = wm.logo; if (!l) return null
    const c = document.createElement('canvas'); const k = targetW / l.naturalWidth
    c.width = Math.max(1, Math.round(l.naturalWidth * k)); c.height = Math.max(1, Math.round(l.naturalHeight * k))
    c.getContext('2d')!.drawImage(l, 0, 0, c.width, c.height); return c
  }
  const text = wm.text.trim(); if (!text) return null
  const lines = text.split('\n')
  const font = (px: number) => `${wm.bold ? 'bold ' : ''}${px}px ${FONTS[wm.font] ?? FONTS.sans}`
  const probe = document.createElement('canvas').getContext('2d')!
  probe.font = font(100)
  const w100 = Math.max(...lines.map(l => probe.measureText(l).width), 1)
  const px = Math.max(4, (targetW / w100) * 100)
  const lh = px * 1.25
  const c = document.createElement('canvas'); c.width = Math.ceil(targetW + px * 0.4); c.height = Math.ceil(lh * lines.length + px * 0.3)
  const ctx = c.getContext('2d')!
  ctx.font = font(px); ctx.fillStyle = wm.color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
  lines.forEach((l, i) => ctx.fillText(l, c.width / 2, px * 0.15 + lh * (i + 0.5)))
  return c
}

/** Draw the watermark over a W×H area of ctx (the picture / page is already there). */
function drawWatermark(ctx: CanvasRenderingContext2D, W: number, H: number, wm: Wm) {
  const st = stamp(wm, W * (wm.size / 100)); if (!st) return
  ctx.save(); ctx.globalAlpha = wm.opacity / 100
  const rad = (wm.rotate * Math.PI) / 180
  if (wm.pos === 'tile') {
    ctx.translate(W / 2, H / 2); ctx.rotate(rad)
    const sx = st.width * (1 + wm.gap / 50), sy = st.height * (1 + wm.gap / 25)
    const R = Math.hypot(W, H) / 2 + Math.max(sx, sy)
    let row = 0
    for (let y = -R; y <= R; y += sy, row++) for (let x = -R - (row % 2 ? sx / 2 : 0); x <= R; x += sx) ctx.drawImage(st, x - st.width / 2, y - st.height / 2)
  } else {
    const m = (wm.margin / 100) * W
    const col = wm.pos[1] === 'l' ? 0 : wm.pos[1] === 'c' ? 1 : 2, rowI = wm.pos[0] === 't' ? 0 : wm.pos[0] === 'm' ? 1 : 2
    const cx = col === 0 ? m + st.width / 2 : col === 1 ? W / 2 : W - m - st.width / 2
    const cy = rowI === 0 ? m + st.height / 2 : rowI === 1 ? H / 2 : H - m - st.height / 2
    ctx.translate(cx, cy); ctx.rotate(rad); ctx.drawImage(st, -st.width / 2, -st.height / 2)
  }
  ctx.restore()
}

const loadImg = (src: string) => new Promise<HTMLImageElement>((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('img')); i.src = src })
const fileUrl = (f: File) => URL.createObjectURL(f)
const POS: Pos[] = ['tl', 'tc', 'tr', 'ml', 'mc', 'mr', 'bl', 'bc', 'br']

type Tab = 'image' | 'pdf'

export function WatermarkTool() {
  const tx = useTx()
  const [tab, setTab] = useState<Tab>('image')
  const [kind, setKind] = useState<'text' | 'logo'>('text')
  const [text, setText] = useState('CONFIDENTIAL')
  const [font, setFont] = useState('sans'); const [bold, setBold] = useState(true)
  const [color, setColor] = useState('#808080')
  const [logo, setLogo] = useState<HTMLImageElement | null>(null)
  const [pos, setPos] = useState<Pos>('tile')
  const [size, setSize] = useState(30); const [opacity, setOpacity] = useState(40)
  const [rotate, setRotate] = useState(-30); const [margin, setMargin] = useState(4); const [gap, setGap] = useState(40)
  const wm: Wm = useMemo(() => ({ kind, text, font, bold, color, logo, pos, size, opacity, rotate, margin, gap }), [kind, text, font, bold, color, logo, pos, size, opacity, rotate, margin, gap])
  const wmRef = useRef(wm); wmRef.current = wm

  const pickLogo = async (f?: File) => { if (!f) return; try { setLogo(await loadImg(fileUrl(f))) } catch { /* not an image */ } }

  const controls = (
    <div className="tool-box space-y-5">
      <div><Label>{tx('Watermark', 'Watermark')}</Label><Seg value={kind} onChange={setKind} options={[{ v: 'text', label: tx('Text', 'Teks') }, { v: 'logo', label: tx('Logo / image', 'Logo / gambar') }]} /></div>
      {kind === 'text' ? (
        <>
          <div><Label htmlFor="wm-t">{tx('Text (use Enter for a second line)', 'Teks (Enter untuk baris kedua)')}</Label><textarea id="wm-t" className="tool-area" rows={2} value={text} onChange={e => setText(e.target.value)} /></div>
          <div className="grid gap-4 sm:grid-cols-3">
            <div><Label htmlFor="wm-f">{tx('Font', 'Font')}</Label><select id="wm-f" className="tool-area" style={{ padding: '.6rem .8rem' }} value={font} onChange={e => setFont(e.target.value)}><option value="sans">Sans</option><option value="serif">Serif</option><option value="mono">Mono</option></select></div>
            <div><Label htmlFor="wm-c">{tx('Colour', 'Warna')}</Label><input id="wm-c" type="color" value={color} onChange={e => setColor(e.target.value)} className="h-10 w-full cursor-pointer rounded-lg border bg-transparent" style={{ borderColor: 'var(--line-strong)' }} /></div>
            <label className="tool-k flex cursor-pointer items-end gap-2 pb-2"><input type="checkbox" checked={bold} onChange={e => setBold(e.target.checked)} style={{ accentColor: 'var(--fg)' }} /> {tx('Bold', 'Tebal')}</label>
          </div>
        </>
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          <label className="btn tool-sm cursor-pointer"><ImagePlus size={14} /> {logo ? tx('Change logo', 'Ganti logo') : tx('Upload logo (PNG with transparency is best)', 'Unggah logo (PNG transparan paling baik)')}
            <input type="file" accept="image/*" className="sr-only" onChange={e => { pickLogo(e.target.files?.[0]); e.target.value = '' }} /></label>
          {logo && <button type="button" className="btn tool-sm" onClick={() => setLogo(null)}>{tx('Remove', 'Hapus')}</button>}
        </div>
      )}
      <div>
        <Label>{tx('Position', 'Posisi')}</Label>
        <div className="flex flex-wrap items-center gap-5">
          <div role="radiogroup" aria-label={tx('Position', 'Posisi')} className="grid grid-cols-3 gap-1" style={{ opacity: pos === 'tile' ? .4 : 1 }}>
            {POS.map(p => <button key={p} type="button" role="radio" aria-checked={pos === p} aria-label={p} onClick={() => setPos(p)} className="h-8 w-8 rounded-md border" style={{ borderColor: 'var(--line-strong)', background: pos === p ? 'var(--fg)' : 'transparent' }} />)}
          </div>
          <button type="button" className={`tool-tab${pos === 'tile' ? ' on' : ''}`} onClick={() => setPos(pos === 'tile' ? 'br' : 'tile')} aria-pressed={pos === 'tile'}>{tx('Repeat across page', 'Ulangi di seluruh halaman')}</button>
        </div>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div><Label htmlFor="wm-s">{tx('Size', 'Ukuran')} · {size}%</Label><input id="wm-s" type="range" min={5} max={100} value={size} onChange={e => setSize(+e.target.value)} className="tool-range" /></div>
        <div><Label htmlFor="wm-o">{tx('Opacity', 'Transparansi')} · {opacity}%</Label><input id="wm-o" type="range" min={5} max={100} value={opacity} onChange={e => setOpacity(+e.target.value)} className="tool-range" /></div>
        <div><Label htmlFor="wm-r">{tx('Rotation', 'Rotasi')} · {rotate}°</Label><input id="wm-r" type="range" min={-90} max={90} value={rotate} onChange={e => setRotate(+e.target.value)} className="tool-range" /></div>
        {pos === 'tile' ? <div><Label htmlFor="wm-g">{tx('Spacing', 'Jarak')} · {gap}%</Label><input id="wm-g" type="range" min={0} max={200} value={gap} onChange={e => setGap(+e.target.value)} className="tool-range" /></div>
          : <div><Label htmlFor="wm-m">{tx('Margin', 'Margin')} · {margin}%</Label><input id="wm-m" type="range" min={0} max={20} value={margin} onChange={e => setMargin(+e.target.value)} className="tool-range" /></div>}
      </div>
    </div>
  )

  return (
    <ToolShell current="watermark">
      <Seg<Tab> value={tab} onChange={setTab} options={[{ v: 'image', label: tx('Image', 'Gambar') }, { v: 'pdf', label: 'PDF' }]} />
      <div className="mt-5 grid gap-6 lg:grid-cols-[1fr_1.1fr]">
        <div>{controls}</div>
        <div>{tab === 'image' ? <ImagePanel wmRef={wmRef} wm={wm} /> : <PdfPanel wmRef={wmRef} wm={wm} />}</div>
      </div>
    </ToolShell>
  )
}

/* ── images ─────────────────────────────────────────────────── */
type Fmt = 'png' | 'jpg' | 'webp'
type Pic = { id: number; file: File; img: HTMLImageElement }
let pid = 0

function ImagePanel({ wm, wmRef }: { wm: Wm; wmRef: React.MutableRefObject<Wm> }) {
  const tx = useTx()
  const [pics, setPics] = useState<Pic[]>([])
  const [fmt, setFmt] = useState<Fmt>('png')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const prev = useRef<HTMLCanvasElement>(null)

  const add = async (files: File[]) => {
    setErr(''); const ok: Pic[] = []
    for (const f of files) { try { ok.push({ id: ++pid, file: f, img: await loadImg(fileUrl(f)) }) } catch { setErr(tx(`Could not read ${f.name}.`, `Tidak bisa membaca ${f.name}.`)) } }
    setPics(p => [...p, ...ok])
  }

  // live preview of the first picture, drawn at its real proportions
  useEffect(() => {
    const p = pics[0], cv = prev.current; if (!p || !cv) return
    const k = Math.min(1, 900 / p.img.naturalWidth)
    cv.width = Math.round(p.img.naturalWidth * k); cv.height = Math.round(p.img.naturalHeight * k)
    const ctx = cv.getContext('2d')!; ctx.drawImage(p.img, 0, 0, cv.width, cv.height); drawWatermark(ctx, cv.width, cv.height, wm)
  }, [pics, wm])

  const render = async (p: Pic): Promise<Blob> => {
    const MAX = 8000, k = Math.min(1, MAX / Math.max(p.img.naturalWidth, p.img.naturalHeight))
    const cv = document.createElement('canvas'); cv.width = Math.round(p.img.naturalWidth * k); cv.height = Math.round(p.img.naturalHeight * k)
    const ctx = cv.getContext('2d')!
    if (fmt === 'jpg') { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height) }
    ctx.drawImage(p.img, 0, 0, cv.width, cv.height); drawWatermark(ctx, cv.width, cv.height, wmRef.current)
    const mime = fmt === 'jpg' ? 'image/jpeg' : fmt === 'webp' ? 'image/webp' : 'image/png'
    return await new Promise<Blob>((res, rej) => cv.toBlob(b => (b ? res(b) : rej(new Error('enc'))), mime, 0.92))
  }
  const nameOf = (p: Pic) => `${baseName(p.file.name)}-watermarked.${fmt}`
  const one = async (p: Pic) => { setBusy(true); try { download(await render(p), nameOf(p)) } catch { setErr(tx('Could not export this image.', 'Gambar ini gagal diekspor.')) } setBusy(false) }
  const all = async () => {
    setBusy(true)
    try { download(makeZip(await Promise.all(pics.map(async p => ({ name: nameOf(p), data: new Uint8Array(await (await render(p)).arrayBuffer()) })))), 'watermarked-images.zip') }
    catch { setErr(tx('Could not export the images.', 'Gambar gagal diekspor.')) }
    setBusy(false)
  }

  return (
    <div className="space-y-5">
      <DropZone accept="image/*" multiple onFiles={add} title={tx('Drop images here or click to choose', 'Tarik gambar ke sini atau klik untuk memilih')} hint={tx('JPG, PNG, WebP and more. Add many to mark them all at once.', 'JPG, PNG, WebP dan lainnya. Tambahkan banyak untuk diproses sekaligus.')} />
      {err && <p role="alert" className="text-sm">↳ {err}</p>}
      {pics.length > 0 && (
        <div className="tool-box space-y-4">
          <div className="overflow-hidden rounded-xl" style={{ backgroundImage: 'repeating-conic-gradient(rgba(128,128,128,.25) 0% 25%, transparent 0% 50%)', backgroundSize: '14px 14px' }}>
            <canvas ref={prev} className="mx-auto block h-auto max-h-[60vh] w-auto max-w-full" aria-label={tx('Watermark preview', 'Pratinjau watermark')} />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Seg value={fmt} onChange={setFmt} options={[{ v: 'png', label: 'PNG' }, { v: 'jpg', label: 'JPG' }, { v: 'webp', label: 'WebP' }]} />
            {pics.length === 1
              ? <button type="button" className="btn btn-solid tool-sm" disabled={busy} onClick={() => one(pics[0])}><Download size={14} /> {tx('Download', 'Unduh')}</button>
              : <button type="button" className="btn btn-solid tool-sm" disabled={busy} onClick={all}><Download size={14} /> {tx(`Download ${pics.length} images (.zip)`, `Unduh ${pics.length} gambar (.zip)`)}</button>}
            <button type="button" className="btn tool-sm" onClick={() => setPics([])}><Trash2 size={14} /> {tx('Clear', 'Hapus')}</button>
          </div>
          {pics.length > 1 && <p className="tool-k">{tx('Preview shows the first image; the same settings apply to all.', 'Pratinjau menampilkan gambar pertama; pengaturan yang sama berlaku untuk semua.')} · {pics.map(p => p.file.name).slice(0, 3).join(', ')}{pics.length > 3 ? '…' : ''}</p>}
        </div>
      )}
    </div>
  )
}

/* ── PDF ────────────────────────────────────────────────────── */
function parseRange(s: string, n: number): Set<number> | null {
  const out = new Set<number>()
  for (const part of s.split(',').map(x => x.trim()).filter(Boolean)) {
    const m = part.match(/^(\d+)(?:\s*-\s*(\d+))?$/); if (!m) return null
    const a = +m[1], b = m[2] ? +m[2] : a
    if (a < 1 || b < a || b > n) return null
    for (let i = a; i <= b; i++) out.add(i - 1)
  }
  return out.size ? out : null
}

function PdfPanel({ wm, wmRef }: { wm: Wm; wmRef: React.MutableRefObject<Wm> }) {
  const tx = useTx()
  const [file, setFile] = useState<File | null>(null)
  const [pages, setPages] = useState(0)
  const [range, setRange] = useState('')
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState('')
  const [err, setErr] = useState('')
  const base = useRef<HTMLCanvasElement | null>(null)
  const prev = useRef<HTMLCanvasElement>(null)
  const [ready, setReady] = useState(0)

  const open = async (files: File[]) => {
    const f = files[0]; if (!f) return
    setErr(''); setFile(null); setPages(0); base.current = null
    try {
      const pdf = await openPdf(await f.arrayBuffer())
      const page = await pdf.getPage(1)
      const first = await renderPage(page, Math.min(1.4, 900 / page.getViewport({ scale: 1 }).width))
      base.current = first; setFile(f); setPages(pdf.numPages); setReady(x => x + 1)
    } catch (e: any) { setErr(e?.name === 'PasswordException' ? tx('This PDF is password protected. Remove the password first.', 'PDF ini diberi password. Hapus password terlebih dahulu.') : tx('This PDF could not be opened.', 'PDF ini tidak bisa dibuka.')) }
  }

  useEffect(() => {
    const b = base.current, cv = prev.current; if (!b || !cv) return
    cv.width = b.width; cv.height = b.height
    const ctx = cv.getContext('2d')!; ctx.drawImage(b, 0, 0); drawWatermark(ctx, cv.width, cv.height, wm)
  }, [wm, ready, file])

  const exportPdf = async () => {
    if (!file) return
    let target: Set<number> | null = null
    if (range.trim()) { target = parseRange(range, pages); if (!target) return setErr(tx(`Pages must look like 1-3, 5 and stay within 1–${pages}.`, `Halaman harus seperti 1-3, 5 dan berada di 1–${pages}.`)) }
    setBusy(true); setErr('')
    try {
      const { PDFDocument } = await import('pdf-lib')
      const doc = await PDFDocument.load(await file.arrayBuffer())
      const cache = new Map<string, any>()
      const list = doc.getPages()
      for (let i = 0; i < list.length; i++) {
        if (target && !target.has(i)) continue
        setProgress(`${i + 1} / ${list.length}`)
        const pg = list[i], { width, height } = pg.getSize()
        const key = `${Math.round(width)}x${Math.round(height)}`
        let img = cache.get(key)
        if (!img) {
          const W = 1600, H = Math.max(1, Math.round((W * height) / width))
          const cv = document.createElement('canvas'); cv.width = W; cv.height = H
          drawWatermark(cv.getContext('2d')!, W, H, wmRef.current)
          const png: Blob = await new Promise(r => cv.toBlob(b => r(b!), 'image/png'))
          img = await doc.embedPng(new Uint8Array(await png.arrayBuffer())); cache.set(key, img)
        }
        pg.drawImage(img, { x: 0, y: 0, width, height })
      }
      const bytes = await doc.save()
      download(new Blob([bytes as BlobPart], { type: 'application/pdf' }), `${baseName(file.name)}-watermarked.pdf`)
    } catch (e: any) {
      setErr(/encrypt/i.test(String(e?.message)) ? tx('This PDF is encrypted, so it cannot be changed.', 'PDF ini terenkripsi, jadi tidak bisa diubah.') : tx('Could not watermark this PDF.', 'PDF ini gagal diberi watermark.'))
    } finally { setBusy(false); setProgress('') }
  }

  return (
    <div className="space-y-5">
      <DropZone accept="application/pdf,.pdf" onFiles={open} title={file ? file.name : tx('Drop a PDF here or click to choose', 'Tarik PDF ke sini atau klik untuk memilih')} hint={file ? `${fmtBytes(file.size)} · ${pages} ${tx('page(s)', 'halaman')}` : undefined} />
      {err && <p role="alert" className="text-sm">↳ {err}</p>}
      {file && (
        <div className="tool-box space-y-4">
          <div className="overflow-hidden rounded-xl border" style={{ borderColor: 'var(--line)' }}><canvas ref={prev} className="mx-auto block h-auto max-h-[60vh] w-auto max-w-full" aria-label={tx('Watermark preview (page 1)', 'Pratinjau watermark (halaman 1)')} /></div>
          <div className="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end">
            <div><Label htmlFor="wm-p">{tx('Pages (empty = all)', 'Halaman (kosong = semua)')}</Label><input id="wm-p" className="field" value={range} onChange={e => setRange(e.target.value)} placeholder="1-3, 5" /></div>
            <button type="button" className="btn btn-solid" disabled={busy} onClick={exportPdf}><Download size={15} /> {busy ? `${tx('Working', 'Memproses')} ${progress}…` : tx('Download watermarked PDF', 'Unduh PDF ber-watermark')}</button>
          </div>
          <p className="text-sm" style={{ color: 'var(--faint)' }}>{tx('The preview shows page 1. The watermark is added on top of the pages, so the original text and images stay as they were.', 'Pratinjau menampilkan halaman 1. Watermark ditambahkan di atas halaman, jadi teks dan gambar asli tetap utuh.')}</p>
        </div>
      )}
    </div>
  )
}
