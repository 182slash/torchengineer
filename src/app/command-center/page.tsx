import type { Metadata } from 'next'
import { CommandCenterView } from '@/components/pages/CommandCenterView'
import { allProjectSlugs, getProject } from '@/lib/archive'
import { allSlugs, getArticle } from '@/lib/articles'
import { ADMIN_PWA } from '@/lib/pwa'

// Hidden admin page, same approach as /billing/: not in navigation, sitemap, site search; noindex/nofollow; behind the billing password.
export const metadata: Metadata = {
  ...ADMIN_PWA,
  title: 'Command Center',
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
  return <CommandCenterView projects={projects} articles={articles} />
}
