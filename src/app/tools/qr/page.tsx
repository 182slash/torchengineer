import { QrTool } from '@/components/tools/QrTool'
import { pageMeta } from '@/lib/seo'

export const metadata = pageMeta({
  title: 'Free QR Code Generator | URL, WiFi, WhatsApp, vCard',
  description: 'Make QR codes for links, WiFi, WhatsApp and vCard contacts with your logo in the middle. Download as SVG or PNG. Free, no sign-up.',
  path: '/tools/qr/',
})

export default function Page() {
  return <QrTool />
}
