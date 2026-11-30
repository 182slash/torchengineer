/** Pure helpers for the hidden D2C - Outreach page (/outreach/). No side effects, no network.
 *  Indonesian numbers are normalised to international format without "+" (628xxxxxxxx), the form wa.me expects. */

export type NumberIssue = 'empty' | 'short' | 'long'

/** Keep digits only: removes spaces, dashes, dots, brackets, "+" and anything else. */
export const digitsOnly = (s: string): string => s.replace(/\D/g, '')

/** Pulls the number out of messy pasted text:
 *  - full-width digits (０８１２…) become normal digits
 *  - a pasted wa.me / api.whatsapp.com link gives its number
 *  - several numbers (separated by , ; | or new lines) -> the first one only
 *  - letters typed instead of digits inside a number (O/o -> 0, I/l -> 1)
 *  Returns the chunk and whether it was written as international ("+…" or "00…"). */
function extract(raw: string): { text: string; intl: boolean } {
  let s = raw.normalize('NFKC')
  const link = s.match(/(?:wa\.me\/|[?&]phone=)\+?([\d\s.()-]+)/i)
  if (link) s = link[1]
  s = s.split(/[,;|\n\r]/).map(x => x.trim()).find(x => /\d/.test(x)) ?? ''
  s = s.replace(/[\dOoIl]{5,}/g, tok => ((tok.match(/\d/g) || []).length >= 3 ? tok.replace(/[Oo]/g, '0').replace(/[Il]/g, '1') : tok))
  // keep the longest run of digits/separators/stray symbols that does not start inside a word ("Toko1 0812…" -> "0812…")
  const runs = s.match(/(?<![A-Za-z])[+\d(][^A-Za-z]*/g) || []
  s = runs.sort((a, b) => digitsOnly(b).length - digitsOnly(a).length)[0] ?? s
  const intl = /^[^\d]*\+/.test(s) || /^\D*00/.test(s)
  return { text: s, intl }
}

/** Anything people paste -> international digits without "+" (what wa.me expects).
 *    0821199%81710 -> 6282119981710     +62 (0) 812-345  -> 62812345      0062812…  -> 62812…
 *    812… -> 62812…   620812… -> 62812…   62628… (country code twice) -> 628…   +1 415…, +81 90… kept as typed */
export function normalizeNumber(raw: string): string {
  const { text, intl } = extract(raw)
  let d = digitsOnly(text)
  if (!d) return ''
  if (d.startsWith('00')) d = d.slice(2)                       // 0062812… -> 62812…
  if (d.startsWith('62628')) d = d.slice(2)                    // 62 62 812… (country code typed twice)
  if (d.startsWith('620')) d = '62' + d.slice(3)               // +62 (0)812… -> 62812…
  else if (d.startsWith('62')) { /* already international */ }
  else if (intl) { /* another country written with + or 00: keep as typed */ }
  else if (d.startsWith('0')) d = '62' + d.slice(1)            // 0812… -> 62812…
  else if (d.startsWith('8')) d = '62' + d                     // 812… -> 62812…
  return d
}

/** Readable form for the field: 6282119981710 -> "+62 821-1998-1710". Other countries: "+" + digits. */
export function formatNumber(n: string): string {
  if (!n) return ''
  if (!n.startsWith('62')) return `+${n}`
  const r = n.slice(2)
  const head = r.slice(0, 3), rest = r.slice(3).match(/.{1,4}/g) ?? []
  return ['+62', [head, ...rest].filter(Boolean).join('-')].join(' ')
}

/** What the phone field shows after a paste or when you leave it: cleaned and formatted, or the text untouched if no digits. */
export const cleanPhoneInput = (raw: string): string => { const n = normalizeNumber(raw); return n ? formatNumber(n) : raw.trim() }

/** Checks the length of a normalised number. Indonesian: 62 + 8 to 12 digits. Others: 8 to 15 digits (E.164 max). */
export function numberIssue(n: string): NumberIssue | null {
  if (!n) return 'empty'
  const [min, max] = n.startsWith('62') ? [10, 14] : [8, 15]
  if (n.length < min) return 'short'
  if (n.length > max) return 'long'
  return null
}

/** Indonesian mobile numbers start with 8 after the country code; geographic area codes (021, 022, 024, 031, 061, 0274…) all
 *  start with 2 to 7, so a 62 number whose next digit is 2-7 is a likely landline. */
export function isLikelyLandline(n: string): boolean {
  return n.startsWith('62') && /^[2-7]/.test(n.slice(2))
}

/** The click-to-chat link. The message is URL-encoded. */
export const waLink = (number: string, message: string): string => `https://wa.me/${number}?text=${encodeURIComponent(message)}`
