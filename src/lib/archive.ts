// Project Archive content. Deliberately high-level: implementation details are withheld.
// Each project is one JSON file in src/content/projects/<slug>.json (both `en` and `id` blocks and a `date`); the list sorts newest first.
//
// Server-only: this reads the files at build time. Client components must receive data as props
// (ProjectMeta for lists, Project for one page) so project texts never end up in the shared JS bundle.
import fs from 'node:fs'
import path from 'node:path'

export type Layer = { label: string; items: string[] }
export type ProjectText = {
  category: string
  summary: string
  overview: string[]
  concept: { vision: string; problems: string[]; approach: string }
  structure: { caption: string; layers: Layer[]; flow?: { title: string; text: string }[] }
  approach: { intro: string; principles: string[]; stack: string[] }
}
export type Project = {
  seq?: number // optional tie-breaker for projects with the same date (lower = listed first)
  slug: string; name: string; year: string; date: string // YYYY-MM-DD, newest first
  illustration?: 'ivss' | 'ai-automation' | 'signaldesk' | 'flowpilot' | 'fleetpulse' | 'carepath' | 'gridsense' | 'intelgraph' | 'dataflow'
  en: ProjectText; id: ProjectText
}
/** Light version for list pages. */
export type ProjectMeta = Omit<Project, 'en' | 'id' | 'seq' | 'illustration'> & {
  en: { category: string; summary: string; stack: string[] }
  id: { category: string; summary: string; stack: string[] }
}

export const FIRST_PAGE = 7    // projects listed in full on /archive/
export const CAROUSEL = 20     // older projects previewed in the carousel on /archive/
export const PER_PAGE = 12     // projects per page on /archive/page/N/

const DIR = path.join(process.cwd(), 'src', 'content', 'projects')

let cache: Project[] | null = null
function all(): Project[] {
  if (cache) return cache
  const list = fs.readdirSync(DIR).filter(f => f.endsWith('.json')).map(f => JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8')) as Project)
  list.sort((a, b) => (a.date === b.date ? (a.seq ?? 0) - (b.seq ?? 0) || a.slug.localeCompare(b.slug) : a.date < b.date ? 1 : -1))
  return (cache = list)
}

const meta = (p: Project): ProjectMeta => ({
  slug: p.slug, name: p.name, year: p.year, date: p.date,
  en: { category: p.en.category, summary: p.en.summary, stack: p.en.approach.stack },
  id: { category: p.id.category, summary: p.id.summary, stack: p.id.approach.stack },
})

export const projectCount = () => all().length
export const getProject = (slug: string) => all().find(p => p.slug === slug)
export const listProjects = (from = 0, to?: number): ProjectMeta[] => all().slice(from, to).map(meta)
export const allProjectSlugs = () => all().map(p => ({ slug: p.slug, date: p.date }))
/** Neighbours of one project (wraps around), metadata only. */
export function projectNeighbours(slug: string) {
  const l = all(), i = l.findIndex(p => p.slug === slug), n = l.length
  return { prev: meta(l[(i - 1 + n) % n]), next: meta(l[(i + 1) % n]) }
}
/** Number of list pages: page 1 is /archive/, pages 2+ are /archive/page/N/. */
export const projectPageCount = () => 1 + Math.max(0, Math.ceil((projectCount() - FIRST_PAGE) / PER_PAGE))
export const projectPageRange = (page: number): [number, number] => [FIRST_PAGE + (page - 2) * PER_PAGE, FIRST_PAGE + (page - 1) * PER_PAGE]
