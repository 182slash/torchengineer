import { SITE } from '@/lib/seo'

export const dynamic = 'force-static'

// /sitemap.xml stays the address submitted to Search Console, but it is now a sitemap INDEX:
//   /sitemap-core.xml     (this project)   home, about, services, contact, privacy, sitemap
//   /sitemap-content.xml  (torch-content)  articles, archive, hardware, tools; rewritten here by vercel.json
export function GET() {
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n<sitemap>\n<loc>${SITE}/sitemap-core.xml</loc>\n</sitemap>\n<sitemap>\n<loc>${SITE}/sitemap-content.xml</loc>\n</sitemap>\n</sitemapindex>\n`
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } })
}
