import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { ProjectView } from '@/components/pages/ProjectView'
import { JsonLd } from '@/components/seo/JsonLd'
import { allProjectSlugs, getProject, projectNeighbours } from '@/lib/archive'
import { ORG_ID, SITE, breadcrumb, pageMeta } from '@/lib/seo'

export const dynamicParams = false

export function generateStaticParams() {
  return allProjectSlugs().map(p => ({ slug: p.slug }))
}

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const p = getProject(params.slug)
  if (!p) return {}
  return pageMeta({
    title: `${p.name} | ${p.en.category}`,
    description: p.en.summary,
    path: `/archive/${p.slug}/`,
  })
}

export default function Page({ params }: { params: { slug: string } }) {
  const p = getProject(params.slug)
  if (!p) notFound()
  return (
    <>
      <JsonLd data={breadcrumb([{ name: 'Arsip Proyek', path: '/archive/' }, { name: p.name, path: `/archive/${p.slug}/` }])} />
      <JsonLd data={{ '@context': 'https://schema.org', '@type': 'CreativeWork', name: p.name, description: p.en.summary, genre: p.en.category, datePublished: p.date, inLanguage: 'id', url: `${SITE}/archive/${p.slug}/`, creator: { '@id': ORG_ID }, publisher: { '@id': ORG_ID } }} />
      <ProjectView p={p} {...projectNeighbours(p.slug)} />
    </>
  )
}
