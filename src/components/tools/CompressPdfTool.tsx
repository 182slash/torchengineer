'use client'

import { useState } from 'react'
import { Download, FileArchive } from 'lucide-react'
import { DropZone, Seg, ToolShell, baseName, download, fmtBytes, useTx } from './ui'
import { openPdf, renderPage } from './pdfjs'

// Compress PDF, in the browser. Three levels:
//  light    = rewrite the PDF structure (object streams, no metadata). Text stays selectable, the saving is usually small.
//  balanced = every page is redrawn as a JPEG at ~110 dpi (readable, big saving). Text becomes part of the picture.
//  strong   = ~80 dpi, lower quality (smallest file, good for scans and uploads with a size limit).
// If the result would be larger than the original, the original is kept and the tool says so.

type Level = 'light' | 'balanced' | 'strong'
const RASTER: Record<Exclude<Level, 'light'>, { scale: number; q: number }> = { balanced: { scale: 1.5, q: 0.7 }, strong: { scale: 1.1, q: 0.5 } }

export function CompressPdfTool() {
  const tx = useTx()
  const [file, setFile] = useState<File | null>(null)
  const [level, setLevel] = useState<Level>('balanced')
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState('')
  const [err, setErr] = useState('')
  const [res, setRes] = useState<{ blob: Blob; level: Level } | null>(null)

  const pick = (f: File[]) => {
    const x = f[0]; if (!x) return
    setRes(null); setErr('')
    if (!/\.pdf$/i.test(x.name) && x.type !== 'application/pdf') return setErr(tx('Please choose a PDF file.', 'Pilih file PDF.'))
    setFile(x)
  }

  const run = async () => {
    if (!file) return
    setBusy(true); setErr(''); setRes(null)
    try {
      const data = await file.arrayBuffer()
      const { PDFDocument } = await import('pdf-lib')
      let out: Uint8Array
      if (level === 'light') {
        const doc = await PDFDocument.load(data, { ignoreEncryption: false, updateMetadata: false })
        doc.setTitle(''); doc.setAuthor(''); doc.setSubject(''); doc.setKeywords([]); doc.setProducer(''); doc.setCreator('')
        out = await doc.save({ useObjectStreams: true })
      } else {
        const { scale, q } = RASTER[level]
        const pdf = await openPdf(data)
        const doc = await PDFDocument.create()
        for (let i = 1; i <= pdf.numPages; i++) {
          setProgress(`${i} / ${pdf.numPages}`)
          const page = await pdf.getPage(i)
          const base = page.getViewport({ scale: 1 })          // page size in PDF points
          const cv = await renderPage(page, scale)
          const jpg = await new Promise<Blob>((ok, no) => cv.toBlob(b => (b ? ok(b) : no(new Error('jpeg'))), 'image/jpeg', q))
          const img = await doc.embedJpg(new Uint8Array(await jpg.arrayBuffer()))
          doc.addPage([base.width, base.height]).drawImage(img, { x: 0, y: 0, width: base.width, height: base.height })
          cv.width = cv.height = 0
        }
        out = await doc.save({ useObjectStreams: true })
      }
      setRes({ blob: new Blob([out as BlobPart], { type: 'application/pdf' }), level })
    } catch (e) {
      const pw = (e as { name?: string; message?: string })
      setErr(pw?.name === 'PasswordException' || /encrypt/i.test(pw?.message ?? '')
        ? tx('This PDF is password protected. Remove the password first.', 'PDF ini diberi password. Hapus password terlebih dahulu.')
        : tx('This PDF could not be compressed. Is it a valid PDF?', 'PDF ini tidak bisa dikompres. Pastikan PDF yang valid.'))
    } finally { setBusy(false); setProgress('') }
  }

  const smaller = !!(res && file && res.blob.size < file.size * 0.99)
  const saved = res && file ? Math.round((1 - res.blob.size / file.size) * 100) : 0
  const opts: { v: Level; label: string }[] = [
    { v: 'light', label: tx('Light', 'Ringan') }, { v: 'balanced', label: tx('Balanced', 'Seimbang') }, { v: 'strong', label: tx('Strong', 'Kuat') },
  ]
  const info = {
    light: tx('Keeps selectable text and quality. The saving is usually small.', 'Teks tetap bisa dipilih dan kualitas terjaga. Penghematan biasanya kecil.'),
    balanced: tx('Pages become images at about 110 dpi. Good for email. Text is no longer selectable.', 'Halaman menjadi gambar sekitar 110 dpi. Cocok untuk email. Teks tidak lagi bisa dipilih.'),
    strong: tx('Smallest file at about 80 dpi. Good for scans and size-limited uploads. Text is no longer selectable.', 'File terkecil sekitar 80 dpi. Cocok untuk hasil scan dan unggahan dengan batas ukuran. Teks tidak lagi bisa dipilih.'),
  }[level]

  return (
    <ToolShell current="compress-pdf">
      <DropZone accept=".pdf,application/pdf" onFiles={pick}
        title={file ? file.name : tx('Drop a PDF here or click to choose', 'Tarik PDF ke sini atau klik untuk memilih')}
        hint={file ? fmtBytes(file.size) : tx('PDF files only.', 'Hanya file PDF.')}>
        <FileArchive size={28} strokeWidth={1.4} />
      </DropZone>
      {err && <p role="alert" className="mt-4 text-sm">↳ {err}</p>}

      {file && (
        <div className="mt-6">
          <Seg value={level} onChange={v => { setLevel(v); setRes(null) }} options={opts} label={tx('Compression level', 'Level kompresi')} />
          <p className="mt-3 max-w-3xl text-sm" style={{ color: 'var(--faint)' }}>{info}</p>
          <button type="button" className="btn btn-solid mt-5" onClick={run} disabled={busy}>
            <FileArchive size={15} /> {busy ? `${tx('Compressing', 'Mengompres')} ${progress}…` : tx('Compress PDF', 'Kompres PDF')}
          </button>
        </div>
      )}

      {res && file && (
        <div className="tool-box mt-6" role="status">
          <p className="t-eyebrow">{tx('Result', 'Hasil')}</p>
          <p className="mt-2 text-lg font-light">{fmtBytes(file.size)} → {fmtBytes(res.blob.size)}{smaller && <span> · {tx('saved', 'hemat')} {saved}%</span>}</p>
          {smaller ? (
            <button type="button" className="btn btn-solid mt-4" onClick={() => download(res.blob, `${baseName(file.name)}-compressed.pdf`)}><Download size={15} /> {tx('Download compressed PDF', 'Unduh PDF terkompres')}</button>
          ) : (
            <p className="mt-3 max-w-3xl text-sm" style={{ color: 'var(--faint)' }}>{tx('This level could not make the file smaller, so your original is the best version. Try a stronger level.', 'Level ini tidak bisa memperkecil file, jadi file asli sudah yang terbaik. Coba level yang lebih kuat.')}</p>
          )}
        </div>
      )}
    </ToolShell>
  )
}
