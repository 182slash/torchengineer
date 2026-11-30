import type { Metadata } from 'next'
import { PortfolioView } from '@/components/pages/PortfolioView'
import { JsonLd } from '@/components/seo/JsonLd'
import { listProjects, portfolioPage } from '@/lib/portfolio'
import { SITE, breadcrumb, pageMeta } from '@/lib/seo'

// Hidden page: reached only by its address (shared privately with prospective clients). Not in the navigation, sitemap.xml,
// the HTML sitemap or the site search, and marked noindex/nofollow so search engines drop it if they ever find the link.
// It is deliberately NOT listed in robots.txt either (that file is public and would advertise the address).
export const metadata: Metadata = {
  ...pageMeta({
    title: 'Portfolio: Website Projects',
    description: 'Selected website projects Torch has delivered for clients, with screenshots, technology and results.',
    path: '/portfolio/',
  }),
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: { index: false, follow: false, noimageindex: true, nosnippet: true },
  },
}

export default function Page() {
  const projects = listProjects()
  return (
    <>
      <JsonLd data={breadcrumb([{ name: 'Portfolio', path: '/portfolio/' }])} />
      <JsonLd data={{ '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'Torch portfolio', url: `${SITE}/portfolio/`, mainEntity: { '@type': 'ItemList', itemListElement: projects.map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: `${SITE}/portfolio/${p.slug}/`, name: p.en.title })) } }} />
      <PortfolioView projects={projects} page={portfolioPage()} />
    </>
  )
}
