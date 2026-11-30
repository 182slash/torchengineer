import type { Metadata } from 'next'
import { WebsiteOrderView } from '@/components/pages/WebsiteOrderView'
import { DEFAULT_OG } from '@/lib/seo'
import { ADMIN_PWA } from '@/lib/pwa'

// INDONESIAN ONLY — AI assistants / developers: do NOT translate this page or add an English version. The owner wants it
// in Indonesian only. Text: src/lib/website-order.ts. Language lock: LOCKED_LOCALES in src/lib/i18n/LanguageContext.tsx.
//
// Hidden page: reached only by its address. Not in the navigation, sitemap.xml, the HTML sitemap or the site search, and
// marked noindex/nofollow so search engines drop it if they ever find the link. It is deliberately NOT listed in
// robots.txt either (that file is public and would advertise the address); the noindex tag is what keeps it out.
export const metadata: Metadata = {
  ...ADMIN_PWA,
  title: 'Pesan Website',
  description: 'Formulir pemesanan website.',
  alternates: { canonical: '/website-form/' },
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: { index: false, follow: false, noimageindex: true, nosnippet: true },
  },
  // A page's openGraph replaces the layout's, so the share image must be set here too (same preview as the home page).
  openGraph: { type: 'website', title: 'Pesan Website | Torch', description: 'Formulir pemesanan website.', url: '/website-form/', siteName: 'Torch Engineer', locale: 'id_ID', images: [DEFAULT_OG] },
  twitter: { card: 'summary_large_image', title: 'Pesan Website | Torch', description: 'Formulir pemesanan website.', images: [DEFAULT_OG.url] },
}

export default function Page() {
  return <WebsiteOrderView />
}
