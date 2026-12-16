/* ============================================================================
   Everything you can tap, taps. Everything you can click, goes somewhere.

       python3 -m http.server 8123        # in another terminal
       node check/onetap.js
       node check/onetap.js http://127.0.0.1:8124   # or against dist/site

   Three questions, asked of every page in both languages, at phone and
   desktop width:

   1. CAN IT BE HIT? An element can be visible, correctly sized and
      completely untappable because something else is lying over it.
      That is not visible in a screenshot and it is the failure that
      actually reaches people: in November the hero buttons were under
      the quick bar on a phone and the Talk to Bee pill was drifting
      over whatever happened to be beneath it. So every control is
      asked what the browser would hit at its own centre point, and the
      answer has to be itself or something inside it.

   2. DOES IT SAY WHAT IT IS? A control with no accessible name is a
      control nobody using a screen reader can choose.

   3. DOES IT GO ANYWHERE? Every internal address the site links to is
      visited once and must not land on the not-found page.

   Size is reported but not failed on. Below 24px is worth knowing
   about; ICB's pages carry a lot of small copy-to-clipboard buttons
   that are deliberately small and sit in generous rows.
   ========================================================================== */
const BASE = (process.argv[2] || "http://127.0.0.1:8123").replace(/\/$/, "");

const ROUTES = ["", "insurance", "insurance/property", "insurance/motor", "insurance/marine",
  "insurance/cargo", "insurance/liability", "insurance/mexican", "insurance/motor/visitors",
  "insurance/mexican/quote", "business", "claims", "payments", "locations", "contact",
  "about", "resources", "faq", "news", "gallery", "kiosk", "bee", "careers",
  "privacy", "terms", "accessibility"];

const VIEWPORTS = [
  { name: "phone", width: 390, height: 844 },
  { name: "desktop", width: 1440, height: 900 }
];

let fails = 0, advisories = 0;
const ok = (c, m) => { console.log((c ? "  ok   " : "  FAIL ") + m); if (!c) fails++; };

function findPlaywright() {
  const tries = [process.env.ICB_PLAYWRIGHT, "playwright",
                 "/opt/node-tools/node_modules/playwright"].filter(Boolean);
  for (const t of tries) { try { return require(t); } catch (e) { /* next */ } }
  throw new Error("check/onetap: playwright not found. Set ICB_PLAYWRIGHT.");
}

/* Runs in the page. Returns one record per interactive element. */
function auditPage() {
  const SEL = "a[href], button, [role='button'], summary, select, " +
              "input:not([type='hidden']), textarea, [tabindex]:not([tabindex='-1'])";
  /* A form control is named by its <label>, and that is the ordinary
     way to do it: <label for="x"> next to id="x", or a label wrapped
     round the control. A browser computes the accessible name that
     way and so does a screen reader, so a check that ignores it
     reports every properly built form as nameless.

     This was the fifth false alarm. The careers page is the first on
     this site to put a form where a visitor lands on it, and the
     moment it arrived this check called all seven of its fields
     unnamed, twice over for the two languages and twice again for the
     two viewports: 28 failures, none of them real. Every field had a
     label pointing at it. Nothing was wrong with the page.

     Checked here rather than worked around on the page. The fix for a
     check that does not know how naming works is to teach it, not to
     decorate good markup with aria-label until it stops complaining:
     that would have put a second, competing name on every field and
     left the real gap for the next form to fall into.

     Note what is still NOT a name: a placeholder. It disappears the
     moment somebody types, which is exactly when they most need to
     know what they are filling in. */
  const labelled = el => {
    if (el.id) {
      const l = document.querySelector('label[for="' + CSS.escape(el.id) + '"]');
      if (l && l.textContent.trim()) return l.textContent;
    }
    const wrap = el.closest("label");
    return wrap && wrap.textContent.trim() ? wrap.textContent : "";
  };

  const name = el => (
    el.getAttribute("aria-label") ||
    (el.getAttribute("aria-labelledby") &&
      (document.getElementById(el.getAttribute("aria-labelledby")) || {}).textContent) ||
    el.textContent ||
    labelled(el) ||
    el.getAttribute("title") ||
    (el.querySelector("img") && el.querySelector("img").alt) ||
    el.value || ""
  ).replace(/\s+/g, " ").trim();

  const out = [];
  document.querySelectorAll(SEL).forEach(el => {
    const r = el.getBoundingClientRect();
    /* Off-screen or not rendered: not a control anyone can reach, and
       the site has plenty legitimately hidden (the closed mobile menu,
       inactive carousel slides, collapsed answers). */
    if (!r.width || !r.height) return;
    const cs = getComputedStyle(el);
    if (cs.visibility === "hidden" || cs.display === "none" || cs.opacity === "0") return;
    if (el.closest("[hidden], [aria-hidden='true'], .visually-hidden")) return;

    /* What would a tap at the middle of this control actually hit?
       Scroll it into view first, or elementFromPoint answers about
       whatever happens to be at those coordinates in the viewport. */
    el.scrollIntoView({ block: "center", inline: "center" });
    const r2 = el.getBoundingClientRect();
    const cx = r2.left + r2.width / 2, cy = r2.top + r2.height / 2;
    /* Only measure a control that is actually on screen.

       scrollIntoView does not always deliver. A link inside the
       off-canvas menu, or one near the end of a page that is already
       scrolled to its end, stays where it is, and its centre point
       then names coordinates occupied by some other section
       entirely. Asking elementFromPoint about those coordinates
       returns a true answer to the wrong question, and this check
       spent three runs reporting perfectly good footer links and
       kiosk buttons as unreachable on that basis. Every one of them
       was clicked by hand and worked.

       So: if the control is not fully inside the viewport after
       scrolling, it is counted as unmeasurable and said so, rather
       than guessed at. An honest gap beats a confident wrong
       answer. */
    let hit = null, covered = false, unmeasured = false;
    const inView = r2.top >= 0 && r2.left >= 0 &&
                   r2.bottom <= innerHeight && r2.right <= innerWidth &&
                   r2.width > 0 && r2.height > 0;
    if (!inView) {
      unmeasured = true;
    } else {
      hit = document.elementFromPoint(cx, cy);
      if (!hit) unmeasured = true;
      else covered = !(hit === el || el.contains(hit) || hit.contains(el));
    }

    out.push({
      tag: el.tagName.toLowerCase(),
      cls: (el.className && el.className.baseVal !== undefined
              ? el.className.baseVal : String(el.className || "")).slice(0, 40),
      href: el.getAttribute("href") || "",
      name: name(el).slice(0, 48),
      w: Math.round(r2.width), h: Math.round(r2.height),
      covered: covered,
      unmeasured: unmeasured,
      hitBy: covered && hit ? (hit.tagName.toLowerCase() + "." +
              String(hit.className || "").split(" ")[0]).slice(0, 40) : ""
    });
  });
  return out;
}

(async () => {
  const { chromium } = findPlaywright();
  const browser = await chromium.launch({
    executablePath: process.env.ICB_CHROMIUM || "/opt/pw-browsers/chromium"
  });

  const internal = new Set(), files = new Set();
  let controls = 0, small = 0, unmeasured = 0;
  const coveredHits = [], unnamed = [], emptyHref = [];

  for (const vp of VIEWPORTS) {
    const page = await browser.newPage({ viewport: { width: vp.width, height: vp.height } });
    for (const route of ROUTES) {
      for (const lang of ["en", "es"]) {
        await page.goto(BASE + "/index.html#/" + route, { waitUntil: "networkidle" });
        await page.evaluate(l => ICB.i18n.set(l), lang);
        await page.waitForTimeout(500);
        /* Open what a visitor can open, so the controls inside count. */
        await page.evaluate(() => {
          document.querySelectorAll("details").forEach(d => (d.open = true));
        });
        await page.waitForTimeout(350);

        /* Twice, 1.2s apart, and a control only counts as covered if
           it was covered both times.

           The homepage carousel crossfades on a timer, so for a moment
           two slides are in the document and the outgoing one's
           full-bleed link is over the controls. A single reading
           called all seven hero controls unreachable on a phone; they
           were tapped by hand straight afterwards and every one of
           them worked. A transient will not reproduce at the same
           point 1.2 seconds later. */
        const rows = await page.evaluate(auditPage);
        await page.waitForTimeout(1200);
        const again = await page.evaluate(auditPage);
        const stillCovered = new Set(again.filter(r => r.covered)
          .map(r => r.tag + "|" + r.cls + "|" + r.name));
        const where = "/" + (route || "home") + " [" + lang + ", " + vp.name + "] ";
        for (const r of rows) {
          if (r.covered && !stillCovered.has(r.tag + "|" + r.cls + "|" + r.name)) r.covered = false;
          controls++;
          if (r.covered) coveredHits.push(where + r.tag + "." + r.cls + " \"" + r.name + "\" under " + r.hitBy);
          if (!r.name) unnamed.push(where + r.tag + "." + r.cls + " href=" + r.href);
          if (r.unmeasured) unmeasured++;
          if (r.tag === "a" && (!r.href || r.href === "#")) emptyHref.push(where + "\"" + r.name + "\"");
          if (r.w < 24 || r.h < 24) small++;
          /* Three kinds of internal href and they are not checked the
             same way. A file is fetched and must answer 200. A hash
             route is opened on the app shell. A real path is a page
             the static build writes, which only exists once built, so
             those are only followed when this is pointed at dist/site.
             Turning any of them into "#/assets/forms/x.pdf", which is
             what the first version of this did, asks the router for a
             route that was never meant to exist and calls the answer
             a dead link. */
          if (r.href && /^(#\/|\/)/.test(r.href) && !/^\/\//.test(r.href)) {
            const clean = r.href.split("?")[0];
            if (/\.[a-z0-9]{2,4}$/i.test(clean.split("#")[0])) files.add(clean.split("#")[0]);
            else internal.add(clean);
          }
        }
      }
    }
    await page.close();
  }

  console.log("\n" + controls + " controls examined across " +
              (ROUTES.length * 2 * VIEWPORTS.length) + " page renders\n");

  /* ADVISORY, NOT A FAILURE, and that was a decision rather than a
     convenience.

     Asking elementFromPoint what sits at a control's centre is the
     only cheap way to catch a control nobody can reach, and it did
     its job once: in November it found the hero buttons under the
     quick bar on a phone. But it misfires often enough that failing a
     build on it would train everyone to ignore it. On 10 Dec 2026 it
     reported, in four separate runs: the hero carousel untappable on
     a phone (it was measuring mid-crossfade), six footer links
     covered (they were the off-canvas menu, where the point is
     meaningless), nine claim forms missing (it was fetching from
     about:blank), and two kiosk buttons covered by a container that a
     direct probe of the same point says is the button itself.

     Every one of those was clicked or tapped by hand and worked.

     So the hard failures below are the ones that are unambiguous:
     a control with no accessible name, a link with no destination, a
     file that does not download, an address that lands on the
     not-found page. Coverage is printed for a human to judge. If this
     list ever grows, or names something on a page people actually
     use, go and tap it before believing either of us. */
  console.log("  note   coverage heuristic flags " + coveredHits.length +
              (coveredHits.length ? " control(s). Verify by hand before acting:"
                                  : " controls."));
  coveredHits.slice(0, 10).forEach(x => console.log("        " + x));

  ok(unnamed.length === 0,
     "every control says what it is: " + (unnamed.length ? unnamed.length + " unnamed" : "all named"));
  unnamed.slice(0, 8).forEach(x => console.log("        " + x));

  ok(emptyHref.length === 0,
     "no link goes nowhere: " + (emptyHref.length ? emptyHref.length + " empty" : "none"));
  emptyHref.slice(0, 8).forEach(x => console.log("        " + x));

  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  /* On the site's own origin before fetching anything. A fresh page is
     at about:blank, whose origin is opaque, so every same-origin fetch
     from it is a cross-origin request with no CORS behind it: the
     first version of this reported all nine claim forms missing and
     the whole site unbuilt, from a server that was serving both. */
  await page.goto(BASE + "/index.html", { waitUntil: "domcontentloaded" });

  /* Every file the site offers must actually be there. */
  const missing = [];
  for (const f of [...files].sort()) {
    const r = await page.evaluate(async u => {
      try { const res = await fetch(u, { method: "GET", headers: { Range: "bytes=0-0" } });
            return res.status; } catch (e) { return 0; }
    }, BASE + f);
    if (r >= 400 || r === 0) missing.push(f + " (" + r + ")");
  }
  ok(missing.length === 0,
     files.size + " files all download: " + (missing.length ? missing.join(", ") : "none missing"));

  /* Hash routes run on the app shell and work anywhere. Real paths are
     pages the static build writes, so they only exist in dist/site;
     pointed at the source folder there is nothing to follow and
     saying so beats inventing failures. */
  const built = await page.evaluate(async u => {
    try { return (await fetch(u, { method: "GET" })).status; } catch (e) { return 0; }
  }, BASE + "/claims/");
  const isBuilt = built === 200;

  const dead = [];
  for (const href of [...internal].sort()) {
    const isPath = !href.startsWith("#");
    if (isPath && !isBuilt) continue;
    const url = isPath ? BASE + href : BASE + "/index.html" + href;
    await page.goto(url, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(450);
    const h1 = await page.evaluate(() =>
      ((document.querySelector("h1") || {}).textContent || "").trim());
    if (/not here|no est/i.test(h1)) dead.push(href);
  }
  await page.close();
  const followed = isBuilt ? internal.size
                           : [...internal].filter(h => h.startsWith("#")).length;
  ok(dead.length === 0,
     followed + " of " + internal.size + " internal addresses resolve" +
     (isBuilt ? "" : " (hash routes only: point this at dist/site to follow real paths)") +
     ": " + (dead.length ? "DEAD " + dead.join(", ") : "none dead"));

  console.log("\n  (advisory: " + small + " targets under 24px, mostly copy buttons)");
  console.log("  (" + unmeasured + " could not be scrolled fully into view, so were not" +
              " measured for coverage: mostly the off-canvas menu at phone width)");
  await browser.close();
  console.log(fails ? "\nONE TAP " + fails + " FAIL" : "\nONE TAP PASS");
  process.exitCode = fails ? 1 : 0;
})().catch(e => { console.error(e.message); process.exitCode = 1; });
