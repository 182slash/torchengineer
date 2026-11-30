import { SitemapView } from '@/components/pages/LegalViews'
import { listArticles } from '@/lib/articles'
import { listProjects } from '@/lib/archive'
import { listServices } from '@/lib/services'
import { pageMeta } from '@/lib/seo'

export const metadata = pageMeta({
  title: 'Sitemap',
  description: 'Every page of the Torch site in one place: services, projects, hardware and articles.',
  path: '/sitemap/',
})
// Latest 30 articles and projects only; the full list is in sitemap.xml and the paginated /articles/ pages.
export default function Page() { return <SitemapView services={listServices()} articles={listArticles(0, 30)} projects={listProjects(0, 30)} /> }
