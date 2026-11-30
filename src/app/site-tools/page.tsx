import type { Metadata } from 'next'
import { SiteToolsView } from '@/components/pages/SiteToolsView'
import { ADMIN_PWA } from '@/lib/pwa'

// Hidden admin page (like /billing/ and /clients/): not in navigation, sitemap or site search; noindex; behind the admin password.
export const metadata: Metadata = {
  ...ADMIN_PWA,
  title: 'Site tools',
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false, noimageindex: true, nosnippet: true } },
}

export default function Page() {
  return <SiteToolsView />
}
