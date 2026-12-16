// Shared helpers: escaping, responses, settings, auth
import { DEFAULT_SETTINGS } from './data.js';

export const esc = (v) =>
  String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

export const html = (body, status = 200, headers = {}) =>
  new Response(body, {
    status,
    headers: { 'content-type': 'text/html; charset=utf-8', ...headers },
  });

export const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', ...headers },
  });

export const text = (body, type = 'text/plain', headers = {}) =>
  new Response(body, { headers: { 'content-type': `${type}; charset=utf-8`, ...headers } });

export const redirect = (to, status = 303, headers = {}) =>
  new Response(null, { status, headers: { location: to, ...headers } });

export const fmtTHB = (n) => (n || n === 0 ? Number(n).toLocaleString('en-US') : '');

export const slugify = (s) =>
  String(s || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/[\s_]+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 80);

export const bedLabel = (b) => (b === null || b === undefined || b === '' ? '' : Number(b) === 0 ? 'Studio' : `${b} bed`);

export function parseImages(v) {
  try {
    const a = JSON.parse(v || '[]');
    return Array.isArray(a) ? a.filter(Boolean) : [];
  } catch {
    return String(v || '')
      .split(/\n|,/)
      .map((s) => s.trim())
      .filter(Boolean);
  }
}

// ---------- settings ----------
export async function getSettings(env) {
  const out = { ...DEFAULT_SETTINGS };
  try {
    const { results } = await env.DB.prepare('SELECT key, value FROM settings').all();
    for (const r of results) out[r.key] = r.value;
  } catch (e) {
    /* table may not exist yet */
  }
  try {
    out.faq_list = JSON.parse(out.faq);
  } catch {
    out.faq_list = [];
  }
  try {
    out.review_list = JSON.parse(out.reviews || '[]').filter((r) => r && r.text);
  } catch {
    out.review_list = [];
  }
  return out;
}

// ---------- auth (HMAC-signed cookie) ----------
const enc = new TextEncoder();
async function hmac(secret, msg) {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(msg));
  return btoa(String.fromCharCode(...new Uint8Array(sig))).replace(/[+/=]/g, (c) => ({ '+': '-', '/': '_', '=': '' }[c]));
}

export function getCookie(req, name) {
  const c = req.headers.get('cookie') || '';
  const m = c.match(new RegExp('(?:^|;\\s*)' + name + '=([^;]+)'));
  return m ? decodeURIComponent(m[1]) : null;
}

// SESSION_SECRET is optional: without it, sessions are signed with a key derived from ADMIN_PASSWORD,
// so changing the password also logs out every browser.
const sessionKey = (env) => env.SESSION_SECRET || (env.ADMIN_PASSWORD ? 'ma-session:' + env.ADMIN_PASSWORD : '');

export async function makeSession(env) {
  const exp = Date.now() + 1000 * 60 * 60 * 24 * 7; // 7 days
  const sig = await hmac(sessionKey(env), String(exp));
  return `${exp}.${sig}`;
}

export async function isAdmin(req, env) {
  const v = getCookie(req, 'ma_admin');
  if (!v) return false;
  const [exp, sig] = v.split('.');
  if (!exp || !sig || Number(exp) < Date.now() || !sessionKey(env)) return false;
  const good = await hmac(sessionKey(env), exp);
  return good === sig;
}

export function safeEqual(a, b) {
  a = String(a || '');
  b = String(b || '');
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

export const nowISO = () => new Date().toISOString();

export function isBot(ua = '') {
  return /bot|crawl|spider|slurp|facebookexternalhit|preview|headless|lighthouse|pingdom|uptime/i.test(ua);
}

export function deviceOf(ua = '') {
  if (/ipad|tablet/i.test(ua)) return 'tablet';
  if (/mobi|iphone|android/i.test(ua)) return 'mobile';
  return 'desktop';
}

export function waLink(num, msg = '') {
  const digits = String(num || '').replace(/\D/g, '').replace(/^0/, '66');
  return `https://wa.me/${digits}${msg ? `?text=${encodeURIComponent(msg)}` : ''}`;
}

export function lineLink(id) {
  const clean = String(id || '').trim();
  return `https://line.me/R/ti/p/${encodeURIComponent(clean.startsWith('@') ? clean : '@' + clean)}`;
}

export function lineMsgLink(id, text) {
  const clean = String(id || '').trim();
  return `https://line.me/R/oaMessage/${encodeURIComponent(clean.startsWith('@') ? clean : '@' + clean)}/?${encodeURIComponent(text || '')}`;
}

export function telLink(num) {
  return `tel:+${String(num || '').replace(/\D/g, '').replace(/^0/, '66')}`;
}
