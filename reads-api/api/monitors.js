import { randomUUID } from 'node:crypto'
import dns from 'node:dns/promises'
import net from 'node:net'
import tls from 'node:tls'
import { cors, db, ensureSchema, tokenOk } from '../lib/common.js'

/**
 * Uptime & renewals monitor for the /monitor/ page. Everything except the cron call needs  Authorization: Bearer <token>.
 * GET    /api/monitors                      -> { monitors: [...] }  each with its last check, 7-day uptime and the 30 latest results
 * POST   /api/monitors                      body = { name, url, clientId?, domainExpiry?, hostingExpiry?, notes? } (one object or an array) -> { monitor } | { monitors }
 * PUT    /api/monitors?id=<id>              body = same fields -> { monitor }
 * DELETE /api/monitors?id=<id>              -> { ok: true }
 * POST   /api/monitors?action=check[&id=]   runs the checks now (all monitors, or one) -> { monitors: [...] }
 * GET    /api/monitors?action=cron          called by Vercel Cron with  Authorization: Bearer <CRON_SECRET>  -> { checked: n }
 *
 * A check = HTTP GET (redirects followed, max 4 hops, 6 s) + the TLS certificate's end date + (at most once a day) the domain's
 * expiry from RDAP. The target must be a public http(s) address: private / loopback / link-local ranges are refused (SSRF guard).
 */
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/
const FIELDS = ['name', 'url', 'clientId', 'domainExpiry', 'hostingExpiry', 'notes']
const UA = 'TorchWatchTower/1.0 (+https://www.torchengineer.com)'
const KEEP = 300

function cleanUrl(v) {
  let s = typeof v === 'string' ? v.trim().slice(0, 300) : ''
  if (!s) return ''
  if (!/^https?:\/\//i.test(s)) s = 'https://' + s
  try { const u = new URL(s); return /^https?:$/.test(u.protocol) && u.hostname.includes('.') ? u.toString() : '' } catch { return '' }
}

function clean(raw) {
  if (!raw || typeof raw !== 'object') return null
  const out = {}
  for (const f of FIELDS) out[f] = typeof raw[f] === 'string' ? raw[f].trim().slice(0, f === 'notes' ? 1000 : 300) : ''
  out.url = cleanUrl(raw.url)
  if (!out.url) return null
  if (!out.name) out.name = new URL(out.url).hostname.replace(/^www\./, '')
  for (const f of ['domainExpiry', 'hostingExpiry']) if (!DATE_RE.test(out[f])) out[f] = ''
  if (raw.domainAuto && typeof raw.domainAuto === 'object') out.domainAuto = raw.domainAuto   // kept across edits (set only by the server)
  return out
}

/* ── network helpers ─────────────────────────────────────────────────────────────────────────────────────────────── */

function privateIp(ip) {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split('.').map(Number)
    return a === 0 || a === 10 || a === 127 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127) || a >= 224
  }
  const v = ip.toLowerCase()
  if (v.startsWith('::ffff:')) return privateIp(v.slice(7))
  return v === '::1' || v === '::' || v.startsWith('fc') || v.startsWith('fd') || v.startsWith('fe8') || v.startsWith('fe9') || v.startsWith('fea') || v.startsWith('feb')
}

async function assertPublic(host) {
  if (net.isIP(host)) { if (privateIp(host)) throw new Error('private address'); return }
  const all = await dns.lookup(host, { all: true })
  if (!all.length || all.some(a => privateIp(a.address))) throw new Error('private address')
}

/** GET with manual redirects so every hop is checked. Returns { code, ms }. */
async function httpCheck(startUrl) {
  const t0 = Date.now()
  const ctl = new AbortController()
  const timer = setTimeout(() => ctl.abort(), 6000)
  try {
    let url = startUrl
    for (let hop = 0; hop < 5; hop++) {
      const u = new URL(url)
      if (u.port && u.port !== '80' && u.port !== '443') throw new Error('port not allowed')
      await assertPublic(u.hostname)
      const r = await fetch(url, { method: 'GET', redirect: 'manual', signal: ctl.signal, headers: { 'User-Agent': UA, Accept: 'text/html,*/*' } })
      r.body?.cancel().catch(() => {})
      const loc = r.headers.get('location')
      if (r.status >= 300 && r.status < 400 && loc) { url = new URL(loc, url).toString(); continue }
      return { code: r.status, ms: Date.now() - t0 }
    }
    throw new Error('too many redirects')
  } finally { clearTimeout(timer) }
}

/** End date (YYYY-MM-DD) of the site's TLS certificate, or null. Expired certificates are still read. */
function sslExpiry(urlStr) {
  return new Promise(resolve => {
    let u
    try { u = new URL(urlStr) } catch { return resolve(null) }
    if (u.protocol !== 'https:') return resolve(null)
    let done = false
    const finish = v => { if (!done) { done = true; try { sock.destroy() } catch { /* ignore */ } resolve(v) } }
    const sock = tls.connect({ host: u.hostname, port: 443, servername: u.hostname, rejectUnauthorized: false, timeout: 4000 }, () => {
      const c = sock.getPeerCertificate()
      const d = c && c.valid_to ? new Date(c.valid_to) : null
      finish(d && !isNaN(d) ? d.toISOString().slice(0, 10) : null)
    })
    sock.on('error', () => finish(null))
    sock.on('timeout', () => finish(null))
  })
}

const SLD = /^(co|or|ac|go|web|my|biz|sch|net|com|org|gov|edu)\.[a-z]{2}$/
function registrable(host) {
  const p = host.toLowerCase().replace(/^www\./, '').split('.')
  const tail2 = p.slice(-2).join('.')
  return SLD.test(tail2) && p.length >= 3 ? p.slice(-3).join('.') : tail2
}

/** Domain expiry from RDAP (best effort: not every registry supports it, e.g. some country domains). */
async function rdapExpiry(host) {
  try {
    const r = await fetch(`https://rdap.org/domain/${registrable(host)}`, { signal: AbortSignal.timeout(3000), headers: { Accept: 'application/rdap+json', 'User-Agent': UA } })
    if (!r.ok) return null
    const j = await r.json()
    const ev = (j.events || []).find(e => /expiration/i.test(e.eventAction))
    const d = ev ? new Date(ev.eventDate) : null
    return d && !isNaN(d) ? d.toISOString().slice(0, 10) : null
  } catch { return null }
}

/* ── one check ───────────────────────────────────────────────────────────────────────────────────────────────────── */

async function runCheck(sql, row) {
  const data = row.data
  const host = new URL(data.url).hostname
  const needRdap = !data.domainAuto || Date.now() - Date.parse(data.domainAuto.at || 0) > 20 * 3600 * 1000
  const [http, ssl, rdap] = await Promise.all([
    httpCheck(data.url).catch(e => ({ code: null, ms: null, error: String(e?.message || e).slice(0, 120) })),
    sslExpiry(data.url),
    needRdap ? rdapExpiry(host) : Promise.resolve(undefined),
  ])
  const ok = http.code != null && (http.code < 400 || http.code === 401 || http.code === 403)   // 401 / 403 = reachable, just protected
  await sql`INSERT INTO monitor_checks (monitor_id, ok, code, ms, ssl_expires, error) VALUES (${row.id}, ${ok}, ${http.code}, ${http.ms}, ${ssl}, ${http.error || null})`
  await sql`DELETE FROM monitor_checks WHERE monitor_id = ${row.id} AND id < COALESCE((SELECT id FROM monitor_checks WHERE monitor_id = ${row.id} ORDER BY id DESC OFFSET ${KEEP - 1} LIMIT 1), 0)`
  if (rdap !== undefined) {
    const next = { ...data, domainAuto: { date: rdap, at: new Date().toISOString() } }
    await sql`UPDATE monitors SET data = ${JSON.stringify(next)}::jsonb WHERE id = ${row.id}`
  }
}

/* ── list ────────────────────────────────────────────────────────────────────────────────────────────────────────── */

async function listMonitors(sql) {
  const rows = await sql`SELECT id, no, data, created_at FROM monitors ORDER BY no ASC LIMIT 200`
  const latest = await sql`SELECT DISTINCT ON (monitor_id) monitor_id, at, ok, code, ms, to_char(ssl_expires, 'YYYY-MM-DD') AS ssl_expires, error FROM monitor_checks ORDER BY monitor_id, at DESC`
  const recent = await sql`SELECT monitor_id, at, ok, ms FROM monitor_checks WHERE at > now() - interval '7 days' ORDER BY at DESC LIMIT 8000`
  const last = new Map(latest.map(r => [r.monitor_id, r]))
  const by = new Map()
  for (const r of recent) { if (!by.has(r.monitor_id)) by.set(r.monitor_id, []); by.get(r.monitor_id).push(r) }
  return rows.map(r => {
    const l = last.get(r.id)
    const week = by.get(r.id) || []
    const { domainAuto, ...data } = r.data
    return {
      ...data, id: r.id, no: Number(r.no), createdAt: new Date(r.created_at).toISOString(),
      domainAuto: domainAuto?.date || '',
      last: l ? { at: new Date(l.at).toISOString(), ok: l.ok, code: l.code, ms: l.ms, sslExpires: l.ssl_expires || '', error: l.error || '' } : null,
      uptime: week.length ? Math.round((week.filter(x => x.ok).length / week.length) * 1000) / 10 : null,
      checks7d: week.length,
      recent: week.slice(0, 30).reverse().map(x => ({ ok: x.ok, ms: x.ms })),
    }
  })
}

async function checkAll(sql, onlyId) {
  const rows = onlyId
    ? await sql`SELECT id, data FROM monitors WHERE id = ${onlyId}`
    : await sql`SELECT id, data FROM monitors ORDER BY no ASC LIMIT 60`
  await Promise.all(rows.map(r => runCheck(sql, r).catch(err => console.error('check failed', r.id, err))))
  return rows.length
}

const readBody = req => (typeof req.body === 'string' ? JSON.parse(req.body || 'null') : req.body)

export default async function handler(req, res) {
  // Vercel Cron: no browser origin, authenticated by CRON_SECRET instead of the admin token
  const cronOk = !!process.env.CRON_SECRET && req.headers.authorization === `Bearer ${process.env.CRON_SECRET}`
  if (req.query.action === 'cron') {
    if (!cronOk) return res.status(401).json({ error: 'unauthorized' })
    try { await ensureSchema(); return res.status(200).json({ checked: await checkAll(db()) }) } catch (err) { console.error('cron failed', err); return res.status(500).json({ error: 'server error' }) }
  }

  if (!cors(req, res)) return
  res.setHeader('Cache-Control', 'no-store')
  if (!tokenOk(req)) return res.status(401).json({ error: 'unauthorized' })
  try {
    await ensureSchema()
    const sql = db()
    const id = String(req.query.id || '')
    if (id && !/^[A-Za-z0-9-]{8,64}$/.test(id)) return res.status(400).json({ error: 'bad id' })

    if (req.method === 'GET') return res.status(200).json({ monitors: await listMonitors(sql) })

    if (req.method === 'POST' && req.query.action === 'check') {
      await checkAll(sql, id || undefined)
      return res.status(200).json({ monitors: await listMonitors(sql) })
    }
    if (req.method === 'POST') {
      const body = readBody(req)
      const items = (Array.isArray(body) ? body : [body]).slice(0, 100).map(clean).filter(Boolean)
      if (!items.length) return res.status(400).json({ error: 'invalid monitor (a public website address is required)' })
      const made = []
      for (const data of items) {
        const rows = await sql`INSERT INTO monitors (id, data) VALUES (${randomUUID()}, ${JSON.stringify(data)}::jsonb) RETURNING id`
        made.push(rows[0].id)
      }
      const all = await listMonitors(sql)
      const mine = all.filter(m => made.includes(m.id))
      return res.status(200).json(Array.isArray(body) ? { monitors: mine } : { monitor: mine[0] })
    }
    if (!id) return res.status(400).json({ error: 'bad id' })
    if (req.method === 'PUT') {
      const cur = await sql`SELECT data FROM monitors WHERE id = ${id}`
      if (!cur.length) return res.status(404).json({ error: 'not found' })
      const data = clean({ ...readBody(req), domainAuto: cur[0].data.domainAuto })
      if (!data) return res.status(400).json({ error: 'invalid monitor (a public website address is required)' })
      await sql`UPDATE monitors SET data = ${JSON.stringify(data)}::jsonb WHERE id = ${id}`
      return res.status(200).json({ monitor: (await listMonitors(sql)).find(m => m.id === id) })
    }
    if (req.method === 'DELETE') {
      await sql`DELETE FROM monitor_checks WHERE monitor_id = ${id}`
      await sql`DELETE FROM monitors WHERE id = ${id}`
      return res.status(200).json({ ok: true })
    }
    return res.status(405).json({ error: 'method not allowed' })
  } catch (err) {
    console.error('monitors failed', err)
    return res.status(500).json({ error: 'server error' })
  }
}
