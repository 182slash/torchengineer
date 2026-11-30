import { cors, db, ensureSchema } from '../lib/common.js'

/**
 * GET  /api/visits  -> { visits }   real visits counted so far
 * POST /api/visits  -> { visits }   counts one new visit (the site calls it once per browser session), returns the new total
 */
export default async function handler(req, res) {
  if (!cors(req, res)) return
  if (req.method !== 'GET' && req.method !== 'POST') return res.status(405).json({ error: 'method not allowed' })
  try {
    await ensureSchema()
    const sql = db()
    let rows
    if (req.method === 'POST') {
      rows = await sql`INSERT INTO site_visits (id, n) VALUES (1, 1) ON CONFLICT (id) DO UPDATE SET n = site_visits.n + 1 RETURNING n`
      res.setHeader('Cache-Control', 'no-store')
    } else {
      rows = await sql`SELECT COALESCE((SELECT n FROM site_visits WHERE id = 1), 0) AS n`
      res.setHeader('Cache-Control', 'public, s-maxage=3, stale-while-revalidate=5')
    }
    return res.status(200).json({ visits: Number(rows[0].n) })
  } catch (err) {
    console.error('visits failed', err)
    return res.status(500).json({ error: 'server error' })
  }
}
