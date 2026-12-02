// Copy, money/date helpers and the password check for the hidden billing page (/billing/).
// The page follows the site's EN/ID toggle (unlike /website-form/, which is Indonesian only). The currency is auto-detected
// from the language (EN -> USD, ID -> IDR) and can be switched independently with the currency dropdown.
import type { Locale } from '@/lib/i18n/translations'
import { BILLING_PASSWORD_SHA256, BILLING_SALT } from '@/lib/billing-config'

export type Currency = 'IDR' | 'USD'
/** Auto-detected currency: follows the site language (Indonesian -> IDR, English -> USD). The form can override it. */
export const currencyOf = (l: Locale): Currency => (l === 'id' ? 'IDR' : 'USD')
export const CURRENCIES: Currency[] = ['IDR', 'USD']

/** Background pattern drawn behind every invoice / receipt (lib/billing-render.ts). */
export type PatternStyle = 'circuit' | 'vitruvian' | 'blueprint' | 'guilloche'
export const PATTERNS: PatternStyle[] = ['circuit', 'vitruvian', 'blueprint', 'guilloche']
export const PATTERN_KEY = 'torch_billing_pattern'
export const isPattern = (v: unknown): v is PatternStyle => PATTERNS.includes(v as PatternStyle)
export type DocKind = 'invoice' | 'receipt'
/** How often a charge is billed. Anything but 'once' feeds the Recurring invoices page. */
export type Cycle = 'once' | 'daily' | 'monthly' | 'yearly'
export const CYCLE_LIST: Cycle[] = ['once', 'daily', 'monthly', 'yearly']

/* ── money ───────────────────────────────────────────────────────────────────────────────────────────────────────
   A price is stored as a plain string ("50000", or "50000.5" for USD) so it can be shown in either currency's format.
   Sums are done in minor units (rupiah / US cents) as integers, so there is no floating-point drift. */

const group = (digits: string, sep: string) => digits.replace(/\B(?=(\d{3})+(?!\d))/g, sep)

/** Cleans what was typed into a price field (which shows separators) back to the plain string. */
export function canonAmount(input: string, cur: Currency): string {
  if (cur === 'IDR') return input.replace(/\D/g, '').replace(/^0+(?=\d)/, '').slice(0, 13)
  let s = input.replace(/[^\d.]/g, '')
  const i = s.indexOf('.')
  if (i >= 0) s = s.slice(0, i) + '.' + s.slice(i + 1).replace(/\./g, '').slice(0, 2)
  s = s.replace(/^0+(?=\d)/, '')
  if (s.startsWith('.')) s = '0' + s
  const [int, dec] = s.split('.')
  return dec === undefined ? int.slice(0, 11) : `${int.slice(0, 11)}.${dec}`
}

/** When the language (so the currency) changes: keep the number, drop cents for rupiah. */
export const convertAmount = (raw: string, cur: Currency) => (cur === 'IDR' ? raw.split('.')[0] : raw)

/** Plain string -> what the field shows while typing: "150000" -> "150.000" (IDR) or "150,000" (USD). */
export function showAmount(raw: string, cur: Currency): string {
  if (!raw) return ''
  const [int, dec] = raw.split('.')
  const g = group(int || '0', cur === 'IDR' ? '.' : ',')
  return dec === undefined ? g : `${g}.${dec}`
}

export function toMinor(raw: string, cur: Currency): number {
  if (!raw) return 0
  const [int, dec = ''] = raw.split('.')
  const whole = parseInt(int || '0', 10) || 0
  return cur === 'IDR' ? whole : whole * 100 + parseInt((dec + '00').slice(0, 2), 10)
}

/** Minor units -> "Rp 150.000" / "$150,000.00". */
export function money(minor: number, cur: Currency): string {
  if (cur === 'IDR') return `Rp ${group(String(minor), '.')}`
  const whole = Math.floor(minor / 100), cents = String(minor % 100).padStart(2, '0')
  return `$${group(String(whole), ',')}.${cents}`
}

/** Short money for tight spaces: Rp 12.5M, Rp 600K, $1.2K. */
export function compactMoney(minor: number, cur: Currency): string {
  const v = cur === 'IDR' ? minor : minor / 100
  const a = Math.abs(v)
  const x = a >= 1e9 ? (v / 1e9).toFixed(1) + 'B' : a >= 1e6 ? (v / 1e6).toFixed(1) + 'M' : a >= 1e3 ? (v / 1e3).toFixed(a >= 1e5 ? 0 : 1) + 'K' : String(Math.round(v))
  return (cur === 'IDR' ? 'Rp ' : '$') + x.replace('.0', '')
}

/* ── dates ─────────────────────────────────────────────────────────────────────────────────────────────────────── */

const pad = (n: number) => String(n).padStart(2, '0')
export const isoDate = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const addDays = (iso: string, days: number) => { const [y, m, d] = iso.split('-').map(Number); return isoDate(new Date(y, m - 1, d + days)) }
/** A date `n` months later, same day of the month; a short month clamps to its last day (31 Jan + 1 month = 28 Feb, or 29 in a leap year). */
export function addMonths(iso: string, n: number): string {
  const [y, m, d] = iso.split('-').map(Number)
  const t = new Date(y, m - 1 + n, 1)                                   // first of the target month
  const last = new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate() // its length
  return isoDate(new Date(t.getFullYear(), t.getMonth(), Math.min(d, last)))
}
export const isValidIso = (iso: string) => /^\d{4}-\d{2}-\d{2}$/.test(iso) && !Number.isNaN(Date.parse(iso))
export function longDate(iso: string, locale: Locale): string {
  if (!isValidIso(iso)) return ''
  const [y, m, d] = iso.split('-').map(Number)
  return new Intl.DateTimeFormat(locale === 'id' ? 'id-ID' : 'en-US', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(y, m - 1, d))
}
/* ── document numbers ────────────────────────────────────────────────────────────────────────────────────────────
   INV-20261104-102934-K7QM  =  prefix - date - time (to the second) - 4 random characters.
   The site is static (no server to hand out a counter), so a number is unique by construction: the timestamp only moves
   forward and the random tail separates two documents issued in the same second, on any device. On top of that, this
   browser keeps a ledger of every number it has issued and never hands out one it has already used. */

const NO_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'   // 32 characters, no 0/O/1/I so a number is easy to read out
const LEDGER_KEY = 'torch_billing_issued'
const LEDGER_MAX = 5000

function readLedger(): string[] {
  try { const v = JSON.parse(localStorage.getItem(LEDGER_KEY) || '[]'); return Array.isArray(v) ? v.filter(x => typeof x === 'string') : [] } catch { return [] }
}

function randomTail(): string {
  const bytes = new Uint8Array(4)
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) crypto.getRandomValues(bytes)
  else bytes.forEach((_, i) => { bytes[i] = Math.floor(Math.random() * 256) })
  return Array.from(bytes, b => NO_ALPHABET[b & 31]).join('')
}

/** Issues a fresh document number and records it. Never returns a number this browser has issued before. */
export function issueNumber(kind: DocKind, now: Date = new Date()): string {
  const ledger = readLedger()
  const seen = new Set(ledger)
  const stamp = `${isoDate(now).replace(/-/g, '')}-${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`
  let no = ''
  do { no = `${kind === 'invoice' ? 'INV' : 'RCT'}-${stamp}-${randomTail()}` } while (seen.has(no))
  try { localStorage.setItem(LEDGER_KEY, JSON.stringify([...ledger, no].slice(-LEDGER_MAX))) } catch { /* private mode: the timestamp + random tail still keep it unique */ }
  return no
}

/* ── password check (salted SHA-256, compared in the browser — see billing-config.ts) ──────────────────────────── */

export async function sha256Hex(text: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return Array.from(new Uint8Array(buf), b => b.toString(16).padStart(2, '0')).join('')
}
export const hashPassword = (pw: string) => sha256Hex(BILLING_SALT + pw)
export const isCorrectHash = (h: string) => h === BILLING_PASSWORD_SHA256
export const SESSION_KEY = 'torch_billing_ok'

/* ── copy ──────────────────────────────────────────────────────────────────────────────────────────────────────── */

const en = {
  eyebrow: 'Internal · Billing',
  title: 'Invoices & receipts',
  gate: {
    label: 'Password', button: 'Unlock', hint: 'Restricted page. Enter the password to continue.',
    wrong: 'Incorrect password.', wait: (s: number) => `Too many attempts. Try again in ${s}s.`,
    noCrypto: 'This browser cannot check the password here. Open the page over HTTPS.',
    locked: 'Too many wrong attempts. Locked for 15 minutes.', down: 'Cannot reach the login server. Try again.',
  },
  tabs: { invoice: 'Invoice', receipt: 'Payment receipt' },
  f: {
    gDoc: 'Document', gClient: 'Client', gProject: 'Project', gCharges: 'Charges', gExtra: 'Extra',
    invNo: 'Invoice no.', rctNo: 'Receipt no.', issue: 'Issue date', due: 'Due date', paid: 'Payment date',
    name: 'Client name', company: 'Company', address: 'Address', email: 'Email', phone: 'Phone',
    type: 'Project type', selectType: 'Choose a type', typeOther: 'Other', typeOtherLabel: 'Specify the type', projectName: 'Project name',
    desc: 'Description', price: 'Price', descHint: 'e.g. Domain', add: 'Add charge', remove: 'Remove charge',
    currency: 'Currency', currencyNames: { IDR: 'IDR · Indonesian rupiah (Rp)', USD: 'USD · US dollar ($)' } as Record<Currency, string>,
    currencyAuto: (cur: string) => `Auto-detected from the language: ${cur}.`, currencyManual: 'Set manually.', currencyBack: 'Back to auto',
    currencyNote: (cur: string) => `Amounts are in ${cur}. Switching currency changes the format and the label only, nothing is converted.`,
    pattern: 'Background pattern',
    patterns: {
      circuit: { name: 'Motherboard circuit', desc: 'Only a motherboard, in hairlines: a CPU socket, memory slots, chipset and expansion slot joined by parallel buses with 45° bends and serpentine traces, with pads, vias and small ICs, softened by copper-pour hatching and keep-out contours.' },
      vitruvian: { name: 'Vitruvian hardware layer', desc: 'The Vitruvian circle and square with the figure replaced by hardware: concentric layers from the I/O ring and bus fabric through memory, caches and cores to the silicon die, with proportion lines, tick scales and layer notes.' },
      blueprint: { name: 'Blueprint', desc: 'An engineering drawing sheet: measured grid, a toothed flange in section, an isometric building, a stepped shaft, a protractor and dimension lines.' },
      guilloche: { name: 'Guilloché security print', desc: 'The engraved lace of banknotes: round rosettes of overlapping circles and lobed hairline rings, a ring of microprint and crossed line screens that beat into a moiré a scan cannot reproduce.' },
    } as Record<PatternStyle, { name: string; desc: string }>,
    newNumber: 'Issue a new number', numberHint: 'Issued automatically. Every number is unique and is never used twice. A new one is issued each time this page is opened or refreshed.',
    dueAuto: 'Set automatically to one month after the issue date. You can change it.', dueManual: 'Set manually.', dueBack: 'Back to 1 month after the issue date',
    total: 'Total', method: 'Payment method', selectMethod: 'Choose a method', methods: ['Bank transfer', 'Cash', 'E-wallet', 'Card', 'Other'],
    reference: 'Invoice reference', referenceHint: 'e.g. INV-20261104-102934-K7QM', payInfo: 'Payment instructions', payInfoHint: 'Bank, account name, account number…', notes: 'Notes',
    optional: 'optional',
    cycle: 'Billing', cycles: { once: 'One-time', daily: 'Daily', monthly: 'Monthly', yearly: 'Yearly' } as Record<Cycle, string>,
    cycleNote: 'Charges set to daily, monthly or yearly are added to Recurring invoices automatically when you download or save this invoice.',
    willRecur: (list: string) => `Will be added to Recurring invoices (${list}) when you download or save this invoice.`,
    alreadySaved: 'Already in the billing history. It is recorded once per invoice number, so nothing was added again.', openRecurring: 'Open Recurring invoices',
    linkClient: 'Client from Clients', pickClient: 'Pick a saved client (optional)', clientsLoading: 'Loading clients…', noClients: 'No saved clients yet. Add one on the Clients page.',
    linked: (n: string) => `Linked to ${n}`, unlink: 'Unlink', openClient: 'Open client',
    filled: (x: string) => `Filled from the client: ${x}. Everything stays editable.`, filledNone: 'Nothing matched the form fields.',
    saveDraft: 'Save draft', saved: 'Saved to billing history.', savedPlans: (n: number) => (n === 1 ? 'Recurring plan saved.' : `${n} recurring plans saved.`), saveFail: 'Could not save to billing history. Is the reads-api reachable?',
    needsApi: 'Billing history and recurring invoices are stored in the database, so they need the reads-api. Set NEXT_PUBLIC_READS_URL and rebuild.',
  },
  h: {
    tabNew: 'New document', tabHistory: 'History', title: 'Billing history', search: 'Search client, project, number', all: 'All', statuses: { draft: 'Draft', issued: 'Issued', paid: 'Paid' },
    kinds: { invoice: 'Invoice', receipt: 'Receipt' }, cols: { date: 'Date', no: 'No.', client: 'Client', project: 'Project', type: 'Type', period: 'Period', total: 'Total', status: 'Status' },
    download: 'Download', pdf: 'PDF', png: 'PNG', empty: 'No documents yet. Download or save an invoice and it appears here.', noMatch: 'No match.', loading: 'Loading…',
    remove: 'Delete', confirmDelete: (n: string) => `Delete ${n} from the history? The number is not reused.`, recurring: 'Recurring', open: 'Open in form', count: (a: number, b: number) => (a === b ? `${b}` : `${a} / ${b}`),
    totals: 'Invoiced (listed)', failDl: 'Could not create the file. Try again.', failDelete: 'Could not delete it. Try again.',
    stopPlansAsk: (n: number) => (n === 1 ? 'This invoice started a recurring plan that is still active. Stop that plan too, so it creates no more invoices?' : `This invoice started ${n} recurring plans that are still active. Stop them too, so they create no more invoices?`),
  },
  e: {
    number: 'Enter a document number.', date: 'Enter a valid date.', client: 'Enter the client name.', method: 'Choose a payment method.',
    lines: 'Add at least one charge with a description and a price.', lineHalf: 'Give this charge both a description and a price.',
  },
  b: { pdf: 'Download PDF', png: 'Download PNG', working: 'Preparing…', reset: 'Clear form', fail: 'Could not create the file. Try again.' },
  preview: 'Preview',
  previewNote: 'The file uses the site theme that is active now (dark or light). Switch the theme first if you want a print-friendly light copy.',
  doc: {
    invoice: 'Invoice', receipt: 'Payment receipt', billedTo: 'Billed to', receivedFrom: 'Received from', details: 'Details',
    issue: 'Issue date', due: 'Due date', paid: 'Payment date', type: 'Project type', project: 'Project', method: 'Method', reference: 'Reference',
    description: 'Description', paymentFor: 'Payment for', amount: 'Amount', total: 'Total', amountPaid: 'Amount paid',
    payInfo: 'Payment instructions', notes: 'Notes', stamp: 'Paid', thanks: 'Thank you for your business.', dash: '—',
  },
}
const id: typeof en = {
  eyebrow: 'Internal · Penagihan',
  title: 'Invoice & kwitansi',
  gate: {
    label: 'Kata sandi', button: 'Buka', hint: 'Halaman terbatas. Masukkan kata sandi untuk melanjutkan.',
    wrong: 'Kata sandi salah.', wait: (s: number) => `Terlalu banyak percobaan. Coba lagi dalam ${s} detik.`,
    noCrypto: 'Browser ini tidak dapat memeriksa kata sandi di sini. Buka halaman lewat HTTPS.',
    locked: 'Terlalu banyak percobaan salah. Terkunci 15 menit.', down: 'Tidak dapat menghubungi server login. Coba lagi.',
  },
  tabs: { invoice: 'Invoice', receipt: 'Kwitansi' },
  f: {
    gDoc: 'Dokumen', gClient: 'Klien', gProject: 'Proyek', gCharges: 'Biaya', gExtra: 'Tambahan',
    invNo: 'No. invoice', rctNo: 'No. kwitansi', issue: 'Tanggal terbit', due: 'Jatuh tempo', paid: 'Tanggal pembayaran',
    name: 'Nama klien', company: 'Perusahaan', address: 'Alamat', email: 'Email', phone: 'Telepon',
    type: 'Jenis proyek', selectType: 'Pilih jenis', typeOther: 'Lainnya', typeOtherLabel: 'Sebutkan jenisnya', projectName: 'Nama proyek',
    desc: 'Deskripsi', price: 'Harga', descHint: 'mis. Domain', add: 'Tambah biaya', remove: 'Hapus biaya',
    currency: 'Mata uang', currencyNames: { IDR: 'IDR · Rupiah (Rp)', USD: 'USD · Dolar AS ($)' },
    currencyAuto: (cur: string) => `Terdeteksi otomatis dari bahasa: ${cur}.`, currencyManual: 'Diatur manual.', currencyBack: 'Kembali ke otomatis',
    currencyNote: (cur: string) => `Jumlah dalam ${cur}. Mengganti mata uang hanya mengubah format dan labelnya, tidak ada konversi.`,
    pattern: 'Pola latar',
    patterns: {
      circuit: { name: 'Sirkuit motherboard', desc: 'Hanya motherboard, dari garis halus: soket CPU, slot memori, chipset, dan slot ekspansi yang dihubungkan jalur paralel bertikungan 45° dan jalur serpentine, lengkap dengan pad, via, dan IC kecil, dilembutkan oleh arsiran copper-pour dan kontur keep-out.' },
      vitruvian: { name: 'Lapisan hardware Vitruvian', desc: 'Lingkaran dan persegi Vitruvian dengan figur manusia diganti hardware: lapisan konsentris dari cincin I/O dan bus fabric lewat memori, cache, dan core hingga die silikon, dengan garis proporsi, skala tik, dan catatan lapisan.' },
      blueprint: { name: 'Blueprint', desc: 'Lembar gambar teknik: kisi terukur, flensa bergerigi dalam potongan, bangunan isometrik, poros bertingkat, busur derajat, dan garis dimensi.' },
      guilloche: { name: 'Cetak keamanan guilloché', desc: 'Renda ukiran uang kertas: rosette bundar dari lingkaran yang saling tumpang tindih dan cincin garis halus berlobus, cincin microprint, serta layar garis bersilang yang membentuk moiré yang tidak bisa direproduksi pemindai.' },
    },
    newNumber: 'Terbitkan nomor baru', numberHint: 'Diterbitkan otomatis. Setiap nomor unik dan tidak pernah dipakai dua kali. Nomor baru dibuat setiap halaman ini dibuka atau di-refresh.',
    dueAuto: 'Otomatis 1 bulan setelah tanggal terbit. Bisa diubah.', dueManual: 'Diatur manual.', dueBack: 'Kembali ke 1 bulan setelah tanggal terbit',
    total: 'Total', method: 'Metode pembayaran', selectMethod: 'Pilih metode', methods: ['Transfer bank', 'Tunai', 'E-wallet', 'Kartu', 'Lainnya'],
    reference: 'Referensi invoice', referenceHint: 'mis. INV-20261104-102934-K7QM', payInfo: 'Instruksi pembayaran', payInfoHint: 'Bank, nama rekening, nomor rekening…', notes: 'Catatan',
    optional: 'opsional',
    cycle: 'Penagihan', cycles: { once: 'Sekali bayar', daily: 'Harian', monthly: 'Bulanan', yearly: 'Tahunan' },
    cycleNote: 'Biaya yang diset harian, bulanan, atau tahunan otomatis masuk ke Recurring invoices saat invoice ini diunduh atau disimpan.',
    willRecur: (list: string) => `Akan masuk ke Recurring invoices (${list}) saat invoice ini diunduh atau disimpan.`,
    alreadySaved: 'Sudah ada di riwayat billing. Dicatat satu kali per nomor invoice, jadi tidak ditambahkan lagi.', openRecurring: 'Buka Recurring invoices',
    linkClient: 'Klien dari Clients', pickClient: 'Pilih klien tersimpan (opsional)', clientsLoading: 'Memuat klien…', noClients: 'Belum ada klien tersimpan. Tambahkan di halaman Clients.',
    linked: (n: string) => `Terhubung ke ${n}`, unlink: 'Lepas', openClient: 'Buka klien',
    filled: (x: string) => `Terisi dari klien: ${x}. Semua tetap bisa diedit.`, filledNone: 'Tidak ada data klien yang cocok dengan kolom formulir.',
    saveDraft: 'Simpan draft', saved: 'Tersimpan di riwayat billing.', savedPlans: (n: number) => (n === 1 ? 'Rencana recurring tersimpan.' : `${n} rencana recurring tersimpan.`), saveFail: 'Gagal menyimpan ke riwayat billing. Apakah reads-api bisa dijangkau?',
    needsApi: 'Riwayat billing dan recurring invoices disimpan di database, jadi butuh reads-api. Atur NEXT_PUBLIC_READS_URL lalu build ulang.',
  },
  h: {
    tabNew: 'Dokumen baru', tabHistory: 'Riwayat', title: 'Riwayat billing', search: 'Cari klien, proyek, nomor', all: 'Semua', statuses: { draft: 'Draft', issued: 'Terbit', paid: 'Lunas' },
    kinds: { invoice: 'Invoice', receipt: 'Kwitansi' }, cols: { date: 'Tanggal', no: 'No.', client: 'Klien', project: 'Proyek', type: 'Jenis', period: 'Periode', total: 'Total', status: 'Status' },
    download: 'Unduh', pdf: 'PDF', png: 'PNG', empty: 'Belum ada dokumen. Unduh atau simpan invoice dan akan muncul di sini.', noMatch: 'Tidak ada yang cocok.', loading: 'Memuat…',
    remove: 'Hapus', confirmDelete: (n: string) => `Hapus ${n} dari riwayat? Nomornya tidak dipakai ulang.`, recurring: 'Recurring', open: 'Buka di formulir', count: (a: number, b: number) => (a === b ? `${b}` : `${a} / ${b}`),
    totals: 'Ditagihkan (ditampilkan)', failDl: 'Gagal membuat file. Coba lagi.', failDelete: 'Gagal menghapus. Coba lagi.',
    stopPlansAsk: (n: number) => (n === 1 ? 'Invoice ini memulai satu rencana recurring yang masih aktif. Hentikan juga rencana itu agar tidak membuat invoice lagi?' : `Invoice ini memulai ${n} rencana recurring yang masih aktif. Hentikan juga semuanya agar tidak membuat invoice lagi?`),
  },
  e: {
    number: 'Isi nomor dokumen.', date: 'Isi tanggal yang valid.', client: 'Isi nama klien.', method: 'Pilih metode pembayaran.',
    lines: 'Tambahkan minimal satu biaya dengan deskripsi dan harga.', lineHalf: 'Isi deskripsi dan harga untuk biaya ini.',
  },
  b: { pdf: 'Unduh PDF', png: 'Unduh PNG', working: 'Menyiapkan…', reset: 'Kosongkan formulir', fail: 'Gagal membuat file. Coba lagi.' },
  preview: 'Pratinjau',
  previewNote: 'File memakai tema situs yang sedang aktif (gelap atau terang). Ganti tema dulu jika ingin salinan terang yang hemat tinta.',
  doc: {
    invoice: 'Invoice', receipt: 'Kwitansi', billedTo: 'Ditagihkan kepada', receivedFrom: 'Diterima dari', details: 'Rincian',
    issue: 'Tanggal terbit', due: 'Jatuh tempo', paid: 'Tanggal pembayaran', type: 'Jenis proyek', project: 'Proyek', method: 'Metode', reference: 'Referensi',
    description: 'Deskripsi', paymentFor: 'Pembayaran untuk', amount: 'Jumlah', total: 'Total', amountPaid: 'Jumlah dibayar',
    payInfo: 'Instruksi pembayaran', notes: 'Catatan', stamp: 'Lunas', thanks: 'Terima kasih atas kepercayaan Anda.', dash: '—',
  },
}
export const BL: Record<Locale, typeof en> = { en, id }
export type BillingCopy = typeof en

/** Everything the renderer needs to draw one document (already formatted for the chosen language). */
export type DocModel = {
  kind: DocKind
  locale: Locale
  cur: Currency
  number: string
  dates: { label: string; value: string }[]            // Details column, top: issue/due or payment date
  client: { name: string; company: string; address: string; email: string; phone: string }
  details: { label: string; value: string }[]          // Details column (project type, project, method, reference)
  lines: { desc: string; amountMinor: number }[]
  totalMinor: number
  payInfo: string
  notes: string
}

/* ── a saved billing document ("snapshot") ──────────────────────────────────────────────────────────────────────────
   Everything the Billing form holds, in plain values. It is what goes into the billing history and what a recurring plan
   copies, and buildModel() turns it into the exact same document the live preview draws. */

export type BillLine = { desc: string; price: string; cycle: Cycle }
export type BillSnap = {
  kind: DocKind; locale: Locale; cur: Currency; number: string
  issue: string; due: string; paidOn: string
  clientId: string
  client: { name: string; company: string; address: string; email: string; phone: string }
  typeName: string; projectName: string
  lines: BillLine[]
  method: string; reference: string; payInfo: string; notes: string
  pattern: PatternStyle
}

export const snapTotal = (s: Pick<BillSnap, 'lines' | 'cur'>) => s.lines.reduce((a, l) => a + toMinor(l.price, s.cur), 0)

export function buildModel(s: BillSnap): DocModel {
  const c = BL[s.locale], d = c.doc, f = c.f
  const shown = s.lines.filter(l => l.desc.trim() || l.price).map(l => ({
    desc: l.desc.trim() + (l.cycle !== 'once' ? ` · ${f.cycles[l.cycle]}` : ''),
    amountMinor: toMinor(l.price, s.cur),
  }))
  const project = [{ label: d.type, value: s.typeName }, { label: d.project, value: s.projectName.trim() }]
  return {
    kind: s.kind, locale: s.locale, cur: s.cur, number: s.number.trim(),
    dates: s.kind === 'invoice'
      ? [{ label: d.issue, value: longDate(s.issue, s.locale) }, { label: d.due, value: longDate(s.due, s.locale) }]
      : [{ label: d.paid, value: longDate(s.paidOn, s.locale) }],
    details: s.kind === 'invoice' ? project : [{ label: d.method, value: s.method }, { label: d.reference, value: s.reference.trim() }, ...project],
    client: { name: s.client.name.trim(), company: s.client.company.trim(), address: s.client.address.trim(), email: s.client.email.trim(), phone: s.client.phone.trim() },
    lines: shown, totalMinor: shown.reduce((a, l) => a + l.amountMinor, 0),
    payInfo: s.kind === 'invoice' ? s.payInfo : '', notes: s.notes,
  }
}
