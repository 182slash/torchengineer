import { WatermarkTool } from '@/components/tools/WatermarkTool'
import { pageMeta } from '@/lib/seo'

export const metadata = pageMeta({
  title: 'Free Watermark Tool | Watermark Image and PDF Online',
  description: 'Add a text or logo watermark to images and PDFs. Choose position, tiling, opacity and rotation. Free, private, runs in your browser.',
  path: '/tools/watermark/',
})

export default function Page() {
  return <WatermarkTool />
}
