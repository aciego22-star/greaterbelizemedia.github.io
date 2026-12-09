/* ============================================================================
   Is Talk to Bee actually working on the deployed site?

   RUN THIS AFTER EVERY DEPLOY. It is the one check that cannot be run
   against the source tree, because the thing it tests lives in
   _redirects, which only the host acts on.

       node check/assistant.js                     (the review site)
       node check/assistant.js https://www.icbinsurance.com

   WHY IT EXISTS. On 9 December 2026 ICB reported the chat was not
   loading. The supplier had moved their stylesheets and scripts to
   root-absolute paths under a new prefix. The frame is served from
   ICB's own address, so those paths pointed at ICB's site, which does
   not have them: 62 requests 404'd, the HTML still came back 200, and
   the panel framed an unstyled page showing a giant bee and the words
   "ICB Assist". Nothing in this repository caused it and nothing in
   it could have stopped the supplier moving their own paths.

   What could have been stopped is ICB finding out before we did. The
   old reachability probe asked whether the frame's HTML was served.
   This asks the only question that matters: does the chat work.

   Two things changed that day. _redirects forwards the new prefix,
   and js/assistant.js checks that the frame's assets resolve before
   it shows the frame, so the next time the supplier moves something
   the visitor gets ICB's contact details instead of the wreckage.
   This check is the third: it notices.
   ========================================================================== */
const SITE = (process.argv[2] || "https://icb.austereautomations.com").replace(/\/$/, "");
const FRAME = SITE + "/assistant/chatbot-iframe/goJ6R0Hw-bYT3iEd4kaKE";

let fails = 0;
const ok = (c, m) => { console.log((c ? "  ok   " : "  FAIL ") + m); if (!c) fails++; };

function findPlaywright() {
  const tries = [process.env.ICB_PLAYWRIGHT, "playwright",
                 "/opt/node-tools/node_modules/playwright"].filter(Boolean);
  for (const t of tries) { try { return require(t); } catch (e) { /* next */ } }
  throw new Error("check/assistant: playwright not found. Set ICB_PLAYWRIGHT.");
}

(async () => {
  const { chromium } = findPlaywright();
  const browser = await chromium.launch({
    executablePath: process.env.ICB_CHROMIUM || "/opt/pw-browsers/chromium"
  });
  const page = await browser.newPage({ viewport: { width: 420, height: 760 } });

  /* Every request the frame makes, by prefix, so a failure names the
     prefix that needs forwarding rather than listing 62 URLs. */
  const bad = new Map();
  const note = u => {
    let k = u;
    try { const x = new URL(u); k = x.origin + "/" + (x.pathname.split("/")[1] || ""); } catch (e) { /* as-is */ }
    bad.set(k, (bad.get(k) || 0) + 1);
  };
  page.on("response", r => { if (r.status() >= 400) note(r.url()); });
  page.on("requestfailed", r => note(r.url()));

  const res = await page.goto(FRAME, { waitUntil: "networkidle", timeout: 60000 })
    .catch(() => null);
  await page.waitForTimeout(6000);

  ok(!!res && res.status() === 200,
     "the frame is served from ICB's own address: " + (res ? res.status() : "no response"));

  /* The symptom nobody saw coming: HTML fine, everything it needs
     missing. A prefix listed here is one _redirects has to forward. */
  const prefixes = [...bad.entries()].sort((a, b) => b[1] - a[1]);
  ok(prefixes.length === 0,
     "everything the chat asks for is served: " +
     (prefixes.length ? prefixes.map(([k, n]) => n + "x " + k).join(", ") : "nothing failed"));

  /* And it is a chat, not a page about one. */
  const state = await page.evaluate(() => ({
    text: (document.body.innerText || "").replace(/\s+/g, " ").trim().slice(0, 200),
    box: !!document.querySelector("textarea, input[type=text], [contenteditable=true]"),
    styled: [...document.styleSheets].length
  }));
  ok(state.box, "there is a message box to type in");
  ok(state.styled > 0, "the page has its stylesheets: " + state.styled);
  ok(state.text.length > 20, "and it says something: " + JSON.stringify(state.text.slice(0, 90)));

  await browser.close();
  console.log(fails ? "\nASSISTANT " + fails + " FAIL  (" + SITE + ")"
                    : "\nASSISTANT PASS  (" + SITE + ")");
  process.exitCode = fails ? 1 : 0;
})().catch(e => { console.error(e.message); process.exitCode = 1; });
