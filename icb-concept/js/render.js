/* ============================================================================
   ICB.render — shared HTML renderers used across views.
   All dynamic text passes through esc(); data files are trusted but this
   keeps the habit safe if content ever comes from elsewhere.
   ========================================================================== */
window.ICB = window.ICB || {};

(function () {
  "use strict";

  /* Everything user-visible goes through here, so this is the right place
     to resolve a translated value. A data field may be a plain string or
     an { en, es } pair, and a view should not have to know which: passing
     the pair straight in used to render "[object Object]". */
  function esc(s) {
    if (s != null && typeof s === "object" && !Array.isArray(s) &&
        (typeof s.en === "string" || typeof s.es === "string")) {
      s = ICB.i18n.t(s);
    }
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function extAttrs() {
    return ' target="_blank" rel="noopener noreferrer"';
  }

  /* Canonical WhatsApp chat link: digits-only wa.me URL with a short,
     neutral prefilled greeting the visitor is free to replace.

     The greeting goes in the language the visitor is reading, since it is
     what a branch will receive from them. Callers may hand in either a
     plain string or an { en, es } pair. */
  var WA_PREFILL = {
    en: "Hello ICB, I am contacting you through your website.",
    es: "Hola ICB, le escribo desde su sitio web."
  };
  function waHref(waDigits, prefill) {
    return "https://wa.me/" + String(waDigits).replace(/\D/g, "") +
      "?text=" + encodeURIComponent(ICB.i18n.t(prefill || WA_PREFILL));
  }

  function extNote(host) {
    return '<span class="visually-hidden"> (' + esc(ICB.s("openInNewTab", { host: host || "external site" })) + ")</span>";
  }

  function extIcon() {
    return '<svg viewBox="0 0 24 24" class="ext-mark" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M10 5.5H5.5v13h13V14"/><path d="M13.5 4.5h6v6M19 5l-7.5 7.5"/></svg>';
  }

  function hostOf(href) {
    var m = /^https?:\/\/([^/]+)/.exec(href);
    return m ? m[1].replace(/^www\./, "") : "external site";
  }

  /* Generic link/button that understands external targets. */
  function action(a, cls) {
    var external = a.external || /^https?:/.test(a.href || "");
    var href = a.href || "#/";
    var out = '<a class="' + cls + '" href="' + esc(href) + '"' + (external ? extAttrs() : "") + ">";
    out += esc(ICB.t(a.label));
    if (external) out += extIcon() + extNote(hostOf(href));
    return out + "</a>";
  }

  /* Product category card. A quotable category asks for a quote and
     carries itself into the enquiry, so the product is never chosen
     twice. Anything else keeps a plain contact route. */
  function productCard(p) {
    var first = '<a href="' + esc(p.route) + '">' + esc(ICB.s("learnMore")) + "</a>";
    var second;
    if (p.quote === true) {
      second = '<a href="' + esc(ICB.DATA.quoteHref(p.id)) + '">' + esc(ICB.s("requestQuote")) + "</a>";
    } else {
      second = '<a href="#/contact?topic=other&category=' + esc(p.id) + '">' + esc(ICB.s("contactICB")) + "</a>";
    }
    return '' +
      '<article class="card rv" data-product-card="' + esc(p.id) + '">' +
        '<div class="card-art art-panel" data-img-slot="product-' + esc(p.id) + '">' + ICB.art.panel(p.artMotif) + "</div>" +
        '<div class="card-body">' +
          '<div class="card-glyph">' + ICB.art.glyph(p.glyph) + "</div>" +
          "<h3><a href=\"" + esc(p.route) + '">' + esc(p.name) + "</a></h3>" +
          '<p class="card-desc">' + esc(ICB.t(p.short)) + "</p>" +
          '<div class="card-links">' +
            first +
            second +
          "</div>" +
        "</div>" +
      "</article>";
  }

  /* Task tile (home action bar + mobile menu). The glyph sits centred in
     its own chip so a row of tiles reads as one considered set. */
  function actionTile(t) {
    var external = !!t.external;
    var href = esc(t.href);
    var accent = t.id === "claim" ? " action-tile--accent" : "";
    var out = '<a class="action-tile' + accent + '" href="' + href + '"' + (external ? extAttrs() : "") + ">";
    out += '<span class="tile-chip">' + ICB.art.glyph(t.glyph) + "</span>";
    out += '<span class="tile-label">' + esc(ICB.t(t.label)) + (external ? extNote(hostOf(t.href)) : "") + "</span>";
    if (t.note) out += '<span class="tile-note">' + esc(ICB.t(t.note)) + (external ? ' <span aria-hidden="true">&#8599;</span>' : "") + "</span>";
    return out + "</a>";
  }

  /* Claim pathway card.

     The form button used to be a link to the site this one replaces. It
     is now ICB's own PDF, served from here and downloaded rather than
     opened: a claimant on a phone who taps a form wants it saved, not a
     new tab they lose when they switch apps. data-asset-href so the
     single-file preview downloads the bundled copy. */
  function claimCard(c) {
    return '' +
      '<article class="pathway rv" id="claim-' + esc(c.anchor) + '" data-anchor="' + esc(c.anchor) + '">' +
        '<div class="pathway-head">' +
          '<span class="pathway-glyph">' + ICB.art.glyph(c.glyph) + "</span>" +
          "<h3>" + esc(ICB.t(c.name)) + "</h3>" +
        "</div>" +
        '<p class="pathway-lead">' + esc(ICB.t(c.lead)) + "</p>" +
        /* One button, the form itself. There used to be a second,
           "Fill it out online", opening a copy of the form that filled
           in on the device and made its own PDF. ICB asked for it to
           go on 4 Nov 2026 and the reasons are good ones: it never
           sent anything to ICB, so the claimant still had to; answers
           sat in the device's storage, which on a shared computer is
           somebody else's claim; it only ever produced an English PDF;
           and it had to be kept in step with every change ICB made to
           the real forms. One version of each form, the one the
           branches use, is worth more than a convenience that did not
           convey. */
        /* One file, in both languages. ICB decided on 2 Dec 2026 that
           claim forms are English only, after asking for Spanish ones
           on 4 Nov and getting them. The Spanish page still labels the
           button in Spanish, which is the part of that request that
           stands. See js/data/claims.js before restoring anything. */
        '<div class="pathway-actions">' +
          '<a class="btn btn-primary btn-sm" data-asset-href="' + esc(c.formFile) + '"' +
            ' href="' + esc(c.formFile) + '" download>' +
            ICB.art.glyph("download") + "<span>" +
            esc(ICB.s("claimsFormBtn", { form: c.formLabel })) + "</span></a>" +
        "</div>" +
        '<p class="pathway-note">' + esc(ICB.s("claimsFormNote")) + "</p>" +
      "</article>";
  }

  /* Location card. */
  function locationCard(l) {
    var out = '<article class="loc-card rv" data-loc-card="' + esc(l.id) + '" data-district="' + esc(l.district) + '">';
    out += '<div class="loc-head"><h3>' + esc(l.name) + "</h3>" +
      '<span class="badge' + (l.type === "Agency" ? " badge--gold" : "") + '">' + esc(ICB.s("locType" + l.type.replace(/\s+/g, ""))) + "</span></div>";
    out += '<p class="loc-addr">' + esc(l.address) + "</p>";
    /* Most offices keep the standard hours, so the card falls back to
       them. A location can carry its own, which the border branches do,
       or set hours to false where ICB has not confirmed any, and
       nothing is shown then rather than a guess.

       One line per row of the schedule. A midday close and a Saturday
       morning do not fit on one line on a phone without wrapping into
       something unreadable, so each row gets its own. */
    var hours = l.hours === undefined ? ICB.DATA.site.hours : l.hours;
    var hourLines = hours && hours.lines ? hours.lines : [];
    if (hourLines.length) {
      out += '<p class="loc-hours">' + ICB.art.glyph("clock") + "<span>" +
        "<b>" + esc(ICB.s("openingHours")) + "</b> " +
        hourLines.map(function (line) { return esc(line); }).join("<br>") +
        "</span></p>";
    }
    if (l.note) out += '<p class="loc-note">' + esc(l.note) + "</p>";
    out += '<div class="loc-actions">';
    for (var i = 0; i < l.phones.length; i++) {
      out += '<a class="msg-action" href="tel:' + esc(l.phones[i].tel) + '">' + ICB.art.glyph("phone") +
        "<span>" + esc(ICB.s("callDisplay", { n: l.phones[i].display })) + "</span></a>";
    }
    /* A WhatsApp line is usually a mobile number, so it is offered as a
       call too. Not one ICB publishes as WhatsApp only: callable: false
       keeps it off every calling surface, because a call button on a
       number that takes no calls is a dead end. */
    var callable = ICB.DATA.callableWhatsapps(l);
    callable.forEach(function (w) {
      var digits = String(w.wa).replace(/\D/g, "");
      out += '<a class="msg-action" href="tel:+' + esc(digits) + '">' + ICB.art.glyph("phone") +
        "<span>" + esc(ICB.s("callDisplay", { n: w.display })) + "</span></a>";
    });
    /* Only where ICB publishes no callable number does the Corporate
       Office stand in, clearly labelled as such. */
    if (!l.phones.length && !callable.length && l.corporateLine) {
      var co = ICB.DATA.site.corporate;
      out += '<a class="msg-action msg-action--corp" href="tel:' + esc(co.phoneTel) + '">' + ICB.art.glyph("phone") +
        "<span>" + esc(ICB.s("corporateOfficeN", { n: co.phoneDisplay })) + "</span></a>";
    }
    (l.whatsapps || []).forEach(function (w) {
      out += '<a class="msg-action msg-action--wa" href="' + esc(waHref(w.wa)) + '"' + extAttrs() + ">" + ICB.art.waIcon() +
        "<span>WhatsApp" + (w.label ? " " + esc(w.label) : "") + "</span>" + extNote("wa.me") + "</a>";
    });
    if (l.email) {
      out += '<a class="msg-action" href="mailto:' + esc(l.email) + '">' + ICB.art.glyph("mail") +
        "<span>" + esc(l.email) + "</span></a>";
    }
    out += '<a class="msg-action" href="https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(l.mapQuery) + '"' + extAttrs() + ">" +
      ICB.art.glyph("marker") + "<span>" + esc(ICB.s("directions")) + "</span>" + extNote("google.com/maps") + "</a>";
    out += "</div></article>";
    return out;
  }

  /* Numbered steps list. */
  function steps(list) {
    return '<ol class="steps">' + list.map(function (s) {
      return '<li class="step rv"><span class="step-num" aria-hidden="true">' + s.n + "</span>" +
        "<div><h3>" + esc(ICB.t(s.title)) + "</h3><p>" + esc(ICB.t(s.body)) + "</p></div></li>";
    }).join("") + "</ol>";
  }

  /* Breadcrumb. Up-navigation, not back-navigation: it always leads to
     the same place regardless of how the reader arrived, which is the
     more predictable of the two and the reason this concept carries no
     history back button of its own. Every interior page has one, so
     there is always a visible route home even where the browser's own
     chrome is hidden, as it is inside a preview frame.

     The last entry is the current page and is not a link. Lives in the
     dark page hero, hence the --dark variant. */
  function crumbs(trail) {
    var items = trail.map(function (c, i) {
      return i === trail.length - 1
        ? '<li aria-current="page">' + esc(c.label) + "</li>"
        : '<li><a href="' + esc(c.href) + '">' + esc(c.label) + "</a></li>";
    }).join("");
    return '<nav class="crumbs crumbs--dark" aria-label="' + esc(ICB.s("breadcrumb")) + '"><ol>' + items + "</ol></nav>";
  }

  /* An interior page one level below the homepage. */
  function crumbsHome(label) {
    return crumbs([{ label: ICB.s("home"), href: "#/" }, { label: label }]);
  }

  /* Section heading block. */
  function sectionHead(opts) {
    var out = '<div class="section-head' + (opts.center ? " section-head--center" : "") + (opts.rv === false ? "" : " rv") + '">';
    if (opts.eyebrow) out += '<span class="eyebrow">' + esc(ICB.t(opts.eyebrow)) + "</span>";
    /* The id goes on the heading. Twenty-eight callers pass one and every
       one of them wraps the section in aria-labelledby pointing at it, so
       until now each of those sections named a heading that was not in
       the document and announced itself as unlabelled. */
    out += "<h2" + (opts.id ? ' id="' + esc(opts.id) + '"' : "") + ">" +
      esc(ICB.t(opts.title)) + "</h2>";
    if (opts.sub) out += "<p>" + esc(ICB.t(opts.sub)) + "</p>";
    return out + "</div>";
  }

  /* Full-width dark CTA band. */
  function band(opts) {
    var out = '<div class="band on-dark rv"' + (opts.slot ? ' data-img-slot="' + esc(opts.slot) + '"' : "") + ">";
    out += '<div class="band-art art-panel" aria-hidden="true">' + ICB.art.panel(opts.motif || "heritage") + "</div>";
    out += '<div class="band-inner">';
    if (opts.eyebrow) out += '<span class="eyebrow">' + esc(ICB.t(opts.eyebrow)) + "</span>";
    out += "<" + (opts.hTag || "h2") + ">" + esc(ICB.t(opts.title)) + "</" + (opts.hTag || "h2") + ">";
    /* A small line under the title, for a heading that has to stay in
       one language. ICB's slogan is painted on their wall in English
       and stays in English on both versions of the site; on the
       Spanish page, ICB asked for a small translation underneath it,
       which is what this renders. Give gloss an empty string for the
       language that needs none and nothing is printed. */
    if (opts.gloss && ICB.t(opts.gloss)) out += '<p class="band-gloss">' + esc(ICB.t(opts.gloss)) + "</p>";
    if (opts.body) out += "<p>" + esc(ICB.t(opts.body)) + "</p>";
    if (opts.actions && opts.actions.length) {
      out += '<div class="btn-row">';
      for (var i = 0; i < opts.actions.length; i++) {
        var a = opts.actions[i];
        out += action(a, "btn " + (i === 0 ? "btn-gold" : "btn-light"));
      }
      out += "</div>";
    }
    return out + "</div></div>";
  }

  /* ------------------------------------------------------------------ */
  /* Guided discovery quiz (shared by home + insurance hub)              */
  /* ------------------------------------------------------------------ */

  /* Every blurb here either restates ICB's own published description of a
     category or is plain navigational copy. None of them state policy
     terms, legal requirements or what a visitor should buy. */
  var QUIZ_OPTIONS = [
    { id: "home", label: { en: "My home", es: "Mi casa" }, glyph: "house", productId: "property",
      blurb: { en: "Homeowners and renters are both covered under Property Insurance.", es: "Home Owners y Renters están cubiertos bajo Property Insurance." } },
    { id: "vehicle", label: { en: "My vehicle", es: "Mi vehículo" }, glyph: "car", productId: "motor",
      blurb: { en: "From personal vehicles to taxis, buses and heavy-duty equipment.", es: "Desde vehículos personales hasta taxis, autobuses y equipo pesado." } },
    { id: "business", label: { en: "My business", es: "Mi negocio" }, glyph: "briefcase", special: "business",
      blurb: { en: "ICB offers insurance for businesses across Belize.", es: "ICB ofrece seguros para empresas en todo Belice." } },
    { id: "boat", label: { en: "A boat or vessel", es: "Una embarcación" }, glyph: "boat", productId: "marine",
      blurb: { en: "Marine Hull Insurance, customizable to third party and passenger liability.", es: "Marine Hull Insurance, personalizable para responsabilidad ante terceros y pasajeros." } },
    { id: "goods", label: { en: "Goods in transit", es: "Mercancía en tránsito" }, glyph: "container", productId: "cargo",
      blurb: { en: "Warehouse-to-warehouse protection for goods in transit.", es: "Protección de bodega a bodega para mercancía en tránsito." } },
    { id: "commercial-liability", label: { en: "Commercial liability", es: "Responsabilidad comercial" }, glyph: "scales", productId: "liability",
      blurb: { en: "Liability and miscellaneous products arranged around specific business exposures.", es: "Productos de responsabilidad y misceláneos organizados según exposiciones específicas del negocio." } },
    /* No legal assertions about driving in Mexico: ICB presents this line
       entirely through ANA Seguros. */
    { id: "mexico", label: { en: "A drive into Mexico", es: "Un viaje a México" }, glyph: "border", productId: "mexican",
      blurb: { en: "ICB's Mexican Insurance is provided through ANA Seguros.", es: "Mexican Insurance de ICB se ofrece a través de ANA Seguros." } },
    { id: "unsure", label: { en: "I'm not sure", es: "No estoy seguro" }, glyph: "question", special: "unsure",
      blurb: { en: "No problem. The ICB team will point you in the right direction.", es: "No hay problema. El equipo de ICB le orientará." } }
  ];

  /* The note under a quote action, so a result never reads as a price. */
  function quoteNote() {
    return '<p class="quiz-note">' + esc(ICB.t(ICB.DATA.quoteNote)) + "</p>";
  }

  function quizResult(opt) {
    var out = '<span class="eyebrow">' + esc(ICB.s("quizStart")) + "</span>";
    if (opt.special === "business") {
      out += "<h3>" + esc(ICB.s("quizBusinessTitle")) + "</h3><p>" + esc(ICB.t(opt.blurb)) + "</p>" +
        '<div class="btn-row">' +
        '<a class="btn btn-primary" href="#/business">' + esc(ICB.s("exploreBusiness")) + "</a>" +
        '<a class="btn btn-ghost" href="#/contact?topic=business">' + esc(ICB.s("requestQuote")) + "</a>" +
        "</div>" + quoteNote();
    } else if (opt.special === "unsure") {
      out += "<h3>" + esc(ICB.s("quizUnsureTitle")) + "</h3><p>" + esc(ICB.t(opt.blurb)) +
        " " + esc(ICB.s("quizUnsureExtra")) + "</p>" +
        '<div class="btn-row">' +
        '<a class="btn btn-primary" href="#/contact?topic=new-cover">' + esc(ICB.s("talkToICB")) + "</a>" +
        '<a class="btn btn-ghost" href="#/insurance">' + esc(ICB.s("seeAllInsurance")) + "</a>" +
        "</div>";
    } else {
      var p = ICB.DATA.productById(opt.productId);
      /* A quotable category leads with the quote and carries itself into
         the enquiry. Anything else keeps a plain contact route. */
      var second = p.quote === true
        ? '<a class="btn btn-primary" href="' + esc(ICB.DATA.quoteHref(p.id)) + '">' + esc(ICB.s("requestQuote")) + "</a>"
        : '<a class="btn btn-primary" href="#/contact?topic=other&category=' + esc(p.id) + '">' + esc(ICB.s("contactICB")) + "</a>";
      out += "<h3>" + esc(p.name) + "</h3><p>" + esc(ICB.t(opt.blurb)) + "</p>" +
        '<div class="btn-row">' +
        second +
        '<a class="btn btn-ghost" href="' + esc(p.route) + '">' + esc(ICB.s("learnAboutProduct", { product: p.name })) + "</a>" +
        "</div>" +
        (p.quote === true ? quoteNote() : "");
    }
    return out;
  }

  function quiz(headingId) {
    var opts = QUIZ_OPTIONS.map(function (o) {
      return '<button type="button" class="quiz-option" data-quiz-option="' + o.id + '" aria-pressed="false">' +
        '<span class="tile-chip">' + ICB.art.glyph(o.glyph) + "</span>" +
        '<span class="tile-label">' + esc(ICB.t(o.label)) + "</span></button>";
    }).join("");
    return '<div class="quiz-panel rv">' +
      '<h2 id="' + esc(headingId || "quiz-title") + '">' + esc(ICB.s("quizTitle")) + "</h2>" +
      '<div class="quiz-grid" role="group" aria-label="' + esc(ICB.s("quizGroupLabel")) + '">' + opts + "</div>" +
      '<div class="quiz-result" data-quiz-result aria-live="polite"></div>' +
      "</div>";
  }

  /* The answer renders underneath the tiles. On a phone the tile grid is
     four rows tall, so the answer arrives off screen and a tap reads as
     nothing having happened. Bring it into view: below the sticky header,
     clear of the fixed quick bar, and only when it is not already
     comfortably on screen, so a second tap on a desktop does not yank the
     page around for no reason. */
  function revealResult(el) {
    var header = document.querySelector(".site-header");
    var bar = document.querySelector(".quick-bar");
    var barShown = bar && getComputedStyle(bar).display !== "none";
    var headroom = header ? header.getBoundingClientRect().height : 0;
    var floor = window.innerHeight - (barShown ? bar.getBoundingClientRect().height : 0);
    var box = el.getBoundingClientRect();
    var pad = 16;

    if (box.top >= headroom + pad && box.bottom <= floor - pad) return;

    /* Anchored by its top, so a panel taller than the space left still
       starts where the reader is looking. */
    var top = Math.max(0, (window.pageYOffset || 0) + box.top - headroom - pad);
    var still = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    try {
      window.scrollTo({ top: top, behavior: still ? "auto" : "smooth" });
    } catch (e) {
      window.scrollTo(0, top);   // older engines: no options object
    }
  }

  function initQuiz(mount) {
    var result = mount.querySelector("[data-quiz-result]");
    var buttons = mount.querySelectorAll("[data-quiz-option]");
    Array.prototype.forEach.call(buttons, function (btn) {
      btn.addEventListener("click", function () {
        Array.prototype.forEach.call(buttons, function (b) {
          b.setAttribute("aria-pressed", String(b === btn));
        });
        var opt = null;
        for (var i = 0; i < QUIZ_OPTIONS.length; i++) {
          if (QUIZ_OPTIONS[i].id === btn.getAttribute("data-quiz-option")) opt = QUIZ_OPTIONS[i];
        }
        result.innerHTML = '<div class="quiz-result-inner">' + quizResult(opt) + "</div>";
        result.classList.add("has-result");
        // One frame, so the new panel is laid out before it is measured.
        requestAnimationFrame(function () { revealResult(result); });
      });
    });
  }

  /* Future digital assistance placeholder: a note, not a chat interface. */
  /* The interface is built to host an ICB digital assistant later. Nothing
     is shown to visitors about it, because ICB has not announced one.
     INTERNAL TODO (not client-facing): when ICB approves an assistant,
     render its entry point here. */
  function assistBadge() { return ""; }

  /* ------------------------------ Gallery ------------------------------ */

  /* One tile in the branch gallery. A tile with a photograph opens the
     lightbox. A tile without one renders a designed location plate built
     from the verified branch record, and links to that branch on the
     Locations page. Nothing is captioned with an unverified identity. */
  function branchTile(b, photoIndex) {
    var cls = "gallery-item rv" + (b.light ? " gallery-item--light" : "");
    var cap = '<figcaption>' +
        '<span class="g-name">' + esc(ICB.t(b.caption)) + "</span>" +
        (b.sub ? '<span class="g-sub">' + esc(b.sub) + "</span>" : "") +
      "</figcaption>";

    if (b.src) {
      /* WebP first where the entry has one, with the file in src as the
         fallback. Both go through the asset resolver, so the single-file
         build substitutes each on its own. */
      /* The tiles are a fixed height and the photographs are not all the
         same shape, so cover crops something off every one of them, and
         which axis it crops off changes with the screen: a four-by-three
         frame loses its sides in the four-column grid and loses its top
         and bottom on a phone. pos is the focal point for that crop, the
         way it is for the photo slots in art.js, and it is set on the
         frames where the branch sign would otherwise be clipped. */
      var style = b.pos ? ' style="object-position: ' + esc(b.pos) + '"' : "";
      var pic = (b.webp && b.webp.length)
        ? "<picture>" + b.webp.map(function (c) {
            return '<source type="image/webp" data-asset-srcset="' + esc(c.src) + '">';
          }).join("") +
          '<img data-asset="' + esc(b.src) + '" alt="' + esc(b.alt) + '"' + style + ' loading="lazy"></picture>'
        : '<img data-asset="' + esc(b.src) + '" alt="' + esc(b.alt) + '"' + style + ' loading="lazy">';
      return '<figure class="' + cls + '">' +
        '<button type="button" class="g-open" data-lightbox="' + photoIndex + '" aria-label="' + esc(ICB.s("viewLarger", { caption: ICB.t(b.caption) })) + '">' +
          pic +
        "</button>" + cap +
      "</figure>";
    }

    /* The plate carries the identity itself, so it needs no caption bar. */
    return '<figure class="' + cls + ' gallery-item--plate">' +
      '<a class="g-open g-plate" href="#/locations" aria-label="' + esc(ICB.s("seeOnLocations", { name: ICB.t(b.caption) })) + '">' +
        '<span class="g-plate-inner">' +
          '<span class="g-plate-mark">' + ICB.art.glyph("marker") + "</span>" +
          '<span class="g-plate-name">' + esc(ICB.t(b.caption)) + "</span>" +
          (b.sub ? '<span class="g-plate-type">' + esc(b.sub) + "</span>" : "") +
        "</span>" +
      "</a>" +
    "</figure>";
  }

  /* Branch gallery grid. limit trims it for the homepage teaser. */
  /* limit is the home page's strip; the Gallery page passes none and
     gets everything. homeHidden drops a tile from the strip only, for a
     frame that earns its place in the full gallery but not in the six
     the home page has room for. */
  function branchGallery(limit) {
    var all = ICB.DATA.galleryBranches();
    var list = limit
      ? all.filter(function (b) { return !b.homeHidden; }).slice(0, limit)
      : all;
    var photoIndex = -1;
    return list.map(function (b) {
      if (b.src) photoIndex += 1;
      return branchTile(b, photoIndex);
    }).join("");
  }

  /* ICB in Motion: the ICB films, each a real player with sound.
     Click to play; nothing downloads until the visitor asks for it. */
  function filmCard(f, i) {
    return '' +
      '<figure class="film rv" data-film lang="' + esc(f.lang) + '">' +
        '<div class="film-frame">' +
          '<img class="film-poster" data-asset="' + esc(f.poster) + '" alt="" loading="lazy">' +
          '<video class="film-video" data-asset-defer data-asset="' + esc(f.src) + '" data-asset-poster="' + esc(f.poster) + '"' +
            ' preload="none" playsinline controls hidden' +
            ' aria-label="' + esc(f.altTitle || f.title) + '"></video>' +
          '<button type="button" class="play-btn" data-film-play' +
            ' aria-label="' + esc(ICB.s("playFilm", { title: f.altTitle || f.title })) + '">' +
            ICB.art.glyph("play") +
          "</button>" +
          '<p class="video-note" data-film-note hidden>' + esc(ICB.s("filmUnavailable")) + "</p>" +
          '<span class="film-lang" aria-hidden="true">' + esc(f.langLabel) + "</span>" +
        "</div>" +
        '<figcaption class="film-cap">' +
          '<span class="eyebrow">' + esc(ICB.t(f.kicker)) + "</span>" +
          "<h3>" + esc(f.title) + "</h3>" +
          "<p>" + esc(ICB.t(f.blurb)) + "</p>" +
        "</figcaption>" +
      "</figure>";
  }

  /* A video from ICB's YouTube channel, drawn as a card that is not yet
     a YouTube embed.

     Nothing is fetched from YouTube until the visitor presses play: no
     iframe, no script, no thumbnail, no cookie. An embed left in the
     page would reach a third party on every visit, for every visitor,
     whether or not anyone ever watched anything, and the rest of this
     site is built on not doing that.

     Pressing play swaps in the player, on youtube-nocookie.com, which is
     the same video without the tracking that the ordinary domain
     carries. */
  /* mm:ss, the way the channel itself writes it. */
  function clockTime(seconds) {
    var s = Math.max(0, Math.round(seconds || 0));
    return Math.floor(s / 60) + ":" + ("0" + (s % 60)).slice(-2);
  }

  function youtubeCard(v, i) {
    var label = v.title ? ICB.t(v.title) : ICB.s("icbVideoN", { n: i + 1 });
    /* No running time printed under the card: ICB's own thumbnail
       already carries it in the corner, the way it does on the channel,
       and the language is on the badge over the frame. The caption is
       the title and nothing else, which is also how YouTube reads. */
    var meta = "";
    return '' +
      '<figure class="ytv rv" data-yt="' + esc(v.id) + '" data-yt-title="' + esc(label) + '"' +
        (v.lang ? ' lang="' + esc(v.lang) + '"' : "") + ">" +
        '<div class="ytv-frame">' +
          /* ICB's own thumbnail, shipped as a site asset rather than
             fetched from YouTube, so the card looks exactly like the
             channel without the page reaching a third party to do it. */
          (v.poster ? '<img class="ytv-poster" data-asset="' + esc(v.poster) +
            '" alt="" width="480" height="270" loading="lazy">' : "") +
          /* No title written across the cover: it is the heading
             directly underneath, and saying it twice reads as a
             mistake. The button still carries it for a screen reader. */
          '<button type="button" class="ytv-cover" data-yt-play' +
            ' aria-label="' + esc(ICB.s("playFilm", { title: label })) + '">' +
            '<span class="ytv-play" aria-hidden="true">' + ICB.art.glyph("play") + "</span>" +
          "</button>" +
          (v.langLabel ? '<span class="film-lang" aria-hidden="true">' +
            esc(v.langLabel) + "</span>" : "") +
        "</div>" +
        (v.title || v.caption
          ? '<figcaption class="ytv-cap">' +
              (v.title ? "<h3>" + esc(ICB.t(v.title)) + "</h3>" : "") +
              (v.caption ? "<p>" + esc(ICB.t(v.caption)) + "</p>" : "") +
              (meta ? '<p class="ytv-meta">' + esc(meta) + "</p>" : "") +
            "</figcaption>"
          : "") +
      "</figure>";
  }

  function youtubeSection(opts) {
    opts = opts || {};
    var list = (ICB.DATA.gallery.video && ICB.DATA.gallery.video.youtube) || [];
    if (!list.length) return "";
    return '' +
      '<section class="section' + (opts.tint ? " section--tint" : "") + '" aria-labelledby="ytv-title">' +
        '<div class="shell">' +
          sectionHead({
            eyebrow: ICB.s("icbInMotion"),
            title: opts.title || ICB.s("icbOnYouTube"),
            sub: opts.sub || null,
            id: "ytv-title"
          }) +
          '<div class="ytv-grid">' + list.map(youtubeCard).join("") + "</div>" +
          '<p class="ytv-note">' + esc(ICB.s("youtubeNote")) + "</p>" +
        "</div>" +
      "</section>";
  }

  function motionSection(opts) {
    opts = opts || {};
    var films = ICB.DATA.gallery.video.films;
    return '' +
      '<section class="section' + (opts.tint ? " section--tint" : "") + '" aria-labelledby="motion-title">' +
        '<div class="shell">' +
          sectionHead({
            eyebrow: ICB.s("icbInMotion"),
            title: opts.title || ICB.s("theICBFilms"),
            sub: opts.sub || null,
            id: "motion-title"
          }) +
          '<div class="film-grid">' + films.map(filmCard).join("") + "</div>" +
        "</div>" +
      "</section>";
  }


  /* ------------------------------------------------------------------ */
  /* Questions and answers                                               */
  /* ------------------------------------------------------------------ */

  /* One question. Built on <details> rather than a scripted accordion,
     for three reasons: it opens without JavaScript, the screen reader
     announcements are the browser's own and correct, and the answer is
     in the document whether it is open or shut, so a crawler and an
     answer engine read the whole thing. A scripted accordion that
     injects the answer on click gives all three of those away. */
  function faqItem(qa, opts) {
    opts = opts || {};
    var open = opts.open ? " open" : "";
    var out = '<details class="faq-item"' + open + '>' +
      '<summary class="faq-q"><span>' + esc(ICB.t(qa.q)) + "</span>" +
      '<span class="faq-mark" aria-hidden="true"></span></summary>' +
      '<div class="faq-a">';

    out += paragraphs(ICB.t(qa.a));

    if (qa.list) {
      out += "<ul>" + qa.list.map(function (x) {
        return "<li>" + esc(ICB.t(x)) + "</li>";
      }).join("") + "</ul>";
    }
    if (qa.groups) {
      out += qa.groups.map(function (g) {
        return '<div class="faq-group"><h4>' + esc(ICB.t(g.title)) + "</h4><ul>" +
          g.list.map(function (x) { return "<li>" + esc(ICB.t(x)) + "</li>"; }).join("") +
          "</ul></div>";
      }).join("");
    }
    if (qa.table) {
      /* fromBanks: the rows are ICB's bank accounts, read from the
         payments data so this table and the Payments page cannot say
         different things. The account name is upper-cased because
         that is how a bank prints it on a transfer screen, and the
         three rows used to disagree with each other about even that.
         js/data/payments.js loads after this file's data, so the rows
         are built here, at render time, not where the question is
         written. */
      var rows = qa.table.rows;
      if (qa.table.fromBanks) {
        rows = ((ICB.DATA.payments && ICB.DATA.payments.banks) || []).map(function (b) {
          return [b.name.replace(/ Ltd\.$/, ""), b.accountName.toUpperCase(), b.account];
        });
      }
      out += '<div class="faq-table-wrap"><table class="faq-table"><thead><tr>' +
        qa.table.cols.map(function (c) { return "<th>" + esc(ICB.t(c)) + "</th>"; }).join("") +
        "</tr></thead><tbody>" +
        rows.map(function (row) {
          return "<tr>" + row.map(function (cell) {
            /* A cell can hold several lines, which is how ICB lists the
               documents a product needs. They read as a list, not as a
               paragraph with line breaks in it. */
            var lines = String(ICB.t(cell)).split("\n").filter(Boolean);
            return "<td>" + (lines.length > 1
              ? "<ul>" + lines.map(function (l) { return "<li>" + esc(l) + "</li>"; }).join("") + "</ul>"
              : esc(lines[0] || "")) + "</td>";
          }).join("") + "</tr>";
        }).join("") +
        "</tbody></table></div>";
    }
    if (qa.after) out += paragraphs(ICB.t(qa.after));
    if (qa.link) {
      out += '<p class="faq-link"><a href="' + esc(qa.link.href) + '">' +
        esc(ICB.t(qa.link.label)) + "</a></p>";
    }
    return out + "</div></details>";
  }

  /* A blank line in an answer starts a new paragraph. ICB writes the
     claims answers that way and they read badly as one block. */
  function paragraphs(text) {
    return String(text == null ? "" : text).split(/\n{2,}/).filter(function (x) {
      return x.trim();
    }).map(function (x) {
      return "<p>" + esc(x.trim()) + "</p>";
    }).join("");
  }

  /* The short block a page carries beside the thing it is about. Capped,
     because a page is not the FAQ: past about six questions it stops
     being a helpful aside and becomes a second page stapled underneath
     the first. The rest are a link away. */
  function faqBlock(pageKey, opts) {
    opts = opts || {};
    var items = ICB.DATA.faqFor(pageKey);
    if (!items.length) return "";
    var max = opts.max || 6;
    var shown = items.slice(0, max);
    var anchor = opts.section ? "@" + opts.section : "";
    return '<section class="section' + (opts.tint ? " section--tint" : "") +
        '" aria-labelledby="faq-' + esc(pageKey.replace(/[^a-z]/g, "")) + '-title">' +
        '<div class="shell shell--narrow">' +
          sectionHead({
            eyebrow: ICB.s("faqEyebrow"),
            title: opts.title || ICB.s("faqHeading"),
            id: "faq-" + pageKey.replace(/[^a-z]/g, "") + "-title"
          }) +
          '<div class="faq-list">' + shown.map(function (x) {
            return faqItem(x.qa);
          }).join("") + "</div>" +
          '<p class="faq-more"><a class="btn btn-outline btn-sm" href="#/faq' + anchor + '">' +
            esc(ICB.s(items.length > max ? "faqSeeAllMore" : "faqSeeAll",
                      { n: items.length - max })) + "</a></p>" +
        "</div>" +
      "</section>";
  }

  /* A date a reader recognises, in the language they are reading.

     Built by hand rather than with toLocaleDateString, because that
     formats against the BROWSER's locale, not the site's: a Belizean
     reader with a Spanish phone would get Spanish dates on the English
     pages. Parsed field by field rather than with new Date(iso), which
     reads a bare yyyy-mm-dd as UTC midnight and prints the day before
     in every timezone west of Greenwich, Belize included. */
  var MONTHS = {
    en: ["January", "February", "March", "April", "May", "June",
         "July", "August", "September", "October", "November", "December"],
    es: ["enero", "febrero", "marzo", "abril", "mayo", "junio",
         "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"]
  };
  function longDate(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ""));
    if (!m) return "";
    var lang = ICB.i18n.get() === "es" ? "es" : "en";
    var month = MONTHS[lang][Number(m[2]) - 1];
    var day = String(Number(m[3]));
    return lang === "es"
      ? day + " de " + month + " de " + m[1]
      : month + " " + day + ", " + m[1];
  }

  /* ICB's social accounts, as a row of logos.

     The logo is the whole link and carries no visible text, which is
     what ICB asked for and what the row on their own site does. That
     makes the accessible name load-bearing rather than a nicety: the
     <a> gets an aria-label, the mark inside is aria-hidden, and the
     row is a <ul> inside a <nav> so a screen reader can announce it as
     a group and skip it in one move. The visible title is for sighted
     readers and is hidden from the accessibility tree where the nav
     label already says the same thing.

     Each opens in a new tab, like every other outbound link here, and
     carries the same quiet "opens <host>" note for a screen reader. */
  function socialRow(opts) {
    var o = opts || {};
    var list = (ICB.DATA.site.social || []);
    if (!list.length) return "";
    var label = ICB.T("ICB on social media", "ICB en redes sociales");
    return '' +
      '<nav class="social-row' + (o.cls ? " " + o.cls : "") + '" aria-label="' + esc(label) + '">' +
        (o.title ? '<h3 class="social-row-title" aria-hidden="true">' + esc(ICB.t(o.title)) + "</h3>" : "") +
        "<ul>" + list.map(function (n) {
          /* The name goes in hidden text inside the link rather than in
             an aria-label. An aria-label replaces the link's contents
             outright, which would have thrown away the "opens
             facebook.com" note every other outbound link here carries.
             Hidden text adds to the name instead of replacing it, so a
             screen reader gets "ICB on Facebook (opens facebook.com)". */
          return '<li><a class="social-link" href="' + esc(n.href) + '"' + extAttrs() + ">" +
            ICB.art.brandIcon(n.id, "social-icon") +
            '<span class="visually-hidden">' + esc(ICB.t(n.label)) + "</span>" +
            extNote(hostOf(n.href)) +
          "</a></li>";
        }).join("") + "</ul>" +
      "</nav>";
  }

  ICB.render = {
    esc: esc,
    socialRow: socialRow,
    waHref: waHref,
    longDate: longDate,
    branchGallery: branchGallery,
    motionSection: motionSection,
    crumbs: crumbs,
    crumbsHome: crumbsHome,
    extAttrs: extAttrs,
    extNote: extNote,
    extIcon: extIcon,
    hostOf: hostOf,
    action: action,
    productCard: productCard,
    actionTile: actionTile,
    claimCard: claimCard,
    locationCard: locationCard,
    youtubeCard: youtubeCard,
    youtubeSection: youtubeSection,
    steps: steps,
    sectionHead: sectionHead,
    band: band,
    quiz: quiz,
    initQuiz: initQuiz,
    assistBadge: assistBadge,
    faqItem: faqItem,
    faqBlock: faqBlock,
    paragraphs: paragraphs
  };
})();
