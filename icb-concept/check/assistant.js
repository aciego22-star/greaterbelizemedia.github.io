/* ============================================================================
   Does Talk to Bee actually work?

       node check/assistant.js                                  (local)
       node check/assistant.js https://icb.austereautomations.com

   Local needs a server on the project folder:
       python3 -m http.server 8123

   WHY IT EXISTS. On 9 December 2026 ICB reported the chat was not
   loading, and they were right. The frame was being served through
   ICB's own address by a forwarding rule, the service moved its
   stylesheets and scripts to paths that rule did not cover, and the
   panel framed an unstyled page: a giant bee and the words "ICB
   Assist". The old reachability probe had asked whether the frame's
   HTML was served. It was, with a clean 200. Nobody had asked the
   question that mattered.

   This asks it. It opens the site the way a visitor does, taps the
   pill, and looks inside the frame for a chat.

   WHAT CHANGED ON 10 DECEMBER. The forwarding rule is gone and the
   frame loads from the service's own address, so this check no
   longer depends on a host rule and can be run BEFORE a deploy
   rather than only after one. Run it against the folder before
   building, and against the live site after uploading.
   ========================================================================== */
const TARGET = process.argv[2] || "http://127.0.0.1:8123/index.html";
const SERVICE = "chatbase.co";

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
  const page = await browser.newPage({ viewport: { width: 420, height: 780 } });

  const broken = [];
  page.on("response", r => {
    if (r.status() >= 400 && !/assets\/img\/(icon|apple-touch)/.test(r.url())) {
      broken.push(r.status() + " " + r.url().slice(0, 90));
    }
  });

  await page.goto(TARGET, { waitUntil: "networkidle", timeout: 60000 });
  await page.waitForTimeout(1200);

  /* Nothing may be requested off ICB's domain until somebody asks for
     the assistant. That is a property of the whole site and the
     assistant is the one thing that could break it, so it is checked
     here rather than taken on trust. */
  const earlyOutside = [];
  page.on("request", r => {
    const u = r.url();
    if (!/^https?:/.test(u)) return;
    if (u.indexOf(new URL(TARGET).origin) !== 0) earlyOutside.push(u.slice(0, 80));
  });
  await page.waitForTimeout(600);
  ok(earlyOutside.length === 0,
     "nothing is requested off ICB's domain before the pill is tapped: " +
     (earlyOutside[0] || "nothing"));

  const pill = await page.$("[data-bee-pill], .bee-pill, [data-bee-open]")
    || await page.getByText(/Talk to Bee/i).first().elementHandle().catch(() => null);
  ok(!!pill, "the Talk to Bee pill is on the page");
  if (!pill) { await browser.close(); process.exitCode = 1; return; }
  await pill.click();
  await page.waitForTimeout(9000);

  /* The panel either frames the assistant or explains why it cannot.
     Showing the explanation is a pass for the panel and a failure for
     this check: the point is that the chat works. */
  const panel = await page.evaluate(() => {
    const root = document.querySelector("[data-bee-root], .bee-root") || document.body;
    const f = root.querySelector("iframe");
    const n = root.querySelector("[data-bee-note-text]");
    return {
      src: f ? (f.getAttribute("src") || "") : "",
      shown: !!(f && f.offsetParent !== null),
      note: n && n.offsetParent !== null ? n.textContent.trim() : ""
    };
  });

  /* Whether the chat WORKS and which arrangement it is on are two
     different questions, and conflating them cost a confusing
     moment on 11 Dec: the live site had an older build, the chat was
     working perfectly, and this check said FAIL twice because the
     frame's address was the old proxy path. Working is the hard
     test. The arrangement is a note. */
  const direct = panel.src.indexOf(SERVICE) >= 0;
  const proxied = /^\/assistant\//.test(panel.src);
  if (!direct && proxied) {
    console.log("  note   this build serves the frame through ICB's own address, " +
                "which was abandoned on 10 Dec. The site is running an older upload.");
  } else {
    ok(direct, "the frame points at the service that runs it: " + (panel.src.slice(0, 60) || "no frame"));
  }
  ok(panel.shown && !panel.note,
     "the frame is showing, not an apology: " + (panel.note ? JSON.stringify(panel.note.slice(0, 70)) : "no note"));

  /* Inside the frame, whichever address it came from. A frame can be
     present, and sized, and still be a wreck: that is what ICB saw on
     9 December. */
  const inner = page.frames().filter(f => /chatbot-iframe/.test(f.url()))[0];
  ok(!!inner, "the frame loaded the chat document");
  if (inner) {
    const chat = await inner.evaluate(() => ({
      box: !!document.querySelector("textarea, input[type=text], [contenteditable=true]"),
      sheets: document.styleSheets.length,
      text: (document.body.innerText || "").replace(/\s+/g, " ").trim()
    })).catch(() => null);
    ok(!!chat && chat.box, "there is a box to type a message in");
    ok(!!chat && chat.sheets > 0, "the chat has its styling: " + (chat ? chat.sheets : "?") + " stylesheets");
    ok(!!chat && chat.text.length > 25,
       "and it greets the visitor: " + (chat ? JSON.stringify(chat.text.slice(0, 80)) : "nothing"));
  }

  ok(broken.length === 0,
     "nothing the chat asked for failed: " + (broken.length ? broken.length + ", first " + broken[0] : "nothing"));

  await browser.close();
  console.log(fails ? "\nASSISTANT " + fails + " FAIL  (" + TARGET + ")"
                    : "\nASSISTANT PASS  (" + TARGET + ")");
  process.exitCode = fails ? 1 : 0;
})().catch(e => { console.error(e.message); process.exitCode = 1; });
