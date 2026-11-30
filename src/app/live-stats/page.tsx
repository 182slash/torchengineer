import type { Metadata } from 'next'
import { LiveStatsView } from '@/components/pages/LiveStatsView'
import { allProjectSlugs, getProject } from '@/lib/archive'
import { allSlugs, getArticle } from '@/lib/articles'
import { ADMIN_PWA } from '@/lib/pwa'

// Hidden admin page (same approach as /billing/): not in navigation, sitemap or site search; noindex/nofollow; behind the admin password.
export const metadata: Metadata = {
  ...ADMIN_PWA,
  title: 'Live stats',
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: { index: false, follow: false, noimageindex: true, nosnippet: true },
  },
}

export default function Page() {
  const projects = allProjectSlugs().map(p => ({ slug: p.slug, name: getProject(p.slug)?.name ?? p.slug }))
  const articles = allSlugs().map(a => ({ slug: a.slug, name: getArticle(a.slug)?.en.title ?? a.slug }))
  return <LiveStatsView projects={projects} articles={articles} />
}
