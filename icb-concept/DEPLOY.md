# Deploying the ICB concept

The site is a fully self-contained static folder. No build step, no
server, and no external requests until someone taps Talk to Bee. Any
static host can serve it.

## One build, one folder

    node build/build-static.js

writes `dist/site`. That is the website. Drag that folder onto Netlify.

### Check the assistant, before and after

    python3 -m http.server 8123        # in another terminal
    node check/assistant.js                                  # the folder
    node check/assistant.js https://icb.austereautomations.com   # the site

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
7. Save, then open the live Careers page and send yourself a test
   application with a small PDF attached. The email should arrive with
   the file on it. Open the submission in the dashboard too and check
   the CV downloads: a submission can be recorded without its file.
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

If the test application shows the email fallback instead of a thank
you, the form is not registered: detection was off when that deploy
went out. Deploy again with it on. Nothing was lost, because the
fallback is what the applicant would have been given too.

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
IT will ask about. The free tier covers 100 submissions a month and
10 MB of uploads; past that, submissions are rejected rather than
queued, which is the one case where an applicant would be told to
email instead.

**What happens if the handler does not answer.** The page never tells
anybody their application went through unless the handler accepted it.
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
live. Review happens on `icb.austereautomations.com` in the meantime.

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

## Updating the site

Re-drop a new ZIP on the same Netlify site (Deploys > drag and drop),
or connect the Git repository for automatic deploys from a branch.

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

## Launch day: two switches

### 1. The date on the launch announcement

`js/data/news.js` marks one entry `launchDay: true`:
**icb-belize-new-website-launch**, the article announcing the
redesigned site. It is dated **Monday, 23 November 2026**, in three
places in that entry: `published`, and the `iso` and `text` inside
`dated`.

That article is only true once the site is actually live on ICB's own
domain. If the cutover happens on a different day, change all three to
that day before you ship. To find them:

    grep -n "launchDay\|2026-12-21\|December 21" js/data/news.js

The flag is inert in the build. It is a marker for a person, not a
switch: an entry hidden from the preview is an entry nobody reviews.

### 2. The one that keeps the site out of Google

`index.html` carries

    <meta name="robots" content="noindex, nofollow">

and that single line is the only thing keeping the site out of Google.
It is deliberate while the concept lives on the agency subdomain, because
a speculative ICB site should not be indexed under anyone else's domain.

Delete the line when the site goes live on ICB's own domain. Nothing else
needs to change for indexing: `robots.txt` already allows crawling,
`sitemap.xml` is in place, and the icons are at the paths Google expects.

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

Set `ICB_ORIGIN` to the live host before a real deploy. It is written
into every canonical, every hreflang, the sitemap and llms.txt:

    ICB_ORIGIN=https://www.icbinsurance.com node build/build-static.js

### What the build writes

- One HTML file per route per language, content already in it.
- A canonical on every page, and `hreflang` naming the English page, the
  Spanish page and `x-default`, reciprocally. Google ignores hreflang
  that does not point back.
- `sitemap.xml` with all 36 URLs and their language pairs.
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
