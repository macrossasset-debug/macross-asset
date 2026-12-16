(function () {
  // confirm destructive forms
  document.querySelectorAll('form[data-confirm]').forEach(function (f) {
    f.addEventListener('submit', function (e) { if (!confirm(f.getAttribute('data-confirm'))) e.preventDefault(); });
  });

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
  function renderThumbs() {
    if (!field || !thumbs) return;
    thumbs.innerHTML = '';
    field.value.split('\n').map(function (s) { return s.trim(); }).filter(Boolean).forEach(function (src) {
      var i = document.createElement('img'); i.src = src; i.alt = ''; thumbs.appendChild(i);
    });
  }
  if (field) field.addEventListener('input', renderThumbs);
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
