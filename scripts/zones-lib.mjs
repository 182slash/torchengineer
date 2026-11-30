// Builds the "rewrites" part of vercel.json from zones.config.json (shared by apply-zones.mjs and check-zones.mjs).
import fs from 'node:fs'
import path from 'node:path'

export const root = process.cwd()
export const config = JSON.parse(fs.readFileSync(path.join(root, 'zones.config.json'), 'utf8'))

export function buildRewrites() {
  const o = config.contentOrigin.replace(/\/+$/, '')
  const out = []
  for (const p of config.contentPrefixes) {
    // 1. the bare section, with or without slash -> always the slash form (torch-content has trailingSlash: true,
    //    so it would otherwise answer with a redirect to its own *.vercel.app address)
    out.push({ source: p, destination: `${o}${p}/` })
    // 2. nested paths WITHOUT trailing slash and without a file extension (/articles/some-slug) -> add the slash for the same reason
    out.push({ source: `${p}/:path((?:[^/.]+/)*[^/.]+)`, destination: `${o}${p}/:path/` })
    // 3. everything else under the section: with trailing slash, index.txt, images, json ...
    out.push({ source: `${p}/:path*`, destination: `${o}${p}/:path*` })
  }
  // JS / CSS / JSON feeds of torch-content (assetPrefix + /zone-content/search-index.json, content-meta.json ...)
  out.push({ source: `${config.assetNamespace}/:path*`, destination: `${o}${config.assetNamespace}/:path*` })
  // single files that keep their old address
  for (const f of config.contentFiles) out.push({ source: f, destination: `${o}${f}` })
  return out
}
