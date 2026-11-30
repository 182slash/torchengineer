/** pdf.js (v3, Apache-2.0) is served from /vendor/pdfjs/ and loaded on demand, so it never weighs on the pages that do not need it. */
type PdfJs = any
let loading: Promise<PdfJs> | null = null

export function loadPdfJs(): Promise<PdfJs> {
  if (loading) return loading
  loading = new Promise((resolve, reject) => {
    const w = window as any
    if (w.pdfjsLib) { w.pdfjsLib.GlobalWorkerOptions.workerSrc = '/vendor/pdfjs/pdf.worker.min.js'; return resolve(w.pdfjsLib) }
    const s = document.createElement('script')
    s.src = '/vendor/pdfjs/pdf.min.js'; s.async = true
    s.onload = () => { w.pdfjsLib.GlobalWorkerOptions.workerSrc = '/vendor/pdfjs/pdf.worker.min.js'; resolve(w.pdfjsLib) }
    s.onerror = () => { loading = null; reject(new Error('pdfjs')) }
    document.head.appendChild(s)
  })
  return loading
}

/** Open a PDF from bytes. Throws {name:'PasswordException'} for protected files. */
export async function openPdf(data: ArrayBuffer): Promise<any> {
  const lib = await loadPdfJs()
  return lib.getDocument({ data: new Uint8Array(data.slice(0)) }).promise
}

export async function renderPage(page: any, scale: number): Promise<HTMLCanvasElement> {
  const vp = page.getViewport({ scale })
  const cv = document.createElement('canvas')
  cv.width = Math.ceil(vp.width); cv.height = Math.ceil(vp.height)
  const ctx = cv.getContext('2d')!
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height)
  await page.render({ canvasContext: ctx, viewport: vp }).promise
  return cv
}
