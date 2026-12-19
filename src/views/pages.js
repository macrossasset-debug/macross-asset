import { esc, fmtTHB, bedLabel, parseImages, waLink, lineLink, lineMsgLink, telLink } from '../lib.js';
import { STATIONS, CORE_STATIONS, LINES, stationBySlug } from '../data.js';
import { layout } from './layout.js';
import { breadcrumbSchema, faqSchema, listingSchema, listingSummary } from '../seo.js';

// ---------- small components ----------
const stationTag = (slug, walk) => {
  const st = stationBySlug(slug);
  if (!st) return '';
  return `<span class="st-tag st-${st.line}"><i aria-hidden="true"></i>${LINES[st.line].short} ${esc(st.name)}${walk ? ` · ${walk} min walk` : ''}</span>`;
};

// Area card picture: a city view of the neighbourhood with a station name sign in front.
function areaMedia(st, photos = {}) {
  const en = st.name.replace(/\s*\(MRT\)$/, '');
  const long = st.th.length > 12 || en.length > 16;
  const src = st.img || photos[st.slug];
  return `<span class="area-media">${src ? `<img src="${esc(src)}" alt="${esc(en)} area, Bangkok" loading="lazy">` : ''}<span class="st-sign st-sign-${st.line}${long ? ' st-sign-long' : ''}" aria-hidden="true"><span class="st-sign-th" lang="th">${esc(st.th).replace('วัฒนธรรมแห่ง', 'วัฒนธรรม<br>แห่ง')}</span><span class="st-sign-en">${esc(en)}<i>${esc(st.code)}</i></span></span></span>`;
}

// Photo slider for the condo page: swipe / arrows / keyboard / thumbnails, tap to view full screen.
function gallery(l, imgs) {
  if (!imgs.length) return `<div class="gallery gallery-empty"><figure class="g-item g-main">${specPlate(l, true)}</figure></div>`;
  const n = imgs.length;
  const multi = n > 1;
  return `<div class="gs" data-gallery aria-roledescription="carousel" aria-label="Photos of ${esc(l.code)}">
  <div class="gs-stage">
    <div class="gs-track" data-gs-track tabindex="0">
      ${imgs.map((src, i) => `<figure class="gs-slide" aria-roledescription="slide" aria-label="${i + 1} of ${n}"><img src="${esc(src)}" alt="${esc(l.title)} – photo ${i + 1}" ${i ? 'loading="lazy"' : 'fetchpriority="high"'} draggable="false"></figure>`).join('')}
    </div>
    ${multi ? `<button class="gs-nav gs-prev" type="button" data-gs-prev aria-label="Previous photo" disabled><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M15.4 5.4 14 4l-8 8 8 8 1.4-1.4L8.8 12z"/></svg></button>
    <button class="gs-nav gs-next" type="button" data-gs-next aria-label="Next photo"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M8.6 18.6 10 20l8-8-8-8-1.4 1.4 6.6 6.6z"/></svg></button>` : ''}
    <span class="gs-count"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M20 5h-3.2L15 3H9L7.2 5H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2Zm-8 13a5 5 0 1 1 0-10 5 5 0 0 1 0 10Z"/></svg><b data-gs-i>1</b> / ${n}</span>
  </div>
  ${multi ? `<div class="gs-thumbs" data-gs-thumbs>${imgs.map((src, i) => `<button type="button" class="gs-thumb"${i === 0 ? ' aria-current="true"' : ''} data-gs-go="${i}" aria-label="Show photo ${i + 1}"><img src="${esc(src)}" alt="" loading="lazy"></button>`).join('')}</div>` : ''}
</div>`;
}

export function priceHTML(l, compact = false) {
  const out = [];
  const shortM = l.rent_short_months || 6;
  const hasShort = l.rent_short_price && l.rent_price && l.rent_short_price !== l.rent_price;
  if (l.deal === 'rent' || l.deal === 'both') {
    if (!l.rent_price) out.push(`<span class="price price-na">Rent: price on request</span>`);
    else if (hasShort) {
      out.push(`<span class="price price-term"><em>Long-term · 12 mo</em><span>฿${fmtTHB(l.rent_price)}<small>/${compact ? 'mo' : 'month'}</small></span></span>`);
      out.push(`<span class="price price-term price-short"><em>Short-term · ${shortM} mo</em><span>฿${fmtTHB(l.rent_short_price)}<small>/${compact ? 'mo' : 'month'}</small></span></span>`);
    } else out.push(`<span class="price">฿${fmtTHB(l.rent_price)}<small>/month</small></span>`);
  }
  if (l.deal === 'sale' || l.deal === 'both')
    out.push(l.sale_price ? `<span class="price">฿${fmtTHB(l.sale_price)}<small>${compact ? '' : ' sale'}</small></span>` : `<span class="price price-na">Sale: price on request</span>`);
  return out.join('');
}

const dealBadge = (l) => {
  const m = { rent: 'For rent', sale: 'For sale', both: 'Rent or buy' };
  const status = l.status !== 'available' ? `<span class="badge badge-status">${esc(l.status[0].toUpperCase() + l.status.slice(1))}</span>` : '';
  return `<span class="badge">${m[l.deal] || 'For rent'}</span>${status}`;
};

export function availText(l) {
  const a = String(l.available_from || '').trim();
  if (!a) return '';
  if (/^now$/i.test(a)) return 'Available now';
  if (/^\d{4}-\d{2}-\d{2}$/.test(a)) return `Available ${new Date(a + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}`;
  return a.charAt(0).toUpperCase() + a.slice(1);
}

export function specPlate(l, big = false) {
  const st = stationBySlug(l.station);
  const line = st ? st.line : 'bts';
  const proj = l.project && !/^\[/.test(l.project) ? l.project : 'Macross Asset listing';
  const stats = [
    l.size_sqm ? [`${l.size_sqm}`, 'sqm'] : null,
    l.bedrooms != null ? [Number(l.bedrooms) === 0 ? 'Studio' : String(l.bedrooms), Number(l.bedrooms) === 0 ? '' : Number(l.bedrooms) > 1 ? 'beds' : 'bed'] : null,
    l.floor ? [String(l.floor), 'floor'] : null,
  ].filter(Boolean);
  return `<div class="plate plate-${line}${big ? ' plate-big' : ''}" role="img" aria-label="${esc(proj)} – photos coming soon">
    <span class="plate-proj">${esc(proj)}</span>
    <span class="plate-stats">${stats.map(([n, u]) => `<span><b>${esc(n)}</b>${u ? ` ${esc(u)}` : ''}</span>`).join('')}</span>
    <span class="plate-line"><i></i>${st ? `${LINES[st.line].short} ${esc(st.name)}${l.walk_min ? ` · ${l.walk_min} min walk` : ''}` : ''}</span>
    <span class="plate-note">Photos on request</span>
  </div>`;
}

export function placeholderArt(l) {
  const st = stationBySlug(l.station);
  const c = st ? LINES[st.line].color : '#16212E';
  return `<svg class="ph" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Photo coming soon"><rect width="400" height="300" fill="#E8ECEF"/><g fill="#D3DAE0">${[40, 110, 180, 250, 320].map((x, i) => `<rect x="${x}" y="${90 - i * 8 + (i % 2) * 30}" width="52" height="${220 - (90 - i * 8 + (i % 2) * 30)}"/>`).join('')}</g><rect x="0" y="236" width="400" height="10" fill="${c}"/><text x="20" y="280" font-family="Instrument Sans, sans-serif" font-size="15" fill="#5B6875">Photos coming soon</text></svg>`;
}

const saveBtn = (l) => `<button class="save" type="button" data-save="${esc(l.code)}" data-title="${esc(l.title)}" data-url="/condo/${esc(l.slug)}" aria-pressed="false" aria-label="Save ${esc(l.code)} to shortlist"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7-4.3-9-8.6C1.6 8.2 3.6 5 6.8 5c1.9 0 3.2 1 4 2.1h2.4C14 6 15.3 5 17.2 5c3.2 0 5.2 3.2 3.8 6.4C19 15.7 12 20 12 20Z"/></svg></button>`;

export function listingCard(l) {
  const img = parseImages(l.images)[0];
  const av = availText(l);
  return `<article class="card">
  ${saveBtn(l)}
  <a class="card-link" href="/condo/${esc(l.slug)}" aria-label="${esc(l.title)}">
    <div class="card-img">${img ? `<img src="${esc(img)}" alt="${esc(l.title)}" loading="lazy" width="400" height="300">` : specPlate(l)}<div class="card-badges">${dealBadge(l)}${av ? `<span class="badge badge-avail">${esc(av)}</span>` : ''}</div></div>
    <div class="card-body">
      <div class="card-price">${priceHTML(l, true)}</div>
      <h3 class="card-title">${esc(l.title)}</h3>
      ${stationTag(l.station, l.walk_min)}
      <p class="card-facts">${[bedLabel(l.bedrooms), l.bathrooms ? `${esc(l.bathrooms)} bath` : '', l.size_sqm ? `${esc(l.size_sqm)} sqm` : '', l.pets ? 'Pets OK' : ''].filter(Boolean).join(' · ')}</p>
      <p class="card-code">${esc(l.code)}</p>
    </div>
  </a>
</article>`;
}

// Stations in the order they sit on each line (west/north → east/south).
const BTS_ORDER = ['ari', 'phaya-thai', 'ratchathewi', 'chit-lom', 'phloen-chit', 'nana', 'asok', 'phrom-phong', 'thong-lo', 'ekkamai', 'phra-khanong', 'on-nut', 'bang-na'];
const MRT_ORDER = ['sukhumvit-mrt', 'phetchaburi', 'phra-ram-9', 'thailand-cultural-centre', 'huai-khwang', 'sirindhorn'];

// Stations that currently have listings (the map, cards and area lists follow the listings).
export function activeStations(all = {}) {
  const has = (slug) => (all[slug] || 0) > 0;
  const bts = BTS_ORDER.filter((x) => has(x) || x === 'asok').map(stationBySlug).filter(Boolean);
  const mrt = MRT_ORDER.filter((x) => has(x) || x === 'sukhumvit-mrt').map(stationBySlug).filter(Boolean);
  const other = STATIONS.filter((x) => !BTS_ORDER.includes(x.slug) && !MRT_ORDER.includes(x.slug) && has(x.slug));
  return { bts, mrt, other, list: [...bts, ...mrt, ...other].filter((x) => has(x.slug)) };
}

function lineMap(counts, deal, all) {
  // BTS runs east along y=Y; the MRT Blue Line rises from the Asok / Sukhumvit interchange.
  const { bts, mrt } = activeStations(all);
  const Y = 300, STEP = 100, L = 70;
  const bx = (i) => L + i * STEP;
  const ai = Math.max(0, bts.findIndex((s) => s.slug === 'asok'));
  const MX = bx(ai);
  const my = (j) => Y - 78 - j * 58;
  const link = (s) => `/condos?deal=${deal}&amp;station=${s.slug}`;
  const cnt = (s) => counts[s.slug] || 0;
  const countTxt = (n) => (n ? `${n} condo${n > 1 ? 's' : ''}` : 'Ask us');
  const stop = (s, x, y, pos, lo) => {
    const c = LINES[s.line].color;
    const n = cnt(s);
    let lbl;
    if (pos === 'below') { const d = lo ? 50 : 0; lbl = `<text class="lm-name" x="${x}" y="${y + 42 + d}" text-anchor="middle">${esc(s.name)}</text><text class="lm-count" x="${x}" y="${y + 62 + d}" text-anchor="middle">${countTxt(n)}</text>`; }
    else lbl = `<text class="lm-name" x="${x + 26}" y="${y + 2}">${esc(s.name)}</text><text class="lm-count" x="${x + 26}" y="${y + 22}">${countTxt(n)}</text>`;
    return `<a href="${link(s)}" class="lm-stop" data-station="${s.slug}" aria-label="Search ${esc(s.name)}: ${countTxt(n)}">
      <circle class="lm-hit" cx="${x}" cy="${y}" r="30"/>
      <circle class="lm-dot" cx="${x}" cy="${y}" r="12" stroke="${c}"/>
      ${lbl}</a>`;
  };
  const W = bx(bts.length - 1) + L;
  const top = my(mrt.length - 1) - 50;
  return `<figure class="linemap" aria-label="Rail map: choose a station to search">
  <svg viewBox="0 ${top} ${W} ${Y + 130 - top}" role="group">
    <path d="M${bx(0)} ${Y} H${bx(bts.length - 1)}" stroke="${LINES.bts.color}" stroke-width="11" stroke-linecap="round"/>
    <path d="M${MX} ${my(0)} V${my(mrt.length - 1)}" stroke="${LINES.mrt.color}" stroke-width="11" stroke-linecap="round"/>
    <path d="M${MX} ${Y - 16} V${my(0) + 16}" stroke="#16212E" stroke-width="4" stroke-dasharray="1 9" stroke-linecap="round"/>
    <text class="lm-xfer" x="${MX - 10}" y="${(Y + my(0)) / 2 + 4}" text-anchor="end">walkway</text>
    <text class="lm-line" x="${bx(bts.length - 1) + 14}" y="${Y - 26}" text-anchor="end" fill="${LINES.bts.color}">BTS Sukhumvit Line</text>
    <text class="lm-line" x="${MX - 20}" y="${my(mrt.length - 1) + 5}" text-anchor="end" fill="${LINES.mrt.color}">MRT Blue Line</text>
    ${bts.map((s, i) => stop(s, bx(i), Y, 'below', i % 2 === 1)).join('')}
    ${mrt.map((s, j) => stop(s, MX, my(j), 'right')).join('')}
  </svg>
  <figcaption class="visually-hidden">Stations with listings: ${[...bts, ...mrt].map((s) => s.name).join(', ')}.</figcaption>
</figure>
<div class="chips-map">
  <p class="chips-h"><i class="dot dot-bts"></i>BTS Sukhumvit Line</p>
  <div class="chips">${bts.map((s) => `<a class="chip" href="${link(s)}">${esc(s.name)} <b>${cnt(s) || ''}</b></a>`).join('')}</div>
  <p class="chips-h"><i class="dot dot-mrt"></i>MRT Blue Line</p>
  <div class="chips">${mrt.map((s) => `<a class="chip" href="${link(s)}">${esc(s.name)} <b>${cnt(s) || ''}</b></a>`).join('')}</div>
</div>`;
}

function faqBlock(faqs, limit) {
  const list = (limit ? faqs.slice(0, limit) : faqs).filter((f) => f.q);
  return `<div class="faq">${list
    .map((f) => `<details><summary><h3>${esc(f.q)}</h3></summary><div class="faq-a"><p>${esc(f.a)}</p></div></details>`)
    .join('')}</div>`;
}

export function leadForm({ kind = 'tenant', listing = null, station = '', title = 'Tell us what you need', compact = false }) {
  const owner = kind === 'owner';
  return `<form class="lead-form${compact ? ' compact' : ''}" action="/api/lead" method="post" data-lead-form>
  <h2 class="form-title">${esc(title)}</h2>
  <input type="hidden" name="kind" value="${esc(kind)}">
  ${listing ? `<input type="hidden" name="listing_id" value="${listing.id}"><input type="hidden" name="listing_code" value="${esc(listing.code)}">` : ''}
  <div class="hp" aria-hidden="true"><label>Website <input name="website" tabindex="-1" autocomplete="off"></label></div>
  <div class="f-row">
    <label class="f"><span>Your name</span><input name="name" required autocomplete="name"></label>
    <label class="f"><span>Best way to reach you</span>
      <select name="contact_pref"><option>WhatsApp</option><option>LINE</option><option>Email</option><option>Phone call</option></select></label>
  </div>
  <div class="f-row">
    <label class="f"><span>WhatsApp / phone / LINE ID</span><input name="phone" required autocomplete="tel"></label>
    <label class="f"><span>Email <em>(optional)</em></span><input name="email" type="email" autocomplete="email"></label>
  </div>
  ${owner ? `
  <div class="f-row">
    <label class="f"><span>Condo / project name</span><input name="budget" placeholder="e.g. building name and unit size"></label>
    <label class="f"><span>Nearest station</span><select name="station"><option value="">Choose</option>${STATIONS.map((s) => `<option value="${s.slug}">${LINES[s.line].short} ${esc(s.name)}</option>`).join('')}</select></label>
  </div>
  <div class="f-row">
    <label class="f"><span>I want to</span><select name="bedrooms"><option>Rent it out</option><option>Sell it</option><option>Rent or sell</option></select></label>
    <label class="f"><span>Available from</span><input name="move_in" type="date"></label>
  </div>` : listing ? `
  <div class="f-row">
    <label class="f"><span>Move-in date</span><input name="move_in" type="date"></label>
    <label class="f"><span>Viewing</span><select name="bedrooms"><option>In person</option><option>Video call</option><option>Not sure yet</option></select></label>
  </div>` : `
  <div class="f-row">
    <label class="f"><span>Station or area</span><select name="station"><option value="">Anywhere on the map</option>${STATIONS.map((s) => `<option value="${s.slug}"${s.slug === station ? ' selected' : ''}>${LINES[s.line].short} ${esc(s.name)}</option>`).join('')}</select></label>
    <label class="f"><span>Bedrooms</span><select name="bedrooms"><option>Studio</option><option selected>1 bed</option><option>2 beds</option><option>3+ beds</option></select></label>
  </div>
  <div class="f-row">
    <label class="f"><span>Budget (THB)</span><input name="budget" placeholder="e.g. 20,000–30,000 / month"></label>
    <label class="f"><span>Move-in date</span><input name="move_in" type="date"></label>
  </div>`}
  <label class="f"><span>Message <em>(optional)</em></span><textarea name="message" rows="3" placeholder="${owner ? 'Floor, view, furniture, price you have in mind…' : listing ? `I’m interested in ${esc(listing.code)}…` : 'Work location, pets, must-haves…'}"></textarea></label>
  <label class="consent-line"><input type="checkbox" name="pdpa" required><span>I agree that Macross Asset may contact me about this request (<a href="/privacy">privacy policy</a>).</span></label>
  <button class="btn btn-ink btn-lg" type="submit">${owner ? 'Send my condo details' : listing ? `Ask about ${esc(listing.code)}` : 'Send my request'}</button>
  <p class="form-msg" role="status" aria-live="polite"></p>
</form>`;
}

const contactBand = (s, heading = 'Prefer to chat? We reply in English.') => `
<section class="band band-ink">
  <div class="wrap band-in">
    <div><h2 class="h2 light">${esc(heading)}</h2><p class="lede light">Send us the station you need and your budget. We’ll come back with condos that fit.</p></div>
    <div class="band-actions">
      <a class="btn btn-wa btn-lg" href="${waLink(s.whatsapp, 'Hi Macross Asset, I am looking for a condo in Bangkok.')}" data-track="click_whatsapp" target="_blank" rel="noopener">WhatsApp ${esc(s.whatsapp)}</a>
      <a class="btn btn-line btn-lg" href="${lineLink(s.line_id)}" data-track="click_line" target="_blank" rel="noopener">LINE ${esc(s.line_id)}</a>
    </div>
  </div>
</section>`;

// ---------- pages ----------
export function homePage({ s, base, featured, counts, total, all = {}, photos = {} }) {
  const act = activeStations(all);
  const body = `
<section class="hero">
  <div class="wrap">
    <div class="hero-copy">
      <h1 class="h1">${esc(s.hero_title)}</h1>
      <p class="lede">${esc(s.hero_sub)}</p>
      <ul class="hero-proof"><li>English-speaking agent</li><li>${act.list.length} stations on the BTS &amp; MRT</li><li>Rent or buy, every budget</li></ul>
    </div>
    <div class="hero-panel">
      <div class="deal-toggle" role="tablist" aria-label="Rent or buy">
        <button role="tab" aria-selected="true" data-deal="rent">Rent</button>
        <button role="tab" aria-selected="false" data-deal="sale">Buy</button>
        <span class="hero-hint">Search by station</span>
      </div>
      <div data-linemap>${lineMap(counts, 'rent', all)}</div>
      <form class="quick" action="/condos" method="get" data-search>
        <input type="hidden" name="deal" value="rent">
        <label><span>Bedrooms</span><select name="bed"><option value="">Any</option><option value="0">Studio</option><option value="1">1</option><option value="2">2</option><option value="3">3+</option></select></label>
        <label><span>Max budget (THB)</span><input name="max" inputmode="numeric" placeholder="No limit"></label>
        <label class="quick-q"><span>Search</span><input name="q" type="search" placeholder="Search building or keyword, e.g. Noble, pet friendly"></label>
        <button class="btn btn-ink" type="submit"><svg class="ic-search" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M10 3a7 7 0 0 1 5.6 11.2l5.1 5.1-1.4 1.4-5.1-5.1A7 7 0 1 1 10 3Zm0 2a5 5 0 1 0 0 10 5 5 0 0 0 0-10Z"/></svg>Search${total ? ` ${total} condos` : ''}</button>
      </form>
    </div>
  </div>
</section>

<section class="sec">
  <div class="wrap">
    <div class="sec-head"><h2 class="h2">Available now</h2><a class="link" href="/condos?deal=rent">See all condos</a></div>
    ${featured.length ? `<div class="marquee" data-marquee tabindex="0" aria-label="Available condos, scrolling. Hover or touch to pause."><div class="marquee-track" data-marquee-track>${featured.map(listingCard).join('')}</div></div>` : `<p class="empty">New listings are being added. Message us on WhatsApp and we’ll send you what’s available today.</p>`}
  </div>
</section>

<section class="sec sec-tint">
  <div class="wrap two">
    <div>
      <h2 class="h2">From first message to keys</h2>
      <p class="lede">Moving to a new city is enough work. We keep the condo part simple and in English.</p>
    </div>
    <ol class="steps">
      <li><h3>Tell us your station and budget</h3><p>On WhatsApp, LINE or the form. Work address and pets help too.</p></li>
      <li><h3>Get a shortlist</h3><p>Real photos, the walking time to the station and the full monthly cost.</p></li>
      <li><h3>View in person or by video</h3><p>Still abroad? We walk you through the room on a live video call.</p></li>
      <li><h3>Sign and move in</h3><p>We check the lease with you, handle the deposit receipt and the TM30 address report.</p></li>
    </ol>
  </div>
</section>

<section class="sec">
  <div class="wrap">
    <div class="sec-head"><h2 class="h2">Neighbourhoods we know well</h2><a class="link" href="/areas">All area guides</a></div>
    <div class="areas">
      ${act.list.map((st) => `<a class="area area-${st.line} area-photo" href="/area/${st.slug}">${areaMedia(st, photos)}<span class="area-line">${LINES[st.line].short} · ${all[st.slug]} listing${all[st.slug] > 1 ? 's' : ''}</span><h3>${esc(st.name)}</h3><p>${esc(st.lead)}</p></a>`).join('')}
    </div>
  </div>
</section>

<section class="sec sec-owner">
  <div class="wrap two">
    <div><h2 class="h2">Own a condo near the BTS or MRT?</h2><p class="lede">We list it in English for tenants and buyers who are relocating to Bangkok, take the photos, and handle viewings.</p></div>
    <div class="owner-cta"><a class="btn btn-ink btn-lg" href="/list-your-condo">List your condo</a></div>
  </div>
</section>

${s.review_list && s.review_list.length ? `<section class="sec sec-reviews">
  <div class="wrap">
    <h2 class="h2">What clients say</h2>
    <div class="reviews">${s.review_list.map((r) => `<figure class="review"><blockquote>“${esc(r.text)}”</blockquote><figcaption><b>${esc(r.name)}</b>${r.role ? `<span>${esc(r.role)}</span>` : ''}</figcaption></figure>`).join('')}</div>
    ${s.gbp_url ? `<p><a class="link" href="${esc(s.gbp_url)}" target="_blank" rel="noopener">Read our Google reviews</a></p>` : ''}
  </div>
</section>` : ''}
<section class="sec">
  <div class="wrap two two-faq">
    <div><h2 class="h2">Questions people ask before moving</h2><p class="lede"><a class="link" href="/faq">Read all answers</a></p></div>
    ${faqBlock(s.faq_list, 4)}
  </div>
</section>
${contactBand(s)}`;
  return layout({
    s, base, path: '/',
    title: 'Condos for rent & sale near BTS & MRT, Bangkok',
    description: `English-speaking condo agent in Bangkok. Condos for rent and sale near BTS Asok, Phrom Phong, Thong Lo, Ekkamai, On Nut and MRT Rama 9. WhatsApp ${s.whatsapp}.`,
    body,
    schemas: [faqSchema(s.faq_list)],
  });
}

export function listingsPage({ s, base, listings, q, path }) {
  const st = stationBySlug(q.station);
  const dealWord = q.deal === 'sale' ? 'for sale' : 'for rent';
  const h1 = `Condos ${dealWord}${st ? ` near ${LINES[st.line].short} ${st.name}` : ' near BTS & MRT'}`;
  const sel = (a, b) => (String(a) === String(b) ? ' selected' : '');
  const body = `
<section class="page-head">
  <div class="wrap">
    <nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a><span>/</span><span>${esc(h1)}</span></nav>
    <h1 class="h1 h1-sm">${esc(h1)}</h1>
    <p class="lede">${listings.length} condo${listings.length === 1 ? '' : 's'} found${st ? `. <a class="link" href="/area/${st.slug}">Living near ${esc(st.name)}</a>` : ''}</p>
  </div>
</section>
<section class="sec sec-tight">
  <div class="wrap">
    <form class="filters" method="get" action="/condos" data-search>
      <label><span>Rent or buy</span><select name="deal"><option value="rent"${sel(q.deal, 'rent')}>Rent</option><option value="sale"${sel(q.deal, 'sale')}>Buy</option></select></label>
      <label><span>Station</span><select name="station"><option value="">All stations</option>
        <optgroup label="BTS Sukhumvit Line">${STATIONS.filter((x) => x.line === 'bts').map((x) => `<option value="${x.slug}"${sel(q.station, x.slug)}>${esc(x.name)}</option>`).join('')}</optgroup>
        <optgroup label="MRT Blue Line">${STATIONS.filter((x) => x.line === 'mrt').map((x) => `<option value="${x.slug}"${sel(q.station, x.slug)}>${esc(x.name)}</option>`).join('')}</optgroup>
        <optgroup label="Airport Rail Link">${STATIONS.filter((x) => x.line === 'arl').map((x) => `<option value="${x.slug}"${sel(q.station, x.slug)}>${esc(x.name)}</option>`).join('')}</optgroup></select></label>
      <label><span>Bedrooms</span><select name="bed"><option value="">Any</option><option value="0"${sel(q.bed, '0')}>Studio</option><option value="1"${sel(q.bed, '1')}>1</option><option value="2"${sel(q.bed, '2')}>2</option><option value="3"${sel(q.bed, '3')}>3+</option></select></label>
      <label><span>Max price (THB)</span><input name="max" inputmode="numeric" value="${esc(q.max || '')}" placeholder="No limit"></label>
      <label><span>Walk to station</span><select name="walk"><option value="">Any</option><option value="5"${sel(q.walk, '5')}>Up to 5 min</option><option value="10"${sel(q.walk, '10')}>Up to 10 min</option></select></label>
      <label class="chk"><input type="checkbox" name="pets" value="1"${q.pets ? ' checked' : ''}> Pets allowed</label>
      <label class="f-q"><span>Search</span><input name="q" type="search" value="${esc(q.q || '')}" placeholder="Search building, bathtub, high floor…"></label>
      <label><span>Sort</span><select name="sort"><option value="new">Newest</option><option value="price_asc"${sel(q.sort, 'price_asc')}>Price: low to high</option><option value="price_desc"${sel(q.sort, 'price_desc')}>Price: high to low</option><option value="walk"${sel(q.sort, 'walk')}>Closest to station</option></select></label>
      <button class="btn btn-ink" type="submit">Search</button>
    </form>
    ${listings.length ? `<div class="grid">${listings.map(listingCard).join('')}</div>` : `
    <div class="empty-box">
      <h2 class="h3">No condos match these filters yet.</h2>
      <p>Many rooms are never posted online. Send us what you need and we’ll check with owners in the building.</p>
      ${leadForm({ station: q.station, title: 'Ask us to search for you', compact: true })}
    </div>`}
  </div>
</section>
${contactBand(s)}`;
  return layout({
    s, base, path, canonical: `${base}/condos?deal=${q.deal}${st ? `&station=${st.slug}` : ''}`,
    title: h1,
    description: `${h1}. ${listings.length} listings with walking time to the station, real photos and an English-speaking agent. Contact us on WhatsApp or LINE.`,
    body,
    noindex: !!(q.q || q.max || q.bed || q.walk || q.pets || (q.sort && q.sort !== 'new')),
    schemas: [breadcrumbSchema(base, [{ name: 'Home', path: '/' }, { name: h1, path: `/condos?deal=${q.deal}` }])],
  });
}

export function listingPage({ s, base, l, similar }) {
  const st = stationBySlug(l.station);
  const imgs = parseImages(l.images);
  const msg = `Hi Macross Asset, I'm interested in ${l.code} (${l.title}). Is it still available?`;
  const facts = [
    ['Listing code', l.code],
    ['Availability', availText(l)],
    ['Bedrooms', bedLabel(l.bedrooms)],
    ['Bathrooms', l.bathrooms || ''],
    ['Size', l.size_sqm ? `${l.size_sqm} sqm` : ''],
    ['Long-term lease (12 months)', l.rent_short_price && l.rent_price ? `฿${fmtTHB(l.rent_price)} / month` : ''],
    ['Short-term lease', l.rent_short_price && l.rent_price ? `฿${fmtTHB(l.rent_short_price)} / month (${l.rent_short_months || 6} months)` : ''],
    ['Rent per sqm', l.size_sqm && l.rent_price ? `฿${fmtTHB(Math.round(l.rent_price / l.size_sqm))} / month` : ''],
    ['Price per sqm', l.size_sqm && l.sale_price ? `฿${fmtTHB(Math.round(l.sale_price / l.size_sqm))}` : ''],
    ['Floor', l.floor],
    ['Furniture', l.furnished],
    ['Pets', l.pets ? 'Allowed' : ''],
    ['Building', l.project && !/^\[/.test(l.project) ? l.project : ''],
    ['Station', st ? `${LINES[st.line].short} ${st.name}${l.walk_min ? `, ${l.walk_min} min walk` : ''}` : ''],
  ].filter(([, v]) => v !== '' && v != null);
  const features = String(l.features || '').split(',').map((x) => x.trim()).filter(Boolean);
  const mapQ = l.lat && l.lng ? `${l.lat},${l.lng}` : l.map_query && !/^\[/.test(l.map_query) ? l.map_query : st ? `${LINES[st.line].short} ${st.name} station Bangkok` : '';
  const body = `
<div id="pv" data-listing-id="${l.id}" data-station="${esc(l.station || '')}" data-code="${esc(l.code)}" data-price="${l.rent_price || l.sale_price || ''}" hidden></div>
<section class="page-head page-head-tight">
  <div class="wrap">
    <nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a><span>/</span><a href="/condos?deal=${l.deal === 'sale' ? 'sale' : 'rent'}">Condos</a>${st ? `<span>/</span><a href="/area/${st.slug}">${esc(st.name)}</a>` : ''}<span>/</span><span>${esc(l.code)}</span></nav>
  </div>
</section>
<section class="sec sec-tight">
  <div class="wrap">
    ${gallery(l, imgs)}
    <div class="detail">
      <div class="detail-main">
        <div class="card-badges static">${dealBadge(l)}</div>
        <h1 class="h1 h1-sm">${esc(l.title)}</h1>
        ${stationTag(l.station, l.walk_min)}
        <p class="answer">${esc(listingSummary(l))}</p>
        <dl class="facts">${facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
        ${l.description ? `<h2 class="h3">About this condo</h2><div class="prose">${esc(l.description).split(/\n{2,}/).map((p) => `<p>${p.replace(/\n/g, '<br>')}</p>`).join('')}</div>` : ''}
        ${features.length ? `<h2 class="h3">Facilities and features</h2><ul class="tags">${features.map((f) => `<li>${esc(f)}</li>`).join('')}</ul>` : ''}
        ${mapQ ? `<h2 class="h3">Location</h2><div class="map"><iframe title="Map" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="https://www.google.com/maps?q=${encodeURIComponent(mapQ)}&amp;output=embed"></iframe></div>` : ''}
      </div>
      <aside class="detail-side">
        <div class="side-card">
          <div class="side-price">${priceHTML(l)}</div>
          <a class="btn btn-wa btn-block" href="${waLink(s.whatsapp, msg)}" data-track="click_whatsapp" target="_blank" rel="noopener">Ask on WhatsApp</a>
          <a class="btn btn-line btn-block" href="${lineMsgLink(s.line_id, msg)}" data-track="click_line" target="_blank" rel="noopener">Ask on LINE ${esc(s.line_id)}</a>
          ${imgs.length ? '' : `<a class="btn btn-ghost btn-block" href="${waLink(s.whatsapp, `Hi Macross Asset, could you send photos or a video tour of ${l.code} (${l.title})?`)}" data-track="click_whatsapp" target="_blank" rel="noopener">Ask for photos &amp; video tour</a>`}
          <button class="btn btn-ghost btn-block save-wide" type="button" data-save="${esc(l.code)}" data-title="${esc(l.title)}" data-url="/condo/${esc(l.slug)}" aria-pressed="false">Save to shortlist</button>
          <p class="side-note">Mention code <b>${esc(l.code)}</b> so we can answer quickly.</p>
        </div>
        ${leadForm({ listing: l, title: 'Book a viewing', compact: true })}
      </aside>
    </div>
  </div>
</section>
${similar.length ? `<section class="sec sec-tint"><div class="wrap"><div class="sec-head"><h2 class="h2">More condos near ${st ? esc(st.name) : 'the BTS'}</h2>${st ? `<a class="link" href="/area/${st.slug}">Area guide</a>` : ''}</div><div class="grid">${similar.map(listingCard).join('')}</div></div></section>` : ''}
<div class="mobile-ask"><a class="btn btn-wa btn-block" href="${waLink(s.whatsapp, msg)}" data-track="click_whatsapp" target="_blank" rel="noopener">Ask about ${esc(l.code)} on WhatsApp</a></div>`;
  return layout({
    s, base, path: `/condo/${l.slug}`,
    title: `${l.title} (${l.code})`,
    description: listingSummary(l),
    ogImage: imgs[0] ? (imgs[0].startsWith('/') ? base + imgs[0] : imgs[0]) : undefined,
    body,
    noindex: l.status === 'hidden',
    schemas: [
      listingSchema(l, base, s),
      breadcrumbSchema(base, [{ name: 'Home', path: '/' }, { name: 'Condos', path: '/condos?deal=rent' }, ...(st ? [{ name: st.name, path: `/area/${st.slug}` }] : []), { name: l.code, path: `/condo/${l.slug}` }]),
    ],
  });
}

export function areaPage({ s, base, st, area, rent, sale, stats }) {
  const line = LINES[st.line];
  const lead = area?.lead || st.lead;
  const intro = area?.intro || st.intro;
  const faqs = [];
  if (stats.rentCount >= 2 && stats.rentMin)
    faqs.push({ q: `How much is a condo for rent near ${line.short} ${st.name}?`, a: `Our current listings near ${line.short} ${st.name} range from ${fmtTHB(stats.rentMin)} to ${fmtTHB(stats.rentMax)} THB per month (${stats.rentCount} condos, updated ${stats.updated}). Prices depend on size, floor, building age and walking time to the station.` });
  if (stats.saleCount >= 2 && stats.saleMin)
    faqs.push({ q: `How much does a condo cost to buy near ${line.short} ${st.name}?`, a: `Our current sale listings near ${line.short} ${st.name} range from ${fmtTHB(stats.saleMin)} to ${fmtTHB(stats.saleMax)} THB (${stats.saleCount} condos, updated ${stats.updated}).` });
  faqs.push({ q: `Is ${st.name} a good area for expats?`, a: `${lead} ${intro}` });
  faqs.push({ q: `How do I find a condo near ${line.short} ${st.name}?`, a: `Send ${s.site_name} your budget, number of bedrooms and move-in date on WhatsApp (${s.whatsapp}) or LINE (${s.line_id}). We reply in English with condos near ${st.name}, including the walking time to the station.` });
  const body = `
<section class="page-head area-head area-head-${st.line}${st.img ? ' area-head-photo' : ''}"${st.img ? ` style="--area-img:url('${st.img}')"` : ''}>
  <div class="wrap">
    <nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a><span>/</span><a href="/areas">Areas</a><span>/</span><span>${esc(st.name)}</span></nav>
    <p class="area-line-lg"><i style="background:${line.color}"></i>${esc(line.name)} · ${esc(st.code)}</p>
    <h1 class="h1 h1-sm">Condos near ${esc(line.short)} ${esc(st.name)}</h1>
    <p class="lede">${esc(lead)}</p>
  </div>
</section>
<section class="sec sec-tight">
  <div class="wrap two two-area">
    <div class="prose"><h2 class="h3">Living near ${esc(st.name)}</h2>${esc(intro).split(/\n{2,}/).map((p) => `<p>${p}</p>`).join('')}</div>
    <div class="stat-box">
      <div><b>${stats.rentCount}</b><span>for rent now</span></div>
      <div><b>${stats.saleCount}</b><span>for sale now</span></div>
      ${stats.rentMin ? `<div><b>฿${fmtTHB(stats.rentMin)}</b><span>lowest rent / month</span></div>` : ''}
      <a class="btn btn-wa btn-block" href="${waLink(s.whatsapp, `Hi, I'm looking for a condo near ${line.short} ${st.name}.`)}" data-track="click_whatsapp" target="_blank" rel="noopener">Ask about ${esc(st.name)}</a>
    </div>
  </div>
</section>
<section class="sec sec-tight">
  <div class="wrap">
    <div class="sec-head"><h2 class="h2">For rent near ${esc(st.name)}</h2><a class="link" href="/condos?deal=rent&amp;station=${st.slug}">Filter these</a></div>
    ${rent.length ? `<div class="grid">${rent.map(listingCard).join('')}</div>` : `<p class="empty">No rentals posted here right now. Owners often have rooms that aren’t online yet. <a class="link" href="/contact">Ask us to check</a>.</p>`}
  </div>
</section>
${sale.length ? `<section class="sec sec-tight"><div class="wrap"><div class="sec-head"><h2 class="h2">For sale near ${esc(st.name)}</h2><a class="link" href="/condos?deal=sale&amp;station=${st.slug}">Filter these</a></div><div class="grid">${sale.map(listingCard).join('')}</div></div></section>` : ''}
<section class="sec sec-tint">
  <div class="wrap two two-faq">
    <div><h2 class="h2">${esc(st.name)}: quick answers</h2></div>
    ${faqBlock(faqs)}
  </div>
</section>
${contactBand(s, `Looking near ${st.name}? Message us.`)}`;
  return layout({
    s, base, path: `/area/${st.slug}`,
    title: `Condos for rent & sale near ${line.short} ${st.name}, Bangkok`,
    description: `${lead} ${stats.rentCount} condos for rent and ${stats.saleCount} for sale near ${line.short} ${st.name}. English-speaking agent – WhatsApp ${s.whatsapp}.`,
    body,
    schemas: [
      faqSchema(faqs),
      breadcrumbSchema(base, [{ name: 'Home', path: '/' }, { name: 'Areas', path: '/areas' }, { name: st.name, path: `/area/${st.slug}` }]),
      { '@context': 'https://schema.org', '@type': 'Place', name: `${line.short} ${st.name} station area, Bangkok`, containedInPlace: { '@type': 'City', name: 'Bangkok' } },
    ],
  });
}

export function areasPage({ s, base, counts, photos = {} }) {
  const act = activeStations(counts);
  const card = (st) => `<a class="area area-${st.line} area-photo" href="/area/${st.slug}">${areaMedia(st, photos)}<span class="area-line">${LINES[st.line].short} · ${counts[st.slug] || 0} listing${(counts[st.slug] || 0) === 1 ? '' : 's'}</span><h3>${esc(st.name)}</h3><p>${esc(st.lead)}</p></a>`;
  const bts = act.bts.filter((x) => counts[x.slug]);
  const mrt = act.mrt.filter((x) => counts[x.slug]);
  const rest = STATIONS.filter((x) => !counts[x.slug]);
  const body = `
<section class="page-head"><div class="wrap">
  <nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a><span>/</span><span>Areas</span></nav>
  <h1 class="h1 h1-sm">Bangkok area guides by station</h1>
  <p class="lede">Pick a station to see what living there is like and every condo we have near it right now.</p>
</div></section>
<section class="sec sec-tight"><div class="wrap">
  ${bts.length ? `<h2 class="h3 line-h"><i class="dot dot-bts"></i>BTS Sukhumvit Line</h2><div class="areas">${bts.map(card).join('')}</div>` : ''}
  ${mrt.length ? `<h2 class="h3 line-h"><i class="dot dot-mrt"></i>MRT Blue Line</h2><div class="areas">${mrt.map(card).join('')}</div>` : ''}
  ${act.other.length ? `<h2 class="h3 line-h">Airport Rail Link</h2><div class="areas">${act.other.map(card).join('')}</div>` : ''}
  ${rest.length ? `<h2 class="h3 line-h">Other areas we cover (ask us)</h2><div class="areas">${rest.map(card).join('')}</div>` : ''}
</div></section>
${contactBand(s)}`;
  return layout({ s, base, path: '/areas', title: 'Bangkok area guides for expats – BTS & MRT stations', description: `Where to live in Bangkok near the BTS and MRT: ${act.list.map((x) => x.name).join(', ')}.`, body, schemas: [breadcrumbSchema(base, [{ name: 'Home', path: '/' }, { name: 'Areas', path: '/areas' }])] });
}

export function ownersPage({ s, base }) {
  const body = `
<section class="page-head"><div class="wrap">
  <nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a><span>/</span><span>List your condo</span></nav>
  <h1 class="h1 h1-sm">Rent or sell your condo to people moving to Bangkok</h1>
  <p class="lede">Most of our clients are foreign professionals and retirees looking near the BTS and MRT. We present your condo in English and handle the questions, viewings and paperwork.</p>
</div></section>
<section class="sec sec-tight"><div class="wrap two two-form">
  <div>
    <h2 class="h3">What we do for owners</h2>
    <ul class="ticks">
      <li>Photograph the unit and write the listing in English</li>
      <li>Promote it on our website, Facebook and TikTok</li>
      <li>Screen tenants and arrange viewings around your schedule</li>
      <li>Prepare the lease, inventory list and deposit receipt</li>
      <li>Help with the TM30 report after the tenant moves in</li>
    </ul>
    <p class="muted">Fees and terms: ${esc(s.owner_terms)}</p>
    <p>Prefer LINE? Add <a class="link" href="${lineLink(s.line_id)}" data-track="click_line" target="_blank" rel="noopener">${esc(s.line_id)}</a> and send photos of your room.</p>
  </div>
  ${leadForm({ kind: 'owner', title: 'Tell us about your condo' })}
</div></section>`;
  return layout({ s, base, path: '/list-your-condo', title: 'List your condo for rent or sale – Sukhumvit & Rama 9', description: 'Owners near BTS Asok–On Nut and MRT Sukhumvit–Thailand Cultural Centre: list your condo with an English-speaking agent who works with expat tenants and buyers.', body });
}

export function faqPage({ s, base }) {
  const body = `
<section class="page-head"><div class="wrap">
  <nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a><span>/</span><span>FAQ</span></nav>
  <h1 class="h1 h1-sm">Renting and buying a condo in Bangkok: your questions answered</h1>
  <p class="lede">Short, practical answers for people moving to Bangkok. Ask us anything else on WhatsApp.</p>
</div></section>
<section class="sec sec-tight"><div class="wrap narrow">${faqBlock(s.faq_list)}</div></section>
${contactBand(s)}`;
  return layout({ s, base, path: '/faq', title: 'FAQ: renting & buying a condo in Bangkok as a foreigner', description: 'Deposits, leases, documents, TM30 and foreign ownership rules for condos in Bangkok, answered by an English-speaking agent.', body, schemas: [faqSchema(s.faq_list), breadcrumbSchema(base, [{ name: 'Home', path: '/' }, { name: 'FAQ', path: '/faq' }])] });
}

export function aboutPage({ s, base }) {
  const body = `
<section class="page-head"><div class="wrap">
  <nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a><span>/</span><span>About</span></nav>
  <h1 class="h1 h1-sm">About ${esc(s.site_name)}</h1>
</div></section>
<section class="sec sec-tight"><div class="wrap narrow prose">
  <img class="about-banner" src="/assets/brand/banner.jpg" alt="${esc(s.site_name)} – Property, investment, advisory" loading="lazy">
  ${esc(s.about_text).split(/\n{2,}/).map((p) => `<p>${p}</p>`).join('')}
  <h2 class="h3">How to reach us</h2>
  <p>WhatsApp and phone: <a href="${telLink(s.phone)}" data-track="click_phone">${esc(s.phone)}</a><br>LINE: <a href="${lineLink(s.line_id)}" data-track="click_line" target="_blank" rel="noopener">${esc(s.line_id)}</a>${s.email ? `<br>Email: <a href="mailto:${esc(s.email)}" data-track="click_email">${esc(s.email)}</a>` : ''}</p>
</div></section>
${contactBand(s)}`;
  return layout({ s, base, path: '/about', title: `About ${s.site_name}`, description: s.about_text.slice(0, 155), body });
}

export function contactPage({ s, base }) {
  const body = `
<section class="page-head"><div class="wrap">
  <nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a><span>/</span><span>Contact</span></nav>
  <h1 class="h1 h1-sm">Contact us</h1>
  <p class="lede">The fastest way is WhatsApp or LINE. You can also send the form and we’ll message you.</p>
</div></section>
<section class="sec sec-tight"><div class="wrap two two-form">
  <div class="contact-list">
    <a class="c-item" href="${waLink(s.whatsapp, 'Hi Macross Asset, I am looking for a condo in Bangkok.')}" data-track="click_whatsapp" target="_blank" rel="noopener"><b>WhatsApp</b><span>${esc(s.whatsapp)}</span></a>
    <a class="c-item" href="${lineLink(s.line_id)}" data-track="click_line" target="_blank" rel="noopener"><b>LINE Official Account</b><span>${esc(s.line_id)}</span></a>
    <a class="c-item" href="${telLink(s.phone)}" data-track="click_phone"><b>Phone</b><span>${esc(s.phone)}</span></a>
    ${s.email ? `<a class="c-item" href="mailto:${esc(s.email)}" data-track="click_email"><b>Email</b><span>${esc(s.email)}</span></a>` : ''}
    ${s.facebook ? `<a class="c-item" href="${esc(s.facebook)}" target="_blank" rel="noopener"><b>Facebook</b><span>macrossasset</span></a>` : ''}
    ${s.geo_lat && s.geo_lng ? `<div class="map"><iframe title="Office map" loading="lazy" src="https://www.google.com/maps?q=${encodeURIComponent(s.geo_lat + ',' + s.geo_lng)}&amp;output=embed"></iframe></div>` : ''}
  </div>
  ${leadForm({ title: 'Send us your requirements' })}
</div></section>`;
  return layout({ s, base, path: '/contact', title: 'Contact – English-speaking condo agent in Bangkok', description: `WhatsApp ${s.whatsapp}, LINE ${s.line_id}. Condos for rent and sale near BTS and MRT in Bangkok.`, body });
}

export function privacyPage({ s, base }) {
  const body = `<section class="page-head"><div class="wrap"><h1 class="h1 h1-sm">Privacy policy</h1></div></section>
<section class="sec sec-tight"><div class="wrap narrow prose">
<p>${esc(s.site_name)} collects the details you send in our forms (name, contact details, requirements) only to answer your request about renting, buying or listing a condo. We do not sell your data.</p>
<p>We count visits anonymously to understand which pages are useful. With your consent, we also use cookies from Meta, Google and TikTok to measure our advertising. You can change your choice at any time: <button class="btn btn-ghost" data-consent-reset>Change cookie settings</button></p>
<p>To ask us to see, correct or delete your data under Thailand’s Personal Data Protection Act (PDPA), contact us on WhatsApp ${esc(s.whatsapp)} or LINE ${esc(s.line_id)}${s.email ? ` or by email at ${esc(s.email)}` : ''}.</p>
</div></section>`;
  return layout({ s, base, path: '/privacy', title: 'Privacy policy', body });
}

export function thanksPage({ s, base }) {
  const body = `<section class="page-head"><div class="wrap narrow"><h1 class="h1 h1-sm">Thanks, we got your request.</h1><p class="lede">We’ll reply on the channel you chose. Want to talk now?</p>
<p class="band-actions"><a class="btn btn-wa btn-lg" href="${waLink(s.whatsapp)}" data-track="click_whatsapp">WhatsApp</a> <a class="btn btn-line btn-lg" href="${lineLink(s.line_id)}" data-track="click_line">LINE</a></p></div></section>`;
  return layout({ s, base, path: '/thanks', title: 'Thank you', body, noindex: true });
}

export function notFoundPage({ s, base, path }) {
  const body = `<section class="page-head"><div class="wrap narrow"><h1 class="h1 h1-sm">This page isn’t here.</h1><p class="lede">The listing may have been rented or sold. Browse what’s available now.</p><p><a class="btn btn-ink btn-lg" href="/condos?deal=rent">See condos for rent</a></p></div></section>`;
  return layout({ s, base, path, title: 'Page not found', body, noindex: true });
}
