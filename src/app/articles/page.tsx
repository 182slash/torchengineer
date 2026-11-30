import { ArticlesView } from '@/components/pages/ArticlesView'
import { JsonLd } from '@/components/seo/JsonLd'
import { CAROUSEL, FIRST_PAGE, listArticles, pageCount } from '@/lib/articles'
import { SITE, breadcrumb, pageMeta } from '@/lib/seo'

export const metadata = pageMeta({
  title: 'Technology Articles: Networking, AI, Hardware, Blockchain & Security',
  description: 'Short reads on the latest technology shaping business: networking, AI, hardware, blockchain and cybersecurity.',
  path: '/articles/',
})

export default function Page() {
  const items = listArticles(0, FIRST_PAGE)
  const carousel = listArticles(FIRST_PAGE, FIRST_PAGE + CAROUSEL)
  const pages = pageCount()
  return (
    <>
      <JsonLd data={breadcrumb([{ name: 'Artikel', path: '/articles/' }])} />
      <JsonLd data={{
        '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'Artikel Torch', url: `${SITE}/articles/`, inLanguage: 'id',
        mainEntity: { '@type': 'ItemList', itemListElement: items.map((a, i) => ({ '@type': 'ListItem', position: i + 1, url: `${SITE}/articles/${a.slug}/`, name: a.id.title })) },
      }} />
      <ArticlesView items={items} carousel={carousel} pages={pages} />
    </>
  )
}
