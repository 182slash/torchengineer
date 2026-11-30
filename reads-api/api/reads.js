import { cors, db, ensureSchema, SCOPES, SLUG_RE } from '../lib/common.js'

/**
 * GET /api/reads?scope=archive|articles[&slug=<slug>]
 * -> { seconds, readers }   (slug omitted = sum of every page in that scope)
 */
export default async function handler(req, res) {
  if (!cors(req, res)) return
  if (req.method !== 'GET') return res.status(405).json({ error: 'method not allowed' })

  const scope = String(req.query?.scope ?? '')
  const rawSlug = req.query?.slug
  const slug = rawSlug == null || rawSlug === '' ? null : String(rawSlug)
  if (!SCOPES.has(scope) || (slug !== null && !SLUG_RE.test(slug))) return res.status(400).json({ error: 'bad request' })

  try {
    await ensureSchema()
    const rows = await db()`
      SELECT
        (SELECT COALESCE(SUM(seconds), 0) FROM read_totals
          WHERE scope = ${scope} AND (${slug}::text IS NULL OR slug = ${slug}::text)) AS seconds,
        (SELECT COUNT(*) FROM read_presence
          WHERE scope = ${scope} AND (${slug}::text IS NULL OR slug = ${slug}::text)
            AND last_seen > now() - interval '25 seconds') AS readers`
    res.setHeader('Cache-Control', 'public, s-maxage=3, stale-while-revalidate=5')
    return res.status(200).json({ seconds: Number(rows[0].seconds), readers: Number(rows[0].readers) })
  } catch (err) {
    console.error('reads failed', err)
    return res.status(500).json({ error: 'server error' })
  }
}
