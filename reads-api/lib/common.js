import { neon } from '@neondatabase/serverless'
import { createHmac, timingSafeEqual, createHash, createCipheriv, createDecipheriv, randomBytes, scryptSync } from 'node:crypto'

export const SCOPES = new Set(['archive', 'articles'])
export const SLUG_RE = /^[a-z0-9][a-z0-9-]{0,99}$/
export const VISITOR_RE = /^[A-Za-z0-9-]{8,64}$/

let sql
let ready

export function db() {
  if (!sql) {
    const url = process.env.DATABASE_URL
    if (!url) throw new Error('DATABASE_URL is not set')
    sql = neon(url)
  }
  return sql
}

/** Creates the tables on a cold start if they do not exist yet (idempotent). */
export function ensureSchema() {
  if (!ready) {
    ready = (async () => {
      const q = db()
      await q`CREATE TABLE IF NOT EXISTS read_totals (scope text NOT NULL, slug text NOT NULL, seconds bigint NOT NULL DEFAULT 0, PRIMARY KEY (scope, slug))`
      await q`CREATE TABLE IF NOT EXISTS read_presence (visitor text PRIMARY KEY, scope text NOT NULL, slug text NOT NULL, last_seen timestamptz NOT NULL DEFAULT now())`
      await q`CREATE INDEX IF NOT EXISTS read_presence_page_idx ON read_presence (scope, slug, last_seen)`
      await q`CREATE TABLE IF NOT EXISTS clients (id text PRIMARY KEY, no bigserial, data jsonb NOT NULL, created_at timestamptz NOT NULL DEFAULT now())`
      await q`CREATE TABLE IF NOT EXISTS site_visits (id int PRIMARY KEY, n bigint NOT NULL DEFAULT 0)`
      await q`CREATE TABLE IF NOT EXISTS notes (id text PRIMARY KEY, pinned boolean NOT NULL DEFAULT false, enc text NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now())`
      await q`CREATE TABLE IF NOT EXISTS outreach_templates (id int PRIMARY KEY, enc text NOT NULL, updated_at timestamptz NOT NULL DEFAULT now())`
      await q`CREATE TABLE IF NOT EXISTS outreach_sends (id text PRIMARY KEY, status text NOT NULL DEFAULT 'pending', enc text NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now())`
      await q`CREATE INDEX IF NOT EXISTS outreach_sends_created_idx ON outreach_sends (created_at DESC)`
      await q`CREATE TABLE IF NOT EXISTS quick_replies (id int PRIMARY KEY, enc text NOT NULL, updated_at timestamptz NOT NULL DEFAULT now())`
      await q`CREATE TABLE IF NOT EXISTS invoices (id text PRIMARY KEY, no bigserial, doc_no text NOT NULL, kind text NOT NULL, status text NOT NULL DEFAULT 'issued', client_id text, plan_id text, data jsonb NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now())`
      await q`CREATE UNIQUE INDEX IF NOT EXISTS invoices_doc_no_idx ON invoices (doc_no)`
      await q`CREATE INDEX IF NOT EXISTS invoices_client_idx ON invoices (client_id)`
      await q`CREATE INDEX IF NOT EXISTS invoices_created_idx ON invoices (created_at DESC)`
      await q`CREATE TABLE IF NOT EXISTS recurring_plans (id text PRIMARY KEY, no bigserial, plan_key text NOT NULL, data jsonb NOT NULL, created_at timestamptz NOT NULL DEFAULT now())`
      await q`CREATE UNIQUE INDEX IF NOT EXISTS recurring_plan_key_idx ON recurring_plans (plan_key)`
      await q`CREATE TABLE IF NOT EXISTS login_attempts (id bigserial PRIMARY KEY, ip_hash text NOT NULL, ok boolean NOT NULL, at timestamptz NOT NULL DEFAULT now())`
      await q`CREATE INDEX IF NOT EXISTS login_attempts_idx ON login_attempts (ip_hash, at)`
      await q`CREATE TABLE IF NOT EXISTS leads (id text PRIMARY KEY, no bigserial, source text NOT NULL, status text NOT NULL DEFAULT 'new', ip_hash text, data jsonb NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now())`
      await q`CREATE INDEX IF NOT EXISTS leads_created_idx ON leads (created_at DESC)`
      await q`CREATE INDEX IF NOT EXISTS leads_ip_idx ON leads (ip_hash, created_at)`
      await q`CREATE TABLE IF NOT EXISTS monitors (id text PRIMARY KEY, no bigserial, data jsonb NOT NULL, created_at timestamptz NOT NULL DEFAULT now())`
      await q`CREATE TABLE IF NOT EXISTS monitor_checks (id bigserial PRIMARY KEY, monitor_id text NOT NULL, at timestamptz NOT NULL DEFAULT now(), ok boolean NOT NULL, code int, ms int, ssl_expires date, error text)`
      await q`CREATE INDEX IF NOT EXISTS monitor_checks_idx ON monitor_checks (monitor_id, at DESC)`
    })().catch(err => { ready = undefined; throw err })
  }
  return ready
}

function allowedOrigins() {
  const raw = process.env.ALLOWED_ORIGINS || 'https://www.torchengineer.com,https://torchengineer.com'
  return raw.split(',').map(s => s.trim()).filter(Boolean)
}

/** Sets CORS headers. Returns false (and answers 403) when the caller's origin is not allowed. */
export function cors(req, res) {
  const origin = req.headers.origin
  const ok = !!origin && (allowedOrigins().includes(origin) || /^http:\/\/localhost:\d+$/.test(origin))
  res.setHeader('Vary', 'Origin')
  if (ok) {
    res.setHeader('Access-Control-Allow-Origin', origin)
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS')
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization')
    res.setHeader('Access-Control-Max-Age', '86400')
  }
  if (req.method === 'OPTIONS') { res.status(ok ? 204 : 403).end(); return false }
  if (!ok) { res.status(403).json({ error: 'forbidden' }); return false }
  return true
}

/* ── admin login (server-side) ────────────────────────────────────────────────────────────────────────────────────
   The admin password is the ADMIN_KEY env var. A correct password returns a signed token (HMAC-SHA256, 8 h) that the
   site sends as  Authorization: Bearer <token>.  The signing key is derived from SESSION_SECRET (or ADMIN_KEY). */

const TOKEN_TTL_MS = 8 * 60 * 60 * 1000
const b64u = buf => Buffer.from(buf).toString('base64url')
const signKey = () => createHash('sha256').update('torch-session-v1:' + (process.env.SESSION_SECRET || process.env.ADMIN_KEY || '')).digest()

export function adminConfigured() {
  return (process.env.ADMIN_KEY || '').length >= 8
}

export function passwordOk(input) {
  const want = process.env.ADMIN_KEY || ''
  if (want.length < 8) return false
  const a = createHash('sha256').update(String(input)).digest()
  const b = createHash('sha256').update(want).digest()
  return timingSafeEqual(a, b)
}

export function issueToken() {
  const body = b64u(JSON.stringify({ exp: Date.now() + TOKEN_TTL_MS }))
  const sig = b64u(createHmac('sha256', signKey()).update(body).digest())
  return { token: `${body}.${sig}`, expiresAt: Date.now() + TOKEN_TTL_MS }
}

export function tokenOk(req) {
  if (!adminConfigured()) return false
  const m = /^Bearer ([A-Za-z0-9_-]+)\.([A-Za-z0-9_-]+)$/.exec(String(req.headers.authorization || ''))
  if (!m) return false
  const want = createHmac('sha256', signKey()).update(m[1]).digest()
  const got = Buffer.from(m[2], 'base64url')
  if (got.length !== want.length || !timingSafeEqual(got, want)) return false
  try { return JSON.parse(Buffer.from(m[1], 'base64url').toString()).exp > Date.now() } catch { return false }
}

export function clientKey(req) {
  const ip = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '').split(',')[0].trim()
  return createHash('sha256').update('torch-ip:' + ip).digest('hex').slice(0, 32)   // IP is never stored, only this hash
}

/* ── notes encryption (AES-256-GCM) ───────────────────────────────────────────────────────────────────────────────
   Titles and bodies are encrypted before they reach Neon, so a database leak or a look at the Neon console shows only
   ciphertext. Key = NOTES_ENCRYPTION_KEY env var (long random string). Do NOT change it later or old notes cannot be read. */

let noteKey
function key() {
  const raw = process.env.NOTES_ENCRYPTION_KEY || ''
  if (raw.length < 24) throw new Error('NOTES_ENCRYPTION_KEY is missing or shorter than 24 characters')
  if (!noteKey) noteKey = scryptSync(raw, 'torch-notes-v1', 32)
  return noteKey
}

export function encryptJson(obj) {
  const iv = randomBytes(12)
  const c = createCipheriv('aes-256-gcm', key(), iv)
  const ct = Buffer.concat([c.update(JSON.stringify(obj), 'utf8'), c.final()])
  return `v1.${b64u(iv)}.${b64u(c.getAuthTag())}.${b64u(ct)}`
}

export function decryptJson(enc) {
  const [v, iv, tag, ct] = String(enc).split('.')
  if (v !== 'v1') throw new Error('unknown note format')
  const d = createDecipheriv('aes-256-gcm', key(), Buffer.from(iv, 'base64url'))
  d.setAuthTag(Buffer.from(tag, 'base64url'))
  return JSON.parse(Buffer.concat([d.update(Buffer.from(ct, 'base64url')), d.final()]).toString('utf8'))
}
