import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { HardwareProductView } from '@/components/pages/HardwareProductView'
import { JsonLd } from '@/components/seo/JsonLd'
import { PRODUCTS, getProduct, thumbImage } from '@/lib/hardware'
import { ORG_ID, SITE, breadcrumb, pageMeta } from '@/lib/seo'

export const dynamicParams = false

export function generateStaticParams() {
  return PRODUCTS.map(p => ({ slug: p.slug }))
}

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const p = getProduct(params.slug)
  if (!p) return {}
  return pageMeta({
    title: `${p.model} | ${p.name.en}`,
    description: p.tagline.en,
    path: `/hardware/${p.slug}/`,
  })
}

export default function Page({ params }: { params: { slug: string } }) {
  const p = getProduct(params.slug)
  if (!p) notFound()
  const img = thumbImage(p.slug)
  return (
    <>
      <JsonLd data={{
        '@context': 'https://schema.org',
        '@type': 'Product',
        name: `${p.model} ${p.name.en}`,
        sku: p.model,
        description: p.tagline.en,
        category: 'Data erasure hardware',
        url: `${SITE}/hardware/${p.slug}/`,
        ...(img ? { image: [`${SITE}${img.src}`] } : {}),
        brand: { '@type': 'Brand', name: 'Torch' },
        manufacturer: { '@id': ORG_ID },
        additionalProperty: p.interfaces.map(v => ({ '@type': 'PropertyValue', name: 'Interface', value: v })),
      }} />
      <JsonLd data={breadcrumb([{ name: 'Perangkat Keras', path: '/hardware/' }, { name: p.model, path: `/hardware/${p.slug}/` }])} />
      <HardwareProductView slug={params.slug} />
    </>
  )
}
