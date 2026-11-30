import type { Metadata } from 'next'

export const SITE = 'https://www.torchengineer.com'
export const BRAND = 'Torch'
export const ORG_ID = `${SITE}/#organization`
export const DEFAULT_OG = { url: '/og-image.png', width: 1200, height: 630, alt: 'Torch | IT Engineering Solutions' }

type Opts = {
  title: string            // short title; the layout template appends " | Torch"
  description: string
  path: string             // e.g. '/about/'
  image?: { url: string; width: number; height: number; alt: string }
  type?: 'website' | 'article'
  publishedTime?: string
  noindex?: boolean
}

/** One place that builds title, canonical, Open Graph and Twitter tags (a child page's openGraph replaces the layout's, so each page must set its own). */
export function pageMeta({ title, description, path, image = DEFAULT_OG, type = 'website', publishedTime, noindex }: Opts): Metadata {
  const full = `${title} | ${BRAND}`
  return {
    title,
    description,
    alternates: { canonical: path },
    robots: noindex ? { index: false, follow: true } : undefined,
    openGraph: {
      type,
      url: path,
      title: full,
      description,
      siteName: 'Torch Engineer',
      locale: 'en_US',
      alternateLocale: ['id_ID'],
      images: [image],
      ...(type === 'article' && publishedTime ? { publishedTime } : {}),
    },
    twitter: { card: 'summary_large_image', title: full, description, images: [image.url] },
  }
}

export const breadcrumb = (items: { name: string; path: string }[]) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [{ name: 'Torch', path: '/' }, ...items].map((it, i) => ({
    '@type': 'ListItem',
    position: i + 1,
    name: it.name,
    item: SITE + it.path,
  })),
})
