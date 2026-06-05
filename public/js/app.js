(function () {
  'use strict';

  var state = { lang: localStorage.getItem('otsy_lang') || 'ka', menu: null, info: {}, activeCat: null };

  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (m) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m];
    });
  }

  function t(key) { return (window.I18N[state.lang] && window.I18N[state.lang][key]) || key; }

  function L(obj, base) {
    // pick localized field e.g. name_ka
    var v = obj[base + '_' + state.lang];
    return v || obj[base + '_en'] || obj[base + '_ka'] || '';
  }

  function nameClass() { return state.lang === 'ka' ? 'dish-name dish-name-ge' : 'dish-name'; }

  /* ---------- i18n apply ---------- */
  function applyI18n() {
    document.documentElement.lang = state.lang;
    $$('[data-i18n]').forEach(function (el) {
      el.textContent = t(el.getAttribute('data-i18n'));
    });
    $$('.lang-switch button').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-lang') === state.lang);
    });
  }

  /* ---------- Data ---------- */
  function fetchJSON(url, opts) {
    return fetch(url, opts).then(function (r) {
      if (!r.ok) throw new Error('http ' + r.status);
      return r.json();
    });
  }

  function loadAll() {
    Promise.all([
      fetchJSON('/api/menu').catch(function () { return { categories: [] }; }),
      fetchJSON('/api/info').catch(function () { return {}; }),
    ]).then(function (res) {
      state.menu = res[0].categories || [];
      state.info = res[1] || {};
      if (state.menu.length) state.activeCat = state.menu[0].id;
      renderMenu();
      renderInfo();
    });
  }

  /* ---------- Menu render ---------- */
  function renderMenu() {
    var tabs = $('#menuTabs');
    var body = $('#menuBody');
    if (!state.menu.length) {
      body.innerHTML = '<div class="loading">—</div>';
      return;
    }
    tabs.innerHTML = state.menu.map(function (c) {
      return '<button data-cat="' + c.id + '" class="' + (c.id === state.activeCat ? 'active' : '') + '">' +
        esc(L(c, 'name')) + '</button>';
    }).join('');

    $$('#menuTabs button').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.activeCat = parseInt(btn.getAttribute('data-cat'), 10);
        renderMenu();
        document.getElementById('menu').scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });

    var cat = state.menu.filter(function (c) { return c.id === state.activeCat; })[0] || state.menu[0];
    var dishes = cat.dishes || [];

    if (!dishes.length) {
      body.innerHTML = '<p class="loading">—</p>';
      return;
    }

    body.innerHTML = '<div class="menu-grid">' + dishes.map(function (d) {
      var img = d.image
        ? '<div class="dish-thumb" style="background-image:url(' + esc(d.image) + ')">' + sigTag(d) + '</div>'
        : '<div class="dish-thumb no-img">' + sigTag(d) + '</div>';
      return '<article class="dish-card" data-id="' + d.id + '">' +
        img +
        '<div class="dish-info">' +
          '<div class="dish-row">' +
            '<h3 class="' + nameClass() + '">' + esc(L(d, 'name')) + '</h3>' +
            '<span class="dish-price">' + d.price + '<small> ₾</small></span>' +
          '</div>' +
          (L(d, 'desc') ? '<p class="dish-desc">' + esc(L(d, 'desc')) + '</p>' : '<p class="dish-desc"></p>') +
          badges(d) +
        '</div>' +
      '</article>';
    }).join('') + '</div>';

    $$('.dish-card').forEach(function (card) {
      card.addEventListener('click', function () {
        var id = parseInt(card.getAttribute('data-id'), 10);
        var dish = dishes.filter(function (x) { return x.id === id; })[0];
        if (dish) openModal(dish);
      });
    });
  }

  function sigTag(d) {
    return d.is_signature ? '<span class="dish-sig">' + t('badge_sig') + '</span>' : '';
  }

  function badges(d) {
    var arr = [];
    if (d.is_vegetarian) arr.push('<span class="badge veg">' + t('badge_veg') + '</span>');
    if (d.is_gluten_free) arr.push('<span class="badge gf">' + t('badge_gf') + '</span>');
    return arr.length ? '<div class="dish-badges">' + arr.join('') + '</div>' : '';
  }

  /* ---------- Modal ---------- */
  function openModal(d) {
    var modal = $('#dishModal');
    var img = $('#modalImg');
    if (d.image) { img.className = 'modal-img'; img.style.backgroundImage = 'url(' + d.image + ')'; }
    else { img.className = 'modal-img no-img'; img.style.backgroundImage = ''; }
    $('#modalName').textContent = L(d, 'name');
    $('#modalName').className = state.lang === 'ka' ? 'dish-name-ge' : '';
    $('#modalDesc').textContent = L(d, 'desc');
    $('#modalPrice').innerHTML = d.price + ' ₾';
    $('#modalTags').innerHTML = badges(d) + (d.is_signature ? '<span class="badge" style="color:var(--gold);border-color:var(--gold)">' + t('badge_sig') + '</span>' : '');
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
  }
  function closeModal() {
    $('#dishModal').hidden = true;
    document.body.style.overflow = '';
  }

  /* ---------- Info ---------- */
  function renderInfo() {
    var info = state.info;
    if (info.hero_image) {
      var hb = $('#heroBg'); hb.classList.add('has-img'); hb.style.backgroundImage = 'url(' + info.hero_image + ')';
    }
    $('#aboutBody').textContent = info['about_' + state.lang] || info.about_en || '';
    if ($('#aboutFigure') && info.hero_image) {
      $('#aboutFigure').style.backgroundImage = 'url(' + info.hero_image + ')';
    }
    $('#addr').textContent = info['address_' + state.lang] || info.address_en || '';
    $('#hours').textContent = info.hours || '';
    var ph = $('#phone'); ph.textContent = info.phone || ''; ph.href = 'tel:' + (info.phone || '').replace(/\s/g, '');
    var social = $('#social'); social.innerHTML = '';
    if (info.facebook) social.innerHTML += '<a href="' + esc(info.facebook) + '" target="_blank" rel="noopener">Facebook</a>';
    if (info.instagram) social.innerHTML += '<a href="' + esc(info.instagram) + '" target="_blank" rel="noopener">Instagram</a>';
  }

  /* ---------- Lang switch ---------- */
  function setLang(lang) {
    state.lang = lang;
    localStorage.setItem('otsy_lang', lang);
    applyI18n();
    renderMenu();
    renderInfo();
  }

  /* ---------- Init ---------- */
  function init() {
    applyI18n();
    loadAll();
    $('#year').textContent = new Date().getFullYear();

    $$('.lang-switch button').forEach(function (b) {
      b.addEventListener('click', function () { setLang(b.getAttribute('data-lang')); });
    });

    // Header scroll
    var header = $('#header');
    window.addEventListener('scroll', function () {
      header.classList.toggle('scrolled', window.scrollY > 40);
    });

    // Burger
    var burger = $('#burger'), nav = $('#nav');
    burger.addEventListener('click', function () { nav.classList.toggle('open'); });
    $$('#nav a').forEach(function (a) { a.addEventListener('click', function () { nav.classList.remove('open'); }); });

    // Modal close
    $$('[data-close]').forEach(function (el) { el.addEventListener('click', closeModal); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeModal(); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
