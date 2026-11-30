import type { MetadataRoute } from 'next'

export const dynamic = 'force-static'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: ['/chat/'] }],
    sitemap: 'https://www.torchengineer.com/sitemap.xml',
    host: 'https://www.torchengineer.com',
  }
}
