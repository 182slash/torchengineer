import { AppWindow, Dices, FileArchive, FileOutput, FileType2, Hash, Network, QrCode, Replace, Stamp, type LucideIcon } from 'lucide-react'

/** Free online tools. One entry per tool: it drives the labelled icon row on the home page, the "Free tools" menu on inner pages, the /tools/ index, the sitemap and site search. */
export type ToolSlug = 'hash' | 'qr' | 'subnet' | 'favicon' | 'docx-to-pdf' | 'pdf-to-word' | 'image-converter' | 'watermark' | 'compress-pdf' | 'dice'
export type Tool = {
  slug: ToolSlug
  path: string
  Icon: LucideIcon
  en: { name: string; short: string; desc: string }
  id: { name: string; short: string; desc: string }
}

export const TOOLS: Tool[] = [
  {
    slug: 'hash', path: '/tools/hash/', Icon: Hash,
    en: { name: 'Hash & Encryption Playground', short: 'Hash & Encrypt', desc: 'SHA-256 / SHA-512 hashes, Base64 encode and decode, and AES-256 encrypt / decrypt of text, all inside your browser.' },
    id: { name: 'Hash & Enkripsi Playground', short: 'Hash & Enkripsi', desc: 'Hash SHA-256 / SHA-512, encode dan decode Base64, serta enkripsi / dekripsi teks AES-256, semuanya di browser Anda.' },
  },
  {
    slug: 'qr', path: '/tools/qr/', Icon: QrCode,
    en: { name: 'QR Code Generator', short: 'QR Code', desc: 'QR codes for a link, WiFi, WhatsApp chat or vCard contact, with your logo in the middle. Download as SVG or PNG.' },
    id: { name: 'Pembuat QR Code', short: 'QR Code', desc: 'QR code untuk tautan, WiFi, chat WhatsApp atau kontak vCard, dengan logo Anda di tengah. Unduh sebagai SVG atau PNG.' },
  },
  {
    slug: 'subnet', path: '/tools/subnet/', Icon: Network,
    en: { name: 'Subnet Calculator', short: 'Subnet', desc: 'IPv4 subnet calculator: network, broadcast, host range, masks, and a splitter that cuts a network into smaller subnets.' },
    id: { name: 'Kalkulator Subnet', short: 'Subnet', desc: 'Kalkulator subnet IPv4: network, broadcast, rentang host, mask, dan pemecah yang membagi network menjadi subnet lebih kecil.' },
  },
  {
    slug: 'favicon', path: '/tools/favicon/', Icon: AppWindow,
    en: { name: 'Favicon & App Icon Generator', short: 'Favicon', desc: 'Upload one image and download every icon size for web, iOS and Android in a single ZIP.' },
    id: { name: 'Pembuat Favicon & Ikon Aplikasi', short: 'Favicon', desc: 'Unggah satu gambar dan unduh semua ukuran ikon untuk web, iOS dan Android dalam satu ZIP.' },
  },
  {
    slug: 'docx-to-pdf', path: '/tools/docx-to-pdf/', Icon: FileOutput,
    en: { name: 'DOCX to PDF Converter', short: 'DOCX → PDF', desc: 'Turn a Word document (.docx) into a PDF that keeps the page layout and selectable text. Free, no sign-up.' },
    id: { name: 'Konverter DOCX ke PDF', short: 'DOCX → PDF', desc: 'Ubah dokumen Word (.docx) menjadi PDF dengan tata letak halaman dan teks yang bisa dipilih. Gratis, tanpa daftar.' },
  },
  {
    slug: 'pdf-to-word', path: '/tools/pdf-to-word/', Icon: FileType2,
    en: { name: 'PDF to Word Converter', short: 'PDF → Word', desc: 'Turn a PDF into an editable Word document (.docx), or into page images. Runs in your browser, nothing is uploaded.' },
    id: { name: 'Konverter PDF ke Word', short: 'PDF → Word', desc: 'Ubah PDF menjadi dokumen Word (.docx) yang bisa diedit, atau menjadi gambar per halaman. Berjalan di browser, tidak ada yang diunggah.' },
  },
  {
    slug: 'image-converter', path: '/tools/image-converter/', Icon: Replace,
    en: { name: 'Image Format Converter', short: 'Image Convert', desc: 'Convert images between JPG, JPEG, PNG, WebP, BMP, ICO and SVG, in both directions, one file or many at once.' },
    id: { name: 'Konverter Format Gambar', short: 'Konversi Gambar', desc: 'Konversi gambar antara JPG, JPEG, PNG, WebP, BMP, ICO dan SVG, dua arah, satu file atau banyak sekaligus.' },
  },
  {
    slug: 'watermark', path: '/tools/watermark/', Icon: Stamp,
    en: { name: 'Watermark Image & PDF', short: 'Watermark', desc: 'Add a text or logo watermark to images and PDFs. Choose position, tiling, opacity and rotation.' },
    id: { name: 'Watermark Gambar & PDF', short: 'Watermark', desc: 'Tambahkan watermark teks atau logo ke gambar dan PDF. Atur posisi, pola berulang, transparansi dan rotasi.' },
  },
  {
    slug: 'compress-pdf', path: '/tools/compress-pdf/', Icon: FileArchive,
    en: { name: 'Compress PDF', short: 'Compress PDF', desc: 'Make a PDF smaller for email and uploads. Pick a level, see the size before you download. Runs in your browser, nothing is uploaded.' },
    id: { name: 'Kompres PDF', short: 'Kompres PDF', desc: 'Perkecil ukuran PDF untuk email dan unggahan. Pilih level, lihat ukurannya sebelum mengunduh. Berjalan di browser, tidak ada yang diunggah.' },
  },
  {
    slug: 'dice', path: '/tools/dice/', Icon: Dices,
    en: { name: 'Toss the Dice & Random Name Picker', short: 'Dice & Picker', desc: '3D dice with a truly random result, plus a name picker for giveaways: paste names, roll, and one winner is drawn.' },
    id: { name: 'Lempar Dadu & Pengundi Nama', short: 'Dadu & Undian', desc: 'Dadu 3D dengan hasil benar-benar acak, plus pengundi nama untuk giveaway: tempel nama, putar, dan satu pemenang terpilih.' },
  },
]
