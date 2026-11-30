import type { Metadata } from 'next'
import { ConnectionView } from '@/components/pages/ConnectionView'
import { ADMIN_PWA } from '@/lib/pwa'

// Hidden admin page (same approach as /notes/ and /clients/): noindex, not in navigation / sitemap / search; behind the admin login.
export const metadata: Metadata = {
  ...ADMIN_PWA,
  title: 'Connection',
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false, noimageindex: true, nosnippet: true } },
}

export default function Page() {
  return <ConnectionView />
}
