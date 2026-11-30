'use client'

import { useEffect, useRef, useState } from 'react'
import { Download, ImageIcon, Trash2 } from 'lucide-react'
import { DropZone, Label, Seg, ToolShell, baseName, download, fmtBytes, useTx } from './ui'
import { makeIco, makeZip } from './zip'

type Fmt = 'png' | 'jpg' | 'jpeg' | 'webp' | 'avif' | 'bmp' | 'ico' | 'svg'
const MIME: Record<Fmt, string> = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', avif: 'image/avif', bmp: 'image/bmp', ico: 'image/x-icon', svg: 'image/svg+xml' }
const LABEL: Record<Fmt, string> = { png: 'PNG', jpg: 'JPG', jpeg: 'JPEG', webp: 'WebP', avif: 'AVIF', bmp: 'BMP', ico: 'ICO', svg: 'SVG' }
const NO_ALPHA: Fmt[] = ['jpg', 'jpeg', 'bmp']
const LOSSY: Fmt[] = ['jpg', 'jpeg', 'webp', 'avif']

type Src = { id: number; file: File; img: HTMLImageElement; w: number; h: number }
type Out = { id: number; name: string; blob: Blob; url: string; w: number; h: number; inSize: number }
let seq = 0

function loadImage(file: File): Promise<Src> {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      const w = img.naturalWidth || 1024, h = img.naturalHeight || 1024   // SVGs without a size
      res({ id: ++seq, file, img, w, h }); setTimeout(() => URL.revokeObjectURL(url), 30_000)
    }
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error(file.name)) }
    img.src = url
  })
}

/** 24-bit BMP (bottom-up) from canvas pixels. */
function encodeBmp(cv: HTMLCanvasElement): Blob {
  const { width: w, height: h } = cv
  const px = cv.getContext('2d')!.getImageData(0, 0, w, h).data
  const row = Math.ceil((w * 3) / 4) * 4, size = 54 + row * h
  const buf = new ArrayBuffer(size), v = new DataView(buf), u8 = new Uint8Array(buf)
  u8[0] = 0x42; u8[1] = 0x4d; v.setUint32(2, size, true); v.setUint32(10, 54, true)
  v.setUint32(14, 40, true); v.setInt32(18, w, true); v.setInt32(22, h, true); v.setUint16(26, 1, true); v.setUint16(28, 24, true); v.setUint32(34, row * h, true); v.setInt32(38, 2835, true); v.setInt32(42, 2835, true)
  for (let y = 0; y < h; y++) {
    let o = 54 + (h - 1 - y) * row
    for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; u8[o++] = px[i + 2]; u8[o++] = px[i + 1]; u8[o++] = px[i] }
  }
  return new Blob([buf], { type: 'image/bmp' })
}

const toBlob = (cv: HTMLCanvasElement, type: string, q?: number) => new Promise<Blob | null>(r => cv.toBlob(r, type, q))
const blobToDataUrl = (b: Blob) => new Promise<string>(r => { const f = new FileReader(); f.onload = () => r(String(f.result)); f.readAsDataURL(b) })

async function convert(s: Src, fmt: Fmt, o: { quality: number; bg: string; maxSide: number }): Promise<{ blob: Blob; w: number; h: number }> {
  let w = s.w, h = s.h
  const limit = fmt === 'ico' ? 256 : o.maxSide
  if (limit > 0 && Math.max(w, h) > limit) { const k = limit / Math.max(w, h); w = Math.max(1, Math.round(w * k)); h = Math.max(1, Math.round(h * k)) }
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h
  const ctx = cv.getContext('2d')!
  ctx.imageSmoothingQuality = 'high'
  if (NO_ALPHA.includes(fmt)) { ctx.fillStyle = o.bg; ctx.fillRect(0, 0, w, h) }
  ctx.drawImage(s.img, 0, 0, w, h)
  if (fmt === 'bmp') return { blob: encodeBmp(cv), w, h }
  if (fmt === 'ico') { const png = await toBlob(cv, 'image/png'); return { blob: new Blob([makeIco([{ size: Math.max(w, h), png: new Uint8Array(await png!.arrayBuffer()) }]) as BlobPart], { type: 'image/x-icon' }), w, h } }
  if (fmt === 'svg') {
    const png = await toBlob(cv, 'image/png')
    const data = await blobToDataUrl(png!)
    return { blob: new Blob([`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><image width="${w}" height="${h}" xlink:href="${data}"/></svg>`], { type: 'image/svg+xml' }), w, h }
  }
  const b = await toBlob(cv, MIME[fmt], LOSSY.includes(fmt) ? o.quality / 100 : undefined)
  if (!b) throw new Error('encode')
  return { blob: b, w, h }
}

export function ImageConvertTool() {
  const tx = useTx()
  const [srcs, setSrcs] = useState<Src[]>([])
  const [fmt, setFmt] = useState<Fmt>('png')
  const [quality, setQuality] = useState(90)
  const [bg, setBg] = useState('#ffffff')
  const [maxSide, setMaxSide] = useState(0)
  const [outs, setOuts] = useState<Out[]>([])
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [avif, setAvif] = useState(false)
  const run = useRef(0)

  useEffect(() => { try { setAvif(document.createElement('canvas').toDataURL('image/avif').startsWith('data:image/avif')) } catch { /* no AVIF */ } }, [])

  const add = async (files: File[]) => {
    setErr('')
    const ok: Src[] = [], bad: string[] = []
    for (const f of files) { try { ok.push(await loadImage(f)) } catch { bad.push(f.name) } }
    if (bad.length) setErr(tx(`Could not read: ${bad.join(', ')}. (HEIC and TIFF are not supported by browsers.)`, `Tidak bisa dibaca: ${bad.join(', ')}. (HEIC dan TIFF tidak didukung browser.)`))
    setSrcs(p => [...p, ...ok])
  }

  useEffect(() => {
    const my = ++run.current
    if (!srcs.length) { setOuts(p => { p.forEach(o => URL.revokeObjectURL(o.url)); return [] }); return }
    const t = setTimeout(async () => {
      setBusy(true)
      const next: Out[] = []
      const used = new Map<string, number>()
      for (const s of srcs) {
        try {
          const r = await convert(s, fmt, { quality, bg, maxSide })
          let name = `${baseName(s.file.name)}.${fmt}`
          const n = used.get(name) ?? 0; used.set(name, n + 1)
          if (n) name = `${baseName(s.file.name)}-${n + 1}.${fmt}`
          next.push({ id: s.id, name, blob: r.blob, url: URL.createObjectURL(r.blob), w: r.w, h: r.h, inSize: s.file.size })
        } catch { /* skip this file */ }
      }
      if (my !== run.current) { next.forEach(o => URL.revokeObjectURL(o.url)); return }
      setOuts(p => { p.forEach(o => URL.revokeObjectURL(o.url)); return next })
      setBusy(false)
    }, 150)
    return () => clearTimeout(t)
  }, [srcs, fmt, quality, bg, maxSide])

  const zip = async () => download(makeZip(await Promise.all(outs.map(async o => ({ name: o.name, data: new Uint8Array(await o.blob.arrayBuffer()) })))), `converted-${fmt}.zip`)
  const formats: Fmt[] = ['png', 'jpg', 'jpeg', 'webp', ...(avif ? ['avif' as Fmt] : []), 'bmp', 'ico', 'svg']

  return (
    <ToolShell current="image-converter">
      <DropZone accept="image/*,.svg,.ico,.bmp,.avif,.webp" multiple onFiles={add}
        title={tx('Drop images here or click to choose', 'Tarik gambar ke sini atau klik untuk memilih')}
        hint={tx('JPG, JPEG, PNG, WebP, GIF, BMP, ICO, SVG, AVIF. You can add many files at once.', 'JPG, JPEG, PNG, WebP, GIF, BMP, ICO, SVG, AVIF. Bisa banyak file sekaligus.')}>
        <ImageIcon size={28} strokeWidth={1.4} />
      </DropZone>
      {err && <p role="alert" className="mt-4 text-sm">↳ {err}</p>}

      <div className="tool-box mt-5 space-y-5">
        <div><Label>{tx('Convert to', 'Konversi ke')}</Label><Seg value={fmt} onChange={setFmt} options={formats.map(f => ({ v: f, label: LABEL[f] }))} /></div>
        <div className="grid gap-5 sm:grid-cols-3">
          {LOSSY.includes(fmt) && <div><Label htmlFor="ic-q">{tx('Quality', 'Kualitas')} · {quality}%</Label><input id="ic-q" type="range" min={30} max={100} value={quality} onChange={e => setQuality(+e.target.value)} className="tool-range" /></div>}
          {NO_ALPHA.includes(fmt) && <div><Label htmlFor="ic-bg">{tx('Fill transparent areas with', 'Isi area transparan dengan')}</Label><input id="ic-bg" type="color" value={bg} onChange={e => setBg(e.target.value)} className="h-10 w-full cursor-pointer rounded-lg border bg-transparent" style={{ borderColor: 'var(--line-strong)' }} /></div>}
          {fmt !== 'ico' && <div><Label htmlFor="ic-max">{tx('Longest side (px, 0 = original)', 'Sisi terpanjang (px, 0 = asli)')}</Label><input id="ic-max" className="field" type="number" min={0} max={16000} value={maxSide} onChange={e => setMaxSide(Math.max(0, +e.target.value || 0))} /></div>}
        </div>
        {fmt === 'svg' && <p className="text-sm" style={{ color: 'var(--faint)' }}>{tx('The SVG contains your picture embedded inside it. It is not traced into vector shapes, so it will not stay sharp when enlarged.', 'SVG berisi gambar Anda yang disematkan di dalamnya. Tidak diubah menjadi bentuk vektor, jadi tidak tetap tajam saat diperbesar.')}</p>}
        {fmt === 'ico' && <p className="text-sm" style={{ color: 'var(--faint)' }}>{tx('Icons are limited to 256 px, so larger images are scaled down.', 'Ikon dibatasi 256 px, jadi gambar lebih besar diperkecil.')}</p>}
        {(fmt === 'jpg' || fmt === 'jpeg') && <p className="text-sm" style={{ color: 'var(--faint)' }}>{tx('JPG and JPEG are the same format; only the file extension differs.', 'JPG dan JPEG adalah format yang sama; hanya ekstensi file yang berbeda.')}</p>}
      </div>

      {outs.length > 0 && (
        <div className="tool-box mt-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <p className="t-eyebrow">{outs.length} {tx('file(s)', 'file')} {busy && '…'}</p>
            <div className="flex gap-2">
              {outs.length > 1 && <button type="button" className="btn btn-solid tool-sm" onClick={zip}><Download size={14} /> {tx('Download all (.zip)', 'Unduh semua (.zip)')}</button>}
              <button type="button" className="btn tool-sm" onClick={() => setSrcs([])}><Trash2 size={14} /> {tx('Clear', 'Hapus')}</button>
            </div>
          </div>
          <ul className="m-0 grid list-none gap-3 p-0 sm:grid-cols-2">
            {outs.map(o => (
              <li key={o.id} className="flex items-center gap-4 rounded-xl border p-3" style={{ borderColor: 'var(--line)' }}>
                <span className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg" style={{ backgroundImage: 'repeating-conic-gradient(rgba(128,128,128,.25) 0% 25%, transparent 0% 50%)', backgroundSize: '12px 12px' }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={o.url} alt="" className="max-h-full max-w-full object-contain" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[.92rem]" title={o.name}>{o.name}</span>
                  <span className="tool-k block">{o.w}×{o.h} · {fmtBytes(o.inSize)} → {fmtBytes(o.blob.size)}</span>
                </span>
                <button type="button" className="btn tool-sm" onClick={() => download(o.blob, o.name)} aria-label={`${tx('Download', 'Unduh')} ${o.name}`}><Download size={14} /></button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </ToolShell>
  )
}
