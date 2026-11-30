import { buildModel, type BillSnap } from '@/lib/billing'
import { canvasToPdf, canvasToPng, loadLogo, renderDocument, saveBlob, type Theme } from '@/lib/billing-render'

/** Draws a saved billing document (in the language and with the background pattern it was saved with) and downloads it. */
export async function downloadSnap(snap: BillSnap, type: 'pdf' | 'png'): Promise<void> {
  const theme: Theme = document.documentElement.dataset.theme === 'light' ? 'light' : 'dark'
  const logo = await loadLogo().catch(() => null)
  const cv = renderDocument(buildModel(snap), { theme, logo, scale: 2, pattern: snap.pattern })
  const base = `Torch-${snap.kind === 'invoice' ? 'Invoice' : 'Receipt'}-${snap.number.replace(/[^\w.-]+/g, '-')}`
  saveBlob(type === 'pdf' ? await canvasToPdf(cv) : await canvasToPng(cv), `${base}.${type}`)
}
