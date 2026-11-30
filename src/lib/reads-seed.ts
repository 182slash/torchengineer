/**
 * Starting offsets for the public counters. Real numbers from the API are added on top.
 * Deterministic (same page = same number on every device and every build), but uneven across pages.
 */

/** Website visits counter starts here. */
export const VISITS_BASE = 198_626

const HOUR = 3600

function fnv1a(str: string): number {
  let h = 2166136261
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) }
  return h >>> 0
}
function mulberry32(a: number) {
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Starting read time of one project / article, in seconds: somewhere between 10,000 h and 18,000 h, to the second. */
export function seedSeconds(scope: 'archive' | 'articles', slug: string): number {
  const r = mulberry32(fnv1a(`${scope}:${slug}`))()
  return Math.floor(10_000 * HOUR + r * 8_000 * HOUR)
}
