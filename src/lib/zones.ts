// Zone helper. The site is ONE domain served by TWO Vercel projects (see README "Two repositories"):
//   main    = torch-main    (home, about, services, contact, privacy, sitemap, admin pages)
//   content = torch-content (/articles, /archive, /hardware, /tools)
// A link that leaves the zone must be a plain <a> (full page load): the two projects are separate Next.js apps,
// so client-side navigation / prefetch between them would fetch another app's payload and fail.
//
// SHARED CODE: identical in both repos EXCEPT the THIS_ZONE line below (see SHARED-CODE.md).
export type Zone = 'main' | 'content'
export const THIS_ZONE: Zone = 'main'

/** Path prefixes owned by the content project. Keep in sync with zones.config.json in torch-main. */
export const CONTENT_PREFIXES = ['/articles', '/archive', '/hardware', '/tools', '/vendor/pdfjs', '/zone-content']

export function zoneOf(path: string): Zone {
  const p = path.split(/[?#]/)[0]
  return CONTENT_PREFIXES.some(x => p === x || p.startsWith(x + '/')) ? 'content' : 'main'
}

/** true for an internal absolute path that is served by the other project */
export function isCrossZone(href: string): boolean {
  if (!href.startsWith('/') || href.startsWith('//')) return false
  return zoneOf(href) !== THIS_ZONE
}

/** router.push that falls back to a full page load when the target lives in the other zone */
export function goTo(router: { push: (href: string) => void }, href: string) {
  if (isCrossZone(href)) window.location.assign(href)
  else router.push(href)
}
