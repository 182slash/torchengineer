// Content and helpers for the hidden website order form (/website-form/).
// View: src/components/pages/WebsiteOrderView.tsx
//
// ┌─────────────────────────────────────────────────────────────────────────────────────────────────────────────┐
// │  INDONESIAN ONLY — NOTE FOR AI ASSISTANTS AND DEVELOPERS: DO NOT TRANSLATE THIS PAGE.                       │
// │                                                                                                             │
// │  The owner wants the website order form in Indonesian only. Do NOT add an English version, do NOT turn      │
// │  `WO` back into an { en, id } pair, do NOT move this text into lib/i18n/translations.ts and do NOT make     │
// │  the page follow the EN/ID toggle. The page is locked to Indonesian in lib/i18n/LanguageContext.tsx         │
// │  (LOCKED_LOCALES); the language toggle is hidden there on purpose. The e-mail sent to the team is Indonesian │
// │  too (emailjs/template-website-order.html). If a request says "translate the site", skip this page.         │
// └─────────────────────────────────────────────────────────────────────────────────────────────────────────────┘
//
// Kept in its own file instead of translations.ts on purpose: the page is not part of the public site, so none of
// this text ends up in the site search index. Every list is answered by INDEX.

/** Budget scale in IDR. `max: null` = no upper limit. The last entry of BUDGETS in the copy is "not sure yet". */
export const BUDGET_RANGES: { min: number; max: number | null }[] = [
  { min: 0, max: 500_000 },
  { min: 500_000, max: 1_000_000 },
  { min: 1_000_000, max: 2_000_000 },
  { min: 2_000_000, max: 5_000_000 },
  { min: 5_000_000, max: 10_000_000 },
  { min: 10_000_000, max: 25_000_000 },
  { min: 25_000_000, max: 50_000_000 },
  { min: 50_000_000, max: 100_000_000 },
  { min: 100_000_000, max: null },
]
/** Index of the "not sure yet" choice in the budget dropdown (one past the numeric ranges). */
export const BUDGET_UNSURE = BUDGET_RANGES.length

/** 1500000 -> "1.500.000" (Indonesian thousands separator, no locale/ICU dependency). */
export const dots = (n: number | string) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.')

type Words = { under: string; above: string; unsure: string }
export const budgetLabels = (w: Words): string[] => [
  ...BUDGET_RANGES.map(r =>
    r.min === 0 ? `${w.under} IDR ${dots(r.max!)}`
    : r.max === null ? `${w.above} IDR ${dots(r.min)}`
    : `IDR ${dots(r.min)} – ${dots(r.max)}`),
  w.unsure,
]

/** Where an exact amount falls on the scale (index into BUDGET_RANGES), or -1. */
export const rangeOf = (amount: number) => BUDGET_RANGES.findIndex(r => amount >= r.min && (r.max === null || amount < r.max))

type Copy = {
  eyebrow: string; title: string; intro: string
  optional: string; sending: string; sendAnother: string; errName: string; errEmailInvalid: string; errFailed: string
  /** labels of the e-mail sent to the team */
  mail: { order: string; category: string; budgetRange: string; budgetExact: string; needed: string; pages: string; features: string; domain: string; content: string; currentSite: string; references: string; pref: string; referral: string; description: string; notes: string }
  gProject: string; gBudget: string; gFeatures: string; gContact: string; gExtra: string
  category: string; selectCategory: string; categories: string[]; otherIdx: number
  categoryOther: string; categoryOtherHint: string
  description: string; descriptionHint: string
  pages: string; selectPages: string; pagesList: string[]
  budgetRange: string; selectBudget: string; budgetUnder: string; budgetAbove: string; budgetUnsure: string
  budgetExact: string; budgetExactHint: string; budgetMismatch: (range: string) => string
  timeline: string; selectTimeline: string; timelines: string[]
  featuresHint: string; features: string[]
  domain: string; selectDomain: string; domains: string[]
  content: string; selectContent: string; contents: string[]
  currentSite: string; currentSiteHint: string
  references: string; referencesHint: string
  name: string; company: string; companyHint: string
  phone: string; email: string; contactNote: string
  contactPref: string; selectContactPref: string; contactPrefs: string[]
  notes: string; notesHint: string
  referral: string; referralHint: string
  send: string
  errCategory: string; errCategoryOther: string; errBudget: string; errDescription: string
  errContact: string; errPhone: string
  sentTitle: string; sentBody: string; sentSummary: string
}

export const WO: Copy = {
  eyebrow: 'Pesan website',
  title: 'Mari bangun website Anda.',
  intro: 'Ceritakan kebutuhan dan anggaran Anda. Kami akan meninjaunya dan kembali dengan proposal serta penawaran harga. Kolom bertanda * wajib diisi; sisanya hanya membantu kami membuat penawaran yang lebih tepat.',
  optional: 'opsional', sending: 'Mengirim…', sendAnother: 'Kirim lagi',
  errName: 'Nama lengkap wajib diisi.', errEmailInvalid: 'Masukkan alamat email yang valid.',
  errFailed: 'Terjadi kesalahan. Coba lagi atau kirim email ke support@torchengineer.com',
  mail: {
    order: 'Pesanan website', category: 'Kategori', budgetRange: 'Rentang anggaran', budgetExact: 'Anggaran pasti', needed: 'Dibutuhkan',
    pages: 'Jumlah halaman', features: 'Fitur', domain: 'Domain & hosting', content: 'Logo & konten', currentSite: 'Website saat ini',
    references: 'Website yang disukai', pref: 'Cara menghubungi', referral: 'Kode referral / mitra', description: 'Deskripsi proyek', notes: 'Lain-lain',
  },
  gProject: 'Proyeknya', gBudget: 'Anggaran & waktu', gFeatures: 'Fitur yang dibutuhkan', gContact: 'Cara menghubungi Anda', gExtra: 'Tambahan',
  category: 'Kategori website',
  selectCategory: 'Pilih kategori…',
  categories: [
    'Company profile', 'Landing page', 'E-commerce / toko online', 'Portofolio', 'Blog / berita / media',
    'Reservasi / booking', 'Aplikasi web / sistem khusus', 'Marketplace / direktori', 'Pendidikan / sekolah / kursus',
    'Undangan digital (acara / pernikahan)', 'Restoran / kafe', 'Nonprofit / donasi', 'Redesain website yang sudah ada',
    'Perawatan website yang sudah ada', 'Lainnya',
  ],
  otherIdx: 14,
  categoryOther: 'Website jenis apa?', categoryOtherHint: 'mis. listing properti, portal booking untuk klinik…',
  description: 'Jelaskan proyek Anda',
  descriptionHint: 'Untuk apa, siapa penggunanya, dan apa yang bisa dilakukan pengunjung? Beberapa kalimat sudah cukup.',
  pages: 'Jumlah halaman', selectPages: 'Pilih…',
  pagesList: ['1 halaman', '2–5 halaman', '6–10 halaman', '11–20 halaman', 'Lebih dari 20 halaman', 'Belum tahu'],
  budgetRange: 'Rentang anggaran', selectBudget: 'Pilih rentang…',
  budgetUnder: 'Di bawah', budgetAbove: 'Di atas', budgetUnsure: 'Belum tahu, butuh saran',
  budgetExact: 'Anggaran Anda (pasti)', budgetExactHint: 'Opsional. Tulis jumlah yang Anda siapkan.',
  budgetMismatch: r => `Jumlah ini di luar rentang yang Anda pilih (${r}). Tidak masalah, keduanya kami catat.`,
  timeline: 'Kapan dibutuhkan?', selectTimeline: 'Pilih jangka waktu…',
  timelines: ['Secepatnya (dalam 2 minggu)', '2–4 minggu', '1–2 bulan', '3 bulan atau lebih', 'Fleksibel, tanpa tenggat pasti'],
  featuresHint: 'Ketuk semua yang Anda harapkan ada di website.',
  features: [
    'Formulir kontak', 'Tombol WhatsApp', 'Pembayaran online', 'Katalog produk', 'Keranjang & checkout', 'Login / akun pengguna',
    'Panel admin (bisa edit sendiri)', 'Sistem booking', 'Multi-bahasa', 'Blog / berita', 'Pengaturan SEO', 'Analitik',
    'Live chat', 'Peta & lokasi', 'Newsletter / email', 'Perawatan berkelanjutan',
  ],
  domain: 'Domain & hosting', selectDomain: 'Pilih…',
  domains: ['Sudah punya keduanya', 'Punya domain, butuh hosting', 'Belum punya keduanya', 'Belum tahu'],
  content: 'Logo & konten', selectContent: 'Pilih…',
  contents: ['Semua sudah siap', 'Sudah ada logo, butuh bantuan sisanya', 'Butuh bantuan konten dan branding', 'Belum tahu'],
  currentSite: 'Website saat ini', currentSiteHint: 'Alamat website Anda yang sudah ada, jika ada',
  references: 'Website yang Anda suka', referencesHint: 'Tautan ke website yang tampilan atau fiturnya Anda sukai',
  name: 'Nama lengkap', company: 'Bisnis / perusahaan', companyHint: 'Nama bisnis atau organisasi Anda',
  phone: 'Telepon / WhatsApp', email: 'Email', contactNote: 'Isi minimal satu: nomor telepon atau email.',
  contactPref: 'Cara terbaik menghubungi Anda', selectContactPref: 'Pilih…',
  contactPrefs: ['WhatsApp', 'Telepon', 'Email', 'Bebas'],
  notes: 'Ada hal lain yang perlu kami tahu?', notesHint: 'Tenggat, permintaan khusus, sistem yang harus terhubung…',
  referral: 'Kode referral / mitra', referralHint: 'Jika ada yang merekomendasikan kami',
  send: 'Kirim pesanan',
  errCategory: 'Silakan pilih kategori.', errCategoryOther: 'Silakan tulis jenis website yang dimaksud.',
  errBudget: 'Silakan pilih rentang anggaran.', errDescription: 'Silakan jelaskan proyek Anda (minimal beberapa kata).',
  errContact: 'Isi nomor telepon atau email agar kami bisa menghubungi Anda.',
  errPhone: 'Masukkan nomor telepon yang valid.',
  sentTitle: 'Pesanan diterima.',
  sentBody: 'Terima kasih. Kami akan meninjau proyek Anda dan kembali dengan proposal serta penawaran harga.',
  sentSummary: 'Yang kami terima',
}
