/** Alerts strip data for WatchTower: what needs attention right now, computed from what the admin pages already store.
 *  Reads only (nothing here triggers a monitor check or writes a draft invoice). A source that fails to load is simply skipped. */
import { REMOTE, adminCall, daysUntil, domainEnd, todayIso, type InvoiceRec, type Lead, type Monitor, type Plan } from '@/lib/admin-data'

export type Alert = { key: string; href: string; count: number; label: string; tone: 'bad' | 'warn' | 'info'; title: string }

const RENEW_DAYS = 30
const PLAN_DAYS = 7

/** null = the API is not configured / nothing could be loaded at all */
export async function loadAlerts(): Promise<Alert[] | null> {
  if (!REMOTE) return null
  const [inv, plans, mons, leads] = await Promise.all([
    adminCall<{ invoices: InvoiceRec[] }>('invoices'), adminCall<{ plans: Plan[] }>('recurring'),
    adminCall<{ monitors: Monitor[] }>('monitors'), adminCall<{ leads: Lead[] }>('leads'),
  ])
  if (!inv.ok && !plans.ok && !mons.ok && !leads.ok) return null
  const out: Alert[] = []
  const today = todayIso()

  if (mons.ok) {
    const down = mons.data.monitors.filter(m => m.last && !m.last.ok)
    if (down.length) out.push({ key: 'down', href: '/monitor/', count: down.length, label: down.length === 1 ? 'site down' : 'sites down', tone: 'bad', title: down.map(m => m.name).join(', ') })

    const due: string[] = []
    let expired = 0
    for (const m of mons.data.monitors) {
      for (const [what, end] of [['SSL', m.last?.sslExpires || ''], ['domain', domainEnd(m)], ['hosting', m.hostingExpiry]] as const) {
        if (!end) continue
        const d = daysUntil(end)
        if (d <= RENEW_DAYS) { due.push(`${m.name} ${what} ${d < 0 ? `expired ${-d} d ago` : d === 0 ? 'ends today' : `in ${d} d`}`); if (d < 0) expired++ }
      }
    }
    if (due.length) out.push({ key: 'renew', href: '/monitor/', count: due.length, label: due.length === 1 ? 'renewal due' : 'renewals due', tone: expired ? 'bad' : 'warn', title: due.join(' · ') })
  }

  if (inv.ok) {
    const overdue = inv.data.invoices.filter(i => i.kind === 'invoice' && i.status === 'issued' && i.snap.due && i.snap.due < today)
    if (overdue.length) out.push({ key: 'overdue', href: '/finance/', count: overdue.length, label: overdue.length === 1 ? 'invoice overdue' : 'invoices overdue', tone: 'bad', title: overdue.map(i => i.number).join(', ') })
    const drafts = inv.data.invoices.filter(i => i.kind === 'invoice' && i.status === 'draft')
    if (drafts.length) out.push({ key: 'drafts', href: '/billing/?tab=history', count: drafts.length, label: drafts.length === 1 ? 'draft invoice' : 'draft invoices', tone: 'info', title: drafts.map(i => i.number).join(', ') })
  }

  if (plans.ok) {
    const soon = plans.data.plans.filter(p => p.active && p.nextDue && daysUntil(p.nextDue) <= PLAN_DAYS)
    if (soon.length) out.push({ key: 'plans', href: '/recurring/', count: soon.length, label: soon.length === 1 ? 'plan due' : 'plans due', tone: 'warn', title: 'Recurring plans billing within 7 days: ' + soon.map(p => `${p.client?.name || 'Plan'} · ${p.nextDue}`).join(', ') })
  }

  if (leads.ok) {
    const fresh = leads.data.leads.filter(l => l.status === 'new')
    if (fresh.length) out.push({ key: 'leads', href: '/leads/', count: fresh.length, label: fresh.length === 1 ? 'new lead' : 'new leads', tone: 'warn', title: fresh.slice(0, 8).map(l => l.name).join(', ') })
  }

  const rank = { bad: 0, warn: 1, info: 2 } as const
  return out.sort((a, b) => rank[a.tone] - rank[b.tone])
}
