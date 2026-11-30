/** Live read-time counters. The numbers live in Neon, behind the small API in /reads-api. */

/** Base URL of the deployed reads-api (e.g. https://torch-reads.vercel.app). Empty = feature off. */
export const READS_URL = (process.env.NEXT_PUBLIC_READS_URL || '').replace(/\/+$/, '')

export type ReadsScope = 'archive' | 'articles'
export type ReadsTarget = { scope: ReadsScope; slug: string | null }

/**
 * Maps a pathname to what it shows:
 *  /archive/, /archive/page/2/  -> all projects      (slug null)
 *  /archive/<slug>/             -> that project
 *  /articles/, /articles/page/2/ -> all articles     (slug null)
 *  /articles/<slug>/            -> that article
 * Anything else -> null (the normal clock stays).
 */
export function targetOf(pathname: string | null): ReadsTarget | null {
  const seg = (pathname || '').split('/').filter(Boolean)
  if (seg[0] !== 'archive' && seg[0] !== 'articles') return null
  const scope: ReadsScope = seg[0]
  if (seg.length === 1 || seg[1] === 'page') return { scope, slug: null }
  return seg.length === 2 ? { scope, slug: seg[1] } : null
}

const pad = (n: number) => String(n).padStart(2, '0')

/** 3725 -> "1h 02m 05s" */
export function formatDuration(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds))
  return `${Math.floor(s / 3600)}h ${pad(Math.floor((s % 3600) / 60))}m ${pad(s % 60)}s`
}

type Seeds = Record<ReadsScope, { total: number; slugs: Record<string, number> }>
let seedsPromise: Promise<Seeds | null> | null = null

/** Starting offsets (built at deploy time from the content files). Fetched once, then cached. */
export function loadSeeds(): Promise<Seeds | null> {
  if (!seedsPromise) {
    seedsPromise = fetch('/reads-seeds.json').then(r => (r.ok ? (r.json() as Promise<Seeds>) : null)).catch(() => { seedsPromise = null; return null })
  }
  return seedsPromise
}

/** Starting seconds for a page, or for the whole scope when slug is null. */
export function baseFor(seeds: Seeds | null, t: ReadsTarget): number {
  const s = seeds?.[t.scope]
  if (!s) return 0
  return t.slug ? s.slugs[t.slug] ?? 0 : s.total
}
