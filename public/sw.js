/* Torch service worker (home-screen app).
 *  - pages:   network first; a copy of every page you open is kept, so it still opens offline
 *  - assets:  /_next/static is hashed (cache first); images, fonts and other site files are stale-while-revalidate
 *  - offline: a page that was never opened shows /offline.html
 *  - never touched: other origins (the reads-api, live chat, analytics), /api/, non-GET requests, range requests
 * Bump VERSION to drop every old cache. */
const VERSION = 'torch-pwa-v1'
const CORE = VERSION + '-core'
const PAGES = VERSION + '-pages'
const STATIC = VERSION + '-static'
const OFFLINE = '/offline.html'
const MAX_PAGES = 60
const MAX_STATIC = 220
const SLOW_MS = 5000   // with a saved copy at hand, give up on a slow network after this long

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CORE).then(c => c.addAll([OFFLINE, '/icon-192.png'])).then(() => self.skipWaiting()))
})

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keep = new Set([CORE, PAGES, STATIC])
    for (const k of await caches.keys()) if (k.startsWith('torch-pwa-') && !keep.has(k)) await caches.delete(k)
    await self.clients.claim()
  })())
})

async function trim(name, max) {
  const cache = await caches.open(name)
  const keys = await cache.keys()
  if (keys.length > max) await Promise.all(keys.slice(0, keys.length - max).map(k => cache.delete(k)))
}

const cacheable = res => res && res.status === 200 && res.type === 'basic'

async function page(event) {
  const req = event.request
  const cache = await caches.open(PAGES)
  const saved = await cache.match(req, { ignoreSearch: true })
  const live = fetch(req).then(res => {
    if (cacheable(res)) { event.waitUntil(cache.put(req, res.clone()).then(() => trim(PAGES, MAX_PAGES))) }
    return res
  })
  try {
    if (!saved) return await live
    return await Promise.race([live, new Promise((_, no) => setTimeout(no, SLOW_MS))])
  } catch (err) {
    live.catch(() => {})
    return saved || (await caches.match(OFFLINE)) || Response.error()
  }
}

async function cacheFirst(event) {
  const cache = await caches.open(STATIC)
  const hit = await cache.match(event.request)
  if (hit) return hit
  const res = await fetch(event.request)
  if (cacheable(res)) { event.waitUntil(cache.put(event.request, res.clone()).then(() => trim(STATIC, MAX_STATIC))) }
  return res
}

async function revalidate(event) {
  const cache = await caches.open(STATIC)
  const hit = (await cache.match(event.request)) || (await caches.match(event.request))   // any cache: the offline page's logo is saved in CORE
  const net = fetch(event.request).then(res => {
    if (cacheable(res)) cache.put(event.request, res.clone()).then(() => trim(STATIC, MAX_STATIC))
    return res
  }).catch(() => null)
  if (hit) { event.waitUntil(net); return hit }
  return (await net) || Response.error()
}

self.addEventListener('fetch', event => {
  const req = event.request
  if (req.method !== 'GET' || req.headers.has('range')) return
  const url = new URL(req.url)
  if (url.origin !== self.location.origin) return
  if (url.pathname === '/sw.js' || url.pathname.startsWith('/api/')) return
  if (req.mode === 'navigate') return event.respondWith(page(event))
  if (url.pathname.startsWith('/_next/static/')) return event.respondWith(cacheFirst(event))
  if (/\.(?:png|jpe?g|webp|avif|gif|svg|ico|woff2?|ttf|otf|css|js|json|pdf|webmanifest)$/i.test(url.pathname)) return event.respondWith(revalidate(event))
})

// The page that registers us sends its own address + the files it loaded, so a page opened for the first time also works offline.
self.addEventListener('message', event => {
  const d = event.data
  if (!d || d.type !== 'CACHE_URLS' || !Array.isArray(d.urls)) return
  event.waitUntil((async () => {
    const pages = await caches.open(PAGES), assets = await caches.open(STATIC)
    for (const u of d.urls.slice(0, 80)) {
      try {
        const url = new URL(u, self.location.origin)
        if (url.origin !== self.location.origin || url.pathname.startsWith('/api/') || url.pathname === '/sw.js') continue
        const isPage = u === d.page
        const cache = isPage ? pages : assets
        if (await cache.match(url.href)) continue
        const res = await fetch(url.href)
        if (cacheable(res)) await cache.put(url.href, res)
      } catch { /* offline or blocked: skip */ }
    }
    await trim(PAGES, MAX_PAGES); await trim(STATIC, MAX_STATIC)
  })())
})
