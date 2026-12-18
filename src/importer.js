// Import listings from the owner-listing Google Sheet (OMG / MA column layout), exported as CSV.
import { slugify, nowISO } from './lib.js';
import { STATIONS } from './data.js';

export function parseCSV(text) {
  const rows = [];
  let row = [], cell = '', q = false;
  text = text.replace(/^﻿/, '');
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') q = false;
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(cell); rows.push(row); row = []; cell = '';
    } else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows;
}

// Thai station names used in the sheet → website station slug
const STATION_TH = [
  ['ศูนย์วัฒนธรรม', 'thailand-cultural-centre'], ['พระราม 9', 'phra-ram-9'], ['พระราม9', 'phra-ram-9'], ['เพชรบุรี', 'phetchaburi'],
  ['พร้อมพงษ์', 'phrom-phong'], ['ทองหล่อ', 'thong-lo'], ['เอกมัย', 'ekkamai'], ['พระโขนง', 'phra-khanong'], ['อ่อนนุช', 'on-nut'], ['อโศก', 'asok'],
  ['เพลินจิต', 'phloen-chit'], ['ชิดลม', 'chit-lom'], ['นานา', 'nana'], ['ราชเทวี', 'ratchathewi'], ['พญาไท', 'phaya-thai'], ['อารีย์', 'ari'],
  ['บางนา', 'bang-na'], ['ห้วยขวาง', 'huai-khwang'], ['สุทธิสาร', 'huai-khwang'], ['สิรินธร', 'sirindhorn'], ['หัวหมาก', 'hua-mak'],
];
const STATION_EN = STATIONS.map((s) => [s.name.toLowerCase().replace(/\s*\(mrt\)/, ''), s.slug]);

export function stationFromText(t) {
  for (const part of String(t || '').split('/')) {
    if (/MRT/i.test(part) && /สุขุมวิท|sukhumvit/i.test(part)) return 'sukhumvit-mrt';
    for (const [th, slug] of STATION_TH) if (part.includes(th)) return slug;
    const low = part.toLowerCase();
    for (const [en, slug] of STATION_EN) if (low.includes(en)) return slug;
    if (/asoke/.test(low)) return 'asok';
    if (/thonglor|thong lor/.test(low)) return 'thong-lo';
    if (/rama ?9/.test(low)) return 'phra-ram-9';
  }
  return null;
}

const num = (v) => { const n = parseFloat(String(v || '').replace(/[^\d.]/g, '')); return isNaN(n) ? null : n; };

export function rowsToListings(rows, { onlyAgentOk = true } = {}) {
  const hi = rows.findIndex((r) => r.some((c) => /Property Name/i.test(c)));
  if (hi < 0) return { error: 'ไม่พบหัวตาราง (ต้องมีคอลัมน์ Property Name)', items: [], skipped: [] };
  const H = rows[hi].map((h) => h.trim());
  const col = (...names) => H.findIndex((h) => names.some((n) => h.toLowerCase() === n.toLowerCase() || h.toLowerCase().startsWith(n.toLowerCase())));
  const C = {
    code: col('Click Web & Reference No.', 'Reference No', 'รหัส'), project: col('Property Name'), layout: col('Layout'),
    size: col('Size (sqm)', 'Size'), floor: col('Floor'), rent: col('Rent (THB/month)', 'Rent'), avail: col('Available'),
    deal: col('เช่า/ขาย'), sale: col('ราคาขาย'), station: col('สถานีใกล้สุด'), dist: col('ระยะ'), agent: col('รับนายหน้า'),
    contact: col('ช่องทางติดต่อตามประกาศ'), poster: col('ชื่อบัญชีผู้โพสต์'), contract: col('สัญญา/เงินประกัน'), note: col('หมายเหตุ'),
    internet: col('Internet'), link: col('ลิงก์อื่น'),
  };
  const g = (r, k) => (C[k] >= 0 ? String(r[C[k]] || '').trim() : '');
  const items = [], skipped = [];
  for (const r of rows.slice(hi + 1)) {
    const code = g(r, 'code').toUpperCase();
    if (!/^MA\d{3,}$/.test(code)) continue;
    const agent = g(r, 'agent');
    if (onlyAgentOk && C.agent >= 0 && agent !== 'รับ') { skipped.push([code, `เจ้าของ${agent ? `: ${agent}` : 'ไม่ระบุ'}รับนายหน้า`]); continue; }
    const station = stationFromText(g(r, 'station')) || stationFromText(g(r, 'project'));
    if (!station) { skipped.push([code, `อยู่นอกย่านที่ทำ (${g(r, 'station') || 'ไม่ระบุสถานี'})`]); continue; }
    if (/full/i.test(g(r, 'avail'))) { skipped.push([code, 'สถานะ FULL']); continue; }
    let project = g(r, 'project').replace(/\s*\(.*$/, '').trim();
    if (/[฀-๿]/.test(project)) project = project.replace(/[฀-๿()]+/g, '').trim();
    const lay = g(r, 'layout');
    const bm = lay.match(/(\d)\s*Bed/i), ba = lay.match(/(\d)\s*Bath/i);
    const bedrooms = /studio/i.test(lay) ? 0 : bm ? Number(bm[1]) : lay ? 1 : null;
    const dealTxt = g(r, 'deal');
    const deal = dealTxt.includes('เช่า') && dealTxt.includes('ขาย') ? 'both' : dealTxt.includes('ขาย') ? 'sale' : 'rent';
    const size = num(g(r, 'size')), dist = num(g(r, 'dist'));
    const st = STATIONS.find((s) => s.slug === station);
    const bed = bedrooms === 0 ? 'Studio' : bedrooms ? `${bedrooms}-bed` : '';
    const title = project ? `${bed ? bed + ' ' : ''}condo at ${project}`.replace(/^condo/, 'Condo') : `${bed ? bed + ' ' : ''}condo near ${st.line === 'bts' ? 'BTS' : 'MRT'} ${st.name}`.replace(/^condo/, 'Condo');
    const feats = [];
    const note = g(r, 'note');
    if (/include/i.test(g(r, 'internet'))) feats.push('Internet included');
    if (/อ่าง/.test(note)) feats.push('Bathtub');
    if (/shuttle|รถรับส่ง|รถตู้/i.test(note)) feats.push('Shuttle to station');
    if (/จอดรถ/.test(note)) feats.push('Parking');
    if (/ห้องมุม|หัวมุม/.test(note)) feats.push('Corner unit');
    if (/duplex/i.test(note)) feats.push('Duplex');
    if (/เครื่องซัก|เครื่องอบ/.test(note)) feats.push('Washing machine');
    const avail = g(r, 'avail');
    items.push({
      code, title, project: project || null, deal,
      rent_price: deal !== 'sale' ? num(g(r, 'rent')) : null,
      sale_price: deal !== 'rent' ? num(g(r, 'sale')) : null,
      station, walk_min: dist ? Math.ceil(dist / 80) : null, bedrooms, bathrooms: ba ? Number(ba[1]) : null,
      size_sqm: size, floor: g(r, 'floor') || null, pets: /pet friendly/i.test(note) ? 1 : 0,
      features: feats.join(', ') || null, available_from: avail || null,
      map_query: project ? `${project} Bangkok` : null,
      owner_name: g(r, 'poster') || null, owner_contact: g(r, 'contact') || null,
      owner_note: [g(r, 'contract') && `สัญญา: ${g(r, 'contract')}`, note, g(r, 'link')].filter(Boolean).join('\n') || null,
    });
  }
  return { items, skipped };
}

// Upsert: new codes are created as hidden drafts; existing codes get their sheet fields refreshed
// but keep status, photos, description and featured flag edited in Admin.
export async function importListings(env, items) {
  let created = 0, updated = 0;
  const t = nowISO();
  for (const it of items) {
    const cur = await env.DB.prepare('SELECT id FROM listings WHERE code = ?').bind(it.code).first();
    if (cur) {
      const keys = ['project', 'deal', 'rent_price', 'sale_price', 'station', 'walk_min', 'bedrooms', 'bathrooms', 'size_sqm', 'floor', 'available_from', 'owner_name', 'owner_contact', 'owner_note'];
      await env.DB.prepare(`UPDATE listings SET ${keys.map((k) => `${k} = COALESCE(?, ${k})`).join(', ')}, updated_at = ? WHERE id = ?`).bind(...keys.map((k) => it[k] ?? null), t, cur.id).run();
      updated++;
    } else {
      const row = { ...it, slug: `${it.code.toLowerCase()}-${slugify(it.title)}`, status: 'hidden', featured: 0, is_sample: 0, images: '[]', furnished: 'Fully furnished', created_at: t, updated_at: t };
      const keys = Object.keys(row);
      await env.DB.prepare(`INSERT INTO listings (${keys.join(',')}) VALUES (${keys.map(() => '?').join(',')})`).bind(...keys.map((k) => row[k] ?? null)).run();
      created++;
    }
  }
  return { created, updated };
}
