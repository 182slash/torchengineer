/** Lets the admin pages hear about each other's changes. When Billing deletes an invoice or Clients stops a recurring plan, the Finance
 *  page, the WatchTower telemetry and the alerts (possibly open in another tab or in the installed app) reload their numbers at once
 *  instead of waiting for the next refresh. Uses the browser's `storage` event, which fires in every OTHER tab of this site. */
const KEY = 'torch_admin_changed'
export type AdminTopic = 'invoices' | 'plans' | 'clients'

/** Call after a change was saved to the database. */
export function announce(topic: AdminTopic): void {
  try { localStorage.setItem(KEY, `${topic}:${Date.now()}`) } catch { /* storage blocked: the other pages still refresh on focus / on a timer */ }
}

/** Calls `cb` when ANOTHER tab announces a change. Returns the function that stops listening. */
export function listen(cb: (topic: AdminTopic) => void): () => void {
  const on = (e: StorageEvent) => { if (e.key === KEY && e.newValue) cb(e.newValue.split(':')[0] as AdminTopic) }
  window.addEventListener('storage', on)
  return () => window.removeEventListener('storage', on)
}
