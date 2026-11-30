import { ArchiveView } from '@/components/pages/ArchiveView'
import { JsonLd } from '@/components/seo/JsonLd'
import { CAROUSEL, FIRST_PAGE, listProjects, projectCount, projectPageCount } from '@/lib/archive'
import { SITE, breadcrumb, pageMeta } from '@/lib/seo'

export const metadata = pageMeta({
  title: 'Project Archive | Digital Systems & Solutions Built by Torch',
  description: 'A collection of engineering projects, system concepts and digital solutions developed by Torch Engineer, from ticketing systems to AI automation.',
  path: '/archive/',
})

export default function Page() {
  const items = listProjects(0, FIRST_PAGE)
  const carousel = listProjects(FIRST_PAGE, FIRST_PAGE + CAROUSEL)
  return (
    <>
      <JsonLd data={breadcrumb([{ name: 'Arsip Proyek', path: '/archive/' }])} />
      <JsonLd data={{ '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'Arsip Proyek Torch', url: `${SITE}/archive/`, mainEntity: { '@type': 'ItemList', itemListElement: items.map((p, i) => ({ '@type': 'ListItem', position: i + 1, name: p.name, url: `${SITE}/archive/${p.slug}/` })) } }} />
      <ArchiveView items={items} carousel={carousel} total={projectCount()} pages={projectPageCount()} />
    </>
  )
}
