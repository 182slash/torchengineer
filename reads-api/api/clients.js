import { randomUUID } from 'node:crypto'
import { cors, db, ensureSchema, tokenOk } from '../lib/common.js'
import { serverToday } from '../lib/billing.js'

/**
 * Client management for the /clients/ page. Every call needs  Authorization: Bearer <token>  (from POST /api/auth).
 * GET    /api/clients            -> { clients: [...] }  newest first
 * POST   /api/clients            body = one client object, or an array (bulk import) -> { client } | { clients }
 * PUT    /api/clients?id=<id>    body = client object -> { client }
 *          The client's recurring plans keep a copy of the name / company / address / email / phone, so that copy is refreshed here:
 *          the next invoice a plan writes carries the details as they are now.
 * DELETE /api/clients?id=<id>    -> { ok: true }
 *          The client's recurring plans are stopped (active:false, stopped:true), so nothing keeps being billed to a client that no longer exists.
 */
const FIELDS = ['name', 'company', 'phone', 'email', 'address', 'project', 'domain', 'service', 'status', 'startDate', 'notes']
const STATUSES = new Set(['Lead', 'Active', 'On hold', 'Completed'])

function clean(raw) {
  if (!raw || typeof raw !== 'object') return null
  const out = {}
  for (const f of FIELDS) out[f] = typeof raw[f] === 'string' ? raw[f].trim().slice(0, f === 'notes' || f === 'address' ? 2000 : 300) : ''
  if (!out.name) return null
  if (!STATUSES.has(out.status)) out.status = 'Active'
  return out
}

const shape = r => ({ ...r.data, id: r.id, no: Number(r.no), createdAt: new Date(r.created_at).toISOString() })

export default async function handler(req, res) {
  if (!cors(req, res)) return
  res.setHeader('Cache-Control', 'no-store')
  if (!tokenOk(req)) return res.status(401).json({ error: 'unauthorized' })
  try {
    await ensureSchema()
    const sql = db()
    if (req.method === 'GET') {
      const rows = await sql`SELECT id, no, data, created_at FROM clients ORDER BY no DESC LIMIT 2000`
      return res.status(200).json({ clients: rows.map(shape) })
    }
    if (req.method === 'POST') {
      const body = typeof req.body === 'string' ? JSON.parse(req.body || 'null') : req.body
      const items = (Array.isArray(body) ? body : [body]).slice(0, 500).map(clean).filter(Boolean)
      if (!items.length) return res.status(400).json({ error: 'invalid client' })
      const made = []
      for (const data of items) {
        const rows = await sql`INSERT INTO clients (id, data) VALUES (${randomUUID()}, ${JSON.stringify(data)}::jsonb) RETURNING id, no, data, created_at`
        made.push(shape(rows[0]))
      }
      return res.status(200).json(Array.isArray(body) ? { clients: made } : { client: made[0] })
    }
    const id = String(req.query.id || '')
    if (!/^[A-Za-z0-9-]{8,64}$/.test(id)) return res.status(400).json({ error: 'bad id' })
    if (req.method === 'PUT') {
      const body = typeof req.body === 'string' ? JSON.parse(req.body || 'null') : req.body
      const data = clean(body)
      if (!data) return res.status(400).json({ error: 'invalid client' })
      const rows = await sql`UPDATE clients SET data = ${JSON.stringify(data)}::jsonb WHERE id = ${id} RETURNING id, no, data, created_at`
      if (!rows.length) return res.status(404).json({ error: 'not found' })
      const copy = { name: data.name, company: data.company, address: data.address, email: data.email, phone: data.phone }
      await sql`UPDATE recurring_plans SET data = jsonb_set(data, '{client}', ${JSON.stringify(copy)}::jsonb) WHERE data->>'clientId' = ${id}`
      return res.status(200).json({ client: shape(rows[0]) })
    }
    if (req.method === 'DELETE') {
      await sql`UPDATE recurring_plans SET data = data || ${JSON.stringify({ active: false, stopped: true, stoppedAt: serverToday() })}::jsonb WHERE data->>'clientId' = ${id} AND data->>'active' = 'true'`
      await sql`DELETE FROM clients WHERE id = ${id}`
      return res.status(200).json({ ok: true })
    }
    return res.status(405).json({ error: 'method not allowed' })
  } catch (err) {
    console.error('clients failed', err)
    return res.status(500).json({ error: 'server error' })
  }
}
