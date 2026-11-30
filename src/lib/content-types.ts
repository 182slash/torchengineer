// Shapes of the data torch-main receives from torch-content (articles / projects / hardware / names).
// Type-only copies of the "meta" types in torch-content (src/lib/articles.ts, src/lib/archive.ts): keep them in step (see SHARED-CODE.md).
export type ArticleMeta = {
  slug: string; date: string; readMin: number; image: string
  imageAlt: { en: string; id: string }
  en: { topic: string; title: string; dek: string }
  id: { topic: string; title: string; dek: string }
}
export type ProjectMeta = {
  slug: string; name: string; year: string; date: string
  en: { category: string; summary: string; stack: string[] }
  id: { category: string; summary: string; stack: string[] }
}
export type HardwareLink = { slug: string; model: string }

/** /zone-content/content-meta.json: the 30 newest articles and projects + all hardware products (HTML sitemap). */
export type ContentMeta = { articles: ArticleMeta[]; projects: ProjectMeta[]; hardware: HardwareLink[] }
/** /zone-content/content-names.json: names only (About page, admin read counters). */
export type ContentNames = { projects: { slug: string; name: string; en: string; id: string }[]; articles: { slug: string; name: string }[] }
