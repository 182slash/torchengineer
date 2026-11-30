import { ServicesView } from '@/components/pages/ServicesView'
import { JsonLd } from '@/components/seo/JsonLd'
import { ORG_ID, breadcrumb, pageMeta } from '@/lib/seo'

const SERVICES = ['Network infrastructure', 'Cybersecurity', 'Software development', 'Website development', 'AI solutions & automation', 'Data & BI', 'OSINT lead investigation', 'Cloud & DevOps', 'E-commerce', 'QA testing', 'SEO', 'IT consulting']

export const metadata = pageMeta({
  title: 'IT Services: Networking, Software, Web & Cybersecurity',
  description: 'Torch services: network infrastructure, software and web development, AI solutions, cybersecurity, data & BI, OSINT lead investigation, cloud & DevOps, e-commerce, QA testing, SEO and IT consulting.',
  path: '/services/',
})

export default function Page() {
  return (<><JsonLd data={breadcrumb([{ name: 'Layanan', path: '/services/' }])} />
    <JsonLd data={{ '@context': 'https://schema.org', '@type': 'ItemList', name: 'Torch IT services', itemListElement: SERVICES.map((n, i) => ({ '@type': 'ListItem', position: i + 1, item: { '@type': 'Service', name: n, provider: { '@id': ORG_ID }, areaServed: 'ID' } })) }} /><ServicesView /></>)
}
