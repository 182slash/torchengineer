import { allProjectSlugs } from '@/lib/archive'
import { allSlugs } from '@/lib/articles'
import { seedSeconds } from '@/lib/reads-seed'

export const dynamic = 'force-static'

type Seeds = { total: number; slugs: Record<string, number> } // slug -> starting seconds

function build(scope: 'archive' | 'articles', slugs: string[]): Seeds {
  const out: Seeds = { total: 0, slugs: {} }
  for (const slug of slugs) { const s = seedSeconds(scope, slug); out.slugs[slug] = s; out.total += s }
  return out
}

/** Starting read-time offsets per project / article (and their sums), built from the content files. Fetched once by the header counter. */
export function GET() {
  return Response.json({
    archive: build('archive', allProjectSlugs().map(p => p.slug)),
    articles: build('articles', allSlugs().map(a => a.slug)),
  })
}
