/*
  Orange Walk Multicare Hospital, v2 interactions.
  Every form on this site is a front-end demonstration and transmits nothing.
*/
(function () {
  "use strict";

  document.documentElement.classList.remove("no-js");
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)");

  function t(en, es) { return window.OWMI18N ? window.OWMI18N.pick(en, es) : en; }

  document.addEventListener("DOMContentLoaded", function () {
    setupHeader();
    setupToTop();
    setupNav();
    setupHero();
    setupReveal();
    setupDialogs();
    setupFilters();
    setupGallery();
    setupDemoForms();
  });

  /* ---------- Header shadow after the emergency strip scrolls away ---------- */
  function setupHeader() {
    var head = document.querySelector(".site-head");
    var strip = document.querySelector(".emergency-strip");
    if (!head) { return; }
    function onScroll() {
      var limit = strip ? strip.offsetHeight : 0;
      head.classList.toggle("is-scrolled", window.scrollY > limit);
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  /* ---------- Back to top ---------- */
  function setupToTop() {
    var btn = document.querySelector(".to-top");
    if (!btn) { return; }
    function onScroll() { btn.classList.toggle("show", window.scrollY > window.innerHeight * 0.8); }
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    btn.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: reduced.matches ? "auto" : "smooth" });
      var brand = document.querySelector(".brand");
      if (brand) { brand.focus({ preventScroll: true }); }
    });
  }

  /* ---------- Desktop "More" dropdown ---------- */
  function setupMoreMenu() {
    var item = document.querySelector(".has-sub");
    if (!item) { return; }
    var btn = item.querySelector(".sub-toggle");
    function setOpen(open) {
      item.classList.toggle("open", open);
      btn.setAttribute("aria-expanded", open ? "true" : "false");
    }
    btn.addEventListener("click", function (e) {
      e.stopPropagation();
      setOpen(!item.classList.contains("open"));
    });
    document.addEventListener("click", function (e) { if (!item.contains(e.target)) { setOpen(false); } });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && item.classList.contains("open")) { setOpen(false); btn.focus(); }
    });
    item.addEventListener("focusout", function (e) { if (!item.contains(e.relatedTarget)) { setOpen(false); } });
  }

  /* ---------- Mobile navigation ---------- */
  function setupNav() {
    setupMoreMenu();
    var toggle = document.querySelector(".nav-toggle");
    var nav = document.querySelector(".main-nav");
    if (!toggle || !nav) { return; }

    function setOpen(open, returnFocus) {
      nav.classList.toggle("open", open);
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      toggle.setAttribute("aria-label", open ? t("Close menu", "Cerrar menú") : t("Open menu", "Abrir menú"));
      document.body.classList.toggle("menu-open", open);
      document.body.style.overflow = open ? "hidden" : "";
      if (open) {
        var first = nav.querySelector("a");
        if (first) { first.focus(); }
      } else if (returnFocus) {
        toggle.focus();
      }
    }

    toggle.addEventListener("click", function () { setOpen(!nav.classList.contains("open"), false); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && nav.classList.contains("open")) { setOpen(false, true); }
    });
    document.addEventListener("click", function (e) {
      if (nav.classList.contains("open") && !nav.contains(e.target) && !toggle.contains(e.target)) { setOpen(false, false); }
    });
    nav.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("click", function () { setOpen(false, false); });
    });
    window.addEventListener("resize", function () {
      if (window.innerWidth > 1000 && nav.classList.contains("open")) { setOpen(false, false); }
    });
  }

  /* ---------- Hero slideshow: images advance exactly every 6 seconds ---------- */
  function setupHero() {
    var hero = document.getElementById("hero");
    if (!hero) { return; }
    var SLIDE_MS = 6000;
    var VIDEO_MAX_MS = 60000;
    var slides = Array.prototype.slice.call(hero.querySelectorAll(".slide"));
    var dots = Array.prototype.slice.call(hero.querySelectorAll(".hero-dot"));
    var pauseBtn = hero.querySelector(".hero-pause");
    var videoSlide = hero.querySelector("[data-video-slide]");
    var video = videoSlide ? videoSlide.querySelector("video") : null;
    var current = 0;
    var timer = null;
    var paused = reduced.matches;
    var offscreen = false;

    function inRotation() {
      return slides.filter(function (sl) { return !sl.hidden; });
    }

    function render() {
      slides.forEach(function (sl, i) {
        var on = i === current;
        sl.classList.toggle("is-active", on);
        sl.setAttribute("aria-hidden", on ? "false" : "true");
      });
      dots.forEach(function (d, i) { d.setAttribute("aria-current", i === current ? "true" : "false"); });
      var onVideo = slides[current] === videoSlide;
      hero.classList.toggle("on-video", onVideo);
      if (!onVideo && video && !video.muted) { setSound(false); }
      hero.classList.remove("is-timing");
      void hero.offsetWidth;
    }

    function stopTimer() { clearTimeout(timer); timer = null; hero.classList.remove("is-timing"); }

    function startTimer() {
      stopTimer();
      if (paused || offscreen || document.hidden) { return; }
      var isVideo = slides[current] === videoSlide;
      if (isVideo && video) {
        video.currentTime = 0;
        var p = video.play();
        if (p && p.catch) { p.catch(function () { schedule(SLIDE_MS); }); }
        var ms = isFinite(video.duration) && video.duration > 0 ? Math.min(video.duration * 1000, VIDEO_MAX_MS) : SLIDE_MS;
        schedule(ms);
      } else {
        schedule(SLIDE_MS);
      }
    }

    function schedule(ms) {
      hero.style.setProperty("--slide-ms", ms + "ms");
      hero.classList.add("is-timing");
      timer = setTimeout(function () { go(1); }, ms);
    }

    function go(step) {
      var order = inRotation();
      var pos = order.indexOf(slides[current]);
      var next = order[(pos + step + order.length) % order.length];
      if (video && slides[current] === videoSlide && next !== videoSlide) { video.pause(); }
      current = slides.indexOf(next);
      render();
      startTimer();
    }

    function setPaused(state) {
      paused = state;
      hero.classList.toggle("is-paused", paused);
      pauseBtn.setAttribute("aria-label", paused ? t("Play slideshow", "Reproducir presentación") : t("Pause slideshow", "Pausar presentación"));
      pauseBtn.setAttribute("data-es-aria", paused ? "Reproducir presentación" : "Pausar presentación");
      pauseBtn.dataset.enAria = paused ? "Play slideshow" : "Pause slideshow";
      if (paused) {
        stopTimer();
        if (video && !video.paused) { video.pause(); }
      } else {
        startTimer();
      }
    }

    var soundBtn = hero.querySelector(".hero-sound");
    function setSound(on) {
      if (!video || !soundBtn) { return; }
      video.muted = !on;
      soundBtn.setAttribute("aria-pressed", on ? "true" : "false");
      soundBtn.setAttribute("aria-label", on ? t("Turn sound off", "Desactivar sonido") : t("Turn sound on", "Activar sonido"));
      soundBtn.setAttribute("data-es-aria", on ? "Desactivar sonido" : "Activar sonido");
      soundBtn.dataset.enAria = on ? "Turn sound off" : "Turn sound on";
    }
    if (soundBtn) { soundBtn.addEventListener("click", function () { setSound(video.muted); }); }

    hero.querySelector(".hero-next").addEventListener("click", function () { go(1); });
    hero.querySelector(".hero-prev").addEventListener("click", function () { go(-1); });
    pauseBtn.addEventListener("click", function () { setPaused(!paused); });
    dots.forEach(function (d, i) {
      d.addEventListener("click", function () {
        if (slides[i].hidden) { return; }
        if (video && slides[current] === videoSlide) { video.pause(); }
        current = i; render(); startTimer();
      });
    });
    hero.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") { go(1); }
      if (e.key === "ArrowLeft") { go(-1); }
    });
    var x0 = null;
    hero.addEventListener("touchstart", function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    hero.addEventListener("touchend", function (e) {
      if (x0 === null) { return; }
      var dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 48) { go(dx < 0 ? 1 : -1); }
      x0 = null;
    }, { passive: true });

    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        offscreen = !entries[0].isIntersecting;
        if (offscreen) { stopTimer(); if (video) { video.pause(); } } else if (!timer) { startTimer(); }
      }, { threshold: 0.2 }).observe(hero);
    }
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) { stopTimer(); } else if (!timer) { startTimer(); }
    });

    /* The video joins the rotation only once a real file is present and playable. */
    if (video && !reduced.matches) {
      video.muted = true;
      video.addEventListener("loadedmetadata", function () {
        videoSlide.hidden = false;
        if (dots[3]) { dots[3].hidden = false; }
      }, { once: true });
      video.addEventListener("ended", function () { if (slides[current] === videoSlide && !paused) { go(1); } });
      /* Wait until the page and hero images have loaded before asking for the video. */
      var startVideo = function () { video.preload = "metadata"; video.load(); };
      if (document.readyState === "complete") { startVideo(); } else { window.addEventListener("load", startVideo, { once: true }); }
    }

    render();
    hero.classList.toggle("is-paused", paused);
    startTimer();
  }

  /* ---------- Scroll reveal with per-group stagger ---------- */
  function setupReveal() {
    var items = Array.prototype.slice.call(document.querySelectorAll(".reveal"));
    if (!items.length) { return; }
    items.forEach(function (el) {
      var group = el.parentElement;
      var siblings = Array.prototype.filter.call(group.children, function (c) { return c.classList.contains("reveal"); });
      var idx = siblings.indexOf(el);
      if (idx > 0) { el.style.setProperty("--d", Math.min(idx, 6) * 60 + "ms"); }
    });
    if (reduced.matches || !("IntersectionObserver" in window)) {
      items.forEach(function (el) { el.classList.add("in"); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { entry.target.classList.add("in"); io.unobserve(entry.target); }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    items.forEach(function (el) { io.observe(el); });
  }

  /* ---------- Booking drawer and consultation modal ---------- */
  function setupDialogs() {
    var drawer = document.getElementById("book-drawer");
    var modal = document.getElementById("consult-modal");
    var lastTrigger = null;

    function openDialog(dlg, trigger) {
      if (!dlg || typeof dlg.showModal !== "function") { return false; }
      lastTrigger = trigger || document.activeElement;
      var status = dlg.querySelector(".form-status");
      if (status) { status.classList.remove("show"); }
      dlg.showModal();
      document.body.classList.add("dialog-open");
      var first = dlg.querySelector("input, select, textarea");
      if (first) { setTimeout(function () { first.focus(); }, 30); }
      return true;
    }

    [drawer, modal].forEach(function (dlg) {
      if (!dlg) { return; }
      dlg.addEventListener("close", function () {
        document.body.classList.remove("dialog-open");
        if (lastTrigger && lastTrigger.focus) { lastTrigger.focus(); }
      });
      dlg.addEventListener("click", function (e) {
        if (e.target === dlg) { dlg.close(); }
      });
      dlg.querySelectorAll("[data-close]").forEach(function (b) {
        b.addEventListener("click", function () { dlg.close(); });
      });
    });

    /* Any "book" link opens the drawer; without JS it still goes to appointment.html. */
    document.addEventListener("click", function (e) {
      var trigger = e.target.closest ? e.target.closest("[data-book]") : null;
      if (!trigger) { return; }
      var preset = trigger.getAttribute("data-center");
      if (openDialog(drawer, trigger)) {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (preset) {
          var sel = drawer.querySelector("select[name=center]");
          if (sel) { sel.value = preset; }
        }
      }
    }, true);

    document.addEventListener("click", function (e) {
      var trigger = e.target.closest ? e.target.closest("[data-consult]") : null;
      if (!trigger || !modal) { return; }
      e.preventDefault();
      var card = trigger.closest("[data-doc]") || trigger;
      modal.dataset.docName = card.getAttribute("data-name") || "";
      modal.dataset.specEn = card.getAttribute("data-spec-en") || "";
      modal.dataset.specEs = card.getAttribute("data-spec-es") || "";
      var img = modal.querySelector(".dlg-doc img");
      img.src = card.getAttribute("data-photo") || "";
      img.alt = modal.dataset.docName;
      var hidden = modal.querySelector("input[name=physician]");
      if (hidden) { hidden.value = modal.dataset.docName; }
      fillModal();
      openDialog(modal, trigger);
    });

    function fillModal() {
      if (!modal || !modal.dataset.docName) { return; }
      modal.querySelector(".dlg-doc b").textContent = modal.dataset.docName;
      modal.querySelector(".dlg-doc span").textContent = t(modal.dataset.specEn, modal.dataset.specEs);
    }
    document.addEventListener("owm:langchange", fillModal);
  }

  /* ---------- Specialist directory filters ---------- */
  function setupFilters() {
    var bar = document.querySelector("[data-filter-target]");
    if (!bar) { return; }
    var target = document.querySelector(bar.getAttribute("data-filter-target"));
    var buttons = bar.querySelectorAll(".filter-btn");
    var items = target.querySelectorAll("[data-center]");
    buttons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        buttons.forEach(function (b) { b.setAttribute("aria-pressed", "false"); });
        btn.setAttribute("aria-pressed", "true");
        var f = btn.getAttribute("data-filter");
        items.forEach(function (it) {
          it.classList.toggle("is-hidden", !(f === "all" || it.getAttribute("data-center") === f));
        });
      });
    });
  }

  /* ---------- Gallery filters and lightbox ---------- */
  function setupGallery() {
    var grid = document.querySelector(".gallery-grid");
    if (!grid) { return; }
    var buttons = document.querySelectorAll(".gallery-filters .filter-btn");
    var items = Array.prototype.slice.call(grid.querySelectorAll(".gallery-item"));

    buttons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        buttons.forEach(function (b) { b.setAttribute("aria-pressed", "false"); });
        btn.setAttribute("aria-pressed", "true");
        var cat = btn.getAttribute("data-filter");
        items.forEach(function (item) {
          item.classList.toggle("is-hidden", !(cat === "all" || item.getAttribute("data-cat") === cat));
        });
      });
    });

    var lb = document.querySelector(".lightbox");
    if (!lb) { return; }
    var img = lb.querySelector("img");
    var cap = lb.querySelector("figcaption");
    var idx = -1;
    var last = null;

    function visible() { return items.filter(function (i) { return !i.classList.contains("is-hidden"); }); }
    function show(i) {
      var list = visible();
      if (!list.length) { return; }
      idx = (i + list.length) % list.length;
      var item = list[idx];
      var thumb = item.querySelector("img");
      img.src = item.getAttribute("data-full") || thumb.src;
      img.alt = thumb.alt;
      cap.textContent = t(item.getAttribute("data-cap") || "", item.getAttribute("data-cap-es") || "");
    }
    function open(item) {
      last = document.activeElement;
      lb.classList.add("open");
      document.body.style.overflow = "hidden";
      show(visible().indexOf(item));
      lb.querySelector(".lb-close").focus();
    }
    function close() {
      lb.classList.remove("open");
      document.body.style.overflow = "";
      if (last) { last.focus(); }
    }
    items.forEach(function (item) { item.addEventListener("click", function () { open(item); }); });
    lb.querySelector(".lb-close").addEventListener("click", close);
    lb.querySelector(".lb-prev").addEventListener("click", function () { show(idx - 1); });
    lb.querySelector(".lb-next").addEventListener("click", function () { show(idx + 1); });
    lb.addEventListener("click", function (e) { if (e.target === lb) { close(); } });
    document.addEventListener("keydown", function (e) {
      if (!lb.classList.contains("open")) { return; }
      if (e.key === "Escape") { close(); }
      if (e.key === "ArrowLeft") { show(idx - 1); }
      if (e.key === "ArrowRight") { show(idx + 1); }
    });
    var x0 = null;
    lb.addEventListener("touchstart", function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener("touchend", function (e) {
      if (x0 === null) { return; }
      var dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 48) { show(dx < 0 ? idx + 1 : idx - 1); }
      x0 = null;
    }, { passive: true });
  }

  /* ---------- Demonstration forms: nothing is transmitted or stored ---------- */
  function setupDemoForms() {
    document.querySelectorAll("form[data-demo]").forEach(function (form) {
      form.setAttribute("novalidate", "novalidate");
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        var firstBad = null;
        form.querySelectorAll("[required]").forEach(function (input) {
          var field = input.closest(".field");
          var ok = input.type === "checkbox" ? input.checked : input.value.trim() !== "";
          if (ok && input.type === "email" && input.value.trim() !== "") {
            ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.value.trim());
          }
          if (field) { field.classList.toggle("invalid", !ok); }
          if (!ok && !firstBad) { firstBad = input; }
        });
        var status = form.querySelector(".form-status");
        if (firstBad) {
          if (status) { status.classList.remove("show"); }
          firstBad.focus();
          return;
        }
        if (status) {
          status.textContent = t(form.getAttribute("data-msg-en") || "", form.getAttribute("data-msg-es") || "");
          status.classList.add("show");
          status.focus();
        }
        var keep = form.querySelector("input[name=physician]");
        var keepVal = keep ? keep.value : null;
        form.reset();
        if (keep) { keep.value = keepVal; }
      });
      form.querySelectorAll("input, select, textarea").forEach(function (input) {
        input.addEventListener("input", function () {
          var field = input.closest(".field");
          if (field) { field.classList.remove("invalid"); }
        });
      });
    });
    document.addEventListener("owm:langchange", function () {
      document.querySelectorAll("form[data-demo] .form-status.show").forEach(function (status) {
        var form = status.closest("form");
        status.textContent = t(form.getAttribute("data-msg-en") || "", form.getAttribute("data-msg-es") || "");
      });
    });
  }
})();
