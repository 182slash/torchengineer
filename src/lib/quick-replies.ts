/** Quick Reply (/quick-reply/): types, categories, the built-in general templates and the {placeholder} helpers.
 *  The templates are what clients read, so they stay in Indonesian (same rule as the Outreach templates). They are written to fit every
 *  service (website, network, infrastructure, security, software, cloud ...): the service goes into {layanan} / {proyek}.
 *
 *  VOICE: straight-shooter, professional. Short sentences, the point first, one clear next step and a date where it matters. No filler
 *  pleasantries, no emoji, no begging. Firm where money or deadlines are involved, never rude. Keep this voice when adding or editing a
 *  built-in (ids and placeholders stay the same, so saved copies keep their link to the built-in). */

export type Category = 'inquiry' | 'followup' | 'reminder' | 'billing' | 'confirm' | 'update' | 'closing' | 'other'
export type QuickReply = { id: string; category: Category; title: string; body: string; builtin?: string }

export const CATEGORIES: { id: Category; label: string }[] = [
  { id: 'inquiry', label: 'Inquiry' },
  { id: 'followup', label: 'Follow up' },
  { id: 'reminder', label: 'Reminder' },
  { id: 'billing', label: 'Billing' },
  { id: 'confirm', label: 'Confirmation' },
  { id: 'update', label: 'Project update' },
  { id: 'closing', label: 'Closing' },
  { id: 'other', label: 'Other' },
]
export const isCategory = (c: unknown): c is Category => CATEGORIES.some(x => x.id === c)

export const MAX_BODY = 4000
export const MAX_TITLE = 120

/** Placeholders offered as one-tap chips in the editor. {name} in the text is replaced when the message is copied. */
export const PLACEHOLDERS: { key: string; label: string }[] = [
  { key: 'nama', label: 'Client name' },
  { key: 'layanan', label: 'Service' },
  { key: 'proyek', label: 'Project' },
  { key: 'tanggal', label: 'Date' },
  { key: 'jam', label: 'Time' },
  { key: 'nominal', label: 'Amount' },
  { key: 'no_invoice', label: 'Invoice no.' },
  { key: 'jatuh_tempo', label: 'Due date' },
  { key: 'info_pembayaran', label: 'Payment info' },
  { key: 'link', label: 'Link' },
]

const PH = /\{([a-z_]{1,24})\}/g
/** The distinct {placeholders} used in a text, in order of appearance. */
export const placeholdersIn = (text: string): string[] => [...new Set([...text.matchAll(PH)].map(m => m[1]))]
/** Replace the placeholders that have a value; the others stay as {name} so a missed one is easy to spot. */
export const fillText = (text: string, values: Record<string, string>): string =>
  text.replace(PH, (whole, k: string) => (values[k]?.trim() ? values[k].trim() : whole))

const T = (id: string, category: Category, title: string, body: string): QuickReply => ({ id, category, title, body, builtin: id })

export const DEFAULTS: QuickReply[] = [
  /* ── inquiry ─────────────────────────────────────────── */
  T('inq-greeting', 'inquiry', 'Greeting and needs discovery', `Halo {nama}, terima kasih sudah menghubungi Torch Engineer.

Agar solusi untuk kebutuhan {layanan} tepat sasaran, mohon jawab tiga hal ini:
1. Tujuan atau masalah utama yang ingin diselesaikan.
2. Sistem, perangkat, atau infrastruktur yang sudah berjalan saat ini.
3. Target waktu dan kisaran anggaran.

Setelah itu kami kirim gambaran solusi dan estimasi biaya.`),
  T('inq-price', 'inquiry', 'Answer: pricing question', `Halo {nama}, terima kasih atas pertanyaannya.

Biaya {layanan} tidak bisa dipatok satu angka. Besarnya ditentukan oleh ruang lingkup, kompleksitas, dan kebutuhan spesifik bisnis Anda.

Agar angkanya akurat, kami perlu brief singkat lebih dulu. Setelah itu kami kirim penawaran tertulis berisi rincian pekerjaan, estimasi waktu, dan biaya, tanpa biaya tersembunyi.

Kapan Anda bisa diskusi singkat?`),
  T('inq-timeline', 'inquiry', 'Answer: timeline question', `Halo {nama}, berikut jawaban soal waktu pengerjaan {layanan}.

Durasi ditentukan oleh ruang lingkup dan kecepatan materi atau akses dari pihak Anda. Setelah kebutuhan terkonfirmasi, kami kirim jadwal per tahap lengkap dengan tanggal target.

Progres kami laporkan berkala, sehingga posisi proyek selalu jelas.`),
  T('inq-more-info', 'inquiry', 'Ask for more details', `Halo {nama}, terima kasih atas informasinya.

Agar kebutuhan {proyek} tidak salah kami artikan, mohon lengkapi:
1. Kondisi saat ini, singkat saja.
2. Hasil yang diharapkan setelah proyek selesai.
3. Dokumen, referensi, atau akses yang bisa kami pelajari, jika ada.

Semakin jelas datanya, semakin tepat solusi dan estimasinya.`),
  T('inq-meeting', 'inquiry', 'Invite to a short discussion', `Halo {nama}, agar lebih cepat dan jelas, kami usul diskusi singkat 15-30 menit untuk membahas {proyek}.

Usulan jadwal: {tanggal}, pukul {jam}. Bisa lewat telepon, Google Meet, atau tatap muka.

Jika jadwal ini tidak cocok, kirimkan waktu yang tersedia dan kami sesuaikan.`),

  /* ── follow up ───────────────────────────────────────── */
  T('fu-proposal', 'followup', 'Follow up: proposal sent', `Halo {nama}, kami menindaklanjuti penawaran {proyek} yang sudah dikirim.

Apakah sudah sempat Anda tinjau? Jika ada bagian yang perlu dibahas (ruang lingkup, jadwal, atau biaya), sampaikan langsung dan kami jelaskan atau sesuaikan.

Mohon kabari keputusan Anda paling lambat {tanggal}, agar jadwal kerja kami bisa dialokasikan untuk Anda.`),
  T('fu-meeting', 'followup', 'Follow up: after a discussion', `Halo {nama}, terima kasih untuk waktu diskusinya.

Sesuai pembahasan, kami siapkan rangkuman kebutuhan dan penawaran untuk {proyek}. Jika ada poin yang ingin ditambah atau diubah, kabari kami sebelum dokumen dikirim.

Dokumen kami kirim paling lambat {tanggal}.`),
  T('fu-last', 'followup', 'Follow up: final nudge', `Halo {nama}, ini follow up terakhir kami terkait {proyek}.

Jika saat ini belum jadi prioritas, tidak masalah. Kami tutup follow up supaya tidak mengganggu. Penawaran dan diskusi kita tetap bisa dilanjutkan kapan pun Anda siap, cukup balas pesan ini.

Terima kasih atas waktunya.`),

  /* ── reminder ────────────────────────────────────────── */
  T('rem-schedule', 'reminder', 'Reminder: meeting / survey / on-site visit', `Halo {nama}, pengingat jadwal {layanan}:

Tanggal: {tanggal}
Jam: {jam}

Mohon konfirmasi kehadiran, atau kabari jika perlu dijadwalkan ulang.`),
  T('rem-materials', 'reminder', 'Reminder: materials / access needed from client', `Halo {nama}, untuk {proyek} kami masih menunggu materi, data, atau akses berikut dari Anda:

{link}

Pekerjaan berikutnya tertahan sampai semuanya lengkap. Mohon kirim paling lambat {tanggal}. Jika ada kendala, beri tahu kami sekarang agar bisa dicarikan jalan keluar.`),
  T('rem-renewal', 'reminder', 'Reminder: service renewal (domain, hosting, license, maintenance)', `Halo {nama}, layanan {layanan} Anda berakhir pada {jatuh_tempo}.

Agar layanan tetap aktif tanpa gangguan, konfirmasikan perpanjangan sebelum tanggal tersebut. Begitu Anda setuju, kami terbitkan invoice-nya.

Tanpa perpanjangan, layanan dapat berhenti setelah tanggal tersebut.`),

  /* ── billing ─────────────────────────────────────────── */
  T('bill-invoice', 'billing', 'Billing: send an invoice', `Halo {nama}, berikut invoice untuk {proyek}:

No. invoice: {no_invoice}
Nominal: {nominal}
Jatuh tempo: {jatuh_tempo}

Pembayaran ke:
{info_pembayaran}

Mohon kirim bukti transfer setelah pembayaran dilakukan.`),
  T('bill-due-soon', 'billing', 'Billing: due-date reminder (before)', `Halo {nama}, pengingat: invoice {no_invoice} sebesar {nominal} jatuh tempo pada {jatuh_tempo}.

Jika sudah dibayar, abaikan pesan ini dan kirim bukti transfernya. Jika ada kendala, sampaikan sekarang agar bisa kami bantu sebelum jatuh tempo.`),
  T('bill-overdue', 'billing', 'Billing: overdue, first notice', `Halo {nama}, invoice {no_invoice} sebesar {nominal} sudah melewati jatuh tempo ({jatuh_tempo}) dan pembayarannya belum kami terima.

Mohon selesaikan pembayaran hari ini ke:
{info_pembayaran}

Jika sudah membayar, kirim bukti transfer agar catatan kami diperbarui. Jika ada kendala, hubungi kami hari ini untuk mencari solusi.`),
  T('bill-final', 'billing', 'Billing: overdue, final notice', `Halo {nama}, ini pemberitahuan terakhir untuk invoice {no_invoice} sebesar {nominal}, yang jatuh tempo pada {jatuh_tempo}.

Pembayaran harus kami terima paling lambat {tanggal}. Setelah tanggal itu, layanan {layanan} dapat kami tangguhkan sementara sesuai kesepakatan, dan pekerjaan dilanjutkan setelah pembayaran masuk.

Jika sudah membayar, kirim buktinya sekarang. Jika ingin membahas solusi, hubungi kami sebelum tanggal tersebut.`),
  T('bill-received', 'billing', 'Billing: payment received', `Halo {nama}, pembayaran {nominal} untuk invoice {no_invoice} sudah kami terima. Terima kasih.

Kuitansi resmi bisa kami kirim jika diperlukan. Pekerjaan {proyek} berlanjut sesuai jadwal.`),

  /* ── confirmation ────────────────────────────────────── */
  T('conf-kickoff', 'confirm', 'Confirmation: agreement and project start', `Halo {nama}, terima kasih atas kepercayaannya. Kami konfirmasi kesepakatan untuk {proyek}.

Agar pekerjaan bisa dimulai, kami butuh:
1. Pembayaran awal sesuai penawaran.
2. Materi, data, dan akses yang diperlukan.

Pekerjaan dimulai setelah dua hal itu kami terima. Jadwal kerja per tahap kami kirim begitu keduanya terpenuhi.`),
  T('conf-schedule', 'confirm', 'Confirmation: visit / installation / meeting schedule', `Halo {nama}, konfirmasi jadwal {layanan}:

Tanggal: {tanggal}
Jam: {jam}

Pastikan akses lokasi atau sistem sudah siap dan ada PIC yang bisa kami hubungi.`),
  T('conf-request', 'confirm', 'Confirmation: request received (support)', `Halo {nama}, laporan Anda sudah kami terima. Tim kami sedang memeriksanya dan akan mengabari perkembangannya secepat mungkin.

Untuk mempercepat penanganan, kirim juga tangkapan layar, waktu kejadian, dan pesan error jika ada.`),

  /* ── project update ──────────────────────────────────── */
  T('upd-progress', 'update', 'Update: project progress', `Halo {nama}, update progres {proyek}:

Selesai: 
Sedang dikerjakan: 
Berikutnya: 

Estimasi tahap berikutnya selesai: {tanggal}. Masukan Anda paling mudah kami akomodasi jika disampaikan sekarang.`),
  T('upd-done', 'update', 'Update: project finished and handover', `Halo {nama}, {proyek} sudah selesai dan siap diserahterimakan.

Silakan cek dan uji di: {link}

Sampaikan revisi, jika ada, paling lambat {tanggal} agar masuk dalam masa revisi. Setelah semuanya sesuai, kami lanjut ke serah terima dan penagihan akhir.`),

  /* ── closing ─────────────────────────────────────────── */
  T('close-thanks', 'closing', 'Closing: thank you and ask for a review', `Halo {nama}, terima kasih sudah mempercayakan {proyek} kepada Torch Engineer.

Jika hasilnya sesuai harapan, kami minta testimoni singkat dari Anda. Itu sangat membantu kami.

Untuk bantuan, pemeliharaan, atau kebutuhan berikutnya, hubungi kami kapan saja.`),
  T('close-pause', 'closing', 'Closing: client postponed or declined', `Halo {nama}, terima kasih atas kabarnya, kami mengerti.

Jika kebutuhan {layanan} muncul lagi, hubungi kami. Seluruh diskusi sebelumnya tersimpan, jadi kita bisa lanjut tanpa mengulang dari awal.

Semoga bisnis Anda lancar.`),
]
