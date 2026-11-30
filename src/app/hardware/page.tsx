import { HardwareView } from '@/components/pages/HardwareView'
import { JsonLd } from '@/components/seo/JsonLd'
import { PRODUCTS } from '@/lib/hardware'
import { SITE, breadcrumb, pageMeta } from '@/lib/seo'

export const metadata = pageMeta({
  title: 'Data Erasers & Duplicators | Hardware',
  description: 'Data eraser and duplicator hardware: product list, interfaces and full specifications.',
  path: '/hardware/',
})

export default function Page() {
  return (<><JsonLd data={breadcrumb([{ name: 'Perangkat Keras', path: '/hardware/' }])} /><JsonLd data={{ '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'Data Eraser & Duplikator', url: `${SITE}/hardware/`, mainEntity: { '@type': 'ItemList', itemListElement: PRODUCTS.map((p, i) => ({ '@type': 'ListItem', position: i + 1, name: p.model, url: `${SITE}/hardware/${p.slug}/` })) } }} /><HardwareView /></>)
}
