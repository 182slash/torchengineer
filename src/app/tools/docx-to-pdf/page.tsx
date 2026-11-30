import { DocxToPdfTool } from '@/components/tools/DocxToPdfTool'
import { pageMeta } from '@/lib/seo'

export const metadata = pageMeta({
  title: 'Free DOCX to PDF Converter | Word to PDF Online',
  description: 'Convert a Word document (.docx) to PDF in your browser. Free, no sign-up, and your file is never uploaded.',
  path: '/tools/docx-to-pdf/',
})

export default function Page() {
  return <DocxToPdfTool />
}
