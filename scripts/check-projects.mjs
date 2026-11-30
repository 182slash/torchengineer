// Sanity check for src/content/projects/*.json. Run: npm run check:projects
import fs from 'node:fs'
import path from 'node:path'

const dir = path.join(process.cwd(), 'src', 'content', 'projects')
const seen = new Set()
let bad = 0
const fail = (f, m) => { bad++; console.error(`${f}: ${m}`) }
for (const f of fs.readdirSync(dir).filter(x => x.endsWith('.json'))) {
  let p
  try { p = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')) } catch { fail(f, 'invalid JSON'); continue }
  if (f !== `${p.slug}.json`) fail(f, `file name must match slug "${p.slug}"`)
  if (seen.has(p.slug)) fail(f, 'duplicate slug')
  seen.add(p.slug)
  if (!p.name || !p.year) fail(f, 'missing name or year')
  if (!/^\d{4}-\d{2}-\d{2}$/.test(p.date || '')) fail(f, 'date must be YYYY-MM-DD')
  for (const l of ['en', 'id']) {
    const t = p[l]
    if (!t) { fail(f, `missing ${l} block`); continue }
    for (const k of ['category', 'summary']) if (!t[k]) fail(f, `${l}.${k} is empty`)
    if (!t.overview?.length) fail(f, `${l}.overview is empty`)
    if (!t.concept?.vision || !t.concept?.problems?.length) fail(f, `${l}.concept incomplete`)
    if (!t.structure?.layers?.length) fail(f, `${l}.structure.layers is empty`)
    if (!t.approach?.stack?.length) fail(f, `${l}.approach.stack is empty`)
  }
}
console.log(bad ? `${bad} problem(s)` : `${seen.size} projects OK`)
process.exit(bad ? 1 : 0)
