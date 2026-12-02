/** Shared data layer for the admin pages (Clients, Notes, Billing, Recurring). Everything lives in the reads-api database and is
 *  tied together by ids: an invoice / recurring plan / note stores the id of its client, so one client record is the single
 *  source of truth and every page can show what is connected to it. */
import { READS_URL } from '@/lib/reads'
import { authHeaders, lock } from '@/lib/admin-auth'
import type { BillSnap, Cycle } from '@/lib/billing'

export const REMOTE = !!READS_URL
export const CLIENT_STORE = 'torch_clients_v1'   // local fallback used by the Clients page when the API is not configured

export const STATUSES = ['Lead', 'Active', 'On hold', 'Completed'] as const
export type ClientStatus = (typeof STATUSES)[number]
export type Client = {
  id: string; no: number
  name: string; company: string; phone: string; email: string; address: string
  project: string; domain: string; service: string; status: ClientStatus; startDate: string; notes: string
  createdAt: string
}
export type NoteRec = { id: string; title: string; body: string; clientIds: string[]; pinned: boolean; createdAt: string; updatedAt: string }
export type InvoiceStatus = 'draft' | 'issued' | 'paid'
export type InvoiceRec = { id: string; no: number; number: string; kind: 'invoice' | 'receipt'; status: InvoiceStatus; clientId: string; planId: string; createdAt: string; updatedAt: string; snap: BillSnap }
export type Plan = {
  id: string; no: number; createdAt: string
  clientId: string; client: BillSnap['client']; typeName: string; projectName: string; cur: BillSnap['cur']; locale: BillSnap['locale']
  cycle: Exclude<Cycle, 'once'>; lines: { desc: string; price: string }[]; dueDays: number
  startDate: string; anchorDay: number; nextDue: string; active: boolean; generated: number; lastRun: string
  /** Ended for good with the Stop button: creates nothing from the next period on until it is restarted. (A paused plan is just active:false.) */
  stopped?: boolean; stoppedAt?: string
  payInfo: string; notes: string; pattern: BillSnap['pattern']; sourceNo: string
}

export type CallResult<T> = { ok: true; data: T } | { ok: false; status: number }

/** One call to the reads-api with the admin token. A 401 (expired session) sends the page back to the login. */
export async function adminCall<T = any>(path: string, method = 'GET', query = '', body?: unknown): Promise<CallResult<T>> {
  if (!REMOTE) return { ok: false, status: 0 }
  try {
    const r = await fetch(`${READS_URL}/api/${path}${query}`, {
      method, cache: 'no-store',
      headers: { 'Content-Type': 'application/json', ...authHeaders() },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
    if (r.status === 401) { lock(); window.location.reload(); return { ok: false, status: 401 } }
    if (!r.ok) return { ok: false, status: r.status }
    return { ok: true, data: (await r.json()) as T }
  } catch { return { ok: false, status: -1 } }
}

/** Clients from the database, or from this browser when the API is not configured. */
export async function loadClients(): Promise<Client[] | null> {
  if (!REMOTE) {
    try { const v = JSON.parse(localStorage.getItem(CLIENT_STORE) || '[]'); return Array.isArray(v) ? v : [] } catch { return [] }
  }
  const r = await adminCall<{ clients: Client[] }>('clients')
  return r.ok ? r.data.clients : null
}

/* ── links between records ───────────────────────────────────────────────────────────────────────────────────────── */

/** The label a client goes by in dropdowns and [[links]]: "Name" or "Name · Company". */
export const clientLabel = (c: Pick<Client, 'name' | 'company'>) => (c.company ? `${c.name} · ${c.company}` : c.name)
export const clientCode = (c: Pick<Client, 'no'>) => `TC-${String(c.no).padStart(4, '0')}`

const WIKI = /\[\[([^\[\]\n]{1,120})\]\]/g
/** Which clients a [[wikilink]] in a text points to: matches the name, the company, "Name · Company" or the TC-0001 code, ignoring case. */
export function wikiClientIds(text: string, clients: Client[]): string[] {
  const out = new Set<string>()
  for (const m of text.matchAll(WIKI)) {
    const t = m[1].trim().toLowerCase()
    const hit = clients.find(c => [c.name, c.company, clientLabel(c), clientCode(c)].some(x => x && x.toLowerCase() === t))
    if (hit) out.add(hit.id)
  }
  return [...out]
}
/** Every client a note is connected to: the ones picked on the note plus the ones written as [[links]] in its text. */
export const noteClientIds = (n: Pick<NoteRec, 'clientIds' | 'title' | 'body'>, clients: Client[]) =>
  [...new Set([...n.clientIds, ...wikiClientIds(n.title + '\n' + n.body, clients)])]

/* ── leads inbox + uptime monitor ────────────────────────────────────────────────────────────────────────────────── */

export const LEAD_STATUSES = ['new', 'contacted', 'quoted', 'won', 'lost'] as const
export type LeadStatus = (typeof LEAD_STATUSES)[number]
export type LeadSource = 'contact' | 'hardware' | 'website'
export const LEAD_SOURCE_LABEL: Record<LeadSource, string> = { contact: 'Contact form', hardware: 'Hardware order', website: 'Website order' }
export type Lead = {
  id: string; no: number; source: LeadSource; status: LeadStatus
  name: string; company: string; phone: string; email: string; subject: string; message: string; notes: string; clientId: string
  createdAt: string; updatedAt: string
}

export type MonitorCheck = { at: string; ok: boolean; code: number | null; ms: number | null; sslExpires: string; error: string }
export type Monitor = {
  id: string; no: number; createdAt: string
  name: string; url: string; clientId: string; domainExpiry: string; hostingExpiry: string; notes: string
  domainAuto: string                       // domain end date found by the server (RDAP), when the registry supports it
  last: MonitorCheck | null
  uptime: number | null; checks7d: number  // % of OK checks in the last 7 days
  recent: { ok: boolean; ms: number | null }[]
}
/** Domain end date: the one typed by hand wins over the one the server found. */
export const domainEnd = (m: Pick<Monitor, 'domainExpiry' | 'domainAuto'>) => m.domainExpiry || m.domainAuto

const pad2 = (n: number) => String(n).padStart(2, '0')
export const todayIso = () => { const d = new Date(); return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}` }
/** Whole days from today to a YYYY-MM-DD date (negative = already past). */
export const daysUntil = (iso: string) => Math.round((Date.parse(iso + 'T00:00:00') - Date.parse(todayIso() + 'T00:00:00')) / 86400000)
/** "just now", "5 min ago", "3 h ago", "2 d ago" */
export function ago(iso: string): string {
  const s = Math.max(0, (Date.now() - Date.parse(iso)) / 1000)
  if (s < 60) return 'just now'
  if (s < 3600) return `${Math.floor(s / 60)} min ago`
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`
  return `${Math.floor(s / 86400)} d ago`
}
