import { cors, db, ensureSchema, SCOPES, SLUG_RE, VISITOR_RE } from '../lib/common.js'

/**
 * POST /api/beat   body: { scope: 'archive'|'articles', slug, visitor }
 * Sent every ~5s by a browser tab that is actively reading. The server decides how many seconds to
 * credit (from its own clock), so a forged or spammed request cannot add more than real elapsed time.
 */
export default async function handler(req, res) {
  if (!cors(req, res)) return
  if (req.method !== 'POST') return res.status(405).json({ error: 'method not allowed' })

  let body = req.body
  if (typeof body === 'string') { try { body = JSON.parse(body) } catch { body = null } }
  const scope = body?.scope, slug = body?.slug, visitor = body?.visitor
  if (!SCOPES.has(scope) || typeof slug !== 'string' || !SLUG_RE.test(slug) || typeof visitor !== 'string' || !VISITOR_RE.test(visitor)) {
    return res.status(400).json({ error: 'bad request' })
  }

  try {
    await ensureSchema()
    const sql = db()
    const rows = await sql`
      WITH prev AS (
        SELECT last_seen FROM read_presence WHERE visitor = ${visitor}
      ),
      credit AS (
        SELECT CASE
          WHEN (SELECT last_seen FROM prev) IS NULL
            OR now() - (SELECT last_seen FROM prev) > interval '20 seconds' THEN 5
          ELSE LEAST(10, ROUND(EXTRACT(EPOCH FROM now() - (SELECT last_seen FROM prev))))::int
        END AS s
      ),
      pres AS (
        INSERT INTO read_presence (visitor, scope, slug, last_seen)
        VALUES (${visitor}, ${scope}, ${slug}, now())
        ON CONFLICT (visitor) DO UPDATE SET scope = EXCLUDED.scope, slug = EXCLUDED.slug, last_seen = now()
        RETURNING 1
      ),
      tot AS (
        INSERT INTO read_totals (scope, slug, seconds)
        SELECT ${scope}, ${slug}, s FROM credit
        WHERE s > 0 AND (
          EXISTS (SELECT 1 FROM read_totals WHERE scope = ${scope} AND slug = ${slug})
          OR (SELECT count(*) FROM read_totals WHERE scope = ${scope}) < 500
        )
        ON CONFLICT (scope, slug) DO UPDATE SET seconds = read_totals.seconds + EXCLUDED.seconds
        RETURNING 1
      )
      SELECT (SELECT s FROM credit) AS credited`
    // housekeeping: drop stale presence rows now and then
    if (Math.random() < 0.01) await sql`DELETE FROM read_presence WHERE last_seen < now() - interval '1 hour'`
    res.setHeader('Cache-Control', 'no-store')
    return res.status(200).json({ ok: true, credited: Number(rows[0]?.credited ?? 0) })
  } catch (err) {
    console.error('beat failed', err)
    return res.status(500).json({ error: 'server error' })
  }
}
