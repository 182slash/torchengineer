import { ToolsIndex } from '@/components/tools/ToolsIndex'
import { pageMeta } from '@/lib/seo'

export const metadata = pageMeta({
  title: 'Free Online Tools | Hash, QR Code, Subnet & Favicon',
  description: 'Free web utilities that run in your browser: hash and AES encryption playground, QR code generator, IPv4 subnet calculator and favicon / app icon generator.',
  path: '/tools/',
})

export default function Page() {
  return <ToolsIndex />
}
