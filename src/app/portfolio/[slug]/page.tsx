import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { PortfolioProjectView } from '@/components/pages/PortfolioProjectView'
import { JsonLd } from '@/components/seo/JsonLd'
import { allProjectSlugs, getProject, portfolioPage, projectNeighbours } from '@/lib/portfolio'
import { ORG_ID, SITE, breadcrumb, pageMeta } from '@/lib/seo'

export const dynamicParams = false

export function generateStaticParams() {
  return allProjectSlugs().map(slug => ({ slug }))
}

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const p = getProject(params.slug)
  if (!p) return {}
  const m = pageMeta({ title: p.en.title, description: p.en.summary, path: `/portfolio/${p.slug}/`, image: p.cover && !p.cover.endsWith('.svg') ? { url: p.cover, width: 1600, height: 1000, alt: p.en.title } : undefined })  // social cards need a raster cover (the .svg placeholder falls back to the site image)
  // hidden page (shared by private link): keep it out of search engines
  return { ...m, robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: { index: false, follow: false, noimageindex: true, nosnippet: true },
  } }
}

export default function Page({ params }: { params: { slug: string } }) {
  const p = getProject(params.slug)
  if (!p) notFound()
  const url = `${SITE}/portfolio/${p.slug}/`
  return (
    <>
      <JsonLd data={breadcrumb([{ name: 'Portfolio', path: '/portfolio/' }, { name: p.en.title, path: `/portfolio/${p.slug}/` }])} />
      <JsonLd data={{ '@context': 'https://schema.org', '@type': 'CreativeWork', name: p.en.title, description: p.en.summary, url, dateCreated: p.year, keywords: p.stack.join(', '), creator: { '@id': ORG_ID }, ...(p.cover ? { image: `${SITE}${p.cover}` } : {}) }} />
      <PortfolioProjectView p={p} {...projectNeighbours(p.slug)} page={portfolioPage()} />
    </>
  )
}
