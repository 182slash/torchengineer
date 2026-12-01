// Torch Engineer — payment lock. Runs on Vercel before ANY file is served.
// Set LOCK_PASSWORD in Vercel > Project > Settings > Environment Variables.
// To unlock the site for everyone later: delete this file (and /__torch-lock) and redeploy.
import { next, rewrite } from '@vercel/functions';

export const config = { matcher: '/:path*' };

const COOKIE = 'torch_access';
const LOCK = '/__torch-lock/';
const enc = new TextEncoder();

async function token(secret) {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode('torch-lock-v1'));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function safeEqual(a, b) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

export default async function middleware(request) {
  const url = new URL(request.url);
  const secret = process.env.LOCK_PASSWORD;
  const noIndex = { 'X-Robots-Tag': 'noindex, nofollow', 'Cache-Control': 'no-store' };

  // Password check endpoint
  if (url.pathname === LOCK + 'auth') {
    if (request.method !== 'POST' || !secret) return new Response('Denied', { status: 401, headers: noIndex });
    let pw = '';
    try { pw = String((await request.json()).password || ''); } catch {}
    const ok = safeEqual(await token(pw), await token(secret));
    if (!ok) {
      await new Promise((r) => setTimeout(r, 800)); // slow down guessing
      return new Response('Denied', { status: 401, headers: noIndex });
    }
    return new Response('OK', {
      status: 200,
      headers: {
        ...noIndex,
        'Set-Cookie': `${COOKIE}=${await token(secret)}; Path=/; Max-Age=2592000; HttpOnly; Secure; SameSite=Lax`,
      },
    });
  }

  // Lock page assets are always public
  if (url.pathname.startsWith(LOCK)) return next();

  // Valid session cookie -> serve the real site
  const cookie = request.headers.get('cookie') || '';
  const m = cookie.match(new RegExp('(?:^|; )' + COOKIE + '=([a-f0-9]+)'));
  if (secret && m && safeEqual(m[1], await token(secret))) return next();

  // Everyone else (clients, crawlers, direct image links) gets the lock page
  // Rewrite to the folder URL (not ...index.html): the site uses cleanUrls, which makes the .html path 404.
  // NOTE: keep status 200 here. A 401 makes Vercel replace the page with its own "This page is restricted" error screen.
  return rewrite(new URL(LOCK, request.url), { headers: noIndex });
}
