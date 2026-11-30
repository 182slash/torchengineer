import type { Metadata } from 'next'
import { MonitorView } from '@/components/pages/MonitorView'
import { ADMIN_PWA } from '@/lib/pwa'

// Hidden admin page (like /billing/ and /clients/): not in navigation, sitemap or site search; noindex; behind the admin password.
export const metadata: Metadata = {
  ...ADMIN_PWA,
  title: 'Monitor',
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false, noimageindex: true, nosnippet: true } },
}

export default function Page() {
  return <MonitorView />
}
