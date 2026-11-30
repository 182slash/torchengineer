import { cors, db, ensureSchema, adminConfigured, passwordOk, issueToken, tokenOk, clientKey } from '../lib/common.js'

/**
 * POST /api/auth   body { password }  -> { token, expiresAt }   (401 wrong, 429 locked out)
 * GET  /api/auth   Authorization: Bearer <token> -> { ok: true } (401 when missing / expired / forged)
 * Brute-force guard (stored in Neon, IP kept only as a hash): 5 wrong passwords per 15 min per visitor,
 * and 40 wrong passwords per 15 min in total, then everybody waits.
 */
export default async function handler(req, res) {
  if (!cors(req, res)) return
  res.setHeader('Cache-Control', 'no-store')
  if (req.method === 'GET') return tokenOk(req) ? res.status(200).json({ ok: true }) : res.status(401).json({ error: 'unauthorized' })
  if (req.method !== 'POST') return res.status(405).json({ error: 'method not allowed' })
  if (!adminConfigured()) return res.status(503).json({ error: 'ADMIN_KEY is not set on the reads-api (min 8 characters)' })
  try {
    await ensureSchema()
    const sql = db()
    const ip = clientKey(req)
    const [mine, all] = await Promise.all([
      sql`SELECT count(*)::int AS n FROM login_attempts WHERE ip_hash = ${ip} AND ok = false AND at > now() - interval '15 minutes'`,
      sql`SELECT count(*)::int AS n FROM login_attempts WHERE ok = false AND at > now() - interval '15 minutes'`,
    ])
    if (mine[0].n >= 5 || all[0].n >= 40) return res.status(429).json({ error: 'too many attempts', retryAfter: 900 })
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {}
    const ok = typeof body.password === 'string' && body.password.length > 0 && body.password.length < 500 && passwordOk(body.password)
    await sql`INSERT INTO login_attempts (ip_hash, ok) VALUES (${ip}, ${ok})`
    await sql`DELETE FROM login_attempts WHERE at < now() - interval '2 days'`
    if (!ok) return res.status(401).json({ error: 'wrong password' })
    return res.status(200).json(issueToken())
  } catch (err) {
    console.error('auth failed', err)
    return res.status(500).json({ error: 'server error' })
  }
}
