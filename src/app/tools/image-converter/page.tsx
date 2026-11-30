import { ImageConvertTool } from '@/components/tools/ImageConvertTool'
import { pageMeta } from '@/lib/seo'

export const metadata = pageMeta({
  title: 'Free Image Converter | JPG, JPEG, PNG, WebP, BMP, ICO, SVG',
  description: 'Convert images between JPG, JPEG, PNG, WebP, BMP, ICO and SVG in both directions, one file or many at once. Free, runs in your browser.',
  path: '/tools/image-converter/',
})

export default function Page() {
  return <ImageConvertTool />
}
