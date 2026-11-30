import type { Metadata } from 'next'
import { ClientsView } from '@/components/pages/ClientsView'
import { ADMIN_PWA } from '@/lib/pwa'

// Hidden admin page (same approach as /billing/): noindex, not in navigation / sitemap / search; behind the billing password.
export const metadata: Metadata = {
  ...ADMIN_PWA,
  title: 'Clients',
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false, noimageindex: true, nosnippet: true } },
}

export default function Page() {
  return <ClientsView />
}
