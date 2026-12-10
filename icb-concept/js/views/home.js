/* ============================================================================
   Home view — the executive demo surface.
   Rotating hero, task-first action bar, categories, guided discovery,
   claims feature, nationwide, business feature, ICB in Motion, the
   ICB Across Belize gallery, resources, contact band.
   ========================================================================== */
window.ICB = window.ICB || {};
ICB.views = ICB.views || {};

(function () {
  "use strict";

  /* Copy that belongs to this view only, written in both languages
     where it is used. See ICB.T in js/i18n.js. */
  var T = ICB.T;

  /* ==========================================================================
     HERO MEDIA LINEUP

     The order below IS the order shown, and it is fixed. The array is the
     single source of truth: heroSlider() maps it in place, initSlider()
     always opens on index 0, and nothing shuffles or resumes a previous
     position. A fresh load therefore always presents:

       1. ICB headquarters photograph
       2. "By land, sea or air, ICB is there" campaign artwork
       3. What's New at ICB
       4. Tourist Short-Term Motor Insurance at the Benque Viejo border kiosk
       5. The ICB film

     After that the carousel may cycle, and the visitor may jump around;
     only the opening sequence is guaranteed.

     Slide kinds
       photo   full-bleed photograph behind a dark scrim
       artwork light slide, artwork contained, copy beside it
       brand   light slide, a finished lockup shown whole with no copy
               competing against it (see artCarriesCopy)
       video   poster and a play control; never autoplays (see initFilmSlide)

     phonePos on a photographic slide
       Below 769px a photo slide fills the hero and the words sit over
       it, so something has to be chosen out of the frame. The default
       holds it at 10% from the left, which belongs to slide 1 and was
       measured against where that building's signage sits. Any other
       photographic slide states its own.
     ========================================================================== */
  var SLIDES = [
    {
      /* The head office, cut three ways, and the phone one comes from
         its own file: the upright frame ICB supplied on 8 Nov 2026,
         which is the original with sky added above it and nothing
         else altered. See the note on its job in build/hero-webp.py.
         It carries no --hero-ar because on a phone this slide fills
         whatever height is left above its words rather than keeping
         a shape of its own; the picture is taller than that space at
         every phone width, so the little that goes comes off the top,
         and the top is sky. */
      kind: "photo",
      srcWide: "assets/img/heroes/icb-hq-wide.webp",
      srcMid: "assets/img/heroes/icb-hq-mid.webp",
      srcStack: "assets/img/heroes/icb-hq-stack.webp",
      alt: { en: "Insurance Corporation of Belize headquarters in Belize City", es: "Sede de Insurance Corporation of Belize en Ciudad de Belice" },
      eyebrow: "Insurance Corporation of Belize Ltd.",
      title: { en: "Protecting Belize since 1981.", es: "Protegiendo a Belice desde 1981." },
      lead: { en: "Insurance for the things you\u2019ve built, the people you care about, and the road ahead.", es: "Seguros para lo que ha construido, para quienes le importan y para el camino por delante." },
      actions: [
        { label: { en: "Explore insurance", es: "Ver seguros" }, href: "#/insurance", primary: true },
        { label: { en: "File a claim", es: "Presentar un reclamo" }, href: "#/claims" }
      ]
    },
    {
      kind: "artwork",
      light: true,
      mobileAR: 1086 / 1346,
      src: "assets/img/icb-protect-artwork.jpg",
      alt: { en: "ICB Protect Your Investment campaign artwork: liabilities, motor, marine and property", es: "Arte de la campaña Protect Your Investment de ICB: responsabilidad civil, vehículos, embarcaciones y propiedad" },
      eyebrow: { en: "Protect your investment", es: "Proteja su inversión" },
      title: { en: "By land, sea or air, ICB is there.", es: "Por tierra, mar o aire, ICB está ahí." },
      lead: { en: "Liabilities, motor, marine and property cover for the life you have built.", es: "Cobertura de responsabilidad civil, vehículos, embarcaciones y propiedad para la vida que ha construido." },
      actions: [
        { label: { en: "Explore insurance", es: "Ver seguros" }, href: "#/insurance", primary: true },
        { label: { en: "Request a quote", es: "Solicitar una cotización" }, href: "#/contact?topic=new-cover", ghost: true }
      ]
    },
    {
      /* What's New at ICB. Two supplied compositions, each already a
         finished piece with the heading, the line underneath and a
         painted "Explore the latest updates" button. Overlaying our own
         headline would fight them, so artCarriesCopy keeps the eyebrow
         and title in the document for screen readers and the slide
         label while painting neither, and the artwork is shown whole at
         both sizes.

         href is what makes the painted button real. Without it the
         artwork offers an action a visitor cannot take and a keyboard
         user cannot reach at all, so the whole composition is the link,
         which is also what someone tapping the painted button expects.

         LEAVE THIS SLIDE ALONE. It was swapped for a photograph of
         ICB's signage on 8 Nov 2026 and put straight back the same
         day: that photograph was sent for the What's New PAGE hero at
         /news, which is where it now is, and nobody asked for this
         slide to change. It is the same pair of files it has always
         been.

         This replaced the Nationwide Cash Express lockup on 8 Nov 2026.
         Its two files are still in assets/img/brands/ and nothing else
         referenced them, so the slide can come back by swapping these
         four lines. NCE itself is unaffected: it is still named on the
         payments page and in the FAQ as the sister company that handles
         premium financing. */
      kind: "brand",
      full: true,
      mobileAR: 900 / 1552,
      artCarriesCopy: true,
      srcWide: "assets/img/heroes/whats-new-wide.webp",
      srcTall: "assets/img/heroes/whats-new-tall.webp",
      href: "#/news",
      alt: { en: "What's New at ICB: the redesigned ICB website on a laptop and a phone, the Talk to Bee button, ICB's team at the AML/CFT conference, the Benque Viejo border kiosk, and the ClaimsVAULT Belize partner artwork", es: "Novedades de ICB: el nuevo sitio web de ICB en una computadora port\u00e1til y un tel\u00e9fono, el bot\u00f3n para hablar con Bee, el equipo de ICB en la conferencia AML/CFT, el quiosco fronterizo de Benque Viejo y la imagen de colaboradores de ClaimsVAULT Belize" },
      eyebrow: { en: "ICB in action", es: "ICB en acci\u00f3n" },
      title: { en: "What's new at ICB.", es: "Novedades de ICB." },
      linkLabel: { en: "Explore the latest updates from ICB", es: "Ver las novedades de ICB" },
      /* No action row: the artwork paints its own button and href makes
         it work. A second, real button would sit on top of the painted
         one. */
      actions: []
    },
    {
      /* Tourist Short-Term Motor Insurance at the border, added 8 Nov 2026 at ICB's
         request and placed here, straight after What's New, because
         that is where they asked for it.

         ICB sells short-term third-party cover to drivers bringing a
         foreign-registered vehicle in from Guatemala, online and at
         this kiosk at the Benque Viejo crossing. It is the one ICB
         product a visitor may need before they have heard of ICB, and
         it had been sitting in a news article. The slide carries them
         to the page.

         logo: the only ICB mark in the photograph is the small
         signboard over the kiosk door, which is unreadable at hero
         scale, so ICB's own roundel is placed in the copy block. The
         file is the logo the header and footer already use, unmodified.

         Runs full screen on a phone, like the head office, because ICB
         asked for it: immersive, no band of ground underneath. That is
         what .hero-slide--photo does by default, so this slide carries
         no stack flag and no mobileAR. It does set phonePos, because
         the default of 10% from the left belongs to the head office
         and was measured against where that building's signage sits;
         the kiosk is in the middle of its own upright frame. */
      kind: "photo",
      logo: true,
      phonePos: "center center",
      srcWide: "assets/img/heroes/icb-kiosk-wide.webp",
      srcMid: "assets/img/heroes/icb-kiosk-mid.webp",
      srcStack: "assets/img/heroes/icb-kiosk-stack.webp",
      alt: { en: "The yellow and blue Insurance Corporation of Belize kiosk at the Benque Viejo border crossing", es: "El quiosco amarillo y azul de Insurance Corporation of Belize en el paso fronterizo de Benque Viejo" },
      eyebrow: "Tourist Short-Term Motor Insurance",
      title: { en: "Driving into Belize? Insured at the border.", es: "\u00bfEntra a Belice conduciendo? Asegurado en la frontera." },
      lead: { en: "Third-party cover for a visiting vehicle, by the day, the week or the month. Online, or at the Benque Viejo crossing.", es: "Cobertura ante terceros para un veh\u00edculo visitante, por d\u00eda, por semana o por mes. En l\u00ednea, o en el paso de Benque Viejo." },
      actions: [
        { label: { en: "Tourist Short-Term Motor Insurance", es: "Tourist Short-Term Motor Insurance" }, href: "#/insurance/motor/visitors", primary: true },
        { label: { en: "Find the border branch", es: "Ver la sucursal fronteriza" }, href: "#/locations" }
      ]
    },
    {
      kind: "video",
      eyebrow: { en: "ICB in Motion", es: "ICB en Movimiento" },
      title: "Life Happens Fast.",
      actions: [
        { label: { en: "Explore insurance", es: "Ver seguros" }, href: "#/insurance", primary: true },
        { label: { en: "About ICB", es: "Acerca de ICB" }, href: "#/about" }
      ]
    }
  ];

  /* Below the stacking breakpoint a slide is no longer a picture with
     words laid over it: the media sits at the top at its own shape and
     the words go underneath. For that the media block has to know the
     shape of the file it is holding, and only the slide data knows it,
     so it is written out here as a custom property and the stylesheet
     reads it. Without one the block falls back to 4:3. */
  function arStyle(s) {
    return s.mobileAR ? ' style="--hero-ar: ' + (Math.round(s.mobileAR * 10000) / 10000) + '"' : "";
  }

  function slideMedia(s) {
    var R = ICB.render;
    var media = ICB.DATA.site.media;

    /* A photographic slide, cut to three shapes. The browser takes the
       first <source> whose query matches, so these run widest first:
       the landscape cut on desktops, an upright-tablet cut in the
       middle, and the phone cut as the <img> fallback, which is also
       what anything without <picture> support gets. Every one of them
       is close to the shape of the box it lands in, so `cover` fills
       the slide without throwing much away. */
    if (s.kind === "photo") {
      /* Where the phone's cut is anchored when this slide fills the
         hero. Written as a custom property because only the slide data
         knows it; the stylesheet reads it and falls back to the head
         office's 10%. */
      var pos = s.phonePos ? ' style="--hero-phone-pos: ' + s.phonePos + '"' : "";
      var shot = s.srcWide
        ? "<picture>" +
            '<source media="(min-width: 1024px)" data-asset-srcset="' + R.esc(s.srcWide) + '">' +
            '<source media="(min-width: 769px)" data-asset-srcset="' + R.esc(s.srcMid) + '">' +
            '<img data-asset="' + R.esc(s.srcStack) + '" alt="">' +
          "</picture>"
        : '<img data-asset="' + R.esc(s.src) + '" alt="">';
      return '<div class="hero-media"' + arStyle(s) + pos + ' aria-hidden="true">' + shot +
        '<div class="hero-scrim"></div></div>';
    }

    if (s.kind === "artwork") {
      return '<div class="hero-media hero-media--contain"' + arStyle(s) + ' aria-hidden="true">' +
        '<img data-asset="' + R.esc(s.src) + '" alt="">' +
        '<div class="hero-scrim hero-scrim--light"></div></div>';
    }

    /* Brand lockup. A <picture> picks the composition that suits the
       shape of the viewport, which is about proportion rather than
       device: the banner from 561px up, where the hero box is wide
       enough to carry a landscape composition, and the vertical poster
       on phones.

       A lockup floating on its own ground is still contained, because
       cropping a logo is vandalism. A `full` composition is not: it is
       built to run edge to edge, both files are cut to the shape of the
       box they land in, and it fills the slide. That is the difference
       between the two and the reason the What's New slide no longer has
       a strip of empty ground down each side. */
    if (s.kind === "brand") {
      var art = "<picture>" +
        '<source media="(min-width: 769px)" data-asset-srcset="' + R.esc(s.srcWide) + '">' +
        '<img data-asset="' + R.esc(s.srcTall) + '" alt="">' +
      "</picture>";
      /* A composition that paints its own button becomes a link, with a
         name of its own, so the action it offers can actually be taken
         and can be reached from a keyboard. Without href the artwork
         stays decorative and hidden from assistive tech, which is right
         for a lockup that asks nothing of anyone. */
      /* full: the composition runs edge to edge and is its own
         backdrop, so it is not inset the way a lockup is. */
      var cls = "hero-media hero-media--brand" + (s.full ? " hero-media--full" : "");
      if (s.href) {
        return '<a class="' + cls + ' hero-media--act" href="' + R.esc(s.href) + '"' +
          arStyle(s) + ' aria-label="' + R.esc(ICB.t(s.linkLabel || s.title)) + '">' + art + "</a>";
      }
      return '<div class="' + cls + '"' + arStyle(s) + ' aria-hidden="true">' + art + "</div>";
    }

    /* Film slide.

       The film runs as ambient motion the moment its slide comes up, the
       way it did before. No browser will start a video with sound
       unprompted, so it begins muted, and a sound control sits in the
       corner: one tap is the gesture the browser needs, and audio is
       permitted from that point on. Once a visitor has asked for sound,
       later visits to the slide start with it already on.

       If even muted playback is refused, the poster stays and a play
       button appears as a fallback. */
    /* 16:9, which is the film's own shape and so the shape the block
       takes when the slide stacks. */
    return '<div class="hero-media hero-media--film" style="--hero-ar: 1.7778">' +
      '<img class="hero-film-poster" data-asset="' + R.esc(media.heroVideoPoster) + '" alt="" aria-hidden="true">' +
      (media.heroVideoAvailable
        ? '<video class="hero-video" muted loop playsinline preload="metadata" data-asset-defer' +
          ' data-asset="' + R.esc(media.heroVideoSrc) + '"' +
          ' data-asset-poster="' + R.esc(media.heroVideoPoster) + '" tabindex="-1"></video>'
        : "") +
      '<div class="hero-scrim" aria-hidden="true"></div>' +
      (media.heroVideoAvailable
        ? '<button type="button" class="hero-sound" data-hero-sound aria-pressed="false"' +
            ' aria-label="' + R.esc(ICB.s("soundOn")) + '">' +
            '<span class="s-off">' + ICB.art.glyph("sound-off") + "</span>" +
            '<span class="s-on">' + ICB.art.glyph("sound-on") + "</span>" +
          "</button>" +
          '<span class="hero-sound-hint" data-hero-hint aria-hidden="true">' + R.esc(ICB.s("tapForSound")) + "</span>"
        : "") +
      '<button type="button" class="play-btn hero-play" data-hero-play hidden' +
        ' aria-label="' + R.esc(ICB.s("playICBFilm")) + '">' +
        ICB.art.glyph("play") +
      "</button>" +
      '<p class="video-note" data-hero-note hidden>' + R.esc(ICB.s("filmUnavailable")) + "</p>" +
    "</div>";
  }

  function heroSlider() {
    var R = ICB.render;
    var slides = SLIDES.map(function (s, i) {
      var btns = s.actions.map(function (a) {
        var cls = s.light
          ? (a.primary ? "btn-primary" : "btn-outline")
          : (a.primary ? "btn-gold" : "btn-light");
        return '<a class="btn btn-lg ' + cls + '" href="' + R.esc(a.href) + '">' + R.esc(a.label) + "</a>";
      }).join("");
      return '<article class="hero-slide hero-slide--' + s.kind + (i === 0 ? " is-active" : "") + (s.light ? " hero-slide--light" : "") +
        '" role="group" aria-roledescription="slide"' +
        ' aria-label="' + R.esc(T((i + 1) + " of " + SLIDES.length, (i + 1) + " de " + SLIDES.length)) + '" data-slide="' + i + '"' +
        (s.light ? ' data-light="1"' : "") + (i === 0 ? "" : ' aria-hidden="true"') + ">" +
        slideMedia(s) +
        (s.alt ? '<span class="visually-hidden">' + R.esc(s.alt) + "</span>" : "") +
        /* artCarriesCopy: the artwork already states the brand and its
           line, so the words stay in the document for assistive tech but
           are not painted over the lockup. */
        '<div class="shell"><div class="hero-slide-copy' + (s.artCarriesCopy ? " hero-slide-copy--quiet" : "") + '">' +
          /* ICB's roundel, where the photograph underneath carries no
             legible ICB mark of its own. Decorative: the slide is
             already named by its heading and its aria-label, so a
             second announcement of the brand would only be noise. */
          (s.logo ? '<img class="hero-logo hs-rise" data-asset="assets/img/icb-logo.png" alt="" aria-hidden="true">' : "") +
          '<span class="eyebrow hs-rise">' + R.esc(s.eyebrow) + "</span>" +
          '<h2 class="hs-rise">' + R.esc(s.title) + "</h2>" +
          (s.lead ? '<p class="hero-lead hs-rise">' + R.esc(s.lead) + "</p>" : "") +
          '<div class="btn-row hs-rise">' + btns + "</div>" +
        "</div></div>" +
      "</article>";
    }).join("");

    var bars = SLIDES.map(function (s, i) {
      return '<button type="button" data-slide-to="' + i + '"' + (i === 0 ? ' aria-current="true"' : "") +
        ' aria-label="' + R.esc(ICB.s("goToSlide", { n: (i + 1) + T(" of ", " de ") + SLIDES.length }) + ": " + ICB.t(s.title)) + '">' +
        '<span class="bar" aria-hidden="true"></span></button>';
    }).join("");

    return '' +
      '<section class="hero-slider on-dark" role="region" aria-roledescription="carousel" aria-label="' + R.esc(T("ICB highlights", "Destacados de ICB")) + '" data-hero-slider>' +
        '<h1 class="visually-hidden">' + R.esc(T("Insurance Corporation of Belize. Protecting Belize since 1981.",
          "Insurance Corporation of Belize. Protegiendo a Belice desde 1981.")) + "</h1>" +
        slides +
        '<div class="hero-controls"><div class="shell hero-controls-inner">' +
          '<div class="hero-progress" role="group" aria-label="' + R.esc(T("Slides", "Diapositivas")) + '">' + bars + "</div>" +
          '<span class="hero-count" aria-hidden="true" data-hero-count>01 / 0' + SLIDES.length + "</span>" +
          '<div class="hero-arrows">' +
            '<button type="button" data-hero-prev aria-label="' + R.esc(ICB.s("prevSlide")) + '">' + ICB.art.glyph("chev-left") + "</button>" +
            '<button type="button" data-hero-next aria-label="' + R.esc(ICB.s("nextSlide")) + '">' + ICB.art.glyph("chev-right") + "</button>" +
          "</div>" +
        "</div></div>" +
      "</section>";
  }

  function initSlider(mount) {
    var root = mount.querySelector("[data-hero-slider]");
    if (!root) return;
    var slides = root.querySelectorAll(".hero-slide");
    var bars = root.querySelectorAll("[data-slide-to]");
    var count = root.querySelector("[data-hero-count]");
    var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var idx = 0;
    var manual = reduced;
    if (manual) root.classList.add("is-manual");

    /* ----------------------------------------------------------------
       The hero film.

       It plays by itself as ambient motion when its slide is up, exactly
       as it did before. Browsers refuse to start a video with audio
       unprompted, so it opens muted and a sound control sits in the
       corner; tapping it is the gesture that unlocks audio. That choice
       is remembered for the session, so once sound is on, coming back to
       the slide starts it with sound already playing.

       Looping suits ambient motion but not a film someone is listening
       to, so loop is dropped while the sound is on, and the carousel is
       held so the slide cannot move on mid-sentence.
       ---------------------------------------------------------------- */
    var soundWanted = false;

    function setSoundUi(slide, on) {
      var btn = slide.querySelector("[data-hero-sound]");
      var hint = slide.querySelector("[data-hero-hint]");
      if (!btn) return;
      /* Only the state changes. Rewriting innerHTML here would detach the
         very element a click is being dispatched on, and the surface
         handler below would then fail to recognise it as a control and
         toggle the sound straight back. */
      btn.setAttribute("aria-pressed", String(on));
      btn.setAttribute("aria-label", ICB.s(on ? "soundOff" : "soundOn"));
      // The prompt is only useful until the visitor has answered it.
      if (hint) hint.hidden = on || soundWanted;
    }

    function applySound(slide, video, on) {
      soundWanted = on;
      video.muted = !on;
      video.volume = 1;
      video.loop = !on;
      root.classList.toggle("is-film-holding", on);
      if (on) {
        manual = true;
        root.classList.add("is-manual");
      }
      setSoundUi(slide, on);
    }

    function startFilm(slide) {
      var video = slide.querySelector(".hero-video");
      var play = slide.querySelector("[data-hero-play]");
      var note = slide.querySelector("[data-hero-note]");
      if (!video) return;

      if (video.hasAttribute("data-asset")) ICB.hydrateAssets(slide, true);
      video.muted = !soundWanted;
      video.volume = 1;
      video.loop = !soundWanted;
      setSoundUi(slide, soundWanted);

      video.play().then(function () {
        video.classList.add("is-playing");
        if (play) play.hidden = true;
        if (note) note.hidden = true;
        root.classList.toggle("is-film-holding", soundWanted);
      }).catch(function () {
        /* Audio was refused. Fall back to silent ambient playback, which
           every browser allows, and leave the sound control offering the
           upgrade. */
        if (!video.muted) {
          applySound(slide, video, false);
          video.play().then(function () {
            video.classList.add("is-playing");
            if (play) play.hidden = true;
          }).catch(function () { offerPlayButton(slide, video); });
          return;
        }
        offerPlayButton(slide, video);
      });
    }

    function offerPlayButton(slide, video) {
      // Even muted playback was refused, so ask for it explicitly.
      var play = slide.querySelector("[data-hero-play]");
      var note = slide.querySelector("[data-hero-note]");
      video.classList.remove("is-playing");
      if (video.error && note) note.hidden = false;
      if (play) play.hidden = false;
    }

    function stopFilm(slide) {
      var video = slide.querySelector(".hero-video");
      if (!video) return;
      video.pause();
      video.classList.remove("is-playing");
      root.classList.remove("is-film-holding");
    }

    function initFilmSlide(slide) {
      var video = slide.querySelector(".hero-video");
      var play = slide.querySelector("[data-hero-play]");
      var sound = slide.querySelector("[data-hero-sound]");
      var note = slide.querySelector("[data-hero-note]");

      if (!video) {
        if (play) {
          play.hidden = false;
          play.addEventListener("click", function () {
            play.hidden = true;
            if (note) note.hidden = false;
          });
        }
        return;
      }

      if (play) {
        play.addEventListener("click", function () {
          // A real gesture, so this attempt may carry sound.
          applySound(slide, video, true);
          startFilm(slide);
        });
      }

      function toggleSound() {
        var turningOn = !sound || sound.getAttribute("aria-pressed") !== "true";
        applySound(slide, video, turningOn);
        var hint = slide.querySelector("[data-hero-hint]");
        if (hint) hint.hidden = true;
        if (turningOn && video.paused) startFilm(slide);
      }

      if (sound) {
        sound.addEventListener("click", function (e) {
          e.stopPropagation();
          toggleSound();
        });
      }

      /* The speaker button is a small target on a phone. The whole film
         surface toggles sound as well, so a tap anywhere on the picture
         works. Anything genuinely interactive on top of it keeps its own
         behaviour. */
      var surface = slide.querySelector(".hero-media--film");
      if (surface) {
        surface.addEventListener("click", function (e) {
          if (e.target.closest("a, button")) return;
          toggleSound();
        });
      }

      video.addEventListener("ended", function () {
        // Only reachable with sound on, where looping is switched off.
        applySound(slide, video, false);
        video.currentTime = 0;
        video.play().catch(function () {});
      });
    }

    function setSlide(n, byUser) {
      idx = (n + slides.length) % slides.length;
      Array.prototype.forEach.call(slides, function (s, i) {
        var active = i === idx;
        s.classList.toggle("is-active", active);
        if (active) s.removeAttribute("aria-hidden");
        else s.setAttribute("aria-hidden", "true");
        Array.prototype.forEach.call(s.querySelectorAll("a"), function (a) {
          if (active) a.removeAttribute("tabindex");
          else a.setAttribute("tabindex", "-1");
        });
        /* Ambient again: arriving on the slide starts the film, leaving
           it stops it so audio never carries under another slide. */
        var video = s.querySelector(".hero-video");
        if (video) {
          if (active && !reduced) startFilm(s);
          else if (!active) stopFilm(s);
        }
      });
      root.classList.toggle("is-light-active", slides[idx].hasAttribute("data-light"));
      Array.prototype.forEach.call(bars, function (b, i) {
        if (i === idx) b.setAttribute("aria-current", "true");
        else b.removeAttribute("aria-current");
        b.classList.toggle("is-done", !manual && i < idx);
      });
      if (count) count.textContent = "0" + (idx + 1) + " / 0" + slides.length;
      if (byUser && !manual) {
        manual = true;
        root.classList.add("is-manual");
      }
    }

    // Autoplay is driven by the active progress bar's CSS fill animation:
    // when it completes, advance. Pausing the animation pauses the clock.
    root.addEventListener("animationend", function (e) {
      if (manual || reduced) return;
      if (e.animationName === "hp-fill") setSlide(idx + 1);
    });

    /* Hovering the hero does NOT pause it.

       It used to, and on a desktop that quietly switched autoplay off:
       the hero fills the top of the window, so the cursor is resting on
       it more often than not, and once the pointer stopped moving the
       carousel stayed paused for good. It looked broken on desktop while
       working on a phone, which has no hover at all.

       Hovering the CONTROLS still pauses, which is the part worth
       keeping: it holds the slide still for someone reaching for an
       arrow or a bar, and that is a small deliberate target rather than
       the whole picture. */
    var controls = root.querySelector(".hero-controls");
    if (controls) {
      controls.addEventListener("mouseenter", function () { root.classList.add("is-paused"); });
      controls.addEventListener("mouseleave", function () { root.classList.remove("is-paused"); });
    }
    /* A finger on the hero has to pause it too. Without this the slide
       could advance between touchstart and touchend, so the tap landed on
       a button that had just moved and the visitor had to tap again. */
    root.addEventListener("pointerdown", function () { root.classList.add("is-paused"); }, { passive: true });
    var release = function () {
      // Give the tap time to resolve before the clock restarts.
      setTimeout(function () { root.classList.remove("is-paused"); }, 400);
    };
    root.addEventListener("pointerup", release, { passive: true });
    root.addEventListener("pointercancel", release, { passive: true });
    root.addEventListener("focusin", function () { root.classList.add("is-paused"); });
    root.addEventListener("focusout", function (e) {
      if (!root.contains(e.relatedTarget)) root.classList.remove("is-paused");
    });
    document.addEventListener("visibilitychange", function () {
      root.classList.toggle("is-paused", document.hidden);
    });

    /* The controls get out of the way.

       Asked for on 11 Dec 2026: a more immersive hero. After a few
       seconds of stillness the controls fade out, and anything that
       looks like reaching for them brings them straight back: the
       pointer moving over the hero, a touch, keyboard focus, or an
       arrow key.

       FADED, NOT REMOVED, and the distinction is the whole mechanism.
       Autoplay is not a timer in this file. It is the 7 second fill
       animation on the active progress bar, and the carousel advances
       when that animation ends. A CSS animation keeps running at
       opacity 0, so fading costs nothing; display:none or removing
       the markup would stop the hero dead on slide one. Anyone
       tempted to tidy this into a hidden attribute should read that
       twice.

       They stay clickable while faded rather than taking
       pointer-events: none, so a first tap on a phone is not
       swallowed, and they are still in the tab order, which is what
       keeps a keyboard user able to stop a moving carousel.

       They do not hide at all while the film is holding with sound
       on, because that is the one state the carousel will not leave
       by itself, so it is the one state where somebody needs a way
       out. */
    var IDLE_AFTER = 3000;
    var idleTimer = null;
    function goIdle() { root.classList.add("is-idle"); }
    function wake() {
      root.classList.remove("is-idle");
      if (idleTimer) clearTimeout(idleTimer);
      idleTimer = setTimeout(goIdle, IDLE_AFTER);
    }
    ["pointermove", "pointerdown", "pointerup", "focusin", "keydown"].forEach(function (ev) {
      root.addEventListener(ev, wake, { passive: ev !== "keydown" });
    });
    root.addEventListener("pointerleave", function () {
      if (idleTimer) clearTimeout(idleTimer);
      idleTimer = setTimeout(goIdle, 600);
    });
    wake();

    root.querySelector("[data-hero-prev]").addEventListener("click", function () { setSlide(idx - 1, true); });
    root.querySelector("[data-hero-next]").addEventListener("click", function () { setSlide(idx + 1, true); });
    Array.prototype.forEach.call(bars, function (b) {
      b.addEventListener("click", function () {
        setSlide(parseInt(b.getAttribute("data-slide-to"), 10), true);
      });
    });

    /* Touch swipe. Only a deliberate horizontal drag counts: a tap that
       drifts a few pixels still reaches the button underneath. */
    var startX = null, startY = null;
    root.addEventListener("pointerdown", function (e) {
      startX = e.clientX;
      startY = e.clientY;
    }, { passive: true });
    root.addEventListener("pointerup", function (e) {
      if (startX == null) return;
      var dx = e.clientX - startX;
      var dy = e.clientY - startY;
      startX = startY = null;
      if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
      setSlide(idx + (dx < 0 ? 1 : -1), true);
    }, { passive: true });

    Array.prototype.forEach.call(slides, function (slide) {
      if (slide.querySelector(".hero-media--film")) initFilmSlide(slide);
    });

    // Always opens on slide 1 of the declared lineup, every fresh load.
    setSlide(0);
  }

  function actionBar() {
    var tiles = ICB.DATA.site.taskRoutes.map(ICB.render.actionTile).join("");
    return '' +
      '<section class="action-bar" aria-labelledby="action-title">' +
        '<div class="shell"><div class="action-panel rv">' +
          '<h2 id="action-title">' + ICB.render.esc(T("What can we help you with?", "¿En qué le podemos ayudar?")) + "</h2>" +
          '<div class="action-grid">' + tiles + "</div>" +
        "</div></div>" +
      "</section>";
  }

  function categories() {
    var cards = ICB.DATA.products.map(ICB.render.productCard).join("");
    return '' +
      '<section class="section" aria-labelledby="cat-title">' +
        '<div class="shell">' +
          ICB.render.sectionHead({
            eyebrow: { en: "Insurance", es: "Seguros" },
            title: { en: "Cover for the life you have built.", es: "Cobertura para la vida que ha construido." },
            sub: { en: "Insurance options for individuals and businesses. Start where you are.", es: "Opciones de seguro para personas y empresas. Empiece donde está." },
            id: "cat-title"
          }) +
          '<div class="card-grid">' + cards + "</div>" +
        "</div>" +
      "</section>";
  }

  function guidedDiscovery() {
    return '' +
      '<section class="section section--flush-top" aria-labelledby="quiz-title">' +
        '<div class="shell">' + ICB.render.quiz("quiz-title") + "</div>" +
      "</section>";
  }

  function claimsFeature() {
    var R = ICB.render;
    var data = ICB.DATA.claims;
    var rail = data.steps.slice(0, 4).map(function (s, i) {
      return '<li class="rv"><span class="cnum" aria-hidden="true">0' + (i + 1) + "</span>" +
        "<h3>" + R.esc(s.title) + "</h3><p>" + R.esc(s.body) + "</p></li>";
    }).join("");
    var values = data.valuesList.map(function (v) {
      return "<li>" + ICB.art.glyph("check") + "<span>" + R.esc(v) + "</span></li>";
    }).join("");
    return '' +
      '<section class="claims-feature on-dark" aria-labelledby="claims-feature-title">' +
        '<div class="shell">' +
          '<div class="claims-feature-grid">' +
            '<div class="rv">' +
              '<hr class="claims-rule" aria-hidden="true">' +
              '<h2 id="claims-feature-title">' + R.esc(T("When something happens, know what to do next.", "Cuando algo pasa, sepa qué hacer.")) + "</h2>" +
              '<p class="lead">' + R.esc(T("Clear pathways, official ICB forms and a claims team that keeps you informed. The moment you need us is the moment we are built for.",
                "Vías claras, formularios oficiales de ICB y un equipo de reclamos que le mantiene informado. El momento en que nos necesita es para el que estamos hechos.")) + "</p>" +
              '<div class="btn-row" style="margin-top: var(--sp-5);">' +
                '<a class="btn btn-gold" href="#/claims">' + R.esc(T("How claims work", "Cómo funcionan los reclamos")) + "</a>" +
                '<a class="btn btn-light" href="#/claims">' + R.esc(T("Find your claim form", "Encuentre su formulario de reclamo")) + "</a>" +
              "</div>" +
              '<div class="values-panel rv" style="margin-top: var(--sp-6);">' +
                "<h3>" + R.esc(T("The ICB claims service is built on", "El servicio de reclamos de ICB se basa en")) + "</h3>" +
                '<ul class="values-list">' + values + "</ul>" +
              "</div>" +
            "</div>" +
            '<ol class="crail" aria-label="' + R.esc(T("Four steps to reach the ICB claims team", "Cuatro pasos para llegar al equipo de reclamos de ICB")) + '">' + rail + "</ol>" +
          "</div>" +
        "</div>" +
      "</section>";
  }

  function nationwide() {
    var markers = ICB.DATA.activeLocations().map(function (l) {
      return { id: l.id, x: l.map.x, y: l.map.y };
    });
    return '' +
      '<section class="section" aria-labelledby="nation-title">' +
        '<div class="shell home-nation">' +
          '<div>' +
            ICB.render.sectionHead({
              eyebrow: { en: "Nationwide", es: "En todo el país" },
              title: { en: "From Corozal to Punta Gorda.", es: "De Corozal a Punta Gorda." },
              sub: ICB.DATA.site.org.serviceQuote,
              id: "nation-title"
            }) +
            '<div class="btn-row rv">' +
              '<a class="btn btn-primary" href="#/locations">' + ICB.render.esc(T("Find ICB near you", "Encuentre ICB cerca de usted")) + "</a>" +
              '<a class="btn btn-ghost" href="#/contact?topic=branch-info">' + ICB.render.esc(T("Branch information", "Información de sucursales")) + "</a>" +
            "</div>" +
          "</div>" +
          '<div class="home-nation-map rv">' +
            ICB.art.belizeMap({ markers: markers, labels: false, mini: true, ariaLabel: ICB.s("mapLabel") }) +
          "</div>" +
        "</div>" +
      "</section>";
  }

  function bizFeature() {
    var R = ICB.render;
    return '' +
      '<section class="section section--tint" aria-labelledby="biz-title">' +
        '<div class="shell biz-feature">' +
          '<div class="biz-art-wrap rv">' +
            '<div class="biz-art art-panel" data-img-slot="business-band" aria-hidden="true">' + ICB.art.panel("business") + "</div>" +
          "</div>" +
          '<div class="rv">' +
            '<span class="eyebrow">' + R.esc(T("Business insurance", "Seguros para empresas")) + "</span>" +
            '<h2 id="biz-title">' + R.esc(T("Protection for the business you have built.", "Protección para el negocio que ha construido.")) + "</h2>" +
            "<p>" + R.esc(T("ICB offers insurance options for Belizean businesses across property, vehicles, cargo, marine and liability needs.",
              "ICB ofrece opciones de seguro para negocios beliceños en propiedad, vehículos, carga, embarcaciones y responsabilidad civil.")) + "</p>" +
            /* Two figures, both of them checkable: the districts ICB has
               locations in, counted from the location dataset, and the
               founding year. The old "7 lines of cover" chip was a count
               of ICB's published categories, and a number like that is
               wrong the day the list changes. */
            '<div class="stat-chips">' +
              '<span class="stat-chip"><span class="num">' + ICB.DATA.districts.length + '</span><span class="lbl">' +
                R.esc(T("Districts served", "Distritos atendidos")) + "</span></span>" +
              '<span class="stat-chip"><span class="num">' + ICB.DATA.site.org.founded + '</span><span class="lbl">' +
                R.esc(T("Serving Belize since", "Al servicio de Belice desde")) + "</span></span>" +
            "</div>" +
            '<div class="btn-row">' +
              '<a class="btn btn-primary" href="#/business">' + R.esc(ICB.s("exploreBusiness")) + "</a>" +
              '<a class="btn btn-ghost" href="#/contact?topic=business">' + R.esc(ICB.s("requestQuote")) + "</a>" +
            "</div>" +
          "</div>" +
        "</div>" +
      "</section>";
  }

  /* ICB in Motion: the campaign film, in its own media area. */
  function motion() {
    return ICB.render.motionSection({
      title: { en: "The ICB films.", es: "Los videos de ICB." },
      sub: { en: "ICB's campaign film, in English and Spanish.", es: "El video de campaña de ICB, en inglés y en español." }
    });
  }

  /* ICB Across Belize: branches first. The gallery data and the lightbox
     list live in js/data/gallery.js, shared with the Gallery page. */
  function gallery() {
    var R = ICB.render;
    return '' +
      '<section class="section section--tint" aria-labelledby="gallery-title">' +
        '<div class="shell">' +
          R.sectionHead({
            eyebrow: { en: "ICB Across Belize", es: "ICB en todo Belice" },
            title: { en: "A branch in your part of the country.", es: "Una sucursal en su zona del país." },
            sub: { en: "From Corozal to Punta Gorda, ICB serves communities across Belize through a nationwide network of branches and agencies.", es: "De Corozal a Punta Gorda, ICB atiende a las comunidades de Belice a través de una red nacional de sucursales y agencias." },
            center: true,
            id: "gallery-title"
          }) +
          /* Five, and five is the layout: three across the top and two
             centred under them on a desktop. See .gallery--home. ICB
             asked on 9 Nov 2026 for San Estevan to come off this strip
             with nothing in its place, so the count went to five
             rather than letting the next branch slide up into it. */
          '<div class="gallery gallery--branches gallery--home">' + R.branchGallery(5) + "</div>" +
          '<div class="btn-row" style="margin-top: var(--sp-6); justify-content: center;">' +
            '<a class="btn btn-outline" href="#/gallery">' + R.esc(T("See the full gallery", "Ver la galería completa")) + "</a>" +
          "</div>" +
        "</div>" +
      "</section>";
  }

  /* ICB's YouTube videos. The card is not an embed until it is asked to
     be one: pressing play is what creates the iframe, and until then
     nothing has been requested from YouTube at all.

     youtube-nocookie.com is the same video served without the tracking
     the ordinary domain sets up. autoplay is on because the visitor has
     just pressed play and would otherwise have to press it twice. */
  ICB.initYouTube = function (mount) {
    var cards = mount.querySelectorAll("[data-yt]");
    Array.prototype.forEach.call(cards, function (card) {
      var btn = card.querySelector("[data-yt-play]");
      if (!btn) return;
      btn.addEventListener("click", function () {
        var id = card.getAttribute("data-yt");
        if (!/^[\w-]{6,20}$/.test(id)) return;
        var frame = document.createElement("iframe");
        frame.className = "ytv-player";
        frame.src = "https://www.youtube-nocookie.com/embed/" + id +
          "?autoplay=1&rel=0&modestbranding=1";
        frame.title = card.getAttribute("data-yt-title") || "";
        frame.allow = "accelerometer; autoplay; encrypted-media; picture-in-picture; web-share";
        frame.setAttribute("allowfullscreen", "");
        frame.setAttribute("referrerpolicy", "strict-origin-when-cross-origin");
        frame.setAttribute("loading", "lazy");
        var hole = card.querySelector(".ytv-frame");
        hole.innerHTML = "";
        hole.appendChild(frame);
        card.classList.add("is-playing");
      });
    });
  };

  /* Shared film players: used by the homepage and the Gallery page.
     Click to play with sound. Only one film plays at a time, so the two
     never talk over each other. If a source fails, a neutral note
     appears and nothing breaks. */
  ICB.initFilms = function (mount) {
    var figures = mount.querySelectorAll("[data-film]");
    if (!figures.length) return;
    var videos = [];

    Array.prototype.forEach.call(figures, function (fig) {
      var play = fig.querySelector("[data-film-play]");
      var note = fig.querySelector("[data-film-note]");
      var video = fig.querySelector(".film-video");
      if (!play || !note || !video) return;
      videos.push(video);

      video.addEventListener("play", function () {
        videos.forEach(function (other) { if (other !== video) other.pause(); });
      });

      play.addEventListener("click", function () {
        // Resolve the film source on demand, not on every navigation.
        if (video.hasAttribute("data-asset")) ICB.hydrateAssets(fig, true);
        var fail = function () {
          fig.classList.remove("is-playing");
          video.hidden = true;
          play.hidden = false;
          note.hidden = false;
        };
        fig.classList.add("is-playing");
        play.hidden = true;
        video.hidden = false;
        note.hidden = true;
        video.addEventListener("error", fail, { once: true });
        video.play().catch(function () {
          /* A blocked autoplay gesture is fine: the controls are already
             there. Only a genuine decode or network error is a failure. */
          if (video.error) fail();
        });
      });
    });
  };

  /* Shared lightbox: used by the homepage gallery and the Gallery page.

     It steps through the whole set. It used to open one photograph and
     offer nothing but Close, so seeing the second office meant closing,
     finding the next tile and opening it again, twenty-two times. ICB
     asked on 4 Nov 2026 for arrows, and they are the arrows a gallery
     is expected to have: buttons, the left and right keys, and a wrap
     at each end so neither one is ever a dead control.

     One overlay is built and its contents repainted, rather than an
     overlay per photograph. The dialog keeps its place in the focus
     order that way, and the browser keeps the decoded images it has
     already seen, so stepping back along the row is instant. */
  var lbOverlay = null, lbCloser = null;
  ICB.closeLightbox = function () { if (lbCloser) lbCloser(); };
  ICB.initLightbox = function (mount) {
    var R = ICB.render;
    // The router reuses one <main>, so bind the delegated handler once.
    if (mount.__icbLightboxBound) return;
    mount.__icbLightboxBound = true;
    mount.addEventListener("click", function (e) {
      var btn = e.target.closest("[data-lightbox]");
      if (!btn) return;
      var items = ICB.GALLERY_ITEMS || [];
      var idx = parseInt(btn.getAttribute("data-lightbox"), 10);
      if (!items[idx]) return;

      var overlay = document.createElement("div");
      overlay.className = "lightbox-overlay";
      document.body.appendChild(overlay);

      function picture(g) {
        return (g.webp && g.webp.length)
          ? "<picture>" + g.webp.map(function (c) {
              return '<source type="image/webp" data-asset-srcset="' + R.esc(c.src) + '">';
            }).join("") +
            '<img data-asset="' + R.esc(g.src) + '" alt="' + R.esc(g.alt) + '"></picture>'
          : '<img data-asset="' + R.esc(g.src) + '" alt="' + R.esc(g.alt) + '">';
      }

      function paint() {
        var g = items[idx];
        var many = items.length > 1;
        overlay.innerHTML =
          '<figure class="lightbox" role="dialog" aria-modal="true" aria-label="' + R.esc(g.caption) + '">' +
            picture(g) +
            '<figcaption>' + R.esc(g.caption) +
              (many ? ' <span class="lightbox-count">' +
                 R.esc((idx + 1) + " / " + items.length) + "</span>" : "") +
            "</figcaption>" +
            (many
              ? '<button type="button" class="lightbox-step lightbox-prev" data-lb-step="-1"' +
                  ' aria-label="' + R.esc(ICB.s("prevImage")) + '">' + ICB.art.glyph("chev-left") + "</button>" +
                '<button type="button" class="lightbox-step lightbox-next" data-lb-step="1"' +
                  ' aria-label="' + R.esc(ICB.s("nextImage")) + '">' + ICB.art.glyph("chev-right") + "</button>"
              : "") +
            '<button type="button" class="lightbox-close" data-lb-close aria-label="' + R.esc(ICB.s("closeImage")) + '">' + ICB.art.glyph("close") + "</button>" +
          "</figure>";
        /* The overlay is a child of body, not of the view mount, so
           neither the boot pass nor the router's per-view pass ever
           reaches it. It has to resolve its own data-asset or the frame
           opens empty, which is exactly what it was doing. */
        ICB.hydrateAssets(overlay, true);
      }

      /* Wraps at both ends. A disabled arrow on the last photograph is
         a control that stops working without saying why; wrapping is
         what a gallery of a known size should do. */
      function step(by) {
        var n = items.length;
        idx = ((idx + by) % n + n) % n;
        var held = document.activeElement;
        var wasStep = held && held.getAttribute && held.getAttribute("data-lb-step");
        paint();
        var back = wasStep
          ? overlay.querySelector('[data-lb-step="' + wasStep + '"]')
          : overlay.querySelector("[data-lb-close]");
        if (back) back.focus();
      }

      paint();
      document.body.style.overflow = "hidden";
      lbOverlay = overlay;

      function close(keepFocus) {
        overlay.remove();
        lbOverlay = null;
        lbCloser = null;
        document.body.style.overflow = "";
        document.removeEventListener("keydown", onKey);
        if (keepFocus !== false && btn.isConnected) btn.focus();
      }
      lbCloser = function () { close(false); };
      function onKey(ev) {
        if (ev.key === "Escape") return close();
        if (items.length < 2) return;
        if (ev.key === "ArrowLeft") { ev.preventDefault(); step(-1); }
        if (ev.key === "ArrowRight") { ev.preventDefault(); step(1); }
      }
      overlay.addEventListener("click", function (ev) {
        var s = ev.target.closest("[data-lb-step]");
        if (s) { step(parseInt(s.getAttribute("data-lb-step"), 10)); return; }
        if (ev.target === overlay || ev.target.closest("[data-lb-close]")) close();
      });
      document.addEventListener("keydown", onKey);
      overlay.querySelector("[data-lb-close]").focus();
    });
  };

  function resourcesTeaser() {
    return '' +
      '<section class="section section--flush-top" aria-labelledby="res-teaser-title">' +
        '<div class="shell home-resources rv">' +
          '<div>' +
            ICB.render.sectionHead({
              eyebrow: { en: "Resource Centre", es: "Centro de recursos" },
              title: { en: "Know your cover.", es: "Conozca su cobertura." },
              sub: { en: "Official forms, safety information and useful ICB resources in one place.", es: "Formularios oficiales, información de seguridad y recursos útiles de ICB en un solo lugar." },
              id: "res-teaser-title"
            }) +
          "</div>" +
          '<div class="btn-row">' +
            '<a class="btn btn-outline" href="#/resources">' + ICB.render.esc(T("Visit the Resource Centre", "Visitar el Centro de recursos")) + "</a>" +
          "</div>" +
        "</div>" +
      "</section>";
  }

  function contactBand() {
    var R = ICB.render;
    var site = ICB.DATA.site;
    return '' +
      '<section class="contact-band on-dark" aria-labelledby="contact-band-title">' +
        '<div class="contact-band-art" aria-hidden="true">' + ICB.art.panel("contact") + "</div>" +
        '<div class="shell"><div class="contact-band-grid">' +
          '<div class="rv">' +
            '<span class="eyebrow">' + R.esc(ICB.s("contactICB")) + "</span>" +
            '<h2 id="contact-band-title">' + R.esc(T("Talk to a person, not a process.", "Hable con una persona, no con un proceso.")) + "</h2>" +
            "<p>" + R.esc(site.org.serviceQuote) + "</p>" +
            '<div class="method-rows">' +
              '<a class="method-row" href="tel:' + R.esc(site.corporate.phoneTel) + '">' +
                '<span class="method-icon">' + ICB.art.glyph("phone") + "</span>" +
                '<span><span class="m-label">' + R.esc(ICB.s("callN", { n: site.corporate.phoneDisplay })) + "</span>" +
                '<span class="m-sub">' + R.esc(T("Corporate Office, Belize City", "Oficina Corporativa, Ciudad de Belice")) + "</span></span></a>" +
              '<button type="button" class="method-row" data-wa-directory>' +
                '<span class="method-icon method-icon--wa">' + ICB.art.waIcon("roundel") + "</span>" +
                '<span><span class="m-label">' + R.esc(ICB.s("whatsappICB")) + "</span>" +
                '<span class="m-sub">' + R.esc(T("Every branch, grouped by district", "Todas las sucursales, agrupadas por distrito")) + "</span></span></button>" +
              '<a class="method-row" href="mailto:' + R.esc(site.corporate.email) + '">' +
                '<span class="method-icon">' + ICB.art.glyph("mail") + "</span>" +
                '<span><span class="m-label">' + R.esc(site.corporate.email) + "</span>" +
                '<span class="m-sub">' + R.esc(T("General enquiries", "Consultas generales")) + "</span></span></a>" +
              '<a class="method-row" href="#/locations">' +
                '<span class="method-icon">' + ICB.art.glyph("marker") + "</span>" +
                '<span><span class="m-label">' + R.esc(T("Walk into a branch", "Pase por una sucursal")) + "</span>" +
                '<span class="m-sub">' + R.esc(T("Branches and agency partners nationwide", "Sucursales y agencias en todo el país")) + "</span></span></a>" +
            "</div>" +
            R.assistBadge() +
          "</div>" +
          '<div class="contact-band-card rv">' +
            "<h3>" + R.esc(T("Send ICB a message", "Envíe un mensaje a ICB")) + "</h3>" +
            "<address>" + R.esc(site.corporate.label) + "<br>" +
              R.esc(site.corporate.address) + ", " + R.esc(site.corporate.poBox) + "<br>" +
              R.esc(site.corporate.city) + ", " + R.esc(ICB.s("belize")) + "</address>" +
            '<div class="btn-row">' +
              '<a class="btn btn-gold" href="#/contact">' + R.esc(T("Send a message", "Enviar un mensaje")) + "</a>" +
              '<a class="btn btn-light" href="#/locations">' + R.esc(T("Find a branch", "Encontrar una sucursal")) + "</a>" +
            "</div>" +
          "</div>" +
        "</div></div>" +
      "</section>";
  }

  ICB.views.home = {
    title: { en: "ICB | Protecting Belize since 1981", es: "ICB | Protegiendo a Belice desde 1981" },
    render: function () {
      return heroSlider() + actionBar() + categories() + guidedDiscovery() +
        claimsFeature() + nationwide() + bizFeature() + motion() + gallery() +
        resourcesTeaser() + contactBand();
    },
    mounted: function (mount) {
      initSlider(mount);
      ICB.initLightbox(mount);
      ICB.render.initQuiz(mount);
      ICB.initFilms(mount);
    }
  };
})();
