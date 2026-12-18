# Deploying the ICB website

Production address: **https://www.icbinsurance.com**. Go-live: **Monday,
21 December 2026**, when ICB's IT points `www` at the Netlify site
(DNS work starts about 10:00 a.m. Belize time). Until then the site is
reviewed on `icb.austereautomations.com`. The full order of events is
under "Launch day, 21 December 2026" below, and the way back under
"Rollback".

The site is a fully self-contained static folder. No build step, no
server, and no external requests until someone taps Talk to Bee. Any
static host can serve it.

## One build, one folder

    node build/build-static.js

writes `dist/site`. That is the website. Drag that folder onto Netlify.

### Check the assistant, before and after

    python3 -m http.server 8123        # in another terminal
    node check/assistant.js                                  # the folder
    node check/assistant.js https://www.icbinsurance.com     # the live site

THE FOLDER RUN NOW STOPS SHORT OF THE CHAT, ON PURPOSE. Since mid
December the chat service only lets three sites frame Bee:
`https://www.icbinsurance.com`, `https://icbinsurance.com` and
`https://icb.austereautomations.com` (read from the frame's own
`frame-ancestors` header on 18 Dec 2026). A local server is none of
them, so on the folder run every line passes except "the frame loaded
the chat document", and the browser shows "refused to connect" inside
the panel. That is the allowlist working, not a fault. The full check
belongs on the live site. If Bee ever moves to another address, that
address has to be added to the list in the chat service's settings
first, or the panel will be empty there.

Thirty seconds. It opens the site the way a visitor does, taps the
pill, and looks inside the frame for a working chat.

Run it before building and again after uploading. Until 10 December
2026 only the second was possible, because the assistant depended on a
forwarding rule that only the host acted on.

Why it exists: on 9 December ICB reported the chat was not loading. It
was being served through ICB's own address, the service moved its
stylesheets and scripts to paths the forwarding rule did not cover, and
the panel framed an unstyled page. The old probe had asked whether the
frame's HTML was served. It was, with a clean 200. Nobody had asked
whether the chat worked.

### Claim forms

The nine PDFs in `assets/forms` are ICB's own files and are dropped in
as they arrive. They are English only: ICB confirmed that on 2 December
2026, after asking for Spanish versions in November and then
withdrawing the request. Nine Spanish PDFs and the script that made
them are in git at 1964f9d if that ever changes.

There used to be a second build, `dist/no-bee`, so ICB could be shown
the site with and without the assistant. That choice was made: the
assistant stays, and the site now has a page explaining it, so a build
with the assistant stripped out would ship a page about something that
is not there. `build-variants.js` is gone and `build-static.js` copies
what ships for itself.

Do NOT use Netlify's deploy history to show an older version. Rolling
back to an older deploy rolls back everything else with it, so the
client would be looking at two different sites and drawing conclusions
about the wrong difference. And on a deploy page in the Netlify
dashboard, "Open production deploy" opens whatever is live now, not the
deploy you are looking at; the "Permalink" link is the one that opens
that specific build.

## Talk to Bee

**This section names the service. Do not send this file to ICB.**

The assistant is a third-party service and the frame is loaded from
their own address:

    https://www.chatbase.co/chatbot-iframe/goJ6R0Hw-bYT3iEd4kaKE

Nothing to set up. No forwarding rule, no dashboard step, no
environment variable, nothing to remember on a redeploy. Upload the
folder and the assistant works.

### Why it is not hidden any more

It was, for three weeks, and that is what broke it.

Until 18 November the site loaded the frame from the service, which put
their name in the JavaScript on every page and in a comment in
index.html that the prerender copied into all seventy-two of them. ICB
read it there. The build now strips every comment out of what it ships,
which was the right fix and stays. The frame was also moved behind a
path on ICB's own site, with the host forwarding it, which was the
wrong one.

On 9 December the service moved its stylesheets and scripts to
root-absolute paths under `/__cb/`. Served from ICB's address, those
paths pointed at ICB's site. All 62 of them 404'd, the frame's HTML
still answered 200, and ICB opened a chat that was a giant bee on an
unstyled page.

Forwarding the new prefix fixed it the same day. The arrangement was
dropped the next day anyway, because the prefix was only one of the
ways it could break. The service supports three ways to embed: a plain
iframe at their address, their widget script, and a custom domain. The
forwarding trick was a fourth that nobody promised to keep working, and
a new root path, a framing header, an Origin check or a cookie that did
not survive the rewrite would each have done it again, without warning.

Albert's decision, 10 December: an assistant that stays up matters more
to ICB than a name in the page source, particularly as ICB had already
seen the name.

### If the name has to come out again

Do not reinstate the forwarding rule. The supported answer is the
service's own custom domain feature: a subdomain of icbinsurance.com,
say `assist.icbinsurance.com`, pointed at them with a CNAME record from
their dashboard.

That gives both things at once. The whole origin becomes theirs, so any
path they invent next year resolves, and the visitor sees only ICB's
domain. It needs a DNS record from ICB's IT and up to a few hours to
propagate, and whether the feature is on the current plan is visible in
the dashboard under Settings, Custom domains.

### What is and is not visible

A visitor who opens the network tab sees the service's address. That
was true even with the forwarding rule, because the application inside
the frame talks to its own servers whatever the frame's own URL says.
What changed is that the address is now in the page source as well.

Two things the deployed host must allow, and every ordinary static host
does by default:

- a frame to the service. A Content-Security-Policy with a `frame-src`
  directive would need their host added to it.
- microphone permission to reach the frame, which is what
  `allow="microphone"` on the iframe requests. A Permissions-Policy
  header of `microphone=()` would switch the assistant's dictation
  button off.

Where the connection cannot be made the panel says so and offers ICB's
contact page, rather than showing an empty frame.

## Netlify (drag and drop)

1. Go to https://app.netlify.com/drop (log in first).
2. Drag the ZIP (or the unzipped folder) onto the drop zone.
   The ZIP must contain `index.html` at its top level, which the
   provided `icb-concept-netlify.zip` does.
3. Netlify publishes it at a random `*.netlify.app` URL immediately.
   Open it and confirm the homepage loads.

## The careers form: one setting, once

The Careers page takes a CV and a cover letter and hands them to
Netlify's own form handler. The handler is free, it is part of the
hosting, and it needs no code. It does need to be told where to send
what it receives, and until it is told, applications sit in the Netlify
dashboard instead of arriving at ICB.

ORDER MATTERS. The handler reads a deploy's HTML as that deploy is
published, so it only ever sees a form that was already there. Turning
detection on does not reach back into deploys that have already
happened. Turn it on first, deploy second. The other way round and the
form is not registered, and the fix is to deploy again.

1. In Netlify, open the site, then **Forms**, and press **Enable form
   detection**. Do this before the deploy, not after.
2. Deploy the ZIP that contains the Careers page.
3. Back in **Forms**, a form named `careers` is now listed. If it is
   not, either detection was switched on after that deploy or the
   deploy did not contain the page. Deploy again and look again.
4. Open it, then **Settings and usage**, then **Form notifications**.
5. **Add notification**, **Email notification**.
6. Send it to `icb@icbinsurance.com`. In the subject line put
   `Careers`, which is the word ICB asked applicants to use, so these
   sort the same way whichever route they came by.
7. Save, then run the live test below.
8. ICB'S ADDRESS NEEDS CONFIRMING, AND ONLY ICB CAN DO IT. An address
   that is not on the hosting account's team is not trusted on sight.
   The host emails it asking whether it wants these notifications, and
   the notification sits at "waiting to confirm" until somebody there
   opens that mail and chooses Confirm. Nothing is sent to them before
   that.

   So the last step of this is not yours. Ask ICB to look for it, and
   to check their junk folder, because it arrives at a corporate
   mailbox from a sender they have never heard from.

   Submissions are still recorded while it is pending, so nothing is
   lost. But a careers page collecting CVs that nobody is told about
   is the same silent failure as a form that posts into thin air. Keep
   a confirmed address of your own on the notification as well until
   ICB's goes green, so somebody is watching in the meantime.

### Live test, after every deploy that changes the form

Nothing on this machine can stand in for the real handler, so this is
the one check that has to be done by hand, on the live site, once the
production ZIP is up.

1. Point the notification at an address of your own for the test (or
   keep yours on it alongside ICB's), so ICB is not sent a fake CV.
2. Open https://www.icbinsurance.com/careers and send an application
   with your own name and a small real PDF as the CV.
3. The page should say **"Your application is with ICB."** Note which
   panel appeared.
4. In Netlify, **Forms > careers**: the count should have gone up by
   one, and the CV should download from the submission. Check the
   spam list too; a test is the likeliest thing of all to be flagged.
5. Read the two results together:
   - Thank you shown, count up: working. Done.
   - Email route shown, count NOT up: the form is not registered.
     Detection was off when that deploy went out; deploy again with it
     on. Nothing was lost, because the applicant was told to email.
   - **Email route shown, count UP: tell the developer the same day.**
     The handler took it, but the page did not recognise the handler's
     answer as a confirmation (see "How the page decides" below).
     Applicants would be told to email something ICB already has,
     which is honest but means duplicates. Optional but useful: in the
     browser's developer tools, Network tab, the POST to `/` shows the
     status and the response the page saw; a screenshot of that is
     all that is needed to fix it.
   - Thank you shown, count NOT up: should be impossible now; stop and
     report it.
6. Point the notification back at `icb@icbinsurance.com` (step 6 above)
   if you changed it.

### How the page decides an application went through

The first live test, on 15 December 2026, showed an applicant "Your
application is with ICB" for a post the handler never saw: it went to
`/careers`, the CDN answered with the page itself and a 200, and the
page took the 200 at its word. The post now goes to `/`, and since 18
December the page also reads the answer rather than just its status.
It shows the thank you only when all three hold:

1. the status is 2xx;
2. the answer came from the site's own address, not another host
   reached by a redirect;
3. the answer is not one of the site's own pages. Every page the build
   writes loads `/js/router.js` and `/css/site.css`; the handler's own
   confirmation is a small page of the host's that loads neither.

So an ordinary page answering 200, a redirect that lands back on the
site (the browser quietly turns a redirected POST into a GET, which
drops the application), a redirect to another host, a 404, a 413, a
500 and a dropped connection all give the email route. A redirect that
ends at the handler's own confirmation still counts as success, because
the host's documentation says a submitter is "redirected" to that page
without saying how, and refusing it could turn every real application
into a false failure. The live test above is what settles that.

`check/careers-submit.js` drives every one of those answers against a
local stand-in for the handler, plus the size limits below:

    node build/build-static.js && node check/careers-submit.js

### Size limit

The host refuses a form request over 8 MB, and that is the whole
request: both files, the typed answers and the wrapping round each.
The page promises applicants **7 MB for the two files together**, in
both languages, and checks it before anything is sent, so nobody waits
through an upload that was always going to fail. It counts in binary
megabytes, which keeps the promise true on Windows and on a Mac alike;
the largest application it allows comes to about 7.34 million bytes,
comfortably under the ceiling. A second check on the estimated size of
the whole post catches the one case the first cannot, a very long
message on top of 7 MB of files. Either way the applicant is told why
and pointed at ICB's address below the form, which takes files of any
size their own email allows.

The host also gives an upload 30 seconds. A 7 MB pair needs a
connection of about 2 Mbit/s upload to make it; on a slower one the
host gives up, the page shows the email route, and the applicant is
told plainly. Nothing claims success that did not happen.

Two things worth knowing before this goes to ICB.

**A flagged application is a silent one.** Every submission is run
through the host's spam filtering, and one it flags produces no
notification email at all. There is no setting to turn that off. The
submission is still kept and still listed under the form, just set
apart from the rest, so nothing is destroyed; but nobody is told it
arrived, and ICB's first sign of it would be the applicant asking why
they never heard back.

This is the one hole the page cannot cover. The page's promise is that
it never says an application was sent unless the handler confirmed it
took one, and that holds here: the handler did take it. Accepted and
read are not the same thing.

So somebody has to look at the form in the dashboard now and then, the
spam list included, rather than trusting the inbox to be complete.
Worth saying plainly to ICB when the page is handed over, because it
is theirs to own once the notifications point at them. A test
application sent to prove the form works is the most likely thing of
all to be flagged, having made-up details and a placeholder file, so
do not read one flagged test as the form being broken.

**Where the files sit.** An uploaded CV is stored by the host, and the
email ICB receives links to it. So the host holds applicants' CVs and
their contact details, not just ICB. That is ordinary for a careers
form and it is how every hosted form works, but it is ICB's decision
to make rather than ours to assume, and it is the sort of thing their
IT will ask about. The free tier was documented as 100 submissions a month and
10 MB of uploads; past that, submissions are rejected rather than
queued, which is the one case where an applicant would be told to
email instead. CHECK THE ACCOUNT'S CURRENT ALLOWANCE BEFORE LAUNCH:
at 10 MB a month, two applications with large CVs would use it up, and
on a credit-based plan a site that runs out of credits is paused.

**What happens if the handler does not answer.** The page never tells
anybody their application went through unless the handler accepted it
(see "How the page decides" above).
If the upload fails for any reason, including this setting never being
made, the applicant is told plainly and handed an email addressed to
`icb@icbinsurance.com` with the subject line `Careers` and their own
answers already written into it, and asked to attach the two files.
Nothing is silently lost. That fallback is also what serves anyone
whose browser blocks the upload.

The page carries ICB's own instruction in plain text underneath the
form as well, so somebody who would rather just write an email can.

## Pointing a domain at it

The site is built for `www.icbinsurance.com`, which is where it goes
live on 21 December 2026. Review happens on `icb.austereautomations.com`
until then; from the production deploy on, that address answers with a
permanent redirect to the same page on www (see "Launch day" below).

ICB's DNS stays where it is. Only the `www` record changes, to a CNAME
for the site's `*.netlify.app` hostname. The nameservers, the mail
records (MX, SPF, DKIM, DMARC), the verification TXT records and every
other subdomain are not touched. The bare domain is not pointed at
Netlify; whether it keeps forwarding to `www` once the domain is
disconnected from the old site is a question for the old host's
support, in OPEN-QUESTIONS.md.

Netlify first, DNS second. Netlify has to be told to answer for a
hostname before it can route that Host header or get a certificate for
it, so changing DNS first gives visitors a certificate warning or a
Netlify "not found" page instead of the site.

1. In Netlify: Site configuration > Domain management > Add a domain.
2. At the DNS provider for the domain, point the `www` record at the
   site:
   - Type: CNAME
   - Name/host: `www`
   - Value/target: the site's own `*.netlify.app` hostname
3. Wait for DNS (usually minutes), then let Netlify issue the HTTPS
   certificate, which is automatic.

Two things to get right on the live domain:

- **The bare domain cannot be a CNAME.** DNS does not allow one at the
  apex. Either set the apex with an ALIAS/ANAME record if the provider
  supports it, or Netlify's A record, or leave the apex alone and serve
  only `www`.
- **Do not move the nameservers without carrying the mail records.**
  MX, SPF, DKIM and DMARC live on that domain. Changing only the `www`
  record at the existing provider cannot break email; switching
  nameservers to Netlify DNS without copying those records will.

Record every existing record before changing anything, and lower the
TTL a day ahead so a rollback takes minutes rather than hours.

## Launch day, 21 December 2026

In this order. "Netlify first, DNS second" (above) is the reason for it.

Before Monday:

- In Netlify, `www.icbinsurance.com` is added to the site's domains,
  so Netlify is ready to answer for it and issue its certificate the
  moment DNS points there.
- Forms detection is on (it is; the review deploys registered the
  `careers` form).
- The account's Forms allowance and credits are checked (see "Where the
  files sit").
- The chat service already lets www frame Bee (checked 18 Dec 2026).
- ICB's IT have written down every existing DNS record and lowered the
  TTL on `www`, so a rollback of the DNS change takes minutes.

Monday, from about 10:00 a.m. Belize time:

1. ICB's IT change the `www` record to a CNAME for the site's
   `*.netlify.app` hostname. Nothing else in the zone changes.
2. Wait until https://www.icbinsurance.com shows the new site with a
   padlock (a valid certificate) on more than one network, a phone on
   mobile data included. At this point www is serving the review build,
   which still has its noindex: harmless for an hour.
3. Only then, Netlify > Deploys, drag the production ZIP
   (`icb-concept-netlify-PRODUCTION.zip`) onto the deploy area. Not the
   review ZIP (`icb-concept-netlify-REVIEW.zip`), which is the rollback
   copy. This one deploy
   switches on indexing and the review subdomain redirect together.
4. Checks, straight after:
   - https://www.icbinsurance.com/ and /es/ load; the page source has no
     robots noindex.
   - https://icb.austereautomations.com/claims?x=1 lands on
     https://www.icbinsurance.com/claims?x=1.
   - An old address: https://www.icbinsurance.com/products lands on
     /insurance, /home on /.
   - Talk to Bee opens and answers on www.
   - The careers live test above.
   - /careers: does the address bar stay at `/careers` or become
     `/careers/`? The canonicals use the form without the slash (the
     Spanish home is `/es/`). If Netlify adds the slash, tell the
     developer before anything is changed: it is a site-wide URL
     decision, not a quick fix.
   - The ANA quote opens on /insurance/mexican/quote.
5. Optional, if ICB has Google Search Console: add the www property and
   submit https://www.icbinsurance.com/sitemap.xml.

## Rollback

The site can go back to any earlier deploy in about a minute, without
touching DNS.

1. Netlify > the site > **Deploys**.
2. Find the deploy to return to. The review build that was live before
   launch is the last one published before 21 December (uploaded 16
   December 2026).
3. Open it and press **Publish deploy**. It is live at once, on every
   domain the site answers for.

What that undoes: the production deploy's changes all go together, so
the site returns to noindex, the review subdomain stops redirecting,
and the Careers page returns to its earlier wording and checks. The
`careers` form stays registered (the earlier deploy carried it too) and
its submissions are kept. To go forward again, publish the production
deploy the same way; nothing has to be re-uploaded.

If the problem is the DNS change rather than the site, ICB's IT put
the `www` record back to the value they wrote down. With the TTL
lowered beforehand, that takes effect within minutes.

Copies kept outside Netlify: the review build's source is commit
`5aa124d` on branch `claude/icb-website-redesign-t75bf5`, tagged
`pre-launch-backup-2026-12-18` in the working copy, and its exact ZIP
(SHA-256 `29b71e63...aca52`) was kept alongside the production ZIP.

## Updating the site

Re-drop a new ZIP on the same Netlify site (Deploys > drag and drop).
The site is not connected to the Git repository, and pushing to the
repository deploys nothing.

## What is in the ZIP

Only what `SHIP` in `build/build-static.js` lists: the 56 pages and the
404, `css`, `js`, `assets`, the favicon and manifest, `robots.txt`,
`sitemap.xml`, `llms.txt`, `_redirects` and `__forms.html`. The
documentation, `check/`, `build/` and any local backups are not in it, and the build strips developer comments from the
code it ships.

## Notes

- Routes are real paths (`/claims`, `/es/locations`), each one a
  directory with its own `index.html`, so Netlify serves them with no
  redirect rules at all. The old hash form still works and rewrites
  itself to the real path on arrival.
- `404.html` is served automatically by Netlify for an address that does
  not exist. It is the site's own not-found page, prerendered with the
  header, the navigation and a way home.
- The site also runs when `index.html` is opened directly from disk,
  which is handy as an offline backup during a live client meeting.
- `node build/build-single.js` produces `dist/icb-concept.html`, a
  one-file version of the whole site for preview surfaces that need a
  single document.

## Launch day: three switches

All three are already set in the production build of 18 December 2026.
They are listed so that anyone rebuilding knows what they are.

### 1. The date on the launch announcement

`js/data/news.js` marks one entry `launchDay: true`:
**icb-belize-new-website-launch**, the article announcing the
redesigned site. It is dated **Monday, 21 December 2026**, in three
places in that entry: `published`, and the `iso` and `text` inside
`dated`. Checked against the build on 18 December 2026: the article
reads "Monday, December 21, 2026" and "Lunes 21 de diciembre de 2026".

That article is only true once the site is actually live on ICB's own
domain. If the cutover happens on a different day, change all three to
that day before you ship. To find them:

    grep -n "launchDay\|2026-12-21\|December 21" js/data/news.js

The flag is inert in the build. It is a marker for a person, not a
switch: an entry hidden from the preview is an entry nobody reviews.

### 2. The one that kept the site out of Google: REMOVED

Through the review period `index.html` carried a robots meta tag set to
`noindex, nofollow`, which kept every page out of Google. It was removed
for the production build of 18 December 2026, so all 56 pages (28
English, 28 Spanish) are indexable from the moment that build is live.

Three files keep a noindex on purpose, each in its own markup: the 404
page (the build adds it), `__forms.html` (the form registration file)
and `assets/ana/quote.html` (the frame for ANA's quote tool). Nothing
else limits indexing: there is no `_headers` file, no `X-Robots-Tag`,
`robots.txt` allows every crawler and names the sitemap on www, and the
sitemap lists exactly the 56 pages.

DO NOT DEPLOY THE PRODUCTION BUILD ANYWHERE BUT THE LIVE SITE. Without
the tag, any host serving it is serving pages that tell Google they
are www.icbinsurance.com. To make a review copy for some other host,
put the tag back in `index.html` and rebuild.

**This line is also why ICB's icon is not in search results.** Google
only shows a favicon for a page it has indexed, so the question "why
isn't our icon showing" has this one answer and no other. The icon set
itself is complete and correct, checked 10 December 2026:

    /favicon.ico                   48x48, square
    /assets/img/icon-48.png        48x48
    /assets/img/icon-96.png        96x96
    /assets/img/icon-192.png       192x192
    /assets/img/apple-touch-icon.png  180x180
    site.webmanifest               48, 96, 144, 192, 512

Every one is square and a multiple of 48, which is what Google asks
for, all are declared in the head of every page as root-absolute paths
rather than relative ones, so they resolve from `/es/insurance/motor`
as readily as from `/`, and nothing in `robots.txt` blocks them. Google
reads the home page for a site's icon and may take a few crawls to pick
it up after launch.

### 3. The review subdomain redirect

The first rule in `_redirects`:

    https://icb.austereautomations.com/*   https://www.icbinsurance.com/:splat   301!

sends every address on the review subdomain to the same path on www,
permanently. The path comes along through `:splat`, the host keeps the
query string, and the browser keeps any `#fragment`. The `!` makes it
apply even though a real file exists at every path. It cannot loop:
it only fires for the review host, and the target is a different host.
The old site's paths below it still apply on www, so an old address on
the review host takes two hops, which is fine.

It is live the moment a ZIP containing it is deployed. That is why the
production ZIP goes up only after www is answering with a valid
certificate: deployed earlier, it would send review visitors to the old
site. No other domain is redirected (not the `netlify.app` address, not
the bare domain) without ICB's approval.

### The host name in the build

The host itself needs no edit. It is set in one place, at the top of
`build/build-static.js`, and the build writes it into every canonical,
every hreflang pair, the social URLs, every structured-data identity,
the generated `sitemap.xml`, the `Sitemap:` line in `robots.txt` and
`llms.txt`. Verified by building against a different host and grepping
the output for the old one.

## Replacing a site that is already indexed

This is a rebuild of a live website, not a new one, and that adds one
job that has nothing to do with the code.

ICB's existing pages are in Google and have links pointing at them from
elsewhere. The rebuild uses its own routes. Any old URL with no new
equivalent will answer 404 after the cutover, and the ranking and the
inbound links that URL had go with it. Google does not transfer them on
its own.

So before go-live, each old URL needs a 301 to its nearest new page, in
a `_redirects` file at the root of the deployed folder. The build ships
that file if it finds one at the root of the source; it is absent until
there is something to put in it. Netlify's own format, one rule a line,
old path first:

    /old-page-name   /insurance/motor   301!

Getting the list of old URLs, best source first:

1. Search Console, Indexing > Pages > export. Best because it also says
   which pages earn traffic, so the ones that matter get attention
   first.
2. The live site's own `sitemap.xml`.
3. The CMS page list.

Set the primary domain in Netlify and it redirects the other hostname
for you, so `www` versus bare needs no rule of its own. Pick whichever
one Google already has indexed and keep it.

Go live early in the week. A cutover on a Friday afternoon is a problem
nobody notices until Monday.

## Icons and the favicon

The favicon only appears in Google results when the home page is indexed
and both the page and the icon are crawlable. The site ships:

- `favicon.ico` at the root, carrying 16, 32 and 48px. Browsers and
  crawlers probe this path directly, regardless of markup.
- `assets/img/icon-{48,96,144,192,512}.png`, squares in multiples of
  48px, which is the shape Google asks for.
- `assets/img/apple-touch-icon.png` at 180px for iOS home screens.
- `site.webmanifest` listing the PNG set for Android.

All four root files are listed in `SHIP` in `build/build-static.js`.
A root file that is not in that list does not get deployed, and a
favicon one directory down may as well not exist.

## The deployable folder is now dist/site

    node build/build-static.js

`dist/site` is what goes on Netlify. Drag that folder, not the source
directory.

It is the same site, written out as real files. Each route becomes its
own directory with its own `index.html`, in both languages:

    dist/site/index.html                   /
    dist/site/insurance/motor/index.html   /insurance/motor
    dist/site/es/claims/index.html         /es/claims

This exists because a fragment is not a URL. Everything after a `#` is
stripped before the request leaves the browser, so seventeen routes in
two languages all arrived at a crawler as the homepage, and a crawler
that does not run JavaScript saw sixty words of the entire site.
Afterwards each page carries four hundred to nine hundred words of its
own, before a single script runs.

Google does run JavaScript, late and on a budget. The engines this site
is being pointed at mostly do not: GPTBot, ClaudeBot, PerplexityBot and
the rest fetch HTML and read what is there. Structured data in a page
that has to execute first is structured data they never see.

The build needs Playwright, because rendering an app into HTML takes a
browser. It is deliberately not a dependency of this project, which
ships no `node_modules`; it is looked up wherever it is installed:

    npm install -g playwright

The live host is the default, so a plain build is a production build.
`ICB_ORIGIN` overrides it, for a staging host only. It is written into
every canonical, every hreflang, the sitemap and llms.txt:

    ICB_ORIGIN=https://www.icbinsurance.com node build/build-static.js

### What the build writes

- One HTML file per route per language, content already in it.
- A canonical on every page, and `hreflang` naming the English page, the
  Spanish page and `x-default`, reciprocally. Google ignores hreflang
  that does not point back.
- `sitemap.xml` with all 56 URLs and their language pairs.
- JSON-LD on every page: the organisation, the website, the page, its
  breadcrumbs, the twenty-one branches as entities with their addresses,
  phones, emails and hours, and each insurance product as a service.
- `llms.txt`, a plain-text summary of the company, its products and its
  branch network, generated from the same data as the site.

No geo coordinates are published. The map positions in the data are
projected town points, fine for placing a dot and nowhere near good
enough to publish as a branch location. If ICB supplies real coordinates
they belong in the location records and the structured data will carry
them.

### The other build

`build/build-single.js` writes `dist/icb-concept.html`, one file with
everything inlined. That is the preview artifact, and the only build
that works from a `file://` URL or from a host that serves it at some
path of its own, because there is no server there to resolve `/claims`
against. The router notices and keeps hash routing in both cases: a
path it does not recognise is read as the homepage, not as a missing
page.

### Old links still work

`/#/insurance/motor` and the like are understood and still land on the
right page. Anything already sent to the client keeps working.
