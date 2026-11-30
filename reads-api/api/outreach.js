import { randomUUID } from 'node:crypto'
import { cors, db, ensureSchema, tokenOk, encryptJson, decryptJson } from '../lib/common.js'

/**
 * D2C Outreach (/outreach/ page). Needs  Authorization: Bearer <token>  (from POST /api/auth).
 * Templates and send entries are encrypted (AES-256-GCM, NOTES_ENCRYPTION_KEY) before they are stored in Neon.
 *
 * GET    /api/outreach                         -> { templates: { pitch, followup, reply } | null, sends: [{ id, number, name, kind, status, createdAt }] }  newest first
 * PUT    /api/outreach?what=templates          body { pitch, followup, reply } -> { ok: true }
 * POST   /api/outreach                         body { id?, number, name?, kind, status? } -> { send }   (idempotent: same id twice = one row)
 * PUT    /api/outreach?id=<id>                 body { status } -> { send }
 * DELETE /api/outreach?id=<id>                 -> { ok: true }
 * DELETE /api/outreach?all=1                   -> { ok: true }   (clears the send history, keeps the templates)
 */
const KINDS = new Set(['pitch', 'followup', 'reply'])
const STATUSES = new Set(['pending', 'approved', 'rejected'])
const ID_RE = /^[A-Za-z0-9-]{8,64}$/
const NUMBER_RE = /^\d{8,15}$/
const MAX_TEMPLATE = 4000
const MAX_NAME = 80

const parseBody = req => (typeof req.body === 'string' ? JSON.parse(req.body || 'null') : req.body)

const shape = r => {
  const d = decryptJson(r.enc)
  return { id: r.id, number: d.number, name: typeof d.name === 'string' ? d.name : '', kind: d.kind, status: r.status, createdAt: new Date(r.created_at).toISOString() }
}

export default async function handler(req, res) {
  if (!cors(req, res)) return
  res.setHeader('Cache-Control', 'no-store')
  if (!tokenOk(req)) return res.status(401).json({ error: 'unauthorized' })
  try {
    await ensureSchema()
    const sql = db()

    if (req.method === 'GET') {
      const [tpl, rows] = await Promise.all([
        sql`SELECT enc FROM outreach_templates WHERE id = 1`,
        sql`SELECT id, status, enc, created_at FROM outreach_sends ORDER BY created_at DESC LIMIT 5000`,
      ])
      return res.status(200).json({ templates: tpl.length ? decryptJson(tpl[0].enc) : null, sends: rows.map(shape) })
    }

    if (req.method === 'POST') {
      const b = parseBody(req)
      const number = typeof b?.number === 'string' ? b.number : ''
      const status = b?.status === undefined ? 'pending' : b.status
      const name = typeof b?.name === 'string' ? b.name.trim().slice(0, MAX_NAME) : ''   // optional client / business name
      if (!NUMBER_RE.test(number) || !KINDS.has(b?.kind) || !STATUSES.has(status)) return res.status(400).json({ error: 'bad send' })
      const id = typeof b.id === 'string' && ID_RE.test(b.id) ? b.id : randomUUID()
      const rows = await sql`INSERT INTO outreach_sends (id, status, enc) VALUES (${id}, ${status}, ${encryptJson({ number, name, kind: b.kind })}) ON CONFLICT (id) DO NOTHING RETURNING id, status, enc, created_at`
      const row = rows[0] || (await sql`SELECT id, status, enc, created_at FROM outreach_sends WHERE id = ${id}`)[0]
      return res.status(200).json({ send: shape(row) })
    }

    if (req.method === 'PUT') {
      const b = parseBody(req)
      if (req.query.what === 'templates') {
        const out = {}
        for (const k of KINDS) {
          if (typeof b?.[k] !== 'string' || b[k].length > MAX_TEMPLATE) return res.status(400).json({ error: 'bad templates' })
          out[k] = b[k]
        }
        await sql`INSERT INTO outreach_templates (id, enc) VALUES (1, ${encryptJson(out)}) ON CONFLICT (id) DO UPDATE SET enc = EXCLUDED.enc, updated_at = now()`
        return res.status(200).json({ ok: true })
      }
      const id = String(req.query.id || '')
      if (!ID_RE.test(id)) return res.status(400).json({ error: 'bad id' })
      if (!STATUSES.has(b?.status)) return res.status(400).json({ error: 'bad status' })
      const rows = await sql`UPDATE outreach_sends SET status = ${b.status}, updated_at = now() WHERE id = ${id} RETURNING id, status, enc, created_at`
      return rows.length ? res.status(200).json({ send: shape(rows[0]) }) : res.status(404).json({ error: 'not found' })
    }

    if (req.method === 'DELETE') {
      if (req.query.all === '1') {
        await sql`DELETE FROM outreach_sends`
        return res.status(200).json({ ok: true })
      }
      const id = String(req.query.id || '')
      if (!ID_RE.test(id)) return res.status(400).json({ error: 'bad id' })
      await sql`DELETE FROM outreach_sends WHERE id = ${id}`
      return res.status(200).json({ ok: true })
    }

    return res.status(405).json({ error: 'method not allowed' })
  } catch (err) {
    console.error('outreach failed', err)
    return res.status(500).json({ error: String(err?.message || '').includes('NOTES_ENCRYPTION_KEY') ? 'NOTES_ENCRYPTION_KEY is not set' : 'server error' })
  }
}
