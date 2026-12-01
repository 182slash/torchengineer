import type { Metadata } from 'next'
import { ShowcaseView } from '@/components/pages/ShowcaseView'
import { pageMeta } from '@/lib/seo'

// Hidden page: reached only by its address. Not in the navigation, sitemap.xml, the HTML sitemap or the site search, and marked
// noindex/nofollow. Deliberately NOT listed in robots.txt (that file is public and would advertise the address).
// Concepts only: no client contact details, access, data, metrics or private information belong on this page.
export const metadata: Metadata = {
  ...pageMeta({
    title: 'Showcase: Client Stories',
    description: 'Concepts behind the websites Torch builds for its clients.',
    path: '/showcase/',
  }),
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false, noimageindex: true, nosnippet: true } },
}

export default function Page() {
  return <ShowcaseView />
}
