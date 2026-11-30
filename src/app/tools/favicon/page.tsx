import { FaviconTool } from '@/components/tools/FaviconTool'
import { pageMeta } from '@/lib/seo'

export const metadata = pageMeta({
  title: 'Favicon & App Icon Generator | Web, iOS, Android',
  description: 'Upload one image and download every favicon and app icon size for web, iOS and Android as a ZIP. Free, runs in your browser.',
  path: '/tools/favicon/',
})

export default function Page() {
  return <FaviconTool />
}
