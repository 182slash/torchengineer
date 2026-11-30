/** Admin login for the hidden pages (/watchtower/, /billing/, /clients/, /notes/).
 *  With the reads-api configured, the password is checked on the server (Neon-backed, rate-limited) and the browser keeps
 *  a signed 8-hour token for this tab only. Without it, the old in-browser hash check is used as a fallback. */
import { READS_URL } from '@/lib/reads'
import { SESSION_KEY, isCorrectHash } from '@/lib/billing'

const TOKEN_KEY = 'torch_admin_token'
export const SERVER_AUTH = !!READS_URL

export function getToken(): string | null {
  try {
    const t = sessionStorage.getItem(TOKEN_KEY)
    if (!t) return null
    const exp = JSON.parse(atob(t.split('.')[0].replace(/-/g, '+').replace(/_/g, '/'))).exp
    return typeof exp === 'number' && exp > Date.now() ? t : null
  } catch { return null }
}

/** Is this tab unlocked? (The server still re-checks the token on every data request.) */
export function isUnlocked(): boolean {
  try {
    if (SERVER_AUTH) return !!getToken()
    return isCorrectHash(sessionStorage.getItem(SESSION_KEY) || '')
  } catch { return false }
}

/** Tells listeners (the installed desktop app's navigation pane) that this tab was just unlocked or locked. */
export const AUTH_EVENT = 'torch-admin-auth'
export function announceAuth() { try { window.dispatchEvent(new Event(AUTH_EVENT)) } catch { /* ignore */ } }

export function lock() {
  try { sessionStorage.removeItem(TOKEN_KEY); sessionStorage.removeItem(SESSION_KEY) } catch { /* ignore */ }
  announceAuth()
}

export type LoginResult = 'ok' | 'wrong' | 'locked' | 'down'

export async function serverLogin(password: string): Promise<LoginResult> {
  try {
    const r = await fetch(`${READS_URL}/api/auth`, { method: 'POST', cache: 'no-store', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password }) })
    if (r.status === 401) return 'wrong'
    if (r.status === 429) return 'locked'
    if (!r.ok) return 'down'
    const j = await r.json()
    sessionStorage.setItem(TOKEN_KEY, j.token)
    announceAuth()
    return 'ok'
  } catch { return 'down' }
}

export const authHeaders = (): Record<string, string> => { const t = getToken(); return t ? { Authorization: `Bearer ${t}` } : {} }
