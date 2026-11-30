// Settings for the hidden billing page (/billing/): invoice + payment receipt generator.
// View: src/components/pages/BillingView.tsx · drawing + export: src/lib/billing-render.ts · copy + helpers: src/lib/billing.ts
//
// PASSWORD: only a salted SHA-256 hash is stored here, never the password itself. Change it with
//     node scripts/set-billing-password.mjs "your new password"
// then rebuild. NOTE: the site is a static export, so this gate runs in the visitor's browser. It keeps casual visitors out
// of the page, but it is not server-side security: do not put anything secret in this page or in this file.

export const BILLING_SALT = 'torch-billing-v1:'
export const BILLING_PASSWORD_SHA256 = 'f5f627a6251c46c62d4023b4046d12644489e5a88965596a4f0b6a2d5001002b'

/** Printed on every invoice and receipt (same details the public site shows). */
export const BILLING_COMPANY = {
  name: 'torch.',
  legal: 'Torch Engineer',
  email: 'support@torchengineer.com',
  phone: '0851-2166-1116',
  web: 'www.torchengineer.com',
  location: 'Jakarta, Indonesia',
}
