import type { Metadata } from 'next'
import { RecurringView } from '@/components/pages/RecurringView'
import { ADMIN_PWA } from '@/lib/pwa'

// Hidden admin page (same approach as /billing/): noindex, not in navigation / sitemap / search; behind the admin login.
export const metadata: Metadata = {
  ...ADMIN_PWA,
  title: 'Recurring invoices',
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false, noimageindex: true, nosnippet: true } },
}

export default function Page() {
  return <RecurringView />
}
