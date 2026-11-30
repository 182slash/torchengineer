/** Quick Reply (/quick-reply/): types, categories, the built-in general templates and the {placeholder} helpers.
 *  The templates are what clients read, so they stay in Indonesian (same rule as the Outreach templates). They are written to fit every
 *  service (website, network, infrastructure, security, software, cloud ...): the service goes into {layanan} / {proyek}. */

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
  T('inq-greeting', 'inquiry', 'Greeting and needs discovery', `Halo {nama} 👋
Terima kasih sudah menghubungi Torch Engineer.

Agar kami bisa membantu dengan tepat untuk kebutuhan {layanan}, boleh diceritakan sedikit:
1. Apa tujuan atau masalah utama yang ingin diselesaikan?
2. Apakah saat ini sudah ada sistem / perangkat / infrastruktur yang berjalan?
3. Target waktu dan kisaran anggaran, jika sudah ada?

Setelah itu kami siapkan gambaran solusi dan estimasinya. Terima kasih 🙏`),
  T('inq-price', 'inquiry', 'Answer: pricing question', `Halo {nama}, terima kasih atas pertanyaannya.

Biaya untuk {layanan} bergantung pada ruang lingkup, kompleksitas, dan kebutuhan spesifik masing-masing bisnis, jadi kami tidak menetapkan satu harga untuk semua.

Agar penawaran akurat, kami perlu memahami kebutuhan Anda terlebih dahulu. Setelah brief singkat, kami kirimkan penawaran tertulis lengkap dengan rincian pekerjaan dan estimasi waktu, tanpa biaya tersembunyi.

Boleh kami jadwalkan diskusi singkat?`),
  T('inq-timeline', 'inquiry', 'Answer: timeline question', `Halo {nama}, terima kasih sudah bertanya.

Estimasi waktu pengerjaan {layanan} umumnya ditentukan oleh ruang lingkup dan kesiapan materi / akses dari pihak Anda. Setelah kebutuhan terkonfirmasi, kami akan mengirimkan jadwal kerja per tahap beserta tanggal targetnya.

Kami selalu menginformasikan progres secara berkala agar Anda tahu posisi proyek setiap saat.`),
  T('inq-more-info', 'inquiry', 'Ask for more details', `Halo {nama}, terima kasih informasinya.

Supaya kami tidak salah mengartikan kebutuhan {proyek}, mohon bantu lengkapi:
1. Gambaran singkat kondisi saat ini
2. Hasil yang diharapkan setelah proyek selesai
3. Dokumen / referensi / akses yang bisa kami pelajari (jika ada)

Semakin jelas informasinya, semakin tepat solusi dan estimasi yang bisa kami berikan 🙏`),
  T('inq-meeting', 'inquiry', 'Invite to a short discussion', `Halo {nama}, agar lebih cepat dan jelas, bagaimana jika kita diskusi singkat (15-30 menit) untuk membahas {proyek}?

Usulan kami: {tanggal} pukul {jam}. Bisa lewat telepon, Google Meet, atau bertemu langsung, sesuai kenyamanan Anda.

Jika waktunya kurang cocok, silakan kabari jadwal yang tersedia 🙏`),

  /* ── follow up ───────────────────────────────────────── */
  T('fu-proposal', 'followup', 'Follow up: proposal sent', `Halo {nama} 👋
Kami menindaklanjuti penawaran {proyek} yang sudah kami kirim. Mungkin pesan sebelumnya terselip di antara kesibukan Anda.

Jika ada bagian yang ingin didiskusikan, dari ruang lingkup, jadwal, maupun biaya, kami senang membantu menjelaskan atau menyesuaikannya.

Kami tunggu kabarnya ya. Terima kasih 🙏`),
  T('fu-meeting', 'followup', 'Follow up: after a discussion', `Halo {nama}, terima kasih untuk waktu diskusinya kemarin 🙏

Sesuai pembicaraan, kami akan menyiapkan rangkuman kebutuhan dan penawaran untuk {proyek}. Jika ada hal yang ingin ditambahkan atau diubah dari yang kita bahas, silakan kabari kami.

Langkah berikutnya: kami kirimkan dokumen tersebut paling lambat {tanggal}.`),
  T('fu-last', 'followup', 'Follow up: last gentle nudge', `Halo {nama}, kami menutup follow up terkait {proyek} agar tidak mengganggu.

Jika saat ini belum menjadi prioritas, tidak masalah sama sekali. Penawaran dan diskusi kita tetap bisa dilanjutkan kapan pun Anda siap, cukup balas pesan ini.

Terima kasih atas waktunya, dan semoga bisnis Anda terus berkembang 🙏`),

  /* ── reminder ────────────────────────────────────────── */
  T('rem-schedule', 'reminder', 'Reminder: meeting / survey / on-site visit', `Halo {nama}, ini pengingat untuk jadwal {layanan} kita:

📅 {tanggal}
🕐 {jam}

Mohon konfirmasi kehadiran atau kabari jika perlu penjadwalan ulang. Terima kasih 🙏`),
  T('rem-materials', 'reminder', 'Reminder: materials / access needed from client', `Halo {nama}, mengingatkan untuk {proyek}: kami masih menunggu materi / data / akses berikut dari Anda:

{link}

Setelah lengkap, pekerjaan bisa kami lanjutkan sesuai jadwal. Jika ada kendala, kabari saja, kami siap bantu 🙏`),
  T('rem-renewal', 'reminder', 'Reminder: service renewal (domain, hosting, license, maintenance)', `Halo {nama}, ini pengingat bahwa layanan {layanan} Anda akan berakhir pada {jatuh_tempo}.

Agar layanan tetap aktif tanpa gangguan, mohon konfirmasi perpanjangannya sebelum tanggal tersebut. Kami siapkan invoice begitu Anda setuju.

Terima kasih atas kepercayaannya 🙏`),

  /* ── billing ─────────────────────────────────────────── */
  T('bill-invoice', 'billing', 'Billing: send an invoice', `Halo {nama}, berikut invoice untuk {proyek}:

🧾 No. invoice: {no_invoice}
💰 Nominal: {nominal}
📅 Jatuh tempo: {jatuh_tempo}

Pembayaran dapat dilakukan ke:
{info_pembayaran}

Mohon kirimkan bukti transfer setelah pembayaran. Terima kasih 🙏`),
  T('bill-due-soon', 'billing', 'Billing: due-date reminder (before)', `Halo {nama}, pengingat ramah: invoice {no_invoice} sebesar {nominal} akan jatuh tempo pada {jatuh_tempo}.

Jika sudah dibayar, abaikan pesan ini dan mohon kirimkan bukti transfernya. Jika ada kendala, kabari kami agar bisa dibantu.

Terima kasih 🙏`),
  T('bill-overdue', 'billing', 'Billing: overdue (polite)', `Halo {nama}, kami melihat invoice {no_invoice} sebesar {nominal} (jatuh tempo {jatuh_tempo}) belum kami terima pembayarannya.

Mohon dicek kembali. Jika sudah dibayar, kirimkan bukti transfer agar kami perbarui catatan. Jika ada kendala atau butuh penyesuaian jadwal, silakan sampaikan.

Pembayaran ke:
{info_pembayaran}

Terima kasih atas perhatiannya 🙏`),
  T('bill-final', 'billing', 'Billing: overdue (firm, final notice)', `Halo {nama}, ini pemberitahuan terakhir terkait invoice {no_invoice} sebesar {nominal} yang sudah melewati jatuh tempo ({jatuh_tempo}).

Mohon pembayaran diselesaikan paling lambat {tanggal}. Setelah tanggal tersebut, layanan {layanan} dapat kami tangguhkan sementara sesuai kesepakatan, dan pekerjaan dilanjutkan setelah pembayaran diterima.

Jika sudah membayar atau ingin membahas solusi, segera hubungi kami. Terima kasih 🙏`),
  T('bill-received', 'billing', 'Billing: payment received', `Halo {nama}, pembayaran {nominal} untuk invoice {no_invoice} sudah kami terima ✅

Terima kasih atas pembayarannya. Kuitansi resmi dapat kami kirimkan bila diperlukan.

Kami lanjutkan pekerjaan {proyek} sesuai jadwal 🙏`),

  /* ── confirmation ────────────────────────────────────── */
  T('conf-kickoff', 'confirm', 'Confirmation: agreement and project start', `Halo {nama}, terima kasih atas kepercayaan Anda 🙏

Kami konfirmasi kesepakatan untuk {proyek}. Untuk memulai, langkah berikutnya:
1. Pembayaran awal sesuai penawaran
2. Pengiriman materi / data / akses yang dibutuhkan
3. Kami kirimkan jadwal kerja per tahap

Pekerjaan dimulai setelah poin 1 dan 2 kami terima. Jika ada pertanyaan, kabari kami kapan saja.`),
  T('conf-schedule', 'confirm', 'Confirmation: visit / installation / meeting schedule', `Halo {nama}, kami konfirmasi jadwal {layanan}:

📅 {tanggal}
🕐 {jam}

Mohon pastikan akses lokasi / sistem sudah siap dan ada PIC yang bisa kami hubungi. Terima kasih 🙏`),
  T('conf-request', 'confirm', 'Confirmation: request received (support)', `Halo {nama}, laporan / permintaan Anda sudah kami terima ✅

Tim kami sedang memeriksa dan akan mengabari perkembangannya secepat mungkin. Jika ada informasi tambahan yang bisa membantu (tangkapan layar, waktu kejadian, pesan error), silakan kirimkan di sini.

Terima kasih sudah bersabar 🙏`),

  /* ── project update ──────────────────────────────────── */
  T('upd-progress', 'update', 'Update: project progress', `Halo {nama}, update progres {proyek}:

✅ Selesai: 
🔄 Sedang dikerjakan: 
⏭️ Berikutnya: 

Estimasi tahap berikutnya selesai: {tanggal}. Jika ada masukan, silakan sampaikan agar bisa kami akomodasi lebih awal 🙏`),
  T('upd-done', 'update', 'Update: project finished and handover', `Halo {nama}, kabar baik: {proyek} sudah selesai dan siap diserahterimakan 🎉

Silakan dicek dan diuji di: {link}

Mohon sampaikan masukan atau revisi (jika ada) paling lambat {tanggal} agar bisa kami selesaikan dalam masa garansi / revisi. Setelah semuanya sesuai, kami lanjutkan dengan serah terima dan penagihan akhir.

Terima kasih 🙏`),

  /* ── closing ─────────────────────────────────────────── */
  T('close-thanks', 'closing', 'Closing: thank you and ask for a review', `Halo {nama}, terima kasih sudah mempercayakan {proyek} kepada Torch Engineer 🙏

Jika layanan kami membantu, kami sangat menghargai jika Anda berkenan memberikan testimoni singkat. Masukan Anda berarti besar untuk kami berkembang.

Untuk bantuan, pemeliharaan, atau kebutuhan berikutnya, kami selalu siap. Sukses selalu untuk bisnis Anda!`),
  T('close-pause', 'closing', 'Closing: client postponed or declined', `Halo {nama}, terima kasih atas kabarnya dan atas waktu yang sudah diberikan 🙏

Kami mengerti, dan tidak masalah sama sekali. Jika kebutuhan {layanan} muncul kembali, cukup hubungi kami; semua diskusi sebelumnya masih tersimpan sehingga kita bisa melanjutkan dengan cepat.

Semoga bisnis Anda terus lancar.`),
]
