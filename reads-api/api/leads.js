import { randomUUID } from 'node:crypto'
import { clientKey, cors, db, ensureSchema, tokenOk } from '../lib/common.js'

/**
 * Leads inbox for the /leads/ page.
 * POST   /api/leads            PUBLIC (origin allow-list + rate limit): called by the contact / hardware / website forms after the e-mail is sent.
 * GET    /api/leads            -> { leads: [...] } newest first                    (Bearer token)
 * PUT    /api/leads?id=<id>    body { status?, notes?, clientId? } -> { lead }     (Bearer token)
 * DELETE /api/leads?id=<id>    -> { ok: true }                                     (Bearer token)
 */
const SOURCES = new Set(['contact', 'hardware', 'website'])
const STATUSES = new Set(['new', 'contacted', 'quoted', 'won', 'lost'])
const MAX_PER_HOUR = 6          // per visitor (hashed IP)

const str = (v, n) => (typeof v === 'string' ? v.trim().slice(0, n) : '')

function cleanNew(raw) {
  if (!raw || typeof raw !== 'object') return null
  const source = SOURCES.has(raw.source) ? raw.source : null
  const data = {
    name: str(raw.name, 200), company: str(raw.company, 200), phone: str(raw.phone, 60), email: str(raw.email, 200),
    subject: str(raw.subject, 300), message: str(raw.message, 6000), notes: '', clientId: '',
  }
  if (!source || !data.name || (!data.email && !data.phone)) return null
  return { source, data }
}

const shape = r => ({ ...r.data, id: r.id, no: Number(r.no), source: r.source, status: r.status, createdAt: new Date(r.created_at).toISOString(), updatedAt: new Date(r.updated_at).toISOString() })

export default async function handler(req, res) {
  if (!cors(req, res)) return
  res.setHeader('Cache-Control', 'no-store')
  try {
    await ensureSchema()
    const sql = db()

    if (req.method === 'POST') {   // public: a visitor's form submission
      const body = typeof req.body === 'string' ? JSON.parse(req.body || 'null') : req.body
      const lead = cleanNew(body)
      if (!lead) return res.status(400).json({ error: 'invalid lead' })
      const ip = clientKey(req)
      const [{ n }] = await sql`SELECT count(*)::int AS n FROM leads WHERE ip_hash = ${ip} AND created_at > now() - interval '1 hour'`
      if (n >= MAX_PER_HOUR) return res.status(429).json({ error: 'slow down' })
      await sql`INSERT INTO leads (id, source, ip_hash, data) VALUES (${randomUUID()}, ${lead.source}, ${ip}, ${JSON.stringify(lead.data)}::jsonb)`
      return res.status(200).json({ ok: true })
    }

    if (!tokenOk(req)) return res.status(401).json({ error: 'unauthorized' })
    if (req.method === 'GET') {
      const rows = await sql`SELECT id, no, source, status, data, created_at, updated_at FROM leads ORDER BY created_at DESC LIMIT 1000`
      return res.status(200).json({ leads: rows.map(shape) })
    }
    const id = String(req.query.id || '')
    if (!/^[A-Za-z0-9-]{8,64}$/.test(id)) return res.status(400).json({ error: 'bad id' })
    if (req.method === 'PUT') {
      const body = (typeof req.body === 'string' ? JSON.parse(req.body || 'null') : req.body) || {}
      const cur = await sql`SELECT data, status FROM leads WHERE id = ${id}`
      if (!cur.length) return res.status(404).json({ error: 'not found' })
      const data = { ...cur[0].data }
      if (typeof body.notes === 'string') data.notes = body.notes.trim().slice(0, 4000)
      if (typeof body.clientId === 'string') data.clientId = body.clientId.slice(0, 64)
      const status = STATUSES.has(body.status) ? body.status : cur[0].status
      const rows = await sql`UPDATE leads SET data = ${JSON.stringify(data)}::jsonb, status = ${status}, updated_at = now() WHERE id = ${id} RETURNING id, no, source, status, data, created_at, updated_at`
      return res.status(200).json({ lead: shape(rows[0]) })
    }
    if (req.method === 'DELETE') {
      await sql`DELETE FROM leads WHERE id = ${id}`
      return res.status(200).json({ ok: true })
    }
    return res.status(405).json({ error: 'method not allowed' })
  } catch (err) {
    console.error('leads failed', err)
    return res.status(500).json({ error: 'server error' })
  }
}
