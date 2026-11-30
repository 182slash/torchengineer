// Makes 640x400 thumbnails in public/articles/thumbs for every image in public/articles (skips ones that exist).
// Run after adding an article image:  npm run thumbs
import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'

const src = path.join(process.cwd(), 'public', 'articles')
const out = path.join(src, 'thumbs')
fs.mkdirSync(out, { recursive: true })
let n = 0
for (const f of fs.readdirSync(src)) {
  if (!/\.(webp|png|jpe?g)$/i.test(f)) continue
  const dest = path.join(out, f.replace(/\.(png|jpe?g)$/i, '.webp'))
  if (fs.existsSync(dest) && fs.statSync(dest).mtimeMs >= fs.statSync(path.join(src, f)).mtimeMs) continue
  await sharp(path.join(src, f)).resize(640, 400, { fit: 'cover' }).webp({ quality: 82 }).toFile(dest)
  n++
}
console.log(`thumbnails written: ${n}`)
