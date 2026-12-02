/** Numbers for the WatchTower HUD (desktop): everything is read from what the admin pages already store, nothing is written.
 *  Two sources: the public live counters (visits, readers online: polled often) and the admin data (invoices, recurring plans, monitors,
 *  leads, clients: loaded now and then, and again whenever another page announces a change, see admin-bus.ts).
 *  A source that fails to load is simply missing: the HUD tile for it shows a dash. */
import { REMOTE, adminCall, STATUSES, type Client, type InvoiceRec, type Lead, type Monitor, type Plan } from '@/lib/admin-data'
import { READS_URL } from '@/lib/reads'
import { isoDate, snapTotal, toMinor, type Currency } from '@/lib/billing'

export type AdminSnap = {
  cur: Currency
  docs: number                                             // invoices + receipts in the billing history
  paid: number; unpaid: number; overdue: number; draft: number; unpaidN: number; overdueN: number   // money in minor units, invoices only
  paidMonth: number; months: { label: string; v: number }[]   // money received this month, and the last 6 months
  uptime: number | null; sitesUp: number; sitesTotal: number; latency: (number | null)[]   // null = a failed check
  leadsNew: number; leadsTotal: number; leadDays: number[]    // leads per day, last 7 days, oldest first
  plansActive: number; mrr: number; nextDue: string; planCycles: number[]   // [daily, monthly, yearly] counts of active plans
  clientsActive: number; clientsTotal: number; clientStatus: number[]       // counts in STATUSES order
}
export type Live = { visits: number | null; readers: number | null }

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC']
const ISO = /^\d{4}-\d{2}-\d{2}$/
const paidDay = (r: InvoiceRec) => (r.snap.paidOn && ISO.test(r.snap.paidOn) ? r.snap.paidOn : r.updatedAt.slice(0, 10))
const dayKey = (iso: string) => isoDate(new Date(iso))

async function getJson(url: string): Promise<any> {
  try { const r = await fetch(url, { cache: 'no-store' }); return r.ok ? await r.json() : null } catch { return null }
}

/** Public counters: total visits and how many people are reading right now (archive + articles). Cheap, polled every 10 s. */
export async function loadLive(): Promise<Live> {
  if (!READS_URL) return { visits: null, readers: null }
  const [v, a, b] = await Promise.all([getJson(`${READS_URL}/api/visits`), getJson(`${READS_URL}/api/reads?scope=archive`), getJson(`${READS_URL}/api/reads?scope=articles`)])
  return { visits: typeof v?.visits === 'number' ? v.visits : null, readers: a && b ? Number(a.readers || 0) + Number(b.readers || 0) : null }
}

/** null = the API is not configured, or nothing could be loaded at all. */
export async function loadAdminSnap(): Promise<AdminSnap | null> {
  if (!REMOTE) return null
  const [inv, plans, mons, leads, cls] = await Promise.all([
    adminCall<{ invoices: InvoiceRec[] }>('invoices'), adminCall<{ plans: Plan[] }>('recurring'), adminCall<{ monitors: Monitor[] }>('monitors'),
    adminCall<{ leads: Lead[] }>('leads'), adminCall<{ clients: Client[] }>('clients'),
  ])
  if (!inv.ok && !plans.ok && !mons.ok && !leads.ok && !cls.ok) return null

  const all = inv.ok ? inv.data.invoices : []
  const bills = all.filter(r => r.kind === 'invoice')
  const pl = plans.ok ? plans.data.plans : []
  // one currency at a time (never added together): the one most used by the invoices and plans
  const n = { IDR: 0, USD: 0 }
  for (const r of bills) n[r.snap.cur]++
  for (const p of pl) n[p.cur]++
  const cur: Currency = n.USD > n.IDR ? 'USD' : 'IDR'

  const today = isoDate(new Date())
  const mine = bills.filter(r => r.snap.cur === cur)
  const sum = (l: InvoiceRec[]) => l.reduce((a, r) => a + snapTotal(r.snap), 0)
  const paid = mine.filter(r => r.status === 'paid'), issued = mine.filter(r => r.status === 'issued'), draft = mine.filter(r => r.status === 'draft')
  const late = issued.filter(r => r.snap.due && r.snap.due < today)
  const now = new Date()
  const months = Array.from({ length: 6 }, (_, i) => {
    const m = new Date(now.getFullYear(), now.getMonth() - (5 - i), 1)
    const key = `${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, '0')}`
    return { label: MONTHS[m.getMonth()], v: sum(paid.filter(r => paidDay(r).slice(0, 7) === key)) }
  })

  const ms = mons.ok ? mons.data.monitors : []
  const ups = ms.map(m => m.uptime).filter((u): u is number => typeof u === 'number')
  const latency: (number | null)[] = []
  for (let k = 24; k >= 1; k--) {
    const pts = ms.map(m => m.recent[m.recent.length - k]).filter(Boolean)
    if (!pts.length) { if (latency.length) latency.push(null); continue }   // no check yet at this position: skip the leading gap
    const okMs = pts.filter(p => p.ok && typeof p.ms === 'number').map(p => p.ms as number)
    latency.push(okMs.length ? okMs.reduce((a, b) => a + b, 0) / okMs.length : null)
  }

  const ls = leads.ok ? leads.data.leads : []
  const leadDays = Array.from({ length: 7 }, (_, i) => { const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (6 - i)); const k = isoDate(d); return ls.filter(l => dayKey(l.createdAt) === k).length })

  const act = pl.filter(p => p.active && p.cur === cur)
  const perMonth = (p: Plan) => p.lines.reduce((a, l) => a + toMinor(l.price, p.cur), 0) * (p.cycle === 'daily' ? 30 : p.cycle === 'yearly' ? 1 / 12 : 1)
  const cs = cls.ok ? cls.data.clients : []

  return {
    cur, docs: all.length,
    paid: sum(paid), unpaid: sum(issued), overdue: sum(late), draft: sum(draft), unpaidN: issued.length, overdueN: late.length,
    paidMonth: months[months.length - 1].v, months,
    uptime: ups.length ? ups.reduce((a, b) => a + b, 0) / ups.length : null, sitesUp: ms.filter(m => m.last?.ok).length, sitesTotal: ms.length, latency,
    leadsNew: ls.filter(l => l.status === 'new').length, leadsTotal: ls.length, leadDays,
    plansActive: pl.filter(p => p.active).length, mrr: Math.round(act.reduce((a, p) => a + perMonth(p), 0)),
    nextDue: [...act].map(p => p.nextDue).sort()[0] || '', planCycles: (['daily', 'monthly', 'yearly'] as const).map(c => pl.filter(p => p.active && p.cycle === c).length),
    clientsActive: cs.filter(c => c.status === 'Active').length, clientsTotal: cs.length, clientStatus: STATUSES.map(s => cs.filter(c => c.status === s).length),
  }
}
