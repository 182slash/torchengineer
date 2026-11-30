# reads-api — live read-time counters (Neon + Vercel, both free)

The website is a static export on Hostinger, so it cannot talk to a database by itself. This tiny API sits
between the site and a **Neon Postgres** database. Deploy it once on Vercel.

| Endpoint | What it does |
|---|---|
| `POST /api/beat` | Called every 5 s by a tab that is actively reading a project or article. Credits real elapsed seconds (server clock), so spam adds nothing. |
| `GET /api/reads?scope=archive\|articles[&slug=…]` | Returns `{ seconds, readers }`. No `slug` = sum of every project / article. |

| `POST /api/auth` | Admin login. Body `{ password }` (password = `ADMIN_KEY`). Returns a signed 8-hour token. 5 wrong tries per 15 min per visitor (40 in total), tracked in Neon. |
| `GET/POST/PUT/DELETE /api/clients` | Client database for `/clients/`. Needs header `Authorization: Bearer <token>` from `/api/auth`. |
| `GET/POST/PUT/DELETE /api/notes` | Private company notes for `/notes/`. Same Bearer token. Title and body are **encrypted (AES-256-GCM)** before they reach Neon. |
| `GET/POST/PUT/DELETE /api/outreach` | Templates + send history for `/outreach/` (D2C - Outreach). Same Bearer token. Templates and history (phone number, message type) are **encrypted (AES-256-GCM)** with `NOTES_ENCRYPTION_KEY`; only the approved / rejected / pending status is stored in plain text. No new env var and no new setup: the two tables are created on the first request. Just redeploy. |
| `GET/PUT /api/quick-replies` | Message template collection for `/quick-reply/`. Same Bearer token. The whole collection is **encrypted (AES-256-GCM)** with `NOTES_ENCRYPTION_KEY` and saved as one row when the user presses Save. No new env var; the table is created on the first request. Just redeploy. |
| `GET/POST/PUT/DELETE /api/invoices` | Billing history for `/billing/`: every saved invoice / receipt (client, project, charges, status), keyed by document number. Saving an invoice with repeating charges also creates or updates its recurring plan(s). Same Bearer token. |
| `GET/POST/PUT/DELETE /api/recurring` | Recurring invoice plans for `/recurring/`. `POST /api/recurring?action=run&today=YYYY-MM-DD` (called when the page opens) writes a **draft** invoice for every period that has come due. The two new tables are created on the first request. Just redeploy. |
| `POST /api/leads` (public) · `GET/PUT/DELETE /api/leads` | Leads inbox for `/leads/`. The contact, hardware and website forms POST a copy of each submission here after the e-mail is sent (origin allow-list + 6 per hour per visitor, only a hash of the IP is kept). Reading, status changes, notes and deleting need the Bearer token. The table is created on the first request. Just redeploy. |
| `GET/POST/PUT/DELETE /api/monitors` | Uptime & renewals monitor for `/monitor/`. `POST /api/monitors?action=check[&id=]` checks now (HTTP status + response time, SSL end date, and the domain end date from RDAP at most once a day). Only public http(s) addresses on ports 80/443 are accepted (private / loopback / link-local ranges are refused). History: the newest 300 checks per site. Same Bearer token. |
| `GET /api/monitors?action=cron` | Called by Vercel Cron once a day (`vercel.json`, 01:00 UTC) with `Authorization: Bearer <CRON_SECRET>`. Checks every site so the history and the WatchTower alerts stay fresh even when nobody opens the page. |

## Setup (one time)
1. **Neon:** create a free project, copy the pooled connection string. (Optional: run `schema.sql` in the SQL editor; the API also creates the two tables itself on first request.)
2. **Vercel:** *Add New → Project*, import this repo, set **Root Directory** to `reads-api`. Add env vars:
   - `DATABASE_URL` = the Neon connection string
   - `ADMIN_KEY` = the admin password (long, random, min 8 chars). It is the one login for `/watchtower/`, `/billing/`, `/clients/` and `/notes/`
   - `NOTES_ENCRYPTION_KEY` = a separate long random string (24+ chars) that encrypts the notes. **Back it up and never change it**, or old notes become unreadable
   - `SESSION_SECRET` (optional) = random string used to sign login tokens; defaults to a value derived from `ADMIN_KEY`
   - `CRON_SECRET` (optional) = random string. Vercel sends it with the daily monitor check; without it the daily check is skipped (the page still checks when you open it)
   - `ALLOWED_ORIGINS` = `https://www.torchengineer.com,https://torchengineer.com`
3. Deploy, note the URL (e.g. `https://torch-reads.vercel.app`).
4. **Website:** set `NEXT_PUBLIC_READS_URL=https://torch-reads.vercel.app` in `.env.local`, run `npm run build`, upload `out/` as usual.

Leave `NEXT_PUBLIC_READS_URL` empty and the site simply keeps the Jakarta clock.

## Privacy / abuse notes
- Anonymous: a random per-tab id (sessionStorage), no cookies, no IP stored, no personal data.
- Counts while the tab is visible, including idle time (no scrolling needed). Background tabs do not count.
- Origin allow-list, strict slug/scope validation, max 500 pages per scope.
