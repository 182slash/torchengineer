import type { Metadata } from 'next'
import { FinanceView } from '@/components/pages/FinanceView'
import { ADMIN_PWA } from '@/lib/pwa'

// Hidden admin page (same approach as /billing/): noindex, not in navigation / sitemap / search; behind the admin login.
export const metadata: Metadata = {
  ...ADMIN_PWA,
  title: 'Finance',
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false, noimageindex: true, nosnippet: true } },
}

export default function Page() {
  return <FinanceView />
}
