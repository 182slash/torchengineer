import { Activity, ClipboardList, FileText, Handshake, Inbox, Landmark, MessageSquare, Network, Radar, Reply, Repeat, Send, StickyNote, Users, Wrench, type LucideIcon } from 'lucide-react'

// The WatchTower module list (one entry per admin page). Lives here, not inside WatchtowerView, so the installed-app title bar / navigation pane
// (components/ui/DesktopAppChrome.tsx, WatchtowerAppFrame.tsx) can show the same list without loading the whole WatchTower page. Live stats has its own page (/live-stats/).
//
// NOTE FOR FUTURE EDITS (humans and AI): THE CARD GRID MUST NEVER LEAVE EMPTY CELLS.
//  - Add / remove a module = add / remove ONE entry in SHORTCUTS. Do not hand-place cards or hard-code spans.
//  - `wide` is only a PREFERENCE ("this card would like to be double width"). layoutWide() decides which cards really become wide so
//    that the rows are completely filled at BOTH grid widths: 3 columns (lg) and 2 columns (sm). A wide card spans 2 columns.
//      3 cols filled  <=>  (cards + wide) % 3 === 0        2 cols filled  <=>  (cards - wide) is even
//    The grid uses `grid-auto-flow: dense` so a normal card can slide into a gap beside a wide one. 1 column (phone) is always full.
//  - If you change the number of columns (grid classes in WatchtowerView), update COLS in layoutWide().
//  - The installed desktop app (navigation pane + title-bar search) reads this same list, so a new module shows up there automatically.
export type Shortcut = { href: string; label: string; note: string; Icon: LucideIcon; wide?: boolean; pulse?: boolean }

export const SHORTCUTS: Shortcut[] = [
  { href: '/live-stats/', label: 'Live stats', note: 'Web visits, reading time, top articles and projects, updated live', Icon: Activity, wide: true, pulse: true },
  { href: '/leads/', label: 'Leads inbox', note: 'Every contact, hardware and website form in one place, with status and follow-up', Icon: Inbox, wide: true },
  { href: '/clients/', label: 'Clients', note: 'Client cards, with their notes, invoices and plans linked', Icon: Users },
  { href: '/billing/', label: 'Billing', note: 'Invoices, receipts and the full billing history', Icon: FileText, wide: true },
  { href: '/finance/', label: 'Finance', note: 'Money in, unpaid and overdue, by month and client', Icon: Landmark },
  { href: '/recurring/', label: 'Recurring invoices', note: 'Daily, monthly and yearly plans that bill themselves', Icon: Repeat },
  { href: '/notes/', label: 'Notes', note: 'Private company notes (encrypted), linked to clients', Icon: StickyNote },
  { href: '/connection/', label: 'Connection', note: 'Graph of how clients, notes, billing and recurring plans link together', Icon: Network },
  { href: '/monitor/', label: 'Monitor', note: 'Uptime, SSL, domain and hosting renewals for every client site', Icon: Radar },
  { href: '/partnership/', label: 'Partnership', note: 'Partnership program', Icon: Handshake },
  { href: '/website-form/', label: 'Website Form', note: 'Website order form (ID)', Icon: ClipboardList },
  { href: '/chat/', label: 'Admin Chat', note: 'Live support inbox', Icon: MessageSquare },
  { href: '/quick-reply/', label: 'Quick Reply', note: 'Ready-to-send message templates: answers, follow up, reminders, billing and confirmations', Icon: Reply },
  { href: '/outreach/', label: 'D2C - Outreach', note: 'Send template messages, track approved / rejected', Icon: Send, wide: true },
  { href: '/site-tools/', label: 'Site tools', note: 'Error-page previews, company profile, sitemap, locked-page kit and other site files', Icon: Wrench },
]

/** Which cards are wide so that no grid cell is left empty (see the note above). Preferred wide cards win; if more are needed, the first normal ones are promoted. */
export function layoutWide(list: Shortcut[]): boolean[] {
  const n = list.length
  let w = 0
  while (w <= n && !((n + w) % 3 === 0 && (n - w) % 2 === 0)) w++   // smallest count of wide cards that fills both 3-col and 2-col rows
  if (w > n) w = 0
  const order = [...list.keys()].sort((a, b) => Number(!!list[b].wide) - Number(!!list[a].wide) || a - b)
  const chosen = new Set(order.slice(0, w))
  return list.map((_, i) => chosen.has(i))
}
