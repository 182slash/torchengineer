import { randomUUID } from 'node:crypto'
import { cors, db, ensureSchema, tokenOk, encryptJson, decryptJson } from '../lib/common.js'

/**
 * Company notes for the /notes/ page. Needs  Authorization: Bearer <token>  (from POST /api/auth).
 * Title + body are encrypted (AES-256-GCM) before they are stored in Neon.
 * GET    /api/notes            -> { notes: [{ id, title, body, clientIds, pinned, createdAt, updatedAt }] }  pinned first, then newest edit
 * POST   /api/notes            body { title, body, clientIds?, pinned } -> { note }   (clientIds = clients this note is linked to; stored inside the encrypted blob)
 * PUT    /api/notes?id=<id>    body { title, body, pinned } -> { note }
 * DELETE /api/notes?id=<id>    -> { ok: true }
 */
const clean = raw => {
  if (!raw || typeof raw !== 'object') return null
  const title = typeof raw.title === 'string' ? raw.title.trim().slice(0, 200) : ''
  const body = typeof raw.body === 'string' ? raw.body.slice(0, 100000) : ''
  if (!title && !body.trim()) return null
  const clientIds = [...new Set((Array.isArray(raw.clientIds) ? raw.clientIds : []).filter(x => typeof x === 'string' && /^[A-Za-z0-9-]{8,64}$/.test(x)))].slice(0, 20)
  return { title, body, clientIds, pinned: raw.pinned === true }
}

const shape = r => {
  let d
  try { d = decryptJson(r.enc) } catch (err) {   // one note that cannot be read (older key, damaged row) must not break the whole list
    console.error('note unreadable', r.id, err?.message)
    d = { title: 'Unreadable note', body: 'This note could not be decrypted (encryption key changed or data damaged). It is still stored; restore the original NOTES_ENCRYPTION_KEY to read it.', clientIds: [] }
  }
  return { id: r.id, title: d.title, body: d.body, clientIds: Array.isArray(d.clientIds) ? d.clientIds : [], pinned: r.pinned, createdAt: new Date(r.created_at).toISOString(), updatedAt: new Date(r.updated_at).toISOString() }
}

export default async function handler(req, res) {
  if (!cors(req, res)) return
  res.setHeader('Cache-Control', 'no-store')
  if (!tokenOk(req)) return res.status(401).json({ error: 'unauthorized' })
  try {
    await ensureSchema()
    const sql = db()
    if (req.method === 'GET') {
      const rows = await sql`SELECT id, pinned, enc, created_at, updated_at FROM notes ORDER BY pinned DESC, updated_at DESC LIMIT 2000`
      return res.status(200).json({ notes: rows.map(shape) })
    }
    if (req.method === 'POST') {
      const body = typeof req.body === 'string' ? JSON.parse(req.body || 'null') : req.body
      const n = clean(body)
      if (!n) return res.status(400).json({ error: 'empty note' })
      const rows = await sql`INSERT INTO notes (id, pinned, enc) VALUES (${randomUUID()}, ${n.pinned}, ${encryptJson({ title: n.title, body: n.body, clientIds: n.clientIds })}) RETURNING id, pinned, enc, created_at, updated_at`
      return res.status(200).json({ note: shape(rows[0]) })
    }
    const id = String(req.query.id || '')
    if (!/^[A-Za-z0-9-]{8,64}$/.test(id)) return res.status(400).json({ error: 'bad id' })
    if (req.method === 'PUT') {
      const body = typeof req.body === 'string' ? JSON.parse(req.body || 'null') : req.body
      const n = clean(body)
      if (!n) return res.status(400).json({ error: 'empty note' })
      const rows = await sql`UPDATE notes SET pinned = ${n.pinned}, enc = ${encryptJson({ title: n.title, body: n.body, clientIds: n.clientIds })}, updated_at = now() WHERE id = ${id} RETURNING id, pinned, enc, created_at, updated_at`
      return rows.length ? res.status(200).json({ note: shape(rows[0]) }) : res.status(404).json({ error: 'not found' })
    }
    if (req.method === 'DELETE') {
      await sql`DELETE FROM notes WHERE id = ${id}`
      return res.status(200).json({ ok: true })
    }
    return res.status(405).json({ error: 'method not allowed' })
  } catch (err) {
    console.error('notes failed', err)
    return res.status(500).json({ error: String(err?.message || '').includes('NOTES_ENCRYPTION_KEY') ? 'NOTES_ENCRYPTION_KEY is not set' : 'server error' })
  }
}
