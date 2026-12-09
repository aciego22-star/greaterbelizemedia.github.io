# Deploying the ICB concept

The site is a fully self-contained static folder. No build step, no
server, and no external requests until someone taps Talk to Bee. Any
static host can serve it.

## One build, one folder

    node build/build-static.js

writes `dist/site`. That is the website. Drag that folder onto Netlify.

### After every deploy, check the assistant

    node check/assistant.js

Thirty seconds, and it is the one thing that cannot be checked before
deploying, because Talk to Bee works through a forwarding rule in
`_redirects` and only the host acts on that file.

On 9 December 2026 the supplier moved their stylesheets and scripts to
a new path prefix. The frame is served from ICB's own address, so
those paths pointed at ICB's site, 62 of them 404'd, and the chat
rendered as an unstyled page. ICB noticed before we did. This check
asks the only question worth asking, does the chat work, and if it
fails it names the path prefix that needs forwarding.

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

**This section names the supplier. Do not send this file to ICB.** The
whole point of what follows is that they do not learn it from us.

The assistant is a third-party service. Until 18 Nov 2026 the site
loaded its frame straight from the supplier, which put the supplier's
name and URL in the JavaScript on every page, and in a comment in
index.html that the prerender copied into all seventy-two of them. ICB
read it there. The build now strips every comment out of what it ships
(see `build/strip-comments.js`) and the page asks this site for the
frame instead:

    /assistant/chatbot-iframe/goJ6R0Hw-bYT3iEd4kaKE

### Nothing to set up

The forwarding rule ships with the site, one line in `_redirects`:

    /assistant/*   https://www.chatbase.co/:splat   200

Upload the folder and the assistant works. There is no dashboard step,
no environment variable and nothing to remember on a redeploy.

A 200 is a rewrite rather than a redirect: the browser is never told
where the content came from and the address bar does not change. A 301
would send the visitor to the supplier and defeat the exercise.

**Why `_redirects` is a safe place for the address.** Because it is not
served. Netlify's own documentation does not say either way, so it was
measured on the deployed site rather than assumed, on 18 Nov 2026
against icb.austereautomations.com:

    /_redirects     404     the site's own not-found page
    /netlify.toml   404
    /robots.txt     200     a real file in the same folder

The last line is the control: files in the published folder are served,
and these two are not, because the host consumes them at deploy time.
This is observed behaviour rather than a documented guarantee, so it is
worth re-running those three requests if the site ever moves to another
host.

**If the line is ever lost**, `/assistant/*` becomes a 404, the probe in
`js/assistant.js` reads that status, and the panel reports the assistant
unavailable and offers ICB's contact page rather than framing a
not-found page. Verified.

**One caveat about handover.** The line is in the deployable folder, so
whoever operates the site can read it. That is unavoidable for anyone
running the deployment, and it is a different thing from the public
being able to read it. If the site is ever handed to ICB's own IT to
deploy, they will see the supplier there.

### What this does and does not hide

It keeps the supplier out of everything ICB receives: the source of
every page, the JavaScript, the stylesheet, the ZIP. That is what was
asked for and it is achieved.

It does not make the embed anonymous to someone who opens the network
tab and looks. The frame's own document is forwarded through this site,
but the application inside it talks to its own servers afterwards, and
those calls are the supplier's own addresses. No arrangement short of
rebuilding the assistant changes that. Worth saying plainly rather than
letting anyone believe the embed is untraceable.

Two things the deployed host must allow, and every ordinary static host
does by default:

- a frame to the supplier. A Content-Security-Policy with a `frame-src`
  directive would need their host added to it.
- microphone permission to reach the frame, which is what
  `allow="microphone"` on the iframe requests. A Permissions-Policy
  header of `microphone=()` would switch the assistant's dictation
  button off.

Where the connection cannot be made the panel says so and offers the
assistant in a new tab, rather than showing an empty frame. That is what
happens in the single-file preview, whose sandbox refuses every outside
request; it is not a fault in the build and it does not happen on a real
host.

## Netlify (drag and drop)

1. Go to https://app.netlify.com/drop (log in first).
2. Drag the ZIP (or the unzipped folder) onto the drop zone.
   The ZIP must contain `index.html` at its top level, which the
   provided `icb-concept-netlify.zip` does.
3. Netlify publishes it at a random `*.netlify.app` URL immediately.
   Open it and confirm the homepage loads.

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

    grep -n "launchDay\|2026-11-23\|November 23" js/data/news.js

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
