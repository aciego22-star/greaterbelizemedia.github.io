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
    setupNav();
    setupDeck();
    setupVideo();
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

  /* ---------- Mobile navigation ---------- */
  function setupNav() {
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

  /* ---------- Hero preview deck ---------- */
  function setupDeck() {
    var deck = document.querySelector(".deck");
    if (!deck) { return; }
    var cards = Array.prototype.slice.call(deck.querySelectorAll(".deck-card"));
    var order = cards.map(function (_, i) { return i; });
    var timer = null;
    var paused = false;

    function render() {
      order.forEach(function (cardIndex, pos) {
        cards[cardIndex].setAttribute("data-pos", String(pos));
        cards[cardIndex].setAttribute("aria-pressed", pos === 0 ? "true" : "false");
      });
    }
    function bringFront(cardIndex) {
      order = [cardIndex].concat(order.filter(function (i) { return i !== cardIndex; }));
      render();
    }
    function next() { bringFront(order[1]); }
    function schedule() {
      clearInterval(timer);
      if (reduced.matches) { return; }
      timer = setInterval(function () {
        if (!paused && !document.hidden && window.innerWidth > 1000) { next(); }
      }, 6000);
    }

    cards.forEach(function (card, i) {
      card.addEventListener("click", function () { bringFront(i); schedule(); });
    });
    deck.addEventListener("mouseenter", function () { paused = true; });
    deck.addEventListener("mouseleave", function () { paused = false; });
    deck.addEventListener("focusin", function () { paused = true; });
    deck.addEventListener("focusout", function () { paused = false; });

    render();
    schedule();
  }

  /* ---------- Hero video: shown only once a real file can play ---------- */
  function setupVideo() {
    var hero = document.querySelector(".hero");
    var video = hero ? hero.querySelector("video") : null;
    var toggle = hero ? hero.querySelector(".video-toggle") : null;
    if (!video || !toggle) { return; }

    function syncToggle() {
      var playing = !video.paused;
      toggle.querySelector(".ic-pause").style.display = playing ? "" : "none";
      toggle.querySelector(".ic-play").style.display = playing ? "none" : "";
      var label = toggle.querySelector(".vt-label");
      label.textContent = playing ? t("Pause video", "Pausar video") : t("Play video", "Reproducir video");
      toggle.setAttribute("aria-label", label.textContent);
    }

    if (reduced.matches) { return; }

    video.muted = true;
    video.addEventListener("canplay", function () {
      hero.classList.add("video-ready");
      var p = video.play();
      if (p && p.catch) { p.catch(function () { syncToggle(); }); }
      syncToggle();
    }, { once: true });
    video.addEventListener("play", syncToggle);
    video.addEventListener("pause", syncToggle);
    toggle.addEventListener("click", function () {
      if (video.paused) { video.play(); } else { video.pause(); }
    });

    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        if (!hero.classList.contains("video-ready")) { return; }
        if (!entries[0].isIntersecting) { video.pause(); }
      }, { threshold: 0.1 }).observe(hero);
    }

    document.addEventListener("owm:langchange", function () {
      if (hero.classList.contains("video-ready")) { syncToggle(); }
    });

    video.preload = "auto";
    video.load();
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
