// Macross Asset – Cloudflare Worker (public site + API + admin)
import SCHEMA from '../schema.sql';
import SEED from '../seed.sql';
import { html, json, text, redirect, getSettings, isBot, deviceOf, nowISO } from './lib.js';
import { STATIONS, stationBySlug, LINES } from './data.js';
import * as P from './views/pages.js';
import { sitemapXml, robotsTxt, llmsTxt } from './seo.js';
import { handleAdmin } from './admin.js';

let schemaReady = false;
async function ensureSchema(env) {
  if (schemaReady) return;
  try {
    await env.DB.prepare('SELECT 1 FROM listings LIMIT 1').first();
  } catch {
    const split = (sql) => sql.replace(/^\s*--.*$/gm, '').split(/;\s*$/m).map((x) => x.trim()).filter(Boolean);
    await env.DB.batch(split(SCHEMA).map((q) => env.DB.prepare(q)));
    const seed = split(SEED);
    if (seed.length) await env.DB.batch(seed.map((q) => env.DB.prepare(q)));
  }
  try {
    await env.DB.prepare('SELECT 1 FROM images LIMIT 1').first();
  } catch {
    await env.DB.prepare('CREATE TABLE IF NOT EXISTS images (key TEXT PRIMARY KEY, type TEXT, data BLOB, created_at TEXT)').run();
  }
  // lightweight migrations for databases created by an earlier version
  try {
    await env.DB.prepare('SELECT available_from FROM listings LIMIT 1').first();
  } catch {
    await env.DB.prepare('ALTER TABLE listings ADD COLUMN available_from TEXT').run();
  }
  // short-term lease price (e.g. 6 months) next to the long-term rent_price
  try {
    await env.DB.prepare('SELECT rent_short_price, rent_short_months FROM listings LIMIT 1').first();
  } catch {
    try { await env.DB.prepare('ALTER TABLE listings ADD COLUMN rent_short_price INTEGER').run(); } catch {}
    try { await env.DB.prepare('ALTER TABLE listings ADD COLUMN rent_short_months INTEGER').run(); } catch {}
  }
  schemaReady = true;
}

export const bangkokDay = (d = new Date()) => new Date(d.getTime() + 7 * 3600e3).toISOString().slice(0, 10);

const PUBLIC_STATUSES = "('available','reserved')";

export async function queryListings(env, q = {}, limit = 60) {
  const where = [`status IN ${PUBLIC_STATUSES}`];
  const args = [];
  const deal = q.deal === 'sale' ? 'sale' : q.deal === 'rent' ? 'rent' : '';
  if (deal) where.push(`deal IN ('${deal}','both')`);
  if (q.station && stationBySlug(q.station)) { where.push('station = ?'); args.push(q.station); }
  if (q.bed !== undefined && q.bed !== '') {
    const b = parseInt(q.bed, 10);
    if (b >= 3) where.push('bedrooms >= 3');
    else if (!isNaN(b)) { where.push('bedrooms = ?'); args.push(b); }
  }
  const priceCol = deal === 'sale' ? 'sale_price' : 'rent_price';
  const max = parseInt(String(q.max || '').replace(/\D/g, ''), 10);
  if (max) { where.push(`${priceCol} <= ?`); args.push(max); }
  const walk = parseInt(q.walk, 10);
  if (walk) { where.push('walk_min <= ?'); args.push(walk); }
  if (q.pets) where.push('pets = 1');
  if (q.q) {
    where.push('(title LIKE ? OR project LIKE ? OR features LIKE ? OR description LIKE ? OR code LIKE ?)');
    const like = `%${q.q}%`;
    args.push(like, like, like, like, like);
  }
  if (q.featured) where.push('featured = 1');
  const order = {
    price_asc: `${priceCol} IS NULL, ${priceCol} ASC`,
    price_desc: `${priceCol} DESC`,
    walk: 'walk_min IS NULL, walk_min ASC',
  }[q.sort] || "status = 'available' DESC, featured DESC, created_at DESC";
  const sql = `SELECT * FROM listings WHERE ${where.join(' AND ')} ORDER BY ${order} LIMIT ${limit}`;
  const { results } = await env.DB.prepare(sql).bind(...args).all();
  return results;
}

// Any-deal listing count per station, plus one cover photo per station (used where a station has no area photo).
async function stationOverview(env) {
  const { results } = await env.DB.prepare(`SELECT station, images, featured FROM listings WHERE status IN ${PUBLIC_STATUSES} AND station IS NOT NULL ORDER BY featured DESC, created_at DESC`).all();
  const all = {}, photos = {};
  for (const r of results) {
    all[r.station] = (all[r.station] || 0) + 1;
    if (!photos[r.station]) { try { const i = JSON.parse(r.images || '[]'); if (i[0]) photos[r.station] = i[0]; } catch {} }
  }
  return { all, photos };
}

async function stationCounts(env, deal) {
  const d = deal === 'sale' ? 'sale' : 'rent';
  const { results } = await env.DB.prepare(`SELECT station, COUNT(*) n FROM listings WHERE status IN ${PUBLIC_STATUSES} AND deal IN ('${d}','both') GROUP BY station`).all();
  return Object.fromEntries(results.map((r) => [r.station, r.n]));
}

function sourceOf(ref, utm, host) {
  if (utm) return String(utm).toLowerCase().slice(0, 40);
  if (!ref) return 'direct';
  try {
    const h = new URL(ref).hostname.replace(/^www\./, '');
    if (h === host.replace(/^www\./, '')) return 'internal';
    if (/google\./.test(h)) return 'google';
    if (/facebook\.|fb\.|instagram\./.test(h)) return 'facebook';
    if (/tiktok\./.test(h)) return 'tiktok';
    if (/line\.me|line\.naver/.test(h)) return 'line';
    if (/bing\./.test(h)) return 'bing';
    if (/chatgpt\.com|openai\.com/.test(h)) return 'chatgpt';
    if (/perplexity\./.test(h)) return 'perplexity';
    if (/claude\.ai/.test(h)) return 'claude';
    return h.slice(0, 40);
  } catch {
    return 'direct';
  }
}

async function recordEvent(env, req, e) {
  const ua = req.headers.get('user-agent') || '';
  if (isBot(ua)) return;
  const host = new URL(req.url).host;
  await env.DB.prepare(
    'INSERT INTO events (ts, day, sid, type, path, listing_id, station, source, medium, campaign, device, country, meta) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)'
  ).bind(
    nowISO(), bangkokDay(), String(e.sid || '').slice(0, 40), String(e.type).slice(0, 30), String(e.path || '').slice(0, 200),
    e.listing_id ? Number(e.listing_id) : null, e.station ? String(e.station).slice(0, 40) : null,
    e.source || sourceOf(e.ref, e.utm_source, host), e.utm_medium ? String(e.utm_medium).slice(0, 40) : null,
    e.utm_campaign ? String(e.utm_campaign).slice(0, 80) : null, deviceOf(ua), req.cf?.country || null,
    e.meta ? JSON.stringify(e.meta).slice(0, 500) : null
  ).run();
}

const TRACK_TYPES = new Set(['page_view', 'listing_view', 'search', 'shortlist', 'click_whatsapp', 'click_line', 'click_phone', 'click_email']);

async function notifyLead(env, lead) {
  const lines = [
    `New ${lead.kind} lead – Macross Asset`,
    `Name: ${lead.name}`,
    `Contact (${lead.contact_pref || '-'}): ${lead.phone}${lead.email ? ' / ' + lead.email : ''}`,
    lead.listing_code ? `Listing: ${lead.listing_code}` : '',
    lead.station ? `Station: ${lead.station}` : '',
    lead.budget ? `Budget/Project: ${lead.budget}` : '',
    lead.move_in ? `Date: ${lead.move_in}` : '',
    lead.message ? `Message: ${lead.message}` : '',
    `Source: ${lead.utm_source || lead.source || 'direct'}`,
  ].filter(Boolean).join('\n');
  const jobs = [];
  if (env.LINE_CHANNEL_TOKEN && env.LINE_ADMIN_USER_ID)
    jobs.push(fetch('https://api.line.me/v2/bot/message/push', {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${env.LINE_CHANNEL_TOKEN}` },
      body: JSON.stringify({ to: env.LINE_ADMIN_USER_ID, messages: [{ type: 'text', text: lines.slice(0, 4900) }] }),
    }));
  if (env.TELEGRAM_BOT_TOKEN && env.TELEGRAM_CHAT_ID)
    jobs.push(fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ chat_id: env.TELEGRAM_CHAT_ID, text: lines }),
    }));
  if (env.NOTIFY_WEBHOOK_URL)
    jobs.push(fetch(env.NOTIFY_WEBHOOK_URL, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text: lines, content: lines, lead }) }));
  await Promise.allSettled(jobs);
}

async function handleLead(req, env, ctx) {
  let d = {};
  const ct = req.headers.get('content-type') || '';
  if (ct.includes('application/json')) d = await req.json().catch(() => ({}));
  else d = Object.fromEntries(await req.formData());
  const wantsJson = (req.headers.get('accept') || '').includes('application/json');
  if (d.website) return wantsJson ? json({ ok: true }) : redirect('/thanks'); // honeypot
  const clip = (v, n = 300) => (v == null ? null : String(v).trim().slice(0, n) || null);
  const lead = {
    kind: ['tenant', 'buyer', 'owner', 'general'].includes(d.kind) ? d.kind : 'tenant',
    name: clip(d.name, 120), email: clip(d.email, 160), phone: clip(d.phone, 80), contact_pref: clip(d.contact_pref, 30),
    message: clip(d.message, 2000), listing_id: d.listing_id ? Number(d.listing_id) || null : null, listing_code: clip(d.listing_code, 20),
    budget: clip(d.budget, 160), move_in: clip(d.move_in, 30), station: clip(d.station, 40), bedrooms: clip(d.bedrooms, 30),
    page: clip(d.page || req.headers.get('referer'), 300), referrer: clip(d.ref, 300),
    utm_source: clip(d.utm_source, 60), utm_medium: clip(d.utm_medium, 60), utm_campaign: clip(d.utm_campaign, 100),
    sid: clip(d.sid, 40),
  };
  if (!lead.name || !(lead.phone || lead.email)) {
    return wantsJson ? json({ ok: false, error: 'Please add your name and a phone number, LINE ID or email so we can reply.' }, 400) : redirect('/contact');
  }
  const t = nowISO();
  const r = await env.DB.prepare(
    `INSERT INTO leads (created_at, kind, name, email, phone, contact_pref, message, listing_id, listing_code, budget, move_in, station, bedrooms, page, referrer, utm_source, utm_medium, utm_campaign, country, sid, status, updated_at)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,'new',?)`
  ).bind(t, lead.kind, lead.name, lead.email, lead.phone, lead.contact_pref, lead.message, lead.listing_id, lead.listing_code, lead.budget, lead.move_in, lead.station, lead.bedrooms, lead.page, lead.referrer, lead.utm_source, lead.utm_medium, lead.utm_campaign, req.cf?.country || null, lead.sid, t).run();
  await recordEvent(env, req, { type: 'lead', sid: lead.sid, path: lead.page ? new URL(lead.page, req.url).pathname : '', listing_id: lead.listing_id, station: lead.station, ref: lead.referrer, utm_source: lead.utm_source, utm_medium: lead.utm_medium, utm_campaign: lead.utm_campaign, meta: { kind: lead.kind } });
  ctx.waitUntil(notifyLead(env, lead));
  return wantsJson ? json({ ok: true, id: r.meta?.last_row_id }) : redirect('/thanks');
}

const worker = {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    const path = url.pathname.replace(/\/+$/, '') || '/';
    const base = (env.SITE_URL || url.origin).replace(/\/$/, '');
    await ensureSchema(env);

    // Redirect www → apex for one canonical host
    if (url.hostname.startsWith('www.')) return redirect(`${url.protocol}//${url.hostname.slice(4)}${url.pathname}${url.search}`, 301);

    if (path.startsWith('/admin')) return handleAdmin(req, env, ctx, { url, path, base });
    if (url.hostname.endsWith('.workers.dev')) {
      // test address: keep it out of Google so it never competes with macrossasset.com
      const res = await worker.route(req, env, ctx, url, path, base);
      const out = new Response(res.body, res);
      out.headers.set('x-robots-tag', 'noindex, nofollow');
      return out;
    }
    return worker.route(req, env, ctx, url, path, base);
  },

  async route(req, env, ctx, url, path, base) {

    // ----- API -----
    if (path === '/api/t' && req.method === 'POST') {
      const e = await req.json().catch(() => null);
      if (e && TRACK_TYPES.has(e.type)) ctx.waitUntil(recordEvent(env, req, e));
      return new Response(null, { status: 204 });
    }
    if (path === '/api/lead' && req.method === 'POST') return handleLead(req, env, ctx);
    if (path === '/api/listings.json') {
      const rows = await queryListings(env, Object.fromEntries(url.searchParams), 200);
      return json(rows.map(({ owner_name, owner_contact, owner_note, ...pub }) => ({ ...pub, url: `${base}/condo/${pub.slug}` })), 200, { 'cache-control': 'public, max-age=300' });
    }
    if (path.startsWith('/img/')) {
      const key = decodeURIComponent(path.slice(5));
      const cacheHdr = { 'cache-control': 'public, max-age=31536000, immutable' };
      if (env.IMAGES) {
        const obj = await env.IMAGES.get(key);
        if (obj) return new Response(obj.body, { headers: { 'content-type': obj.httpMetadata?.contentType || 'image/jpeg', ...cacheHdr } });
      }
      const row = await env.DB.prepare('SELECT type, data FROM images WHERE key = ?').bind(key).first();
      if (!row) return new Response('Not found', { status: 404 });
      return new Response(new Uint8Array(row.data), { headers: { 'content-type': row.type || 'image/jpeg', ...cacheHdr } });
    }

    // Station photos (Wikimedia Commons). The first request copies the photo into D1,
    // after that it is always served from our own database + Cloudflare cache.
    const stImg = path.match(/^\/station-img\/([a-z0-9-]+)\.jpg$/);
    if (stImg) {
      const st = stationBySlug(stImg[1]);
      if (!st || !st.photo) return new Response('Not found', { status: 404 });
      const hdr = { 'content-type': 'image/jpeg', 'cache-control': 'public, max-age=2592000' };
      const key = `station/${st.slug}/${st.credit?.file || 'photo'}`;
      const row = await env.DB.prepare('SELECT data FROM images WHERE key = ?').bind(key).first();
      if (row) return new Response(new Uint8Array(row.data), { headers: hdr });
      try {
        const r = await fetch(st.photo, {
          headers: { 'user-agent': `MacrossAssetSite/1.0 (${base})` },
          cf: { cacheTtl: 2592000, cacheEverything: true },
        });
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        const buf = await r.arrayBuffer();
        ctx.waitUntil(env.DB.prepare('INSERT OR REPLACE INTO images (key, type, data, created_at) VALUES (?,?,?,?)').bind(key, 'image/jpeg', buf, nowISO()).run().catch(() => {}));
        return new Response(buf, { headers: hdr });
      } catch {
        return redirect(st.photo, 302);
      }
    }

    const s = await getSettings(env);

    // ----- SEO files -----
    if (path === '/robots.txt') return text(robotsTxt(base));
    if (path === '/sitemap.xml') {
      const { results } = await env.DB.prepare(`SELECT slug, updated_at FROM listings WHERE status IN ${PUBLIC_STATUSES}`).all();
      return text(sitemapXml(base, results), 'application/xml');
    }
    if (path === '/llms.txt') {
      const { results } = await env.DB.prepare(`SELECT * FROM listings WHERE status = 'available' ORDER BY created_at DESC LIMIT 100`).all();
      return text(llmsTxt(base, s, results), 'text/plain');
    }

    // ----- Pages -----
    const cache = { 'cache-control': 'public, max-age=60' };
    if (path === '/') {
      const [featured, counts, totalRow, ov] = await Promise.all([
        // the scrolling "Available now" strip: featured first, then the newest, only rooms with a photo
        env.DB.prepare(`SELECT * FROM listings WHERE status = 'available' AND images IS NOT NULL AND images != '[]' ORDER BY featured DESC, created_at DESC, code ASC LIMIT 40`).all().then((r) => r.results),
        stationCounts(env, 'rent'),
        env.DB.prepare(`SELECT COUNT(*) n FROM listings WHERE status IN ${PUBLIC_STATUSES} AND deal IN ('rent','both')`).first(),
        stationOverview(env),
      ]);
      const saleCounts = await stationCounts(env, 'sale');
      const page = P.homePage({ s, base, featured, counts, total: totalRow?.n || 0, all: ov.all, photos: ov.photos });
      return html(page.replace('data-linemap>', `data-linemap data-counts='${JSON.stringify({ rent: counts, sale: saleCounts })}'>`), 200, cache);
    }
    if (path === '/condos' || path === '/rent' || path === '/buy') {
      const q = Object.fromEntries(url.searchParams);
      q.deal = path === '/buy' ? 'sale' : path === '/rent' ? 'rent' : q.deal === 'sale' ? 'sale' : 'rent';
      const listings = await queryListings(env, q, 90);
      return html(P.listingsPage({ s, base, listings, q, path: path + url.search }), 200, cache);
    }
    let m;
    if ((m = path.match(/^\/condo\/([\w-]+)$/))) {
      const l = await env.DB.prepare(`SELECT * FROM listings WHERE slug = ? OR lower(code) = lower(?)`).bind(m[1], m[1]).first();
      if (!l || l.status === 'hidden') return html(P.notFoundPage({ s, base, path }), 404);
      if (l.slug !== m[1]) return redirect(`/condo/${l.slug}`, 301);
      const { results: similar } = await env.DB.prepare(`SELECT * FROM listings WHERE station = ? AND id != ? AND status IN ${PUBLIC_STATUSES} ORDER BY created_at DESC LIMIT 3`).bind(l.station, l.id).all();
      return html(P.listingPage({ s, base, l, similar }), 200, cache);
    }
    if ((m = path.match(/^\/area\/([\w-]+)$/))) {
      const st = stationBySlug(m[1]);
      if (!st) return html(P.notFoundPage({ s, base, path }), 404);
      const [area, rent, sale] = await Promise.all([
        env.DB.prepare('SELECT * FROM areas WHERE slug = ?').bind(st.slug).first(),
        queryListings(env, { station: st.slug, deal: 'rent' }, 24),
        queryListings(env, { station: st.slug, deal: 'sale' }, 24),
      ]);
      const rp = rent.map((x) => x.rent_price).filter(Boolean);
      const sp = sale.map((x) => x.sale_price).filter(Boolean);
      const stats = {
        rentCount: rent.length, saleCount: sale.length,
        rentMin: rp.length ? Math.min(...rp) : 0, rentMax: rp.length ? Math.max(...rp) : 0,
        saleMin: sp.length ? Math.min(...sp) : 0, saleMax: sp.length ? Math.max(...sp) : 0,
        updated: new Date().toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }),
      };
      const cover = st.img ? null : [...rent, ...sale].map((x) => { try { return JSON.parse(x.images || '[]')[0]; } catch { return null; } }).find(Boolean);
      return html(P.areaPage({ s, base, st: cover ? { ...st, img: cover } : st, area, rent, sale, stats }), 200, cache);
    }
    if (path === '/areas') {
      const ov = await stationOverview(env);
      return html(P.areasPage({ s, base, counts: ov.all, photos: ov.photos }), 200, cache);
    }
    if (path === '/list-your-condo' || path === '/owners') return html(P.ownersPage({ s, base }), 200, cache);
    if (path === '/faq') return html(P.faqPage({ s, base }), 200, cache);
    if (path === '/about') return html(P.aboutPage({ s, base }), 200, cache);
    if (path === '/contact') return html(P.contactPage({ s, base }), 200, cache);
    if (path === '/privacy') return html(P.privacyPage({ s, base }), 200, cache);
    if (path === '/thanks') return html(P.thanksPage({ s, base }));

    return html(P.notFoundPage({ s, base, path }), 404);
  },
};

export default worker;
