import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { ArticlesPageView } from '@/components/pages/ArticlesPageView'
import { JsonLd } from '@/components/seo/JsonLd'
import { listArticles, pageCount, pageRange } from '@/lib/articles'
import { SITE, breadcrumb, pageMeta } from '@/lib/seo'

export const dynamicParams = false

export function generateStaticParams() {
  return Array.from({ length: Math.max(0, pageCount() - 1) }, (_, i) => ({ n: String(i + 2) }))
}

export function generateMetadata({ params }: { params: { n: string } }): Metadata {
  const n = Number(params.n)
  return pageMeta({
    title: `Older Articles, Page ${n}`,
    description: `Torch technology article archive, page ${n}: networking, AI, hardware, blockchain and cybersecurity.`,
    path: `/articles/page/${n}/`,
  })
}

export default function Page({ params }: { params: { n: string } }) {
  const n = Number(params.n)
  const pages = pageCount()
  if (!Number.isInteger(n) || n < 2 || n > pages) notFound()
  const [from, to] = pageRange(n)
  const items = listArticles(from, to)
  return (
    <>
      <JsonLd data={breadcrumb([{ name: 'Artikel', path: '/articles/' }, { name: `Halaman ${n}`, path: `/articles/page/${n}/` }])} />
      <JsonLd data={{
        '@context': 'https://schema.org', '@type': 'CollectionPage', name: `Artikel Torch, halaman ${n}`, url: `${SITE}/articles/page/${n}/`, inLanguage: 'id',
        mainEntity: { '@type': 'ItemList', itemListElement: items.map((a, i) => ({ '@type': 'ListItem', position: from + i + 1, url: `${SITE}/articles/${a.slug}/`, name: a.id.title })) },
      }} />
      <ArticlesPageView items={items} page={n} pages={pages} startAt={from} />
    </>
  )
}
