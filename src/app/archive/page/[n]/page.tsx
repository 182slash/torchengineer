import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { ArchivePageView } from '@/components/pages/ArchivePageView'
import { JsonLd } from '@/components/seo/JsonLd'
import { listProjects, projectPageCount, projectPageRange } from '@/lib/archive'
import { SITE, breadcrumb, pageMeta } from '@/lib/seo'

export const dynamicParams = false

export function generateStaticParams() {
  return Array.from({ length: Math.max(0, projectPageCount() - 1) }, (_, i) => ({ n: String(i + 2) }))
}

export function generateMetadata({ params }: { params: { n: string } }): Metadata {
  const n = Number(params.n)
  return pageMeta({
    title: `Older Projects, Page ${n}`,
    description: `Torch Engineer project archive, page ${n}: system concepts and digital solutions.`,
    path: `/archive/page/${n}/`,
  })
}

export default function Page({ params }: { params: { n: string } }) {
  const n = Number(params.n)
  const pages = projectPageCount()
  if (!Number.isInteger(n) || n < 2 || n > pages) notFound()
  const [from, to] = projectPageRange(n)
  const items = listProjects(from, to)
  return (
    <>
      <JsonLd data={breadcrumb([{ name: 'Arsip Proyek', path: '/archive/' }, { name: `Halaman ${n}`, path: `/archive/page/${n}/` }])} />
      <JsonLd data={{ '@context': 'https://schema.org', '@type': 'CollectionPage', name: `Arsip Proyek Torch, halaman ${n}`, url: `${SITE}/archive/page/${n}/`, mainEntity: { '@type': 'ItemList', itemListElement: items.map((p, i) => ({ '@type': 'ListItem', position: from + i + 1, name: p.name, url: `${SITE}/archive/${p.slug}/` })) } }} />
      <ArchivePageView items={items} page={n} pages={pages} startAt={from} />
    </>
  )
}
