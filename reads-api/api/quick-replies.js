import { cors, db, ensureSchema, tokenOk, encryptJson, decryptJson } from '../lib/common.js'

/**
 * Quick Reply (/quick-reply/ page): the collection of message templates. Needs  Authorization: Bearer <token>  (from POST /api/auth).
 * The whole collection is one encrypted row (AES-256-GCM, NOTES_ENCRYPTION_KEY), saved as a unit when the user presses Save.
 *
 * GET  /api/quick-replies   -> { items: [{ id, category, title, body, builtin? }] | null }   (null = never saved: the page shows its built-in templates)
 * PUT  /api/quick-replies   body { items: [...] } -> { ok: true, updatedAt }
 */
const CATEGORIES = new Set(['inquiry', 'followup', 'reminder', 'billing', 'confirm', 'update', 'closing', 'other'])
const ID_RE = /^[A-Za-z0-9_-]{1,64}$/
const MAX_ITEMS = 200
const MAX_TITLE = 120
const MAX_BODY = 4000

const parseBody = req => (typeof req.body === 'string' ? JSON.parse(req.body || 'null') : req.body)

function clean(list) {
  if (!Array.isArray(list) || list.length > MAX_ITEMS) return null
  const seen = new Set()
  const out = []
  for (const it of list) {
    if (!it || typeof it.id !== 'string' || !ID_RE.test(it.id) || seen.has(it.id)) return null
    if (!CATEGORIES.has(it.category) || typeof it.title !== 'string' || typeof it.body !== 'string') return null
    if (it.title.length > MAX_TITLE || it.body.length > MAX_BODY) return null
    seen.add(it.id)
    const row = { id: it.id, category: it.category, title: it.title, body: it.body }
    if (typeof it.builtin === 'string' && ID_RE.test(it.builtin)) row.builtin = it.builtin
    out.push(row)
  }
  return out
}

export default async function handler(req, res) {
  if (!cors(req, res)) return
  res.setHeader('Cache-Control', 'no-store')
  if (!tokenOk(req)) return res.status(401).json({ error: 'unauthorized' })
  try {
    await ensureSchema()
    const sql = db()

    if (req.method === 'GET') {
      const rows = await sql`SELECT enc FROM quick_replies WHERE id = 1`
      return res.status(200).json({ items: rows.length ? clean(decryptJson(rows[0].enc)?.items) : null })
    }

    if (req.method === 'PUT') {
      const items = clean(parseBody(req)?.items)
      if (!items) return res.status(400).json({ error: 'bad templates' })
      const rows = await sql`INSERT INTO quick_replies (id, enc) VALUES (1, ${encryptJson({ items })}) ON CONFLICT (id) DO UPDATE SET enc = EXCLUDED.enc, updated_at = now() RETURNING updated_at`
      return res.status(200).json({ ok: true, updatedAt: new Date(rows[0].updated_at).toISOString() })
    }

    return res.status(405).json({ error: 'method not allowed' })
  } catch (err) {
    console.error('quick-replies failed', err)
    return res.status(500).json({ error: String(err?.message || '').includes('NOTES_ENCRYPTION_KEY') ? 'NOTES_ENCRYPTION_KEY is not set' : 'server error' })
  }
}
