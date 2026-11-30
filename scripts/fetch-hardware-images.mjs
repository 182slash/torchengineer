// Downloads product photos listed in src/lib/hardware-images.json into public/hardware/<slug>/.
// Run on a machine with normal internet access:   npm run fetch:hardware
// Only fetches files that are missing (use --force to re-download).
import { readFile, writeFile, mkdir, access } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const manifest = JSON.parse(await readFile(join(root, 'src/lib/hardware-images.json'), 'utf8'))
const force = process.argv.includes('--force')
const exists = p => access(p).then(() => true, () => false)
let ok = 0, skipped = 0
const failed = []

for (const [slug, views] of Object.entries(manifest)) {
  if (slug.startsWith('_')) continue
  for (const [view, { file, src, alt = [] }] of Object.entries(views)) {
    const dest = join(root, 'public/hardware', slug, file)
    if (!force && (await exists(dest))) { skipped++; continue }
    let done = false
    for (const url of [src, ...alt]) {
      try {
        const res = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0' } })
        if (!res.ok) continue
        const type = res.headers.get('content-type') || ''
        if (!type.startsWith('image/')) continue
        await mkdir(dirname(dest), { recursive: true })
        await writeFile(dest, Buffer.from(await res.arrayBuffer()))
        console.log('✓', slug, view, '←', url)
        ok++; done = true; break
      } catch { /* try next */ }
    }
    if (!done) { failed.push(`${slug}/${view}`); console.log('✗', slug, view) }
  }
}
console.log(`\n${ok} downloaded, ${skipped} already present, ${failed.length} failed${failed.length ? ': ' + failed.join(', ') : ''}`)
if (failed.length) console.log('Failed items show a placeholder on the site. Save the photo manually to public/hardware/<slug>/<file> (names in src/lib/hardware-images.json).')
