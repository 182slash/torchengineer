import { HashTool } from '@/components/tools/HashTool'
import { pageMeta } from '@/lib/seo'

export const metadata = pageMeta({
  title: 'Hash & Encryption Playground | SHA-256, Base64, AES',
  description: 'Free online SHA-256 / SHA-512 hash generator, Base64 encoder / decoder and AES-256 text encrypt / decrypt. Runs entirely in your browser.',
  path: '/tools/hash/',
})

export default function Page() {
  return <HashTool />
}
