// Service detail pages. One JSON file per service in src/content/services/<slug>.json (`en` and `id` blocks).
// The slug is the same key used by the /services/ list (software, website, ecommerce, …).
//
// Server-only: reads the files at build time. Client components receive data as props
// (ServiceMeta for lists, Service for one page) so page copy never lands in the shared JS bundle.
import fs from 'node:fs'
import path from 'node:path'

export type Step = { title: string; text: string }
export type ServiceText = {
  name: string
  tagline: string                       // one line under the title
  summary: string                       // meta description, 150–160 chars
  overview: string[]                    // 2–3 paragraphs
  audience: string[]                    // "who it is for", 3–4 short items
  deliverables: Step[]                  // what you get, 5–6 items
  process: Step[]                       // EXACTLY 5 steps: drives the animated illustration stages
  engagement: Step[]                    // 3 ways to work together
  useCases: string[]                    // 4 short scenarios
  stack: string[]                       // tools / technologies (chips)
  faq: { q: string; a: string }[]       // 4–5 questions
}
export type Service = {
  slug: string
  group: 'build' | 'run' | 'think' | 'grow'
  related: string[]                     // 3 slugs
  en: ServiceText
  id: ServiceText
}
export type ServiceMeta = {
  slug: string
  group: Service['group']
  en: { name: string; tagline: string }
  id: { name: string; tagline: string }
}

/** Display order: same as the /services/ page (grouped). */
export const ORDER = ['software', 'website', 'ecommerce', 'qa', 'network', 'cloud', 'security', 'ai', 'data', 'osint', 'seo', 'consulting']

const DIR = path.join(process.cwd(), 'src', 'content', 'services')

let cache: Service[] | null = null
function all(): Service[] {
  if (cache) return cache
  const list = fs.readdirSync(DIR).filter(f => f.endsWith('.json')).map(f => JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8')) as Service)
  list.sort((a, b) => ORDER.indexOf(a.slug) - ORDER.indexOf(b.slug))
  return (cache = list)
}

const meta = (s: Service): ServiceMeta => ({
  slug: s.slug, group: s.group,
  en: { name: s.en.name, tagline: s.en.tagline },
  id: { name: s.id.name, tagline: s.id.tagline },
})

export const getService = (slug: string) => all().find(s => s.slug === slug)
export const allServiceSlugs = () => all().map(s => s.slug)
export const listServices = (): ServiceMeta[] => all().map(meta)
export const serviceMeta = (slug: string): ServiceMeta | undefined => { const s = getService(slug); return s && meta(s) }
export function serviceNeighbours(slug: string) {
  const l = all(), i = l.findIndex(s => s.slug === slug), n = l.length
  return { prev: meta(l[(i - 1 + n) % n]), next: meta(l[(i + 1) % n]) }
}
