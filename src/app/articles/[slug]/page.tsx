import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { ArticleView } from '@/components/pages/ArticleView'
import { JsonLd } from '@/components/seo/JsonLd'
import { allSlugs, getArticle, neighbours } from '@/lib/articles'
import { ORG_ID, SITE, breadcrumb, pageMeta } from '@/lib/seo'

export const dynamicParams = false

export function generateStaticParams() {
  return allSlugs().map(a => ({ slug: a.slug }))
}

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const a = getArticle(params.slug)
  if (!a) return {}
  return pageMeta({
    title: a.en.title,
    description: a.en.dek,
    path: `/articles/${a.slug}/`,
    type: 'article',
    publishedTime: `${a.date}T08:00:00+07:00`,
    image: { url: a.image, width: 1600, height: 1000, alt: a.imageAlt.id },
  })
}

export default function Page({ params }: { params: { slug: string } }) {
  const a = getArticle(params.slug)
  if (!a) notFound()
  const url = `${SITE}/articles/${a.slug}/`
  return (
    <>
      <JsonLd data={breadcrumb([{ name: 'Artikel', path: '/articles/' }, { name: a.en.title, path: `/articles/${a.slug}/` }])} />
      <JsonLd data={{
        '@context': 'https://schema.org',
        '@type': 'BlogPosting',
        headline: a.en.title,
        description: a.en.dek,
        image: [`${SITE}${a.image}`],
        datePublished: `${a.date}T08:00:00+07:00`,
        dateModified: `${a.date}T08:00:00+07:00`,
        inLanguage: 'id',
        articleSection: a.en.topic,
        wordCount: a.id.body.join(' ').split(/\s+/).length,
        mainEntityOfPage: url,
        author: { '@id': ORG_ID },
        publisher: { '@id': ORG_ID },
      }} />
      <ArticleView art={a} {...neighbours(a.slug)} />
    </>
  )
}
