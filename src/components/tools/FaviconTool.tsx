'use client'

import { useEffect, useRef, useState } from 'react'
import { Download, Upload } from 'lucide-react'
import { Label, Seg, ToolShell, download, useTx } from './ui'
import { makeIco, makeZip } from './zip'

type Spec = { path: string; size: number; group: 'web' | 'ios' | 'android'; opaque?: boolean; maskable?: boolean }
const SPECS: Spec[] = [
  { path: 'web/favicon-16x16.png', size: 16, group: 'web' },
  { path: 'web/favicon-32x32.png', size: 32, group: 'web' },
  { path: 'web/favicon-48x48.png', size: 48, group: 'web' },
  { path: 'web/apple-touch-icon.png', size: 180, group: 'web', opaque: true },
  { path: 'web/android-chrome-192x192.png', size: 192, group: 'web' },
  { path: 'web/android-chrome-512x512.png', size: 512, group: 'web' },
  { path: 'web/maskable-512x512.png', size: 512, group: 'web', maskable: true, opaque: true },
  { path: 'web/mstile-150x150.png', size: 150, group: 'web' },
  ...[20, 29, 40, 58, 60, 76, 80, 87, 120, 152, 167, 180, 1024].map<Spec>(s => ({ path: `ios/icon-${s}.png`, size: s, group: 'ios', opaque: true })),
  ...([['mdpi', 48], ['hdpi', 72], ['xhdpi', 96], ['xxhdpi', 144], ['xxxhdpi', 192]] as const).map<Spec>(([d, s]) => ({ path: `android/mipmap-${d}/ic_launcher.png`, size: s, group: 'android' })),
  { path: 'android/playstore-512.png', size: 512, group: 'android', opaque: true },
  { path: 'android/adaptive-foreground-432.png', size: 432, group: 'android', maskable: true },
]

type Opts = { pad: number; bg: string; transparent: boolean; radius: number }
type Out = { path: string; size: number; group: Spec['group']; blob: Blob; url: string }

function loadImg(src: string): Promise<HTMLImageElement> {
  return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('img')); i.src = src })
}

function draw(img: HTMLImageElement, s: Spec, o: Opts): Promise<Blob> {
  const cv = document.createElement('canvas'); cv.width = cv.height = s.size
  const ctx = cv.getContext('2d')!
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'
  const fill = o.transparent ? '#ffffff' : o.bg           // iOS / Play Store icons cannot be transparent
  const rounded = !s.opaque && !s.maskable && o.radius > 0 // only flat web / launcher icons get rounded corners
  if (rounded) { ctx.beginPath(); ctx.roundRect(0, 0, s.size, s.size, s.size * (o.radius / 100)); ctx.clip() }
  if (s.opaque && !s.maskable) { ctx.fillStyle = fill; ctx.fillRect(0, 0, s.size, s.size) }
  else if (s.maskable && s.opaque) { ctx.fillStyle = fill; ctx.fillRect(0, 0, s.size, s.size) }
  else if (!o.transparent) { ctx.fillStyle = o.bg; ctx.fillRect(0, 0, s.size, s.size) }
  // maskable / adaptive icons keep the artwork inside the central safe zone (~66%)
  const inner = s.maskable ? 0.66 : 1 - (o.pad / 100) * 2
  const box = s.size * inner
  const nw = img.naturalWidth || 512, nh = img.naturalHeight || 512
  const k = Math.min(box / nw, box / nh)
  const w = nw * k, h = nh * k
  ctx.drawImage(img, (s.size - w) / 2, (s.size - h) / 2, w, h)
  return new Promise((res, rej) => cv.toBlob(b => (b ? res(b) : rej(new Error('blob')), undefined), 'image/png'))
}

const bytes = async (b: Blob) => new Uint8Array(await b.arrayBuffer())

export function FaviconTool() {
  const tx = useTx()
  const [src, setSrc] = useState('')
  const [name, setName] = useState('')
  const [isSvg, setIsSvg] = useState(false)
  const [svgText, setSvgText] = useState('')
  const [pad, setPad] = useState(0)
  const [transparent, setTransparent] = useState(true)
  const [bg, setBg] = useState('#ffffff')
  const [radius, setRadius] = useState(0)
  const [outs, setOuts] = useState<Out[]>([])
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [over, setOver] = useState(false)
  const run = useRef(0)

  const take = async (f?: File) => {
    if (!f) return
    if (!f.type.startsWith('image/')) return setErr(tx('Please choose an image file (PNG, JPG, SVG or WebP).', 'Pilih file gambar (PNG, JPG, SVG atau WebP).'))
    setErr('')
    const svg = f.type === 'image/svg+xml'
    setIsSvg(svg); setSvgText(svg ? await f.text() : '')
    const r = new FileReader()
    r.onload = () => { setSrc(String(r.result)); setName(f.name) }
    r.readAsDataURL(f)
  }

  useEffect(() => {
    if (!src) return
    const my = ++run.current
    const t = setTimeout(async () => {
      setBusy(true)
      try {
        const img = await loadImg(src)
        const next: Out[] = []
        for (const s of SPECS) {
          const blob = await draw(img, s, { pad, bg, transparent, radius })
          next.push({ path: s.path, size: s.size, group: s.group, blob, url: URL.createObjectURL(blob) })
        }
        if (my !== run.current) { next.forEach(o => URL.revokeObjectURL(o.url)); return }
        setOuts(prev => { prev.forEach(o => URL.revokeObjectURL(o.url)); return next })
        setErr('')
      } catch { if (my === run.current) setErr(tx('That image could not be processed.', 'Gambar tersebut tidak bisa diproses.')) }
      finally { if (my === run.current) setBusy(false) }
    }, 200)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src, pad, bg, transparent, radius])

  const buildZip = async () => {
    const files: { name: string; data: Uint8Array }[] = []
    for (const o of outs) files.push({ name: o.path, data: await bytes(o.blob) })
    const pick = (n: number) => outs.find(o => o.path === `web/favicon-${n}x${n}.png`)!
    files.push({ name: 'web/favicon.ico', data: makeIco(await Promise.all([16, 32, 48].map(async n => ({ size: n, png: await bytes(pick(n).blob) })))) })
    if (isSvg && svgText) files.push({ name: 'web/favicon.svg', data: new TextEncoder().encode(svgText) })
    const enc = new TextEncoder()
    files.push({ name: 'web/site.webmanifest', data: enc.encode(JSON.stringify({
      name: 'My App', short_name: 'App',
      icons: [
        { src: '/android-chrome-192x192.png', sizes: '192x192', type: 'image/png' },
        { src: '/android-chrome-512x512.png', sizes: '512x512', type: 'image/png' },
        { src: '/maskable-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      ],
      theme_color: transparent ? '#ffffff' : bg, background_color: transparent ? '#ffffff' : bg, display: 'standalone',
    }, null, 2)) })
    files.push({ name: 'web/HTML-snippet.txt', data: enc.encode(
`<!-- Put the files from the web/ folder in your site root, then add this inside <head> -->
<link rel="icon" href="/favicon.ico" sizes="48x48">
${isSvg ? '<link rel="icon" href="/favicon.svg" type="image/svg+xml">\n' : ''}<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png">
<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">
<meta name="msapplication-TileImage" content="/mstile-150x150.png">
<meta name="theme-color" content="${transparent ? '#ffffff' : bg}">
`) })
    download(makeZip(files), 'icons.zip')
  }

  const groups: { g: Spec['group']; title: string; note: string }[] = [
    { g: 'web', title: tx('Web', 'Web'), note: tx('favicon.ico, PNGs, Apple touch icon, Android Chrome, maskable, Windows tile', 'favicon.ico, PNG, Apple touch icon, Android Chrome, maskable, ubin Windows') },
    { g: 'ios', title: 'iOS', note: tx('13 sizes from 20 to 1024 px, no transparency (as App Store requires)', '13 ukuran dari 20 hingga 1024 px, tanpa transparansi (syarat App Store)') },
    { g: 'android', title: 'Android', note: tx('Launcher icons for every density, Play Store 512, adaptive foreground', 'Ikon launcher semua densitas, Play Store 512, foreground adaptif') },
  ]

  return (
    <ToolShell current="favicon">
      <div className="grid gap-6 lg:grid-cols-[1fr_1.4fr]">
        <div className="space-y-6">
          <label
            className="tool-box flex min-h-[200px] cursor-pointer flex-col items-center justify-center gap-3 text-center"
            style={{ borderStyle: 'dashed', borderColor: over ? 'var(--fg)' : undefined }}
            onDragOver={e => { e.preventDefault(); setOver(true) }} onDragLeave={() => setOver(false)}
            onDrop={e => { e.preventDefault(); setOver(false); take(e.dataTransfer.files?.[0]) }}
          >
            {src
              // eslint-disable-next-line @next/next/no-img-element
              ? <img src={src} alt="" style={{ maxHeight: 120, maxWidth: '100%', objectFit: 'contain' }} />
              : <Upload size={28} strokeWidth={1.4} />}
            <span className="t-eyebrow">{src ? name : tx('Drop an image here or click to upload', 'Tarik gambar ke sini atau klik untuk unggah')}</span>
            <span className="text-sm" style={{ color: 'var(--faint)' }}>{tx('PNG, JPG, WebP or SVG. A square image of 512 px or more works best.', 'PNG, JPG, WebP atau SVG. Gambar persegi 512 px atau lebih paling baik.')}</span>
            <input type="file" accept="image/*" className="sr-only" onChange={e => take(e.target.files?.[0])} />
          </label>
          {err && <p role="alert" className="text-sm">↳ {err}</p>}

          <div className="tool-box space-y-5">
            <p className="t-eyebrow">{tx('Options', 'Opsi')}</p>
            <div><Label htmlFor="f-pad">{tx('Padding', 'Padding')} · {pad}%</Label><input id="f-pad" type="range" min={0} max={30} value={pad} onChange={e => setPad(+e.target.value)} className="tool-range" /></div>
            <div><Label htmlFor="f-rad">{tx('Rounded corners (web and Android)', 'Sudut membulat (web dan Android)')} · {radius}%</Label><input id="f-rad" type="range" min={0} max={50} value={radius} onChange={e => setRadius(+e.target.value)} className="tool-range" /></div>
            <div>
              <Label>{tx('Background', 'Latar belakang')}</Label>
              <div className="flex flex-wrap items-center gap-3">
                <Seg value={transparent ? 't' : 's'} onChange={v => setTransparent(v === 't')} options={[{ v: 't', label: tx('Transparent', 'Transparan') }, { v: 's', label: tx('Solid colour', 'Warna solid') }]} />
                {!transparent && <input type="color" aria-label={tx('Background colour', 'Warna latar')} value={bg} onChange={e => setBg(e.target.value)} className="h-10 w-14 cursor-pointer rounded-lg border bg-transparent" style={{ borderColor: 'var(--line-strong)' }} />}
              </div>
              <p className="mt-2 text-sm" style={{ color: 'var(--faint)' }}>{tx('iOS, Play Store and maskable icons are never transparent: they use white when you keep this on Transparent.', 'Ikon iOS, Play Store dan maskable tidak pernah transparan: memakai putih jika Anda memilih Transparan.')}</p>
            </div>
          </div>

          <button type="button" className="btn btn-solid w-full" disabled={!outs.length || busy} onClick={buildZip}>
            <Download size={15} /> {busy ? tx('Generating…', 'Membuat…') : tx(`Download all (${outs.length + 3} files, .zip)`, `Unduh semua (${outs.length + 3} file, .zip)`)}
          </button>
        </div>

        <div className="space-y-5">
          {!outs.length && <div className="tool-box flex min-h-[200px] items-center justify-center text-center"><p className="text-sm" style={{ color: 'var(--faint)' }}>{busy ? tx('Generating…', 'Membuat…') : tx('Your icons will appear here.', 'Ikon Anda akan muncul di sini.')}</p></div>}
          {outs.length > 0 && groups.map(gr => (
            <div key={gr.g} className="tool-box">
              <p className="t-eyebrow">{gr.title} <span style={{ color: 'var(--faint)' }}>· {outs.filter(o => o.group === gr.g).length}</span></p>
              <p className="mt-1 text-sm" style={{ color: 'var(--faint)' }}>{gr.note}</p>
              <ul className="m-0 mt-4 flex list-none flex-wrap items-end gap-4 p-0">
                {outs.filter(o => o.group === gr.g).map(o => (
                  <li key={o.path}>
                    <a href={o.url} download={o.path.split('/').pop()} className="flex flex-col items-center gap-2" title={o.path}>
                      <span className="flex items-center justify-center rounded-md" style={{ width: 64, height: 64, backgroundImage: 'repeating-conic-gradient(rgba(128,128,128,.25) 0% 25%, transparent 0% 50%)', backgroundSize: '12px 12px' }}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={o.url} alt={o.path} style={{ width: Math.min(60, o.size), height: Math.min(60, o.size), imageRendering: o.size < 60 ? 'pixelated' : 'auto' }} />
                      </span>
                      <span className="tool-k">{o.size}px</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </ToolShell>
  )
}
