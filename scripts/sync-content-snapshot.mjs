// npm run sync:content [source]
// Refreshes src/data/content-*.snapshot.json (the server-rendered fallback of /about/, /sitemap/ and the admin counters)
// from torch-content. source = a URL origin (default: contentOrigin of zones.config.json) or a folder with the built files
// (e.g. ../torch-content/out/zone-content). Optional: the live files are fetched at run time anyway.
import fs from 'node:fs'
import path from 'node:path'
import { config, root } from './zones-lib.mjs'

const src = (process.argv[2] || config.contentOrigin).replace(/\/+$/, '')
for (const name of ['content-meta', 'content-names']) {
  const text = /^https?:/.test(src)
    ? await fetch(`${src}${config.assetNamespace}/${name}.json`).then(r => { if (!r.ok) throw new Error(`${name}: HTTP ${r.status}`); return r.text() })
    : fs.readFileSync(path.join(src, `${name}.json`), 'utf8')
  JSON.parse(text)
  fs.writeFileSync(path.join(root, 'src', 'data', `${name}.snapshot.json`), text)
  console.log(`updated src/data/${name}.snapshot.json`)
}
