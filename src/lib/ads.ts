/**
 * Google Ads tracking config.
 *
 * 1) GADS_TAG_ID: the tag that gets loaded on every page. Set to the Google Ads ID so the Google Ads tag loads directly
 *    and reports the conversion to the account.
 * 2) GADS_ID + GADS_WA_LABEL: from the conversion action "Whatsapp Click" (Goals > Conversions > Whatsapp Click > Tag setup >
 *    Event snippet), the part inside  'send_to': 'AW-123456789/AbCdEfGhIjKlMnOp'
 *      GADS_ID       -> AW-123456789
 *      GADS_WA_LABEL -> AbCdEfGhIjKlMnOp
 *
 * They can also be set with env vars at build time: NEXT_PUBLIC_GADS_TAG_ID, NEXT_PUBLIC_GADS_ID, NEXT_PUBLIC_GADS_WA_LABEL.
 * Until GADS_ID / GADS_WA_LABEL are real values the tag still loads, but no conversion is sent.
 */
export const GADS_TAG_ID = process.env.NEXT_PUBLIC_GADS_TAG_ID || 'AW-18568855486'
export const GADS_ID = process.env.NEXT_PUBLIC_GADS_ID || 'AW-18568855486'
export const GADS_WA_LABEL = process.env.NEXT_PUBLIC_GADS_WA_LABEL || '_bs1CK-zqbgdEL7_qJZF'

/** the tag itself can load (GTM-xxxx container from Google Ads, or a plain AW-xxxx / G-xxxx tag) */
export const GADS_TAG_READY = /^(GTM-[A-Z0-9]+|AW-\d+|G-[A-Z0-9]+)$/.test(GADS_TAG_ID)
/** the "Klik WhatsApp" conversion can be reported */
export const GADS_CONVERSION_READY = /^AW-\d+$/.test(GADS_ID) && /^[\w-]{10,}$/.test(GADS_WA_LABEL) && !/^X+$/.test(GADS_WA_LABEL)
export const GADS_WA_SEND_TO = `${GADS_ID}/${GADS_WA_LABEL}`

/** Internal / admin screens: WhatsApp clicks there are the owner's own work, never counted as ad conversions. */
export const ADS_EXCLUDED_PATHS = ['chat', 'watchtower', 'command-center', 'billing', 'finance', 'clients', 'notes', 'outreach', 'quick-reply', 'live-stats', 'recurring', 'connection', 'partnership', 'website-form', 'preview', 'leads', 'monitor', 'site-tools']