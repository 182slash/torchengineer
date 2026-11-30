'use client'

import { useState } from 'react'
import { Download, FileType2 } from 'lucide-react'
import { DropZone, Seg, ToolShell, baseName, download, fmtBytes, useTx } from './ui'
import { openPdf, renderPage } from './pdfjs'

// PDF -> Word (.docx), in the browser. pdf.js reads the text with its position; we rebuild lines and paragraphs and write a .docx with the `docx` library.
// A PDF has no real paragraphs, so this is a best-effort reconstruction: good for text documents, approximate for tables and multi-column layouts.
// "Page images" mode puts each page into Word as a picture (exact look, not editable) and works for scanned PDFs.

type Mode = 'text' | 'image'
type Item = { str: string; x: number; y: number; w: number; size: number }
type Line = { y: number; x0: number; size: number; text: string; gaps: boolean }

const median = (a: number[]) => { if (!a.length) return 11; const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)] }

function toLines(items: Item[]): Line[] {
  const rows: Item[][] = []
  for (const it of [...items].sort((a, b) => b.y - a.y || a.x - b.x)) {
    const row = rows.find(r => Math.abs(r[0].y - it.y) <= Math.max(2, it.size * 0.4))
    if (row) row.push(it); else rows.push([it])
  }
  return rows.map(r => {
    r.sort((a, b) => a.x - b.x)
    let text = '', gaps = false, prev: Item | null = null
    for (const it of r) {
      // pdf.js emits a whitespace item as wide as the gap between columns: a wide one is a tab, a narrow one a space
      if (!it.str.trim()) { if (it.w > it.size * 2.5) { text += '\t'; gaps = true } else if (!text.endsWith(' ')) text += ' '; prev = it; continue }
      if (prev) {
        const gap = it.x - (prev.x + prev.w)
        if (gap > it.size * 2.5) { text += '\t'; gaps = true }
        else if (gap > it.size * 0.18 && !text.endsWith(' ') && !it.str.startsWith(' ')) text += ' '
      }
      text += it.str; prev = it
    }
    return { y: r[0].y, x0: r[0].x, size: median(r.map(i => i.size)), text: text.replace(/[ ]{2,}/g, ' ').trimEnd(), gaps }
  }).filter(l => l.text.trim())
}

type Para = { text: string; size: number; indent: number; heading: boolean }
function toParas(lines: Line[], body: number, left: number): Para[] {
  const out: Para[] = []
  const longest = Math.max(1, ...lines.map(l => l.text.length))
  let prev: Line | null = null
  for (const l of lines) {
    const heading = l.size >= body * 1.25
    // a wrapped line continues the paragraph above when the spacing is single, the size matches and the line above ran (almost) full width
    const cont = !!prev && !heading && !l.gaps && !prev.gaps && Math.abs(l.size - prev.size) < 1 && prev.y - l.y < Math.max(l.size, prev.size) * 1.7
      && Math.abs(l.x0 - prev.x0) < body * 1.5 && prev.text.length > longest * 0.72 && !/^(\u2022|[-\u2013*]|\d+[.)])\s/.test(l.text)
    if (cont && out.length) out[out.length - 1].text += (out[out.length - 1].text.endsWith('-') ? '' : ' ') + l.text
    else out.push({ text: l.text, size: l.size, indent: Math.max(0, l.x0 - left), heading })
    prev = l
  }
  return out
}

export function PdfToWordTool() {
  const tx = useTx()
  const [file, setFile] = useState<File | null>(null)
  const [mode, setMode] = useState<Mode>('text')
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState('')
  const [err, setErr] = useState('')
  const [note, setNote] = useState('')

  const pick = (files: File[]) => { setFile(files[0] ?? null); setErr(''); setNote('') }

  const convert = async () => {
    if (!file) return
    setBusy(true); setErr(''); setNote('')
    try {
      const pdf = await openPdf(await file.arrayBuffer())
      const docx = await import('docx')
      const { Document, Packer, Paragraph, TextRun, ImageRun, Tab } = docx
      const sections: any[] = []
      let textChars = 0
      for (let n = 1; n <= pdf.numPages; n++) {
        setProgress(`${n} / ${pdf.numPages}`)
        const page = await pdf.getPage(n)
        const vp = page.getViewport({ scale: 1 })
        const pw = Math.round(vp.width * 20), ph = Math.round(vp.height * 20)   // points -> twips
        if (mode === 'image') {
          const cv = await renderPage(page, 2)
          const blob: Blob = await new Promise(r => cv.toBlob(b => r(b!), 'image/jpeg', 0.9))
          const data = new Uint8Array(await blob.arrayBuffer())
          sections.push({
            properties: { page: { size: { width: pw, height: ph }, margin: { top: 0, right: 0, bottom: 0, left: 0 } } },
            children: [new Paragraph({ spacing: { before: 0, after: 0 }, children: [new ImageRun({ type: 'jpg', data, transformation: { width: Math.round(vp.width * 96 / 72), height: Math.round(vp.height * 96 / 72) } })] })],
          })
          continue
        }
        const tc = await page.getTextContent()
        const items: Item[] = tc.items.filter((i: any) => typeof i.str === 'string' && i.str.length > 0).map((i: any) => ({ str: i.str, x: i.transform[4], y: i.transform[5], w: i.width, size: Math.hypot(i.transform[0], i.transform[1]) || 11 }))
        const lines = toLines(items)
        textChars += lines.reduce((a, l) => a + l.text.length, 0)
        const body = median(items.map(i => i.size))
        const left = Math.min(...lines.map(l => l.x0), vp.width)
        const margin = Math.round(Math.max(36, Math.min(left, 100)) * 20)
        const paras = toParas(lines, body, left)
        sections.push({
          properties: { page: { size: { width: pw, height: ph }, margin: { top: margin, right: margin, bottom: margin, left: margin } } },
          children: paras.length ? paras.map(p => new Paragraph({
            spacing: { after: Math.round(p.size * 10), line: 264 },
            indent: p.indent > 8 ? { left: Math.round(p.indent * 20) } : undefined,
            children: p.text.split('\t').map((part, i) => new TextRun({ children: i ? [new Tab(), part] : [part], size: Math.round(p.size * 2), bold: p.heading })),
          })) : [new Paragraph({ children: [new TextRun('')] })],
        })
      }
      if (mode === 'text' && textChars < 20) {
        setNote(tx('No readable text was found. This PDF is probably scanned. Switch to “Page images” to convert it.', 'Tidak ada teks yang bisa dibaca. PDF ini kemungkinan hasil scan. Ganti ke “Gambar halaman” untuk mengonversinya.'))
      }
      const doc = new Document({ creator: 'Torch Engineer', title: baseName(file.name), sections })
      download(await Packer.toBlob(doc), `${baseName(file.name)}.docx`)
    } catch (e: any) {
      setErr(e?.name === 'PasswordException' ? tx('This PDF is password protected. Remove the password first.', 'PDF ini diberi password. Hapus password terlebih dahulu.') : tx('This PDF could not be converted. It may be damaged.', 'PDF ini tidak bisa dikonversi. Mungkin rusak.'))
    } finally { setBusy(false); setProgress('') }
  }

  return (
    <ToolShell current="pdf-to-word">
      <DropZone accept="application/pdf,.pdf" onFiles={pick}
        title={file ? file.name : tx('Drop a PDF here or click to choose', 'Tarik PDF ke sini atau klik untuk memilih')}
        hint={file ? fmtBytes(file.size) : tx('Text-based PDFs convert best.', 'PDF berbasis teks hasilnya paling baik.')}>
        <FileType2 size={28} strokeWidth={1.4} />
      </DropZone>
      <div className="tool-box mt-5 space-y-5">
        <div>
          <p className="t-eyebrow mb-2">{tx('Conversion', 'Konversi')}</p>
          <Seg value={mode} onChange={setMode} options={[{ v: 'text', label: tx('Editable text', 'Teks bisa diedit') }, { v: 'image', label: tx('Page images', 'Gambar halaman') }]} />
          <p className="mt-3 max-w-3xl text-sm" style={{ color: 'var(--faint)' }}>
            {mode === 'text'
              ? tx('Rebuilds the text as Word paragraphs. Pictures, shapes and exact layout are not carried over, and tables come out as tab-spaced lines.', 'Membangun ulang teks sebagai paragraf Word. Gambar, bentuk dan tata letak persis tidak ikut, dan tabel menjadi baris dengan tab.')
              : tx('Each page becomes a picture inside a .docx. It looks exactly like the PDF, but the text cannot be edited. Use it for scans.', 'Setiap halaman menjadi gambar di dalam .docx. Tampilannya sama persis dengan PDF, tetapi teks tidak bisa diedit. Gunakan untuk hasil scan.')}
          </p>
        </div>
        <button type="button" className="btn btn-solid" disabled={!file || busy} onClick={convert}>
          <Download size={15} /> {busy ? `${tx('Converting', 'Mengonversi')} ${progress}…` : tx('Convert to Word', 'Konversi ke Word')}
        </button>
        {note && <p role="status" className="text-sm">↳ {note}</p>}
        {err && <p role="alert" className="text-sm">↳ {err}</p>}
      </div>
    </ToolShell>
  )
}
