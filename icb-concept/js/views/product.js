/* ============================================================================
   Product detail view — one renderer for every published category.

   Someone who clicks "Learn more" has asked to understand the product, so
   the page answers five questions in order before it asks for anything:

     1 what is this insurance?          intro
     2 what can it help protect?        whyInsure / coverageOptions
     3 what options does ICB publish?   coverageOptions, covers, availableFor
     4 who may find it relevant?        forWho
     5 what should I do next?           the quote band

   Sections are driven entirely by what a product carries in
   js/data/products.js, so a sparse category renders a short page rather
   than a page full of empty headings.

   Two categories behave differently, and the renderer respects that:
   - anaPathways (Mexican): ICB directs people to ANA Seguros, so the page
     leads with those pathways rather than an ICB quote.
   - quote: true: calls to action read "Request a quote" and carry the
     category into the enquiry flow. It is a request, not a quotation:
     nothing is priced, approved or bound here, and the note under every
     such action says so.
   ========================================================================== */
window.ICB = window.ICB || {};
ICB.views = ICB.views || {};

(function () {
  "use strict";

  /* Copy that belongs to this view only, written in both languages
     where it is used. See ICB.T in js/i18n.js. */
  var T = ICB.T;

  function labelledList(label, items, R) {
    if (!items || !items.length) return "";
    var li = items.map(function (c) {
      return '<li class="rv">' + ICB.art.glyph("check") + "<span>" + R.esc(c) + "</span></li>";
    }).join("");
    return '<h3 class="prod-list-label">' + R.esc(label) + "</h3>" +
      '<ul class="values-list prod-covers">' + li + "</ul>";
  }

  /* Short lead-in block: a heading and a paragraph or two at a readable
     measure. Used for intro and whyInsure. */
  function proseBlock(block, R, opts) {
    if (!block) return "";
    opts = opts || {};
    var paras = (block.body || []).map(function (p) {
      return "<p>" + R.esc(p) + "</p>";
    }).join("");
    return '<section class="section' + (opts.tint ? " section--tint" : "") +
        (opts.flush ? " section--flush-top" : "") + '" aria-labelledby="' + R.esc(opts.id) + '">' +
      '<div class="shell">' +
        '<div class="prod-prose rv">' +
          "<h2 id=\"" + R.esc(opts.id) + '">' + R.esc(block.title) + "</h2>" +
          paras +
        "</div>" +
      "</div>" +
    "</section>";
  }

  /* One coverage option. Carries whatever ICB publishes for it and nothing
     else: a blurb, a set of limits, a set of protection levels, a flag. */
  function coverageCard(item, R) {
    var out = '<article class="cov-card rv">';
    out += '<div class="cov-head">';
    out += "<h3>" + R.esc(item.name) + "</h3>";
    if (item.tag) out += '<span class="cov-tag">' + R.esc(item.tag) + "</span>";
    out += "</div>";
    if (item.blurb) out += '<p class="cov-blurb">' + R.esc(item.blurb) + "</p>";

    /* limitsLabel and levelsLabel head their block where a card
       carries two sets of figures that are not the same kind of thing.
       Third-Party Liability has four protection levels, which are
       aggregate bodily injury for a policy year, and three Basic
       Personal Accident benefits. Printed together with no labels, as
       they were until 2 Dec 2026, the $2,500 medical expenses read as
       a sublimit of the $300,000. */
    function limitsBlock() {
      if (!item.limits || !item.limits.length) return "";
      return (item.limitsLabel ? '<p class="cov-setlabel">' + R.esc(item.limitsLabel) + "</p>" : "") +
        '<dl class="cov-limits">' + item.limits.map(function (l) {
          return "<div><dt>" + R.esc(l.label) + "</dt><dd>" + R.esc(l.value) + "</dd></div>";
        }).join("") + "</dl>";
    }
    function levelsBlock() {
      if (!item.levels || !item.levels.length) return "";
      return (item.levelsLabel ? '<p class="cov-setlabel">' + R.esc(item.levelsLabel) + "</p>" : "") +
        '<ul class="cov-levels">' + item.levels.map(function (l) {
          return "<li><span>" + R.esc(l.name) + "</span><strong>" + R.esc(l.value) + "</strong></li>";
        }).join("") + "</ul>";
    }
    /* levelsFirst where the levels ARE the product and the limits are
       benefits that come with it, which is Third-Party Liability:
       leading with medical expenses of $2,500 buries the $300,000 to
       $1,000,000 the cover is actually about. */
    out += item.levelsFirst ? levelsBlock() + limitsBlock()
                            : limitsBlock() + levelsBlock();

    if (item.flag) {
      out += '<p class="cov-flag">' + ICB.art.glyph("check") + "<span>" + R.esc(item.flag) + "</span></p>";
    }
    if (item.note) out += '<p class="cov-note">' + R.esc(item.note) + "</p>";
    return out + "</article>";
  }

  /* A titled grid of cards, each a name and what it is.

     Takes opts because the Property page now renders two of them: the
     four categories, then ICB's three Homeowners cover levels. Two
     sections on one page cannot share an id, and they are not the same
     kind of thing, so the eyebrow moves too. Everything defaults to
     what the single caller used before. */
  function coverageSection(block, R, opts) {
    if (!block || !block.items || !block.items.length) return "";
    opts = opts || {};
    var id = opts.id || "cov-title";
    var after = (block.after || []).map(function (p) {
      return "<p>" + R.esc(p) + "</p>";
    }).join("");
    return '<section class="section' + (opts.tint === false ? "" : " section--tint") +
        '" aria-labelledby="' + R.esc(id) + '">' +
      '<div class="shell">' +
        R.sectionHead({ eyebrow: opts.eyebrow || ICB.s("coverageOptions"), title: block.title,
                        sub: block.sub || null, id: id }) +
        '<div class="cov-grid">' + block.items.map(function (i) { return coverageCard(i, R); }).join("") + "</div>" +
        (after ? '<div class="prod-prose prod-prose--after rv">' + after + "</div>" : "") +
      "</div>" +
    "</section>";
  }

  /* Who is this for. A short line plus a checked list reads faster than a
     paragraph, and stacks well on a phone. */
  function forWhoSection(block, R) {
    if (!block) return "";
    var items = (block.items || []).map(function (t) {
      return '<li class="rv">' + ICB.art.glyph("check") + "<span>" + R.esc(t) + "</span></li>";
    }).join("");
    return '<section class="section section--flush-top" aria-labelledby="who-for-title">' +
      '<div class="shell">' +
        '<div class="prod-who">' +
          '<div class="rv">' +
            '<span class="eyebrow">' + ICB.s("relevance") + "</span>" +
            '<h2 id="who-for-title">' + R.esc(block.title) + "</h2>" +
            (block.body ? "<p>" + R.esc(block.body) + "</p>" : "") +
          "</div>" +
          (items ? '<ul class="values-list prod-who-list">' + items + "</ul>" : "") +
        "</div>" +
      "</div>" +
    "</section>";
  }

  /* Named extensions, or partner facts. Same shape: a titled panel with a
     qualifying sub-line and a plain list. */
  function panelSection(block, R, id, glyph) {
    if (!block || !block.items || !block.items.length) return "";
    return '<section class="section section--flush-top" aria-labelledby="' + id + '">' +
      '<div class="shell">' +
        '<div class="prod-panel rv">' +
          '<div class="prod-panel-head">' +
            '<span class="prod-panel-mark">' + ICB.art.glyph(glyph) + "</span>" +
            "<div><h2 id=\"" + id + '">' + R.esc(block.title) + "</h2>" +
            (block.sub ? "<p>" + R.esc(block.sub) + "</p>" : "") +
            (block.attribution ? '<p class="prod-panel-attr">' + R.esc(block.attribution) + "</p>" : "") +
            "</div>" +
          "</div>" +
          '<ul class="prod-panel-list">' + block.items.map(function (t) {
            return "<li>" + ICB.art.glyph("check") + "<span>" + R.esc(t) + "</span></li>";
          }).join("") + "</ul>" +
        "</div>" +
      "</div>" +
    "</section>";
  }

  /* A short useful-to-know block, e.g. property valuation. */
  function usefulSection(block, R) {
    if (!block) return "";
    return '<section class="section section--flush-top" aria-labelledby="useful-title">' +
      '<div class="shell">' +
        '<div class="prod-useful rv">' +
          '<span class="prod-useful-mark">' + ICB.art.glyph("shield") + "</span>" +
          "<div>" +
            '<h2 id="useful-title">' + R.esc(block.title) + "</h2>" +
            (block.body || []).map(function (p) { return "<p>" + R.esc(p) + "</p>"; }).join("") +
          "</div>" +
        "</div>" +
      "</div>" +
    "</section>";
  }

  ICB.views.product = {
    title: function (ctx) {
      var p = ICB.DATA.productById(ctx.productId);
      return (p ? p.name : ICB.t({ en: "Insurance", es: "Seguros" })) + " | ICB";
    },
    render: function (ctx) {
      var R = ICB.render;
      var site = ICB.DATA.site;
      var p = ICB.DATA.productById(ctx.productId);
      if (!p) return ICB.views.notfound.render();

      var quotable = p.quote === true;
      var anaUrl = site.external.mexicanInsurance;
      var quoteHref = ICB.DATA.quoteHref(p.id);

      /* A Good to know line may name somewhere on this site, and
         naming it without linking it leaves the reader to go and find
         it. linkPhrase is the words to turn into the link, matched
         against the escaped text so the escaping is never bypassed. */
      var gtk = p.goodToKnow.map(function (g) {
        var text = R.esc(g);
        if (g && g.href && g.linkPhrase) {
          var phrase = R.esc(g.linkPhrase);
          if (text.indexOf(phrase) !== -1) {
            text = text.replace(phrase,
              '<a href="' + R.esc(g.href) + '">' + phrase + "</a>");
          }
        }
        return '<li class="rv"><p>' + text + "</p></li>";
      }).join("");

      var claims = "";
      if (p.claimPathways.length) {
        claims = p.claimPathways.map(function (cid) {
          var c = ICB.DATA.claimById(cid);
          return c ? '<a class="msg-action" href="#/claims@' + R.esc(c.anchor) + '">' + ICB.art.glyph(c.glyph) +
            "<span>" + R.esc(c.name) + "</span></a>" : "";
        }).join("");
        claims = '<div class="prod-claims rv"><h3>' + R.esc(ICB.s("ifSomethingHappens")) + "</h3>" +
          "<p>" + R.esc(ICB.s("claimFormsNote")) + "</p>" +
          '<div class="msg-actions">' + claims + "</div></div>";
      }

      var related = p.related.map(function (rid) {
        var rp = ICB.DATA.productById(rid);
        return rp ? R.productCard(rp) : "";
      }).join("");

      var statusNote = p.status
        ? '<div class="notice rv"><p><strong>' + R.esc(ICB.s("pleaseNote")) + "</strong> " + R.esc(p.status.text) + "</p></div>"
        : "";

      /* ANA Seguros pathways, exactly as ICB presents them. */
      var ana = "";
      if (p.anaPathways && p.anaPathways.length) {
        var btns = p.anaPathways.map(function (a, i) {
          /* Three kinds of destination. A route is a page of this site
             and stays in the tab; an href is ANA's own page and opens
             in a new one; anything left goes to ICB's page, which is
             where that pathway still lives. */
          var cls = "btn btn-sm " + (i === 0 ? "btn-primary" : "btn-ghost");
          if (a.route) {
            return '<a class="' + cls + '" href="' + R.esc(a.route) + '">' +
              R.esc(ICB.t(a.label)) + "</a>";
          }
          return '<a class="' + cls + '" href="' + R.esc(a.href || anaUrl) +
            '" target="_blank" rel="noopener noreferrer">' +
            R.esc(ICB.t(a.label)) + "</a>";
        }).join("");
        ana = '<div class="ana-block rv">' +
          "<h3>" + R.esc(ICB.s("throughANA")) + "</h3>" +
          '<div class="btn-row">' + btns + "</div>" +
          '<p class="pathway-note">' + R.esc(ICB.s("anaNote")) + "</p>" +
        "</div>";
      }

      /* A service of ICB's own that belongs to this product but is not
         a cover option of it. Motor has one: the short-term cover sold
         to drivers bringing a vehicle into Belize, which is Motor
         Insurance but bought at a border post for a week rather than
         arranged for a year. ICB asked on 8 Nov 2026 for it to be
         reachable from here. Driven by serviceLink on the product
         record, so a second one needs no code. */
      var service = "";
      if (p.serviceLink) {
        service = '<div class="ana-block rv">' +
          "<h3>" + R.esc(ICB.t(p.serviceLink.heading)) + "</h3>" +
          "<p>" + R.esc(ICB.t(p.serviceLink.body)) + "</p>" +
          '<div class="btn-row">' +
            '<a class="btn btn-sm btn-primary" href="' + R.esc(p.serviceLink.href) + '">' +
              R.esc(ICB.t(p.serviceLink.label)) + "</a>" +
          "</div>" +
        "</div>";
      }

      /* Hero actions. */
      var heroActions;
      if (ana) {
        heroActions =
          '<a class="btn btn-gold" href="#/insurance/mexican/quote">' + R.esc(ICB.s("buyNow")) + "</a>" +
          '<a class="btn btn-light" href="tel:' + R.esc(site.corporate.phoneTel) + '">' + R.esc(ICB.s("callN", { n: site.corporate.phoneDisplay })) + "</a>";
      } else {
        heroActions =
          '<a class="btn btn-gold" href="' + R.esc(quoteHref) + '">' + R.esc(ICB.s("requestQuote")) + "</a>" +
          '<a class="btn btn-light" href="tel:' + R.esc(site.corporate.phoneTel) + '">' + R.esc(ICB.s("callN", { n: site.corporate.phoneDisplay })) + "</a>";
      }

      /* Next-step band. */
      var bandActions = [];
      if (quotable) bandActions.push({ label: ICB.s("requestQuote"), href: quoteHref });
      if (ana) bandActions.push({ label: ICB.s("buyNow"), href: "#/insurance/mexican/quote" });
      if (!quotable && !ana) bandActions.push({ label: ICB.s("contactICB"), href: "#/contact?topic=other&category=" + p.id });
      bandActions.push({ label: ICB.s("callN", { n: site.corporate.phoneDisplay }), href: "tel:" + site.corporate.phoneTel });
      bandActions.push({ label: ICB.s("visitABranch"), href: "#/locations" });

      /* ICB's product names stay in English inside a Spanish sentence,
         so the sentence is a slotted string rather than a translation of
         the whole line. */
      var bandTitle = quotable
        ? ICB.s("readyToTalk", { product: p.name })
        : ICB.s("talkAboutProduct", { product: p.name });
      var bandBody = quotable ? ICB.DATA.quoteNote : ICB.s("plainBandBody");

      var whoHeading = ICB.s("whatICBPublishes");
      /* Nothing to list means no reason for a two-column grid. */
      var single = !p.covers.length && !p.availableFor && !ana;

      /* The published-lists block only earns its section if it has lists,
         a status note, or something in the aside worth showing. */
      var hasLists = !!(p.covers.length || p.availableFor || ana || service || p.audience || statusNote);

      return '' +
        /* heroPhoto: "whole" means the photograph has a subject that must
           be seen entire rather than cropped to the shape of the hero, so
           the hero adapts to it. See .page-hero--whole-media.

           The art panel is not aria-hidden. It used to be, back when it
           held nothing but generated decoration; it now carries real
           photography with real alt text, and the generated panel inside
           it hides itself. */
        '<section class="page-hero on-dark' + (p.heroPhoto === "whole" ? " page-hero--whole-media" : "") +
          '" aria-labelledby="prod-title">' +
          '<div class="page-hero-art art-panel" data-img-slot="product-' + R.esc(p.id) + '">' + ICB.art.panel(p.artMotif) + "</div>" +
          '<div class="shell page-hero-inner">' +
            /* Two levels down, so the trail carries both rungs. */
            R.crumbs([
              { label: ICB.s("home"), href: "#/" },
              { label: { en: "Insurance", es: "Seguros" }, href: "#/insurance" },
              { label: p.name }
            ]) +
            '<span class="eyebrow">' + R.esc(p.kicker) + "</span>" +
            '<h1 id="prod-title">' + R.esc(p.name) + "</h1>" +
            '<p class="hero-lead">' + R.esc(p.standfirst) + "</p>" +
            '<div class="btn-row">' + heroActions + "</div>" +
            (quotable ? '<p class="hero-note">' + R.esc(ICB.DATA.quoteNote) + "</p>" : "") +
          "</div>" +
        "</section>" +

        proseBlock(p.intro, R, { id: "intro-title" }) +
        /* The categories come before the Homeowners detail, so a
           reader meets all four kinds of property first and then goes
           deep on the one ICB publishes levels for. Untinted, because
           the Homeowners section below it is tinted and two tinted
           bands in a row read as one long band. */
        coverageSection(p.categories, R, {
          id: "cat-title", tint: false,
          eyebrow: { en: "Available for", es: "Disponible para" }
        }) +
        proseBlock(p.whyInsure, R, { id: "why-title", flush: true }) +
        coverageSection(p.coverageOptions, R) +
        panelSection(p.extensions, R, "ext-title", "shield") +
        panelSection(p.partner, R, "partner-title", "border") +

        (hasLists
          ? '<section class="section section--flush-top" aria-labelledby="who-title">' +
            '<div class="shell prod-grid' + (single ? " prod-grid--single" : "") + '">' +
              "<div>" +
                '<h2 id="who-title">' + R.esc(whoHeading) + "</h2>" +
                statusNote +
                (p.audience ? "<p>" + R.esc(p.audience) + "</p>" : "") +
                labelledList(p.coversLabel || ICB.s("whatICBOffers"), p.covers, R) +
                labelledList(ICB.s("availableFor"), p.availableFor, R) +
                ana +
                service +
              "</div>" +
              '<aside class="prod-side rv">' +
                "<h3>" + R.esc(ICB.s("goodToKnow")) + "</h3>" +
                '<ul class="gtk-list">' + gtk + "</ul>" +
                claims +
                (p.campaign
                  ? '<figure class="campaign-inset"><img data-asset="' + R.esc(p.campaign.src) + '" alt="' + R.esc(p.campaign.alt) + '" loading="lazy">' +
                    '<figcaption>' + R.esc(ICB.s("campaignCaption")) + "</figcaption></figure>"
                  : "") +
              "</aside>" +
            "</div>" +
          "</section>"
          : "") +

        forWhoSection(p.forWho, R) +
        usefulSection(p.useful, R) +

        '<section class="section section--flush-top" aria-label="' + T("Next steps", "Siguientes pasos") + '">' +
          '<div class="shell">' +
            R.band({
              eyebrow: ICB.s("nextStepEyebrow"),
              title: bandTitle,
              body: bandBody,
              motif: "heritage",
              actions: bandActions
            }) +
          "</div>" +
        "</section>" +

        '<section class="section section--flush-top" aria-labelledby="rel-title">' +
          '<div class="shell">' +
            /* A neutral signpost. ICB does not publish guidance on which
               categories are bought together, so the concept does not
               suggest combinations. */
            R.sectionHead({ eyebrow: ICB.s("relatedEyebrow"), title: ICB.s("relatedTitle"), id: "rel-title" }) +
            '<div class="card-grid card-grid--pair">' + related + "</div>" +
          "</div>" +
        "</section>" +
        /* ICB's own answers about this cover, where they have written
           any. Keyed per product, so the motor page gets the motor
           questions and nothing else. */
        R.faqBlock("product:" + p.id, { tint: true, section: "servicing" });
    }
  };
})();
