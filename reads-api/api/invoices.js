import { randomUUID } from 'node:crypto'
import { cors, db, ensureSchema, tokenOk } from '../lib/common.js'
import { REPEATING, STATUSES, addCycle, cleanSnap, daysBetween, isIso, planKey, validToday } from '../lib/billing.js'

/**
 * Billing history for /billing/. Needs  Authorization: Bearer <token>  (from POST /api/auth).
 * GET    /api/invoices[?clientId=]   -> { invoices: [{ id, no, number, kind, status, clientId, planId, createdAt, updatedAt, snap }] } newest first
 * POST   /api/invoices               body { snap, status?, today? } -> { invoice, plans }
 *          Saves (or updates, keyed by the document number) one invoice / receipt. A status never goes backwards
 *          (paid stays paid). Saving the same number again (PDF, then PNG) never adds a second row: it only updates this one.
 *          A NEW invoice whose charges repeat (daily / monthly / yearly) also creates or updates the matching recurring plan(s);
 *          saving an existing number again leaves the plans alone, so a plan that was edited or deleted is never overwritten or
 *          brought back by re-downloading an old invoice. A receipt whose reference is an invoice number marks that invoice paid.
 *          -> { invoice, plans, duplicate }   (duplicate = true when the number was already in the history)
 * PUT    /api/invoices?id=<id>       body { status } -> { invoice }
 * DELETE /api/invoices?id=<id>       -> { ok: true }
 */
const COLS = 'id, no, doc_no, kind, status, client_id, plan_id, data, created_at, updated_at'
const shape = r => ({
  id: r.id, no: Number(r.no), number: r.doc_no, kind: r.kind, status: r.status, clientId: r.client_id || '', planId: r.plan_id || '',
  createdAt: new Date(r.created_at).toISOString(), updatedAt: new Date(r.updated_at).toISOString(), snap: r.data,
})

/** Creates / updates one recurring plan per repeating period used by the invoice's charges. */
async function upsertPlans(sql, snap, today) {
  const out = []
  for (const cycle of REPEATING) {
    const lines = snap.lines.filter(l => l.cycle === cycle).map(l => ({ desc: l.desc, price: l.price }))
    if (!lines.length) continue
    const key = planKey(snap, cycle)
    const dueDays = snap.issue && snap.due && daysBetween(snap.issue, snap.due) >= 0 ? Math.min(daysBetween(snap.issue, snap.due), 365) : 14
    const shared = {
      clientId: snap.clientId, client: snap.client, typeName: snap.typeName, projectName: snap.projectName, cur: snap.cur, locale: snap.locale,
      cycle, lines, dueDays, payInfo: snap.payInfo, notes: snap.notes, pattern: snap.pattern, sourceNo: snap.number,
    }
    const found = await sql`SELECT id, data FROM recurring_plans WHERE plan_key = ${key} LIMIT 1`
    if (found.length) {
      const next = { ...found[0].data, ...shared }
      await sql`UPDATE recurring_plans SET data = ${JSON.stringify(next)}::jsonb WHERE id = ${found[0].id}`
      out.push({ id: found[0].id, cycle, nextDue: next.nextDue, active: next.active !== false, created: false })
      continue
    }
    const start = snap.issue || today
    const anchorDay = Number(start.slice(8, 10))
    let nextDue = addCycle(start, cycle, anchorDay)
    while (nextDue < today) nextDue = addCycle(nextDue, cycle, anchorDay)   // a back-dated invoice does not trigger a pile of catch-up drafts
    const data = { ...shared, startDate: start, anchorDay, nextDue, active: true, generated: 0, lastRun: '' }
    const id = randomUUID()
    await sql`INSERT INTO recurring_plans (id, plan_key, data) VALUES (${id}, ${key}, ${JSON.stringify(data)}::jsonb) ON CONFLICT (plan_key) DO NOTHING`
    out.push({ id, cycle, nextDue, active: true, created: true })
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
      const cid = String(req.query.clientId || '')
      const rows = cid
        ? await sql`SELECT id, no, doc_no, kind, status, client_id, plan_id, data, created_at, updated_at FROM invoices WHERE client_id = ${cid} ORDER BY created_at DESC LIMIT 3000`
        : await sql`SELECT id, no, doc_no, kind, status, client_id, plan_id, data, created_at, updated_at FROM invoices ORDER BY created_at DESC LIMIT 3000`
      return res.status(200).json({ invoices: rows.map(shape) })
    }
    if (req.method === 'POST') {
      const body = typeof req.body === 'string' ? JSON.parse(req.body || 'null') : req.body
      const snap = cleanSnap(body?.snap)
      if (!snap) return res.status(400).json({ error: 'invalid document' })
      const status = STATUSES.includes(body?.status) ? body.status : snap.kind === 'receipt' ? 'paid' : 'issued'
      const today = validToday(body?.today) ? body.today : new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10)
      const rows = await sql`
        INSERT INTO invoices (id, doc_no, kind, status, client_id, data)
        VALUES (${randomUUID()}, ${snap.number}, ${snap.kind}, ${status}, ${snap.clientId || null}, ${JSON.stringify(snap)}::jsonb)
        ON CONFLICT (doc_no) DO UPDATE SET
          data = EXCLUDED.data, kind = EXCLUDED.kind, client_id = EXCLUDED.client_id, updated_at = now(),
          status = CASE WHEN array_position(ARRAY['draft','issued','paid'], EXCLUDED.status) >= array_position(ARRAY['draft','issued','paid'], invoices.status) THEN EXCLUDED.status ELSE invoices.status END
        RETURNING id, no, doc_no, kind, status, client_id, plan_id, data, created_at, updated_at, (xmax = 0) AS inserted`
      const inserted = rows[0].inserted === true   // false = this number was already in the history (the row above was only updated)
      if (snap.kind === 'receipt' && snap.reference) {
        await sql`UPDATE invoices SET status = 'paid', updated_at = now() WHERE kind = 'invoice' AND doc_no = ${snap.reference}`
      }
      let plans = []
      if (inserted && snap.kind === 'invoice' && snap.lines.some(l => REPEATING.has(l.cycle))) {
        // if the plans cannot be written, the invoice row is taken back too, so a retry starts clean instead of leaving an invoice without its plan
        try { plans = await upsertPlans(sql, snap, today) } catch (e) { await sql`DELETE FROM invoices WHERE id = ${rows[0].id}`; throw e }
      }
      return res.status(200).json({ invoice: shape(rows[0]), plans, duplicate: !inserted })
    }
    const id = String(req.query.id || '')
    if (!/^[A-Za-z0-9-]{8,64}$/.test(id)) return res.status(400).json({ error: 'bad id' })
    if (req.method === 'PUT') {
      const body = typeof req.body === 'string' ? JSON.parse(req.body || 'null') : req.body
      if (!STATUSES.includes(body?.status)) return res.status(400).json({ error: 'bad status' })
      const rows = await sql`UPDATE invoices SET status = ${body.status}, updated_at = now() WHERE id = ${id} RETURNING id, no, doc_no, kind, status, client_id, plan_id, data, created_at, updated_at`
      return rows.length ? res.status(200).json({ invoice: shape(rows[0]) }) : res.status(404).json({ error: 'not found' })
    }
    if (req.method === 'DELETE') {
      await sql`DELETE FROM invoices WHERE id = ${id}`
      return res.status(200).json({ ok: true })
    }
    return res.status(405).json({ error: 'method not allowed' })
  } catch (err) {
    console.error('invoices failed', err)
    return res.status(500).json({ error: 'server error' })
  }
}
