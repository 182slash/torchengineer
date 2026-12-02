import { randomUUID } from 'node:crypto'
import { cors, db, ensureSchema, tokenOk } from '../lib/common.js'
import { CYCLES, REPEATING, addCycle, addDays, cleanPlanLines, isIso, issueNumber, nextFuture, serverToday, str, validToday } from '../lib/billing.js'

/**
 * Recurring invoice plans for /recurring/. Needs  Authorization: Bearer <token>  (from POST /api/auth).
 * Plans are created by /api/invoices when a saved invoice has repeating charges (daily / monthly / yearly).
 * GET    /api/recurring                      -> { plans: [{ id, no, createdAt, ...plan }] }
 * POST   /api/recurring?action=run&today=YYYY-MM-DD
 *          Called when the Recurring page opens: for every active plan whose next date has come, writes a DRAFT invoice
 *          per missed period (max 24 per plan per call) and moves the plan forward. Safe to call from two tabs at once:
 *          a plan only moves forward if its next date is still the one that was read, so a period is never billed twice.
 *          -> { created: [{ number, planId, issue }], checked }
 * PUT    /api/recurring?id=<id>              body { active?, stop?, today?, cycle?, nextDue?, dueDays?, lines?, projectName?, notes?, payInfo? } -> { plan }
 *          active:false pauses a plan, active:true resumes it (a plan that was paused or stopped jumps to its next FUTURE date: the periods
 *          it missed are not billed afterwards). stop:true ends it for good (active:false + stopped:true): it creates nothing from the next
 *          period on, until someone restarts it with active:true. lines = [{ desc, price }] replaces the charges. 409 = another plan
 *          already has this client + project + period.
 * DELETE /api/recurring?id=<id>              -> { ok: true }   (invoices already created are kept)
 */
const shape = r => ({ ...r.data, id: r.id, no: Number(r.no), createdAt: new Date(r.created_at).toISOString() })
const MAX_PER_RUN = 24
const ID_RE = /^[A-Za-z0-9-]{8,64}$/

async function run(sql, today) {
  const due = await sql`SELECT id, no, data, created_at FROM recurring_plans WHERE data->>'active' = 'true' AND data->>'nextDue' <= ${today} ORDER BY data->>'nextDue'`
  const created = []
  for (const row of due) {
    const p = row.data
    let next = p.nextDue
    for (let i = 0; i < MAX_PER_RUN && next <= today; i++) {
      const after = addCycle(next, p.cycle, p.anchorDay)
      const moved = { ...p, nextDue: after, generated: (p.generated || 0) + 1, lastRun: today }
      // claim this period: only one caller can move the plan from `next` to `after`
      const claim = await sql`UPDATE recurring_plans SET data = ${JSON.stringify(moved)}::jsonb WHERE id = ${row.id} AND data->>'nextDue' = ${next} RETURNING id`
      if (!claim.length) break
      const number = issueNumber('invoice')
      const snap = {
        kind: 'invoice', number, locale: p.locale, cur: p.cur, issue: next, due: addDays(next, p.dueDays ?? 14), paidOn: next,
        clientId: p.clientId || '', client: p.client, typeName: p.typeName || '', projectName: p.projectName || '',
        lines: p.lines.map(l => ({ desc: l.desc, price: l.price, cycle: p.cycle })), method: '', reference: '', payInfo: p.payInfo || '', notes: p.notes || '', pattern: p.pattern || 'circuit',
      }
      try {
        await sql`INSERT INTO invoices (id, doc_no, kind, status, client_id, plan_id, data) VALUES (${randomUUID()}, ${number}, 'invoice', 'draft', ${snap.clientId || null}, ${row.id}, ${JSON.stringify(snap)}::jsonb)`
      } catch (e) {
        await sql`UPDATE recurring_plans SET data = ${JSON.stringify(p)}::jsonb WHERE id = ${row.id} AND data->>'nextDue' = ${after}`   // put the plan back so the period is not lost
        throw e
      }
      created.push({ number, planId: row.id, issue: next })
      p.nextDue = after; p.generated = moved.generated; p.lastRun = today
      next = after
    }
  }
  return { created, checked: due.length }
}

export default async function handler(req, res) {
  if (!cors(req, res)) return
  res.setHeader('Cache-Control', 'no-store')
  if (!tokenOk(req)) return res.status(401).json({ error: 'unauthorized' })
  try {
    await ensureSchema()
    const sql = db()
    if (req.method === 'GET') {
      const rows = await sql`SELECT id, no, data, created_at FROM recurring_plans ORDER BY data->>'nextDue' ASC LIMIT 1000`
      return res.status(200).json({ plans: rows.map(shape) })
    }
    if (req.method === 'POST') {
      if (req.query.action !== 'run') return res.status(400).json({ error: 'unknown action' })
      const today = String(req.query.today || '')
      if (!validToday(today)) return res.status(400).json({ error: 'bad today' })
      return res.status(200).json(await run(sql, today))
    }
    const id = String(req.query.id || '')
    if (!ID_RE.test(id)) return res.status(400).json({ error: 'bad id' })
    if (req.method === 'PUT') {
      const body = typeof req.body === 'string' ? JSON.parse(req.body || 'null') : req.body
      const rows = await sql`SELECT id, no, data, created_at FROM recurring_plans WHERE id = ${id}`
      if (!rows.length) return res.status(404).json({ error: 'not found' })
      const p = { ...rows[0].data }
      const today = validToday(body?.today) ? body.today : serverToday()
      if (typeof body?.active === 'boolean') {
        p.active = body.active
        if (body.active) { p.stopped = false; delete p.stoppedAt; p.nextDue = nextFuture(p.nextDue, p.cycle, p.anchorDay, today) }
      }
      if (body?.stop === true) { p.active = false; p.stopped = true; p.stoppedAt = today }
      if (body?.cycle !== undefined) { if (!REPEATING.has(body.cycle)) return res.status(400).json({ error: 'bad cycle' }); p.cycle = body.cycle }
      if (body?.nextDue !== undefined) { if (!isIso(body.nextDue)) return res.status(400).json({ error: 'bad date' }); p.nextDue = body.nextDue; p.anchorDay = Number(body.nextDue.slice(8, 10)) }
      if (body?.dueDays !== undefined) { const n = Number(body.dueDays); if (!Number.isInteger(n) || n < 0 || n > 365) return res.status(400).json({ error: 'bad due days' }); p.dueDays = n }
      if (body?.lines !== undefined) { const l = cleanPlanLines(body.lines); if (!l) return res.status(400).json({ error: 'bad lines' }); p.lines = l }
      if (typeof body?.projectName === 'string') p.projectName = str(body.projectName, 300)
      if (typeof body?.notes === 'string') p.notes = str(body.notes, 4000)
      if (typeof body?.payInfo === 'string') p.payInfo = str(body.payInfo, 2000)
      const key = `${p.clientId || `n:${String(p.client?.name || '').toLowerCase()}|${String(p.client?.company || '').toLowerCase()}`}|${p.cycle}|${String(p.projectName || '').toLowerCase()}`
      let out
      try {
        out = await sql`UPDATE recurring_plans SET data = ${JSON.stringify(p)}::jsonb, plan_key = ${key} WHERE id = ${id} RETURNING id, no, data, created_at`
      } catch (e) {
        if (e?.code === '23505') return res.status(409).json({ error: 'duplicate plan' })   // another plan already has this client + project + period
        throw e
      }
      return res.status(200).json({ plan: shape(out[0]) })
    }
    if (req.method === 'DELETE') {
      await sql`DELETE FROM recurring_plans WHERE id = ${id}`
      return res.status(200).json({ ok: true })
    }
    return res.status(405).json({ error: 'method not allowed' })
  } catch (err) {
    console.error('recurring failed', err)
    return res.status(500).json({ error: 'server error' })
  }
}
