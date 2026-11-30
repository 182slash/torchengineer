/** Saves a form submission in the Leads inbox (/leads/). The e-mail (EmailJS) stays the main path: this is a best-effort copy, it never
 *  blocks the form and never shows an error. Off when the reads-api is not configured. */
import { READS_URL } from '@/lib/reads'
import type { LeadSource } from '@/lib/admin-data'

export function saveLead(lead: { source: LeadSource; name: string; company?: string; phone?: string; email?: string; subject?: string; message?: string }): void {
  if (!READS_URL) return
  try {
    void fetch(`${READS_URL}/api/leads`, { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(lead) }).catch(() => {})
  } catch { /* ignore */ }
}
