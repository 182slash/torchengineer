import { randomBytes } from 'node:crypto'

/* Shared helpers for /api/invoices and /api/recurring: validation of a saved billing document ("snapshot"),
   date maths for billing periods, and document numbers. Dates are plain ISO strings (YYYY-MM-DD), no time zones. */

export const CYCLES = new Set(['once', 'daily', 'monthly', 'yearly'])
export const REPEATING = new Set(['daily', 'monthly', 'yearly'])
export const STATUSES = ['draft', 'issued', 'paid']
export const PATTERNS = new Set(['circuit', 'vitruvian', 'blueprint', 'guilloche'])

const ISO = /^\d{4}-\d{2}-\d{2}$/
export const isIso = s => typeof s === 'string' && ISO.test(s) && !Number.isNaN(Date.parse(s))
const pad = n => String(n).padStart(2, '0')
const dim = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate()   // days in month m (1-12)
const parts = iso => iso.split('-').map(Number)

export function addDays(iso, n) {
  const [y, m, d] = parts(iso)
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10)
}
export const daysBetween = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000)

/** The next billing date after `iso`. Monthly / yearly keep the original day of the month (anchor), clamped to the month's length
 *  (anchor 31: Jan 31 -> Feb 28 -> Mar 31), so a short month never drags every later date earlier. */
export function addCycle(iso, cycle, anchor) {
  const [y, m, d] = parts(iso)
  if (cycle === 'daily') return addDays(iso, 1)
  const day = anchor || d
  if (cycle === 'monthly') {
    const ny = m === 12 ? y + 1 : y, nm = m === 12 ? 1 : m + 1
    return `${ny}-${pad(nm)}-${pad(Math.min(day, dim(ny, nm)))}`
  }
  if (cycle === 'yearly') return `${y + 1}-${pad(m)}-${pad(Math.min(day, dim(y + 1, m)))}`
  return iso
}

const ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'
/** INV-20261104-102934-K7QM, same format the Billing page issues. */
export function issueNumber(kind = 'invoice', now = new Date()) {
  const iso = now.toISOString()
  const tail = Array.from(randomBytes(4), b => ALPHABET[b & 31]).join('')
  return `${kind === 'invoice' ? 'INV' : 'RCT'}-${iso.slice(0, 10).replace(/-/g, '')}-${iso.slice(11, 19).replace(/:/g, '')}-${tail}`
}

export const str = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '')
const ID_RE = /^[A-Za-z0-9-]{8,64}$/
export const NUMBER_RE = /^[A-Za-z0-9._-]{3,60}$/
export const PRICE_RE = /^\d{1,13}(\.\d{1,2})?$/

/** Validates and trims a billing document sent by the Billing page. Returns null when it cannot be saved. */
export function cleanSnap(raw) {
  if (!raw || typeof raw !== 'object') return null
  const kind = raw.kind === 'receipt' ? 'receipt' : raw.kind === 'invoice' ? 'invoice' : null
  const number = str(raw.number, 60)
  if (!kind || !NUMBER_RE.test(number)) return null
  const lines = (Array.isArray(raw.lines) ? raw.lines : []).slice(0, 40)
    .map(l => ({ desc: str(l?.desc, 300), price: str(l?.price, 20), cycle: CYCLES.has(l?.cycle) ? l.cycle : 'once' }))
    .filter(l => l.desc && PRICE_RE.test(l.price))
  if (!lines.length) return null
  const c = raw.client || {}
  const client = { name: str(c.name, 300), company: str(c.company, 300), address: str(c.address, 2000), email: str(c.email, 300), phone: str(c.phone, 300) }
  if (!client.name) return null
  return {
    kind, number,
    locale: raw.locale === 'id' ? 'id' : 'en',
    cur: raw.cur === 'USD' ? 'USD' : 'IDR',
    issue: isIso(raw.issue) ? raw.issue : '', due: isIso(raw.due) ? raw.due : '', paidOn: isIso(raw.paidOn) ? raw.paidOn : '',
    clientId: ID_RE.test(String(raw.clientId || '')) ? raw.clientId : '',
    client, typeName: str(raw.typeName, 300), projectName: str(raw.projectName, 300), lines,
    method: str(raw.method, 100), reference: str(raw.reference, 100), payInfo: str(raw.payInfo, 2000), notes: str(raw.notes, 4000),
    pattern: PATTERNS.has(raw.pattern) ? raw.pattern : 'circuit',
  }
}

/** Same project / client / period = same plan, so saving the same invoice again updates the plan instead of adding a copy. */
export const planKey = (snap, cycle) =>
  `${snap.clientId || `n:${snap.client.name.toLowerCase()}|${snap.client.company.toLowerCase()}`}|${cycle}|${snap.projectName.toLowerCase()}`

/** Today in Jakarta (WIB, UTC+7), as YYYY-MM-DD: the fallback when the browser sends no valid "today". */
export const serverToday = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10)

/** The first billing date on or after `today`, stepping forward from `iso` one period at a time. Used when a plan is restarted, so the
 *  periods that passed while it was paused / stopped are skipped instead of being billed afterwards as a pile of catch-up drafts. */
export function nextFuture(iso, cycle, anchor, today) {
  let next = iso
  for (let i = 0; i < 20000 && next < today; i++) next = addCycle(next, cycle, anchor)
  return next
}

/** The charges of a recurring plan as sent by the plan editor: trimmed, 1 to 40 lines, each with a description and a valid price.
 *  Returns null when nothing usable is left (the caller answers 400). */
export function cleanPlanLines(raw) {
  if (!Array.isArray(raw)) return null
  const lines = raw.slice(0, 40).map(l => ({ desc: str(l?.desc, 300), price: str(l?.price, 20) })).filter(l => l.desc && PRICE_RE.test(l.price))
  return lines.length ? lines : null
}

export const rank = s => Math.max(0, STATUSES.indexOf(s))
export const validToday = s => {
  if (!isIso(s)) return false
  const server = Date.now(), t = Date.parse(s)
  return Math.abs(t - server) < 3 * 86400000   // the browser's "today" must be within 3 days of the server clock
}
