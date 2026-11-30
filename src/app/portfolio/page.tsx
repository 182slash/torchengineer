import { PortfolioView } from '@/components/pages/PortfolioView'
import { JsonLd } from '@/components/seo/JsonLd'
import { listProjects, portfolioPage } from '@/lib/portfolio'
import { SITE, breadcrumb, pageMeta } from '@/lib/seo'

export const metadata = pageMeta({
  title: 'Portfolio: Websites, Software, Networks & Data Projects',
  description: 'Selected Torch projects for clients: websites, e-commerce, custom software, networks, data dashboards and AI automation, with screenshots, technology and results.',
  path: '/portfolio/',
})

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
