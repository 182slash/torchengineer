// Usage: node scripts/set-billing-password.mjs "new password"
// Writes the salted SHA-256 of the password into src/lib/billing-config.ts (the password itself is never stored).
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const pw = process.argv[2]
if (!pw || pw.length < 8) {
  console.error('Usage: node scripts/set-billing-password.mjs "new password"   (at least 8 characters)')
  process.exit(1)
}
const file = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src', 'lib', 'billing-config.ts')
const src = readFileSync(file, 'utf8')
const salt = /BILLING_SALT = '([^']+)'/.exec(src)?.[1]
if (!salt) { console.error('Could not find BILLING_SALT in billing-config.ts'); process.exit(1) }
const hash = createHash('sha256').update(salt + pw).digest('hex')
writeFileSync(file, src.replace(/(BILLING_PASSWORD_SHA256 = ')[0-9a-f]*(')/, `$1${hash}$2`))
console.log('Billing password updated. Rebuild the site to apply it.')
