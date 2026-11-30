// Site-wide search index. Server-only: built at export time from the same data the pages render
// (translations, articles, projects, hardware), so new content is searchable automatically.
// Served as /search-index.json and fetched lazily by <SearchBar /> on first use.
import fs from 'node:fs'
import path from 'node:path'
import { translations } from '@/lib/i18n/translations'
import { PRODUCTS, tx as hwTx, CATEGORIES } from '@/lib/hardware'
import { TOOLS } from '@/lib/tools'
import type { Article } from '@/lib/articles'
import type { Project } from '@/lib/archive'
import type { Service } from '@/lib/services'
import { portfolioForSearch } from '@/lib/portfolio'

export type Kind = 'page' | 'article' | 'project' | 'product'
/** [title, subtitle, searchable text] for one language */
type Fields = [string, string, string]
export type SearchEntry = { u: string; k: Kind; en: Fields; id: Fields }

/** Every string inside a value, joined. */
function flat(v: unknown): string {
  if (v == null) return ''
  if (typeof v === 'string') return v
  if (Array.isArray(v)) return v.map(flat).join(' · ')
  if (typeof v === 'object') return Object.values(v as object).map(flat).join(' · ')
  return ''
}
const clean = (s: string) => s.replace(/\s+/g, ' ').trim()

function pageEntries(): SearchEntry[] {
  const out: SearchEntry[] = []
  const both = (u: string, pick: (t: (typeof translations)['en'], l: 'en' | 'id') => Fields) =>
    out.push({ u, k: 'page', en: pick(translations.en, 'en'), id: pick(translations.id, 'id') })
  const f = (title: string, sub: string, ...parts: unknown[]): Fields => [clean(title), clean(sub), clean(parts.map(flat).join(' · '))]

  both('/', t => f(t.hub.headline, t.hub.descriptor, t.hub.sub, t.hero.body, t.hero.typewriter, t.hero.services, t.contactSection))
  both('/about/', t => f(t.nav.about, t.about.ourStory, t.about))
  both('/services/', t => f(t.nav.services, t.services.heading, t.services.eyebrow))
  both('/archive/', t => f(t.archive.title, t.archive.eyebrow, t.archive.intro, t.archive.notice))
  both('/hardware/', t => f(t.hardware.title, t.hardware.eyebrow, t.hardware.intro))
  both('/hardware/order/', t => f(t.hardware.order.title, t.hardware.order.eyebrow, t.hardware.order.intro, t.hardware.order.requests, t.hardware.order.uses))
  both('/articles/', t => f(t.articles.title, t.articles.eyebrow, t.articles.intro, t.articles.note))
  both('/portfolio/', (t, l) => f(t.nav.portfolio, l === 'id' ? 'Proyek untuk klien' : 'Client projects', 'portfolio projects work case studies screenshots client reference portofolio proyek karya studi kasus'))
  both('/contact/', t => f(t.contactPage.title, t.contactPage.eyebrow, t.contactPage, 'support@torchengineer.com'))
  both('/privacy/', t => f(t.legal.privacy, t.legal.updated, t.legal.privacyIntro, t.legal.sections, t.legal.glance))
  both('/sitemap/', t => f(t.legal.sitemap, t.legal.pages, t.legal.sitemapIntro))
  for (const t of TOOLS) out.push({ u: t.path, k: 'page', en: [t.en.name, 'Free tool', t.en.desc], id: [t.id.name, 'Alat gratis', t.id.desc] })
  return out
}

function readDir<T>(dir: string): T[] {
  const d = path.join(process.cwd(), 'src', 'content', dir)
  return fs.readdirSync(d).filter(x => x.endsWith('.json')).map(x => JSON.parse(fs.readFileSync(path.join(d, x), 'utf8')) as T)
}

export function buildSearchIndex(): SearchEntry[] {
  const out = pageEntries()

  for (const a of readDir<Article>('articles')) {
    const mk = (l: 'en' | 'id'): Fields => [clean(a[l].title), clean(a[l].topic), clean([a[l].dek, a[l].body, a[l].takeaways].map(flat).join(' · '))]
    out.push({ u: `/articles/${a.slug}/`, k: 'article', en: mk('en'), id: mk('id') })
  }

  // one entry per service, pointing at its own page ("firewall", "chatbot", "checkout" … land on the right service)
  for (const v of readDir<Service>('services')) {
    const mk = (l: 'en' | 'id'): Fields => [clean(v[l].name), clean(v[l].tagline), clean([v[l].summary, v[l].overview, v[l].audience, v[l].deliverables, v[l].process, v[l].useCases, v[l].stack, v[l].faq].map(flat).join(' · '))]
    out.push({ u: `/services/${v.slug}/`, k: 'page', en: mk('en'), id: mk('id') })
  }

  for (const p of readDir<Project>('projects')) {
    const mk = (l: 'en' | 'id'): Fields => [p.name, clean(p[l].category), clean([p[l].summary, p[l].overview, p[l].concept, p[l].structure, p[l].approach].map(flat).join(' · '))]
    out.push({ u: `/archive/${p.slug}/`, k: 'project', en: mk('en'), id: mk('id') })
  }

  for (const p of PRODUCTS) {
    const mk = (l: 'en' | 'id'): Fields => [
      `${p.model} · ${hwTx(p.name, l)}`,
      CATEGORIES[p.category][l],
      clean([p.model, hwTx(p.tagline, l), p.overview.map(o => o[l]), p.interfaces, p.stats.map(s => `${s.label[l]} ${s.value}`),
        p.features.map(x => `${x.title[l]} ${x.text[l]}`), p.groups.map(g => g.rows.map(r => `${r.k[l]} ${hwTx(r.v, l)}`)),
        p.standards ?? [], p.certs, p.accessories ?? []].map(flat).join(' · ')),
    ]
    out.push({ u: `/hardware/${p.slug}/`, k: 'product', en: mk('en'), id: mk('id') })
  }

  // one entry per portfolio project (title, tagline and the text of the case study)
  for (const p of portfolioForSearch()) {
    const mk = (l: 'en' | 'id'): Fields => [clean(p[l].title), clean(p[l].tagline), clean([p[l].industry, p[l].summary, p[l].overview, p[l].challenge, p[l].solution, p[l].features, p[l].results.map(r => r.label), p.stack].map(flat).join(' · '))]
    out.push({ u: `/portfolio/${p.slug}/`, k: 'page', en: mk('en'), id: mk('id') })
  }

  return out
}
