import { esc, waLink, lineLink, telLink } from '../lib.js';
import { ldScript, orgSchema, websiteSchema } from '../seo.js';
import { STATIONS, CORE_STATIONS, LINES } from '../data.js';

export function layout({ s, base, path, title, description, body, schemas = [], ogImage, noindex = false, canonical }) {
  const fullTitle = title ? `${title} | ${s.site_name}` : `${s.site_name} – ${s.tagline}`;
  const canon = canonical || base + path;
  const cfg = {
    meta: s.meta_pixel_id || '',
    ga4: s.ga4_id || '',
    tiktok: s.tiktok_pixel_id || '',
    gads: s.google_ads_id || '',
  };
  const og = ogImage || `${base}/assets/og-cover.jpg`;
  const nav = [
    ['/condos?deal=rent', 'Rent'],
    ['/condos?deal=sale', 'Buy'],
    ['/areas', 'Areas'],
    ['/list-your-condo', 'Owners'],
    ['/faq', 'FAQ'],
  ];
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(fullTitle)}</title>
<meta name="description" content="${esc(description || s.hero_sub)}">
<link rel="canonical" href="${esc(canon)}">
${noindex ? '<meta name="robots" content="noindex, nofollow">' : '<meta name="robots" content="index, follow, max-image-preview:large">'}
${s.google_site_verification ? `<meta name="google-site-verification" content="${esc(s.google_site_verification)}">` : ''}
<meta name="geo.region" content="TH-10"><meta name="geo.placename" content="Bangkok">
${s.geo_lat && s.geo_lng ? `<meta name="geo.position" content="${esc(s.geo_lat)};${esc(s.geo_lng)}"><meta name="ICBM" content="${esc(s.geo_lat)}, ${esc(s.geo_lng)}">` : ''}
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(s.site_name)}">
<meta property="og:title" content="${esc(fullTitle)}">
<meta property="og:description" content="${esc(description || s.hero_sub)}">
<meta property="og:url" content="${esc(canon)}">
<meta property="og:image" content="${esc(og)}">
<meta property="og:locale" content="en_US">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0E1726">
<link rel="icon" href="/assets/brand/favicon.png" type="image/png"><link rel="apple-touch-icon" href="/assets/brand/favicon.png">
<link rel="alternate" type="text/plain" title="LLM summary" href="/llms.txt">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@500;600;700&family=Instrument+Sans:wght@400;500;600&display=swap" rel="stylesheet">
<link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Thai:wght@700&text=%E0%B8%81%E0%B8%82%E0%B8%87%E0%B8%8A%E0%B8%92%E0%B8%97%E0%B8%98%E0%B8%99%E0%B8%9A%E0%B8%9B%E0%B8%9E%E0%B8%A1%E0%B8%A2%E0%B8%A3%E0%B8%A5%E0%B8%A7%E0%B8%A8%E0%B8%A9%E0%B8%AA%E0%B8%AB%E0%B8%AD%E0%B8%B0%E0%B8%B1%E0%B8%B2%E0%B8%B4%E0%B8%B5%E0%B8%B8%E0%B8%B9%E0%B9%80%E0%B9%81%E0%B9%82%E0%B9%84%E0%B9%88%E0%B9%89%E0%B9%8C9&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/assets/site.css?v=2">
${ldScript(orgSchema(s, base))}
${path === '/' ? ldScript(websiteSchema(s, base)) : ''}
${schemas.filter(Boolean).map(ldScript).join('\n')}
<script>window.MA_CFG=${JSON.stringify(cfg)};</script>
<script src="/assets/site.js?v=2" defer></script>
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="hdr">
  <div class="wrap hdr-in">
    <a class="brand" href="/" aria-label="${esc(s.site_name)} home"><img src="/assets/brand/logo-header.png" alt="${esc(s.site_name)}" width="192" height="39"></a>
    <nav class="nav" aria-label="Main">
      ${nav.map(([h, t]) => `<a href="${h}"${path === h ? ' aria-current="page"' : ''}>${t}</a>`).join('')}
    </nav>
    <a class="btn btn-wa hdr-cta" href="${waLink(s.whatsapp, 'Hi Macross Asset, I am looking for a condo in Bangkok.')}" data-track="click_whatsapp" target="_blank" rel="noopener">WhatsApp us</a>
    <button class="menu-btn" aria-expanded="false" aria-controls="mnav" aria-label="Open menu"><span></span><span></span></button>
  </div>
  <nav id="mnav" class="mnav" hidden aria-label="Mobile">
    ${nav.map(([h, t]) => `<a href="${h}">${t}</a>`).join('')}
    <a href="/contact">Contact</a>
  </nav>
</header>
<main id="main">
${body}
</main>
<footer class="ftr">
  <div class="wrap ftr-grid">
    <div>
      <a class="brand brand-light" href="/"><img src="/assets/brand/logo-header.png" alt="${esc(s.site_name)}" width="216" height="44" loading="lazy"></a>
      <p class="ftr-about">${esc(s.tagline)}.</p>
      <address class="nap">
        ${s.address_street ? `${esc(s.address_street)}, ` : ''}${esc(s.address_locality)}${s.postal_code ? ` ${esc(s.postal_code)}` : ''}, Thailand<br>
        <a href="${telLink(s.phone)}" data-track="click_phone">${esc(s.phone)}</a> · LINE <a href="${lineLink(s.line_id)}" data-track="click_line" target="_blank" rel="noopener">${esc(s.line_id)}</a>
        ${s.email ? `<br><a href="mailto:${esc(s.email)}" data-track="click_email">${esc(s.email)}</a>` : ''}
      </address>
    </div>
    <div>
      <h2 class="ftr-h">BTS Sukhumvit Line</h2>
      <ul class="ftr-list">${CORE_STATIONS.filter((x) => x.line === 'bts').map((x) => `<li><a href="/area/${x.slug}">Condos near ${esc(x.name)}</a></li>`).join('')}</ul>
    </div>
    <div>
      <h2 class="ftr-h">MRT Blue Line</h2>
      <ul class="ftr-list">${CORE_STATIONS.filter((x) => x.line === 'mrt').map((x) => `<li><a href="/area/${x.slug}">Condos near ${esc(x.name)}</a></li>`).join('')}<li><a href="/areas">More areas</a></li></ul>
    </div>
    <div>
      <h2 class="ftr-h">Follow</h2>
      <ul class="ftr-list">
        ${s.facebook ? `<li><a href="${esc(s.facebook)}" target="_blank" rel="noopener">Facebook</a></li>` : ''}
        ${s.tiktok ? `<li><a href="${esc(s.tiktok)}" target="_blank" rel="noopener">TikTok</a></li>` : ''}
        ${s.instagram ? `<li><a href="${esc(s.instagram)}" target="_blank" rel="noopener">Instagram</a></li>` : ''}
        ${s.gbp_url ? `<li><a href="${esc(s.gbp_url)}" target="_blank" rel="noopener">Google reviews</a></li>` : ''}
        <li><a href="/about">About us</a></li>
        <li><a href="/contact">Contact</a></li>
      </ul>
    </div>
  </div>
  <p class="wrap ftr-credits">Area photos: ${STATIONS.filter((x) => x.credit).map((x) => `${esc(x.name)} – ${x.credit.file ? `<a href="https://commons.wikimedia.org/wiki/File:${encodeURIComponent(x.credit.file)}" target="_blank" rel="noopener nofollow">${esc(x.credit.by)}</a>` : esc(x.credit.by)} (${esc(x.credit.license)}, ${esc(x.credit.via)})`).join(' · ')}</p>
  <div class="wrap ftr-base"><span>© ${new Date().getFullYear()} ${esc(s.site_name)}. Listings are updated by our team; availability is confirmed when you contact us. <a href="/privacy">Privacy</a></span><a class="ftr-admin" href="/admin" rel="nofollow"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a5 5 0 0 0-5 5v3H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2h-1V7a5 5 0 0 0-5-5Zm-3 8V7a3 3 0 0 1 6 0v3H9Z"/></svg>Admin</a></div>
</footer>

<div class="dock" role="complementary" aria-label="Quick contact">
  <a class="dock-btn dock-wa" href="${waLink(s.whatsapp, 'Hi Macross Asset, I am looking for a condo in Bangkok.')}" data-track="click_whatsapp" target="_blank" rel="noopener">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3Z"/></svg>
    <span>WhatsApp</span></a>
  <a class="dock-btn dock-line" href="${lineLink(s.line_id)}" data-track="click_line" target="_blank" rel="noopener">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 3C6.5 3 2 6.6 2 11c0 4 3.5 7.3 8.3 7.9.3.1.8.2.9.5.1.3 0 .7 0 1l-.1.9c0 .3-.2 1 .9.5s6-3.5 8.2-6A7.4 7.4 0 0 0 22 11c0-4.4-4.5-8-10-8Zm-3.6 10.4H6.5a.5.5 0 0 1-.5-.5V9a.5.5 0 0 1 1 0v3.4h1.4a.5.5 0 0 1 0 1Zm2-.5a.5.5 0 0 1-1 0V9a.5.5 0 0 1 1 0v3.9Zm4.7 0a.5.5 0 0 1-.9.3l-2-2.7v2.4a.5.5 0 0 1-1 0V9a.5.5 0 0 1 .9-.3l2 2.7V9a.5.5 0 0 1 1 0v3.9Zm3.1-2.5a.5.5 0 0 1 0 1h-1.4v.9h1.4a.5.5 0 0 1 0 1h-1.9a.5.5 0 0 1-.5-.5V9a.5.5 0 0 1 .5-.5h1.9a.5.5 0 0 1 0 1h-1.4v.9h1.4Z"/></svg>
    <span>LINE</span></a>
  <a class="dock-btn dock-call" href="${telLink(s.phone)}" data-track="click_phone"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1A17 17 0 0 1 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1l-2.3 2.2Z"/></svg><span>Call</span></a>
</div>

<div class="shortlist" id="shortlist" hidden>
  <button class="sl-toggle" aria-expanded="false" aria-controls="sl-panel"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 5 6.4 5c2 0 3.3 1 4.1 2.2h3C14.3 6 15.6 5 17.6 5 21 5 23.1 8.4 21.6 11.8 19.5 16.4 12 21 12 21Z"/></svg>Shortlist <b data-sl-count>0</b></button>
  <div class="sl-panel" id="sl-panel" hidden>
    <h2>Your shortlist</h2>
    <p class="sl-help">Send these to us and we’ll check availability and arrange viewings.</p>
    <ul data-sl-list></ul>
    <div class="sl-actions">
      <a class="btn btn-wa btn-block" data-sl-wa data-track="click_whatsapp" target="_blank" rel="noopener" href="${waLink(s.whatsapp)}">Send on WhatsApp</a>
      <a class="btn btn-line btn-block" data-sl-line data-track="click_line" target="_blank" rel="noopener" href="${lineLink(s.line_id)}">Send on LINE</a>
      <button class="btn btn-ghost btn-block" data-sl-clear>Clear shortlist</button>
    </div>
  </div>
</div>
<script>window.MA_WA=${JSON.stringify(String(s.whatsapp).replace(/\D/g, '').replace(/^0/, '66'))};window.MA_LINE=${JSON.stringify(s.line_id)};</script>

<div class="consent" id="consent" hidden role="dialog" aria-live="polite" aria-label="Cookie consent">
  <p>We use cookies from Meta, Google and TikTok to measure ads and show you relevant listings. Anonymous visit counts are always collected. <a href="/privacy">Privacy policy</a></p>
  <div class="consent-actions"><button class="btn btn-ghost" data-consent="deny">Only necessary</button><button class="btn btn-ink" data-consent="allow">Accept all</button></div>
</div>
</body>
</html>`;
}
