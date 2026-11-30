# MIGRATION-NOTES.md — memecah Torch menjadi torch-main + torch-content

Satu domain (www.torchengineer.com), dua proyek Vercel, disambung dengan `rewrites` di `vercel.json` repo 1 (multi-zone). Bukan iframe, bukan redirect.

## 1. Apa yang dipindah / diubah
**Dipindah ke torch-content:** `src/app/{articles,archive,hardware,tools}`, `src/content/{articles,projects}`, `lib/{articles,archive,hardware,tools}.ts`, `lib/hardware-images.json`, komponen Archive/Article/Hardware/Project/tools/mechanism/ArtThumb/HwImage/IvssFlow/AiAutomationFlow, `public/{articles,hardware,vendor/pdfjs}`, skrip `check-articles`, `check-projects`, `make-thumbs`, `fetch-hardware-images`, route `reads-seeds.json`.
**Diubah di torch-main:**
- `vercel.json`: isi lama dipertahankan (trailingSlash, redirects, headers) + 18 `rewrites` yang dibuat dari `zones.config.json` (`npm run zones:apply`; `prebuild` gagal bila tidak sinkron).
- `sitemap.ts` → `sitemap.xml/route.ts` (sitemap index) + `sitemap-core.xml/route.ts`; `robots.ts` + `public/robots.txt` menyebut ketiganya.
- `lib/search-index.ts`: hanya halaman inti + services. `SearchBar`: mengambil `/search-index.json` + `/zone-content/search-index.json` dan menggabungkannya (shortcut, highlight tidak berubah).
- `NanoLab`, `ToolIcons`: daftar tools dari `/tools/index.json` saat runtime (`lib/tools-source.ts`), cadangan statis 9 tool; render awal sama dengan sebelumnya, carousel hanya di-restart bila daftar berbeda.
- `/about/`, `/sitemap/`, `/command-center/`, `/live-stats/`: HTML server memakai snapshot `src/data/*.snapshot.json` (`npm run sync:content`), lalu data live `/zone-content/content-{meta,names}.json` menggantikannya di browser (`lib/content-live.ts`). Pilihan ini dibuat agar halaman tetap berisi tautan untuk crawler, tetapi tidak basi.
- Semua `next/link` → `ZoneLink` (link lintas zona = `<a>` biasa, tanpa prefetch); `router.push` lintas zona → `location.assign` (`lib/zones.ts`).
- `translations.ts`: blok `archive`, `hardware`, `articles` dihapus (isi teks tidak diubah). `package.json`: tanpa docx/jspdf/pdf-lib/html2canvas/qrcode-generator/docx-preview/sharp.
- `public/sw.js`: `VERSION` → `torch-pwa-v2`; `/zone-content/_next/static/` ikut di-cache-first. `offline.html`, manifest, ikon tetap di repo 1.
**Repo 2 baru:** `next.config.js` (export, trailingSlash, unoptimized images, `assetPrefix: '/zone-content'`), `vercel.json` (map `/zone-content/_next/*` → `/_next/*`), `scripts/serve.mjs`, feed: `/tools/index.json`, `/zone-content/{search-index,content-meta,content-names}.json`, `/sitemap-content.xml`, `/reads-seeds.json`.

## 2. Kode duplikat
Lihat `SHARED-CODE.md` (56 file identik + 4 file yang sengaja berbeda).

## 3. Hasil verifikasi
Dijalankan nyata:
- Baseline: `npm ci && npm run build` proyek asli → 100 HTML, 313 file non-`_next` (`routes-before*.txt`).
- Repo 1 dan repo 2: `npm ci`, `tsc --noEmit`, `npm run build` tanpa error. `check:articles` (19 OK), `check:projects` (14 OK).
- Gabungan `out/` repo 1 + repo 2 vs baseline: 0 file hilang. File baru: `sitemap-core.xml`, `sitemap-content.xml`, `tools/index.json`, `zone-content/*.json`. `sw.js` sengaja berbeda.
- Lewat emulator rewrite lokal (`path-to-regexp` milik Next + proxy ke repo 2): 313 rute baseline dijawab; `reads-seeds.json` identik; indeks pencarian gabungan = baseline (73 entri, tanpa selisih isi); gabungan sitemap = 76 URL baseline; tidak ada file repo 1 yang tertimpa rewrite; tidak ada Location `*.vercel.app` yang bocor.
- Chromium headless (sebelum vs sesudah): `/`, `/about/`, artikel, project archive, produk hardware, tool hash, `/sitemap/` → judul, tema, bahasa sama; tidak ada 404 aset; NanoLab 9 tool; satu-satunya error konsol `ERR_NAME_NOT_RESOLVED` (sumber eksternal, sandbox tanpa internet; sama di versi asli). Pencarian menemukan artikel (hbm4), tool (subnet), produk (meg4), project (ivss), service (firewall); `/` memfokus kolom cari; klik `/articles/` dari beranda lalu `/contact/` dari artikel bekerja tanpa error konsol.
**TIDAK terverifikasi:**
- Perilaku Vercel sungguhan (urutan rewrite vs file, redirect trailing slash di sisi Vercel, header yang diteruskan proxy). Emulator hanya perkiraan: UJI di URL preview.
- Perbandingan visual dibatasi: screenshot sebelum/sesudah diambil tetapi tidak dibandingkan piksel demi piksel; yang dibandingkan judul, tema, jumlah elemen NanoLab, dan error.
- Tidak ada internet di sandbox: font Google, Meta Pixel, EmailJS, reads-api, socket tidak diuji. Tampilan tema terang, EN/ID, PWA, dan halaman admin (login/data live) tidak diuji di browser.
- `next dev` repo 2: permintaan pertama dapat 500 ("missing generateStaticParams") saat kompilasi; proyek asli berperilaku sama. Dev penuh dengan `assetPrefix` tidak diuji ulang.

## 4. Asumsi
- `/vendor/pdfjs/*` dipakai tools dengan URL lama → ditambahkan ke prefix zona konten.
- `lastmod` `/` di `sitemap-core.xml` mengikuti artikel terbaru dari snapshot.
- `/sitemap.xml` kini sitemap index (URL lama tetap, isi lama ada di dua sitemap anak). `public/sitemap.xml` (statis lama, domain lain) dan `public/robots.txt` sudah ada di proyek asli; robots diperbarui, sitemap statis dibiarkan.
- `/vendor/pdfjs/LICENSE` (tanpa ekstensi) dapat terkena aturan slash; tidak dipakai aplikasi.
- Proyek Vercel 2 tidak punya halaman `/` sendiri (bukan zona publik).

## 5. Langkah deploy
1. Buat repo GitHub baru dari `torch-content.zip` (`git init && git add . && git commit && git push`), buat proyek Vercel baru (Framework Next.js; env opsional di bagian 7). Matikan Deployment Protection untuk preview/production proyek ini agar bisa diproxy.
2. Catat URL `*.vercel.app` proyek 2.
3. Di repo 1, buat branch `split`, ubah `contentOrigin` di `zones.config.json`, jalankan `npm run zones:apply`, push → buka URL preview. Uji: `/`, `/articles/`, `/articles/page/2/`, satu artikel, `/archive/`, satu project, `/hardware/`, `/hardware/order/`, satu produk, `/tools/` dan tiap tool, `/search-index.json`, `/zone-content/search-index.json`, `/sitemap.xml`, `/sitemap-content.xml`, `/reads-seeds.json`, `/sitemap/`, `/about/`, pencarian, NanoLab, tema, EN/ID, form hardware order, `/watchtower/`, `/command-center/` (redirect), konsol tanpa error, tidak ada URL `*.vercel.app` di address bar.
4. Baru merge ke `main` (auto-deploy). Lalu hard refresh agar service worker v2 mengganti cache.
5. Rollback: `git revert <commit merge>` di repo 1 dan push (rewrites hilang; catatan: konten lama tidak ada lagi di repo 1, jadi rollback penuh = deploy ulang commit sebelum split dari Vercel → Promote deployment lama).
6. Menambah konten: lihat `torch-content/README.md` (artikel, project, produk, tool).
7. Environment variable:
   - torch-main: `NEXT_PUBLIC_READS_URL`, `NEXT_PUBLIC_SOCKET_URL`, `NEXT_PUBLIC_GOOGLE_VERIFICATION` dst. sesuai `.env.example` (tidak berubah).
   - torch-content: `NEXT_PUBLIC_READS_URL`, `NEXT_PUBLIC_GOOGLE_VERIFICATION` (nilai sama dengan main).

## 6. Risiko tersisa
- Pindah zona = muat ulang halaman penuh (kedip singkat, tema/bahasa tetap karena disimpan di localStorage/origin yang sama).
- Drift kode bersama (lihat SHARED-CODE.md); ubah satu, ubah dua.
- Snapshot `src/data` bisa tertinggal (hanya memengaruhi HTML awal; data live menggantikan).
- Bentuk feed (`tools/index.json`, `content-*.json`) adalah kontrak antar repo.
- Proyek 2 bergantung pada ketersediaan proyek 1 untuk domain; proyek 1 bergantung pada proyek 2 untuk konten.
- Cache service worker lama: versi dinaikkan, tapi pengunjung lama baru bersih setelah SW baru aktif.
