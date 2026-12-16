/* Macross Asset – front-end: tracking, pixels (with consent), UI */
(function () {
  'use strict';
  var CFG = window.MA_CFG || {};
  var ss = window.sessionStorage, ls = window.localStorage;
  function get(store, k) { try { return store.getItem(k); } catch (e) { return null; } }
  function set(store, k, v) { try { store.setItem(k, v); } catch (e) {} }

  // ---- session + attribution (session only, no persistent ID) ----
  var sid = get(ss, 'ma_sid');
  if (!sid) { sid = Math.random().toString(36).slice(2) + Date.now().toString(36); set(ss, 'ma_sid', sid); }
  var params = new URLSearchParams(location.search);
  ['utm_source', 'utm_medium', 'utm_campaign'].forEach(function (k) { if (params.get(k)) set(ss, 'ma_' + k, params.get(k)); });
  if (params.get('fbclid') && !get(ss, 'ma_utm_source')) set(ss, 'ma_utm_source', 'facebook');
  if (params.get('gclid') && !get(ss, 'ma_utm_source')) { set(ss, 'ma_utm_source', 'google'); set(ss, 'ma_utm_medium', 'cpc'); }
  if (params.get('ttclid') && !get(ss, 'ma_utm_source')) set(ss, 'ma_utm_source', 'tiktok');
  if (get(ss, 'ma_ref') === null) set(ss, 'ma_ref', document.referrer || '');
  function attr() {
    return { sid: sid, ref: get(ss, 'ma_ref') || '', utm_source: get(ss, 'ma_utm_source') || '', utm_medium: get(ss, 'ma_utm_medium') || '', utm_campaign: get(ss, 'ma_utm_campaign') || '' };
  }

  function track(type, extra) {
    var body = Object.assign({ type: type, path: location.pathname + location.search }, attr(), extra || {});
    var data = JSON.stringify(body);
    if (navigator.sendBeacon) navigator.sendBeacon('/api/t', new Blob([data], { type: 'application/json' }));
    else fetch('/api/t', { method: 'POST', body: data, headers: { 'content-type': 'application/json' }, keepalive: true });
  }

  // ---- pixels ----
  var pixelsOn = false;
  function loadScript(src) { var s = document.createElement('script'); s.async = true; s.src = src; document.head.appendChild(s); }
  function loadPixels() {
    if (pixelsOn) return; pixelsOn = true;
    if (CFG.meta) {
      !function (f, b, e, v, n, t, s) { if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); }; if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = []; t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s); }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
      fbq('init', CFG.meta); fbq('track', 'PageView');
    }
    if (CFG.ga4 || CFG.gads) {
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () { dataLayer.push(arguments); };
      gtag('js', new Date());
      loadScript('https://www.googletagmanager.com/gtag/js?id=' + (CFG.ga4 || CFG.gads));
      if (CFG.ga4) gtag('config', CFG.ga4);
      if (CFG.gads) gtag('config', CFG.gads);
    }
    if (CFG.tiktok) {
      !function (w, d, t) { w.TiktokAnalyticsObject = t; var ttq = w[t] = w[t] || []; ttq.methods = ['page', 'track', 'identify', 'instances', 'debug', 'on', 'off', 'once', 'ready', 'alias', 'group', 'enableCookie', 'disableCookie']; ttq.setAndDefer = function (t, e) { t[e] = function () { t.push([e].concat(Array.prototype.slice.call(arguments, 0))); }; }; for (var i = 0; i < ttq.methods.length; i++) ttq.setAndDefer(ttq, ttq.methods[i]); ttq.instance = function (t) { for (var e = ttq._i[t] || [], n = 0; n < ttq.methods.length; n++) ttq.setAndDefer(e, ttq.methods[n]); return e; }; ttq.load = function (e, n) { var i = 'https://analytics.tiktok.com/i18n/pixel/events.js'; ttq._i = ttq._i || {}; ttq._i[e] = []; ttq._i[e]._u = i; ttq._t = ttq._t || {}; ttq._t[e] = +new Date(); ttq._o = ttq._o || {}; ttq._o[e] = n || {}; var o = d.createElement('script'); o.type = 'text/javascript'; o.async = !0; o.src = i + '?sdkid=' + e + '&lib=' + t; var a = d.getElementsByTagName('script')[0]; a.parentNode.insertBefore(o, a); }; ttq.load(CFG.tiktok); ttq.page(); }(window, document, 'ttq');
    }
  }
  // Map our events to each ad platform's standard events
  function pixel(evt, data) {
    if (!pixelsOn) return;
    data = data || {};
    var map = {
      listing_view: ['ViewContent', 'view_item', 'ViewContent'],
      search: ['Search', 'search', 'Search'],
      contact: ['Contact', 'contact', 'Contact'],
      lead: ['Lead', 'generate_lead', 'SubmitForm'],
    }[evt];
    if (!map) return;
    try {
      if (window.fbq) fbq('track', map[0], data.code ? { content_ids: [data.code], content_type: 'product', value: data.value || 0, currency: 'THB' } : data.method ? { content_name: data.method } : {});
      if (window.gtag) gtag('event', map[1], data.code ? { items: [{ item_id: data.code }], value: data.value || 0, currency: 'THB' } : data);
      if (window.ttq) ttq.track(map[2], data.code ? { content_id: data.code, content_type: 'product', value: data.value || 0, currency: 'THB' } : {});
    } catch (e) {}
  }

  // ---- consent (PDPA) ----
  var consent = get(ls, 'ma_consent');
  var hasPixels = CFG.meta || CFG.ga4 || CFG.tiktok || CFG.gads;
  var banner = document.getElementById('consent');
  if (consent === 'allow') loadPixels();
  else if (!consent && hasPixels && banner) banner.hidden = false;
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-consent]');
    if (b) { var v = b.getAttribute('data-consent'); set(ls, 'ma_consent', v); banner.hidden = true; if (v === 'allow') loadPixels(); }
    if (e.target.closest('[data-consent-reset]')) { try { ls.removeItem('ma_consent'); } catch (x) {} if (banner) banner.hidden = false; }
  });

  // ---- page events ----
  track('page_view');
  var pv = document.getElementById('pv');
  if (pv) {
    track('listing_view', { listing_id: pv.dataset.listingId, station: pv.dataset.station });
    pixel('listing_view', { code: pv.dataset.code, value: Number(pv.dataset.price) || 0 });
  }

  // contact clicks
  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-track]');
    if (!a) return;
    var type = a.getAttribute('data-track');
    track(type, pv ? { listing_id: pv.dataset.listingId, station: pv.dataset.station } : {});
    pixel('contact', { method: type.replace('click_', '') });
  });

  // search forms
  document.querySelectorAll('[data-search]').forEach(function (f) {
    f.addEventListener('submit', function () {
      var fd = new FormData(f);
      track('search', { station: fd.get('station') || '', meta: { deal: fd.get('deal'), bed: fd.get('bed'), max: fd.get('max'), q: fd.get('q') } });
      pixel('search', { search_term: fd.get('q') || fd.get('station') || '' });
    });
  });
  // station clicks on the map count as a search
  document.querySelectorAll('.lm-stop, .chip').forEach(function (a) {
    a.addEventListener('click', function () {
      var st = new URL(a.href, location.href).searchParams.get('station');
      track('search', { station: st, meta: { via: 'map' } });
    });
  });

  // lead forms
  document.querySelectorAll('[data-lead-form]').forEach(function (f) {
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var msg = f.querySelector('.form-msg'), btn = f.querySelector('button[type=submit]');
      var data = Object.fromEntries(new FormData(f));
      Object.assign(data, attr(), { page: location.href });
      btn.disabled = true; msg.className = 'form-msg'; msg.textContent = 'Sending…';
      fetch('/api/lead', { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json' }, body: JSON.stringify(data) })
        .then(function (r) { return r.json(); })
        .then(function (r) {
          if (r.ok) {
            msg.className = 'form-msg ok';
            msg.textContent = 'Sent. We’ll reply on ' + (data.contact_pref || 'WhatsApp') + '.';
            pixel('lead', { code: data.listing_code });
            f.reset();
          } else { msg.className = 'form-msg err'; msg.textContent = r.error || 'Not sent. Check your details and try again.'; }
        })
        .catch(function () { msg.className = 'form-msg err'; msg.textContent = 'Not sent: no connection. Try again or message us on WhatsApp.'; })
        .finally(function () { btn.disabled = false; });
    });
  });

  // rent / buy toggle on home map
  var lm = document.querySelector('[data-linemap]');
  if (lm) {
    var counts = {}; try { counts = JSON.parse(lm.getAttribute('data-counts') || '{}'); } catch (e) {}
    document.querySelectorAll('[data-deal]').forEach(function (b) {
      b.addEventListener('click', function () {
        var deal = b.getAttribute('data-deal');
        document.querySelectorAll('[data-deal]').forEach(function (x) { x.setAttribute('aria-selected', x === b ? 'true' : 'false'); });
        var hidden = document.querySelector('.quick input[name=deal]'); if (hidden) hidden.value = deal;
        lm.querySelectorAll('a').forEach(function (a) {
          var u = new URL(a.getAttribute('href'), location.href); u.searchParams.set('deal', deal);
          a.setAttribute('href', u.pathname + u.search);
          var st = u.searchParams.get('station'), n = (counts[deal] || {})[st] || 0;
          var c = a.querySelector('.lm-count'); if (c) c.textContent = n ? n + (n > 1 ? ' condos' : ' condo') : 'Ask us';
          var bb = a.querySelector('b'); if (bb) bb.textContent = n || '';
        });
      });
    });
  }

  // ---- shortlist (saved in this browser only) ----
  var SL_KEY = 'ma_shortlist';
  function slGet() { try { return JSON.parse(get(ls, SL_KEY) || '[]'); } catch (e) { return []; } }
  function slSet(a) { set(ls, SL_KEY, JSON.stringify(a)); slRender(); }
  var slBox = document.getElementById('shortlist');
  function slMessage(a) {
    return 'Hi Macross Asset, I would like to ask about these condos:\n' + a.map(function (x) { return '- ' + x.code + ' ' + x.title + ' ' + location.origin + x.url; }).join('\n') + '\nAre they available?';
  }
  function slRender() {
    var a = slGet(), codes = a.map(function (x) { return x.code; });
    document.querySelectorAll('[data-save]').forEach(function (b) {
      var on = codes.indexOf(b.getAttribute('data-save')) > -1;
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      if (b.classList.contains('save-wide')) b.textContent = on ? 'Saved to shortlist' : 'Save to shortlist';
    });
    if (!slBox) return;
    slBox.hidden = a.length === 0;
    slBox.querySelector('[data-sl-count]').textContent = a.length;
    var ul = slBox.querySelector('[data-sl-list]');
    ul.innerHTML = '';
    a.forEach(function (x) {
      var li = document.createElement('li'), link = document.createElement('a'), b = document.createElement('b'), rm = document.createElement('button');
      link.href = x.url; b.textContent = x.code; link.appendChild(b); link.appendChild(document.createTextNode(x.title));
      rm.type = 'button'; rm.setAttribute('aria-label', 'Remove ' + x.code); rm.textContent = '×';
      rm.addEventListener('click', function () { slSet(slGet().filter(function (y) { return y.code !== x.code; })); });
      li.appendChild(link); li.appendChild(rm); ul.appendChild(li);
    });
    var msg = slMessage(a);
    slBox.querySelector('[data-sl-wa]').href = 'https://wa.me/' + (window.MA_WA || '') + '?text=' + encodeURIComponent(msg);
    var lid = String(window.MA_LINE || ''); if (lid && lid[0] !== '@') lid = '@' + lid;
    slBox.querySelector('[data-sl-line]').href = 'https://line.me/R/oaMessage/' + encodeURIComponent(lid) + '/?' + encodeURIComponent(msg);
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-save]');
    if (b) {
      e.preventDefault();
      var code = b.getAttribute('data-save'), a = slGet(), i = a.map(function (x) { return x.code; }).indexOf(code);
      if (i > -1) a.splice(i, 1);
      else { a.push({ code: code, title: b.getAttribute('data-title'), url: b.getAttribute('data-url') }); track('shortlist', { meta: { code: code } }); }
      slSet(a);
    }
    if (e.target.closest('[data-sl-clear]')) slSet([]);
    var t = e.target.closest('.sl-toggle');
    if (t) { var p = document.getElementById('sl-panel'), open = t.getAttribute('aria-expanded') === 'true'; t.setAttribute('aria-expanded', String(!open)); p.hidden = open; }
  });
  slRender();

  // mobile menu
  var mb = document.querySelector('.menu-btn'), mn = document.getElementById('mnav');
  if (mb && mn) mb.addEventListener('click', function () { var open = mb.getAttribute('aria-expanded') === 'true'; mb.setAttribute('aria-expanded', String(!open)); mn.hidden = open; });

  // gallery: open photo full size
  var g = document.querySelector('[data-gallery]');
  if (g) {
    g.addEventListener('click', function (e) {
      var img = e.target.closest('img'); if (!img) return;
      var d = document.createElement('dialog'); d.className = 'lightbox';
      d.innerHTML = '<img alt=""><button class="btn btn-ink" autofocus>Close</button>';
      d.querySelector('img').src = img.src; d.querySelector('img').alt = img.alt;
      d.style.cssText = 'border:0;padding:0;background:transparent;max-width:94vw;max-height:94vh';
      d.querySelector('img').style.cssText = 'max-width:94vw;max-height:84vh;border-radius:12px';
      d.querySelector('button').style.cssText = 'margin:10px auto 0;display:flex';
      d.addEventListener('click', function (ev) { if (ev.target === d || ev.target.tagName === 'BUTTON') { d.close(); d.remove(); } });
      document.body.appendChild(d); d.showModal();
    });
  }
})();
