// npm run zones:apply : writes the content rewrites into vercel.json from zones.config.json
import fs from 'node:fs'
import path from 'node:path'
import { buildRewrites, root } from './zones-lib.mjs'

const file = path.join(root, 'vercel.json')
const v = JSON.parse(fs.readFileSync(file, 'utf8'))
const next = {}
for (const [k, val] of Object.entries(v)) { if (k !== 'rewrites') next[k] = val; if (k === 'redirects') next.rewrites = buildRewrites() }
if (!next.rewrites) next.rewrites = buildRewrites()
fs.writeFileSync(file, JSON.stringify(next, null, 2) + '\n')
console.log(`vercel.json: ${next.rewrites.length} rewrites written`)
