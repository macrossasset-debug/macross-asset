(function () {
  // confirm destructive forms
  document.querySelectorAll('form[data-confirm]').forEach(function (f) {
    f.addEventListener('submit', function (e) { if (!confirm(f.getAttribute('data-confirm'))) e.preventDefault(); });
  });

  // listings: filter the table instantly while typing (Enter / ค้นหา also searches the full text on the server)
  var ls = document.querySelector('[data-live-search]');
  if (ls) {
    var rows = Array.prototype.slice.call(document.querySelectorAll('tr[data-hay]')), cnt = document.querySelector('[data-live-count]');
    ls.addEventListener('input', function () {
      var t = ls.value.trim().toLowerCase().replace(/,/g, ''), n = 0;
      rows.forEach(function (r) { var ok = !t || r.getAttribute('data-hay').replace(/,/g, '').indexOf(t) > -1; r.hidden = !ok; if (ok) n++; });
      if (cnt) cnt.textContent = t ? 'พบ ' + n + ' รายการ' : 'เรียงตามรหัส MA001 → ล่าสุด';
    });
  }

  // chart tooltips
  document.querySelectorAll('.c-wrap').forEach(function (w) {
    var tip = w.querySelector('.c-tip'), svg = w.querySelector('svg');
    w.addEventListener('mousemove', function (e) {
      var g = e.target.closest('.c-bar');
      if (!g) { tip.hidden = true; return; }
      var r = w.getBoundingClientRect();
      tip.textContent = g.getAttribute('data-tip');
      tip.style.left = (e.clientX - r.left) + 'px';
      tip.style.top = (e.clientY - r.top) + 'px';
      tip.hidden = false;
    });
    w.addEventListener('mouseleave', function () { tip.hidden = true; });
  });

  // resize photos in the browser (max 1600px, JPEG) so uploads are fast and small
  function shrink(file) {
    return new Promise(function (resolve) {
      if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return resolve(file);
      var img = new Image(), url = URL.createObjectURL(file);
      img.onload = function () {
        var max = 1600, s = Math.min(1, max / Math.max(img.width, img.height));
        var c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        c.toBlob(function (b) { resolve(b || file); }, 'image/jpeg', 0.82);
      };
      img.onerror = function () { resolve(file); };
      img.src = url;
    });
  }

  // image upload + live thumbnails
  var field = document.getElementById('images-field'), thumbs = document.getElementById('thumbs');
  // thumbnails: click a photo to make it the cover, arrows to reorder, × to remove (then press Save)
  function list() { return field.value.split('\n').map(function (s) { return s.trim(); }).filter(Boolean); }
  function setList(a) { field.value = a.join('\n'); renderThumbs(); }
  function btn(txt, title, fn) { var b = document.createElement('button'); b.type = 'button'; b.textContent = txt; b.title = title; b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); fn(); }); return b; }
  function renderThumbs() {
    if (!field || !thumbs) return;
    thumbs.innerHTML = '';
    list().forEach(function (src, i, a) {
      var fig = document.createElement('figure'); fig.className = 'tp' + (i === 0 ? ' tp-cover' : '');
      var img = document.createElement('img'); img.src = src; img.alt = ''; img.loading = 'lazy';
      img.title = i === 0 ? 'รูปปก' : 'กดเพื่อตั้งเป็นรูปปก';
      img.addEventListener('click', function () { var b = list(); b.splice(i, 1); b.unshift(src); setList(b); });
      fig.appendChild(img);
      var cap = document.createElement('figcaption');
      if (i === 0) { var t = document.createElement('span'); t.textContent = '★ ปก'; cap.appendChild(t); }
      if (i > 0) cap.appendChild(btn('‹', 'เลื่อนไปข้างหน้า', function () { var b = list(); b.splice(i - 1, 0, b.splice(i, 1)[0]); setList(b); }));
      if (i < a.length - 1) cap.appendChild(btn('›', 'เลื่อนไปข้างหลัง', function () { var b = list(); b.splice(i + 1, 0, b.splice(i, 1)[0]); setList(b); }));
      cap.appendChild(btn('×', 'เอารูปนี้ออก', function () { var b = list(); b.splice(i, 1); setList(b); }));
      fig.appendChild(cap); thumbs.appendChild(fig);
    });
  }
  if (field) { field.addEventListener('input', renderThumbs); renderThumbs(); }
  var up = document.getElementById('upload'), msg = document.getElementById('upload-msg');
  if (up) up.addEventListener('change', async function () {
    var files = Array.from(up.files || []);
    for (var i = 0; i < files.length; i++) {
      msg.textContent = 'กำลังอัปโหลด ' + (i + 1) + '/' + files.length + '…';
      var fd = new FormData(); fd.append('file', await shrink(files[i]), files[i].name.replace(/\.\w+$/, '') + '.jpg');
      try {
        var r = await fetch('/admin/upload', { method: 'POST', body: fd }).then(function (x) { return x.json(); });
        if (r.ok) { field.value = (field.value.trim() ? field.value.trim() + '\n' : '') + r.url; renderThumbs(); }
        else { msg.textContent = r.error || 'อัปโหลดไม่สำเร็จ'; return; }
      } catch (e) { msg.textContent = 'อัปโหลดไม่สำเร็จ: เชื่อมต่อไม่ได้'; return; }
    }
    msg.textContent = 'อัปโหลดแล้ว ' + files.length + ' รูป อย่าลืมกดบันทึก';
    up.value = '';
  });
})();
