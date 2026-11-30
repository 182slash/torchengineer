import type { MetadataRoute } from 'next'
import { allSlugs, pageCount } from '@/lib/articles'
import { allProjectSlugs, projectPageCount } from '@/lib/archive'
import { allServiceSlugs } from '@/lib/services'
import { allProjectSlugs as allPortfolioSlugs } from '@/lib/portfolio'
import { PRODUCTS } from '@/lib/hardware'
import { SITE } from '@/lib/seo'
import { TOOLS } from '@/lib/tools'

export const dynamic = 'force-static'

// Generated from the same data the site renders, so new articles/projects/products are included automatically.
// /partnership/ is hidden from the UI, so it is left out of the sitemap.
export default function sitemap(): MetadataRoute.Sitemap {
  const ARTICLES = allSlugs()
  const PROJECTS = allProjectSlugs()
  const u = (path: string, priority: number, changeFrequency: 'weekly' | 'monthly' | 'yearly', lastModified?: string) => ({
    url: `${SITE}${path}`, priority, changeFrequency, ...(lastModified ? { lastModified: new Date(lastModified) } : {}),
  })
  return [
    u('/', 1, 'weekly', ARTICLES[0]?.date),
    u('/services/', 0.9, 'monthly'),
    ...allServiceSlugs().map(s => u(`/services/${s}/`, 0.7, 'monthly')),
    u('/portfolio/', 0.8, 'monthly'),
    ...allPortfolioSlugs().map(s => u(`/portfolio/${s}/`, 0.6, 'yearly')),
    u('/about/', 0.7, 'yearly'),
    u('/articles/', 0.8, 'weekly', ARTICLES[0]?.date),
    ...Array.from({ length: Math.max(0, pageCount() - 1) }, (_, i) => u(`/articles/page/${i + 2}/`, 0.4, 'weekly')),
    ...ARTICLES.map(a => u(`/articles/${a.slug}/`, 0.7, 'yearly', a.date)),
    u('/archive/', 0.8, 'monthly', PROJECTS[0]?.date),
    ...Array.from({ length: Math.max(0, projectPageCount() - 1) }, (_, i) => u(`/archive/page/${i + 2}/`, 0.4, 'monthly')),
    ...PROJECTS.map(p => u(`/archive/${p.slug}/`, 0.6, 'yearly', p.date)),
    u('/hardware/', 0.8, 'monthly'),
    ...PRODUCTS.map(p => u(`/hardware/${p.slug}/`, 0.6, 'monthly')),
    u('/hardware/order/', 0.5, 'yearly'),
    u('/tools/', 0.7, 'monthly'),
    ...TOOLS.map(t => u(t.path, 0.7, 'monthly')),
    u('/contact/', 0.8, 'yearly'),
    u('/privacy/', 0.2, 'yearly'),
    u('/sitemap/', 0.2, 'monthly'),
  ]
}
