// Admin: login, listings CRUD, leads, areas, settings, dashboard (Thai UI)
import { esc, html, json, redirect, text, isAdmin, makeSession, safeEqual, getSettings, fmtTHB, slugify, parseImages, nowISO, waLink, lineLink, bedLabel } from './lib.js';
import { STATIONS, LINES, stationBySlug, DEFAULT_SETTINGS } from './data.js';
import { parseCSV, rowsToListings, importListings } from './importer.js';

const bangkokDay = (d = new Date()) => new Date(d.getTime() + 7 * 3600e3).toISOString().slice(0, 10);
const daysAgo = (n) => bangkokDay(new Date(Date.now() - n * 864e5));

const STATUS_TH = { available: 'ว่าง', reserved: 'ติดจอง', rented: 'ปล่อยเช่าแล้ว', sold: 'ขายแล้ว', hidden: 'ซ่อน/ร่าง' };
const LEAD_STATUS = [['new', 'ใหม่'], ['contacted', 'ติดต่อแล้ว'], ['viewing', 'นัดชมห้อง'], ['negotiating', 'ต่อรอง'], ['won', 'ปิดดีล'], ['lost', 'ไม่สำเร็จ']];
const LEAD_KIND = { tenant: 'ผู้เช่า', buyer: 'ผู้ซื้อ', owner: 'เจ้าของห้อง', general: 'ทั่วไป' };
const DEAL_TH = { rent: 'เช่า', sale: 'ขาย', both: 'เช่า/ขาย' };

function shell({ title, active, body, flash }) {
  const nav = [
    ['/admin', 'ภาพรวม', 'dash'],
    ['/admin/listings', 'ลิสติ้ง', 'listings'],
    ['/admin/leads', 'ลีด', 'leads'],
    ['/admin/import', 'นำเข้าจากชีต', 'import'],
    ['/admin/areas', 'หน้าย่าน (Area)', 'areas'],
    ['/admin/settings', 'ตั้งค่า & SEO', 'settings'],
  ];
  return `<!doctype html><html lang="th"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)} · Macross Admin</title><meta name="robots" content="noindex,nofollow">
<link rel="icon" href="/assets/brand/favicon.png"><link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Thai:wght@400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/assets/admin.css?v=2"><script src="/assets/admin.js?v=1" defer></script></head>
<body><div class="a-app">
<aside class="a-side"><a class="a-brand" href="/admin"><img src="/assets/brand/logo-header.png" alt="Macross Asset"><span>Admin</span></a>
<nav>${nav.map(([h, t, k]) => `<a href="${h}"${active === k ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</nav>
<div class="a-side-foot"><a href="/" target="_blank">เปิดหน้าเว็บ ↗</a><a href="/admin/logout">ออกจากระบบ</a></div></aside>
<main class="a-main">${flash ? `<div class="a-flash">${esc(flash)}</div>` : ''}${body}</main></div></body></html>`;
}

function loginPage(err) {
  return `<!doctype html><html lang="th"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>เข้าสู่ระบบ · Macross Admin</title><meta name="robots" content="noindex">
<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Thai:wght@400;600;700&display=swap" rel="stylesheet"><link rel="stylesheet" href="/assets/admin.css?v=2"></head>
<body class="a-login"><form method="post" action="/admin/login" class="a-card a-login-card"><h1>Macross Admin</h1>
${err ? `<p class="a-err">${esc(err)}</p>` : ''}<label>รหัสผ่าน<input type="password" name="password" required autofocus autocomplete="current-password"></label>
<button class="a-btn a-btn-primary" type="submit">เข้าสู่ระบบ</button></form></body></html>`;
}

// ------------------------------------------------------------------ dashboard
function pct(a, b) {
  if (!b) return a ? '<span class="d-up">ใหม่</span>' : '<span class="d-flat">–</span>';
  const p = Math.round(((a - b) / b) * 100);
  return `<span class="${p > 0 ? 'd-up' : p < 0 ? 'd-down' : 'd-flat'}">${p > 0 ? '▲' : p < 0 ? '▼' : ''} ${Math.abs(p)}%</span>`;
}

function barChart(series, { label, unit }) {
  const W = 720, H = 200, pad = { l: 34, r: 8, t: 12, b: 26 };
  const max = Math.max(1, ...series.map((d) => d.v));
  const nice = max <= 5 ? 5 : Math.ceil(max / 5) * 5;
  const bw = (W - pad.l - pad.r) / series.length;
  const y = (v) => pad.t + (H - pad.t - pad.b) * (1 - v / nice);
  const grid = [0, nice / 2, nice].map((g) => `<line x1="${pad.l}" x2="${W - pad.r}" y1="${y(g)}" y2="${y(g)}" class="c-grid"/><text x="${pad.l - 6}" y="${y(g) + 4}" text-anchor="end" class="c-ax">${g}</text>`).join('');
  const every = Math.ceil(series.length / 8);
  const bars = series.map((d, i) => {
    const x = pad.l + i * bw;
    const w = Math.max(2, bw * 0.62);
    const h = y(0) - y(d.v);
    const r = Math.min(4, w / 2, h);
    const bx = x + (bw - w) / 2, by = y(d.v);
    const path = d.v ? `M${bx},${y(0)} V${by + r} Q${bx},${by} ${bx + r},${by} H${bx + w - r} Q${bx + w},${by} ${bx + w},${by + r} V${y(0)} Z` : '';
    const lbl = d.d.slice(8, 10) + '/' + d.d.slice(5, 7);
    return `<g class="c-bar" data-tip="${lbl}: ${d.v} ${esc(unit)}"><rect x="${x}" y="${pad.t}" width="${bw}" height="${H - pad.t - pad.b}" class="c-hit"/>${path ? `<path d="${path}" class="c-mark"/>` : ''}${i % every === 0 ? `<text x="${x + bw / 2}" y="${H - 8}" text-anchor="middle" class="c-ax">${lbl}</text>` : ''}</g>`;
  }).join('');
  return `<figure class="chart"><figcaption>${esc(label)}</figcaption><div class="c-wrap"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}">${grid}${bars}</svg><div class="c-tip" hidden></div></div>
<details class="c-table"><summary>ดูเป็นตาราง</summary><table><tr><th>วันที่</th><th>${esc(unit)}</th></tr>${series.map((d) => `<tr><td>${d.d}</td><td>${d.v}</td></tr>`).join('')}</table></details></figure>`;
}

function hbars(rows, { name, value, extra }) {
  if (!rows.length) return '<p class="a-muted">ยังไม่มีข้อมูลในช่วงนี้</p>';
  const max = Math.max(1, ...rows.map((r) => r[value]));
  return `<table class="hb">${rows.map((r) => `<tr><th>${r[name]}</th><td class="hb-bar"><span style="width:${(r[value] / max) * 100}%"></span></td><td class="num">${r[value]}</td>${extra ? `<td class="num a-muted">${extra(r)}</td>` : ''}</tr>`).join('')}</table>`;
}

async function dashboard(env, url) {
  const days = [7, 30, 90].includes(Number(url.searchParams.get('days'))) ? Number(url.searchParams.get('days')) : 30;
  const from = daysAgo(days - 1), prevFrom = daysAgo(days * 2 - 1), prevTo = daysAgo(days);
  const DB = env.DB;
  const kpi = (f, t) => DB.prepare(`SELECT COUNT(DISTINCT CASE WHEN type='page_view' THEN sid END) sessions, SUM(type='page_view') pv, SUM(type='listing_view') lv, SUM(type LIKE 'click_%') contacts FROM events WHERE day BETWEEN ? AND ?`).bind(f, t).first();
  const leadsN = (f, t) => DB.prepare(`SELECT COUNT(*) n FROM leads WHERE date(created_at,'+7 hours') BETWEEN ? AND ?`).bind(f, t).first();
  const today = bangkokDay();
  const [cur, prev, lc, lp, daily, topL, sources, channels, stations, countries, devices, pipeline, inventory, recent, s, samples] = await Promise.all([
    kpi(from, today), kpi(prevFrom, prevTo), leadsN(from, today), leadsN(prevFrom, prevTo),
    DB.prepare(`SELECT day, COUNT(DISTINCT CASE WHEN type='page_view' THEN sid END) sessions, SUM(type LIKE 'click_%') + SUM(type='lead') actions FROM events WHERE day >= ? GROUP BY day`).bind(from).all(),
    DB.prepare(`SELECT l.id, l.code, l.title, l.slug, SUM(e.type='listing_view') views, SUM(e.type LIKE 'click_%') contacts, SUM(e.type='lead') leads FROM events e JOIN listings l ON l.id = e.listing_id WHERE e.day >= ? GROUP BY l.id ORDER BY views DESC, contacts DESC LIMIT 8`).bind(from).all(),
    DB.prepare(`SELECT source, COUNT(DISTINCT sid) sessions, SUM(type LIKE 'click_%') + SUM(type='lead') actions FROM events WHERE day >= ? AND source != 'internal' GROUP BY source ORDER BY sessions DESC LIMIT 8`).bind(from).all(),
    DB.prepare(`SELECT type, COUNT(*) n FROM events WHERE day >= ? AND (type LIKE 'click_%' OR type = 'lead') GROUP BY type ORDER BY n DESC`).bind(from).all(),
    DB.prepare(`SELECT station, COUNT(*) n FROM events WHERE day >= ? AND type IN ('search','listing_view') AND station IS NOT NULL AND station != '' GROUP BY station ORDER BY n DESC LIMIT 10`).bind(from).all(),
    DB.prepare(`SELECT COALESCE(country,'?') country, COUNT(DISTINCT sid) n FROM events WHERE day >= ? AND type='page_view' GROUP BY country ORDER BY n DESC LIMIT 8`).bind(from).all(),
    DB.prepare(`SELECT device, COUNT(DISTINCT sid) n FROM events WHERE day >= ? AND type='page_view' GROUP BY device ORDER BY n DESC`).bind(from).all(),
    DB.prepare(`SELECT status, COUNT(*) n FROM leads GROUP BY status`).all(),
    DB.prepare(`SELECT deal, status, COUNT(*) n FROM listings GROUP BY deal, status`).all(),
    DB.prepare(`SELECT * FROM leads ORDER BY created_at DESC LIMIT 6`).all(),
    getSettings(env),
    DB.prepare(`SELECT COUNT(*) n FROM listings WHERE is_sample = 1`).first(),
  ]);
  // fill missing days
  const map = Object.fromEntries(daily.results.map((r) => [r.day, r]));
  const series = [];
  for (let i = days - 1; i >= 0; i--) { const d = daysAgo(i); series.push({ d, s: map[d]?.sessions || 0, a: map[d]?.actions || 0 }); }
  const sessions = cur?.sessions || 0, contacts = cur?.contacts || 0, leads = lc?.n || 0;
  const conv = sessions ? (((contacts + leads) / sessions) * 100).toFixed(1) : '0.0';
  const prevConv = prev?.sessions ? (((prev.contacts || 0) + (lp?.n || 0)) / prev.sessions) * 100 : 0;
  const inv = { rentAvail: 0, saleAvail: 0, reserved: 0, closed: 0, total: 0 };
  inventory.results.forEach((r) => {
    inv.total += r.n;
    if (r.status === 'available' && (r.deal === 'rent' || r.deal === 'both')) inv.rentAvail += r.n;
    if (r.status === 'available' && (r.deal === 'sale' || r.deal === 'both')) inv.saleAvail += r.n;
    if (r.status === 'reserved') inv.reserved += r.n;
    if (r.status === 'rented' || r.status === 'sold') inv.closed += r.n;
  });
  const pipe = Object.fromEntries(pipeline.results.map((r) => [r.status, r.n]));
  const CH = { click_whatsapp: 'WhatsApp', click_line: 'LINE', click_phone: 'โทร', click_email: 'อีเมล', lead: 'ฟอร์มเว็บไซต์' };

  // setup checklist (Local SEO / pixels / content)
  const todo = [];
  if (samples?.n) todo.push([`ลบลิสติ้งตัวอย่าง ${samples.n} รายการ แล้วเพิ่มห้องจริง`, '/admin/listings']);
  if (!s.address_street) todo.push(['ใส่ที่อยู่ธุรกิจ (NAP) ให้ตรงกับ Google Business Profile', '/admin/settings#local']);
  if (!s.geo_lat) todo.push(['ใส่พิกัด lat/lng ของสำนักงาน', '/admin/settings#local']);
  if (!s.gbp_url) todo.push(['สร้าง/ใส่ลิงก์ Google Business Profile', '/admin/settings#local']);
  if (!s.meta_pixel_id) todo.push(['ใส่ Meta Pixel ID', '/admin/settings#pixel']);
  if (!s.ga4_id) todo.push(['ใส่ Google Analytics 4 Measurement ID', '/admin/settings#pixel']);
  if (!s.tiktok_pixel_id) todo.push(['ใส่ TikTok Pixel ID', '/admin/settings#pixel']);
  if (!s.google_site_verification) todo.push(['ยืนยันเว็บใน Google Search Console แล้วส่ง sitemap.xml', '/admin/settings#pixel']);
  if ((s.faq_list || []).some((f) => /^\[/.test(f.a))) todo.push(['เติมคำตอบ FAQ ที่ยังเป็น [ช่องว่าง] (เช่น นโยบายค่าธรรมเนียม)', '/admin/settings#faq']);
  if (/^\[/.test(s.owner_terms || '')) todo.push(['เติมเงื่อนไขค่าธรรมเนียมสำหรับเจ้าของห้อง', '/admin/settings#biz']);
  if (!s.email) todo.push(['ใส่อีเมลติดต่อ', '/admin/settings#contact']);

  const range = [7, 30, 90].map((d) => `<a href="?days=${d}"${d === days ? ' aria-current="page"' : ''}>${d} วัน</a>`).join('');
  const body = `
<header class="a-head"><h1>ภาพรวม</h1><nav class="a-seg" aria-label="ช่วงเวลา">${range}</nav></header>
<section class="kpis">
  <div class="kpi"><span>ผู้เข้าชม (session)</span><b>${sessions}</b>${pct(sessions, prev?.sessions || 0)}</div>
  <div class="kpi"><span>เปิดดูลิสติ้ง</span><b>${cur?.lv || 0}</b>${pct(cur?.lv || 0, prev?.lv || 0)}</div>
  <div class="kpi"><span>กดติดต่อ (WA/LINE/โทร)</span><b>${contacts}</b>${pct(contacts, prev?.contacts || 0)}</div>
  <div class="kpi"><span>ลีดจากฟอร์ม</span><b>${leads}</b>${pct(leads, lp?.n || 0)}</div>
  <div class="kpi"><span>อัตราการติดต่อ</span><b>${conv}%</b>${pct(Number(conv), prevConv)}</div>
</section>
<p class="a-muted small">เทียบกับ ${days} วันก่อนหน้า · นับเฉพาะคนจริง (กรองบอทออก) · session = การเข้าเว็บ 1 ครั้งต่อแท็บเบราว์เซอร์</p>
<section class="a-grid2">
  <div class="a-card">${barChart(series.map((x) => ({ d: x.d, v: x.s })), { label: 'ผู้เข้าชมรายวัน', unit: 'session' })}</div>
  <div class="a-card">${barChart(series.map((x) => ({ d: x.d, v: x.a })), { label: 'การติดต่อรายวัน (คลิก + ฟอร์ม)', unit: 'ครั้ง' })}</div>
</section>
<section class="a-grid3">
  <div class="a-card"><h2>ช่องทางที่ลูกค้าติดต่อ</h2>${hbars(channels.results.map((r) => ({ name: CH[r.type] || r.type, n: r.n })), { name: 'name', value: 'n' })}</div>
  <div class="a-card"><h2>แหล่งที่มาของผู้เข้าชม</h2>${hbars(sources.results.map((r) => ({ ...r, source: esc(r.source) })), { name: 'source', value: 'sessions', extra: (r) => `${r.actions || 0} ติดต่อ` })}</div>
  <div class="a-card"><h2>สถานีที่คนสนใจ</h2>${hbars(stations.results.map((r) => ({ name: esc(stationBySlug(r.station)?.name || r.station), n: r.n })), { name: 'name', value: 'n' })}</div>
</section>
<section class="a-grid2">
  <div class="a-card"><h2>ลิสติ้งยอดนิยม</h2>${topL.results.length ? `<table class="a-table"><thead><tr><th>รหัส</th><th>ห้อง</th><th class="num">ดู</th><th class="num">ติดต่อ</th><th class="num">ลีด</th></tr></thead><tbody>${topL.results.map((r) => `<tr><td><a href="/admin/listings/${r.id}">${esc(r.code)}</a></td><td class="ellipsis">${esc(r.title)}</td><td class="num">${r.views}</td><td class="num">${r.contacts}</td><td class="num">${r.leads}</td></tr>`).join('')}</tbody></table>` : '<p class="a-muted">ยังไม่มีคนเปิดดูลิสติ้งในช่วงนี้</p>'}</div>
  <div class="a-card"><h2>ลีดล่าสุด</h2>${recent.results.length ? `<table class="a-table"><tbody>${recent.results.map((l) => `<tr><td>${esc(l.name)}<div class="a-muted small">${LEAD_KIND[l.kind] || ''}${l.listing_code ? ' · ' + esc(l.listing_code) : ''}</div></td><td class="small">${esc(l.phone || '')}</td><td><span class="pill pill-${l.status}">${LEAD_STATUS.find((x) => x[0] === l.status)?.[1] || l.status}</span></td><td class="small a-muted">${new Date(l.created_at).toLocaleDateString('th-TH', { timeZone: 'Asia/Bangkok', day: 'numeric', month: 'short' })}</td></tr>`).join('')}</tbody></table><p><a href="/admin/leads">ดูลีดทั้งหมด</a></p>` : '<p class="a-muted">ยังไม่มีลีด ลองแชร์ลิงก์ลิสติ้งในกลุ่ม Facebook หรือยิงโฆษณาเล็กๆ</p>'}</div>
</section>
<section class="a-grid3">
  <div class="a-card"><h2>สถานะลีด (ทั้งหมด)</h2>${hbars(LEAD_STATUS.map(([k, t]) => ({ name: t, n: pipe[k] || 0 })), { name: 'name', value: 'n' })}</div>
  <div class="a-card"><h2>สต็อกห้อง</h2><table class="a-table"><tr><td>ว่าง ให้เช่า</td><td class="num">${inv.rentAvail}</td></tr><tr><td>ว่าง ขาย</td><td class="num">${inv.saleAvail}</td></tr><tr><td>ติดจอง</td><td class="num">${inv.reserved}</td></tr><tr><td>ปล่อยเช่า/ขายแล้ว</td><td class="num">${inv.closed}</td></tr><tr><td><b>ทั้งหมด</b></td><td class="num"><b>${inv.total}</b></td></tr></table></div>
  <div class="a-card"><h2>ประเทศ & อุปกรณ์</h2>${hbars(countries.results.map((r) => ({ name: esc(r.country), n: r.n })), { name: 'name', value: 'n' })}<div class="a-muted small" style="margin-top:10px">${devices.results.map((d) => `${esc(d.device)} ${d.n}`).join(' · ') || ''}</div></div>
</section>
${todo.length ? `<section class="a-card a-todo"><h2>เช็กลิสต์ SEO / Pixel ที่ยังไม่ครบ (${todo.length})</h2><ul>${todo.map(([t, h]) => `<li><a href="${h}">${esc(t)}</a></li>`).join('')}</ul></section>` : ''}`;
  return shell({ title: 'ภาพรวม', active: 'dash', body });
}

// ------------------------------------------------------------------ listings
async function listingsIndex(env, url, flash) {
  const st = url.searchParams.get('status') || '';
  const q = (url.searchParams.get('q') || '').trim().slice(0, 80);
  const w = [], a = [];
  if (st) { w.push('l.status = ?'); a.push(st); }
  if (q) {
    // station names (English / Thai) typed in the box also match their slug
    const stHits = STATIONS.filter((x) => x.name.toLowerCase().includes(q.toLowerCase()) || x.th.includes(q)).map((x) => x.slug);
    const cols = ['l.code', 'l.title', 'l.project', 'l.station', 'l.floor', 'l.features', 'l.description', 'l.owner_name', 'l.owner_contact', 'l.owner_note', 'l.available_from', 'CAST(l.rent_price AS TEXT)', 'CAST(l.sale_price AS TEXT)'];
    w.push(`(${cols.map((c) => `${c} LIKE ?`).join(' OR ')}${stHits.length ? ` OR l.station IN (${stHits.map(() => '?').join(',')})` : ''})`);
    const like = `%${q.replace(/,/g, '')}%`;
    a.push(...cols.map(() => like), ...stHits);
  }
  const where = w.length ? `WHERE ${w.join(' AND ')}` : '';
  const { results } = await env.DB.prepare(`SELECT l.*, (SELECT COUNT(*) FROM events e WHERE e.listing_id = l.id AND e.type='listing_view' AND e.day >= ?) views, (SELECT COUNT(*) FROM leads d WHERE d.listing_id = l.id) leads FROM listings l ${where} ORDER BY CASE WHEN l.code LIKE 'MA%' THEN 0 ELSE 1 END, CAST(substr(l.code, 3) AS INTEGER) ASC, l.code ASC`).bind(daysAgo(29), ...a).all();
  const samples = results.filter((r) => r.is_sample).length;
  const body = `
<header class="a-head"><h1>ลิสติ้ง <small>${results.length}</small></h1><a class="a-btn a-btn-primary" href="/admin/listings/new">+ เพิ่มลิสติ้ง</a></header>
${samples ? `<form method="post" action="/admin/listings/delete-samples" class="a-note" data-confirm="ลบลิสติ้งตัวอย่างทั้งหมด ${samples} รายการ?">มีลิสติ้งตัวอย่าง ${samples} รายการที่ยังแสดงบนเว็บ <button class="a-btn a-btn-danger-ghost">ลบตัวอย่างทั้งหมด</button></form>` : ''}
<form class="a-search" method="get" action="/admin/listings" role="search">
  ${st ? `<input type="hidden" name="status" value="${esc(st)}">` : ''}
  <input type="search" name="q" value="${esc(q)}" placeholder="ค้นหา: รหัส (MA012) ชื่อโครงการ สถานี ราคา ชื่อ/เบอร์เจ้าของ โน้ต…" data-live-search autocomplete="off">
  <button class="a-btn a-btn-primary">ค้นหา</button>${q ? `<a class="a-btn" href="/admin/listings${st ? `?status=${esc(st)}` : ''}">ล้าง</a>` : ''}
  <span class="a-muted small" data-live-count>${q ? `พบ ${results.length} รายการ` : 'เรียงตามรหัส MA001 → ล่าสุด'}</span>
</form>
<nav class="a-seg">${[['', 'ทั้งหมด'], ...Object.entries(STATUS_TH)].map(([k, t]) => `<a href="?status=${k}${q ? `&amp;q=${encodeURIComponent(q)}` : ''}"${k === st ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</nav>
<div class="a-card a-flush"><table class="a-table a-list">
<thead><tr><th></th><th>รหัส</th><th>ห้อง</th><th>ประเภท</th><th>ราคา</th><th>สถานี</th><th>สถานะ</th><th class="num">ดู 30 วัน</th><th class="num">ลีด</th><th></th></tr></thead><tbody>
${results.map((l) => {
  const img = parseImages(l.images)[0];
  const sst = stationBySlug(l.station);
  const hay = [l.code, l.title, l.project, sst?.name, sst?.th, l.floor, l.owner_name, l.owner_contact, l.owner_note, l.features, l.rent_price, l.sale_price].filter(Boolean).join(' ').toLowerCase();
  return `<tr data-hay="${esc(hay)}">
  <td><a href="/admin/listings/${l.id}/cover" title="เลือกรูปปก">${img ? `<img class="thumb" src="${esc(img)}" alt="">` : '<span class="thumb thumb-empty"></span>'}</a></td>
  <td><b>${esc(l.code)}</b>${l.featured ? '<div class="small">★ แนะนำ</div>' : ''}${l.is_sample ? '<div class="small a-warn">ตัวอย่าง</div>' : ''}</td>
  <td><a href="/admin/listings/${l.id}">${esc(l.title)}</a><div class="small a-muted">${bedLabel(l.bedrooms)}${l.size_sqm ? ` · ${l.size_sqm} ตร.ม.` : ''}${l.owner_name ? ` · เจ้าของ: ${esc(l.owner_name)}` : ''}</div></td>
  <td>${DEAL_TH[l.deal]}</td>
  <td class="small">${l.rent_price ? `฿${fmtTHB(l.rent_price)}/ด.` : ''}${l.rent_short_price ? `<br>฿${fmtTHB(l.rent_short_price)}/ด. (${l.rent_short_months || 6} ด.)` : ''}${l.rent_price && l.sale_price ? '<br>' : ''}${l.sale_price ? `฿${fmtTHB(l.sale_price)}` : ''}${!l.rent_price && !l.sale_price ? '<span class="a-warn">ยังไม่ใส่ราคา</span>' : ''}</td>
  <td class="small">${sst ? `${LINES[sst.line].short} ${esc(sst.name)}` : ''}</td>
  <td><span class="pill pill-${l.status}">${STATUS_TH[l.status] || l.status}</span></td>
  <td class="num">${l.views}</td><td class="num">${l.leads}</td>
  <td class="row-actions"><a href="/condo/${esc(l.slug)}" target="_blank">ดู</a><a href="/admin/listings/${l.id}">แก้ไข</a><a href="/admin/listings/${l.id}/cover">รูปปก</a><form method="post" action="/admin/listings/${l.id}/featured" class="inline"><button class="a-link" title="แสดงก่อนในแถบห้องว่างหน้าแรก">${l.featured ? '★ เอาออกจากหน้าแรก' : '☆ ขึ้นหน้าแรก'}</button></form></td></tr>`;
}).join('') || '<tr><td colspan="10" class="a-muted">ยังไม่มีลิสติ้ง กด “เพิ่มลิสติ้ง” เพื่อเริ่ม</td></tr>'}
</tbody></table></div>`;
  return shell({ title: 'ลิสติ้ง', active: 'listings', body, flash });
}

async function nextCode(env) {
  const r = await env.DB.prepare(`SELECT code FROM listings WHERE code LIKE 'MA%' ORDER BY CAST(substr(code,3) AS INTEGER) DESC LIMIT 1`).first();
  const n = r ? parseInt(r.code.slice(2), 10) + 1 : 1;
  return 'MA' + String(n).padStart(3, '0');
}

function listingForm(l, code) {
  const v = (k) => esc(l?.[k] ?? '');
  const sel = (a, b) => (String(a ?? '') === String(b) ? ' selected' : '');
  const imgs = parseImages(l?.images);
  return `
<header class="a-head"><h1>${l ? `แก้ไข ${esc(l.code)}` : `เพิ่มลิสติ้งใหม่ <small>${esc(code)}</small>`}</h1>${l ? `<a class="a-btn" href="/condo/${esc(l.slug)}" target="_blank">ดูบนเว็บ ↗</a>` : ''}</header>
<form method="post" action="/admin/listings/save" class="a-form" id="listing-form">
<input type="hidden" name="id" value="${v('id')}">
<div class="a-grid-form">
<section class="a-card">
  <h2>ข้อมูลที่แสดงบนเว็บ (ภาษาอังกฤษ)</h2>
  <label>หัวข้อ (Title) <span class="a-muted small">ใส่ชื่อโครงการอย่างเดียว</span><input name="title" required value="${v('title')}" placeholder="Noble Form Thonglor"></label>
  <label>ชื่อโครงการ (Project)<input name="project" value="${v('project')}" placeholder="ชื่อคอนโด"></label>
  <div class="a-row3">
    <label>ประเภท<select name="deal"><option value="rent"${sel(l?.deal, 'rent')}>เช่า</option><option value="sale"${sel(l?.deal, 'sale')}>ขาย</option><option value="both"${sel(l?.deal, 'both')}>เช่าและขาย</option></select></label>
    <label>ค่าเช่า/เดือน (บาท)<input name="rent_price" inputmode="numeric" value="${v('rent_price')}"></label>
    <label>ราคาขาย (บาท)<input name="sale_price" inputmode="numeric" value="${v('sale_price')}"></label>
  </div>
  <div class="a-row3">
    <label>ค่าเช่าระยะสั้น/เดือน (บาท)<input name="rent_short_price" inputmode="numeric" value="${v('rent_short_price')}" placeholder="เว้นว่างถ้าไม่มี"></label>
    <label>สัญญาระยะสั้น (เดือน)<input name="rent_short_months" inputmode="numeric" value="${v('rent_short_months')}" placeholder="6"></label>
    <p class="a-muted small a-hint">ค่าเช่า/เดือนช่องบน = สัญญาระยะยาว (ปกติ 12 เดือน) เว็บจะแสดงทั้งสองราคาเมื่อกรอกครบ</p>
  </div>
  <div class="a-row3">
    <label>สถานีใกล้สุด<select name="station" required><option value="">เลือก</option>${STATIONS.map((s) => `<option value="${s.slug}"${sel(l?.station, s.slug)}>${LINES[s.line].short} ${esc(s.name)}</option>`).join('')}</select></label>
    <label>เดินถึงสถานี (นาที)<input name="walk_min" inputmode="numeric" value="${v('walk_min')}"></label>
    <label>ชั้น<input name="floor" value="${v('floor')}"></label>
  </div>
  <div class="a-row4">
    <label>ห้องนอน<select name="bedrooms"><option value=""${l && l.bedrooms == null ? ' selected' : ''}>ไม่ระบุ</option>${[0, 1, 2, 3, 4].map((b) => `<option value="${b}"${l && l.bedrooms == null ? '' : sel(l?.bedrooms ?? 1, b)}>${b === 0 ? 'Studio' : b}</option>`).join('')}</select></label>
    <label>ห้องน้ำ<input name="bathrooms" inputmode="numeric" value="${v('bathrooms')}"></label>
    <label>ขนาด (ตร.ม.)<input name="size_sqm" inputmode="decimal" value="${v('size_sqm')}"></label>
    <label>เฟอร์นิเจอร์<select name="furnished">${['Fully furnished', 'Partly furnished', 'Unfurnished'].map((f) => `<option${sel(l?.furnished || 'Fully furnished', f)}>${f}</option>`).join('')}</select></label>
  </div>
  <label class="a-check"><input type="checkbox" name="pets" value="1"${l?.pets ? ' checked' : ''}> เลี้ยงสัตว์ได้ (Pet friendly)</label>
  <label>สิ่งอำนวยความสะดวก (คั่นด้วย ,)<input name="features" value="${v('features')}" placeholder="Pool, Gym, Washing machine, Bathtub, City view"></label>
  <label>รายละเอียด (Description)<textarea name="description" rows="7" placeholder="เขียนเป็นภาษาอังกฤษ เว้นบรรทัดเพื่อขึ้นย่อหน้าใหม่">${v('description')}</textarea></label>
</section>
<section class="a-card">
  <h2>รูปภาพ</h2>
  <p class="a-muted small">รูปแรกคือรูปปก · กดที่รูปด้านล่างเพื่อตั้งเป็นปก ลูกศรเพื่อเลื่อนลำดับ × เพื่อเอาออก แล้วกดบันทึก</p>
  <div class="a-upload"><input type="file" id="upload" accept="image/*" multiple><span class="a-muted small" id="upload-msg"></span></div>
  <textarea name="images" rows="6" id="images-field" placeholder="https://…">${esc(imgs.join('\n'))}</textarea>
  <div class="thumbs thumbs-pick" id="thumbs"></div>
  <h2>แผนที่</h2>
  <label>คำค้นใน Google Maps<input name="map_query" value="${v('map_query')}" placeholder="ชื่อคอนโด Bangkok"></label>
  <div class="a-row2"><label>Latitude<input name="lat" value="${v('lat')}"></label><label>Longitude<input name="lng" value="${v('lng')}"></label></div>
  <h2>สถานะ</h2>
  <div class="a-row2">
    <label>สถานะ<select name="status">${Object.entries(STATUS_TH).map(([k, t]) => `<option value="${k}"${sel(l?.status || 'available', k)}>${t}</option>`).join('')}</select></label>
    <label class="a-check a-check-pad"><input type="checkbox" name="featured" value="1"${l?.featured ? ' checked' : ''}> แสดงในหน้าแรก (แนะนำ)</label>
  </div>
  <label>วันที่ว่าง (Availability)<input name="available_from" value="${v('available_from')}" placeholder="Now / Available soon / 2027-01-15" list="avail-opts"><datalist id="avail-opts"><option value="Now"><option value="Available soon"></datalist></label>
  <h2>ข้อมูลเจ้าของ <span class="a-muted small">(ไม่แสดงบนเว็บ)</span></h2>
  <div class="a-row2"><label>ชื่อเจ้าของ<input name="owner_name" value="${v('owner_name')}"></label><label>เบอร์/LINE เจ้าของ<input name="owner_contact" value="${v('owner_contact')}"></label></div>
  <label>โน้ต (ที่มา เช่น Livinginsider / FB, เงื่อนไข, คอมมิชชั่น)<textarea name="owner_note" rows="3">${v('owner_note')}</textarea></label>
</section>
</div>
<div class="a-actions"><button class="a-btn a-btn-primary" type="submit">บันทึก</button><a class="a-btn" href="/admin/listings">ยกเลิก</a></div>
</form>
${l ? `<form method="post" action="/admin/listings/${l.id}/delete" data-confirm="ลบ ${esc(l.code)} ถาวร? (ถ้าแค่ปล่อยเช่าแล้ว แนะนำเปลี่ยนสถานะแทน)" class="a-danger-zone"><button class="a-btn a-btn-danger-ghost">ลบลิสติ้งนี้</button></form>` : ''}`;
}

async function saveListing(req, env) {
  const f = Object.fromEntries(await req.formData());
  const num = (v) => { const n = parseFloat(String(v || '').replace(/[^\d.]/g, '')); return isNaN(n) ? null : n; };
  const int = (v) => { const n = num(v); return n == null ? null : Math.round(n); };
  const imgs = String(f.images || '').split(/\n/).map((x) => x.trim()).filter((x) => /^(https?:\/\/|\/)/.test(x));
  const t = nowISO();
  const data = {
    title: String(f.title || '').trim().slice(0, 140), project: String(f.project || '').trim() || null,
    deal: ['rent', 'sale', 'both'].includes(f.deal) ? f.deal : 'rent',
    rent_price: int(f.rent_price), rent_short_price: int(f.rent_short_price), rent_short_months: int(f.rent_short_months) || (int(f.rent_short_price) ? 6 : null), sale_price: int(f.sale_price), station: stationBySlug(f.station) ? f.station : null,
    walk_min: int(f.walk_min), bedrooms: f.bedrooms === '' ? null : int(f.bedrooms) ?? 1, bathrooms: int(f.bathrooms), size_sqm: num(f.size_sqm),
    floor: String(f.floor || '').trim() || null, furnished: f.furnished || null, pets: f.pets ? 1 : 0,
    features: String(f.features || '').trim() || null, description: String(f.description || '').trim() || null,
    images: JSON.stringify(imgs), map_query: String(f.map_query || '').trim() || null, lat: num(f.lat), lng: num(f.lng),
    owner_name: String(f.owner_name || '').trim() || null, owner_contact: String(f.owner_contact || '').trim() || null, owner_note: String(f.owner_note || '').trim() || null,
    available_from: String(f.available_from || '').trim().slice(0, 40) || null,
    status: STATUS_TH[f.status] ? f.status : 'available', featured: f.featured ? 1 : 0,
  };
  if (!data.title) return redirect('/admin/listings/new');
  if (f.id) {
    const cur = await env.DB.prepare('SELECT code FROM listings WHERE id = ?').bind(f.id).first();
    if (!cur) return redirect('/admin/listings');
    data.slug = `${cur.code.toLowerCase()}-${slugify(data.title)}`;
    data.is_sample = 0;
    data.updated_at = t;
    const keys = Object.keys(data);
    await env.DB.prepare(`UPDATE listings SET ${keys.map((k) => `${k} = ?`).join(', ')} WHERE id = ?`).bind(...keys.map((k) => data[k]), f.id).run();
    return redirect(`/admin/listings?saved=${cur.code}`);
  }
  const code = await nextCode(env);
  Object.assign(data, { code, slug: `${code.toLowerCase()}-${slugify(data.title)}`, created_at: t, updated_at: t, is_sample: 0 });
  const keys = Object.keys(data);
  await env.DB.prepare(`INSERT INTO listings (${keys.join(',')}) VALUES (${keys.map(() => '?').join(',')})`).bind(...keys.map((k) => data[k])).run();
  return redirect(`/admin/listings?saved=${code}`);
}

function coverPage(l) {
  const imgs = parseImages(l.images);
  return `<header class="a-head"><h1>เลือกรูปปก ${esc(l.code)} <small>${esc(l.title)}</small></h1><div><a class="a-btn" href="/admin/listings/${l.id}">แก้ไขลิสติ้ง</a> <a class="a-btn" href="/condo/${esc(l.slug)}" target="_blank">ดูบนเว็บ ↗</a></div></header>
<p class="a-muted">กดรูปที่ต้องการให้เป็นรูปปก (รูปแรกบนการ์ดและหน้าห้อง) ระบบบันทึกทันที</p>
${imgs.length ? `<div class="cover-grid">${imgs.map((src, i) => `<form method="post" action="/admin/listings/${l.id}/cover"><input type="hidden" name="img" value="${esc(src)}"><button class="cover-opt${i === 0 ? ' is-cover' : ''}" ${i === 0 ? 'disabled' : ''}><img src="${esc(src)}" alt="" loading="lazy"><span>${i === 0 ? '★ รูปปกปัจจุบัน' : 'ตั้งเป็นรูปปก'}</span></button></form>`).join('')}</div>` : '<p class="a-card">ลิสติ้งนี้ยังไม่มีรูป</p>'}
<p><a class="a-btn" href="/admin/listings">← กลับไปหน้าลิสติ้ง</a></p>`;
}

// Bulk upsert from the owner sheet (used by the listing-import workflow).
// Body: { items: [{ code, title, description, ... , images: [...] }] }
// New codes are inserted; existing codes keep their slug, featured flag and any photos uploaded in Admin.
const BULK_KEYS = ['title', 'project', 'deal', 'rent_price', 'rent_short_price', 'rent_short_months', 'sale_price', 'station', 'walk_min', 'bedrooms', 'bathrooms', 'size_sqm', 'floor', 'furnished', 'pets', 'features', 'description', 'map_query', 'owner_name', 'owner_contact', 'owner_note', 'available_from', 'status'];
async function bulkUpsert(req, env) {
  const body = await req.json().catch(() => null);
  if (!body || !Array.isArray(body.items)) return json({ error: 'items[] required' }, 400);
  const t = nowISO();
  const out = { created: [], updated: [], skipped: [] };
  for (const it of body.items.slice(0, 200)) {
    const code = String(it.code || '').toUpperCase();
    if (!/^MA\d{3,}$/.test(code) || !String(it.title || '').trim()) { out.skipped.push(code || '?'); continue; }
    const d = {};
    for (const k of BULK_KEYS) if (it[k] !== undefined) d[k] = it[k];
    if (d.station && !stationBySlug(d.station)) d.station = null;
    if (d.status && !STATUS_TH[d.status]) d.status = 'available';
    d.title = String(d.title).trim().slice(0, 140);
    const imgs = Array.isArray(it.images) ? it.images.filter((x) => typeof x === 'string' && /^(https?:\/\/|\/)/.test(x)) : null;
    const cur = await env.DB.prepare('SELECT id, images FROM listings WHERE code = ?').bind(code).first();
    if (cur) {
      const had = parseImages(cur.images);
      if (imgs && imgs.length && !had.some((x) => x.startsWith('/img/'))) d.images = JSON.stringify(imgs);
      d.is_sample = 0;
      d.updated_at = t;
      const keys = Object.keys(d);
      await env.DB.prepare(`UPDATE listings SET ${keys.map((k) => `${k} = ?`).join(', ')} WHERE id = ?`).bind(...keys.map((k) => d[k] ?? null), cur.id).run();
      out.updated.push(code);
    } else {
      Object.assign(d, { code, slug: `${code.toLowerCase()}-${slugify(d.title)}`, images: JSON.stringify(imgs || []), featured: 0, is_sample: 0, created_at: t, updated_at: t });
      if (!d.status) d.status = 'available';
      const keys = Object.keys(d);
      await env.DB.prepare(`INSERT INTO listings (${keys.join(',')}) VALUES (${keys.map(() => '?').join(',')})`).bind(...keys.map((k) => d[k] ?? null)).run();
      out.created.push(code);
    }
  }
  return json(out);
}

// ------------------------------------------------------------------ leads
async function leadsIndex(env, url, flash) {
  const st = url.searchParams.get('status') || '';
  const kind = url.searchParams.get('kind') || '';
  const w = [], a = [];
  if (st) { w.push('status = ?'); a.push(st); }
  if (kind) { w.push('kind = ?'); a.push(kind); }
  const { results } = await env.DB.prepare(`SELECT * FROM leads ${w.length ? 'WHERE ' + w.join(' AND ') : ''} ORDER BY created_at DESC LIMIT 300`).bind(...a).all();
  const qs = (k, v) => { const u = new URLSearchParams(url.search); v ? u.set(k, v) : u.delete(k); return '?' + u.toString(); };
  const body = `
<header class="a-head"><h1>ลีด <small>${results.length}</small></h1><a class="a-btn" href="/admin/leads.csv">ดาวน์โหลด CSV</a></header>
<nav class="a-seg">${[['', 'ทุกสถานะ'], ...LEAD_STATUS].map(([k, t]) => `<a href="${qs('status', k)}"${k === st ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</nav>
<nav class="a-seg">${[['', 'ทุกประเภท'], ...Object.entries(LEAD_KIND)].map(([k, t]) => `<a href="${qs('kind', k)}"${k === kind ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</nav>
<div class="leads">${results.map((l) => {
  const st2 = stationBySlug(l.station);
  const phone = l.phone || '';
  const isLine = /line/i.test(l.contact_pref || '');
  return `<article class="a-card lead">
  <div class="lead-top"><div><b>${esc(l.name)}</b> <span class="a-muted small">${LEAD_KIND[l.kind] || ''} · ${new Date(l.created_at).toLocaleString('th-TH', { timeZone: 'Asia/Bangkok', dateStyle: 'medium', timeStyle: 'short' })}</span></div>
  <span class="pill pill-${l.status}">${LEAD_STATUS.find((x) => x[0] === l.status)?.[1] || l.status}</span></div>
  <div class="lead-meta">
    <span>ติดต่อทาง <b>${esc(l.contact_pref || '-')}</b>: ${esc(phone)} ${phone && !isLine ? `<a href="${waLink(phone)}" target="_blank">WhatsApp</a>` : ''}${l.email ? ` · <a href="mailto:${esc(l.email)}">${esc(l.email)}</a>` : ''}</span>
    ${l.listing_code ? `<span>ลิสติ้ง <a href="/admin/listings/${l.listing_id}">${esc(l.listing_code)}</a></span>` : ''}
    ${st2 ? `<span>สถานี ${esc(st2.name)}</span>` : ''}
    ${l.bedrooms ? `<span>${esc(l.bedrooms)}</span>` : ''}${l.budget ? `<span>${l.kind === 'owner' ? 'โครงการ' : 'งบ'} ${esc(l.budget)}</span>` : ''}${l.move_in ? `<span>วันที่ ${esc(l.move_in)}</span>` : ''}
    <span class="a-muted">ที่มา: ${esc(l.utm_source || (l.referrer ? (() => { try { return new URL(l.referrer).hostname; } catch { return 'direct'; } })() : 'direct'))}${l.utm_campaign ? ' / ' + esc(l.utm_campaign) : ''}${l.country ? ' · ' + esc(l.country) : ''}</span>
  </div>
  ${l.message ? `<p class="lead-msg">${esc(l.message)}</p>` : ''}
  <form method="post" action="/admin/leads/${l.id}" class="lead-form">
    <select name="status">${LEAD_STATUS.map(([k, t]) => `<option value="${k}"${k === l.status ? ' selected' : ''}>${t}</option>`).join('')}</select>
    <input name="note" value="${esc(l.note || '')}" placeholder="โน้ตติดตาม เช่น นัดดูห้องวันเสาร์ 14:00">
    <button class="a-btn">บันทึก</button>
  </form></article>`;
}).join('') || '<div class="a-card a-muted">ยังไม่มีลีดในตัวกรองนี้</div>'}</div>`;
  return shell({ title: 'ลีด', active: 'leads', body, flash });
}

async function leadsCsv(env) {
  const { results } = await env.DB.prepare('SELECT * FROM leads ORDER BY created_at DESC').all();
  const cols = ['id', 'created_at', 'kind', 'status', 'name', 'phone', 'email', 'contact_pref', 'listing_code', 'station', 'bedrooms', 'budget', 'move_in', 'message', 'utm_source', 'utm_medium', 'utm_campaign', 'referrer', 'country', 'note'];
  const q = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = '﻿' + [cols.join(','), ...results.map((r) => cols.map((c) => q(r[c])).join(','))].join('\n');
  return new Response(csv, { headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': `attachment; filename="macross-leads-${bangkokDay()}.csv"` } });
}

// ------------------------------------------------------------------ areas
async function areasIndex(env, flash) {
  const { results } = await env.DB.prepare('SELECT * FROM areas').all();
  const saved = Object.fromEntries(results.map((r) => [r.slug, r]));
  const body = `<header class="a-head"><h1>หน้าย่าน (Area pages)</h1></header>
<p class="a-muted">ข้อความเหล่านี้แสดงในหน้า /area/… ซึ่งเป็นหน้าหลักสำหรับ Local SEO เขียนเป็นภาษาอังกฤษ ให้ข้อมูลที่เป็นประโยชน์จริงของย่าน (การเดินทาง ห้าง โรงเรียน โรงพยาบาล) ยิ่งเฉพาะเจาะจง ยิ่งติดอันดับและถูก AI อ้างอิงง่าย</p>
${STATIONS.map((st) => `<form method="post" action="/admin/areas/${st.slug}" class="a-card a-form">
  <h2>${LINES[st.line].short} ${esc(st.name)} <a class="small" href="/area/${st.slug}" target="_blank">ดูหน้า ↗</a></h2>
  <label>ประโยคเปิด (Lead)<input name="lead" value="${esc(saved[st.slug]?.lead || st.lead)}"></label>
  <label>เนื้อหา (Intro)<textarea name="intro" rows="5">${esc(saved[st.slug]?.intro || st.intro)}</textarea></label>
  <div class="a-actions"><button class="a-btn a-btn-primary">บันทึก ${esc(st.name)}</button></div>
</form>`).join('')}`;
  return shell({ title: 'หน้าย่าน', active: 'areas', body, flash });
}

// ------------------------------------------------------------------ settings
async function settingsPage(env, base, flash) {
  const s = await getSettings(env);
  const f = (k, label, ph = '', help = '') => `<label>${label}<input name="${k}" value="${esc(s[k] ?? '')}" placeholder="${esc(ph)}">${help ? `<small class="a-muted">${help}</small>` : ''}</label>`;
  const faqs = [...(s.faq_list || [])];
  while (faqs.length < 12) faqs.push({ q: '', a: '' });
  const body = `<header class="a-head"><h1>ตั้งค่า & SEO</h1></header>
<form method="post" action="/admin/settings" class="a-form">
<section class="a-card" id="biz"><h2>ข้อมูลธุรกิจ</h2>${f('site_name', 'ชื่อแบรนด์')}${f('tagline', 'คำอธิบายสั้น (ภาษาอังกฤษ)')}
${f('owner_terms', 'ค่าธรรมเนียม/เงื่อนไขสำหรับเจ้าของห้อง (ภาษาอังกฤษ แสดงในหน้า List your condo)')}
<label>About us (ภาษาอังกฤษ)<textarea name="about_text" rows="4">${esc(s.about_text)}</textarea></label></section>
<section class="a-card" id="hero"><h2>หน้าแรก</h2>${f('hero_title', 'หัวข้อใหญ่ (H1)')}<label>ข้อความใต้หัวข้อ<textarea name="hero_sub" rows="2">${esc(s.hero_sub)}</textarea></label></section>
<section class="a-card" id="contact"><h2>ช่องทางติดต่อ</h2><div class="a-row2">${f('phone', 'เบอร์โทร')}${f('whatsapp', 'WhatsApp')}${f('line_id', 'LINE OA ID', '@395vrarf')}${f('email', 'อีเมล')}</div>
<div class="a-row2">${f('facebook', 'Facebook URL')}${f('tiktok', 'TikTok URL')}${f('instagram', 'Instagram URL')}</div></section>
<section class="a-card" id="local"><h2>Local SEO (NAP)</h2><p class="a-muted small">ชื่อ ที่อยู่ เบอร์โทร ต้องสะกดเหมือนกันทุกที่: เว็บไซต์ Google Business Profile Facebook และไดเรกทอรีต่างๆ</p>
${f('address_street', 'ที่อยู่ (บ้านเลขที่ ถนน แขวง)', 'เช่น 123 Sukhumvit Rd, Khlong Toei Nuea')}
<div class="a-row2">${f('address_locality', 'เขต/เมือง', 'Watthana, Bangkok')}${f('postal_code', 'รหัสไปรษณีย์')}${f('geo_lat', 'Latitude', '13.7376')}${f('geo_lng', 'Longitude', '100.5604')}</div>
${f('opening_hours', 'เวลาทำการ (รูปแบบ schema.org)', 'Mo-Su 09:00-20:00')}${f('gbp_url', 'ลิงก์ Google Business Profile', 'https://g.page/r/…', 'ใช้ใน sameAs ของ schema และลิงก์รีวิวในฟุตเตอร์')}</section>
<section class="a-card" id="pixel"><h2>Pixel & Tracking</h2><p class="a-muted small">เว้นว่างไว้ = ไม่โหลด Pixel นั้น ระบบจะขอความยินยอม (PDPA) ก่อนโหลดทุกครั้ง ส่วนสถิติใน Dashboard นับแบบไม่ระบุตัวตนเสมอ</p>
<div class="a-row2">${f('meta_pixel_id', 'Meta (Facebook) Pixel ID', '123456789012345')}${f('ga4_id', 'Google Analytics 4 ID', 'G-XXXXXXXXXX')}${f('tiktok_pixel_id', 'TikTok Pixel ID', 'CXXXXXXXXXXXXXXX')}${f('google_ads_id', 'Google Ads ID', 'AW-XXXXXXXXX')}</div>
${f('google_site_verification', 'Google Search Console verification code', '', 'เฉพาะค่าใน content="…" ของ meta tag')}
<p class="small">ลิงก์ที่ต้องส่งให้ Google: <code>${esc(base)}/sitemap.xml</code> · สรุปสำหรับ AI: <a href="/llms.txt" target="_blank"><code>/llms.txt</code></a></p></section>
<section class="a-card" id="faq"><h2>FAQ (ภาษาอังกฤษ)</h2><p class="a-muted small">แสดงในหน้าแรกและ /faq พร้อม FAQPage schema (AEO) คำตอบที่ขึ้นต้นด้วย [ จะไม่ถูกใส่ใน schema เว้นว่างเพื่อลบข้อ</p>
${faqs.map((x, i) => `<div class="faq-row"><input name="faq_q_${i}" value="${esc(x.q)}" placeholder="คำถาม ${i + 1}"><textarea name="faq_a_${i}" rows="2" placeholder="คำตอบ">${esc(x.a)}</textarea></div>`).join('')}</section>
<section class="a-card" id="reviews"><h2>รีวิวลูกค้า (ภาษาอังกฤษ)</h2><p class="a-muted small">แสดงในหน้าแรก ใส่เฉพาะรีวิวจริงที่ลูกค้าอนุญาต เว้นว่างเพื่อลบ ถ้ามีลิงก์ Google Business Profile ระบบจะแสดงปุ่มอ่านรีวิวใน Google ด้วย</p>
${[...(s.review_list || []), { name: '', role: '', text: '' }, { name: '', role: '', text: '' }, { name: '', role: '', text: '' }].slice(0, Math.max(3, (s.review_list || []).length + 2)).map((r, i) => `<div class="rev-row"><input name="rev_name_${i}" value="${esc(r.name)}" placeholder="ชื่อ เช่น Mr Thawee"><input name="rev_role_${i}" value="${esc(r.role || '')}" placeholder="บทบาท เช่น Property owner / Tenant from UK"><textarea name="rev_text_${i}" rows="2" placeholder="ข้อความรีวิว">${esc(r.text)}</textarea></div>`).join('')}</section>
<div class="a-actions a-sticky"><button class="a-btn a-btn-primary">บันทึกการตั้งค่า</button></div>
</form>`;
  return shell({ title: 'ตั้งค่า', active: 'settings', body, flash });
}

async function saveSettings(req, env) {
  const f = Object.fromEntries(await req.formData());
  const faq = [];
  for (let i = 0; i < 30; i++) {
    const q = String(f[`faq_q_${i}`] || '').trim(), a = String(f[`faq_a_${i}`] || '').trim();
    if (q && a) faq.push({ q, a });
  }
  const stmts = [];
  for (const k of Object.keys(DEFAULT_SETTINGS)) {
    if (k === 'faq' || k === 'reviews') continue;
    if (f[k] !== undefined) stmts.push(env.DB.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value').bind(k, String(f[k]).trim()));
  }
  stmts.push(env.DB.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value').bind('faq', JSON.stringify(faq)));
  const reviews = [];
  for (let i = 0; i < 30; i++) {
    const name = String(f[`rev_name_${i}`] || '').trim(), role = String(f[`rev_role_${i}`] || '').trim(), text = String(f[`rev_text_${i}`] || '').trim();
    if (name && text) reviews.push({ name, role, text });
  }
  stmts.push(env.DB.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value').bind('reviews', JSON.stringify(reviews)));
  await env.DB.batch(stmts);
  return redirect('/admin/settings?saved=1');
}

// ------------------------------------------------------------------ import from Google Sheet
function importPage(result) {
  const body = `<header class="a-head"><h1>นำเข้าลิสติ้งจาก Google Sheet</h1></header>
<section class="a-card a-form">
  <h2>ขั้นตอน</h2>
  <ol class="a-steps"><li>เปิดชีต “ลิสติ้งเจ้าของ MA…” ใน Google Sheets</li><li>ไฟล์ › ดาวน์โหลด › ค่าที่คั่นด้วยจุลภาค (.csv) ของแท็บ Listing</li><li>เลือกไฟล์ด้านล่างแล้วกดนำเข้า</li></ol>
  <form method="post" action="/admin/import" enctype="multipart/form-data">
    <label>ไฟล์ CSV<input type="file" name="file" accept=".csv,text/csv" required></label>
    <label class="a-check"><input type="checkbox" name="only_agent" value="1" checked> นำเข้าเฉพาะห้องที่เจ้าของ “รับ” นายหน้า</label>
    <p class="a-muted small">ห้องใหม่จะเข้าเป็นสถานะ <b>ซ่อน/ร่าง</b> ยังไม่แสดงบนเว็บ ให้ติดต่อเจ้าของ ขออนุญาตลงประกาศ ใส่รูป แล้วเปลี่ยนเป็น “ว่าง” · รหัสที่มีอยู่แล้วจะอัปเดตราคา/ขนาด/วันว่าง แต่ไม่แตะรูป คำอธิบาย และสถานะ · ข้อมูลเจ้าของและหมายเหตุเก็บในช่อง “ข้อมูลเจ้าของ” ที่ไม่แสดงบนเว็บ · ห้องนอกย่าน 10 สถานีจะถูกข้าม</p>
    <div class="a-actions"><button class="a-btn a-btn-primary">นำเข้า</button></div>
  </form>
</section>
${result ? `<section class="a-card"><h2>ผลการนำเข้า</h2>${result.error ? `<p class="a-err">${esc(result.error)}</p>` : `
  <p><b>${result.created}</b> ห้องใหม่ (ร่าง) · <b>${result.updated}</b> ห้องอัปเดต · <b>${result.skipped.length}</b> ข้าม</p>
  <p><a class="a-btn" href="/admin/listings?status=hidden">ดูลิสติ้งร่าง</a></p>
  ${result.skipped.length ? `<details><summary>รายการที่ข้าม</summary><table class="a-table">${result.skipped.map(([c, why]) => `<tr><td>${esc(c)}</td><td>${esc(why)}</td></tr>`).join('')}</table></details>` : ''}`}</section>` : ''}`;
  return shell({ title: 'นำเข้าจากชีต', active: 'import', body });
}

// ------------------------------------------------------------------ router
export async function handleAdmin(req, env, ctx, { url, path, base }) {
  const noStore = { 'cache-control': 'no-store', 'x-robots-tag': 'noindex' };
  if (path === '/admin/login') {
    if (req.method === 'POST') {
      const f = await req.formData();
      if (env.ADMIN_PASSWORD && safeEqual(f.get('password'), env.ADMIN_PASSWORD)) {
        const secure = url.protocol === 'https:' ? '; Secure' : '';
        return redirect('/admin', 303, { 'set-cookie': `ma_admin=${encodeURIComponent(await makeSession(env))}; Path=/admin; HttpOnly; SameSite=Strict; Max-Age=604800${secure}` });
      }
      await new Promise((r) => setTimeout(r, 800));
      return html(loginPage(env.ADMIN_PASSWORD ? 'รหัสผ่านไม่ถูกต้อง' : 'ยังไม่ได้ตั้ง ADMIN_PASSWORD (ดู README)'), 401, noStore);
    }
    return html(loginPage(), 200, noStore);
  }
  if (path === '/admin/logout') return redirect('/admin/login', 303, { 'set-cookie': 'ma_admin=; Path=/admin; Max-Age=0' });
  if (!(await isAdmin(req, env))) return redirect('/admin/login');

  const flash = url.searchParams.get('saved') ? (url.searchParams.get('saved') === '1' ? 'บันทึกแล้ว' : `บันทึก ${url.searchParams.get('saved')} แล้ว`) : url.searchParams.get('deleted') ? 'ลบแล้ว' : '';
  let m;
  if (path === '/admin') return html(await dashboard(env, url), 200, noStore);
  if (path === '/admin/listings') return html(await listingsIndex(env, url, flash), 200, noStore);
  if (path === '/admin/listings/new') return html(shell({ title: 'เพิ่มลิสติ้ง', active: 'listings', body: listingForm(null, await nextCode(env)) }), 200, noStore);
  if (path === '/admin/listings/save' && req.method === 'POST') return saveListing(req, env);
  if (path === '/admin/api/bulk' && req.method === 'POST') return bulkUpsert(req, env);
  if (path === '/admin/api/delete-all-listings' && req.method === 'POST') {
    const body = await req.json().catch(() => ({}));
    if (body.confirm !== 'DELETE ALL') return json({ error: 'confirm required' }, 400);
    const r = await env.DB.prepare('DELETE FROM listings').run();
    return json({ ok: true, deleted: r.meta?.changes ?? null });
  }
  if ((m = path.match(/^\/admin\/listings\/(\d+)\/featured$/)) && req.method === 'POST') {
    await env.DB.prepare('UPDATE listings SET featured = 1 - COALESCE(featured, 0), updated_at = ? WHERE id = ?').bind(nowISO(), m[1]).run();
    const back = req.headers.get('referer') ? new URL(req.headers.get('referer')) : null;
    return redirect(back && back.pathname === '/admin/listings' ? back.pathname + back.search : '/admin/listings');
  }
  if ((m = path.match(/^\/admin\/listings\/(\d+)\/cover$/)) && req.method === 'POST') {
    const f = await req.formData();
    const pick = String(f.get('img') || '');
    const cur = await env.DB.prepare('SELECT images FROM listings WHERE id = ?').bind(m[1]).first();
    if (cur) {
      const imgs = parseImages(cur.images);
      const i = imgs.indexOf(pick);
      if (i > 0) { imgs.splice(i, 1); imgs.unshift(pick); await env.DB.prepare('UPDATE listings SET images = ?, updated_at = ? WHERE id = ?').bind(JSON.stringify(imgs), nowISO(), m[1]).run(); }
    }
    return redirect(`/admin/listings/${m[1]}/cover?saved=1`);
  }
  if ((m = path.match(/^\/admin\/listings\/(\d+)\/cover$/))) {
    const l = await env.DB.prepare('SELECT id, code, title, slug, images FROM listings WHERE id = ?').bind(m[1]).first();
    if (!l) return redirect('/admin/listings');
    return html(shell({ title: `รูปปก ${l.code}`, active: 'listings', body: coverPage(l), flash }), 200, noStore);
  }
  if (path === '/admin/listings/delete-samples' && req.method === 'POST') { await env.DB.prepare('DELETE FROM listings WHERE is_sample = 1').run(); return redirect('/admin/listings?deleted=1'); }
  if ((m = path.match(/^\/admin\/listings\/(\d+)\/delete$/)) && req.method === 'POST') { await env.DB.prepare('DELETE FROM listings WHERE id = ?').bind(m[1]).run(); return redirect('/admin/listings?deleted=1'); }
  if ((m = path.match(/^\/admin\/listings\/(\d+)$/))) {
    const l = await env.DB.prepare('SELECT * FROM listings WHERE id = ?').bind(m[1]).first();
    if (!l) return redirect('/admin/listings');
    return html(shell({ title: `แก้ไข ${l.code}`, active: 'listings', body: listingForm(l) }), 200, noStore);
  }
  if (path === '/admin/leads') return html(await leadsIndex(env, url, flash), 200, noStore);
  if (path === '/admin/leads.csv') return leadsCsv(env);
  if ((m = path.match(/^\/admin\/leads\/(\d+)$/)) && req.method === 'POST') {
    const f = await req.formData();
    const st = LEAD_STATUS.find((x) => x[0] === f.get('status')) ? f.get('status') : 'new';
    await env.DB.prepare('UPDATE leads SET status = ?, note = ?, updated_at = ? WHERE id = ?').bind(st, String(f.get('note') || '').slice(0, 1000), nowISO(), m[1]).run();
    return redirect((req.headers.get('referer') && new URL(req.headers.get('referer')).pathname === '/admin/leads' ? new URL(req.headers.get('referer')).pathname + new URL(req.headers.get('referer')).search : '/admin/leads'));
  }
  if (path === '/admin/import') {
    if (req.method !== 'POST') return html(importPage(null), 200, noStore);
    const fd = await req.formData();
    const file = fd.get('file');
    if (!file || typeof file === 'string') return html(importPage({ error: 'กรุณาเลือกไฟล์ CSV' }), 400, noStore);
    const parsed = rowsToListings(parseCSV(await file.text()), { onlyAgentOk: !!fd.get('only_agent') });
    if (parsed.error) return html(importPage({ error: parsed.error }), 400, noStore);
    const r = await importListings(env, parsed.items);
    return html(importPage({ ...r, skipped: parsed.skipped }), 200, noStore);
  }
  if (path === '/admin/areas') return html(await areasIndex(env, flash), 200, noStore);
  if ((m = path.match(/^\/admin\/areas\/([\w-]+)$/)) && req.method === 'POST' && stationBySlug(m[1])) {
    const f = await req.formData();
    await env.DB.prepare('INSERT INTO areas (slug, lead, intro, updated_at) VALUES (?,?,?,?) ON CONFLICT(slug) DO UPDATE SET lead = excluded.lead, intro = excluded.intro, updated_at = excluded.updated_at')
      .bind(m[1], String(f.get('lead') || '').trim(), String(f.get('intro') || '').trim(), nowISO()).run();
    return redirect(`/admin/areas?saved=${m[1]}`);
  }
  if (path === '/admin/settings') return req.method === 'POST' ? saveSettings(req, env) : html(await settingsPage(env, base, flash), 200, noStore);
  if (path === '/admin/upload' && req.method === 'POST') {
    const fd = await req.formData();
    const file = fd.get('file');
    if (!file || typeof file === 'string' || !/^image\//.test(file.type)) return json({ ok: false, error: 'ไฟล์ต้องเป็นรูปภาพ' }, 400);
    const ext = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 5);
    const key = `listings/${bangkokDay()}/${crypto.randomUUID().slice(0, 8)}.${ext}`;
    if (env.IMAGES) {
      if (file.size > 10 * 1024 * 1024) return json({ ok: false, error: 'ไฟล์ใหญ่เกิน 10MB' }, 400);
      await env.IMAGES.put(key, file.stream(), { httpMetadata: { contentType: file.type } });
    } else {
      // no R2 bucket: keep the (browser-resized) photo in D1
      if (file.size > 1900000) return json({ ok: false, error: 'รูปใหญ่เกิน 1.9MB หลังย่อ ลองใช้รูปที่เล็กลง' }, 400);
      await env.DB.prepare('INSERT INTO images (key, type, data, created_at) VALUES (?,?,?,?)').bind(key, file.type, await file.arrayBuffer(), nowISO()).run();
    }
    return json({ ok: true, url: `/img/${key}` });
  }
  return redirect('/admin');
}
