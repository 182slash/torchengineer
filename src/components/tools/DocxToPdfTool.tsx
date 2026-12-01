'use client'

import { useEffect, useRef, useState } from 'react'
import { Download, FileText, Printer } from 'lucide-react'
import { DropZone, ToolShell, baseName, download, fmtBytes, useTx } from './ui'

// DOCX -> PDF. Best result: when NEXT_PUBLIC_CONVERT_URL points to the convert-api service (LibreOffice, see convert-api/README.md) the file
// is converted there, giving real selectable text and the Word page layout. The file is deleted right after. If the service is not set up or
// is unreachable, everything below runs in the browser instead (nothing is uploaded).
// Browser mode: docx-preview lays the document out as pages; then either
//  (1) "Download PDF": each page is drawn to an image and packed into a PDF (looks like the page, text is not selectable), or
//  (2) "Print / Save as PDF": the browser prints the same pages, which keeps real selectable text.

const OPTS = { className: 'docx', inWrapper: true, ignoreWidth: false, ignoreHeight: false, breakPages: true, renderHeaders: true, renderFooters: true, renderFootnotes: true } as const

const CONVERT = (process.env.NEXT_PUBLIC_CONVERT_URL ?? '').replace(/\/$/, '')

export function DocxToPdfTool() {
  const tx = useTx()
  const [file, setFile] = useState<File | null>(null)
  const [pages, setPages] = useState(0)
  const [busy, setBusy] = useState<'' | 'open' | 'pdf'>('')
  const [progress, setProgress] = useState('')
  const [err, setErr] = useState('')
  const [exact, setExact] = useState<{ url: string; blob: Blob } | null>(null)
  const host = useRef<HTMLDivElement>(null)
  const buf = useRef<ArrayBuffer | null>(null)

  useEffect(() => () => { if (exact) URL.revokeObjectURL(exact.url) }, [exact])

  const open = async (files: File[]) => {
    const f = files[0]; if (!f) return
    setErr(''); setPages(0); setExact(null)
    if (!/\.docx$/i.test(f.name)) {
      return setErr(/\.doc$/i.test(f.name) ? tx('Old .doc files are not supported. Open it in Word and save as .docx first.', 'File .doc lama tidak didukung. Buka di Word dan simpan sebagai .docx dulu.') : tx('Please choose a .docx file.', 'Pilih file .docx.'))
    }
    setBusy('open'); setFile(f)
    try {
      buf.current = await f.arrayBuffer()
      if (CONVERT) {   // exact mode: LibreOffice on the convert-api service; any failure falls through to the browser converter below
        try {
          setProgress(tx('Converting…', 'Mengonversi…'))
          const r = await fetch(`${CONVERT}/convert`, { method: 'POST', body: buf.current, headers: { 'Content-Type': 'application/octet-stream' } })
          if (!r.ok) throw new Error(String(r.status))
          const blob = await r.blob()
          if (blob.type === 'application/pdf' && blob.size > 100) { setExact({ url: URL.createObjectURL(blob), blob }); return }
        } catch { /* fall back to the in-browser converter */ } finally { setProgress('') }
      }
      const { renderAsync } = await import('docx-preview')
      if (host.current) host.current.innerHTML = ''
      await renderAsync(buf.current, host.current!, host.current!, OPTS)
      setPages(host.current!.querySelectorAll('section.docx').length)
    } catch { setErr(tx('This file could not be read. Is it a valid, unprotected .docx?', 'File ini tidak bisa dibaca. Pastikan .docx yang valid dan tidak diberi password.')); setFile(null) }
    finally { setBusy('') }
  }

  const makePdf = async () => {
    const sections = Array.from(host.current?.querySelectorAll<HTMLElement>('section.docx') ?? [])
    if (!sections.length || !file) return
    setBusy('pdf'); setErr('')
    try {
      const [{ default: html2canvas }, { jsPDF }] = await Promise.all([import('html2canvas'), import('jspdf')])
      let pdf: InstanceType<typeof jsPDF> | null = null
      for (let i = 0; i < sections.length; i++) {
        setProgress(`${i + 1} / ${sections.length}`)
        const el = sections[i]
        const w = el.offsetWidth, h = el.offsetHeight
        const cv = await html2canvas(el, { scale: 2, backgroundColor: '#ffffff', useCORS: true, logging: false })
        const wp = w * 0.75, hp = h * 0.75   // CSS px -> PDF points
        const orient = wp > hp ? 'l' : 'p'
        if (!pdf) pdf = new jsPDF({ unit: 'pt', format: [wp, hp], orientation: orient, compress: true })
        else pdf.addPage([wp, hp], orient)
        pdf.addImage(cv.toDataURL('image/jpeg', 0.92), 'JPEG', 0, 0, wp, hp, undefined, 'FAST')
      }
      download(pdf!.output('blob'), `${baseName(file.name)}.pdf`)
    } catch { setErr(tx('Could not build the PDF. Try the print option instead.', 'PDF gagal dibuat. Coba opsi cetak.')) }
    finally { setBusy(''); setProgress('') }
  }

  const print = async () => {
    if (!buf.current) return
    const ifr = document.createElement('iframe')
    ifr.setAttribute('aria-hidden', 'true')
    ifr.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0'
    document.body.appendChild(ifr)
    const d = ifr.contentDocument!
    d.open(); d.write('<!doctype html><html><head><meta charset="utf-8"><title>' + (file ? baseName(file.name) : 'document') + '</title><style>@page{margin:0}html,body{margin:0;background:#fff}.docx-wrapper{background:none!important;padding:0!important}.docx-wrapper>section.docx{box-shadow:none!important;margin:0!important;break-after:page}</style></head><body></body></html>'); d.close()
    try {
      const { renderAsync } = await import('docx-preview')
      await renderAsync(buf.current, d.body, d.head, OPTS)
      await new Promise(r => setTimeout(r, 400))
      ifr.contentWindow?.focus(); ifr.contentWindow?.print()
    } catch { setErr(tx('Could not open the print view.', 'Tampilan cetak tidak bisa dibuka.')) }
    setTimeout(() => ifr.remove(), 60_000)
  }

  return (
    <ToolShell current="docx-to-pdf" note={CONVERT ? tx('Converted on our server, deleted right after. Falls back to your browser if offline.', 'Dikonversi di server kami, langsung dihapus. Beralih ke browser jika server tidak tersedia.') : undefined}>
      <DropZone accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document" onFiles={open}
        title={file ? file.name : tx('Drop a .docx file here or click to choose', 'Tarik file .docx ke sini atau klik untuk memilih')}
        hint={file ? `${fmtBytes(file.size)}${pages ? ` · ${pages} ${tx('page(s)', 'halaman')}` : ''}` : tx('Word documents only (.docx).', 'Hanya dokumen Word (.docx).')}>
        <FileText size={28} strokeWidth={1.4} />
      </DropZone>
      {busy === 'open' && <p className="t-eyebrow mt-4" role="status">{progress || tx('Reading document…', 'Membaca dokumen…')}</p>}
      {err && <p role="alert" className="mt-4 text-sm">↳ {err}</p>}

      {exact && file && (
        <div className="mt-5">
          <button type="button" className="btn btn-solid" onClick={() => download(exact.blob, `${baseName(file.name)}.pdf`)}><Download size={15} /> {tx('Download PDF', 'Unduh PDF')} · {fmtBytes(exact.blob.size)}</button>
          <p className="mt-3 max-w-3xl text-sm" style={{ color: 'var(--faint)' }}>{tx('Converted with the Word page layout, with selectable, searchable text. The file is deleted from the server right after conversion.', 'Dikonversi dengan tata letak halaman Word, dengan teks yang bisa dipilih dan dicari. File dihapus dari server segera setelah konversi.')}</p>
          <iframe title={tx('PDF preview', 'Pratinjau PDF')} src={exact.url} className="mt-5 w-full rounded-2xl border" style={{ borderColor: 'var(--line)', height: '80vh', background: '#e5e7eb' }} />
        </div>
      )}

      <div className="mt-5 flex flex-wrap items-center gap-3" style={{ display: pages && !exact ? undefined : 'none' }}>
        <button type="button" className="btn btn-solid" onClick={makePdf} disabled={busy !== ''}><Download size={15} /> {busy === 'pdf' ? `${tx('Building', 'Membuat')} ${progress}…` : tx('Download PDF', 'Unduh PDF')}</button>
        <button type="button" className="btn" onClick={print} disabled={busy !== ''}><Printer size={15} /> {tx('Print / Save as PDF (selectable text)', 'Cetak / Simpan sebagai PDF (teks bisa dipilih)')}</button>
      </div>
      {pages > 0 && !exact && <p className="mt-3 max-w-3xl text-sm" style={{ color: 'var(--faint)' }}>{tx('“Download PDF” keeps the exact look of each page but the text becomes part of the picture. For a PDF with selectable, searchable text, use the print option and choose “Save as PDF” as the printer. Fonts you do not have installed are replaced, so check the preview.', '“Unduh PDF” menjaga tampilan persis tiap halaman, tetapi teks menjadi bagian dari gambar. Untuk PDF dengan teks yang bisa dipilih dan dicari, gunakan opsi cetak lalu pilih “Simpan sebagai PDF”. Font yang tidak terpasang akan diganti, jadi periksa pratinjau.')}</p>}

      <div className="docx-host mt-6 overflow-auto rounded-2xl border" style={{ borderColor: 'var(--line)', background: '#e5e7eb', maxHeight: '80vh', display: pages && !exact ? undefined : 'none' }}>
        <div ref={host} />
      </div>
    </ToolShell>
  )
}
