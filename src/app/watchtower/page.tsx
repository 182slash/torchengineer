import type { Metadata } from 'next'
import { WatchtowerView } from '@/components/pages/WatchtowerView'
import { ADMIN_PWA } from '@/lib/pwa'

// Hidden admin page, same approach as /billing/: not in navigation, sitemap, site search; noindex/nofollow; behind the admin password.
export const metadata: Metadata = {
  ...ADMIN_PWA,
  title: 'WatchTower',
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: { index: false, follow: false, noimageindex: true, nosnippet: true },
  },
}

export default function Page() {
  return <WatchtowerView />
}
