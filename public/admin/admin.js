(function () {
  'use strict';

  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var cats = [];

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (m) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m];
    });
  }

  function api(url, opts) {
    opts = opts || {};
    opts.headers = opts.headers || {};
    if (opts.body && typeof opts.body !== 'string' && !(opts.body instanceof FormData)) {
      opts.headers['Content-Type'] = 'application/json';
      opts.body = JSON.stringify(opts.body);
    }
    opts.credentials = 'same-origin';
    return fetch(url, opts).then(function (r) {
      return r.json().then(function (j) {
        if (!r.ok) throw j;
        return j;
      });
    });
  }

  function toast(msg, isErr) {
    var t = $('#toast');
    t.textContent = msg;
    t.className = 'toast' + (isErr ? ' err' : '');
    t.hidden = false;
    clearTimeout(t._timer);
    t._timer = setTimeout(function () { t.hidden = true; }, 2800);
  }

  /* ---------- Auth ---------- */
  function checkAuth() {
    api('/api/auth/me')
      .then(function () { showApp(); })
      .catch(function () { showLogin(); });
  }
  function showLogin() { $('#loginScreen').hidden = false; $('#adminApp').hidden = true; }
  function showApp() {
    $('#loginScreen').hidden = true;
    $('#adminApp').hidden = false;
    loadCategories().then(loadDishes).then(loadSettings);
  }

  $('#loginForm').addEventListener('submit', function (e) {
    e.preventDefault();
    $('#loginError').textContent = '';
    api('/api/auth/login', { method: 'POST', body: { username: $('#username').value, password: $('#password').value } })
      .then(function () { showApp(); })
      .catch(function () { $('#loginError').textContent = 'არასწორი მონაცემები'; });
  });

  $('#logoutBtn').addEventListener('click', function () {
    api('/api/auth/logout', { method: 'POST' }).then(showLogin);
  });

  /* ---------- View switch ---------- */
  $$('.side-nav button').forEach(function (b) {
    b.addEventListener('click', function () {
      $$('.side-nav button').forEach(function (x) { x.classList.remove('active'); });
      b.classList.add('active');
      var view = b.getAttribute('data-view');
      $$('.view').forEach(function (v) { v.hidden = v.id !== 'view-' + view; });
    });
  });

  /* ---------- Categories ---------- */
  function loadCategories() {
    return api('/api/admin/categories').then(function (res) {
      cats = res.categories;
      renderCatTable();
      fillCatSelect();
    });
  }
  function renderCatTable() {
    var tb = $('#catTable tbody');
    tb.innerHTML = cats.map(function (c) {
      return '<tr>' +
        '<td>' + c.sort_order + '</td>' +
        '<td>' + esc(c.name_ka) + '</td>' +
        '<td>' + esc(c.name_en) + '</td>' +
        '<td>' + esc(c.name_ru) + '</td>' +
        '<td>' + (c.is_active ? '<span class="tag-mini tag-on">აქტ.</span>' : '<span class="tag-mini tag-off">გამორთ.</span>') + '</td>' +
        '<td><div class="row-actions">' +
          '<button class="icon-btn" data-edit-cat="' + c.id + '">✎</button>' +
          '<button class="icon-btn del" data-del-cat="' + c.id + '">🗑</button>' +
        '</div></td>' +
      '</tr>';
    }).join('');
    $$('[data-edit-cat]').forEach(function (b) { b.addEventListener('click', function () { openCatEditor(parseInt(b.getAttribute('data-edit-cat'), 10)); }); });
    $$('[data-del-cat]').forEach(function (b) { b.addEventListener('click', function () { delCat(parseInt(b.getAttribute('data-del-cat'), 10)); }); });
  }
  function fillCatSelect() {
    $('#dishCatSelect').innerHTML = cats.map(function (c) {
      return '<option value="' + c.id + '">' + esc(c.name_ka) + '</option>';
    }).join('');
  }

  $('#addCatBtn').addEventListener('click', function () { openCatEditor(null); });

  function openCatEditor(id) {
    var f = $('#catForm');
    f.reset();
    if (id) {
      var c = cats.filter(function (x) { return x.id === id; })[0];
      f.id.value = c.id; f.name_ka.value = c.name_ka; f.name_en.value = c.name_en;
      f.name_ru.value = c.name_ru; f.sort_order.value = c.sort_order; f.is_active.checked = !!c.is_active;
      $('#catEditorTitle').textContent = 'კატეგორიის რედაქტირება';
    } else {
      f.id.value = ''; f.is_active.checked = true;
      $('#catEditorTitle').textContent = 'ახალი კატეგორია';
    }
    $('#catEditor').hidden = false;
  }
  $('#catForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var f = e.target;
    var body = {
      name_ka: f.name_ka.value, name_en: f.name_en.value, name_ru: f.name_ru.value,
      sort_order: parseInt(f.sort_order.value, 10) || 0, is_active: f.is_active.checked,
      slug: f.name_en.value.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
    };
    var id = f.id.value;
    var p = id
      ? api('/api/admin/categories/' + id, { method: 'PUT', body: body })
      : api('/api/admin/categories', { method: 'POST', body: body });
    p.then(function () { $('#catEditor').hidden = true; toast('შენახულია'); loadCategories(); })
     .catch(function () { toast('შეცდომა', true); });
  });
  function delCat(id) {
    if (!confirm('წავშალო ეს კატეგორია და მისი ყველა კერძი?')) return;
    api('/api/admin/categories/' + id, { method: 'DELETE' })
      .then(function () { toast('წაიშალა'); loadCategories().then(loadDishes); });
  }

  /* ---------- Dishes ---------- */
  function loadDishes() {
    return api('/api/admin/dishes').then(function (res) {
      var tb = $('#dishTable tbody');
      tb.innerHTML = res.dishes.map(function (d) {
        var thumb = d.image
          ? '<div class="row-thumb" style="background-image:url(' + esc(d.image) + ')"></div>'
          : '<div class="row-thumb empty">—</div>';
        return '<tr>' +
          '<td>' + thumb + '</td>' +
          '<td>' + esc(d.name_ka) + (d.is_signature ? ' <span class="tag-mini tag-on">★</span>' : '') + '</td>' +
          '<td>' + esc(d.category_name) + '</td>' +
          '<td>' + d.price + ' ₾</td>' +
          '<td>' + (d.is_available ? '<span class="tag-mini tag-on">ხელმისაწვ.</span>' : '<span class="tag-mini tag-off">დამალული</span>') + '</td>' +
          '<td><div class="row-actions">' +
            '<button class="icon-btn" data-edit-dish=\'' + esc(JSON.stringify(d)) + '\'>✎</button>' +
            '<button class="icon-btn del" data-del-dish="' + d.id + '">🗑</button>' +
          '</div></td>' +
        '</tr>';
      }).join('');
      $$('[data-edit-dish]').forEach(function (b) {
        b.addEventListener('click', function () { openDishEditor(JSON.parse(b.getAttribute('data-edit-dish'))); });
      });
      $$('[data-del-dish]').forEach(function (b) {
        b.addEventListener('click', function () { delDish(parseInt(b.getAttribute('data-del-dish'), 10)); });
      });
    });
  }

  $('#addDishBtn').addEventListener('click', function () { openDishEditor(null); });

  function openDishEditor(d) {
    var f = $('#dishForm');
    f.reset();
    $('#dishImagePreview').innerHTML = '';
    if (d) {
      $('#dishEditorTitle').textContent = 'კერძის რედაქტირება';
      f.id.value = d.id; f.category_id.value = d.category_id; f.price.value = d.price;
      f.name_ka.value = d.name_ka; f.name_en.value = d.name_en; f.name_ru.value = d.name_ru;
      f.desc_ka.value = d.desc_ka; f.desc_en.value = d.desc_en; f.desc_ru.value = d.desc_ru;
      f.image.value = d.image; f.sort_order.value = d.sort_order;
      f.is_vegetarian.checked = !!d.is_vegetarian; f.is_gluten_free.checked = !!d.is_gluten_free;
      f.is_signature.checked = !!d.is_signature; f.is_available.checked = !!d.is_available;
      if (d.image) $('#dishImagePreview').innerHTML = '<img src="' + esc(d.image) + '" alt="">';
    } else {
      $('#dishEditorTitle').textContent = 'ახალი კერძი';
      f.id.value = ''; f.is_available.checked = true; f.sort_order.value = 0;
    }
    $('#dishEditor').hidden = false;
  }

  $('#dishForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var f = e.target;
    var body = {
      category_id: parseInt(f.category_id.value, 10),
      price: parseInt(f.price.value, 10) || 0,
      name_ka: f.name_ka.value, name_en: f.name_en.value, name_ru: f.name_ru.value,
      desc_ka: f.desc_ka.value, desc_en: f.desc_en.value, desc_ru: f.desc_ru.value,
      image: f.image.value, sort_order: parseInt(f.sort_order.value, 10) || 0,
      is_vegetarian: f.is_vegetarian.checked, is_gluten_free: f.is_gluten_free.checked,
      is_signature: f.is_signature.checked, is_available: f.is_available.checked,
    };
    var id = f.id.value;
    var p = id
      ? api('/api/admin/dishes/' + id, { method: 'PUT', body: body })
      : api('/api/admin/dishes', { method: 'POST', body: body });
    p.then(function () { $('#dishEditor').hidden = true; toast('შენახულია'); loadDishes(); })
     .catch(function () { toast('შეცდომა — შეავსეთ ველები', true); });
  });

  function delDish(id) {
    if (!confirm('წავშალო ეს კერძი?')) return;
    api('/api/admin/dishes/' + id, { method: 'DELETE' }).then(function () { toast('წაიშალა'); loadDishes(); });
  }

  /* ---------- Settings ---------- */
  function loadSettings() {
    return api('/api/info').then(function (info) {
      var f = $('#settingsForm');
      Object.keys(info).forEach(function (k) { if (f[k]) f[k].value = info[k]; });
    });
  }
  $('#settingsForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var f = e.target;
    var body = {};
    $$('input, textarea', f).forEach(function (el) { if (el.name) body[el.name] = el.value; });
    api('/api/admin/settings', { method: 'PUT', body: body })
      .then(function () { toast('შენახულია'); })
      .catch(function () { toast('შეცდომა', true); });
  });

  /* ---------- Password ---------- */
  $('#pwForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var f = e.target;
    api('/api/auth/change-password', { method: 'POST', body: { current: f.current.value, next: f.next.value } })
      .then(function () { toast('პაროლი შეიცვალა'); f.reset(); })
      .catch(function (err) { toast(err && err.error === 'wrong_current_password' ? 'მიმდინარე პაროლი არასწორია' : 'შეცდომა', true); });
  });

  /* ---------- Image upload ---------- */
  var uploadTarget = null;
  $$('[data-upload]').forEach(function (b) {
    b.addEventListener('click', function () { uploadTarget = b.getAttribute('data-upload'); $('#fileInput').click(); });
  });
  $('#fileInput').addEventListener('change', function (e) {
    var file = e.target.files[0];
    if (!file || !uploadTarget) return;
    var fd = new FormData();
    fd.append('image', file);
    toast('იტვირთება…');
    api('/api/admin/upload', { method: 'POST', body: fd })
      .then(function (res) {
        $('#' + uploadTarget).value = res.url;
        if (uploadTarget === 'dishImageInput') $('#dishImagePreview').innerHTML = '<img src="' + res.url + '" alt="">';
        toast('ატვირთულია');
      })
      .catch(function () { toast('ატვირთვა ვერ მოხერხდა', true); });
    e.target.value = '';
  });

  /* ---------- Modal close ---------- */
  $$('[data-eclose]').forEach(function (el) {
    el.addEventListener('click', function () { $('#dishEditor').hidden = true; $('#catEditor').hidden = true; });
  });

  checkAuth();
})();
