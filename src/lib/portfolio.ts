// Portfolio: one JSON file per project in src/content/portfolio/<slug>.json (`en` and `id` blocks),
// page texts in src/content/portfolio-page.json, images in public/portfolio/<slug>/.
// See src/content/portfolio/README.md for how to edit.
//
// Server-only: reads the files at build time. Client components receive plain data as props.
import fs from 'node:fs'
import path from 'node:path'

export type PortfolioText = {
  title: string
  tagline: string                          // one line under the title
  summary: string                          // meta description, 150-160 chars
  industry: string
  role: string
  duration: string
  overview: string[]                       // 1-3 paragraphs
  challenge: string
  solution: string
  features: { title: string; text: string }[]
  results: { value: string; label: string }[]
}
export type Shot = { src: string; en: string; id: string }
export type PortfolioProject = {
  slug: string
  featured: boolean
  pinned?: boolean                         // pinned projects always come first
  order: number
  year: string
  category: string
  client: string
  url: string                              // live site; empty = no button
  cover: string
  screenshots: Shot[]
  stack: string[]
  en: PortfolioText
  id: PortfolioText
}
export type PortfolioMeta = Pick<PortfolioProject, 'slug' | 'featured' | 'pinned' | 'year' | 'category' | 'cover' | 'stack'> & {
  en: Pick<PortfolioText, 'title' | 'tagline' | 'industry'>
  id: Pick<PortfolioText, 'title' | 'tagline' | 'industry'>
}
export type PortfolioPageText = { eyebrow: string; title: string; intro: string; filterAll: string; ctaTitle: string; ctaText: string; ctaButton: string; empty: string }

const CONTENT = path.join(process.cwd(), 'src', 'content')
const DIR = path.join(CONTENT, 'portfolio')
const PUBLIC = path.join(process.cwd(), 'public', 'portfolio')
// a real image wins over the placeholder .svg: drop cover.png / shot-1.png next to it and it is picked up, no JSON change
const EXT = ['webp', 'avif', 'png', 'jpg', 'jpeg', 'svg']

function image(slug: string, name: string): string {
  for (const e of EXT) if (fs.existsSync(path.join(PUBLIC, slug, `${name}.${e}`))) return `/portfolio/${slug}/${name}.${e}`
  return ''
}

type Raw = Omit<PortfolioProject, 'screenshots' | 'cover'> & { published?: boolean; cover?: string; screenshots?: { file: string; en?: string; id?: string }[] }

let cache: PortfolioProject[] | null = null
function all(): PortfolioProject[] {
  if (cache) return cache
  const list = fs.readdirSync(DIR).filter(f => f.endsWith('.json')).map(f => JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8')) as Raw)
    .filter(r => r.published !== false)      // "published": false hides a project (draft)
    .map((r): PortfolioProject => ({
      ...r,
      cover: image(r.slug, r.cover || 'cover'),
      screenshots: (r.screenshots ?? []).map(s => ({ src: image(r.slug, s.file), en: s.en ?? '', id: s.id ?? s.en ?? '' })).filter(s => s.src),
    }))
  list.sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned) || a.order - b.order || b.year.localeCompare(a.year))
  return (cache = list)
}

const meta = (p: PortfolioProject): PortfolioMeta => ({
  slug: p.slug, featured: p.featured, pinned: !!p.pinned, year: p.year, category: p.category, cover: p.cover, stack: p.stack,
  en: { title: p.en.title, tagline: p.en.tagline, industry: p.en.industry },
  id: { title: p.id.title, tagline: p.id.tagline, industry: p.id.industry },
})

export const getProject = (slug: string) => all().find(p => p.slug === slug)
export const allProjectSlugs = () => all().map(p => p.slug)
export const listProjects = (): PortfolioMeta[] => all().map(meta)
export function projectNeighbours(slug: string) {
  const l = all(); const i = l.findIndex(p => p.slug === slug)
  return { prev: meta(l[(i - 1 + l.length) % l.length]), next: meta(l[(i + 1) % l.length]), related: l.filter(p => p.slug !== slug).slice(0, 3).map(meta) }
}
export const portfolioPage = (): { en: PortfolioPageText; id: PortfolioPageText } => JSON.parse(fs.readFileSync(path.join(CONTENT, 'portfolio-page.json'), 'utf8'))
/** all project texts, for the search index */
export const portfolioForSearch = () => all()
