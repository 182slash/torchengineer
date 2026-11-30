// Runs before `npm run build`: vercel.json must be valid JSON and its rewrites must match zones.config.json.
import fs from 'node:fs'
import path from 'node:path'
import { buildRewrites, root, config } from './zones-lib.mjs'

let v
try { v = JSON.parse(fs.readFileSync(path.join(root, 'vercel.json'), 'utf8')) } catch (e) { console.error('vercel.json is not valid JSON:', e.message); process.exit(1) }
if (JSON.stringify(v.rewrites) !== JSON.stringify(buildRewrites())) {
  console.error('vercel.json rewrites are out of step with zones.config.json. Run: npm run zones:apply')
  process.exit(1)
}
if (/placeholder|example\.com/.test(config.contentOrigin)) console.warn('zones.config.json: contentOrigin looks like a placeholder')
if (config.contentOrigin === 'https://torch-content.vercel.app') console.warn('NOTE: contentOrigin is still the placeholder https://torch-content.vercel.app (set the real *.vercel.app URL of the torch-content project, then `npm run zones:apply`).')
console.log('zones: vercel.json OK')
