'use client'

import { useEffect, useMemo, useState } from 'react'
import qrcode from 'qrcode-generator'
import { Download, ImagePlus, X } from 'lucide-react'
import { CopyBtn, Label, Seg, ToolShell, download, useTx } from './ui'

type Kind = 'url' | 'wifi' | 'wa' | 'vcard'

/* ── payload builders ─────────────────────────────────────── */
const wifiEsc = (s: string) => s.replace(/([\;,:"])/g, '\\$1')
const vEsc = (s: string) => s.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([;,])/g, '\\$1')

function waNumber(cc: string, num: string) {
  const c = cc.replace(/\D/g, ''), n = num.replace(/\D/g, '')
  if (!n) return ''
  if (n.startsWith('00')) return n.slice(2)
  if (n.startsWith('0')) return c + n.slice(1)
  return n.startsWith(c) && n.length > 10 ? n : c + n
}

/* ── QR → SVG ─────────────────────────────────────────────── */
type Logo = { src: string; w: number; h: number }
function buildSvg(data: string, o: { fg: string; bg: string; margin: number; logo: Logo | null; logoPct: number }): string {
  qrcode.stringToBytes = (t: string) => Array.from(new TextEncoder().encode(t))   // UTF-8, so accents and emoji scan correctly
  const qr = qrcode(0, o.logo ? 'H' : 'M')
  qr.addData(data, 'Byte'); qr.make()
  const n = qr.getModuleCount(), m = o.margin, size = n + m * 2
  let d = ''
  for (let r = 0; r < n; r++) {
    let c = 0
    while (c < n) {
      if (!qr.isDark(r, c)) { c++; continue }
      const s = c
      while (c < n && qr.isDark(r, c)) c++
      d += `M${s + m} ${r + m}h${c - s}v1h-${c - s}z`
    }
  }
  let logo = ''
  if (o.logo) {
    const box = n * (o.logoPct / 100), pad = Math.max(0.6, box * 0.08)
    const ratio = o.logo.w / o.logo.h
    const lw = ratio >= 1 ? box : box * ratio, lh = ratio >= 1 ? box / ratio : box
    const cx = size / 2, cy = size / 2
    logo = `<rect x="${(cx - lw / 2 - pad).toFixed(2)}" y="${(cy - lh / 2 - pad).toFixed(2)}" width="${(lw + pad * 2).toFixed(2)}" height="${(lh + pad * 2).toFixed(2)}" rx="${(pad * 1.2).toFixed(2)}" fill="${o.bg}"/>` +
      `<image xlink:href="${o.logo.src}" x="${(cx - lw / 2).toFixed(2)}" y="${(cy - lh / 2).toFixed(2)}" width="${lw.toFixed(2)}" height="${lh.toFixed(2)}" preserveAspectRatio="xMidYMid meet"/>`
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ${size} ${size}" width="${size * 10}" height="${size * 10}" shape-rendering="crispEdges"><rect width="${size}" height="${size}" fill="${o.bg}"/><path d="${d}" fill="${o.fg}"/>${logo}</svg>`
}

function loadLogo(file: File): Promise<Logo> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      const max = 300, k = Math.min(1, max / Math.max(img.naturalWidth || max, img.naturalHeight || max))
      const w = Math.round((img.naturalWidth || max) * k), h = Math.round((img.naturalHeight || max) * k)
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h
      cv.getContext('2d')!.drawImage(img, 0, 0, w, h)
      URL.revokeObjectURL(url)
      resolve({ src: cv.toDataURL('image/png'), w, h })
    }
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('img')) }
    img.src = url
  })
}

function svgToPng(svg: string, px: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => {
      const cv = document.createElement('canvas'); cv.width = px; cv.height = px
      const ctx = cv.getContext('2d')!
      ctx.imageSmoothingEnabled = false
      ctx.drawImage(img, 0, 0, px, px)
      cv.toBlob(b => (b ? resolve(b) : reject(new Error('png'))), 'image/png')
    }
    img.onerror = () => reject(new Error('svg'))
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
  })
}

export function QrTool() {
  const tx = useTx()
  const [kind, setKind] = useState<Kind>('url')
  // url
  const [url, setUrl] = useState('https://www.torchengineer.com')
  // wifi
  const [ssid, setSsid] = useState(''); const [wpass, setWpass] = useState('')
  const [wsec, setWsec] = useState<'WPA' | 'WEP' | 'nopass'>('WPA'); const [hidden, setHidden] = useState(false)
  // whatsapp
  const [cc, setCc] = useState('62'); const [phone, setPhone] = useState(''); const [wmsg, setWmsg] = useState('')
  // vcard
  const [v, setV] = useState({ first: '', last: '', org: '', title: '', tel: '', email: '', web: '', street: '', city: '', country: '' })
  const setVf = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement>) => setV(p => ({ ...p, [k]: e.target.value }))
  // look
  const [fg, setFg] = useState('#000000'); const [bg, setBg] = useState('#ffffff')
  const [margin, setMargin] = useState(2)
  const [logo, setLogo] = useState<Logo | null>(null); const [logoPct, setLogoPct] = useState(22)
  const [logoErr, setLogoErr] = useState('')

  const payload = useMemo(() => {
    switch (kind) {
      case 'url': return url.trim()
      case 'wifi': return ssid ? `WIFI:T:${wsec};S:${wifiEsc(ssid)};${wsec === 'nopass' ? '' : `P:${wifiEsc(wpass)};`}${hidden ? 'H:true;' : ''};` : ''
      case 'wa': {
        const n = waNumber(cc, phone)
        return n ? `https://wa.me/${n}${wmsg.trim() ? `?text=${encodeURIComponent(wmsg.trim())}` : ''}` : ''
      }
      case 'vcard': {
        if (!v.first && !v.last && !v.org) return ''
        const L = ['BEGIN:VCARD', 'VERSION:3.0', `N:${vEsc(v.last)};${vEsc(v.first)};;;`, `FN:${vEsc([v.first, v.last].filter(Boolean).join(' ') || v.org)}`]
        if (v.org) L.push(`ORG:${vEsc(v.org)}`)
        if (v.title) L.push(`TITLE:${vEsc(v.title)}`)
        if (v.tel) L.push(`TEL;TYPE=CELL:${v.tel.replace(/[^\d+]/g, '')}`)
        if (v.email) L.push(`EMAIL:${v.email.trim()}`)
        if (v.web) L.push(`URL:${v.web.trim()}`)
        if (v.street || v.city || v.country) L.push(`ADR;TYPE=WORK:;;${vEsc(v.street)};${vEsc(v.city)};;;${vEsc(v.country)}`)
        L.push('END:VCARD')
        return L.join('\n')
      }
    }
  }, [kind, url, ssid, wpass, wsec, hidden, cc, phone, wmsg, v])

  const { svg, tooBig } = useMemo(() => {
    if (!payload) return { svg: '', tooBig: false }
    try { return { svg: buildSvg(payload, { fg, bg, margin, logo, logoPct }), tooBig: false } } catch { return { svg: '', tooBig: true } }
  }, [payload, fg, bg, margin, logo, logoPct])

  const [preview, setPreview] = useState('')
  useEffect(() => { setPreview(svg ? 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg) : '') }, [svg])

  const pickLogo = async (f?: File) => {
    if (!f) return
    setLogoErr('')
    try { setLogo(await loadLogo(f)) } catch { setLogoErr(tx('That file could not be read as an image.', 'File tersebut tidak bisa dibaca sebagai gambar.')) }
  }
  const slug = kind === 'url' ? 'link' : kind
  const dlPng = async () => { try { download(await svgToPng(svg, 1024), `qr-${slug}.png`) } catch { /* ignore */ } }

  return (
    <ToolShell current="qr">
      <Seg<Kind> value={kind} onChange={setKind} label={tx('QR type', 'Jenis QR')} options={[
        { v: 'url', label: tx('URL / Text', 'URL / Teks') }, { v: 'wifi', label: 'WiFi' }, { v: 'wa', label: 'WhatsApp' }, { v: 'vcard', label: 'vCard' },
      ]} />
      <div className="mt-5 grid gap-6 lg:grid-cols-[1.15fr_1fr]">
        {/* inputs */}
        <div className="space-y-6">
          <div className="tool-box space-y-5">
            {kind === 'url' && <div><Label htmlFor="q-url">{tx('Link or text', 'Tautan atau teks')}</Label><textarea id="q-url" className="tool-area" rows={3} value={url} onChange={e => setUrl(e.target.value)} placeholder="https://" /></div>}
            {kind === 'wifi' && <>
              <div><Label htmlFor="q-ssid">{tx('Network name (SSID)', 'Nama jaringan (SSID)')}</Label><input id="q-ssid" className="field" value={ssid} onChange={e => setSsid(e.target.value)} /></div>
              <div><Label>{tx('Security', 'Keamanan')}</Label><Seg value={wsec} onChange={setWsec} options={[{ v: 'WPA', label: 'WPA/WPA2/WPA3' }, { v: 'WEP', label: 'WEP' }, { v: 'nopass', label: tx('None', 'Tanpa') }]} /></div>
              {wsec !== 'nopass' && <div><Label htmlFor="q-wpw">Password</Label><input id="q-wpw" className="field" value={wpass} onChange={e => setWpass(e.target.value)} autoComplete="off" /></div>}
              <label className="tool-k flex cursor-pointer items-center gap-2"><input type="checkbox" checked={hidden} onChange={e => setHidden(e.target.checked)} style={{ accentColor: 'var(--fg)' }} /> {tx('Hidden network', 'Jaringan tersembunyi')}</label>
            </>}
            {kind === 'wa' && <>
              <div className="grid grid-cols-[88px_1fr] gap-4">
                <div><Label htmlFor="q-cc">{tx('Country', 'Negara')}</Label><input id="q-cc" className="field" inputMode="numeric" value={cc} onChange={e => setCc(e.target.value)} aria-label={tx('Country code', 'Kode negara')} /></div>
                <div><Label htmlFor="q-ph">{tx('Phone number', 'Nomor telepon')}</Label><input id="q-ph" className="field" inputMode="tel" value={phone} onChange={e => setPhone(e.target.value)} placeholder="0812 3456 7890" /></div>
              </div>
              <div><Label htmlFor="q-wm">{tx('Pre-filled message (optional)', 'Pesan awal (opsional)')}</Label><textarea id="q-wm" className="tool-area" rows={3} value={wmsg} onChange={e => setWmsg(e.target.value)} /></div>
              <p className="text-sm" style={{ color: 'var(--faint)' }}>{tx('A leading 0 is replaced with the country code. Opens a chat on wa.me.', 'Angka 0 di depan diganti kode negara. Membuka chat lewat wa.me.')}</p>
            </>}
            {kind === 'vcard' && <>
              <div className="grid gap-4 sm:grid-cols-2">
                <div><Label htmlFor="v-f">{tx('First name', 'Nama depan')}</Label><input id="v-f" className="field" value={v.first} onChange={setVf('first')} /></div>
                <div><Label htmlFor="v-l">{tx('Last name', 'Nama belakang')}</Label><input id="v-l" className="field" value={v.last} onChange={setVf('last')} /></div>
                <div><Label htmlFor="v-o">{tx('Company', 'Perusahaan')}</Label><input id="v-o" className="field" value={v.org} onChange={setVf('org')} /></div>
                <div><Label htmlFor="v-t">{tx('Job title', 'Jabatan')}</Label><input id="v-t" className="field" value={v.title} onChange={setVf('title')} /></div>
                <div><Label htmlFor="v-p">{tx('Mobile', 'Ponsel')}</Label><input id="v-p" className="field" inputMode="tel" value={v.tel} onChange={setVf('tel')} placeholder="+62…" /></div>
                <div><Label htmlFor="v-e">Email</Label><input id="v-e" className="field" type="email" value={v.email} onChange={setVf('email')} /></div>
                <div className="sm:col-span-2"><Label htmlFor="v-w">Website</Label><input id="v-w" className="field" value={v.web} onChange={setVf('web')} placeholder="https://" /></div>
                <div className="sm:col-span-2"><Label htmlFor="v-s">{tx('Street', 'Alamat')}</Label><input id="v-s" className="field" value={v.street} onChange={setVf('street')} /></div>
                <div><Label htmlFor="v-c">{tx('City', 'Kota')}</Label><input id="v-c" className="field" value={v.city} onChange={setVf('city')} /></div>
                <div><Label htmlFor="v-n">{tx('Country', 'Negara')}</Label><input id="v-n" className="field" value={v.country} onChange={setVf('country')} /></div>
              </div>
            </>}
          </div>

          {/* style */}
          <div className="tool-box space-y-5">
            <p className="t-eyebrow">{tx('Style', 'Tampilan')}</p>
            <div className="grid gap-5 sm:grid-cols-3">
              <div><Label htmlFor="q-fg">{tx('QR colour', 'Warna QR')}</Label><input id="q-fg" type="color" value={fg} onChange={e => setFg(e.target.value)} className="h-10 w-full cursor-pointer rounded-lg border bg-transparent" style={{ borderColor: 'var(--line-strong)' }} /></div>
              <div><Label htmlFor="q-bg">{tx('Background', 'Latar')}</Label><input id="q-bg" type="color" value={bg} onChange={e => setBg(e.target.value)} className="h-10 w-full cursor-pointer rounded-lg border bg-transparent" style={{ borderColor: 'var(--line-strong)' }} /></div>
              <div><Label htmlFor="q-m">{tx('Margin', 'Margin')} · {margin}</Label><input id="q-m" type="range" min={0} max={6} value={margin} onChange={e => setMargin(+e.target.value)} className="tool-range mt-3" /></div>
            </div>
            <div>
              <Label>{tx('Logo in the middle', 'Logo di tengah')}</Label>
              <div className="flex flex-wrap items-center gap-3">
                <label className="btn tool-sm cursor-pointer"><ImagePlus size={14} /> {logo ? tx('Change logo', 'Ganti logo') : tx('Upload logo', 'Unggah logo')}
                  <input type="file" accept="image/*" className="sr-only" onChange={e => { pickLogo(e.target.files?.[0]); e.target.value = '' }} /></label>
                {logo && <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={logo.src} alt="" width={36} height={36} style={{ height: 36, width: 'auto', maxWidth: 80, objectFit: 'contain', border: '1px solid var(--line)', borderRadius: 8, background: '#fff', padding: 2 }} />
                  <button type="button" className="btn tool-sm" onClick={() => setLogo(null)}><X size={14} /> {tx('Remove', 'Hapus')}</button>
                </>}
              </div>
              {logoErr && <p role="alert" className="mt-2 text-sm">↳ {logoErr}</p>}
              {logo && <div className="mt-4"><Label htmlFor="q-ls">{tx('Logo size', 'Ukuran logo')} · {logoPct}%</Label><input id="q-ls" type="range" min={10} max={30} value={logoPct} onChange={e => setLogoPct(+e.target.value)} className="tool-range" />
                <p className="mt-1 text-sm" style={{ color: 'var(--faint)' }}>{tx('Error correction is raised to the highest level (H) so the code still scans. Keep the logo at 25% or less and test with your phone.', 'Koreksi kesalahan dinaikkan ke level tertinggi (H) agar kode tetap terbaca. Jaga logo maksimal 25% dan uji dengan ponsel Anda.')}</p></div>}
            </div>
          </div>
        </div>

        {/* preview */}
        <div className="tool-box h-fit lg:sticky lg:top-8">
          <div className="mx-auto flex aspect-square w-full max-w-[340px] items-center justify-center overflow-hidden rounded-xl" style={{ background: bg }}>
            {preview
              // eslint-disable-next-line @next/next/no-img-element
              ? <img src={preview} alt={tx('Generated QR code', 'QR code yang dibuat')} className="h-full w-full" style={{ imageRendering: 'pixelated' }} />
              : <p className="px-6 text-center text-sm" style={{ color: '#666' }}>{tooBig ? tx('Too much data for one QR code.', 'Data terlalu banyak untuk satu QR code.') : tx('Fill in the form to see your QR code.', 'Isi formulir untuk melihat QR code Anda.')}</p>}
          </div>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <button type="button" className="btn btn-solid tool-sm" disabled={!svg} onClick={() => download(new Blob([svg], { type: 'image/svg+xml' }), `qr-${slug}.svg`)}><Download size={14} /> SVG</button>
            <button type="button" className="btn tool-sm" disabled={!svg} onClick={dlPng}><Download size={14} /> PNG</button>
            <CopyBtn text={payload} label={tx('Copy data', 'Salin data')} />
          </div>
        </div>
      </div>
    </ToolShell>
  )
}
