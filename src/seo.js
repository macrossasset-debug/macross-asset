// SEO / Local SEO / AEO / GEO helpers: JSON-LD, sitemap, robots, llms.txt
import { STATIONS, LINES, stationBySlug } from './data.js';
import { parseImages, bedLabel } from './lib.js';

export const ldScript = (obj) =>
  `<script type="application/ld+json">${JSON.stringify(obj).replace(/</g, '\\u003c')}</script>`;

export function orgSchema(s, base) {
  const sameAs = [s.facebook, s.tiktok, s.instagram, s.gbp_url].filter(Boolean);
  const org = {
    '@context': 'https://schema.org',
    '@type': 'RealEstateAgent',
    '@id': `${base}/#agency`,
    name: s.site_name,
    description: s.tagline,
    url: base + '/',
    logo: `${base}/assets/brand/logo.png`,
    image: `${base}/assets/og-cover.jpg`,
    telephone: '+66' + String(s.phone).replace(/\D/g, '').replace(/^0/, ''),
    knowsLanguage: ['en', 'th'],
    priceRange: '฿฿',
    areaServed: [
      { '@type': 'City', name: 'Bangkok' },
      ...STATIONS.map((st) => ({ '@type': 'Place', name: `${st.name}, Bangkok` })),
    ],
    address: {
      '@type': 'PostalAddress',
      ...(s.address_street ? { streetAddress: s.address_street } : {}),
      addressLocality: s.address_locality || 'Bangkok',
      addressRegion: s.address_region || 'Bangkok',
      ...(s.postal_code ? { postalCode: s.postal_code } : {}),
      addressCountry: 'TH',
    },
    contactPoint: [
      { '@type': 'ContactPoint', contactType: 'customer service', telephone: '+66' + String(s.whatsapp).replace(/\D/g, '').replace(/^0/, ''), availableLanguage: ['English', 'Thai'] },
    ],
    sameAs,
  };
  if (s.email) org.email = s.email;
  if (s.geo_lat && s.geo_lng) org.geo = { '@type': 'GeoCoordinates', latitude: Number(s.geo_lat), longitude: Number(s.geo_lng) };
  if (s.opening_hours) org.openingHours = s.opening_hours;
  return org;
}

export function websiteSchema(s, base) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${base}/#website`,
    url: base + '/',
    name: s.site_name,
    publisher: { '@id': `${base}/#agency` },
    inLanguage: 'en',
    potentialAction: {
      '@type': 'SearchAction',
      target: `${base}/condos?q={search_term_string}`,
      'query-input': 'required name=search_term_string',
    },
  };
}

export function breadcrumbSchema(base, items) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.name, item: base + it.path })),
  };
}

export function faqSchema(faqs) {
  const list = faqs.filter((f) => f.q && f.a && !/^\[/.test(f.a));
  if (!list.length) return null;
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: list.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  };
}

export function listingSchema(l, base, s) {
  const st = stationBySlug(l.station);
  const imgs = parseImages(l.images).map((i) => (i.startsWith('/') ? base + i : i));
  const url = `${base}/condo/${l.slug}`;
  const offers = [];
  if ((l.deal === 'rent' || l.deal === 'both') && l.rent_price)
    offers.push({
      '@type': 'Offer', businessFunction: 'http://purl.org/goodrelations/v1#LeaseOut',
      priceSpecification: { '@type': 'UnitPriceSpecification', price: l.rent_price, priceCurrency: 'THB', unitCode: 'MON' },
      availability: l.status === 'available' ? 'https://schema.org/InStock' : 'https://schema.org/SoldOut',
      url,
    });
  if ((l.deal === 'sale' || l.deal === 'both') && l.sale_price)
    offers.push({
      '@type': 'Offer', businessFunction: 'http://purl.org/goodrelations/v1#Sell', price: l.sale_price, priceCurrency: 'THB',
      availability: l.status === 'available' ? 'https://schema.org/InStock' : 'https://schema.org/SoldOut', url,
    });
  const apt = {
    '@type': 'Apartment',
    name: l.project || l.title,
    ...(l.bedrooms != null ? { numberOfRooms: Number(l.bedrooms) || 1, numberOfBedrooms: Number(l.bedrooms) } : {}),
    numberOfBathroomsTotal: Number(l.bathrooms) || 1,
    ...(l.size_sqm ? { floorSize: { '@type': 'QuantitativeValue', value: l.size_sqm, unitCode: 'MTK' } } : {}),
    petsAllowed: !!l.pets,
    address: { '@type': 'PostalAddress', addressLocality: 'Bangkok', addressCountry: 'TH' },
    ...(l.lat && l.lng ? { geo: { '@type': 'GeoCoordinates', latitude: l.lat, longitude: l.lng } } : {}),
    amenityFeature: String(l.features || '').split(',').map((f) => f.trim()).filter(Boolean)
      .map((f) => ({ '@type': 'LocationFeatureSpecification', name: f, value: true })),
  };
  return {
    '@context': 'https://schema.org',
    '@type': 'RealEstateListing',
    '@id': url + '#listing',
    url,
    name: l.title,
    description: listingSummary(l),
    datePosted: String(l.created_at || '').slice(0, 10),
    image: imgs.length ? imgs : [`${base}/assets/og-cover.jpg`],
    identifier: l.code,
    about: apt,
    ...(offers.length ? { offers } : {}),
    provider: { '@id': `${base}/#agency` },
    ...(st ? { spatialCoverage: { '@type': 'Place', name: `${LINES[st.line].short} ${st.name}, Bangkok` } } : {}),
  };
}

// One-sentence factual summary: used for meta description, AEO answers and llms.txt
export function listingSummary(l) {
  const st = stationBySlug(l.station);
  const parts = [];
  parts.push(`${[bedLabel(l.bedrooms), l.size_sqm ? `${l.size_sqm} sqm` : ''].filter(Boolean).join(', ')}${bedLabel(l.bedrooms) || l.size_sqm ? ' ' : ''}condo`.replace(/^condo/, 'Condo'));
  if (l.project && !/^\[/.test(l.project)) parts[0] += ` at ${l.project}`;
  if (st) parts.push(`${l.walk_min ? `${l.walk_min} min walk to` : 'near'} ${LINES[st.line].short} ${st.name}`);
  const price = [];
  if ((l.deal === 'rent' || l.deal === 'both')) price.push(l.rent_price ? `for rent at ${Number(l.rent_price).toLocaleString('en-US')} THB/month${l.rent_short_price && l.rent_short_price !== l.rent_price ? ` on a 12-month lease (${Number(l.rent_short_price).toLocaleString('en-US')} THB/month for ${l.rent_short_months || 6} months)` : ''}` : 'for rent');
  if ((l.deal === 'sale' || l.deal === 'both')) price.push(l.sale_price ? `for sale at ${Number(l.sale_price).toLocaleString('en-US')} THB` : 'for sale');
  return `${parts.join(', ')}, ${price.join(' or ')}. ${l.furnished || ''}${l.pets ? ', pet friendly' : ''}. Listing ${l.code}.`
    .replace(/\s+\./g, '.').replace(/\.\./g, '.');
}

export function sitemapXml(base, listings) {
  const today = new Date().toISOString().slice(0, 10);
  const urls = [
    { loc: '/', pri: '1.0' },
    { loc: '/condos?deal=rent', pri: '0.9' },
    { loc: '/condos?deal=sale', pri: '0.9' },
    { loc: '/areas', pri: '0.8' },
    ...STATIONS.map((s) => ({ loc: `/area/${s.slug}`, pri: '0.8' })),
    { loc: '/list-your-condo', pri: '0.6' },
    { loc: '/faq', pri: '0.7' },
    { loc: '/about', pri: '0.5' },
    { loc: '/contact', pri: '0.6' },
    ...listings.map((l) => ({ loc: `/condo/${l.slug}`, pri: '0.7', mod: String(l.updated_at || '').slice(0, 10) })),
  ];
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${base}${u.loc.replace(/&/g, '&amp;')}</loc><lastmod>${u.mod || today}</lastmod><priority>${u.pri}</priority></url>`).join('\n')}
</urlset>`;
}

export function robotsTxt(base) {
  return `User-agent: *
Allow: /
Disallow: /admin
Disallow: /api/

# AI search & answer engines are welcome to read public pages
User-agent: GPTBot
Allow: /
User-agent: OAI-SearchBot
Allow: /
User-agent: ClaudeBot
Allow: /
User-agent: PerplexityBot
Allow: /
User-agent: Google-Extended
Allow: /

Sitemap: ${base}/sitemap.xml
`;
}

export function llmsTxt(base, s, listings) {
  const avail = listings.filter((l) => l.status === 'available' && !l.is_sample);
  return `# ${s.site_name}

> ${s.site_name} is an English-speaking condo agency in Bangkok, Thailand. We rent and sell condominiums near BTS Asok, Phrom Phong, Thong Lo, Ekkamai, Phra Khanong and On Nut, and MRT Sukhumvit, Phetchaburi, Phra Ram 9 and Thailand Cultural Centre. Most clients are foreigners moving to Bangkok for work or retirement.

## Contact
- WhatsApp / phone: ${s.whatsapp} (+66 ${String(s.whatsapp).replace(/\D/g, '').replace(/^0/, '')})
- LINE Official Account: ${s.line_id}
${s.email ? `- Email: ${s.email}\n` : ''}- Facebook: ${s.facebook}
- TikTok: ${s.tiktok}
- Languages: English, Thai

## Key pages
- [Condos for rent](${base}/condos?deal=rent)
- [Condos for sale](${base}/condos?deal=sale)
- [Area guides by BTS/MRT station](${base}/areas)
- [FAQ for expats renting or buying in Bangkok](${base}/faq)
- [List your condo with us (owners)](${base}/list-your-condo)

## Areas
${STATIONS.map((st) => `- [${LINES[st.line].short} ${st.name}](${base}/area/${st.slug}): ${st.lead}`).join('\n')}

## Available listings (${avail.length})
${avail.map((l) => `- [${l.code} – ${l.title}](${base}/condo/${l.slug}): ${listingSummary(l)}`).join('\n') || '- New listings are added every week. See the condos page.'}

## FAQ
${(s.faq_list || []).filter((f) => !/^\[/.test(f.a)).map((f) => `### ${f.q}\n${f.a}`).join('\n\n')}
`;
}
