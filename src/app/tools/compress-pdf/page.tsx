import { CompressPdfTool } from '@/components/tools/CompressPdfTool'
import { pageMeta } from '@/lib/seo'

export const metadata = pageMeta({
  title: 'Free Compress PDF | Reduce PDF File Size Online',
  description: 'Make a PDF smaller for email and uploads. Choose a level and see the size before you download. Free, private, runs in your browser.',
  path: '/tools/compress-pdf/',
})

export default function Page() {
  return <CompressPdfTool />
}
