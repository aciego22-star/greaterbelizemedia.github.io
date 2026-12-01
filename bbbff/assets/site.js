/* BBBFF site behaviour. Everything here is progressive enhancement: pages, links and content work without it. */
(function () {
  'use strict';
  // init() wires one page. The live site calls it once; the single-file board preview calls it after each page swap.
  function init() {
  if (window.__bbbffTeardown) window.__bbbffTeardown();
  var ac = 'AbortController' in window ? new AbortController() : null;
  var on = ac ? { signal: ac.signal } : false;
  var timers = [];
  window.__bbbffTeardown = function () { if (ac) ac.abort(); timers.forEach(clearInterval); };
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var desktopMq = window.matchMedia('(min-width: 1024px)');

  /* ---------- Navigation ---------- */
  var header = document.querySelector('.site-header');
  var toggle = document.querySelector('.menu-toggle');
  var nav = document.getElementById('site-nav');
  var subToggles = Array.prototype.slice.call(document.querySelectorAll('.sub-toggle'));

  function setMenu(open) {
    if (!toggle || !nav) return;
    toggle.setAttribute('aria-expanded', String(open));
    toggle.querySelector('.menu-text').textContent = open ? 'Close' : 'Menu';
    nav.classList.toggle('is-open', open);
    document.body.classList.toggle('nav-open', open);
    if (open) {
      nav.style.top = header.getBoundingClientRect().bottom + 'px';
      var first = nav.querySelector('a, button');
      if (first) first.focus({ preventScroll: true });
    }
  }
  function syncSubs() {
    // Mobile: groups start open so every page is one tap away. Desktop: closed dropdowns.
    subToggles.forEach(function (b) { b.setAttribute('aria-expanded', desktopMq.matches ? 'false' : 'true'); });
    if (desktopMq.matches) setMenu(false);
  }
  if (toggle) toggle.addEventListener('click', function () { setMenu(toggle.getAttribute('aria-expanded') !== 'true'); });
  subToggles.forEach(function (b) {
    b.addEventListener('click', function () {
      var open = b.getAttribute('aria-expanded') !== 'true';
      if (desktopMq.matches) subToggles.forEach(function (o) { if (o !== b) o.setAttribute('aria-expanded', 'false'); });
      b.setAttribute('aria-expanded', String(open));
    });
  });
  document.addEventListener('click', function (e) {
    if (desktopMq.matches && !e.target.closest('.has-sub')) subToggles.forEach(function (b) { b.setAttribute('aria-expanded', 'false'); });
  }, on);
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    var openSub = subToggles.filter(function (b) { return desktopMq.matches && b.getAttribute('aria-expanded') === 'true'; })[0];
    if (openSub) { openSub.setAttribute('aria-expanded', 'false'); openSub.focus(); return; }
    if (toggle && toggle.getAttribute('aria-expanded') === 'true') { setMenu(false); toggle.focus(); }
  }, on);
  if (nav) nav.addEventListener('focusout', function (e) {
    if (!desktopMq.matches) return;
    var li = e.target.closest('.has-sub');
    if (li && !li.contains(e.relatedTarget)) li.querySelector('.sub-toggle').setAttribute('aria-expanded', 'false');
  });
  (desktopMq.addEventListener ? desktopMq.addEventListener('change', syncSubs, on) : desktopMq.addListener(syncSubs));
  syncSubs();

  /* ---------- Home carousel ---------- */
  var car = document.querySelector('[data-carousel]');
  if (car) {
    var slides = Array.prototype.slice.call(car.querySelectorAll('.slide'));
    var dots = Array.prototype.slice.call(car.querySelectorAll('.cc-dot'));
    var pauseBtn = car.querySelector('[data-pause]');
    var index = 0, timer = null, userPaused = reduceMotion, hoverPause = false;
    var DELAY = 6000;
    function show(i, moveFocus) {
      index = (i + slides.length) % slides.length;
      slides.forEach(function (s, n) {
        var on = n === index;
        s.classList.toggle('is-active', on);
        s.setAttribute('aria-hidden', String(!on));
        s.querySelectorAll('a:not(.slide-link)').forEach(function (a) { a.tabIndex = on ? 0 : -1; });
        if (on) { var img = s.querySelector('img'); if (img && img.loading === 'lazy') img.loading = 'eager'; }
      });
      dots.forEach(function (d, n) { if (n === index) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current'); });
      if (moveFocus) { var link = slides[index].querySelector('a'); if (link) link.focus({ preventScroll: true }); }
    }
    function stop() { clearInterval(timer); timer = null; }
    function start() { stop(); if (!userPaused && !hoverPause) timer = setInterval(function () { show(index + 1); }, DELAY); timers.push(timer); }
    function setPaused(p) {
      userPaused = p;
      pauseBtn.setAttribute('aria-pressed', String(p));
      pauseBtn.setAttribute('aria-label', p ? 'Play rotation' : 'Pause rotation');
      p ? stop() : start();
    }
    pauseBtn.hidden = false;
    setPaused(userPaused);
    car.querySelector('[data-prev]').addEventListener('click', function () { show(index - 1); start(); });
    car.querySelector('[data-next]').addEventListener('click', function () { show(index + 1); start(); });
    dots.forEach(function (d) { d.addEventListener('click', function () { show(+d.dataset.go); start(); }); });
    pauseBtn.addEventListener('click', function () { setPaused(!userPaused); });
    // Pause only while a mouse rests on the words, buttons or controls (not the whole photo), or while a
    // keyboard user is focused inside. Taps on touch screens never pause it.
    var hoverZones = Array.prototype.slice.call(car.querySelectorAll('.slide-text, .carousel-controls'));
    var hovering = false, kbFocus = false;
    var syncPause = function () { var p = hovering || kbFocus; if (p !== hoverPause) { hoverPause = p; p ? stop() : start(); } };
    hoverZones.forEach(function (z) {
      z.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') { hovering = true; syncPause(); } });
      z.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') { hovering = false; syncPause(); } });
    });
    car.addEventListener('focusin', function (e) {
      var kb = false; try { kb = e.target.matches(':focus-visible'); } catch (err) { kb = false; }
      kbFocus = kb; syncPause();
    });
    car.addEventListener('focusout', function (e) { if (!car.contains(e.relatedTarget)) { kbFocus = false; syncPause(); } });
    car.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { show(index + 1); e.preventDefault(); }
      if (e.key === 'ArrowLeft') { show(index - 1); e.preventDefault(); }
    });
    var sx = null, sy = null;
    var stage = car.querySelector('.slides');
    stage.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
    stage.addEventListener('touchend', function (e) {
      if (sx === null) return;
      var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) { show(index + (dx < 0 ? 1 : -1)); start(); }
      sx = null;
    });
    document.addEventListener('visibilitychange', function () { document.hidden ? stop() : start(); }, on);
    // Defer the remaining hero images until the first one has loaded.
    var eager = function () { slides.slice(1).forEach(function (s) { var img = s.querySelector('img'); if (img) img.loading = 'eager'; }); };
    if (document.readyState === 'complete') setTimeout(eager, 400); else window.addEventListener('load', eager, on);
  }

  /* ---------- Gallery viewer ---------- */
  var grid = document.querySelector('[data-gallery]');
  var viewer = document.querySelector('[data-viewer]');
  if (grid && viewer) {
    var items = Array.prototype.slice.call(grid.querySelectorAll('.thumb'));
    var vImg = viewer.querySelector('.viewer-img');
    var vVid = viewer.querySelector('.viewer-video');
    var vCap = viewer.querySelector('.viewer-caption');
    var vCred = viewer.querySelector('.viewer-credit');
    var vCount = viewer.querySelector('.viewer-count');
    var prevBtn = viewer.querySelector('[data-vprev]'), nextBtn = viewer.querySelector('[data-vnext]');
    var current = 0, opener = null;
    function render() {
      var a = items[current];
      var isVideo = a.dataset.type === 'video' && vVid;
      if (vVid) { vVid.pause(); vVid.hidden = !isVideo; }
      vImg.hidden = !!isVideo;
      if (isVideo) {
        // never autoplay: the visitor presses play
        if (vVid.getAttribute('src') !== a.getAttribute('href')) { vVid.poster = a.dataset.poster || ''; vVid.src = a.getAttribute('href'); }
        vVid.setAttribute('aria-label', a.dataset.alt || 'Video');
        vImg.removeAttribute('src');
      } else {
        vImg.src = a.getAttribute('href');
        vImg.alt = a.dataset.alt || '';
      }
      vCap.textContent = a.dataset.caption || '';
      vCred.textContent = a.dataset.credit ? 'Credit: ' + a.dataset.credit : '';
      vCount.textContent = items.length > 1 ? (grid.querySelector('[data-type="video"]') ? 'Item ' : 'Photo ') + (current + 1) + ' of ' + items.length : '';
      prevBtn.hidden = nextBtn.hidden = items.length < 2;
      if (!window.__noHashWrite) try { history.replaceState(null, '', '#' + a.id); } catch (e) {}
    }
    function open(i, from) {
      current = i; opener = from || items[i];
      viewer.hidden = false;
      document.body.style.overflow = 'hidden';
      render();
      viewer.querySelector('[data-close]').focus();
    }
    function close() {
      if (vVid) vVid.pause();
      viewer.hidden = true;
      document.body.style.overflow = '';
      if (!window.__noHashWrite) try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
      if (opener) opener.focus();
    }
    function step(d) { current = (current + d + items.length) % items.length; render(); }
    items.forEach(function (a, i) { a.addEventListener('click', function (e) { e.preventDefault(); open(i, a); }); });
    viewer.querySelector('[data-close]').addEventListener('click', close);
    prevBtn.addEventListener('click', function () { step(-1); });
    nextBtn.addEventListener('click', function () { step(1); });
    viewer.addEventListener('click', function (e) { if (e.target === viewer || e.target.classList.contains('viewer-stage')) close(); });
    viewer.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.preventDefault(); close(); }
      else if (e.key === 'ArrowRight') step(1);
      else if (e.key === 'ArrowLeft') step(-1);
      else if (e.key === 'Tab') {
        var f = Array.prototype.slice.call(viewer.querySelectorAll('button:not([hidden])'));
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { last.focus(); e.preventDefault(); }
        else if (!e.shiftKey && document.activeElement === last) { first.focus(); e.preventDefault(); }
      }
    });
    var tx = null;
    viewer.addEventListener('touchstart', function (e) { tx = e.touches[0].clientX; }, { passive: true });
    viewer.addEventListener('touchend', function (e) { if (tx === null) return; var dx = e.changedTouches[0].clientX - tx; if (Math.abs(dx) > 45) step(dx < 0 ? 1 : -1); tx = null; });
    // Deep link: /gallery/<album>/#<photo-id> opens that photograph.
    function openFromHash(h) {
      var target = items.findIndex(function (a) { return '#' + a.id === h; });
      if (target > -1) open(target, items[target]);
    }
    openFromHash(window.__anchor ? '#' + window.__anchor : location.hash);
    window.addEventListener('hashchange', function () { if (viewer.hidden) openFromHash(location.hash); }, on);
  }

  /* ---------- Video: load the player only after a click ---------- */
  document.querySelectorAll('[data-player]').forEach(function (p) {
    var btn = p.querySelector('[data-play]');
    if (!btn) return;
    btn.addEventListener('click', function () {
      var f = document.createElement('iframe');
      f.src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(p.dataset.yt) + '?autoplay=1&rel=0';
      f.title = p.dataset.title || 'Video';
      f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
      f.allowFullscreen = true;
      f.referrerPolicy = 'strict-origin-when-cross-origin';
      p.innerHTML = '';
      p.appendChild(f);
      f.focus();
    });
  });

  /* ---------- Share ---------- */
  document.querySelectorAll('[data-share]').forEach(function (box) {
    var url = box.dataset.url || window.__shareUrl || (location.origin + location.pathname);
    var title = box.dataset.title || document.title;
    var status = box.querySelector('.share-status');
    var fb = box.querySelector('[data-share-fb]');
    var wa = box.querySelector('[data-share-wa]');
    if (fb) fb.href = 'https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(url);
    if (wa) wa.href = 'https://wa.me/?text=' + encodeURIComponent(title + ' ' + url);
    var native = box.querySelector('[data-share-native]');
    if (native && navigator.share) {
      native.hidden = false;
      native.addEventListener('click', function () { navigator.share({ title: title, url: url }).catch(function () {}); });
    }
    var copy = box.querySelector('[data-share-copy]');
    if (copy) copy.addEventListener('click', function () {
      var done = function () { status.textContent = 'Link copied'; setTimeout(function () { status.textContent = ''; }, 2500); };
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(url).then(done, function () { status.textContent = url; });
      else { status.textContent = url; }
    });
  });

  /* ---------- Back to top (phones) ---------- */
  var topBtn = document.querySelector('[data-to-top]');
  if (topBtn) {
    var phoneMq = window.matchMedia('(max-width: 700px)');
    var syncTop = function () { var show = phoneMq.matches && window.scrollY > 600; topBtn.hidden = !show; };
    window.addEventListener('scroll', syncTop, ac ? { signal: ac.signal, passive: true } : { passive: true });
    (phoneMq.addEventListener ? phoneMq.addEventListener('change', syncTop, on) : phoneMq.addListener(syncTop));
    topBtn.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
      var m = document.getElementById('main'); if (m) m.focus({ preventScroll: true });
    });
    syncTop();
  }

  /* ---------- Results deep link: focus the section for keyboard and screen reader users ---------- */
  if ((window.__anchor ? '#' + window.__anchor : location.hash) === '#results') {
    var r = document.getElementById('results');
    if (r) { r.focus({ preventScroll: true }); if (window.__anchor) r.scrollIntoView(); }
  }
  }
  window.BBBFF_init = init;
  if (!window.__manualInit) init();
})();
