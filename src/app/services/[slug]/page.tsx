import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { ServiceView } from '@/components/pages/ServiceView'
import { JsonLd } from '@/components/seo/JsonLd'
import { allServiceSlugs, getService, serviceMeta, serviceNeighbours } from '@/lib/services'
import { ORG_ID, SITE, breadcrumb, pageMeta } from '@/lib/seo'

export const dynamicParams = false

export function generateStaticParams() {
  return allServiceSlugs().map(slug => ({ slug }))
}

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const s = getService(params.slug)
  if (!s) return {}
  return pageMeta({ title: s.en.name, description: s.en.summary, path: `/services/${s.slug}/` })
}

export default function Page({ params }: { params: { slug: string } }) {
  const s = getService(params.slug)
  if (!s) notFound()
  const url = `${SITE}/services/${s.slug}/`
  return (
    <>
      <JsonLd data={breadcrumb([{ name: 'Layanan', path: '/services/' }, { name: s.en.name, path: `/services/${s.slug}/` }])} />
      <JsonLd data={{ '@context': 'https://schema.org', '@type': 'Service', name: s.en.name, description: s.en.summary, url, provider: { '@id': ORG_ID }, areaServed: 'ID', serviceType: s.en.name }} />
      <JsonLd data={{ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: s.en.faq.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) }} />
      <ServiceView
        s={s}
        {...serviceNeighbours(s.slug)}
        related={s.related.map(r => serviceMeta(r)).filter((x): x is NonNullable<typeof x> => !!x)}
      />
    </>
  )
}
