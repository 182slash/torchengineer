import type { Metadata } from 'next'
import { BillingView } from '@/components/pages/BillingView'
import { listServices } from '@/lib/services'
import { ADMIN_PWA } from '@/lib/pwa'

// Hidden page: reached only by its address. Not in the navigation, sitemap.xml, the HTML sitemap or the site search, and
// marked noindex/nofollow so search engines drop it if they ever find the link. Deliberately NOT listed in robots.txt either
// (that file is public and would advertise the address); the noindex tag is what keeps it out. Same approach as /website-form/.
// Unlike /website-form/, this page follows the EN/ID toggle (EN -> USD, ID -> IDR): do not add it to LOCKED_LOCALES.
export const metadata: Metadata = {
  ...ADMIN_PWA,
  title: 'Billing',
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: { index: false, follow: false, noimageindex: true, nosnippet: true },
  },
}

export default function Page() {
  // project-type dropdown = the site's services, in the site's own order and wording
  const services = listServices().map(s => ({ slug: s.slug, en: s.en.name, id: s.id.name }))
  return <BillingView services={services} />
}
