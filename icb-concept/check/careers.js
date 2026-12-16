/* ============================================================================
   Can somebody actually apply for a job, and does ICB get it?

       node check/careers.js                                   (local)
       node check/careers.js https://icb.austereautomations.com

   Local needs a server on the project folder:
       python3 -m http.server 8123

   WHY IT EXISTS. A careers form fails in a way no other form on this
   site can. Somebody attaches their CV, presses send, reads a thank
   you, and never chases it again, because as far as they know it is
   with ICB and silence is ICB's answer. If the form was lying, the
   person who finds out is the applicant, months later, and nobody
   tells us. Every other broken thing on this site announces itself.

   So the first thing this checks is the only thing that really
   matters: that a submission the handler did NOT accept is never
   reported as sent. It drives the page with the handler absent, which
   is what a plain file server gives you and what a misconfigured
   deploy gives you, and insists on the honest outcome.

   THE SECOND THING is the split between the page and __forms.html.
   The handler registers the form from that file and keeps only the
   fields it was told about, so a field renamed on the page and not
   there is a question an applicant answered and ICB never reads. That
   failure is invisible from both ends: the page works, the email
   arrives, the answer is just missing. These two lists are compared
   here because nothing else would notice.

   THE THIRD is that the page does not name the service ICB's site
   runs on. That is why the attributes are in the other file at all,
   and an attribute put back on the form by a later edit would undo it
   quietly.

   DO NOT POINT THIS AT A LIVE DEPLOY WHERE THE FORM IS REGISTERED.
   It submits an application to prove the honest path works. Against a
   folder or a deploy with no handler that costs nothing: the post
   fails, which is the thing being checked. Against a registered form
   it is a real submission, and if notifications are already pointed at
   icb@icbinsurance.com then ICB receives a CV from "Check Applicant"
   and has to work out who sent it. It would also report a false
   failure, because a working deploy correctly shows the thank you
   where this expects the fallback.

   So it refuses anything but localhost unless ICB_ALLOW_LIVE=1 is set,
   which is there for a deploy whose form is NOT yet registered. Run it
   before building, and against a staging deploy before detection is
   switched on. After that, the page itself is the instrument: a real
   application that shows the thank you proves the handler took it.
   ========================================================================== */
const fs = require("fs");
const path = require("path");

const TARGET = process.argv[2] || "http://127.0.0.1:8123/index.html";
const ROOT = path.join(__dirname, "..");

/* Names of services this site is built on. None belongs in the page. */
const VENDORS = [/netlify/i, /chatbase/i];

let fails = 0;
const ok = (c, m) => { console.log((c ? "  ok   " : "  FAIL ") + m); if (!c) fails++; };

function findPlaywright() {
  const tries = [process.env.ICB_PLAYWRIGHT, "playwright",
                 "/opt/node-tools/node_modules/playwright"].filter(Boolean);
  for (const t of tries) { try { return require(t); } catch (e) { /* next */ } }
  throw new Error("check/careers: playwright not found. Set ICB_PLAYWRIGHT.");
}

/* The field names __forms.html registers. Read with a regex rather
   than a parser because that file is ours, is flat, and has no
   nesting worth a dependency. */
function registeredFields() {
  const html = fs.readFileSync(path.join(ROOT, "__forms.html"), "utf8");
  const form = /<form\b[\s\S]*?<\/form>/i.exec(html);
  if (!form) throw new Error("check/careers: no <form> in __forms.html");
  const names = [];
  const re = /<(?:input|textarea|select)\b[^>]*\bname="([^"]+)"/gi;
  let m;
  while ((m = re.exec(form[0]))) names.push(m[1]);
  return { names: names, html: form[0] };
}

const LOCAL = /^https?:\/\/(127\.0\.0\.1|localhost|\[::1\])(:|\/|$)/.test(TARGET);
if (!LOCAL && process.env.ICB_ALLOW_LIVE !== "1") {
  console.error(
    "check/careers: refusing to run against " + TARGET + ".\n" +
    "This check SUBMITS an application. If that host has the careers form\n" +
    "registered, the submission is real and ICB may receive it.\n" +
    "If you are certain the form is not registered there, set ICB_ALLOW_LIVE=1.");
  process.exitCode = 1;
  return;
}

(async () => {
  const reg = registeredFields();

  /* ---- the registration file itself ---------------------------------- */
  ok(/data-netlify="true"/i.test(reg.html),
     "__forms.html carries the attribute that registers the form");
  ok(/enctype="multipart\/form-data"/i.test(reg.html),
     "__forms.html accepts file uploads");
  ok(/name="form-name"\s+value="careers"/i.test(reg.html),
     "__forms.html declares the form name a submission is matched by");
  const hp = /netlify-honeypot="([^"]+)"/i.exec(reg.html);
  ok(!!hp && reg.names.indexOf(hp[1]) !== -1,
     "the honeypot it names is a field it declares: " + (hp ? hp[1] : "none"));

  const { chromium } = findPlaywright();
  const browser = await chromium.launch({
    executablePath: process.env.ICB_CHROMIUM || "/opt/pw-browsers/chromium"
  });
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const crashes = [];
  page.on("pageerror", e => crashes.push(e.message));

  const base = TARGET.replace(/\/index\.html$/, "").replace(/\/$/, "");
  await page.goto(base + "/index.html#/careers", { waitUntil: "networkidle", timeout: 60000 });
  await page.waitForTimeout(900);

  /* ---- the page is there at all -------------------------------------- */
  const shape = await page.evaluate(() => {
    const form = document.querySelector("[data-careers-form]");
    if (!form) return null;
    return {
      names: Array.from(form.querySelectorAll("input,textarea,select"))
                  .map(el => el.name).filter(Boolean),
      formName: form.getAttribute("name"),
      enctype: form.getAttribute("enctype"),
      hiddenName: (form.querySelector('input[name="form-name"]') || {}).value,
      files: Array.from(form.querySelectorAll('input[type="file"]')).map(i => i.name),
      required: Array.from(form.querySelectorAll("[required]")).map(i => i.name),
      labelled: Array.from(form.querySelectorAll("label[for]"))
                     .every(l => !!document.getElementById(l.getAttribute("for"))),
      attrs: form.getAttributeNames().join(" "),
      html: document.documentElement.outerHTML
    };
  });
  ok(!!shape, "the careers page renders a form");
  if (!shape) { await browser.close(); process.exitCode = 1; return; }

  ok(shape.formName === "careers" && shape.hiddenName === "careers",
     "the page submits under the name the handler registered");
  ok(shape.enctype === "multipart/form-data", "the page posts files, not just text");
  ok(shape.files.length === 2, "a CV and a cover letter can both be attached");
  ok(shape.required.indexOf("cv") !== -1, "the CV is required; an empty application helps nobody");
  ok(shape.labelled, "every label points at a field that exists");

  /* ---- the two lists agree ------------------------------------------- */
  const missing = shape.names.filter(n => reg.names.indexOf(n) === -1);
  const extra = reg.names.filter(n => shape.names.indexOf(n) === -1);
  ok(missing.length === 0,
     "every field on the page is registered, so every answer reaches ICB" +
     (missing.length ? ": __forms.html is missing " + missing.join(", ") : ""));
  ok(extra.length === 0,
     "__forms.html registers nothing the page does not ask" +
     (extra.length ? ": stale " + extra.join(", ") : ""));

  /* ---- the page keeps the stack to itself ----------------------------- */
  const named = VENDORS.filter(v => v.test(shape.html)).map(String);
  ok(named.length === 0,
     "the page source names no service ICB's site is built on" +
     (named.length ? ": found " + named.join(", ") : ""));

  /* ---- THE ONE THAT MATTERS ------------------------------------------ */
  /* No handler is listening here, so the post cannot succeed. Anything
     other than the honest outcome is the failure this file exists for. */
  await page.fill("#cr-name", "Check Applicant");
  await page.fill("#cr-email", "check@example.com");
  await page.setInputFiles("#cr-cv", {
    name: "cv.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4 check")
  });
  await page.click("[data-careers-send]");
  await page.waitForTimeout(1500);

  const after = await page.evaluate(() => {
    const el = s => document.querySelector(s);
    const fb = el("[data-careers-fallback]");
    return {
      claimedSent: !el("[data-careers-done]").hidden,
      offeredEmail: !fb.hidden,
      mailto: (el("[data-careers-mailto]") || { getAttribute: () => "" }).getAttribute("href"),
      focused: document.activeElement === fb
    };
  });

  ok(after.claimedSent === false,
     "an application the handler never took is NOT reported as sent");
  ok(after.offeredEmail === true,
     "the applicant is given the email route instead");
  ok(/^mailto:icb@icbinsurance\.com/.test(after.mailto || ""),
     "addressed to the address ICB asked for: " + (after.mailto || "").split("?")[0]);
  ok(/subject=Careers/.test(after.mailto || ""),
     "with the subject line ICB asked for");
  ok(/Check%20Applicant/.test(after.mailto || "") &&
     /check%40example\.com/.test(after.mailto || ""),
     "carrying what the applicant already typed, so they retype nothing");
  ok(after.focused, "and the applicant is taken to it rather than left to find it");

  ok(crashes.length === 0,
     "nothing threw: " + (crashes.length ? crashes[0] : "nothing"));

  await browser.close();
  console.log(fails ? "\nCAREERS " + fails + " FAIL  (" + TARGET + ")"
                    : "\nCAREERS PASS  (" + TARGET + ")");
  process.exitCode = fails ? 1 : 0;
})().catch(e => { console.error(e.message); process.exitCode = 1; });
