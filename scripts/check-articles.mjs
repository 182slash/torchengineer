// Sanity check for src/content/articles/*.json. Run: npm run check:articles
import fs from 'node:fs'
import path from 'node:path'

const dir = path.join(process.cwd(), 'src', 'content', 'articles')
const pub = path.join(process.cwd(), 'public')
const seen = new Set()
let bad = 0
const fail = (f, m) => { bad++; console.error(`${f}: ${m}`) }
for (const f of fs.readdirSync(dir).filter(x => x.endsWith('.json'))) {
  let a
  try { a = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')) } catch (e) { fail(f, 'invalid JSON'); continue }
  if (f !== `${a.slug}.json`) fail(f, `file name must match slug "${a.slug}"`)
  if (seen.has(a.slug)) fail(f, 'duplicate slug')
  seen.add(a.slug)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(a.date || '')) fail(f, 'date must be YYYY-MM-DD')
  if (!a.readMin) fail(f, 'missing readMin')
  if (!a.image || !fs.existsSync(path.join(pub, a.image))) fail(f, `image not found: ${a.image}`)
  if (!a.imageAlt?.en || !a.imageAlt?.id) fail(f, 'imageAlt needs en and id')
  for (const l of ['en', 'id']) {
    const t = a[l]
    if (!t) { fail(f, `missing ${l} block`); continue }
    for (const k of ['topic', 'title', 'dek']) if (!t[k]) fail(f, `${l}.${k} is empty`)
    if (!Array.isArray(t.body) || !t.body.length) fail(f, `${l}.body is empty`)
    if (!Array.isArray(t.takeaways) || !t.takeaways.length) fail(f, `${l}.takeaways is empty`)
  }
}
console.log(bad ? `${bad} problem(s)` : `${seen.size} articles OK`)
process.exit(bad ? 1 : 0)
