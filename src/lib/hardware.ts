// Hardware catalogue. To add a product: append ONE object to RAW below (slug must be unique).
// To add a category: add a key to CATEGORIES and use it in the product's `category`.
// Text that differs per language is an `L` ({ en, id }); technical values can be plain strings.
// Specs come from the manufacturer's public product pages. Only product facts live here —
// no contact details or addresses.

import imageManifest from './hardware-images.json'

export type L = { en: string; id: string }
export type Locale = keyof L
export type Txt = string | L
export type Spec = { k: L; v: Txt }
export type SpecGroup = { label: L; rows: Spec[] }
export type Product = {
  slug: string
  model: string                 // short model code shown as the big title, e.g. "MGU12"
  name: L                       // descriptive name
  category: CategoryKey
  tagline: L                    // one-line summary shown on the list
  overview: L[]                 // paragraphs
  interfaces: string[]          // chips
  stats: { label: L; value: string }[]   // 3–4 headline numbers
  features: { title: L; text: L }[]
  groups: SpecGroup[]
  standards?: string[]          // erasure standards
  certs: string[]
  layout?: { label: L; items: L[] }[]    // physical ports / panels
  accessories?: string[]
}

const l = (en: string, id: string): L => ({ en, id })
export const tx = (v: Txt, locale: Locale) => (typeof v === 'string' ? v : v[locale])

export const CATEGORIES = {
  multi: l('Multi-Interface', 'Multi-Antarmuka'),
  nvme: l('M.2 / NVMe', 'M.2 / NVMe'),
  sassata: l('SAS / SATA', 'SAS / SATA'),
  usb: l('USB', 'USB'),
  portable: l('Portable', 'Portabel'),
} as const
export type CategoryKey = keyof typeof CATEGORIES

/* ── shared labels & values ───────────────────────────────── */
const K = {
  speed: l('Wiping speed', 'Kecepatan penghapusan'),
  maxSpeed: l('Max speed', 'Kecepatan maks.'),
  bays: l('Drive bays', 'Bay drive'),
  target: l('Target', 'Target'),
  capacity: l('Capacity', 'Kapasitas'),
  std: l('Standard erase functions', 'Fungsi hapus standar'),
  cmds: l('Manufacturer erase commands', 'Perintah hapus bawaan pabrikan'),
  user: l('User-defined erase', 'Penghapusan kustom'),
  utils: l('Utilities', 'Utilitas'),
  os: l('Supported OS', 'OS yang didukung'),
  mode: l('Operating mode', 'Mode operasi'),
  led: l('LED indicators', 'Indikator LED'),
  lang: l('Languages', 'Bahasa'),
  display: l('Display', 'Layar'),
  power: l('Power', 'Daya'),
  opT: l('Operating temperature', 'Suhu operasi'),
  stT: l('Storage temperature', 'Suhu penyimpanan'),
  opH: l('Operating humidity', 'Kelembapan operasi'),
  stH: l('Storage humidity', 'Kelembapan penyimpanan'),
  weight: l('Weight', 'Berat'),
  size: l('Dimensions', 'Dimensi'),
  certs: l('Certifications', 'Sertifikasi'),
  compat: l('Compatible devices', 'Perangkat kompatibel'),
  adapter: l('With adapter', 'Dengan adaptor'),
  compare: l('Compare', 'Perbandingan'),
  copy: l('Copy modes', 'Mode salin'),
  erase: l('Erase modes', 'Mode hapus'),
  fs: l('Quick copy file systems', 'Sistem berkas salin cepat'),
  buttons: l('Controls', 'Kontrol'),
}
const V = {
  fpga: l('FPGA architecture, standalone, no PC or internet required', 'Arsitektur FPGA, mandiri, tanpa PC atau internet'),
  os: l('Any (Windows, macOS, Linux, other systems)', 'Semua (Windows, macOS, Linux, sistem lain)'),
  led: l('3 per port, yellow: power · green: pass · red: fail', '3 per port, kuning: daya · hijau: lulus · merah: gagal'),
  ledShort: l('Yellow power · green pass · red fail', 'Kuning daya · hijau lulus · merah gagal'),
  stdFns: '1-pass zeros · 1-pass random · DoD 5220.22-M · DoD 5220.22-M ECE · NSA 130-2 · US Army AR380-19 · BMB21-2007',
  cmds: l('Secure Erase · Secure Erase + Verify · Enhanced Secure Erase · Enhanced Secure Erase + Verify', 'Secure Erase · Secure Erase + Verify · Enhanced Secure Erase · Enhanced Secure Erase + Verify'),
  user: l('Available, with settings option', 'Tersedia, dengan opsi pengaturan'),
  utils: l('Shows firmware version and serial number; firmware update', 'Menampilkan versi firmware dan nomor seri; pembaruan firmware'),
  lang11: l('English, Traditional & Simplified Chinese, Spanish, Portuguese, Japanese, German, French, Italian, Korean, Russian', 'Inggris, Mandarin Tradisional & Sederhana, Spanyol, Portugis, Jepang, Jerman, Prancis, Italia, Korea, Rusia'),
  opT: '5°C – 45°C',
  stT: '−20°C – 85°C',
  opH: '20% – 80%',
  stH: '5% – 95%',
  p1125: '12 V DC, 12.5 A',
}
const STANDARDS21 = [
  '800-88 Clear', 'NIST 800-88 Purge', 'DoD 5220.22-M', 'DoD 5220.22-M ECE', 'NSA Manual 130-1', 'NSA Manual 130-2',
  'US Army AR380-19', 'BMB21-2019', 'DoE M205.1-2', 'Canadian OPS-II', 'Canadian CSEC ITSG-06', 'German VSITR',
  'Russian GOST P50739-95', 'US Air Force 5020', 'British HMG IS5 Baseline', 'British HMG IS5 Enhanced',
  'Navso P-5329-26 RL', 'Navso P-5329-26 MFM', 'NCSC-TG-025', 'Bruce Schneier', 'Australian ISM-6.2.93',
]
const CERT_VERIFY = ['ISO/IEC 27001', 'NIST 800-88 Level 1 & 2 (verified by Ontrack)', 'DoD erase verification (by SGS)']

const S = (k: L, v: Txt): Spec => ({ k, v })
const ENV = (): Spec[] => [S(K.opT, V.opT), S(K.stT, V.stT), S(K.opH, V.opH), S(K.stH, V.stH)]
const ERASE_BASE = (): Spec[] => [S(K.std, V.stdFns), S(K.cmds, V.cmds), S(K.user, V.user), S(K.utils, V.utils)]
const OP_BASE = (): Spec[] => [S(K.os, V.os), S(K.mode, V.fpga), S(K.led, V.led)]

/* ── MEG series (4 / 8 / 16 bays) — one factory, three products ── */
function meg(n: 4 | 8 | 16, slug: string): Product {
  return {
    slug,
    model: `MEG${n}`,
    name: l(`${n}-Bay SAS / SATA SSD & HDD Eraser`, `Penghapus SSD & HDD SAS / SATA ${n} Bay`),
    category: 'sassata',
    tagline: l(
      `High-speed standalone eraser that wipes ${n} SAS / SATA drives at once, with certificate and log reports.`,
      `Penghapus mandiri berkecepatan tinggi yang menghapus ${n} drive SAS / SATA sekaligus, lengkap dengan sertifikat dan laporan log.`,
    ),
    overview: [
      l(
        `The MEG${n} is a standalone eraser for SAS and SATA drives, built for government, data-centre and financial environments. It wipes ${n} drives simultaneously at up to 30 GB/min and records every job.`,
        `MEG${n} adalah penghapus mandiri untuk drive SAS dan SATA, dibuat untuk lingkungan pemerintah, pusat data, dan keuangan. Alat ini menghapus ${n} drive sekaligus hingga 30 GB/menit dan mencatat setiap pekerjaan.`,
      ),
      l(
        'It runs on an FPGA architecture with no PC, internet, software or license fee, which keeps malware and tampering out of the process.',
        'Perangkat berjalan pada arsitektur FPGA tanpa PC, internet, perangkat lunak, atau biaya lisensi, sehingga proses terhindar dari malware dan manipulasi.',
      ),
    ],
    interfaces: ['SAS', 'SATA'],
    stats: [
      { label: l('Bays', 'Bay'), value: String(n) },
      { label: l('Speed', 'Kecepatan'), value: '30 GB/min' },
      { label: l('Erasure standards', 'Standar penghapusan'), value: '21' },
      { label: l('Operation', 'Operasi'), value: 'Standalone' },
    ],
    features: [
      { title: l('Touch screen', 'Layar sentuh'), text: l('Large touch screen shows erase progress and SMART information.', 'Layar sentuh besar menampilkan progres penghapusan dan informasi SMART.') },
      { title: l('Asynchronous erase', 'Penghapusan asinkron'), text: l('After the first run, the Fast key starts the next job on a free port without waiting for the others.', 'Setelah proses pertama, tombol Fast memulai pekerjaan berikutnya pada port yang bebas tanpa menunggu port lain.') },
      { title: l('Certificate & log report', 'Sertifikat & laporan log'), text: l('Automatically records run time, mode and device speed. Export by USB or print.', 'Otomatis mencatat waktu proses, mode, dan kecepatan perangkat. Ekspor lewat USB atau cetak.') },
      { title: l('Smart Info', 'Info Smart'), text: l('Shows model, firmware version, serial number, capacity and erase values (drive must support SMART).', 'Menampilkan model, versi firmware, nomor seri, kapasitas, dan nilai penghapusan (drive harus mendukung SMART).') },
      { title: l('Independent verification', 'Verifikasi independen'), text: l('NIST Level 1 & 2 erasure verified by Ontrack; DoD erase verified by SGS.', 'Penghapusan NIST Level 1 & 2 diverifikasi Ontrack; penghapusan DoD diverifikasi SGS.') },
      { title: l('Customisable menu', 'Menu dapat disesuaikan'), text: l('21 built-in standards; pin up to 8 favourites to the main menu.', '21 standar bawaan; sematkan hingga 8 favorit ke menu utama.') },
      { title: l('No running cost', 'Tanpa biaya berjalan'), text: l('No software, license fee or complex setup: a one-time investment.', 'Tanpa perangkat lunak, biaya lisensi, atau pengaturan rumit, investasi sekali bayar.') },
    ],
    groups: [
      { label: l('Performance', 'Kinerja'), rows: [S(K.bays, String(n)), S(K.speed, '30 GB/min')] },
      { label: l('Erasure', 'Penghapusan'), rows: ERASE_BASE() },
      { label: l('Operation', 'Operasi'), rows: [...OP_BASE(), S(K.lang, V.lang11)] },
      { label: l('Hardware & environment', 'Perangkat keras & lingkungan'), rows: [S(K.power, V.p1125), ...ENV()] },
    ],
    standards: STANDARDS21,
    certs: CERT_VERIFY,
    layout: [
      { label: l('Front', 'Depan'), items: [l('Touch screen', 'Layar sentuh'), l('USB port for logs & firmware', 'Port USB untuk log & firmware'), l('Fast key', 'Tombol Fast'), l('LED indicators', 'Indikator LED'), l(`${n} drive holders + connecting cable`, `${n} dudukan drive + kabel penghubung`)] },
      { label: l('Rear', 'Belakang'), items: [l('Cooling fan', 'Kipas pendingin'), l('USB port for printer', 'Port USB untuk printer'), l('Grounding port', 'Port grounding'), l('Power switch & input', 'Saklar & input daya')] },
    ],
    accessories: [`${n}× drive holder`, 'Connecting cable'],
  }
}

const RAW: Product[] = [
  {
    slug: 'mgu12',
    model: 'MGU12',
    name: l('M.2 / U.2 / SAS / SATA / USB 3.0 Data Eraser', 'Penghapus Data M.2 / U.2 / SAS / SATA / USB 3.0'),
    category: 'multi',
    tagline: l('Twelve-port, multi-interface eraser with 30+ erasure functions and per-port asynchronous modes.', 'Penghapus multi-antarmuka 12 port dengan 30+ fungsi penghapusan dan mode asinkron per port.'),
    overview: [
      l('The MGU12 erases M.2, U.2, SAS, SATA and USB 3.0 media from a single unit. With 30+ erasure functions and a robust design, it is aimed at government, data centres, finance and healthcare.',
        'MGU12 menghapus media M.2, U.2, SAS, SATA, dan USB 3.0 dari satu unit. Dengan 30+ fungsi penghapusan dan desain kokoh, alat ini ditujukan untuk pemerintah, pusat data, keuangan, dan layanan kesehatan.'),
      l('Each interface can run a different erasure method at the same time, and every job produces a report that follows NIST 800-88 and R2V3.',
        'Setiap antarmuka dapat menjalankan metode penghapusan berbeda secara bersamaan, dan setiap pekerjaan menghasilkan laporan yang mengikuti NIST 800-88 dan R2V3.'),
    ],
    interfaces: ['M.2', 'U.2', 'SAS', 'SATA', 'USB 3.0'],
    stats: [
      { label: l('Ports', 'Port'), value: '12' },
      { label: l('Speed', 'Kecepatan'), value: '30 GB/min' },
      { label: l('Erasure functions', 'Fungsi penghapusan'), value: '30+' },
      { label: l('Operation', 'Operasi'), value: 'Standalone' },
    ],
    features: [
      { title: l('Asynchronous erasure', 'Penghapusan asinkron'), text: l('Run a different erasure method on each interface at the same time, configurable per port.', 'Jalankan metode penghapusan berbeda pada tiap antarmuka secara bersamaan, dapat diatur per port.') },
      { title: l('Foldable touch screen', 'Layar sentuh lipat'), text: l('Foldable touch screen with a five-section fixed axis for progress and SMART information.', 'Layar sentuh lipat dengan sumbu tetap lima bagian untuk progres dan informasi SMART.') },
      { title: l('Certificate & log report', 'Sertifikat & laporan log'), text: l('Records run time, mode and device speed. Export by USB, view on a computer, or print to an external printer.', 'Mencatat waktu proses, mode, dan kecepatan perangkat. Ekspor lewat USB, lihat di komputer, atau cetak ke printer eksternal.') },
      { title: l('Smart Info', 'Info Smart'), text: l('Drive model, firmware, serial number, capacity, SMART data and erase write values; SMART data is included in printed reports.', 'Model drive, firmware, nomor seri, kapasitas, data SMART, dan nilai tulis penghapusan; data SMART disertakan dalam laporan cetak.') },
      { title: l('Standalone operation', 'Operasi mandiri'), text: l('No PC or internet needed, reducing virus and tampering risk.', 'Tanpa PC atau internet, mengurangi risiko virus dan manipulasi data.') },
      { title: l('Independent verification', 'Verifikasi independen'), text: l('NIST Level 1 & 2 verified by Ontrack; DoD erase verified by SGS.', 'NIST Level 1 & 2 diverifikasi Ontrack; penghapusan DoD diverifikasi SGS.') },
      { title: l('Customisable menu', 'Menu dapat disesuaikan'), text: l('30+ built-in standards; pin up to 8 favourites to the main menu.', '30+ standar bawaan; sematkan hingga 8 favorit ke menu utama.') },
      { title: l('No running cost', 'Tanpa biaya berjalan'), text: l('No software, license fee or complicated setup.', 'Tanpa perangkat lunak, biaya lisensi, atau pengaturan rumit.') },
    ],
    groups: [
      { label: l('Performance', 'Kinerja'), rows: [S(K.speed, l('About 30 GB/min', 'Sekitar 30 GB/menit'))] },
      { label: l('Erasure', 'Penghapusan'), rows: ERASE_BASE() },
      { label: l('Operation', 'Operasi'), rows: [S(K.os, V.os), S(K.mode, V.fpga), S(K.led, V.led), S(K.lang, l('Chinese, English', 'Mandarin, Inggris'))] },
      { label: l('Hardware & environment', 'Perangkat keras & lingkungan'), rows: [S(K.power, l('115 V AC or 230 V AC, 50/60 Hz', '115 V AC atau 230 V AC, 50/60 Hz')), ...ENV(), S(K.weight, '9.27 kg')] },
    ],
    standards: STANDARDS21,
    certs: ['ISO/IEC 27001', 'NIST 800-88 Purge & Clear', 'R2V3', 'DoD 5220.22-M', 'NIST Level 1 & 2 (verified by Ontrack)', 'DoD erase verification (by SGS)'],
    layout: [
      { label: l('Connectors', 'Konektor'), items: [l('4× SAS HDD connector modules', '4× modul konektor SAS HDD'), l('2× M.2 SSD connector modules', '2× modul konektor M.2 SSD'), l('2× U.2 SSD connector modules', '2× modul konektor U.2 SSD'), l('4× USB 3.0 connectors', '4× konektor USB 3.0')] },
      { label: l('Control & output', 'Kontrol & keluaran'), items: [l('Touch screen', 'Layar sentuh'), l('USB port for logs & firmware updates', 'Port USB untuk log & pembaruan firmware'), l('RJ45 port for saving reports', 'Port RJ45 untuk menyimpan laporan'), l('Power switch & jack, grounding port', 'Saklar & jack daya, port grounding')] },
    ],
  },
  {
    slug: 'mge6',
    model: 'MGE6',
    name: l('M.2 NVMe / SATA 6-Bay SSD Eraser', 'Penghapus SSD M.2 NVMe / SATA 6 Bay'),
    category: 'nvme',
    tagline: l('Six-bay standalone eraser for M.2 NVMe and SATA SSDs, with hot swap and touch-screen control.', 'Penghapus mandiri 6 bay untuk SSD M.2 NVMe dan SATA, dengan hot swap dan kontrol layar sentuh.'),
    overview: [
      l('The MGE6 is a standalone wiping device for M.2 NVMe and SATA SSDs, positioned for government, data-centre and financial use, with ISO/IEC 27001 and NIST 800-88 Purge compliance.',
        'MGE6 adalah perangkat penghapus mandiri untuk SSD M.2 NVMe dan SATA, ditujukan untuk pemerintah, pusat data, dan keuangan, dengan kepatuhan ISO/IEC 27001 dan NIST 800-88 Purge.'),
      l('A large touch screen shows progress and SMART information while six bays erase in parallel.',
        'Layar sentuh besar menampilkan progres dan informasi SMART sementara enam bay menghapus secara paralel.'),
    ],
    interfaces: ['M.2 NVMe', 'SATA'],
    stats: [
      { label: l('Bays', 'Bay'), value: '6' },
      { label: l('Speed', 'Kecepatan'), value: '12 GB/min' },
      { label: l('Erasure standards', 'Standar penghapusan'), value: '21' },
      { label: l('Operation', 'Operasi'), value: 'Standalone' },
    ],
    features: [
      { title: l('Hot swap', 'Hot swap'), text: l('Asynchronous erasure with hot swap across bays.', 'Penghapusan asinkron dengan hot swap di seluruh bay.') },
      { title: l('Touch screen', 'Layar sentuh'), text: l('Large touch screen with progress and SMART information.', 'Layar sentuh besar dengan progres dan informasi SMART.') },
      { title: l('Certificate & log report', 'Sertifikat & laporan log'), text: l('Records run time, mode and device speed; export by USB, view on a computer or print.', 'Mencatat waktu proses, mode, dan kecepatan perangkat; ekspor lewat USB, lihat di komputer, atau cetak.') },
      { title: l('Smart Info', 'Info Smart'), text: l('Model, firmware, serial number, capacity, SMART data and erase write values.', 'Model, firmware, nomor seri, kapasitas, data SMART, dan nilai tulis penghapusan.') },
      { title: l('Standalone operation', 'Operasi mandiri'), text: l('No PC or internet connection needed.', 'Tanpa PC atau koneksi internet.') },
      { title: l('Independent verification', 'Verifikasi independen'), text: l('NIST Level 1 & 2 verified by Ontrack; DoD erase verified by SGS.', 'NIST Level 1 & 2 diverifikasi Ontrack; penghapusan DoD diverifikasi SGS.') },
      { title: l('Customisable menu', 'Menu dapat disesuaikan'), text: l('30+ built-in standards; pin up to 8 to the main menu.', '30+ standar bawaan; sematkan hingga 8 ke menu utama.') },
    ],
    groups: [
      { label: l('Performance', 'Kinerja'), rows: [S(K.bays, '6'), S(K.speed, l('12 GB per minute', '12 GB per menit'))] },
      { label: l('Erasure', 'Penghapusan'), rows: ERASE_BASE() },
      { label: l('Operation', 'Operasi'), rows: [...OP_BASE(), S(K.lang, V.lang11)] },
      { label: l('Hardware & environment', 'Perangkat keras & lingkungan'), rows: [S(K.power, V.p1125), ...ENV(), S(K.weight, '9 kg')] },
    ],
    standards: STANDARDS21,
    certs: ['ISO/IEC 27001', 'NIST 800-88 Purge', 'NIST Level 1 & 2 (verified by Ontrack)', 'DoD erase verification (by SGS)'],
    layout: [
      { label: l('Front', 'Depan'), items: [l('Touch screen', 'Layar sentuh'), l('6 drive slots', '6 slot drive'), l('Blue quick button', 'Tombol cepat biru'), l('LED indicators', 'Indikator LED'), l('USB port for logs & firmware', 'Port USB untuk log & firmware')] },
      { label: l('Rear', 'Belakang'), items: [l('Power switch & input', 'Saklar & input daya'), l('Static grounding port', 'Port grounding statis'), l('USB port for printer', 'Port USB untuk printer'), l('Fan', 'Kipas')] },
    ],
  },
  {
    slug: 'ns600d',
    model: 'NS600D',
    name: l('M.2 NVMe / SAS / SATA HDD & SSD Duplicator & Eraser', 'Duplikator & Penghapus HDD & SSD M.2 NVMe / SAS / SATA'),
    category: 'multi',
    tagline: l('Six-bay duplicator and eraser for enterprise engineers: backup, migration and secure disposal in one unit.', 'Duplikator dan penghapus 6 bay untuk insinyur enterprise: backup, migrasi, dan pemusnahan aman dalam satu unit.'),
    overview: [
      l('The NS600D is a duplicator and eraser for HDDs and SSDs over M.2, NVMe, PCIe, SAS and SATA, built for enterprise engineers handling backup, migration and disposal in business and industrial settings.',
        'NS600D adalah duplikator dan penghapus untuk HDD dan SSD melalui M.2, NVMe, PCIe, SAS, dan SATA, dibuat untuk insinyur enterprise yang menangani backup, migrasi, dan pemusnahan di lingkungan bisnis dan industri.'),
    ],
    interfaces: ['M.2', 'NVMe', 'PCIe', 'SAS', 'SATA'],
    stats: [
      { label: l('Bays', 'Bay'), value: '6' },
      { label: l('Speed', 'Kecepatan'), value: '24 GB/min' },
      { label: l('Built-in standards', 'Standar bawaan'), value: '7' },
      { label: l('Operation', 'Operasi'), value: 'Standalone' },
    ],
    features: [
      { title: l('Skips bad sectors', 'Melewati bad sector'), text: l('Can skip bad sectors during operation.', 'Dapat melewati bad sector selama operasi.') },
      { title: l('Certificate & log report', 'Sertifikat & laporan log'), text: l('Automatically records run time, mode and device speed. Export by USB or print.', 'Otomatis mencatat waktu proses, mode, dan kecepatan perangkat. Ekspor lewat USB atau cetak.') },
      { title: l('Standalone operation', 'Operasi mandiri'), text: l('Runs without a computer, reducing malware and tampering risk.', 'Berjalan tanpa komputer, mengurangi risiko malware dan manipulasi data.') },
      { title: l('Independent verification', 'Verifikasi independen'), text: l('NIST Level 1 & 2 verified by Ontrack; DoD erase verified by SGS.', 'NIST Level 1 & 2 diverifikasi Ontrack; penghapusan DoD diverifikasi SGS.') },
      { title: l('Adapter support', 'Dukungan adaptor'), text: l('Optional SATA adapters add mSATA, Mac SSD and CFast devices.', 'Adaptor SATA opsional menambah dukungan perangkat mSATA, Mac SSD, dan CFast.') },
      { title: l('No running cost', 'Tanpa biaya berjalan'), text: l('No software, license fee or complicated setup.', 'Tanpa perangkat lunak, biaya lisensi, atau pengaturan rumit.') },
    ],
    groups: [
      { label: l('Performance', 'Kinerja'), rows: [S(K.bays, '6'), S(K.speed, l('Up to about 24 GB/min', 'Hingga sekitar 24 GB/menit'))] },
      { label: l('Erasure', 'Penghapusan'), rows: ERASE_BASE() },
      { label: l('Interfaces & compatibility', 'Antarmuka & kompatibilitas'), rows: [S(K.compat, l('M.2 (NGFF) M-key and B+M-key; SAS (SATA-compatible)', 'M.2 (NGFF) M-key dan B+M-key; SAS (kompatibel SATA)')), S(l('Compatible signals', 'Sinyal kompatibel'), 'NVMe · AHCI · SATA')] },
      { label: l('Operation', 'Operasi'), rows: [...OP_BASE(), S(K.lang, V.lang11)] },
      { label: l('Hardware & environment', 'Perangkat keras & lingkungan'), rows: [S(K.power, V.p1125), ...ENV(), S(K.weight, '8.6 kg')] },
    ],
    certs: CERT_VERIFY,
    layout: [
      { label: l('Front', 'Depan'), items: [l('SAS module (SATA-compatible)', 'Modul SAS (kompatibel SATA)'), l('M.2 module (auto-detects SATA / NVMe)', 'Modul M.2 (deteksi otomatis SATA / NVMe)'), l('LCD & operating buttons', 'LCD & tombol operasi'), l('SD port for logs & firmware', 'Port SD untuk log & firmware'), l('Blue quick button & status LEDs', 'Tombol cepat biru & LED status')] },
      { label: l('Rear', 'Belakang'), items: [l('SSD mobile rack', 'Rak SSD bergerak'), l('Grounding port', 'Port grounding'), l('Power jack & switch', 'Jack & saklar daya'), l('USB PC-LINK port', 'Port USB PC-LINK')] },
    ],
  },
  {
    slug: 'nus02d',
    model: 'NUS02D',
    name: l('M.2 / U.2 / NVMe / SAS / SATA SSD Duplicator & Eraser', 'Duplikator & Penghapus SSD M.2 / U.2 / NVMe / SAS / SATA'),
    category: 'portable',
    tagline: l('Compact 1-to-1 SSD duplicator and eraser with hot-swap copying and an integrated evidence log.', 'Duplikator dan penghapus SSD 1-ke-1 yang ringkas dengan penyalinan hot-swap dan log bukti terintegrasi.'),
    overview: [
      l('The NUS02D erases drive data and can also produce and retain an erasure certificate and log report. It meets ISO specifications for storage-media elimination and is compact enough to carry.',
        'NUS02D menghapus data drive dan juga dapat membuat serta menyimpan sertifikat penghapusan dan laporan log. Alat ini memenuhi spesifikasi ISO untuk pemusnahan media penyimpanan dan cukup ringkas untuk dibawa.'),
    ],
    interfaces: ['M.2', 'U.2', 'NVMe', 'PCIe', 'SATA'],
    stats: [
      { label: l('Target', 'Target'), value: '1 : 1' },
      { label: l('Speed', 'Kecepatan'), value: '24 GB/min' },
      { label: l('Weight', 'Berat'), value: '1.5 kg' },
      { label: l('Operation', 'Operasi'), value: 'Standalone' },
    ],
    features: [
      { title: l('Hot-swap duplication', 'Duplikasi hot-swap'), text: l('Works without rebooting, avoiding PC-based workflow problems.', 'Bekerja tanpa reboot, menghindari masalah alur kerja berbasis PC.') },
      { title: l('Cross-interface duplication', 'Duplikasi lintas antarmuka'), text: l('Copies between different interfaces; PCIe ↔ SATA / SAS signals switch automatically.', 'Menyalin antar antarmuka berbeda; sinyal PCIe ↔ SATA / SAS berganti otomatis.') },
      { title: l('U Native Signal', 'U Native Signal'), text: l('Uses NVMe signals directly for duplication, avoiding USB 3.0 signal errors.', 'Menggunakan sinyal NVMe langsung untuk duplikasi, menghindari galat sinyal USB 3.0.') },
      { title: l('Encrypted data duplication', 'Duplikasi data terenkripsi'), text: l('Copies data encrypted by multiple software packages.', 'Menyalin data yang dienkripsi berbagai perangkat lunak.') },
      { title: l('Multi-brand support', 'Dukungan multi-merek'), text: l('Works with drives of different brands and capacities.', 'Bekerja dengan drive berbagai merek dan kapasitas.') },
      { title: l('Evidence log', 'Log bukti'), text: l('Integrated evidence log keeps detailed records of each job.', 'Log bukti terintegrasi menyimpan catatan rinci setiap pekerjaan.') },
    ],
    groups: [
      { label: l('Performance', 'Kinerja'), rows: [S(K.target, '1 : 1'), S(K.maxSpeed, l('24 GB/min (depends on drive transfer speed)', '24 GB/menit (bergantung kecepatan transfer drive)')), S(K.capacity, l('Latest market capacities, designed for 18 TB+', 'Kapasitas pasar terbaru, dirancang untuk 18 TB+'))] },
      { label: l('Copy & erase', 'Salin & hapus'), rows: [S(K.copy, l('Quick copy (system & files) · All-partition · Whole-device · Percentage', 'Salin cepat (sistem & berkas) · Semua partisi · Seluruh perangkat · Persentase')), S(K.compare, l('Bit-by-bit data comparison', 'Perbandingan data bit-per-bit')), S(K.erase, l('Quick erase · Full erase (NIST 800-88) · DoD erase', 'Hapus cepat · Hapus penuh (NIST 800-88) · Hapus DoD')), S(K.fs, 'FAT16/32/64 · NTFS · Ext2/3/4 · HFS/HFS+/HFSX · GPT')] },
      { label: l('Interfaces & compatibility', 'Antarmuka & kompatibilitas'), rows: [S(K.compat, l('NGFF (M.2) 2230 / 2242 / 2260 / 2280; PCIe SSD (full & low profile); U.2 (SFF-8639) SATA', 'NGFF (M.2) 2230 / 2242 / 2260 / 2280; SSD PCIe (full & low profile); U.2 (SFF-8639) SATA')), S(K.adapter, 'SATA HDD/SSD · USB (3 TB) · microSATA · eSATA · iVDR · mSATA · CFast · SD'), S(K.os, V.os)] },
      { label: l('Operation', 'Operasi'), rows: [S(K.mode, l('FPGA-based, standalone (not PC-based)', 'Berbasis FPGA, mandiri (bukan berbasis PC)')), S(K.display, l('Backlit monochrome LCD', 'LCD monokrom berlatar cahaya')), S(K.led, V.led), S(K.buttons, l('4 buttons: Up · Check · OK · ESC', '4 tombol: Up · Check · OK · ESC')), S(K.lang, l('English, Japanese', 'Inggris, Jepang'))] },
      { label: l('Hardware & environment', 'Perangkat keras & lingkungan'), rows: [S(K.size, '182 × 160 × 34.2 mm'), S(K.weight, '1.5 kg'), S(K.power, l('60 W (12 V, 5 A), 115/230 V AC, 50/60 Hz', '60 W (12 V, 5 A), 115/230 V AC, 50/60 Hz')), ...ENV()] },
    ],
    certs: ['FCC', 'CE', 'RoHS', 'ISO/IEC 27001', 'NIST 800-88 (full erase)'],
  },
  meg(4, 'meg4'),
  meg(8, 'meg8'),
  meg(16, 'meg16'),
  {
    slug: 'um304',
    model: 'UM304',
    name: l('1-to-3 USB 3.1 Flash Drive Duplicator & Eraser', 'Duplikator & Penghapus Flash Drive USB 3.1 1-ke-3'),
    category: 'usb',
    tagline: l('PC-free USB duplicator and sanitiser: copy one source to three targets, or erase four drives at once.', 'Duplikator dan sanitiser USB tanpa PC: salin satu sumber ke tiga target, atau hapus empat drive sekaligus.'),
    overview: [
      l('The UM304 copies and erases USB flash drives without a computer, removing the risk of virus infection. It supports quick and full copy modes plus three erase modes, and can also duplicate USB hard drives, including those in enclosures.',
        'UM304 menyalin dan menghapus flash drive USB tanpa komputer sehingga menghilangkan risiko infeksi virus. Alat ini mendukung mode salin cepat dan penuh serta tiga mode hapus, dan dapat menduplikasi hard drive USB, termasuk dalam enclosure.'),
    ],
    interfaces: ['USB 1.1', 'USB 2.0', 'USB 3.0', 'USB 3.1'],
    stats: [
      { label: l('Target', 'Target'), value: '1 : 3' },
      { label: l('Speed', 'Kecepatan'), value: '16 GB/min' },
      { label: l('Weight', 'Berat'), value: '430 g' },
      { label: l('Operation', 'Operasi'), value: 'Standalone' },
    ],
    features: [
      { title: l('Media check tool', 'Alat pemeriksa media'), text: l('Reports USB quality and detects whether a drive runs on a 2.0 or 3.0 signal.', 'Melaporkan kualitas USB dan mendeteksi apakah drive berjalan pada sinyal 2.0 atau 3.0.') },
      { title: l('Bit-for-bit duplication', 'Duplikasi bit-per-bit'), text: l('Copies all data formats, including blank and encrypted areas.', 'Menyalin semua format data, termasuk area kosong dan terenkripsi.') },
      { title: l('Verify after copy', 'Verifikasi setelah salin'), text: l('Bit-for-bit comparison confirms the copy matches the source; bad sectors are checked automatically.', 'Perbandingan bit-per-bit memastikan salinan sama dengan sumber; bad sector diperiksa otomatis.') },
      { title: l('Read-only source port', 'Port sumber hanya-baca'), text: l('Protects the original drive during duplication.', 'Melindungi drive asli saat duplikasi.') },
      { title: l('Encrypted & M.2 / NVMe copy', 'Salin terenkripsi & M.2 / NVMe'), text: l('Supports software-encrypted data and M.2 / NVMe duplication.', 'Mendukung data terenkripsi perangkat lunak dan duplikasi M.2 / NVMe.') },
      { title: l('Power-off protection', 'Perlindungan mati daya'), text: l('Automatic protection if power is lost.', 'Perlindungan otomatis jika daya terputus.') },
    ],
    groups: [
      { label: l('Performance', 'Kinerja'), rows: [S(K.target, '1 : 3'), S(K.maxSpeed, l('16 GB/min (depends on USB transfer speed)', '16 GB/menit (bergantung kecepatan transfer USB)')), S(K.capacity, l('Latest market capacities, designed for 18 TB+', 'Kapasitas pasar terbaru, dirancang untuk 18 TB+'))] },
      { label: l('Copy & erase', 'Salin & hapus'), rows: [S(K.copy, l('Quick copy (FAT16/32/64, NTFS, Ext2/3/4/5) · Whole-media copy (all formats, GPT, MBR, Advanced Format)', 'Salin cepat (FAT16/32/64, NTFS, Ext2/3/4/5) · Salin seluruh media (semua format, GPT, MBR, Advanced Format)')), S(K.compare, l('Bit-by-bit', 'Bit-per-bit')), S(K.erase, l('Quick · Full (NIST 800-88) · DoD (DoD 5220.22-M)', 'Cepat · Penuh (NIST 800-88) · DoD (DoD 5220.22-M)')), S(l('Media checking', 'Pemeriksaan media'), l('USB 2.0/3.0 signal test · flash quality · capacity authenticity · read/write speed', 'Uji sinyal USB 2.0/3.0 · kualitas flash · keaslian kapasitas · kecepatan baca/tulis')), S(l('Format functions', 'Fungsi format'), l('FAT16/32 format and auto format', 'Format FAT16/32 dan format otomatis'))] },
      { label: l('Interfaces & compatibility', 'Antarmuka & kompatibilitas'), rows: [S(K.compat, 'USB 3.0 · USB 2.0 · USB 1.1 · USB flash drives'), S(K.os, l('All (Windows, Linux, other standalone systems)', 'Semua (Windows, Linux, sistem mandiri lain)'))] },
      { label: l('Operation', 'Operasi'), rows: [S(K.mode, l('Standalone, FPGA-based (non-PC)', 'Mandiri, berbasis FPGA (non-PC)')), S(K.display, l('2 × 20 backlit monochrome LCD', 'LCD monokrom berlatar cahaya 2 × 20')), S(K.led, l('2 per port (red and green)', '2 per port (merah dan hijau)')), S(K.buttons, l('4 buttons: Up · Down · OK · ESC', '4 tombol: Up · Down · OK · ESC')), S(K.lang, l('English, Japanese', 'Inggris, Jepang'))] },
      { label: l('Hardware & environment', 'Perangkat keras & lingkungan'), rows: [S(K.weight, '430 g'), S(K.power, '12 V / 5 A adapter'), S(K.opT, '0°C – 60°C'), S(K.stT, '−20°C – 85°C'), S(K.opH, V.opH), S(K.stH, V.stH)] },
    ],
    certs: ['FCC', 'CE', 'RoHS', 'REACH'],
  },
  {
    slug: 'cs02',
    model: 'CS02',
    name: l('2-Bay SAS / SATA HDD & SSD Duplicator & Eraser', 'Duplikator & Penghapus HDD & SSD SAS / SATA 2 Bay'),
    category: 'portable',
    tagline: l('Compact two-port eraser and 1-to-1 duplicator for 2.5″ and 3.5″ SAS / SATA drives.', 'Penghapus dua port yang ringkas dan duplikator 1-ke-1 untuk drive SAS / SATA 2,5″ dan 3,5″.'),
    overview: [
      l('The CS02 is a standalone two-port eraser and duplicator for SAS and SATA drives. It makes 1-to-1 copies or erases up to two drives without a computer, for IT professionals and teams handling sensitive records.',
        'CS02 adalah penghapus dan duplikator mandiri dua port untuk drive SAS dan SATA. Alat ini membuat salinan 1-ke-1 atau menghapus hingga dua drive tanpa komputer, untuk profesional TI dan tim yang menangani data sensitif.'),
    ],
    interfaces: ['SAS', 'SATA', '2.5″', '3.5″'],
    stats: [
      { label: l('Bays', 'Bay'), value: '2' },
      { label: l('Speed', 'Kecepatan'), value: '30 GB/min' },
      { label: l('Weight', 'Berat'), value: '695 g' },
      { label: l('Operation', 'Operasi'), value: 'Standalone' },
    ],
    features: [
      { title: l('Six erase modes', 'Enam mode hapus'), text: l('Quick, Full (NIST Clear), Secure (NIST Purge), DoD, 7-pass and Secure Erase.', 'Cepat, Penuh (NIST Clear), Aman (NIST Purge), DoD, 7-pass, dan Secure Erase.') },
      { title: l('Four copy modes', 'Empat mode salin'), text: l('Quick (systems & files), Whole Media, All Partitions and Percentage.', 'Cepat (sistem & berkas), Seluruh Media, Semua Partisi, dan Persentase.') },
      { title: l('Erase log to USB', 'Log penghapusan ke USB'), text: l('Exports erase reports to USB as proof of erasure.', 'Mengekspor laporan penghapusan ke USB sebagai bukti penghapusan.') },
      { title: l('Bad-sector handling', 'Penanganan bad sector'), text: l('Skips bad sectors with a user-set minimum acceptable count.', 'Melewati bad sector dengan batas minimum yang dapat diatur pengguna.') },
      { title: l('Read-only source port', 'Port sumber hanya-baca'), text: l("Protects the source drive's data.", 'Melindungi data drive sumber.') },
      { title: l('Bit-for-bit compare', 'Perbandingan bit-per-bit'), text: l('Verifies that source and target match; supports software-encrypted duplication.', 'Memverifikasi sumber dan target sama; mendukung duplikasi terenkripsi perangkat lunak.') },
      { title: l('Leak protection', 'Perlindungan kebocoran'), text: l('Target HDDs lock immediately if removed mid-erase.', 'HDD target langsung terkunci jika dicabut saat penghapusan.') },
    ],
    groups: [
      { label: l('Performance', 'Kinerja'), rows: [S(K.target, '1 : 1'), S(K.maxSpeed, l('About 30 GB/min (≈ 500 MB/s); depends on drive speed', 'Sekitar 30 GB/menit (≈ 500 MB/s); bergantung kecepatan drive')), S(K.capacity, l('Latest market capacities, designed for 18 TB+', 'Kapasitas pasar terbaru, dirancang untuk 18 TB+'))] },
      { label: l('Copy & erase', 'Salin & hapus'), rows: [S(K.copy, l('Quick · All Partition · Whole HDD · Percentage', 'Cepat · Semua Partisi · Seluruh HDD · Persentase')), S(K.compare, l('Bit-by-bit', 'Bit-per-bit')), S(K.erase, 'Quick · Full · DoD · 7-pass · Secure'), S(K.fs, 'FAT16/32/64 · NTFS · Ext2/3/4 · HFS · HFS+ · HFSX'), S(l('Logs', 'Log'), l('Saved to USB', 'Disimpan ke USB'))] },
      { label: l('Interfaces & compatibility', 'Antarmuka & kompatibilitas'), rows: [S(K.compat, l('1.8″, 2.5″ and 3.5″ SATA and SAS HDD/SSD (SATA II-compatible devices required)', 'HDD/SSD SATA dan SAS 1,8″, 2,5″, dan 3,5″ (memerlukan perangkat kompatibel SATA II)')), S(K.adapter, '2.5″ & 3.5″ IDE · iVDR · mSATA · Micro SATA · M.2 (NGFF) · CFast'), S(K.os, V.os)] },
      { label: l('Operation', 'Operasi'), rows: [S(K.mode, l('Standalone, FPGA-based (non-PC)', 'Mandiri, berbasis FPGA (non-PC)')), S(K.display, l('Backlit monochrome LCD', 'LCD monokrom berlatar cahaya')), S(K.led, V.led), S(K.buttons, l('5 buttons: Up · Down · OK · ESC · GO', '5 tombol: Up · Down · OK · ESC · GO')), S(K.lang, l('English, Japanese', 'Inggris, Jepang'))] },
      { label: l('Hardware & environment', 'Perangkat keras & lingkungan'), rows: [S(K.size, '19.4 × 9 × 3.5 cm'), S(K.weight, '695 g'), S(K.power, '12 V, 7 A'), S(K.opT, V.opT), S(K.stT, V.stT), S(K.opH, '20% – 95%'), S(K.stH, V.stH)] },
    ],
    certs: ['FCC', 'CE', 'ICES-003', 'RoHS'],
    accessories: ['mSATA adapter MS-SD100', 'M.2 (NGFF) adapter NF-SD100', 'CFast adapter CFS-SA100'],
  },
]

/** Display order = array order. Reorder RAW to change it. */
export const PRODUCTS: Product[] = RAW

export const getProduct = (slug: string) => PRODUCTS.find(p => p.slug === slug)

/** Categories that currently have at least one product (drives the filter chips). */
export const activeCategories = (): CategoryKey[] =>
  (Object.keys(CATEGORIES) as CategoryKey[]).filter(c => PRODUCTS.some(p => p.category === c))

/* ── product photos (see hardware-images.json / `npm run fetch:hardware`) ── */
export type ViewKey = 'hero' | 'front' | 'back' | 'gallery' | 'drawing'
export type ProductImage = { key: ViewKey; label: L; src: string }
const VIEW_LABEL: Record<ViewKey, L> = {
  hero: l('Product', 'Produk'),
  front: l('Front', 'Depan'),
  back: l('Rear', 'Belakang'),
  gallery: l('Detail', 'Detail'),
  drawing: l('Dimensions', 'Dimensi'),
}
const ORDER: ViewKey[] = ['hero', 'front', 'back', 'gallery', 'drawing']
type Entry = { file: string }
const manifest = imageManifest as unknown as Record<string, Partial<Record<ViewKey, Entry>>>

/** All photos for a product in display order (drawing last). */
export function productImages(slug: string): ProductImage[] {
  const m = manifest[slug] || {}
  return ORDER.filter(k => m[k]).map(k => ({ key: k, label: VIEW_LABEL[k], src: `/hardware/${slug}/${m[k]!.file}` }))
}
/** Photos for the viewer (everything except the dimensions drawing). */
export const viewerImages = (slug: string) => productImages(slug).filter(i => i.key !== 'drawing')
export const drawingImage = (slug: string) => productImages(slug).find(i => i.key === 'drawing')
export const thumbImage = (slug: string) => viewerImages(slug)[0]
