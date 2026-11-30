import { PdfToWordTool } from '@/components/tools/PdfToWordTool'
import { pageMeta } from '@/lib/seo'

export const metadata = pageMeta({
  title: 'Free PDF to Word Converter | PDF to DOCX Online',
  description: 'Convert a PDF into an editable Word document (.docx) or page images, in your browser. Free, no upload, no sign-up.',
  path: '/tools/pdf-to-word/',
})

export default function Page() {
  return <PdfToWordTool />
}
