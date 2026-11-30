/** Shared types and pure statistics for the hidden D2C - Outreach page (/outreach/). */

export type Kind = 'pitch' | 'followup' | 'reply'
export type Status = 'pending' | 'approved' | 'rejected'
export type SendRec = { id: string; number: string; kind: Kind; at: number; status: Status; name?: string }
export const MAX_NAME = 80
export type Templates = Record<Kind, string>

export const KINDS: Kind[] = ['pitch', 'followup', 'reply']
export const isKind = (k: unknown): k is Kind => k === 'pitch' || k === 'followup' || k === 'reply'
export const isStatus = (s: unknown): s is Status => s === 'pending' || s === 'approved' || s === 'rejected'

/** Same clock as the site (Jakarta), so "today" and the daily buckets match what the team sees. */
export const TZ = 'Asia/Jakarta'
const DAY = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' })
export const dayKey = (ts: number): string => DAY.format(ts)   // "2026-11-09"

/** The last n day keys, oldest first, ending today. */
export function lastDays(n: number, now = Date.now()): string[] {
  return Array.from({ length: n }, (_, i) => dayKey(now - (n - 1 - i) * 86_400_000))
}

export type DayBucket = { day: string; pitch: number; followup: number; reply: number; total: number }

export function dailyBuckets(history: SendRec[], days: number, now = Date.now()): DayBucket[] {
  const buckets = lastDays(days, now).map(day => ({ day, pitch: 0, followup: 0, reply: 0, total: 0 }))
  const index = new Map(buckets.map((b, i) => [b.day, i]))
  for (const h of history) {
    const i = index.get(dayKey(h.at))
    if (i === undefined) continue
    buckets[i][h.kind]++; buckets[i].total++
  }
  return buckets
}

export function summarize(history: SendRec[], now = Date.now()) {
  const today = dayKey(now)
  const week = new Set(lastDays(7, now))
  const numbers = new Set<string>()
  const byKind = { pitch: 0, followup: 0, reply: 0 }
  const byStatus = { pending: 0, approved: 0, rejected: 0 }
  let sentToday = 0, sent7 = 0
  const stage = { followup: new Set<string>(), reply: new Set<string>(), approved: new Set<string>() }
  for (const h of history) {
    numbers.add(h.number); byKind[h.kind]++; byStatus[h.status]++
    const k = dayKey(h.at)
    if (k === today) sentToday++
    if (week.has(k)) sent7++
    if (h.kind === 'followup') stage.followup.add(h.number)
    if (h.kind === 'reply') stage.reply.add(h.number)
    if (h.status === 'approved') stage.approved.add(h.number)
  }
  const decided = byStatus.approved + byStatus.rejected
  return {
    sentToday, sent7, contacted: numbers.size, byKind, byStatus, decided,
    approvalRate: decided ? Math.round((byStatus.approved / decided) * 100) : null,
    funnel: { contacted: numbers.size, followup: stage.followup.size, reply: stage.reply.size, approved: stage.approved.size },
  }
}
