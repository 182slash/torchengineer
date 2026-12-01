'use client'
// Where the list of free tools comes from. torch-main: the tools live in torch-content, so the list is fetched at run time
// from /tools/index.json (served by torch-content). A small static copy below is shown first and used if the fetch fails,
// so the home page never changes shape. A new tool added in torch-content shows up here with no deploy of torch-main.
// (torch-content has a different copy of this file. See SHARED-CODE.md.)
import { useEffect, useState } from 'react'
import { AppWindow, Dices, FileArchive, FileOutput, FileType2, Hash, Network, QrCode, Replace, Stamp, type LucideIcon } from 'lucide-react'

type Text = { name: string; short: string; desc: string }
export type ToolItem = { slug: string; path: string; Icon?: LucideIcon; svg?: string; en: Text; id: Text }

const FALLBACK: ToolItem[] = [
  { slug: 'hash', path: '/tools/hash/', Icon: Hash, en: { name: 'Hash & Encryption Playground', short: 'Hash & Encrypt', desc: '' }, id: { name: 'Hash & Enkripsi Playground', short: 'Hash & Enkripsi', desc: '' } },
  { slug: 'qr', path: '/tools/qr/', Icon: QrCode, en: { name: 'QR Code Generator', short: 'QR Code', desc: '' }, id: { name: 'Pembuat QR Code', short: 'QR Code', desc: '' } },
  { slug: 'subnet', path: '/tools/subnet/', Icon: Network, en: { name: 'Subnet Calculator', short: 'Subnet', desc: '' }, id: { name: 'Kalkulator Subnet', short: 'Subnet', desc: '' } },
  { slug: 'favicon', path: '/tools/favicon/', Icon: AppWindow, en: { name: 'Favicon & App Icon Generator', short: 'Favicon', desc: '' }, id: { name: 'Pembuat Favicon & Ikon Aplikasi', short: 'Favicon', desc: '' } },
  { slug: 'docx-to-pdf', path: '/tools/docx-to-pdf/', Icon: FileOutput, en: { name: 'DOCX to PDF Converter', short: 'DOCX → PDF', desc: '' }, id: { name: 'Konverter DOCX ke PDF', short: 'DOCX → PDF', desc: '' } },
  { slug: 'pdf-to-word', path: '/tools/pdf-to-word/', Icon: FileType2, en: { name: 'PDF to Word Converter', short: 'PDF → Word', desc: '' }, id: { name: 'Konverter PDF ke Word', short: 'PDF → Word', desc: '' } },
  { slug: 'image-converter', path: '/tools/image-converter/', Icon: Replace, en: { name: 'Image Format Converter', short: 'Image Convert', desc: '' }, id: { name: 'Konverter Format Gambar', short: 'Konversi Gambar', desc: '' } },
  { slug: 'watermark', path: '/tools/watermark/', Icon: Stamp, en: { name: 'Watermark Image & PDF', short: 'Watermark', desc: '' }, id: { name: 'Watermark Gambar & PDF', short: 'Watermark', desc: '' } },
  { slug: 'compress-pdf', path: '/tools/compress-pdf/', Icon: FileArchive, en: { name: 'Compress PDF', short: 'Compress PDF', desc: '' }, id: { name: 'Kompres PDF', short: 'Kompres PDF', desc: '' } },
  { slug: 'dice', path: '/tools/dice/', Icon: Dices, en: { name: 'Toss the Dice & Random Name Picker', short: 'Dice & Picker', desc: '' }, id: { name: 'Lempar Dadu & Pengundi Nama', short: 'Dadu & Undian', desc: '' } },
]
const ICONS: Record<string, LucideIcon> = { Hash, QrCode, Network, AppWindow, FileOutput, FileType2, Replace, Stamp, Dices, FileArchive }

const okText = (t: unknown): t is Text => !!t && typeof t === 'object' && typeof (t as Text).name === 'string' && typeof (t as Text).short === 'string'
function parse(json: unknown): ToolItem[] | null {
  const list = (json as { tools?: unknown })?.tools
  if (!Array.isArray(list) || !list.length) return null
  const out: ToolItem[] = []
  for (const x of list as Record<string, unknown>[]) {
    if (typeof x?.slug !== 'string' || typeof x?.path !== 'string' || !x.path.startsWith('/') || !okText(x.en) || !okText(x.id)) return null
    const Icon = typeof x.icon === 'string' ? ICONS[x.icon] : undefined
    out.push({ slug: x.slug, path: x.path, en: x.en as Text, id: x.id as Text, ...(Icon ? { Icon } : { svg: typeof x.svg === 'string' ? x.svg : '' }) })
  }
  return out
}
const sig = (l: ToolItem[]) => l.map(t => `${t.slug}|${t.path}|${t.en.short}|${t.id.short}|${t.en.name}|${t.id.name}|${t.svg ?? ''}`).join('\n')

let live: ToolItem[] | null = null
let pending: Promise<ToolItem[] | null> | null = null
function load() {
  if (!pending) pending = fetch('/tools/index.json').then(r => (r.ok ? r.json() : null)).then(parse).then(l => (live = l)).catch(() => null)
  return pending
}

/** Static list on the first render (same as the server HTML), the live list once /tools/index.json has loaded (only if it differs). */
export function useToolList(): ToolItem[] {
  const [list, setList] = useState<ToolItem[]>(live ?? FALLBACK)
  useEffect(() => {
    let on = true
    load().then(l => { if (on && l && sig(l) !== sig(FALLBACK)) setList(l) })
    return () => { on = false }
  }, [])
  return list
}
