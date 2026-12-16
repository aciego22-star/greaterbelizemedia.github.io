/* ============================================================
   Sutherland Septic Services — Interactions
   ============================================================ */
(function () {
  "use strict";

  var doc = document;

  /* ---- Sticky header shrink on scroll ---- */
  var header = doc.querySelector(".site-header");
  function onScroll() {
    if (!header) return;
    if (window.scrollY > 12) header.classList.add("scrolled");
    else header.classList.remove("scrolled");
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---- Mobile menu ---- */
  var toggle = doc.querySelector(".nav-toggle");
  var menu = doc.querySelector(".mobile-menu");
  var scrim = doc.querySelector(".scrim");
  var closeBtn = doc.querySelector(".mobile-menu-close");

  function openMenu() {
    if (!menu) return;
    menu.classList.add("open");
    if (scrim) scrim.classList.add("show");
    doc.body.style.overflow = "hidden";
  }
  function closeMenu() {
    if (!menu) return;
    menu.classList.remove("open");
    if (scrim) scrim.classList.remove("show");
    doc.body.style.overflow = "";
  }
  if (toggle) toggle.addEventListener("click", openMenu);
  if (closeBtn) closeBtn.addEventListener("click", closeMenu);
  if (scrim) scrim.addEventListener("click", closeMenu);
  if (menu) {
    menu.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("click", closeMenu);
    });
  }
  doc.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { closeMenu(); closeRoland(); }
  });

  /* ---- Scroll reveal ---- */
  var revealEls = doc.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && revealEls.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("in-view");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add("in-view"); });
  }

  /* ---- Gallery filtering ---- */
  var filterBtns = doc.querySelectorAll(".filter-btn");
  var galleryItems = doc.querySelectorAll(".gallery-item");
  if (filterBtns.length) {
    filterBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        filterBtns.forEach(function (b) { b.classList.remove("active"); });
        btn.classList.add("active");
        var filter = btn.getAttribute("data-filter");
        galleryItems.forEach(function (item) {
          var cats = item.getAttribute("data-category") || "";
          var show = filter === "all" || cats.indexOf(filter) !== -1;
          item.classList.toggle("is-hidden", !show);
        });
      });
    });
  }

  /* ---- Roland launcher (Chatbase embed) ----
     Every [data-roland] trigger + the floating FAB open the real Roland chat
     in a modal. The Chatbase widget renders its own UI (green header, avatar,
     greeting, prompt chips, mic/send bar), so the modal adds only a container
     and a close control. To swap chatbots, change ROLAND_EMBED below.
  ------------------------------------------------------------- */
  var ROLAND_EMBED = "https://www.chatbase.co/chatbot-iframe/3oMacSm0TBYNQ0AsnucmU";
  var rolandModal = null;
  var rolandLastFocus = null;

  function buildRolandModal() {
    var overlay = doc.createElement("div");
    overlay.className = "roland-modal";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-label", "Chat with Roland AI");

    var inner = doc.createElement("div");
    inner.className = "roland-modal-inner";

    var closeBtn = doc.createElement("button");
    closeBtn.className = "roland-modal-close";
    closeBtn.setAttribute("type", "button");
    closeBtn.setAttribute("aria-label", "Close Roland AI chat");
    closeBtn.innerHTML = '<svg class="icon" aria-hidden="true"><use href="images/icons.svg#close"></use></svg>';
    closeBtn.addEventListener("click", closeRoland);

    var card = doc.createElement("div");
    card.className = "roland-modal-card";

    // iframe built lazily on first open (below), appended into card
    inner.appendChild(closeBtn);
    inner.appendChild(card);
    overlay.appendChild(inner);

    // click on the backdrop (outside the chat) closes
    overlay.addEventListener("click", function (e) {
      if (e.target === overlay || e.target === inner) closeRoland();
    });

    doc.body.appendChild(overlay);
    rolandModal = { overlay: overlay, card: card, close: closeBtn, loaded: false };
    return rolandModal;
  }

  function openRoland() {
    var m = rolandModal || buildRolandModal();
    if (!m.loaded) {
      var iframe = doc.createElement("iframe");
      iframe.className = "roland-frame";
      iframe.setAttribute("src", ROLAND_EMBED);
      iframe.setAttribute("title", "Roland AI, Sutherland Septic Services");
      iframe.setAttribute("allow", "microphone");
      iframe.setAttribute("loading", "lazy");
      m.card.appendChild(iframe);
      m.loaded = true;
    }
    rolandLastFocus = doc.activeElement;
    m.overlay.classList.add("open");
    doc.body.style.overflow = "hidden";
    m.close.focus();
  }

  function closeRoland() {
    if (!rolandModal || !rolandModal.overlay.classList.contains("open")) return;
    rolandModal.overlay.classList.remove("open");
    doc.body.style.overflow = "";
    if (rolandLastFocus && typeof rolandLastFocus.focus === "function") rolandLastFocus.focus();
  }

  window.openRoland = openRoland;

  doc.querySelectorAll("[data-roland]").forEach(function (el) {
    el.addEventListener("click", function (e) {
      e.preventDefault();
      closeMenu();
      openRoland();
    });
  });

  /* ---- Contact form: photo upload label + friendly submit ---- */
  var fileInput = doc.querySelector("#photos");
  var fileLabel = doc.querySelector("#file-label");
  if (fileInput && fileLabel) {
    fileInput.addEventListener("change", function () {
      var n = fileInput.files.length;
      fileLabel.textContent = n ? (n + (n === 1 ? " photo" : " photos") + " selected") : "Tap to add photos of the issue";
    });
  }

  /* ---- Current year in footer ---- */
  doc.querySelectorAll("[data-year]").forEach(function (el) {
    el.textContent = new Date().getFullYear();
  });

  /* ---- Lightweight lazy video embed (click-to-load YouTube) ---- */
  doc.querySelectorAll("[data-yt]").forEach(function (wrap) {
    var trigger = wrap.querySelector(".video-placeholder");
    if (!trigger) return;
    trigger.addEventListener("click", function () {
      var id = wrap.getAttribute("data-yt");
      if (!id || id === "REPLACE_ID") return;
      var iframe = doc.createElement("iframe");
      iframe.setAttribute("src", "https://www.youtube-nocookie.com/embed/" + id + "?autoplay=1&rel=0");
      iframe.setAttribute("title", "Sutherland Septic Services video");
      iframe.setAttribute("allow", "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture");
      iframe.setAttribute("allowfullscreen", "");
      wrap.innerHTML = "";
      wrap.appendChild(iframe);
    });
  });

  /* ---- Back-to-top button (bottom-left) ----
     Appears once the visitor has scrolled down; smooth-scrolls to the top.
     The footer reserves a bottom strip (CSS) so this and the Roland pill
     never cover the copyright / "Developed by Austere Automations" credit. */
  var toTop = doc.querySelector(".to-top");
  if (toTop) {
    var toggleToTop = function () {
      if (window.scrollY > 480) toTop.classList.add("show");
      else toTop.classList.remove("show");
    };
    window.addEventListener("scroll", toggleToTop, { passive: true });
    toggleToTop();
    toTop.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  /* ---- Hero photo rotation (crossfade every 8s) ---- */
  var heroRotate = doc.querySelector("[data-hero-rotate]");
  if (heroRotate) {
    var slides = heroRotate.querySelectorAll(".hero-slide");
    if (slides.length > 1) {
      var current = 0;
      setInterval(function () {
        slides[current].classList.remove("is-active");
        current = (current + 1) % slides.length;
        slides[current].classList.add("is-active");
      }, 8000);
    }
  }

  /* ---- Holiday greeting popup -------------------------------------------
     Shows once per browser session. A refresh will NOT bring it back, because
     the flag lives in sessionStorage; closing the tab or browser clears it, so
     a fresh visit shows it again.

     It also switches itself off automatically after HOLIDAY_END, so a
     "Merry Christmas" message can never still be greeting people in February.
     To retire it early, set HOLIDAY_ON to false. To run it again next year,
     move the two dates below.
  ------------------------------------------------------------------------ */
  var HOLIDAY_ON    = true;
  var HOLIDAY_START = "2026-12-01";
  var HOLIDAY_END   = "2027-01-06"; // last day it may appear
  var HOLIDAY_KEY   = "sss-holiday-2026";

  function holidayInWindow() {
    var today = new Date();
    var d = today.getFullYear() + "-" +
            String(today.getMonth() + 1).padStart(2, "0") + "-" +
            String(today.getDate()).padStart(2, "0");
    return d >= HOLIDAY_START && d <= HOLIDAY_END;
  }

  function holidayAlreadySeen() {
    try { return sessionStorage.getItem(HOLIDAY_KEY) === "1"; }
    catch (e) { return false; }           // private mode: just show it
  }

  function markHolidaySeen() {
    try { sessionStorage.setItem(HOLIDAY_KEY, "1"); } catch (e) {}
  }

  var holidayModal = null;

  function closeHoliday() {
    if (!holidayModal) return;
    holidayModal.classList.remove("open");
    doc.body.style.overflow = "";
    setTimeout(function () {
      if (holidayModal && holidayModal.parentNode) holidayModal.parentNode.removeChild(holidayModal);
      holidayModal = null;
    }, 320);
  }

  function buildHoliday() {
    var o = doc.createElement("div");
    o.className = "xmas-modal";
    o.setAttribute("role", "dialog");
    o.setAttribute("aria-modal", "true");
    o.setAttribute("aria-labelledby", "xmasTitle");

    o.innerHTML =
      '<div class="xmas-card">' +
        '<button class="xmas-close" type="button" aria-label="Close holiday greeting">' +
          '<svg class="icon" aria-hidden="true"><use href="images/icons.svg#close"></use></svg>' +
        '</button>' +
        '<div class="xmas-top">' +
          '<span class="xmas-lights" aria-hidden="true"></span>' +
          '<img class="xmas-logo" src="images/logo-full.jpg" alt="Sutherland Septic Services" width="96" height="96" />' +
        '</div>' +
        '<div class="xmas-body">' +
          '<h2 class="xmas-script" id="xmasTitle">Merry Christmas<span>&amp; a Happy New Year</span></h2>' +
          '<div class="xmas-rule" aria-hidden="true">' +
            '<svg class="icon"><use href="images/icons.svg#sparkle"></use></svg>' +
          '</div>' +
          '<p class="xmas-lead">The management and staff of <strong>Sutherland Septic Services</strong> wish you and your family a Merry Christmas and a Happy New Year.</p>' +
          '<p class="xmas-open"><svg class="icon" aria-hidden="true"><use href="images/icons.svg#clock"></use></svg> Open 24 hours, all through the holidays</p>' +
          '<p class="xmas-note">Septic trouble does not take a holiday, so neither do we. Message us, book with Roland, or call any time.</p>' +
          '<div class="xmas-actions">' +
            '<button class="btn btn-primary btn-block" data-xmas-roland type="button">' +
              '<svg class="icon" aria-hidden="true"><use href="images/icons.svg#chat"></use></svg> Book with Roland AI</button>' +
            '<a class="btn btn-whatsapp btn-block" href="https://wa.me/5016146462">' +
              '<svg class="icon" aria-hidden="true"><use href="images/icons.svg#whatsapp"></use></svg> WhatsApp Us</a>' +
            '<a class="btn btn-dark btn-block" href="tel:+5016146462">' +
              '<svg class="icon" aria-hidden="true"><use href="images/icons.svg#phone"></use></svg> Call 614-6462</a>' +
          '</div>' +
          '<p class="xmas-thanks">Thank you for your overwhelming support in 2026. We look forward to serving you in 2027 and beyond.</p>' +
          '<p class="xmas-slogan">Sutherland Septic Services<span>"#1 inna d #2 business"</span></p>' +
        '</div>' +
      '</div>';

    doc.body.appendChild(o);

    o.querySelector(".xmas-close").addEventListener("click", closeHoliday);
    o.addEventListener("click", function (e) { if (e.target === o) closeHoliday(); });
    o.querySelector("[data-xmas-roland]").addEventListener("click", function () {
      closeHoliday();
      setTimeout(function () { if (window.openRoland) window.openRoland(); }, 260);
    });
    // dialing or messaging should dismiss the greeting behind it
    o.querySelectorAll('a[href^="tel:"], a[href^="https://wa.me"]').forEach(function (a) {
      a.addEventListener("click", function () { setTimeout(closeHoliday, 120); });
    });

    holidayModal = o;
    return o;
  }

  if (HOLIDAY_ON && holidayInWindow() && !holidayAlreadySeen()) {
    markHolidaySeen();
    setTimeout(function () {
      var o = buildHoliday();
      requestAnimationFrame(function () {
        o.classList.add("open");
        doc.body.style.overflow = "hidden";
        var c = o.querySelector(".xmas-close");
        if (c) c.focus();
      });
    }, 700); // let the page paint first
  }

})();
