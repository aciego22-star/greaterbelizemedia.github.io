/* ============================================================================
   What does the careers form tell an applicant, for every answer the
   host could give it?

       node check/careers-submit.js            (serves dist/site)
       node check/careers-submit.js <folder>

   Needs a build first (node build/build-static.js). Runs entirely on
   this machine: it starts its own server on 127.0.0.1 that serves the
   built site and stands in for the host's form handler, so nothing is
   ever posted anywhere real and nobody is notified.

   WHY IT EXISTS. check/careers.js proves the honest outcome when no
   handler is listening at all. This one proves it for the answers a
   live host can actually give, which is where the first live test went
   wrong: the post landed on an ordinary page, the page answered 200,
   and the form said "Your application is with ICB." Here the stand-in
   handler is told to answer each way in turn:

     accepted, directly            -> thank you
     accepted, via a redirect that ends at the handler's own page
                                   -> thank you (see careers.js at the fetch)
     an ordinary page, 200         -> email route
     redirects that land on a page of the site (301, 302, 303, 308)
                                   -> email route
     a redirect to another host    -> email route
     404, 413, 500                 -> email route
     the connection dropped        -> email route
     files over the size limit     -> refused before sending, nothing posted
     a message too long to send    -> refused before sending, nothing posted

   It also checks what an accepted post carries: the form name, every
   field name the handler registered, and both files byte for byte, and
   that the largest application the page allows stays under the host's
   8 MB ceiling.

   WHAT IT CANNOT PROVE is how the real handler answers a real
   submission. That needs one live test after deploying; DEPLOY.md,
   "Live test, after every deploy that changes the form", has it.
   ========================================================================== */
const fs = require("fs");
const path = require("path");
const http = require("http");

const ROOT = path.join(__dirname, "..");
const SITE = path.resolve(process.argv[2] || path.join(ROOT, "dist", "site"));
const HOST_LIMIT = 8000000;      /* the host's ceiling, read as decimal */
const MiB = 1024 * 1024;

let fails = 0;
const ok = (c, m) => { console.log((c ? "  ok   " : "  FAIL ") + m); if (!c) fails++; };

function findPlaywright() {
  const tries = [process.env.ICB_PLAYWRIGHT, "playwright",
                 "/opt/node-tools/node_modules/playwright"].filter(Boolean);
  for (const t of tries) { try { return require(t); } catch (e) { /* next */ } }
  throw new Error("check/careers-submit: playwright not found. Set ICB_PLAYWRIGHT.");
}

if (!fs.existsSync(path.join(SITE, "careers", "index.html"))) {
  console.error("check/careers-submit: no built careers page in " + SITE +
                "\nRun node build/build-static.js first.");
  process.exitCode = 1;
  return;
}

/* ---- the registered field names, from the registration file --------- */
const registered = (() => {
  const html = fs.readFileSync(path.join(SITE, "__forms.html"), "utf8");
  const names = [];
  const re = /<(?:input|textarea|select)\b[^>]*\bname="([^"]+)"/gi;
  let m;
  while ((m = re.exec(html))) names.push(m[1]);
  return names;
})();

/* ---- a static server for the built site ------------------------------ */
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript",
  ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml",
  ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg",
  ".webp": "image/webp", ".woff2": "font/woff2", ".ico": "image/x-icon",
  ".pdf": "application/pdf", ".mp4": "video/mp4", ".webmanifest": "application/manifest+json",
  ".txt": "text/plain", ".xml": "application/xml" };

function fileFor(urlPath) {
  let p = decodeURIComponent(urlPath.split("?")[0]);
  let f = path.join(SITE, p);
  if (!f.startsWith(SITE)) return null;
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, "index.html");
  else if (!path.extname(f) && fs.existsSync(f + "/index.html")) f = f + "/index.html";
  return fs.existsSync(f) ? f : null;
}
function serveFile(res, urlPath, status) {
  const f = fileFor(urlPath) || path.join(SITE, "404.html");
  res.writeHead(fileFor(urlPath) ? (status || 200) : 404,
                { "Content-Type": TYPES[path.extname(f)] || "application/octet-stream" });
  fs.createReadStream(f).pipe(res);
}

/* The stand-in for the host's own confirmation. Deliberately plain and
   deliberately nothing like a page of this site, as the real one is. */
const THANKS = "<!doctype html><html><head><title>Success</title></head>" +
  "<body><h1>Thank you!</h1><p>Your form submission has been received.</p>" +
  '<a href="/">Back to our site</a></body></html>';

/* ---- a minimal multipart reader, for checking what arrived ----------- */
function parseMultipart(buf, contentType) {
  const b = /boundary=(?:"([^"]+)"|([^;]+))/i.exec(contentType || "");
  if (!b) return null;
  const boundary = Buffer.from("--" + (b[1] || b[2]));
  const parts = [];
  let start = buf.indexOf(boundary);
  while (start !== -1) {
    const next = buf.indexOf(boundary, start + boundary.length);
    if (next === -1) break;
    const chunk = buf.slice(start + boundary.length + 2, next - 2);
    const sep = chunk.indexOf("\r\n\r\n");
    if (sep !== -1) {
      const head = chunk.slice(0, sep).toString("utf8");
      const name = /name="([^"]*)"/.exec(head);
      const file = /filename="([^"]*)"/.exec(head);
      parts.push({ name: name && name[1], filename: file ? file[1] : null,
                   data: chunk.slice(sep + 4) });
    }
    start = next;
  }
  return parts;
}

let mode = "accept";
let posts = [];

const other = http.createServer((req, res) => {
  /* Another origin. Serves the site's home page with no permission for
     anyone else to read it, as an unrelated host would. */
  serveFile(res, "/");
});

const server = http.createServer((req, res) => {
  const u = req.url.split("?")[0];
  if (req.method === "POST") {
    const chunks = [];
    req.on("data", c => chunks.push(c));
    req.on("end", () => {
      const body = Buffer.concat(chunks);
      posts.push({ path: u, bytes: body.length,
                   parts: parseMultipart(body, req.headers["content-type"]) });
      if (u !== "/" && mode !== "redirect-308") {
        return serveFile(res, u);                 /* a sub-path: just the page */
      }
      switch (mode) {
        case "accept":
          res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
          return res.end(THANKS);
        case "accept-redirect":
          res.writeHead(303, { Location: "/__handler-thanks" });
          return res.end();
        case "page-200":
          return serveFile(res, "/");
        case "redirect-301": res.writeHead(301, { Location: "/" }); return res.end();
        case "redirect-302": res.writeHead(302, { Location: "/careers/" }); return res.end();
        case "redirect-303": res.writeHead(303, { Location: "/es/" }); return res.end();
        case "redirect-308":
          if (u === "/") { res.writeHead(308, { Location: "/careers/" }); return res.end(); }
          return serveFile(res, u);              /* the re-sent POST lands on a page */
        case "redirect-other":
          res.writeHead(301, { Location: "http://127.0.0.1:" + other.address().port + "/" });
          return res.end();
        case "status-404": res.writeHead(404, { "Content-Type": "text/html" }); return res.end("Not found");
        case "status-413": res.writeHead(413, { "Content-Type": "text/plain" }); return res.end("Request too large");
        case "status-500": res.writeHead(500, { "Content-Type": "text/plain" }); return res.end("Error");
        case "drop": return req.socket.destroy();
      }
    });
    return;
  }
  if (u === "/__handler-thanks") {
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    return res.end(THANKS);
  }
  serveFile(res, u);
});

/* ---- the marker the page uses to tell its own pages from the host's -- */
/* careers.js decides a response was NOT the handler's confirmation if
   it carries this. That is only sound while every page of the site
   does, so every page the build wrote is checked for it here. */
function markerCheck() {
  const src = fs.readFileSync(path.join(ROOT, "js", "views", "careers.js"), "utf8");
  const m = /var OUR_PAGE = \/(.+)\/;/.exec(src);
  ok(!!m, "careers.js still defines OUR_PAGE");
  if (!m) return;
  const re = new RegExp(m[1]);
  const pages = [];
  (function walk(d) {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const f = path.join(d, e.name);
      if (e.isDirectory()) { if (e.name !== "assets") walk(f); }
      else if (e.name.endsWith(".html") && e.name !== "__forms.html") pages.push(f);
    }
  })(SITE);
  const bare = pages.filter(f => !re.test(fs.readFileSync(f, "utf8")));
  ok(pages.length >= 57 && bare.length === 0,
     "all " + pages.length + " pages of the site carry it, the 404 included" +
     (bare.length ? ": missing in " + bare.map(f => path.relative(SITE, f)).join(", ") : ""));
  ok(!re.test(THANKS), "the stand-in confirmation does not");
}

const listen = s => new Promise(r => s.listen(0, "127.0.0.1", r));

(async () => {
  await listen(server);
  await listen(other);
  const BASE = "http://127.0.0.1:" + server.address().port;

  console.log("\nThe marker");
  markerCheck();

  const { chromium } = findPlaywright();
  const browser = await chromium.launch({
    executablePath: process.env.ICB_CHROMIUM || "/opt/pw-browsers/chromium"
  });

  const CV = Buffer.concat([Buffer.from("%PDF-1.4\n"), Buffer.alloc(40000, 7)]);
  const LETTER = Buffer.concat([Buffer.from("%PDF-1.4\n"), Buffer.alloc(20000, 9)]);

  /* One application, start to finish, and what the page ended up showing. */
  async function apply(opts) {
    mode = opts.mode || "accept";
    posts = [];
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    const crashes = [];
    page.on("pageerror", e => crashes.push(e.message));
    await page.goto(BASE + (opts.lang === "es" ? "/es/careers/" : "/careers/"),
                    { waitUntil: "networkidle", timeout: 60000 });
    await page.waitForSelector("[data-careers-form]");
    await page.fill("#cr-name", "Local Test Applicant");
    await page.fill("#cr-email", "applicant@example.com");
    await page.fill("#cr-phone", "+501 600 0000");
    await page.fill("#cr-role", "Motor claims");
    await page.fill("#cr-about", opts.about || "Line one.\nLínea dos, con acentos.");
    await page.setInputFiles("#cr-cv", { name: "cv.pdf", mimeType: "application/pdf",
                                         buffer: opts.cv || CV });
    await page.setInputFiles("#cr-letter", { name: "letter.pdf", mimeType: "application/pdf",
                                             buffer: opts.letter || LETTER });
    await page.click("[data-careers-send]");
    await page.waitForFunction(() =>
      !document.querySelector("[data-careers-done]").hidden ||
      !document.querySelector("[data-careers-fallback]").hidden ||
      !document.querySelector("[data-careers-error]").hidden,
      null, { timeout: 30000 }).catch(() => {});
    await page.waitForTimeout(150);
    const out = await page.evaluate(() => {
      const q = s => document.querySelector(s);
      return {
        done: !q("[data-careers-done]").hidden,
        fallback: !q("[data-careers-fallback]").hidden,
        formShown: !q("[data-careers-form]").closest(".careers-panel").hidden,
        error: q("[data-careers-error]").hidden ? "" : q("[data-careers-error]").textContent,
        focus: document.activeElement && document.activeElement.hasAttribute("data-careers-done") ? "done" :
               document.activeElement && document.activeElement.hasAttribute("data-careers-fallback") ? "fallback" : "",
        mailto: (q("[data-careers-mailto]") || { getAttribute: () => "" }).getAttribute("href") || "",
        help: Array.from(document.querySelectorAll('.careers-form input[type="file"]'))
                   .map(i => (i.closest(".field").querySelector(".help") || {}).textContent),
        button: q("[data-careers-send]").disabled
      };
    });
    out.posts = posts.slice();
    out.crashes = crashes;
    await page.close();
    return out;
  }

  const thankYou = (r, why) => {
    ok(r.done && !r.fallback && r.focus === "done" && !r.crashes.length,
       why + ": thank you shown, focus on it");
  };
  const emailRoute = (r, why) => {
    ok(!r.done, why + ": NOT reported as sent");
    ok(r.fallback && r.focus === "fallback" && /^mailto:icb@icbinsurance\.com\?subject=Careers&body=/.test(r.mailto),
       why + ": email route offered, addressed to ICB, answers carried over");
    ok(!r.button && !r.crashes.length, why + ": button usable again, nothing threw");
  };

  console.log("\nAccepted");
  let r = await apply({ mode: "accept" });
  thankYou(r, "accepted directly");
  const p = r.posts[0] || { parts: [] };
  ok(r.posts.length === 1 && p.path === "/", "posted once, to the site root: " + (p.path || "none"));
  const got = (p.parts || []).map(x => x.name);
  const formName = (p.parts || []).find(x => x.name === "form-name");
  ok(formName && formName.data.toString() === "careers", "carries form-name=careers");
  ok(registered.every(n => got.indexOf(n) !== -1) && got.every(n => registered.indexOf(n) !== -1),
     "carries exactly the registered fields: " + got.join(", "));
  const cv = (p.parts || []).find(x => x.name === "cv");
  const letter = (p.parts || []).find(x => x.name === "letter");
  ok(cv && cv.filename === "cv.pdf" && cv.data.equals(CV), "the CV arrives byte for byte");
  ok(letter && letter.filename === "letter.pdf" && letter.data.equals(LETTER),
     "the cover letter arrives byte for byte");
  const about = (p.parts || []).find(x => x.name === "about");
  ok(about && /Línea dos/.test(about.data.toString("utf8")), "typed text arrives intact, accents included");
  const honey = (p.parts || []).find(x => x.name === "company-website");
  ok(honey && honey.data.length === 0, "the honeypot goes empty, as a person leaves it");

  r = await apply({ mode: "accept-redirect" });
  thankYou(r, "accepted, then redirected to the handler's own page");

  console.log("\nOrdinary pages and redirects");
  emailRoute(await apply({ mode: "page-200" }), "an ordinary page answering 200");
  emailRoute(await apply({ mode: "redirect-301" }), "301 to the home page");
  emailRoute(await apply({ mode: "redirect-302" }), "302 to the careers page");
  emailRoute(await apply({ mode: "redirect-303" }), "303 to the Spanish home page");
  emailRoute(await apply({ mode: "redirect-308" }), "308, re-posted to a page");
  emailRoute(await apply({ mode: "redirect-other" }), "301 to another host");

  console.log("\nRefusals and failures");
  emailRoute(await apply({ mode: "status-404" }), "404, form not registered");
  emailRoute(await apply({ mode: "status-413" }), "413, too large for the host");
  emailRoute(await apply({ mode: "status-500" }), "500");
  emailRoute(await apply({ mode: "drop" }), "connection dropped mid-upload");

  console.log("\nSize");
  const files = n => Buffer.concat([Buffer.from("%PDF-1.4\n"), Buffer.alloc(n - 9, 1)]);
  r = await apply({ mode: "accept", cv: files(4 * MiB), letter: files(3.5 * MiB) });
  ok(!r.done && !r.fallback && r.formShown && r.posts.length === 0,
     "4 MB + 3.5 MB: refused before sending, nothing posted, form still there");
  ok(/more than 7 MB together/.test(r.error) && /address below/.test(r.error),
     "and told why, with the email address offered: \"" + r.error.slice(0, 60) + "...\"");
  ok(r.help.length === 2 && r.help.every(h => h === "PDF or Word. Up to 7 MB for both files together."),
     "the help text under both files states the combined limit");

  r = await apply({ mode: "accept", lang: "es", cv: files(4 * MiB), letter: files(3.5 * MiB) });
  ok(!r.done && r.posts.length === 0 && /suman más de 7 MB/.test(r.error) && /dirección de abajo/.test(r.error),
     "the same in Spanish: \"" + r.error.slice(0, 60) + "...\"");
  ok(r.help.every(h => h === "PDF o Word. Hasta 7 MB entre los dos archivos."),
     "Spanish help text states the combined limit");

  r = await apply({ mode: "accept", cv: files(7.5 * MiB), letter: files(10) });
  ok(!r.done && r.posts.length === 0 && /7 MB/.test(r.error), "one 7.5 MB file on its own: refused");

  /* The largest pair the page lets through, exactly at the limit. */
  r = await apply({ mode: "accept", cv: files(4 * MiB), letter: files(3 * MiB) });
  const biggest = (r.posts[0] || {}).bytes || 0;
  ok(r.done && r.posts.length === 1, "exactly 7 MB of files: allowed, and sent");
  ok(biggest > 0 && biggest < HOST_LIMIT,
     "that whole request is " + biggest.toLocaleString("en") + " bytes, under the host's " +
     HOST_LIMIT.toLocaleString("en"));
  r = await apply({ mode: "accept", cv: files(4 * MiB), letter: files(3 * MiB + 1) });
  ok(!r.done && r.posts.length === 0, "one byte over 7 MB: refused");

  r = await apply({ mode: "accept", cv: files(4 * MiB), letter: files(3 * MiB),
                    about: "x".repeat(600000) });
  ok(!r.done && r.posts.length === 0 && /too large for this form/.test(r.error),
     "7 MB of files plus a 600 KB message: refused before sending, as the whole would pass 8 MB");

  r = await apply({ mode: "status-413", cv: files(4 * MiB), letter: files(3 * MiB) });
  emailRoute(r, "allowed by the page but refused by the host anyway");

  await browser.close();
  server.close(); other.close();
  console.log(fails ? "\nCAREERS SUBMIT " + fails + " FAIL" : "\nCAREERS SUBMIT PASS");
  process.exitCode = fails ? 1 : 0;
})().catch(e => { console.error(e.stack || e.message); process.exitCode = 1; server.close(); other.close(); });
