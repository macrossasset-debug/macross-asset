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

  // ---- "Available now": slow auto-scroll, loops, pauses on hover / touch / focus; manual scroll still works ----
  document.querySelectorAll('[data-marquee]').forEach(function (box) {
    var track = box.querySelector('[data-marquee-track]');
    if (!track || track.children.length < 2) return;
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // duplicate the cards once so the strip can loop without a jump
    Array.prototype.slice.call(track.children).forEach(function (c) {
      var d = c.cloneNode(true); d.setAttribute('aria-hidden', 'true');
      d.querySelectorAll('a,button').forEach(function (x) { x.setAttribute('tabindex', '-1'); });
      track.appendChild(d);
    });
    if (reduce) return;
    var paused = false, resumeAt = 0, last = 0, pos = box.scrollLeft, SPEED = 38; // px per second
    function hold(ms) { resumeAt = Date.now() + (ms || 0); }
    box.addEventListener('mouseenter', function () { paused = true; });
    box.addEventListener('mouseleave', function () { paused = false; pos = box.scrollLeft; });
    box.addEventListener('focusin', function () { paused = true; });
    box.addEventListener('focusout', function () { paused = false; pos = box.scrollLeft; });
    box.addEventListener('touchstart', function () { hold(4000); }, { passive: true });
    box.addEventListener('wheel', function () { hold(2500); }, { passive: true });
    box.addEventListener('scroll', function () { if (Date.now() < resumeAt) pos = box.scrollLeft; }, { passive: true });
    function step(t) {
      var dt = last ? Math.min(0.1, (t - last) / 1000) : 0; last = t;
      var half = track.scrollWidth / 2;
      if (!paused && Date.now() >= resumeAt && !document.hidden) {
        pos += SPEED * dt;
        if (pos >= half) pos -= half;
        box.scrollLeft = pos;
      } else if (box.scrollLeft >= half) { box.scrollLeft -= half; pos = box.scrollLeft; }
      requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  });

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

  // photo slider: arrows, swipe, keyboard, thumbnails; tap a photo for the full-screen viewer
  var g = document.querySelector('[data-gallery]');
  if (g) {
    var track = g.querySelector('[data-gs-track]');
    var slides = [].slice.call(g.querySelectorAll('.gs-slide'));
    var thumbs = [].slice.call(g.querySelectorAll('[data-gs-go]'));
    var prev = g.querySelector('[data-gs-prev]'), next = g.querySelector('[data-gs-next]'), num = g.querySelector('[data-gs-i]');
    var srcs = slides.map(function (f) { return f.querySelector('img').src; });
    var alts = slides.map(function (f) { return f.querySelector('img').alt; });
    var cur = 0;
    var go = function (i, instant) {
      i = Math.max(0, Math.min(slides.length - 1, i));
      track.scrollTo({ left: i * track.clientWidth, behavior: instant ? 'auto' : 'smooth' });
    };
    var mark = function (i) {
      if (i === cur && num && num.textContent === String(i + 1)) return;
      cur = i;
      if (num) num.textContent = String(i + 1);
      if (prev) prev.disabled = i === 0;
      if (next) next.disabled = i === slides.length - 1;
      thumbs.forEach(function (t, k) {
        if (k === i) { t.setAttribute('aria-current', 'true'); var box = t.parentNode; box.scrollTo({ left: t.offsetLeft - box.clientWidth / 2 + t.clientWidth / 2, behavior: 'smooth' }); }
        else t.removeAttribute('aria-current');
      });
      var im = slides[i + 1] && slides[i + 1].querySelector('img'); if (im) im.loading = 'eager';
    };
    if (track && slides.length) {
      var raf;
      track.addEventListener('scroll', function () {
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(function () { mark(Math.round(track.scrollLeft / Math.max(1, track.clientWidth))); });
      }, { passive: true });
      window.addEventListener('resize', function () { go(cur, true); });
      if (prev) prev.addEventListener('click', function () { go(cur - 1); });
      if (next) next.addEventListener('click', function () { go(cur + 1); });
      thumbs.forEach(function (t) { t.addEventListener('click', function () { go(+t.getAttribute('data-gs-go')); }); });
      track.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight') { e.preventDefault(); go(cur + 1); }
        if (e.key === 'ArrowLeft') { e.preventDefault(); go(cur - 1); }
      });
      // mouse drag on desktop (touch already swipes natively)
      var down = null;
      track.addEventListener('pointerdown', function (e) { if (e.pointerType === 'mouse') down = { x: e.clientX, l: track.scrollLeft, moved: false }; });
      window.addEventListener('pointermove', function (e) {
        if (!down) return;
        var dx = e.clientX - down.x;
        if (Math.abs(dx) > 5) { down.moved = true; track.style.scrollSnapType = 'none'; track.style.scrollBehavior = 'auto'; track.scrollLeft = down.l - dx; }
      });
      window.addEventListener('pointerup', function (e) {
        if (!down) return;
        var d = down; down = null;
        track.style.scrollSnapType = ''; track.style.scrollBehavior = '';
        if (d.moved) {
          var dx = e.clientX - d.x, base = Math.round(d.l / track.clientWidth);
          go(Math.abs(dx) > track.clientWidth * 0.12 ? base + (dx < 0 ? 1 : -1) : base);
          track.dataset.dragged = '1'; setTimeout(function () { delete track.dataset.dragged; }, 50);
        }
      });

      // full-screen viewer
      var svg = function (d) { return '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="' + d + '"/></svg>'; };
      track.addEventListener('click', function (e) {
        if (track.dataset.dragged || !e.target.closest('img')) return;
        var i = cur, many = srcs.length > 1;
        var d = document.createElement('dialog'); d.className = 'lightbox'; d.setAttribute('aria-label', 'Photo viewer');
        d.innerHTML = '<div class="lb-img"><img alt=""></div>' +
          '<button class="lb-btn lb-close" type="button" aria-label="Close">' + svg('M19 6.4 17.6 5 12 10.6 6.4 5 5 6.4 10.6 12 5 17.6 6.4 19 12 13.4 17.6 19 19 17.6 13.4 12z') + '</button>' +
          (many ? '<button class="lb-btn lb-prev" type="button" aria-label="Previous photo">' + svg('M15.4 5.4 14 4l-8 8 8 8 1.4-1.4L8.8 12z') + '</button>' +
          '<button class="lb-btn lb-next" type="button" aria-label="Next photo">' + svg('M8.6 18.6 10 20l8-8-8-8-1.4 1.4 6.6 6.6z') + '</button>' : '') +
          '<p class="lb-count"></p>';
        var img = d.querySelector('img'), cnt = d.querySelector('.lb-count');
        var show = function (k) { i = (k + srcs.length) % srcs.length; img.src = srcs[i]; img.alt = alts[i]; cnt.textContent = (i + 1) + ' / ' + srcs.length; };
        var close = function () { d.close(); };
        d.addEventListener('close', function () { go(i, true); d.remove(); });
        d.addEventListener('click', function (ev) {
          if (ev.target.closest('.lb-close') || ev.target === d || ev.target.classList.contains('lb-img')) return close();
          if (ev.target.closest('.lb-prev')) show(i - 1);
          if (ev.target.closest('.lb-next')) show(i + 1);
        });
        d.addEventListener('keydown', function (ev) {
          if (ev.key === 'ArrowRight') show(i + 1);
          if (ev.key === 'ArrowLeft') show(i - 1);
        });
        var sx = null;
        d.addEventListener('touchstart', function (ev) { sx = ev.touches[0].clientX; }, { passive: true });
        d.addEventListener('touchend', function (ev) {
          if (sx === null || !many) return;
          var dx = ev.changedTouches[0].clientX - sx; sx = null;
          if (Math.abs(dx) > 40) show(i + (dx < 0 ? 1 : -1));
        });
        document.body.appendChild(d); show(i); d.showModal();
        d.querySelector('.lb-close').focus();
      });
    }
  }
})();
