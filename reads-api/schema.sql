-- Run once in the Neon SQL editor (the API also creates these on first request if missing).

-- Total seconds read per page. scope = 'archive' | 'articles', slug = project/article slug.
CREATE TABLE IF NOT EXISTS read_totals (
  scope   text   NOT NULL,
  slug    text   NOT NULL,
  seconds bigint NOT NULL DEFAULT 0,
  PRIMARY KEY (scope, slug)
);

-- Who is reading right now (one anonymous row per browser tab session, pruned hourly).
CREATE TABLE IF NOT EXISTS read_presence (
  visitor   text        PRIMARY KEY,
  scope     text        NOT NULL,
  slug      text        NOT NULL,
  last_seen timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS read_presence_page_idx ON read_presence (scope, slug, last_seen);

-- Real website visits (one row). The site adds its own starting offset on top of this number.
CREATE TABLE IF NOT EXISTS site_visits (
  id int    PRIMARY KEY,
  n  bigint NOT NULL DEFAULT 0
);

-- Client management (/clients/ page). Written only with the ADMIN_KEY header; data = the card fields as JSON.
CREATE TABLE IF NOT EXISTS clients (
  id         text        PRIMARY KEY,
  no         bigserial,
  data       jsonb       NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Company notes (/notes/ page). `enc` = AES-256-GCM ciphertext of {title, body}; Neon never sees the plain text.
CREATE TABLE IF NOT EXISTS notes (
  id         text        PRIMARY KEY,
  pinned     boolean     NOT NULL DEFAULT false,
  enc        text        NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- D2C Outreach (/outreach/ page). Templates and the send history are AES-256-GCM encrypted (same NOTES_ENCRYPTION_KEY as notes).
-- outreach_templates: one row (id = 1) holding the 3 message templates.
-- outreach_sends: one row per Send tap; enc = {number, name, kind}; status = pending | approved | rejected.
CREATE TABLE IF NOT EXISTS outreach_templates (
  id         int         PRIMARY KEY,
  enc        text        NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS outreach_sends (
  id         text        PRIMARY KEY,
  status     text        NOT NULL DEFAULT 'pending',
  enc        text        NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS outreach_sends_created_idx ON outreach_sends (created_at DESC);

-- Quick Reply (/quick-reply/ page). The whole template collection is one AES-256-GCM encrypted row (id = 1), written when the user presses Save.
CREATE TABLE IF NOT EXISTS quick_replies (
  id         int         PRIMARY KEY,
  enc        text        NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Admin login attempts (brute-force guard). Only a hash of the visitor's IP is kept; rows older than 2 days are deleted.
CREATE TABLE IF NOT EXISTS login_attempts (
  id      bigserial   PRIMARY KEY,
  ip_hash text        NOT NULL,
  ok      boolean     NOT NULL,
  at      timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS login_attempts_idx ON login_attempts (ip_hash, at);

-- Billing history (/billing/). One row per invoice / receipt, keyed by its document number; data = the saved document (client, project, charges...).
-- status = draft | issued | paid. plan_id is set when a recurring plan created the invoice.
CREATE TABLE IF NOT EXISTS invoices (
  id         text        PRIMARY KEY,
  no         bigserial,
  doc_no     text        NOT NULL,
  kind       text        NOT NULL,
  status     text        NOT NULL DEFAULT 'issued',
  client_id  text,
  plan_id    text,
  data       jsonb       NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS invoices_doc_no_idx ON invoices (doc_no);
CREATE INDEX IF NOT EXISTS invoices_client_idx ON invoices (client_id);
CREATE INDEX IF NOT EXISTS invoices_created_idx ON invoices (created_at DESC);

-- Recurring invoice plans (/recurring/). data = who / what / how much / cycle (daily | monthly | yearly) / nextDue / active.
-- plan_key keeps one plan per client + project + cycle, so saving the same invoice again updates the plan.
CREATE TABLE IF NOT EXISTS recurring_plans (
  id         text        PRIMARY KEY,
  no         bigserial,
  plan_key   text        NOT NULL,
  data       jsonb       NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS recurring_plan_key_idx ON recurring_plans (plan_key);

-- Leads inbox (/leads/). Every contact / hardware / website form submission is also saved here (the e-mail still goes out as before).
-- status = new | contacted | quoted | won | lost. ip_hash is a one-way hash used only to rate-limit the public POST; rows are never joined on it.
CREATE TABLE IF NOT EXISTS leads (
  id         text        PRIMARY KEY,
  no         bigserial,
  source     text        NOT NULL,
  status     text        NOT NULL DEFAULT 'new',
  ip_hash    text,
  data       jsonb       NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS leads_created_idx ON leads (created_at DESC);
CREATE INDEX IF NOT EXISTS leads_ip_idx ON leads (ip_hash, created_at);

-- Uptime & renewals monitor (/monitor/). data = name, url, client link, manual domain / hosting expiry dates.
-- monitor_checks = one row per check (kept: the newest 300 per monitor).
CREATE TABLE IF NOT EXISTS monitors (
  id         text        PRIMARY KEY,
  no         bigserial,
  data       jsonb       NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS monitor_checks (
  id          bigserial   PRIMARY KEY,
  monitor_id  text        NOT NULL,
  at          timestamptz NOT NULL DEFAULT now(),
  ok          boolean     NOT NULL,
  code        int,
  ms          int,
  ssl_expires date,
  error       text
);
CREATE INDEX IF NOT EXISTS monitor_checks_idx ON monitor_checks (monitor_id, at DESC);
