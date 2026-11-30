import type { Metadata } from 'next'
import { OutreachView } from '@/components/pages/OutreachView'
import { ADMIN_PWA } from '@/lib/pwa'

// Hidden admin page (same approach as /billing/ and /clients/): noindex, not in navigation / sitemap / search; behind the admin login.
export const metadata: Metadata = {
  ...ADMIN_PWA,
  title: 'D2C - Outreach',
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false, noimageindex: true, nosnippet: true } },
}

export default function Page() {
  return <OutreachView />
}
