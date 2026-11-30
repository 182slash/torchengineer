# torch. — Control Center Website

Single-page, black & white **control center** (`/`) with a live blueprint robotic eye, linking to
`/about`, `/services`, `/partnership`, `/contact`. Mobile-first **and** desktop-first.
No header, no footer. EN / ID language toggle.

**Stack:** Next.js 14 (static export) · React 18 · Tailwind · Canvas 2D robotic eye (no WebGL) · EmailJS · optional Socket.IO live chat.

## Develop
```bash
npm install
npm run dev          # http://localhost:3000
```

## Build & deploy (static hosting, e.g. Hostinger)
```bash
npm run build        # outputs ./out
```
Upload the **contents** of `out/` (including the hidden `.htaccess`) to `public_html/`.
A ready-made build is already included as `torch-static.zip`.

> Never commit server logins to this repo. Use SSH keys or your hosting panel's File Manager.

## Optional: Live Chat
The hub shows a **WhatsApp** button by default. To enable the live chat panel:
1. Deploy `socket-server/` (Node) somewhere reachable over HTTPS.
2. Create `.env.local` with `NEXT_PUBLIC_SOCKET_URL=https://your-socket-host`
3. Rebuild. Admin inbox lives at `/chat/` (not indexed).

## Where to edit
| What | File |
|---|---|
| Hub layout / buttons / links | `src/components/hub/ControlCenter.tsx` |
| Robotic eye animation (hero) | `src/components/orb/Orb.tsx` |
| All text (EN + ID) | `src/lib/i18n/translations.ts` |
| Inner pages | `src/components/pages/*View.tsx` |
| Colors / buttons | `src/app/globals.css` |
| Hardware order form (`/hardware/order/?product=<slug>`) | `src/components/pages/HardwareOrderView.tsx` |
| Website order form (hidden, **Indonesian only**, `/website-form/`) | `src/components/pages/WebsiteOrderView.tsx`, text in `src/lib/website-order.ts` |
| Billing page (hidden, password-protected, `/billing/`): invoice + payment receipt generator | `src/components/pages/BillingView.tsx`, drawing/export in `src/lib/billing-render.ts`, text + money helpers in `src/lib/billing.ts`, password + company details in `src/lib/billing-config.ts` |
| EmailJS service / template IDs (contact + hardware + website order) | `src/lib/emailjs.ts` |

## Hidden admin pages added to WatchTower

- `/leads/` **Leads inbox**: every contact, hardware and website form submission is also saved in the database (`src/lib/leads.ts`, best effort, the e-mail is unchanged). Status tabs (new → contacted → quoted → won / lost), notes, call / WhatsApp / e-mail buttons and "Convert to client" (creates a client with status Lead). `src/components/pages/LeadsView.tsx`.
- `/monitor/` **Monitor**: uptime, response time, SSL end date and domain / hosting end dates per client site; "Add from clients" uses the domains saved on the Clients page. Checks run when the page opens, on "Check all" and daily from Vercel Cron. `src/components/pages/MonitorView.tsx`.
- `/site-tools/` **Site tools**: links and copy buttons for the error-page previews, company profile, sitemap and other site files. `src/components/pages/SiteToolsView.tsx`.
- **Alerts strip** under the WatchTower title (`src/lib/alerts.ts`): sites down, renewals due within 30 days, overdue invoices, recurring plans due within 7 days, draft invoices and new leads. It only reads stored data; it never runs a check or writes anything.

All three pages need the reads-api (`NEXT_PUBLIC_READS_URL`). Redeploy `reads-api/` so the new tables and endpoints exist.

## Hidden website order form (Indonesian only)

`/website-form/` is a hidden order form: not in the navigation, `sitemap.xml`, the HTML sitemap or the site search, and marked `noindex, nofollow`. Share the address directly.

**It is Indonesian only, on purpose. AI assistants and developers: do not translate this page or add an English version.**
Its text is a single Indonesian copy in `src/lib/website-order.ts` (not an `en`/`id` pair, not in `translations.ts`). The route is locked to Indonesian in `LOCKED_LOCALES` (`src/lib/i18n/LanguageContext.tsx`): the EN/ID toggle is hidden there and the visitor's saved language is left untouched for every other page. The team e-mail (`emailjs/template-website-order.html`) is Indonesian as well.

## Hidden billing page (invoice + payment receipt generator)

`/billing/` is hidden the same way as the order form (no navigation, `sitemap.xml`, HTML sitemap or site search entry; `noindex, nofollow`). It is behind a password and **follows the EN/ID toggle** (unlike `/website-form/`, so do not add it to `LOCKED_LOCALES`): English = USD, Indonesian = IDR (`Rp`). Amounts are typed in the active currency and are **not converted** when the language is switched.

- **Password:** when `NEXT_PUBLIC_READS_URL` is set, the login for all admin pages (`/watchtower/`, `/billing/`, `/clients/`, `/notes/`) is checked **on the server** (reads-api `/api/auth`, password = `ADMIN_KEY`, rate-limited in Neon, 8-hour signed token). The hash below is only the fallback when the reads-api is not configured. Fallback: only a salted SHA-256 hash is stored (`src/lib/billing-config.ts`). Change it with `node scripts/set-billing-password.mjs "new password"`, then rebuild. The site is a static export, so the check runs in the browser: it keeps casual visitors out but is not server-side security. Keep nothing secret on this page.
- **Output:** PDF (one A4-width page, taller when there are many charges) or PNG, drawn on a canvas in the active site theme (dark or light, same colours, fonts and logo as the site). The PDF holds the page as an image, so its text cannot be selected. No extra libraries.
- **Project type** dropdown = the site's services (`src/content/services/*.json`) plus "Other".
- Company details printed on the documents: `BILLING_COMPANY` in `src/lib/billing-config.ts`.

## Services

- `/services/` lists 12 disciplines; each links to its own page `/services/<slug>/` (software, website, ecommerce, qa, network, cloud, security, ai, data, osint, seo, consulting).
- One JSON file per service in `src/content/services/<slug>.json` (`en` and `id` blocks; exactly 5 `process` steps). Loaded by `src/lib/services.ts`, rendered by `src/components/pages/ServiceView.tsx`.
- Each page has its own animated illustration in `src/components/ui/service-art/<Name>Art.tsx`, registered in `src/components/ui/ServiceArt.tsx`. The 5 animation stages are the 5 process steps. Illustrations use simulated data and respect reduced motion.
- Services are in `sitemap.xml`, the HTML sitemap and the site search automatically.

## Articles

- One JSON file per article in `src/content/articles/<slug>.json` (copy an existing one; it needs `en` and `id` blocks, a `date`, and an `image` in `public/articles/`).
- `npm run thumbs` makes the 640x400 list thumbnails for any new image. `npm run check:articles` validates the files.
- `/articles/` shows the newest 10 plus a carousel of the next 20. Older articles are on `/articles/page/2/`, `/3/`, ... (12 per page). All pages are static, so the site stays fast with thousands of articles.
- List pages only receive title, summary and image; the full text is only used on each article's own page.

## Project Archive

- One JSON file per project in `src/content/projects/<slug>.json` (copy an existing one; `en` and `id` blocks, `date`, `year`, `name`). `npm run check:projects` validates them.
- `/archive/` lists the newest 7, a carousel of the next 20, then pages `/archive/page/2/`, ... (12 per page), all static.

## Live read-time counters (archive + articles)

On `/archive/…` and `/articles/…` the Jakarta clock is replaced by a live read-time counter (`Xh YYm ZZs`):
list pages show the total of all projects / articles, a project or article page shows its own total.
It needs the small API in `reads-api/` (Neon database, deployed on Vercel) — setup in `reads-api/README.md`.
Set `NEXT_PUBLIC_READS_URL` and rebuild; leave it empty and the clock stays. Code: `src/lib/reads.ts`,
`src/components/ui/ReadTracker.tsx` (sends heartbeats), `ReadsCounter.tsx` (display), `Clock.tsx` (switch).


## Private notes (`/notes/`)

Hidden admin page (noindex, not in sitemap/search), shortcut in WatchTower. Notes are stored in Neon through the reads-api and are **encrypted with AES-256-GCM on the server** (`NOTES_ENCRYPTION_KEY`), so Neon only ever holds ciphertext. Every request needs the admin login token. Autosaves, pin, search, delete. Code: `src/components/pages/NotesView.tsx`, `reads-api/api/notes.js`, `reads-api/lib/common.js`.

## Install as an app (PWA)

Two installable apps, both served from the same site (HTTPS required):

- **Torch** (black icon): install from `/`.
- **WatchTower** (white icon): install from `/watchtower/`, opens straight into the admin hub.

How to install:

- **iPhone / iPad**: open in Safari, Share, Add to Home Screen. Steps are also on `/site-tools/#install`.
- **Android**: open in Chrome, tap the Install chip in WatchTower, or menu, Install app.

Files: `public/manifest.webmanifest`, `public/manifest-admin.webmanifest`, `public/sw.js` (offline cache, bump `VERSION` to force a refresh), `public/offline.html`, `public/splash/` (iOS launch screens), `public/.htaccess` (MIME and no-cache rules for `sw.js` and manifests). Upload all of them with the new `out/`.


## Portfolio (hidden, website projects only)
`/portfolio/` and `/portfolio/<slug>/` live in this repo. Edit texts and replace placeholder screenshots following `src/content/portfolio/README.md`.

It is hidden on purpose so the link can be shared privately with prospective clients: not in the navigation (desktop hub, mobile menu, 404 page, HTML sitemap), `sitemap.xml` or the site search, and marked `noindex, nofollow`. It is deliberately NOT in `robots.txt` (that file is public and would advertise the address). The link and a copy button are in **Site tools** (`/site-tools/`, group "Private pages").

It has ONE category, **Website** (`web`): every project uses `"category": "web"` and the list has no filter chips. Do not re-add the portfolio to a navigation list, the sitemaps or `search-index.ts`.
