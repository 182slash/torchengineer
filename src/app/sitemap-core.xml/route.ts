import { allServiceSlugs } from '@/lib/services'
import { allProjectSlugs } from '@/lib/portfolio'
import { SITE } from '@/lib/seo'
import type { ContentMeta } from '@/lib/content-types'
import snapshot from '@/data/content-meta.snapshot.json'

export const dynamic = 'force-static'

// Sitemap of the CORE zone (torch-main), generated from the same data the pages render.
// Articles / projects / hardware / tools are in /sitemap-content.xml (torch-content); /sitemap.xml is the index of both.
// /partnership/ is hidden from the UI, so it is left out of the sitemap.
type Freq = 'weekly' | 'monthly' | 'yearly'
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')

export function GET() {
  const newest = (snapshot as unknown as ContentMeta).articles[0]?.date   // lastmod of "/" follows the newest article (from the content snapshot)
  const u = (path: string, priority: number, changeFrequency: Freq, lastModified?: string) =>
    `<url>\n<loc>${esc(SITE + path)}</loc>\n${lastModified ? `<lastmod>${new Date(lastModified).toISOString()}</lastmod>\n` : ''}<changefreq>${changeFrequency}</changefreq>\n<priority>${priority}</priority>\n</url>`
  const urls = [
    u('/', 1, 'weekly', newest),
    u('/services/', 0.9, 'monthly'),
    ...allServiceSlugs().map(s => u(`/services/${s}/`, 0.7, 'monthly')),
    u('/portfolio/', 0.8, 'monthly'),
    ...allProjectSlugs().map(s => u(`/portfolio/${s}/`, 0.6, 'yearly')),
    u('/about/', 0.7, 'yearly'),
    u('/contact/', 0.8, 'yearly'),
    u('/privacy/', 0.2, 'yearly'),
    u('/sitemap/', 0.2, 'monthly'),
  ]
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } })
}
