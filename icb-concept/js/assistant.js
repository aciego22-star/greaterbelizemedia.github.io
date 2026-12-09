/* ============================================================================
   Talk to Bee — the ICB assistant launcher.

   A pill in ICB red sits in the bottom right on every page. Tapping it
   opens a panel holding the assistant exactly as the supplier serves it:
   their iframe, their chrome, their header. Nothing here restyles the
   assistant itself, so what ICB approved is what a visitor sees.

   The supplier is not named anywhere a visitor can reach. See SRC.

   THE IFRAME IS NOT CREATED UNTIL THE PILL IS TAPPED. That is the whole
   point of "until engaged": every other page on this site makes zero
   requests off ICB's own domain, and this keeps that true for anyone who
   never opens the assistant. Once opened it stays in the document, so the
   conversation survives navigation around the site.

   The assistant is the first and only outside connection the site makes.
   Where that connection cannot be made, the panel says so and offers the
   assistant in a new tab rather than showing an empty white box: that is
   the case in the single-file preview, whose sandbox refuses every
   outside request, and on any network that cannot reach the service.
   ========================================================================== */
window.ICB = window.ICB || {};

(function () {
  "use strict";

  /* The assistant is served from ICB's own address.

     It is a third-party service, and until 18 Nov 2026 this line named
     the supplier and their URL in full. That shipped: it was in the
     JavaScript on every page, and in a comment in index.html that the
     prerender copied into all seventy-two of them. ICB read it. Who
     built what is under the agency's hood is not something a client
     learns by pressing Ctrl+U.

     So the frame is loaded from a path on this site and the host
     forwards it. The rule is one line in _redirects, which ships with
     the folder, so there is nothing to set up: upload the site and the
     assistant works. That file is consumed by the host and not served
     to anyone, which was measured rather than assumed; the evidence is
     written out beside the rule.

     IF THE RULE IS EVER LOST, nothing breaks in an ugly way:
     /assistant/* becomes a 404, reachable() reads that status, and the
     panel says the assistant cannot be reached and offers ICB's
     contact page rather than framing a not-found page. */
  var SRC = "/assistant/chatbot-iframe/goJ6R0Hw-bYT3iEd4kaKE";

  /* How long to wait for the frame before saying it did not arrive. Long
     enough for a slow phone on a Belizean mobile connection, short enough
     that a blocked request does not look like a hang. */
  var GIVE_UP = 6000;

  var root, panel, frame, pill, label, note, opener;
  var loaded = false;
  var open = false;

  function esc(s) { return ICB.render.esc(s); }

  /* The ICB bee badge, supplied as the mark for this launcher. It arrives
     as a circle already, ring and all, so it fills its plate edge to edge
     and the plate's round clip lands just outside the ring. Served at
     256px for a 42px slot, which is what keeps it crisp on a phone. */
  function badge(cls) {
    return '<span class="' + cls + '" aria-hidden="true"><picture>' +
      '<source type="image/webp" data-asset-srcset="assets/img/icb-bee-256.webp">' +
      '<img data-asset="assets/img/icb-bee-256.png" alt="" width="256" height="256">' +
      "</picture></span>";
  }

  /* The single-file preview carries every asset as a data URI, which is
     the one place ICB.ASSETS is populated. It is also the one place an
     outside request is refused outright, so the panel can say so straight
     away instead of waiting out the timeout. */
  function isSandboxedPreview() {
    return Object.keys(ICB.ASSETS || {}).length > 0;
  }

  function markup() {
    return '' +
      '<div class="bee-panel" id="bee-panel" role="dialog" aria-modal="false"' +
        ' aria-label="' + esc(ICB.s("assistantTitle")) + '" hidden>' +
        '<div class="bee-frame" data-bee-frame></div>' +
        /* Covers the frame from the moment it is created until it loads.
           Without it the first thing anyone sees is the browser's own
           broken-frame placeholder, a white rectangle with a torn-page
           icon, which reads as a broken feature rather than a slow one. */
        '<div class="bee-note" data-bee-note aria-live="polite" hidden>' +
          badge("bee-note-mark") +
          '<p data-bee-note-text></p>' +
          /* Not the frame's own address. If the probe said the
             assistant cannot be reached, a link to the same place
             cannot be reached either, and offering it is offering a
             dead button. The contact page is a real way through. */
          '<a class="btn btn-primary btn-sm" data-bee-note-link href="#/contact"' +
            " hidden>" +
            esc(ICB.s("assistantNewTab")) +
          "</a>" +
        "</div>" +
      "</div>" +
      '<button type="button" class="bee-pill" data-bee-toggle' +
        ' aria-expanded="false" aria-controls="bee-panel">' +
        badge("bee-mark") +
        '<span class="bee-label" data-bee-label>' + esc(ICB.s("assistantOpen")) + "</span>" +
        '<span class="bee-x" aria-hidden="true">' +
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"' +
          ' stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>' +
        "</span>" +
      "</button>";
  }

  /* Built on first open and never again, so the conversation is not thrown
     away by navigating the site. */
  function mountFrame() {
    if (loaded) return;
    loaded = true;

    if (isSandboxedPreview()) {
      state = "preview";
      showNote("assistantPreviewNote", true);
      return;
    }

    state = "loading";
    showNote("assistantLoading", false);

    reachable().then(function (yes) {
      if (state !== "loading") return;
      if (!yes) { state = "offline"; showNote("assistantOfflineNote", true); return; }
      createFrame();
    });
  }

  /* Can we get to the assistant at all?

     The frame's own load event cannot answer that. A cross-origin iframe
     fires load for the browser's own error page exactly as readily as for
     the real assistant, and the document inside is unreadable from here,
     so a frame that failed looks identical to one that worked. Measured:
     with the request blocked, load fired inside 400ms and the panel
     cheerfully declared itself ready over a torn-page placeholder.

     A request answers it, and now that the frame is served from this
     site's own address the answer can be a real one. It used to be a
     no-cors probe at the supplier, which resolves opaquely: reachable
     and unreachable could be told apart, but a 404 could not be told
     from a working page, because an opaque response has no status to
     read. Same-origin, the status is readable, so a host that has not
     been given the forwarding rule fails the probe instead of framing
     its own 404 page. That matters: the rule is set on the host rather
     than in anything this build ships, so "not configured yet" is a
     state that will really happen, and it should look like the
     assistant being unavailable rather than like a broken frame.

     Asking first also means the broken-frame placeholder is never
     painted at all: the panel goes from "connecting" either to the
     assistant or to an explanation, and never through a white
     rectangle. */
  function reachable() {
    if (typeof fetch !== "function" || typeof Promise !== "function") {
      return { then: function (fn) { fn(true); } };
    }
    var giveUp = new Promise(function (resolve) {
      setTimeout(function () { resolve(false); }, GIVE_UP);
    });
    var probe = fetch(SRC, { cache: "no-store" })
      .then(function (res) {
        if (!res || !res.ok) return false;
        return res.text().then(assetsResolve, function () { return true; });
      }, function () { return false; });
    return Promise.race([probe, giveUp]);
  }

  /* A healthy 200 on the frame's HTML is not the same as a working
     assistant, which is what 9 Dec 2026 taught us.

     The supplier moved their stylesheets and scripts to root-absolute
     paths that day. The frame is served from this site's own address,
     so "root" means this site, and all 62 of them 404'd. The HTML
     still came back 200, reachable() was satisfied, the panel framed
     it, and Rofel at ICB opened a chat that was a giant bee and the
     words "ICB Assist" on an unstyled page. The forwarding rule for
     the new prefix is in _redirects now and the chat is back.

     This is the general form of that failure. It reads the HTML the
     supplier just served, takes the first script it asks for, and
     checks that this site will actually serve it. If the supplier
     moves their paths again, the panel says the assistant cannot be
     reached and offers ICB's contact page, which is the honest
     answer, instead of framing the wreckage.

     Deliberately hard to trigger by accident. Only an explicit "this
     is not here" counts: a network error, a timeout, an odd status, a
     page with no root-absolute script, all pass. The cost of a false
     positive is an assistant switched off for no reason, so anything
     short of a clear 404 gets the benefit of the doubt. A Range
     header asks for one byte, so this reads a status rather than
     downloading a script. */
  function assetsResolve(html) {
    var m = /<script[^>]+src="(\/[^"]+)"/i.exec(String(html || ""));
    if (!m || m[1].indexOf("/assistant/") === 0) return true;
    return fetch(m[1], { cache: "no-store", headers: { Range: "bytes=0-0" } })
      .then(function (res) {
        return !(res.status === 404 || res.status === 403 || res.status === 410);
      }, function () { return true; });
  }

  function createFrame() {
    var el = document.createElement("iframe");
    el.src = SRC;
    el.title = ICB.s("assistantTitle");
    el.setAttribute("allow", "microphone");
    el.setAttribute("frameborder", "0");
    frame.appendChild(el);

    el.addEventListener("load", function () {
      state = "ready";
      note.hidden = true;
      root.classList.add("is-ready");
    });

    // Reachable but not arriving is still a failure worth naming.
    setTimeout(function () {
      if (state === "ready") return;
      state = "offline";
      showNote("assistantOfflineNote", true);
    }, GIVE_UP);
  }

  /* state is remembered so a language change can restate whichever note
     is showing without having to work out which one that was. */
  var state = "idle";

  function showNote(key, withLink) {
    noteKey = key;
    note.querySelector("[data-bee-note-text]").textContent = ICB.s(key);
    note.querySelector("[data-bee-note-link]").hidden = !withLink;
    note.hidden = false;
  }
  var noteKey = null;

  function setOpen(next, fromEl) {
    if (next === open) return;
    open = next;
    /* Opening it answers the invitation, so the invitation stops, and
       stays stopped when the panel closes again. The pointerdown
       handler already covers a press on the pill; this covers every
       other way in, including ICB.assistant.open() from elsewhere. */
    calm();
    panel.hidden = !open;
    root.classList.toggle("is-open", open);
    pill.setAttribute("aria-expanded", String(open));
    label.textContent = ICB.s(open ? "assistantClose" : "assistantOpen");
    if (open) {
      opener = fromEl || pill;
      mountFrame();
    } else if (opener && opener.focus) {
      opener.focus();
      opener = null;
    }
  }

  /* Restated on a language change. Only the text: rewriting the markup
     would take the iframe with it and end the conversation mid-sentence. */
  function relabel() {
    if (!pill) return;
    label.textContent = ICB.s(open ? "assistantClose" : "assistantOpen");
    panel.setAttribute("aria-label", ICB.s("assistantTitle"));
    var link = panel.querySelector("[data-bee-note-link]");
    if (link) link.textContent = ICB.s("assistantNewTab");
    var text = panel.querySelector("[data-bee-note-text]");
    if (text && !note.hidden && noteKey) text.textContent = ICB.s(noteKey);
  }


  /* ------------------------------------------------------------------ */
  /* The launcher does not move                                         */
  /*                                                                    */
  /* It used to fly: ICB's mascot is a bee, so the pill drifted on three */
  /* sines per axis whose frequencies never came back into phase, with   */
  /* a wider excursion now and again.                                    */
  /*                                                                    */
  /* ICB asked on 9 Nov 2026 for the movement to go and for the pill to  */
  /* ask for attention by pulsing instead. That is the right call and    */
  /* the flight had already been narrowed twice: a launcher that moves   */
  /* is a launcher that is over something else, and a sweep of the site  */
  /* the day before found it over the hero's buttons, over Short-Term    */
  /* Insurance's buttons and over footer links at different moments.     */
  /* The compensation written into it, that it stops when a pointer      */
  /* reaches it, inverted in exactly the case that mattered: if it was   */
  /* sitting over the button you were going for, moving to the button    */
  /* WAS reaching it, so it parked on your target.                       */
  /*                                                                     */
  /* All of it is gone rather than switched off, and the pill sits where */
  /* the stylesheet puts it. The pulse that replaces it is attention(),  */
  /* below, and it costs nothing underneath: it is a ring drawn outside  */
  /* the pill's own box, so it changes no layout and intercepts no tap.  */
  /* ------------------------------------------------------------------ */

  /* ------------------------------------------------------------------ */
  /* Asking for attention                                               */
  /*                                                                    */
  /* The launcher and ICB's social links pulse red for 20 seconds after  */
  /* the page loads, then stop. Touching any of them stops all of them   */
  /* at once, because they are one invitation and not five; so does      */
  /* opening the assistant, and so does closing it again, which is what  */
  /* "it calms down" has to mean for it to stay calm.                    */
  /*                                                                     */
  /* One class on the root element drives it, so the stylesheet owns     */
  /* what the pulse looks like and this file only decides when. The      */
  /* social rows are rendered by two other views and may not exist yet   */
  /* when this runs; a class on the root does not care.                  */
  /*                                                                     */
  /* The rate is deliberate. WCAG 2.3.1 draws the line at three flashes  */
  /* a second and this runs at a little over one, so it reads as a pulse */
  /* rather than a strobe and cannot put anyone at risk. Anyone who has  */
  /* asked their system for reduced motion gets no pulse at all.         */
  /* ------------------------------------------------------------------ */

  var ATTENTION_MS = 20000;
  var attnTimer = null;

  function calm() {
    if (attnTimer) { clearTimeout(attnTimer); attnTimer = null; }
    document.documentElement.classList.remove("is-asking");
  }

  function attention() {
    if (window.matchMedia &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    document.documentElement.classList.add("is-asking");
    attnTimer = setTimeout(calm, ATTENTION_MS);
    /* Anything the pulse is drawing attention to stops the whole thing
       the moment it is touched. Capture, and pointerdown rather than
       click, so it calms on the way down instead of after a social
       link has already begun opening a new tab. */
    document.addEventListener("pointerdown", function (e) {
      if (e.target.closest(".bee-pill, .social-link")) calm();
    }, true);
    document.addEventListener("keydown", function (e) {
      if ((e.key === "Enter" || e.key === " ") &&
          e.target.closest && e.target.closest(".bee-pill, .social-link")) calm();
    }, true);
  }

  ICB.assistant = {
    init: function () {
      root = document.getElementById("assistant-mount");
      if (!root) return;
      /* Anything that has to make room for the launcher keys off this
         rather than assuming it is there. The build that ships without
         the assistant then needs no stylesheet of its own: no script, no
         class, no reserved space. */
      document.documentElement.classList.add("has-bee");
      root.className = "bee";
      root.innerHTML = markup();

      panel = root.querySelector(".bee-panel");
      frame = root.querySelector("[data-bee-frame]");
      note = root.querySelector("[data-bee-note]");
      pill = root.querySelector("[data-bee-toggle]");
      label = root.querySelector("[data-bee-label]");

      ICB.hydrateAssets(root);

      pill.addEventListener("click", function () { setOpen(!open, pill); });

      attention();

      document.addEventListener("keydown", function (e) {
        if (e.key === "Escape" && open) { setOpen(false); pill.focus(); }
      });

      /* The mobile menu and the two directories take over the screen, and
         a chat panel underneath them would be both unreachable and in the
         way of their close buttons. Watched from here rather than
         announced from there: one listener beats an event three other
         files have to remember to fire. */
      document.addEventListener("click", function (e) {
        if (!open) return;
        if (e.target.closest("[data-menu-toggle], [data-wa-directory], [data-call-directory]")) {
          setOpen(false);
        }
      }, true);

      document.addEventListener("icb:lang", relabel);
    },
    open: function () { setOpen(true); },
    close: function () { setOpen(false); },
    relabel: relabel
  };
})();
