// Tech articles. Each article is one JSON file in src/content/articles/<slug>.json (see README).
// Add one by dropping a new file there with both `en` and `id` blocks and a `date`; the list sorts newest first.
// Images live in /public/articles (black & white), thumbnails in /public/articles/thumbs (npm run thumbs).
//
// Server-only: this reads the files at build time. Client components must receive data as props
// (ArticleMeta for lists, Article for one page) so article bodies never end up in the shared JS bundle.
import fs from 'node:fs'
import path from 'node:path'

export type ArticleText = {
  topic: string
  title: string
  dek: string
  body: string[]
  takeaways: string[]
}
export type Article = {
  seq?: number // optional tie-breaker for articles published on the same day (lower = listed first)
  slug: string
  date: string // YYYY-MM-DD
  readMin: number
  image: string
  imageAlt: { en: string; id: string }
  en: ArticleText
  id: ArticleText
}
/** Light version for list pages: no body, no takeaways. */
export type ArticleMeta = Omit<Article, 'en' | 'id' | 'seq'> & {
  en: Pick<ArticleText, 'topic' | 'title' | 'dek'>
  id: Pick<ArticleText, 'topic' | 'title' | 'dek'>
}

export const FIRST_PAGE = 10   // articles listed on /articles/
export const CAROUSEL = 20     // older articles previewed in the carousel on /articles/
export const PER_PAGE = 12     // articles per page on /articles/page/N/

const DIR = path.join(process.cwd(), 'src', 'content', 'articles')

let cache: Article[] | null = null
function all(): Article[] {
  if (cache) return cache
  const list = fs.readdirSync(DIR).filter(f => f.endsWith('.json')).map(f => JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8')) as Article)
  list.sort((a, b) => (a.date === b.date ? (a.seq ?? 0) - (b.seq ?? 0) || a.slug.localeCompare(b.slug) : a.date < b.date ? 1 : -1))
  return (cache = list)
}

const meta = (a: Article): ArticleMeta => ({
  slug: a.slug, date: a.date, readMin: a.readMin, image: a.image, imageAlt: a.imageAlt,
  en: { topic: a.en.topic, title: a.en.title, dek: a.en.dek },
  id: { topic: a.id.topic, title: a.id.title, dek: a.id.dek },
})

export const articleCount = () => all().length
export const getArticle = (slug: string) => all().find(a => a.slug === slug)
/** Slice of the newest-first list, metadata only. */
export const listArticles = (from = 0, to?: number): ArticleMeta[] => all().slice(from, to).map(meta)
export const allSlugs = () => all().map(a => ({ slug: a.slug, date: a.date }))
/** Neighbours of one article (wraps around), metadata only. */
export function neighbours(slug: string) {
  const l = all(), i = l.findIndex(a => a.slug === slug), n = l.length
  return { index: i, prev: meta(l[(i - 1 + n) % n]), next: meta(l[(i + 1) % n]) }
}
/** Number of list pages: page 1 is /articles/, pages 2+ are /articles/page/N/. */
export const pageCount = () => 1 + Math.max(0, Math.ceil((articleCount() - FIRST_PAGE) / PER_PAGE))
export const pageRange = (page: number): [number, number] => [FIRST_PAGE + (page - 2) * PER_PAGE, FIRST_PAGE + (page - 1) * PER_PAGE]
