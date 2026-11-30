import type { Metadata } from 'next'
import { QuickReplyView } from '@/components/pages/QuickReplyView'
import { ADMIN_PWA } from '@/lib/pwa'

// Hidden admin page (same approach as /outreach/ and /notes/): noindex, not in navigation / sitemap / search; behind the admin login.
export const metadata: Metadata = {
  ...ADMIN_PWA,
  title: 'Quick Reply',
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false, noimageindex: true, nosnippet: true } },
}

export default function Page() {
  return <QuickReplyView />
}
