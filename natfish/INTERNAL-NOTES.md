# NATFISH website internal notes

**Internal only. Not linked from any page and not to be shared with the client.**

Nine-page site, V2. No canonical or Open Graph URL is set anywhere, so nothing ties the site to a
preview domain until a real one is approved.

---

## 1. What changed in V2

The client accepted the V1 concept and supplied real material. V2 replaces the concept photography and
the directory-sourced contact details with client-verified content.

| Area | V1 | V2 |
|---|---|---|
| Legal name | apostrophe spelling | `National Fishermen Producers Co-operative Society Ltd.` |
| Photography | ten generated concept images | ten client photographs + four packaging recreations |
| Contact | one directory phone, one BTL email, a temporary WhatsApp routing number | three verified numbers, two verified emails, verified street address |
| Products | "lobster, conch, other on enquiry" | the six-product catalogue |
| Food safety | nothing stated | "operate in accordance with HACCP and U.S. FDA regulations" |
| Facts | registration date only | registration date, 636 members, seven-member committee, export markets |

The V1 temporary WhatsApp routing number and the BTL email are gone from the whole project, including
comments. Both are covered by an assertion in the QA sweep, so they cannot creep back in.

---

## 2. CLIENT CONFIRMATION REQUIRED

Nothing in this list is stated as fact on a public page.

### Blocking before launch

| # | Item | Status in the build |
|---|---|---|
| 1 | **"Belizean Pride" brand name** | Legible on the packaging photographs on Seafood & Services and in the Gallery. It comes from NATFISH's own pamphlet, but it is a *recreation* of that pamphlet, so confirm the brand is current and correctly spelled before launch. |
| 2 | **Which products are currently sellable** | All six are listed as the catalogue. Confirm none has been discontinued. |
| 3 | Whether NATFISH handles Nassau grouper, whelks, stone crab or shrimp | Listed on Seafood Seasons as *national regulatory seasons only*, never as NATFISH products. |
| 4 | Spanish review | See §6. |
| 5 | **The NATFISH AI activation gate** | Half met. The intended embed **has** been supplied and is wired in. Still outstanding: separate confirmation that the Chatbase order flow itself is ready to conduct an order conversation. Nothing in this repository can establish that. **Confirm before the site goes public.** See §3c. |
| 6 | **A live order test** | None was run. No real order, email, webhook or lead was sent to NATFISH during testing. Every automated test that exercises the assistant stubs Chatbase locally; nothing left the machine. Authorise a test explicitly when you want one. |

### Deliberately removed from the supplied material

The four packaging recreations carried printed text that the recreation invented. It is cropped out,
not blurred, so the cartons read as clean product photography:

| File | Removed |
|---|---|
| `02-belizean-pride-orange-lobster-tails` | `BELIZE MINISTRY OF FISHERIES / INSPECTED / LICENCE NUMBER C-122`, `NET WEIGHT 10kg (22lb)` |
| `03-belizean-pride-raw-lobster-tails` | `Seafood Inspection Service / Inspected and Approved for Export Only / EST. NO.`, `NET WEIGHT 10kg (22lb)` |
| `04-wild-caught-frozen-conch` | `SEAFOOD BELIZE INSPECTED` roundel, `NET WEIGHT 5 Pounds / 2.27kg` |

A recreated government licence number is a certification claim, and the net weights are package
specifications. Neither was supplied as fact. `01-belizean-pride-lobster-cases` is uncropped: its only
legible text is the brand line, and its two seals rendered as illegible marks.

**If NATFISH confirms the real licence number, establishment number and pack weights, the full
packaging shots can be restored — but the right fix is real product photography, not a recreation.**

The final two supplied recreations (`05-natfish-processing-room-wide`, `06-natfish-processing-table-close`)
are **not built into the site at all.** They reconstruct scenes that authentic photographs 03 and 08
already cover, and an authentic photograph should always beat a reconstruction of the same subject.

### Still absent, because nothing supports them

- Prices, package weights, grades, sizes, minimum order quantities, guaranteed availability.
- Certifications held. The site says NATFISH *works to operate in accordance with* HACCP and U.S. FDA
  regulations, which is exactly what the client supplied. It never says certified, approved or
  compliant.
- Export volumes, capacity, cold-chain or freight services.
- Employee numbers, staff names or photographs of named people. The only named person on the site is
  the General Manager, on the Contact page, as the client instructed.
- Whether the electronic traceability system is currently active. The site says NATFISH **has
  participated in** traceability initiatives, which the sources support, and nothing about today.

### Questions for the client

1. Is "Belizean Pride" the current brand, and is the packaging artwork current?
2. What are the real establishment and licence numbers, and may they be published?
3. Are all six products currently available, and are there pack sizes we may publish?
4. Which export markets are active *now*, as opposed to historically?
5. Is the electronic traceability system still active, and how should it be described?
6. Who approves website content and imagery?
7. Is the old nationalfisherscoop.com domain still in use, and what is the launch domain?
8. Can NATFISH supply a photograph of lionfish fillet, head meat and whole cooked lobster? Those three
   catalogue cards currently carry a species mark rather than a photograph.

---

## 3. Verified contact details

Used consistently in page copy, footers, structured data, enquiry drafts and `tel:`/`mailto:` links.

| Field | Value |
|---|---|
| Legal name | `National Fishermen Producers Co-operative Society Ltd.` |
| General Manager | Ms. Denise O'Brien, `deniseobrien125@gmail.com` (Contact page only) |
| Primary office | `+501 227-3165` |
| Secondary office | `+501 227-8039` |
| Mobile / WhatsApp | `+501 628-1449` |
| General and orders | `nationalfishermen@gmail.com` |
| Address | `#1 Angel Lane, Belize City, Belize` |

`nationalfishermen@gmail.com` drives every primary CTA. The General Manager's address appears only on
the Contact page, tied to her card, so it never becomes the default reply-to for routine enquiries.

---

## 3a. Logo

Source of truth: `assets/img/natfish-logo-approved-final.png`, the client-approved artwork exactly as
supplied (1789x879, RGB). Regenerate every derivative with:

```
python3 tools/process-logo.py
```

| Asset | Where it is used |
|---|---|
| `natfish-logo-400/800/1200.png` | The complete lockup, via one srcset. Header on all nine pages, footer panel, About identity panel. |
| `natfish-icon.png` (180px) | Apple touch icon. Square crop of the circular emblem. |
| `favicon.png` (48px) | Browser tab. Same crop. |

**One lockup now, not two.** The earlier build carried a compact header lockup with the two
organization-name lines erased, because at header scale they fall to about 5px. The client has since
asked for the approved logo whole and unclipped in every placement, so the compact lockup is gone.

**The consequence is worth knowing before the client sees it.** The approved artwork is 2.035:1 with
three tiers of text. At the header's 62px (50px on a phone, 46px below 380px) the organization-name
lines render around 5px tall: present, unclipped, correctly proportioned, but not readable. Nothing can
change that except a taller header or a compact lockup, and the client has ruled out both. The name is
therefore also carried as **real selectable text** in the footer, in the About identity panel and in
every `<title>`, so nothing depends on reading it off the image. It is fully legible in the footer and
on About, where the logo runs at 300-380px.

**Two mechanical operations are applied to the artwork, and only these:**

1. **De-matting.** The supplied file is opaque RGB on white, but the About identity panel is sand, where
   a white rectangle would box the logo. The white is flood-filled to transparent inward from the four
   corners, so only background actually connected to the edge is cleared. A global white-to-transparent
   would punch holes through the lobster's pale speckles; this cannot. `process-logo.py` fails the build
   if the cleared area falls outside 25-85% of the frame.
   *Side effect:* the enclosed counters inside letters stay white, so the lockup must sit on a light
   panel. It already does everywhere.
2. **A square crop, for the icons only.** A tab is square and the logo is 2:1. The crop is
   `(30, 150, 697, 817)` - the emblem with the whole lobster, hand and sleeve, stopping 1px short of the
   wordmark's "N" at x=698. The logo itself is never cropped.

`aspect-ratio: 1789 / 879` is pinned in CSS on both `.logo img` and `.logo-full`. Without it, `width:
auto` resolves against whichever srcset derivative loaded, and integer rounding in the 400px tier
rendered the box at 2.030:1. Do not remove it.

**Hyphenation: settled.** The approved logo artwork reads "Co-operative", and the client has confirmed
that the artwork is the source of truth. The whole project now uses
**National Fishermen Producers Co-operative Society Ltd.** and the word is hyphenated in body copy too,
so nothing on a page contradicts the logo beside it. "Producers" carries no apostrophe. The QA sweep
fails on either the unhyphenated formal name or an apostrophe after "Producers".

Spanish is unaffected: "cooperativa" is the Spanish word and is not hyphenated. The English legal name
stays English inside Spanish copy, hyphen included.

---

## 3b. Homepage hero

Five images, in this order, set by the client. **Every one is now the client's own photography** -
no concept imagery is left in the hero:

| # | File | Subject |
|---|---|---|
| 1 | `hero-lobster-diver-dock` | A diver walking up a dock with a string of spiny lobster and his fins. **Default slide.** |
| 2 | `hero-diver-lobster-catch` | A diver at sea holding a spiny lobster up by its antennae. |
| 3 | `hero-lobster-boat-catch` | Two fishers aboard a skiff, the hull full of lobster. |
| 4 | `hero-trade-show-stand` | A Belizean Pride trade show stand, four people behind a table of cartons. |
| 5 | `hero-belizean-pride-range` | The packed Belizean Pride range beside the NATFISH mark. |

The three V1 concept heroes went one at a time as the client's own photographs arrived: the fisher
with the conch catch and the two fishers at sunrise first, then the boat leaving the harbour. The
first two were **deleted**, not just unreferenced, because the packaging step refuses to ship an
image nothing points at. `hero-2-boat-leaving-harbour` is still built, because the Gallery's video
facade uses it as a poster - but it is no longer a slide.

The rotation now runs from the water to the market: two divers, a loaded skiff, the trade stand, the
packed product.

**Slides 1 and 2 are both a man holding lobster**, back to back on a seven-second timer. They are
different enough in framing - one walking a dock in profile, one facing the camera at sea - and this
is the order the client set, slide 2 having taken the slot the harbour photograph vacated. Worth
raising with them if it ever reads as repetitive; swapping 2 and 3 would fix it.

The carousel reads nothing from a slide count - `natfish.js` takes `.hero__slide` as it finds it -
so a fifth is a line in `HERO_SLIDES` plus an entry in `PAIRS`, `HERO_PAIRS`, `ALT` and `SHORT`.

**Two provenances, two folders, two alt-text rules.** All five hero slides are the client's own
photography and sit in `assets/img/official/`. Slide 2 is from the original V1 concept pack and stays
in `assets/img/concept/`. That distinction matters and is easy to lose: the same concept pack produced
the storefront image that had to be destroyed for carrying a fabricated telephone number. Concept alt
text never says a person, vessel or catch belongs to NATFISH; the folder name is what keeps the next
person from reaching for a concept image as if it were documentary. `img_dir()` routes by the
`HERO_PAIRS` set, not by the `hero-` prefix.

**CLIENT CONFIRMATION REQUIRED.** The hero alt text describes what is visible and stops there - it does not state that the people, vessel or catch are NATFISH's. If Ms Denise confirms
these are NATFISH members and staff, and that the people photographed consented to the use, the alt
text can name NATFISH the way the processing-room photographs already do. `heroqa.js` asserts that no hero alt text names NATFISH, so lifting that
restriction is a deliberate act rather than a drift. It allows exactly one phrase - "the NATFISH
mark" - because slide 5 is a product collage with the logo visibly printed in it, and describing a
mark in the frame is not the same as claiming a person, a vessel or a catch.

Slide 4 is the one that most invites an unsupported claim, so it is worth being explicit about what
the picture does and does not establish. The stand is unmistakably a Belizean Pride stand, and
Belizean Pride is NATFISH's own brand, so the alt text names the brand. It does **not** name the
event, the host country, the year, or any buyer or market, because none of those are supported - and
the site's standing rule is that no export market is asserted anywhere. The photograph does contain
readable detail a viewer may draw their own conclusions from (an adjacent exhibitor's seamoss panel,
flags on the display); none of it is described, captioned or relied on. If Ms Denise wants the event
named, she needs to supply the name and date and it becomes a News item, not hero alt text.

### Responsive pairs, and why the hero is art-directed

The client supplied all five slides as **pre-cropped pairs**: a 2400x1080 landscape frame and a
1080x1920 portrait frame of the same photograph. Both crops are published, and the browser picks
between them with a `media` query on the `<source>` - real art direction, not one file with a focal
point.

The switch is at **600px, not the 900px layout breakpoint**. Between the two the hero has already
stacked, but the frame there is still a wide band (768 x 380 on a tablet, about 2:1), and a 9:16
portrait file dropped into a 2:1 band keeps only a third of its height. The landscape crop is the
better source for that shape, so the art direction switches where the *frame* turns portrait-ish, not
where the layout stacks.

Both crops of slide 1 are preloaded, each behind its own `media`, so a phone fetches only the portrait
file and a desktop only the landscape one. Without `media` the browser speculatively fetches one and
then the other - two full hero downloads on first paint. Slides 2 and 3 are lazy: they sit behind
`opacity: 0` for at least seven seconds.

Regenerate with
`python3 tools/process-hero-images.py <pairs-dir> <v1-image-pack-dir>`.

**No overlay, by design.** The hero is a split layout: the headline, copy and buttons sit on their own
navy panel beside the photograph on desktop and above it on a phone. Nothing is ever drawn over a face,
so no darkening gradient is needed and none is applied. Do not add one; it would only make the
photographs murkier for no readability gain.

### Frame sizes: the phone frame is 9:16, and nothing is cropped

The phone frame is **`aspect-ratio: 9 / 16`** below 600px - the same shape as the client's portrait
crops, so every slide shows exactly as they composed it. **No focal point is set on any slide at any
width.** On a desktop the landscape crop is served into a 1.6:1 frame at the client's own centre.

It was not always this. The frame was a 300px band first, then roughly square (about 60% of each
crop through a per-slide `object-position` window). The client pushed back twice - the diver's lower
half was gone, the product collage lost its label - and asked to see the crops "as is". A frame that
matches the crop is the only honest answer to that. If a slide ever looks cropped again, the frame is
the wrong shape; do not reach for a focal point.

**The frame is capped to the screen, and that cap is load-bearing.** `aspect-ratio: 9/16` alone made
the frame `width x 1.78` with no ceiling, which is right on a tall phone and wrong anywhere short: in
a 500x380 preview panel the photograph came out 889px tall, so a visitor saw a band of empty sky with
the headline a thousand pixels below the fold. **The client reported the hero as missing, and that
rule was why.** Pairing `aspect-ratio` with `max-height` does not fix it either - the box honours the
ratio by shrinking its *width*, leaving a narrow strip of photograph with bands either side. The
height is therefore driven directly:

```css
height: min(calc(100vw * 16 / 9), calc(100dvh - 4rem));
```

Full width always, 9:16 where the screen allows it, clamped to the screen where it does not. On every
tall phone the cap never binds and the crop shows whole (390x844 allows 780 against 693; 430x932
allows 868 against 764). It binds on short windows and on 320x568 and 360x640, where `cover` trims
about a tenth. `heromatrix.js` asserts, at seventeen viewport sizes, that the photograph both fits
the screen and spans its full width.

**The cost is height, and it is a real one.** At 390px wide the photograph is 693px tall. Above it
sit the 76px header and the identity ribbon (the registered legal name - approved content that
stays), so the photograph runs about 27px past the fold on a 390x844 phone and further on the
smallest screens. The first screen on a phone is now the photograph and the ribbon; the headline,
copy and buttons sit directly beneath it, one flick down. That is the shape of a full-bleed portrait
hero and it is what the client's asset choice implies, but it should be said plainly: **on a phone,
nothing but the photograph is above the fold.** `herofold.js` asserts the photograph starts on the
first screen and overruns it by under 12% on any common phone. Between 600 and 900px the older
`clamp(300px, 62vw, 380px)` band still applies, where the landscape crop is served.

### Tiers come from the generator, never from a constant

A source narrower than a tier is not upscaled, so the 1672px and 1920px heroes have no `-2400`
derivative. The markup used to hard-code `(800, 1400, 1920, 2400)`, which would have listed a file
nobody generated - a 404 on the homepage. `process-hero-images.py` now records the tiers it actually
wrote into `HERO_TIERS_BY_STEM`, and `hero_tiers()` reads it. **Do not hard-code a tier list again.**
`revisions.js` resolves every image reference on the homepage against the filesystem.

One `sizes` subtlety worth keeping: below 600px slide 2's 1.78 landscape file is `cover`-cropped into
a roughly square frame, so the *painted* width is about 1.9 viewport widths. A plain `100vw` hint made
the browser pick a tier half the width it was going to paint, which was visibly soft, hence the
`190vw` term in `HERO_SIZES_SINGLE`.

Rotation is 7s. It pauses on keyboard focus entering the hero and behind a hidden tab, stops on a
horizontal swipe, and does not run at all under `prefers-reduced-motion`. It deliberately does **not**
pause on hover any more - see "The hero looked like it rotated every few minutes" in §3c. There are
still **no visible controls** - the client had them removed in V1 because the control strip broke the
mobile hero layout.

---

## 3c. NATFISH AI

Nine pages now: `natfish-ai.html` joined the set, immediately before Contact in the nav, the mobile
drawer and the footer.

### The embed the client supplied

The client supplied Chatbase's **iframe** embed, not the script/bubble one:

```html
<iframe src="https://www.chatbase.co/chatbot-iframe/eqR-QbTH69GbLMJsTuw8I"
        width="100%" style="height: 100%; min-height: 700px"
        frameborder="0" allow="microphone"></iframe>
```

**Those are two different products and the difference drove a rewrite of
`assets/js/natfish-ai.js`.** The script embed ships its own floating bubble and
a JavaScript API (`chatbase("open")`); the iframe embed ships neither. There is
no way to open, close, query or talk to an iframe embed from the host page. So:

- The **floating panel is ours** and the chat inside it is Chatbase's iframe at
  Chatbase's URL, unmodified. Opening and closing is showing and hiding our
  panel. Nothing is drawn to look like a chat.
- **natfish-ai.html runs the same embed inline**, at `#ai-embed`, which is what
  this embed form is designed for. Every trigger on that page scrolls to it
  instead of opening a second copy of the same conversation.
- The id lives in one constant and the URL is built in one place:

```js
var AGENT_ID = "eqR-QbTH69GbLMJsTuw8I";
var IFRAME_BASE = "https://www.chatbase.co/chatbot-iframe/";
```

**Nothing is appended to that URL** - no query parameter, no fragment, no
hidden instruction. The agent's behaviour is configured in Chatbase and nowhere
else. The frame is given its `src` on first intent (a click, or the in-page
block scrolling into view), so a visitor who never asks for the assistant never
sends a request to chatbase.co.

Closing the panel hides it and **keeps the iframe**, so a visitor who closes and
reopens is still in the same conversation. Escape closes it and returns focus to
whatever opened it.

### What could not be verified from here

The live embed URL was **not** loaded. This build container's network policy
denies `chatbase.co` at the proxy (`ERR_TUNNEL_CONNECTION_FAILED`), so the frame
cannot be fetched from here at all. What *is* verified is that the site requests
exactly the supplied URL, exactly once, only on intent. Whether Chatbase serves
it depends on the agent's domain allow-list, which can only be settled on the
real deployment anyway.

**No message was ever sent to the agent.** Every automated test stubs the
Chatbase host locally, so nothing left the machine and no conversation was
started. No test order was submitted.

### One-time Chatbase dashboard settings

| # | Setting | Why |
|---|---|---|
| 1 | ~~Turn the default chat bubble off~~ | **No longer applicable.** That was a consequence of the script embed shipping its own launcher. The iframe embed has no bubble, so Chatbase's launcher and the NATFISH pill can no longer collide. |
| 2 | **Allow the launch domain** | Still required, and now the most likely cause of a blank frame on first deploy: the embed refuses to load on domains that are not on the agent's list. Add the Netlify domain, and the final domain when it exists. |
| 3 | Set the initial greeting | "Hi, I am NATFISH AI, the digital employee for National Fishermen Producers Co-operative Society Ltd. How may I assist you today?" |
| 4 | Set the widget privacy notice | "You are chatting with an AI. Do not share payment, banking, password, ID or other sensitive information. NATFISH confirms prices, availability and orders." |
| 5 | Confirm the agent answers in Spanish | There is deliberately no second agent and no canned Spanish opener. The agent replies in whichever language it is addressed in. |

### How the triggers work

Every "Ask NATFISH AI" control is a real `<a>` with a real destination, never `href="#"`. The script
upgrades it in place. That ordering matters: with JavaScript off, with the embed blocked, or before
the id is supplied, the control still takes the visitor somewhere useful instead of doing nothing.

- The floating pill falls back to `natfish-ai.html`, where the embed runs in the page itself - so
  with JavaScript off the visitor still reaches a working chat window.
- The buttons on `natfish-ai.html` fall back to `#ai-embed`, the block a few sections up.
- Everything else falls back to `natfish-ai.html#ai-embed`.

A fragment is allowed here where a bare `href="#"` is not: the rule is "no dead controls", and the
automated check now verifies that any fragment names an element that actually exists on that page.

There is no loading dance any more, because there is nothing to wait for: an iframe has no readiness
signal to poll. A click docks the pill, then shows the panel, and the frame loads inside it exactly as
a browser loads any iframe.

### The launcher

One pill, in the shared footer markup rather than injected by script, so it is present at first paint
and cannot shift the layout. Navy-to-teal, the logo mark in a white circle, roughly 66px tall on
desktop and 61px on a phone after the badge was enlarged, positioned against
`env(safe-area-inset-*)`.

Its motion is described in full in the next section; this one is only about the element. Nothing about
scale, opacity or colour is animated. Note that a permanently animating element cannot be clicked by
Playwright's default stability check, which is why the automated tests force the click and assert the
pause separately.

### The launcher's motion

The pill **swims in a wrap**: a slow, linear, one-directional drift from off
screen left, across the foot of the viewport, off screen right, and around
again - it never reverses. It cruises at **28px/s** with a **14px** rise and
fall over 2.9s; both were raised from a faster drift and a shallower bob at the
client's request, because against a slow crossing a shallow bob is invisible
and the rise and fall is what reads as swimming rather than sliding. The loop's
endpoints are computed so that the instant its tail clears the right edge its
nose is at the left edge, so it leaves and re-enters in the same moment, with no
off-screen dwell. Two speeds cannot share one transform, so the outer anchor
drifts and the inner `.ai-pill__body` bobs. Do not collapse them back into one
element.

The drift runs at **one constant 28px/s across the whole lap**, entry and exit
included, on a two-stop linear keyframe. On a 390px phone that is **20.3
seconds** from the launcher appearing at the left edge to its nose leaving at
the right, which is the figure the client timed on their own phone and asked to
keep exactly: *"I currently count 20 seconds ... Any faster or slower breaks
it."* Treat 28px/s as a fixed requirement, not a tuning knob.

There is a known cost, and it was accepted deliberately. A wrap has to travel
`viewport + pill`, but only `viewport - pill` of that is fully on screen. On a
390px phone carrying a 179px pill those are 569px and 179px, so at one even
speed the launcher is **fully visible for about 37% of each lap** - roughly 7.6
seconds of the 20, with about 6.3s of it a sliver or off frame. On a 1440px
desktop the same speed gives a 58s lap that is 77% fully visible.

An earlier revision reduced that dead time with a four-stop keyframe: the middle
76% of the lap carried the visible crossing at 28px/s while the outer 12% each
side flicked the launcher off frame and back, taking full visibility to 81-82%.
It worked, but it changed the cadence the client had timed, so it was reverted
on request. If the dead stretch is ever raised as a complaint again, that
piecewise keyframe is the fix - but it cannot be reinstated without asking,
because the even 20-second crossing is itself an approved decision. `transit.js`
asserts the 390px lap at 20s +/- 1 and `wrapqa.js` asserts the constant speed,
so an accidental drift back to the piecewise version fails the suite.

Note also that the first report of *"the pill is not showing on desktop nor
mobile"* turned out to be a stale browser cache on the client's side, not the
dead time - see section 7 on cache busting. The visibility measurements above
are real, but they were not the cause of that complaint.

`placeInLoop` inverts that two-stop keyframe. Because the whole lap is linear,
the inversion is a single division and is exact at every offset, which is what
both callers need - the left margin at first paint and the docked right margin
when the panel closes. All the
geometry (`--ai-out-left`, `--ai-out-right`, `--ai-travel`, `--ai-dur`,
`--ai-delay`) is measured by `natfish-ai.js` and re-measured on resize and on
language change (the Spanish label is wider); on a re-measure the pill's
current position is read first and re-entered into the new loop, so it stays
where the visitor last saw it. The off-screen excursion cannot create
horizontal overflow because the pill is `position: fixed`, which never extends
the document's scrollable area - asserted in the tests anyway.

On click the pill **docks**: it glides to the right margin over 0.55s and only
then does the panel open, tied to `transitionend` rather than a matching
duration. It stays docked while the panel is open - a launcher that swam away
from an open chat would be absurd - and when the panel is **closed it swims
off again from that spot**: the script re-enters the loop at the docked
offset, so it continues rightward, wraps, and carries on. Two mechanisms place
it within the loop, chosen by whether the animation is already running: a
running animation is wound directly with the Web Animations API (a negative
`animation-delay` is measured from the animation's original start, so after
minutes on the page it lands somewhere arbitrary), while the delay is used
only for an animation that has not started yet - first paint, and the restart
after undocking.

One deliberate interaction with focus: Escape closes the panel and returns
focus to the pill, and a focused pill pauses (a drifting keyboard target is a
hard target), so after a keyboard close it holds still until focus moves on,
then swims. After a pointer close it swims immediately.

Under `prefers-reduced-motion` there is no swim and no bob: the pill rests at
the right margin, docking is a no-op, and closing the panel leaves it resting
where it already was.

### The freeze after the first interaction, and its real cause

**Symptom reported from a phone: after opening NATFISH AI once, the whole site
stopped responding to taps.** It was reproduced, and it was not the chat - it
was one missing CSS rule.

`.ai-panel` sets `display: flex`. The browser's own `[hidden]` rule is
`display: none` at *user-agent* level, so **any** author rule that sets
`display` on the same element beats it. `panel.hidden = true` therefore did
nothing at all: once a visitor had opened the assistant even once, the closed
panel stayed laid out at 88% of the height of a phone screen - invisible at
`opacity: 0`, and swallowing every tap over that area for the rest of the
visit. The page was dead from the first interaction onward, exactly as
reported.

The fix is one rule, and it is the first thing in the panel's CSS:

```css
.ai-panel[hidden],
.ai-backdrop[hidden] { display: none; }
```

The same trap is why `.ai-backdrop` deliberately sets no `display` of its own.
`escape.js` now asserts the closed panel's rendered area is zero and that a tap
at the centre of the page reaches the page, so this cannot come back quietly.
Nothing else in the site uses the `hidden` property - the lightbox toggles a
class - so nothing else was affected.

**Three softer failures were found alongside it, and all three are fixed.** Any
one of them would have made the panel feel like a trap even with `hidden`
working:

1. **Nothing caught a tap beside the sheet.** A visitor's first instinct on a
   phone is to tap outside a sheet to dismiss it, and that did nothing. There
   is now a real `.ai-backdrop` - dimmed below 560px, transparent above it,
   where the panel is a corner card rather than a takeover.
2. **Escape stopped working the moment the visitor tapped into the chat.** The
   key event then belongs to the cross-origin Chatbase iframe and the host page
   never sees it - and tapping into the chat is the whole point of opening it.
   Escape is now a convenience, not the way out.
3. **`100vh` on a phone is the *large* viewport**, ignoring the browser's own
   toolbars, so the top of the sheet - and with it the only close control -
   could sit off the visible screen. Heights now use `dvh` with a `vh`
   fallback, and the close control is a 52px circle.

One related detail: closing by **tap** no longer sends focus back to the
launcher. A focused pill deliberately holds still, and on a touch screen
nothing ever moves focus away again, so the fish would have stopped swimming
for the rest of the visit. Keyboard closes still restore focus, which is what
a keyboard user needs.

### The hero looked like it rotated every few minutes

**Reported: on desktop the hero images change roughly every seven minutes
rather than every seven seconds.** Measured, and the interval itself was never
wrong - `ROTATE_MS` is 7000 and, with the cursor away from the hero, the slides
advance at a clean 7.0s.

The cause was **pause-on-hover**. The hero measures 1440x540 on a 1440x900
desktop, about **60% of the screen on first paint**, and `mouseenter` on that
whole region stopped the timer. A cursor resting anywhere in the top 60% of the
window - which is exactly where a cursor sits while someone reads, or after
scrolling - held the rotation indefinitely. It advanced only during the moments
the pointer happened to be elsewhere, which is precisely the reported symptom.

Hover-pause earns its place on a carousel the visitor can operate. This one has
none: the visible controls were removed in Phase 4 at the client's request, the
slides carry nothing but background imagery, and the headline, copy and buttons
sit in a fixed layer above them. There is nothing to hover toward and nothing
that moves out from under the pointer, so the pause bought nothing and cost the
rotation. It is gone.

**Kept:** pause while the keyboard is inside the hero (narrow, and someone
tabbing the hero's buttons is genuinely engaged), no rotation behind a hidden
tab, `prefers-reduced-motion` holding slide one, and the swipe.

`heroqa.js` had asserted the old behaviour, so that assertion is now inverted;
`heroqa2.js` additionally measures the real cadence with the cursor parked in
the middle of the hero at 1440, 1920 and 390, and requires 7.0s +/- 0.9s.

### The panel wears no chrome of its own

Chatbase draws its own header inside the iframe - the agent's name on the left,
its own menu on the right - and the panel used to add a second bar above it
carrying our title and a close button. On screen that read as a **doubled
border**, which is exactly how the client described it.

Our bar is gone. `buildPanel()` now appends the close control and the iframe
host to the panel directly, and the panel's only visible edge is the single
1px border on `.ai-panel__body`. What survives is the **big X**, which the
client asked to keep: a 52px navy circle that floats *above* the panel's
top-right corner rather than sitting on the chat, so it never lands on
Chatbase's own menu button. The panel is deliberately **not** `overflow:
hidden`, because that would clip the button off.

Floating it above the panel makes the panel's height a clearance calculation,
not a taste decision. The button needs 52px plus a 0.6rem gap above the sheet,
and the sticky header is 76px on a phone and 88px on a desktop; if the sheet
grows, its top edge rises and the button walks up into the header. Hence
`min(660px, calc(100dvh - 16rem))` on desktop and `min(82dvh, 100dvh - 11rem)`
on a phone. The phone figure was 4rem and failed at **320x568**, where the sheet
started at y=102 and put the button at y=41 - 36px inside a 77px header.
`clearance.js` now asserts, at eight viewports from 320x568 to 1920x1080, that
the button clears the header and is clickable. **Change either height and re-run
it.**

### Where the launcher is and is not

Two deliberate absences, both verified rather than assumed:

- **While the mobile menu is open** the pill is still there and still
  swimming - the menu is a full-screen overlay inside the header (z-index 100)
  and simply paints over the pill (z-index 60). It reappears the instant the
  menu closes. A floating chat button sitting on top of a full-screen menu
  would be the odd choice, so this stays as it is.
- **On natfish-ai.html** there is no pill at all, by request - see below.

### The emblem in the launcher

The NATFISH mark carries a lobster, a hand, a cuff and a wave ring - a lot of
drawing for a small circle. At 34px inside a 44px badge it read as a smudge
rather than as the mark, which is what *"the AI is small on the Ask NATFISH"*
meant. The badge is now 52px with 44px of artwork (48/40 on a phone), so the
artwork also uses more of the circle it sits in. The pill grows by 8px of width,
which the loop shape above absorbs easily.

### No launcher on the NATFISH AI page

`natfish-ai.html` ships **without** the floating pill (`footer(with_ai_pill=
False)`): the chat embed is in the page, so a floating "Ask NATFISH AI" button
there is a button for the thing the visitor is already looking at - and on a
phone it sat directly on top of the embed's caption. The preview bundle shares
one pill across its nine routes, so its router hides it on the natfish-ai
route to match.

### The ordering journey, and the gate in front of it

**This supersedes the earlier "coming soon" framing.** NATFISH AI is now presented as an active
order-request channel: a visitor can start an order from the launcher, from the NATFISH AI page, from
any of the six product cards on Seafood & Services, and from either path on Contact.

Six strings were removed from the pages **and** their Spanish deleted from `tools/natfish_es.py`, so
no future edit can quietly reintroduce a translation of copy that must not return:

| # | Removed string |
|---|---|
| 1 | "NATFISH AI cannot currently confirm real-time prices or inventory, accept payment, finalize an order or replace confirmation from a NATFISH team member." |
| 2 | "Online order requests are coming soon" |
| 3 | "Coming soon, visitors will be able to submit an order request directly through NATFISH AI for NATFISH's confirmed seafood products." |
| 4 | "This ordering feature is not yet active. NATFISH AI must not claim that an order has been accepted, submitted, routed or confirmed until the required order system is live." |
| 5 | "NATFISH AI may occasionally provide an incomplete or mistaken response. A NATFISH team member must confirm prices, current availability, product specifications and final order arrangements." |
| 6 | "For prices, current availability and confirmed orders, a NATFISH team member will assist you." |

What the copy still never does, in either language: state a price, claim a product is in stock, claim
online payment, name a delivery area, a turnaround, a grade, a weight or a minimum quantity, or imply
that an order is accepted before the team confirms it. Every route says the team confirms. Shrimp and
any other unapproved product remain absent.

**THE ACTIVATION GATE IS HALF MET.** The intended embed has been supplied and is wired in, which
settles the first condition. The second is still open: nobody has confirmed that the Chatbase order
flow itself is ready. The website now *offers* to take an order request; whether the agent can
actually conduct that conversation is a Chatbase-side question, and nothing in this repository can
answer it. **Confirm that before the site goes public.**

No order backend, webhook, automation, email routing, payment step or form was built, and none should
be: the assistant hands the request to the team, and the team confirms it.

### Passing the chosen product to the agent: not possible with this embed

Each order button carries `data-ai-product="<product name>"`. **Nothing consumes
it today, and with the iframe embed nothing can:** there is no client-side API
to hand the agent context through, and the two ways of faking it are both out of
bounds - typing a synthetic message into the panel on the visitor's behalf, and
reaching into the Chatbase iframe (`contentWindow`, `contentDocument`,
`postMessage`). The test suite checks that none of those appears in the source,
and that nothing is appended to the embed URL.

The attribute stays because it is the hook point a future integration would read
- if the account ever moves to the script embed, which does expose an API. Until
then it is inert by design. The product-specific accessible name on each button
("Start an order for Frozen Queen Conch, 85% Cleaned with NATFISH AI") is real
and is what a screen-reader user hears; that is not affected.

**This means the agent does not know which product button was pressed.** The
visitor names the product in the conversation, which is what the "Have these
ready" list and the order-request checklist prepare them to do.

### Nothing was done inside Chatbase

No Chatbase login, no management API call, no change to the agent's brain, system prompt, training
data, knowledge base, greeting, suggested questions or language settings; no agent created, cloned,
deleted, retrained or replaced; no email, Make, Zapier, webhook, payment, inventory or order-routing
workflow configured; no hidden instruction placed in the HTML, the JavaScript, a query parameter or
the embed to steer the agent's behaviour; and **no test order submitted to NATFISH**. All of that is
Bert's, and the items are listed under "One-time Chatbase dashboard settings" above.

### The embed cannot work in the artifact preview, and says so

The preview is one self-contained file under a Content-Security-Policy that blocks every external
host, so the Chatbase frame can never load there. An empty white box reads as a broken build, so
`tools/bundle-preview.py` sets `window.NATFISH_PREVIEW = true` and the script puts a short note in
the frame's place: *"NATFISH AI is live on the website itself."* Translated, like everything else.
On the real site that flag is never set.

Building the preview also caught a genuine bug. All nine routes live in ONE document there, with the
inactive ones hidden, so `document.getElementById("ai-embed")` succeeded on every route and every
page believed it owned the in-page embed - clicking the pill on Contact scrolled to a `display:none`
block instead of opening the panel. The routing lookup now requires the block to be **rendered**
(`offsetParent !== null`); the wiring lookup deliberately does not, or a route that starts hidden
would never be wired at all. Two lookups, two different questions.

### The preview bundle carries the launcher separately

`tools/bundle-preview.py` lifts the shared footer with
`between(index, '<footer class="site-footer">', "</footer>")`, and the pill is
rendered **after** `</footer>`. The first build of the artifact preview therefore
shipped the pill's CSS and its script with no markup at all: present in three
files, invisible on screen, and easy to mistake for a styling problem. The
bundler now lifts the pill and its live region explicitly. If the launcher ever
moves in the shell, that slice has to move with it.

### Not created, and why

- **No `sitemap.xml`.** A sitemap needs absolute URLs and the launch domain is still unconfirmed. The
  same reason the site has no `<link rel="canonical">` and no `og:url`. Generate all three together
  once the domain is settled.
- **No `robots.txt`.** There was none before, so nothing is blocked and the new page is crawlable.
- **No privacy policy.** The client's plain-language guidance is on the page and nothing beyond it was
  invented. If a formal policy is approved later, link to it from that section.
- **No analytics.** There is no Google Analytics, no tag manager and no third-party measurement script
  anywhere in the site, and there never has been. So "preserve the existing analytics implementation"
  has nothing to preserve here, and none was invented to satisfy it. If order-journey measurement is
  wanted, say so and it can be added deliberately.

### Product images in the order list

Each row on the NATFISH AI page carries a thumbnail. **Three of the six
products have a photograph that is truthfully theirs** - Frozen Spiny Lobster
Tails, Frozen Whole Raw Lobster, Frozen Queen Conch - and those three are the
only ones that get one. The other three carry the species mark on navy, the
same substitution the product cards on Seafood & Services already make, so a
visitor moving between the two pages sees one consistent treatment rather than
a gap. No borrowed or approximate image was used to fill a slot.

That row also had a real layout bug, visible as a tall empty band inside each
card on a phone: `.order-item__name` carried `flex: 1 1 16rem`, and when the
row becomes a **column** below 560px a flex-basis is read along the vertical
axis - so 16rem became a 256px minimum *height*. It is reset to `flex: 0 0
auto` in the stacked layout. Any flex shorthand carrying a horizontal basis
needs the same treatment when its container changes direction.

### The privacy checklist's first line

At the client's request the line *"The visitor is clearly told that NATFISH AI
is an AI service"* was replaced with a statement that information is not sold or
given away. It now reads:

> **Information you provide is never sold, rented or given away.**

Two deliberate choices in that wording:

- **It does not say "never shared".** The client's note asked for "not shared,
  sold or given away", but a blanket "never shared" would be the one untrue
  sentence on the page: order details *are* passed to the NATFISH team, which is
  the entire point of an order request, and the message itself is processed by
  the service that operates NATFISH AI. The very next line in the same list
  already governs that sharing, with a consent requirement - *"Consent is
  requested before contact or order details are sent to the team."* The two
  lines together state the whole truth, and neither overclaims. A privacy
  promise that cannot be kept is a liability, which is the opposite of what was
  asked for.
- **The AI disclosure it replaced is not lost.** The paragraph immediately above
  the list still opens *"NATFISH AI is an AI-powered service."*, so a visitor is
  still told plainly what they are talking to.

### Two contact-page copy decisions, per the client

- The "What to include with your seafood order request" section offers **one
  action: Email the order team.** It briefly carried a "Start with NATFISH AI"
  button as well; the client had it removed because the assistant already
  leads the ordering section directly above, and this checklist serves
  whichever route the visitor picked.
- The "Have these ready" list says **"Your name, telephone number and email
  address"** - it briefly said WhatsApp; the client had it changed because
  correspondence about an order may also be sent by email.

### Opening hours

`Monday to Friday, 8:00 a.m. to 5:00 p.m.` is newly supplied and now appears on the Contact page and
in `openingHoursSpecification` in the Organization schema. Worth remembering that the fabricated hours
on the V1 storefront image were one of the reasons that image had to be destroyed; these came from the
client.

---

## 3d. Alignment and contrast

**One alignment rule, applied everywhere.** A section head is **centred** when the
content directly beneath it is a symmetric full-width set: a card grid, a step
sequence, a product catalogue, the gallery. It stays **left** when it introduces a
split layout (text beside an image) or a column of reading copy. Centred text
over an asymmetric block reads as a mistake, and centred body prose is genuinely
harder to read because the eye loses the start of each line.

Thirteen heads moved to centred under that rule. Where a block sits under a
centred head it is centred as a block (`margin-inline: auto`) while its text
stays left-aligned - `.ai-privacy` and `.container--narrow .ai-note`.

Page heroes stay left-aligned on purpose: the giant NATFISH watermark occupies
the right of that band, so left-aligned copy is what balances it.

**Three contrast defects, all found by measuring rather than by eye.** Each came
from a rule written for one background leaking onto another:

| Where | Was | Cause |
|---|---|---|
| The main CTA button on nearly every page | 2.98:1 | `.section--navy a` set turquoise for links on navy, and the button is an anchor, so turquoise text landed on its own teal fill. Now `a:not(.btn)`. |
| `.btn--ghost` on the Responsible Fisheries sand band | 1.07:1 | The ghost is the light-on-dark variant. It now defaults to dark-on-light, with the white treatment scoped to the grounds that are actually dark. |
| `.flow__num` on About | 2.87:1 | Turquoise-500 on white at 11px. Two steps darker. |

The same leak had already produced two visible bugs earlier in this work: a
`.btn--ghost` rendering white-on-white under the NATFISH AI hero, and
`.pillar p` rendering white-on-sand across the four capability cards, because
`.pillar` hard-coded `--ink-onDark`. Both components are now background-aware.

`tools/` has no contrast checker of its own; the audit lives in the QA scratch
scripts. If it is ever rebuilt, two things must be right or it reports dozens of
phantom failures: it has to composite translucent backgrounds down the ancestor
stack, and it has to resolve gradient backgrounds (every dark band here is a
navy gradient, so the darkest navy token is the correct conservative stand-in).

---

## 4. Imagery

```
assets/img/official/    ten client photographs. Documentary. Alt text names NATFISH directly.
assets/img/products/    four packaging recreations. Generic captions, no date, no named person.
```

Regenerate with:

```
python3 tools/process-v2-images.py <authentic-dir> <recreations-dir>
```

WebP + JPEG at 480 / 800 / 1400 on the long edge, never upscaled past what was supplied, metadata
stripped. `tools/v2_dims.py` is generated by that script and feeds real `width`/`height` onto every
`<img>`.

**Seven of the ten client photographs are portrait.** That drove several layout decisions and is the
thing most likely to be undone by accident later:

- The gallery is a **column masonry**, not a fixed grid. Every photograph keeps its own height, so
  nothing is cropped or letterboxed. Reverting it to a 4:3 grid re-crops all ten.
- `picture()` tags tall files `is-portrait` and writes the file's true shape into `--ratio`. The
  stylesheet gives those a matching frame instead of cover-cropping them into a landscape box.
- The four process steps use a 3:4 frame on every screen.

The concept-image disclaimer is **gone** from the authentic photographs, per the brief. The recreation
note remains on Seafood & Services and in the Gallery's product section.

**Video.** The Ocean Link documentary is third-party material, credited on screen on the Gallery page.
It loads only when the visitor clicks play.

---

## 4b. The Gallery page

Three photograph sections and a video section, in this order:

| Section | What | Provenance |
|---|---|---|
| Fishing, product and representation | The client's ten supplied photographs, with filter tabs | Client-supplied, 2026 |
| Inside the processing rooms | The ten facility photographs | Supplied by the General Manager |
| How the product is packed | Four packaging photographs, under the recreation disclosure | Recreated from an old pamphlet |
| On film | Third-party documentary video, attributed | Ocean Link |

All three photograph sections feed the same lightbox.

### The supplied set

Ten photographs delivered as a zip with their own instruction file, already
standardised by the client to **1600x1200** and sorted into three folders whose
names are the classification. `tools/process-gallery-images.py` reads the folder
each file arrived in and writes `tools/gallery_dims.py`, so the classification
comes from the client and cannot drift out of step with the images.

**Filenames, captions and alt text are the client's own words, used verbatim.**
Do not paraphrase or "improve" them. They live in `ALT` and a separate
`CAPTION` dict in `build_shell.py` - separate because `SHORT` entries are label
fragments that the older gallery template finishes with a full stop of its own,
while these are finished sentences that must not have one appended.

They sit in **`assets/img/gallery/`**, not `official/`. Two reasons, both
practical: the supplied names collide numerically with the existing official
set (`01-...` exists in both), and `img_dir()` routes anything containing
"belizean-pride" to `products/`, the folder for pamphlet recreations. These are
neither - they are the client's own photographs of their own product - so
`img_dir()` checks `GALLERY_GROUPS` first.

The client standardised the frames themselves, and several of the originals
were not 4:3, so those carry a blurred fill at the edges. That is their
framing and it ships as supplied: nothing here re-crops, recolours or retouches.

### Filter tabs

The gallery had no filter of any kind, and the client's instruction was to add
one using their three labels exactly. It is a row of buttons, not links or a
`<select>`: the filtering is in-page state rather than navigation, and
`aria-pressed` is what tells a screen reader which view is active. Tabs are
44px tall so a thumb can hit them.

The bar ships `hidden` and the script reveals it, so a visitor without
JavaScript sees all ten photographs instead of a row of dead buttons.

`.gallery__figure[hidden] { display: none }` is **not optional**. The gallery
carries an author `display`, and a UA-level `[hidden]` rule loses to any author
`display` - the same trap that once left the closed NATFISH AI panel swallowing
every tap on a phone. It is spelled out in both places on purpose.

### Two layouts, deliberately

The older sections stay a CSS `columns` masonry: those photographs mix
landscape and portrait, and masonry stops a tall one leaving a hole. The
supplied set is uniformly 4:3, so masonry buys nothing there and costs
something - columns fill top to bottom, which scatters the three
classifications through the layout. It is a grid instead, which keeps DOM order
(the client's own numbering) and gives exactly the one/two/three columns the
instruction asked for.

The override has to sit **after** `.gallery:has(.gallery__figure)` in the
stylesheet: the two selectors tie on specificity, so source order decides.

### Lightbox scope

The arrow keys walk the grid the opened photograph belongs to, intersected with
what is actually visible. Both halves matter: without the visibility filter,
arrowing out of a filtered group shows a photograph the visitor has just
filtered away; without the grid scope, arrowing past the end of the facility
photographs lands in the packaging recreations, crossing the disclosure
boundary that section's note exists to draw.

### Three things for the client to confirm

1. ~~Fish fillets and fish portions are the first fish products shown anywhere
   on the site.~~ **Resolved.** The client asked for Seafood & Services to be
   updated, so the catalogue is now eight products - see section 4c.
2. **Alt text for images 08, 09 and 10 names NATFISH directly** ("NATFISH
   representatives", "NATFISH delegation", "NATFISH team members and
   partners"). That is the client's own wording, supplied with the images, and
   is theirs to assert. Note it settles for the gallery what is still open for
   the hero photographs in section 3b, where our own alt text stops short of
   naming NATFISH. Worth reconciling the two once she has confirmed.
3. **Image 10 has a legible banner.** The group photograph is taken in front of
   a Republic of China (Taiwan) and Belize flag banner with Chinese text and a
   naval crest. The caption names no event, date, country or partner, per the
   instruction not to invent any - but the banner is readable at full size, and
   the site's standing rule is that no export market or trading relationship is
   asserted anywhere. Publishing it is a judgement for Ms Denise to make
   knowingly rather than one to make for her.

---

## 4c. Eight products, not six

Frozen Fish Fillets and Frozen Fish Portions joined the catalogue at the
client's request, after they supplied photographs of both for the Gallery.

**Neither carries a scientific name, and that is deliberate.** Every other entry
has one; these two have `sci: None` and `sci_line()` renders nothing rather than
an empty italic line. The only support for them is two photographs and two
client captions that say "prepared for distribution" - no species, no weight, no
grade, no availability. Naming a species to fill the line would be inventing the
one fact the page most looks like it is stating. If the client confirms the
species, add it.

The body copy claims only what the photograph shows: individually packaged, and
boxed for distribution.

They use the `crate-fish` icon and the client's own gallery photographs, so both
have a truthful image; five of the eight now do.

### The drafts are generated, not typed

Adding two products exposed a real defect. The email and WhatsApp drafts each
carried a hand-typed list of the six product names, so the catalogue grew to
eight while both drafts silently kept offering six - a buyer would have been
handed a pick-list that did not match the page they were reading.

`EMAIL_TEMPLATE` and `WHATSAPP_TEMPLATE` now carry a `{products}` slot and are
filled from `PRODUCT_PICKS`, which is derived from `CATALOGUE`. One list, three
places: the pick-list on the page, the email draft and the WhatsApp draft.
`orderqa.js` holds the catalogue once and asserts all three agree, so the next
product cannot be half-added.

---

## 4d. One tap, not two

The client reported having to touch some controls twice, the gallery worst of
all. Driven under touch emulation in Chromium, every control already fired on
the first tap - the lightbox, the gallery filter tabs, the menu button, the
language toggle, the AI launcher and the video facade. So the fault was not in
any of the handlers.

The cause is the phantom hover. On a device with no real pointer - iOS Safari
most of all - the first tap on an element that has `:hover` styles is spent
applying them, and only the second tap activates the control. The stylesheet
had 41 ungated hover rules, so this could happen almost anywhere.

**Every `:hover` rule in `natfish.css` now sits inside `@media (hover: hover)`.
Keep it that way when adding one.** Nothing is lost on a desktop: the query is
true for a mouse or a trackpad, and false only for a finger, where a hover style
could never be seen anyway. `taps.js` asserts both directions - one tap per
control on a touch device, and that a mouse still gets every highlight.

### A hover bug this uncovered

Writing that test surfaced something older: **the cards had never lifted on
hover.** `.reveal.is-visible { transform: none }` sits later in the stylesheet
than the component hover rules and ties with them on specificity, so it won on
source order and cancelled every hover lift on a revealed element - the seafood
cards, the news cards, the product rows. Confirmed against the pre-change
stylesheet, so it was not introduced by the gating.

The reveal now rises on `translate` rather than `transform`. `translate` is an
independent transform property: it composes with `transform` instead of
replacing it, so the reveal and the hover no longer fight over one declaration.
Keep them on separate properties.

---

## 4e. Three client revisions

### The Food Taipei 2026 update

`UPDATES[0]`, so it is the featured item on What's New and the first of the two
the homepage carries. The photograph is the client's, published as
`news-food-taipei-2026-delegation` in `official/` by
`tools/process-news-images.py`.

**The wording is the client's, used as supplied, and it is deliberately narrow.**
It says the delegation travelled and that National Fishermen took part as an
official exhibitor. It does not say a contract, a sale, a partnership or an
agreement came of the visit, because none has been evidenced and the client
asked explicitly that none be claimed. Do not add one. `revisions.js` asserts
the card's text contains no such word.

This is the first item that names an event, a date range and a country, and it
is the client who supplied all three. It does not license naming the event
anywhere else: the hero and gallery captions for the other trade-show
photographs still stop short, because nobody has confirmed those are the same
event.

The item uses a named button rather than the usual "Source:" line, because the
client supplied both the label and the destination. `update_link()` renders one
or the other: an item with a `cta` gets the button, everything else keeps its
source credit. Either way the link leaves the site, so both open in a new tab
with `rel="noopener noreferrer"` and a visually hidden "(opens in a new tab)".

The source photograph is 1280px wide, below the 1400 top tier, so the largest
derivative is 1280 while the srcset still declares `1400w`. `picture()` emits a
fixed 480/800/1400 srcset, and seven of the portrait photographs in `official/`
already have the same mismatch. It is worth a pass one day - the descriptor
should be the real width - but it is not this change, and the visible effect is
a slightly conservative tier choice, not a broken image.

### The mobile and WhatsApp number

`+501 628-1449`, replacing `611-4831` everywhere: the constants in
`build_shell.py`, both Spanish strings that spelled it out, the extractor's
number pattern, and the JSON-LD. The office lines are untouched -
`227-3165` is still the primary landline and `227-8039` the secondary.

`revisions.js` walks every built file and fails if the old number survives
anywhere, and checks each page's `tel:` and `wa.me` links against the three
allowed numbers - in Spanish as well, where the runtime swaps strings that
contain it.

### No decorative lines beside or above a title

Three things went, at the client's request, and they were three separate
mechanisms:

1. **`.eyebrow::after`** - the 26px dash trailing every eyebrow. This is the
   one in the client's screenshot, beside "WHAT'S NEW".
2. **`RULE_WAVE`** - the rope-and-wave SVG above thirteen section heads. Its
   second path was a plain horizontal stroke. The constant is emptied rather
   than deleted, so the thirteen call sites still mark where it stood.
3. **`.section-head--rule`'s 2px `border-top`** - the hairline above editorial
   heads. The class stays because it is on every section head in the markup and
   still carries the head's top spacing, now 0.4rem instead of 1.4rem.

Spacing was retuned after: the eyebrow's bottom margin went from 0.85rem to
0.7rem, because the dash used to give that line visual weight and a little
optical space, and without it the eyebrow read as crowding the heading.

**Do not put a decorative rule back beside or above a title.** `revisions.js`
asserts, on all nine pages and in both languages, that no eyebrow renders an
`::after` bar, no `.rule-wave` exists, and no section head carries a top border.

Kept deliberately, because they are not title ornament: the nav link's underline
(an active/hover affordance), the hamburger bars, the 3px turquoise seam where
the hero panel meets its photograph, the connectors in the process flow, and the
identity ribbon's band edge.

---

## 4f. What's New carries no gallery shortcut

Removed at the client's request: they found the gallery detour diluting on an announcements page.
Two things went - a "Photo feature" band whose only purpose was an arrow link to the gallery, and the
Gallery call-to-action that closed the page. The page now closes to Contact, like the commercial
pages do, rather than ending on a notice.

Gallery is still one click away in the header nav and the footer. `revisions.js` asserts there is no
gallery link in the page body and that both of those still work.

---

## 4g. Insights, production SEO and the favicon package

### Insights is a separate section from What's New, on purpose

**What's New** carries company news, events, visits and announcements: things
with a date that matters. **Insights** carries evergreen material - seafood
education, fisheries knowledge, product information, handling guidance and, in
time, fisher stories. They are two nav items, two pages and two homepage
sections. Do not merge them.

| Piece | Where |
|---|---|
| Nav and footer link | `NAV` in `build_shell.py`, between What's New and Gallery |
| Landing page | `insights.html` |
| First article | `insights-belizean-caribbean-spiny-lobster.html` |
| Homepage preview | `home()`, the sand section after Latest updates |
| Card | `article_card()`, one definition shared by both places |

The article copy is the client's, used exactly as supplied and written into the
page as semantic HTML. **It is not injected by script** - it reads with
JavaScript off, which `seoqa.js` asserts by loading the page with JavaScript
disabled and counting the words. The reading time is counted from the rendered
text at build time rather than guessed.

### URLs

The project's convention is flat `.html` at the root, so Insights follows it and
the canonicals name exactly what the host serves. `netlify.toml` also accepts
the directory forms - `/insights/` and
`/insights/belizean-caribbean-spiny-lobster/` - and 301s them to the canonical
page, so a link written either way still lands and there is no duplicate.

### Production SEO

`SITE_URL = "https://natfish.bz"` in `build_shell.py` is the single source for
every absolute URL: canonicals, `og:url`, the sitemap and all structured data.
The homepage's canonical is the bare domain, not `/index.html`.

Every page carries `lang="en-BZ"`, a unique title and description, a
self-referencing canonical, the full Open Graph set with an absolute image, a
`summary_large_image` Twitter card, the favicon set and the manifest. Structured
data: Organization on every page, WebSite on the homepage, BreadcrumbList where
breadcrumbs are shown, Article on the article.

`sitemap.xml` and `robots.txt` are **generated** by `tools/build_site_files.py`
from the same `PAGES` map the HTML is built from. A hand-kept sitemap drifts the
first time a page is added; `seoqa.js` asserts every canonical appears in the
sitemap exactly.

### The preview-to-production indexing switch

The temporary Netlify subdomain is kept out of search results by an
`X-Robots-Tag: noindex, nofollow` header at the end of `netlify.toml`, inside a
block banner-marked **PREVIEW ONLY - DELETE THIS ENTIRE BLOCK**.

A header rather than a `robots.txt` Disallow, because a disallowed URL can still
be indexed from an inbound link whereas noindex is obeyed. A header rather than
a meta tag, because removing it is then one deletion rather than a rebuild of
every page.

**To go live:** delete that block, redeploy, then confirm
`curl -sI https://natfish.bz/ | grep -i robots` returns nothing, and submit
`https://natfish.bz/sitemap.xml` in Search Console. `robots.txt` and every
canonical are already written for production and need no change.

### Favicons

`tools/make-favicons.py` builds the whole package at the site root from the
approved artwork. The emblem is **cropped, never redrawn or recoloured**.

Two crops of the same mark, because a favicon set exists precisely so each size
can be right: the 180/192/512 icons use the full emblem, and the 16/32/ico use
the circular ring alone. The emblem is taller than it is wide - the lobster's
antennae reach above the ring - so at 16px the full crop wasted its pixels on
margin and read as a brown smear. The ring crop fills the frame and is legible.
The ground is white because the artwork is navy line work that disappears on a
transparent ground in a dark browser tab.

### The social card

`tools/make-social-card.py` builds the 1200x630 card from the client's own
Belizean Pride collage, which already carries the NATFISH lockup. Fitted by
height and centred on its own sampled background rather than cropped, because
cropping to 1.905:1 would have shaved the top and the lockup lives there.
Nothing is relabelled or distorted.

### Three things fixed along the way

1. **102 Spanish strings shipped literal escape sequences.** Blocks added
   through shell heredocs kept a doubled backslash, so Python read `\\u00f3` as
   an escaped backslash and the browser was sent the text `\u00f3` where an
   accented letter belonged. Invisible until someone read the Spanish site.
   Decoded, and `i18n-build.py` now refuses to build if any value carries one.
2. **The desktop nav overflowed at 1280 in Spanish.** Ten items plus longer
   Spanish labels pushed the Buyer Enquiry button 29px past the viewport. The
   bar now starts at 1366 rather than 1280; below that the drawer keeps the
   header, which is where it was already tested.
3. **A 1px horizontal scroll at 1440 in Spanish**, from the decorative page-hero
   watermark and a flex rounding in the header row. The hero clips, and the nav
   may shrink.

---

## 5. Page architecture

```
index.html               Home, gateway with a rotating hero
about.html               About NATFISH
seafood-services.html    Seafood & Services, the six-product catalogue
seafood-seasons.html     Seafood Seasons (regulatory guide)
responsible.html         Responsible Fisheries
news.html                What's New at NATFISH
gallery.html             Gallery, photos and video
natfish-ai.html          NATFISH AI, with the chat embed in the page
contact.html             Contact & seafood orders   (#order)
```

### Seafood Seasons is a regulatory guide, not a catalogue

The page summarises **standing Belize fisheries regulation**. It is not a statement of NATFISH stock.
The permitted status strings are fixed in `assets/js/natfish-seasons.js`:

- "Within the standard regulatory season"
- "Standard closed period"
- "Subject to national quota and current Fisheries notices" (always shown for conch, including inside
  the open period, because the quota can close it early)
- "Contact NATFISH for availability"

**Never** add "in stock", "available now", "order now" or any guarantee of availability. No statutory
shrimp season exists, so shrimp carries an availability-varies note rather than invented dates.

Last regulatory review: **18 August 2026**, sourced from <https://fisheries.gov.bz/regulations/>.
Re-check that source and update `LAST_REVIEW` before each client review; quota closures are announced
in-season and will not appear here automatically.

### Forms

There are **no forms anywhere on the site.** Buyer enquiries are two links on
`contact.html#order`: a `mailto:` to `nationalfishermen@gmail.com` and a `wa.me` link to
`5016281449`, both carrying a prefilled, fully editable draft that includes the eight-product pick list.
Nothing is captured server-side. Enabling Netlify Forms later would mean reintroducing a real
`<form>`, a hidden `form-name` input and a background POST.

---

## 6. English and Spanish

| Piece | File |
|---|---|
| Runtime | `assets/js/natfish-i18n.js` |
| Spanish strings (generated) | `assets/js/natfish-strings.js` |
| Spanish source of truth | `tools/natfish_es.py` |
| Extract + build | `tools/i18n-extract.py`, `tools/i18n-build.py` |

Strings are keyed by their **own English text**, so a missing translation leaves the English standing
rather than rendering blank. Detection order is `?lang=`, then the stored choice
(`natfish.language` in localStorage), then the browser language, then English.

After editing any page copy, re-run:

```
python3 tools/i18n-build.py     # reports anything without Spanish
```

Currently **451 Spanish strings, 0 missing.**

**CONCEPT-STAGE TRANSLATION.** The Spanish should receive a final review from a Belizean Spanish
speaker designated by NATFISH before launch, particularly the fisheries and cooperative vocabulary
("veda", "caracol reina", "langosta espinosa", "manejo pesquero", "Comité Administrativo"), which
should be checked against the wording the Belize Fisheries Department itself uses. The legal name,
"NATFISH", "Austere Automations" and the Linnaean species names are never translated.

The header switches to the hamburger at **1280px**. That is measured, not guessed: Spanish labels make
the nav wider than English, and below 1280 the logo, language control, nav and buyer button no longer
fit with usable spacing.

---

## 7. Build

Static HTML, no build step, no framework, no external fonts or scripts.

```
tools/build_shell.py         shared head, header, footer, picture(), contact constants
tools/build_pages.py         the nine pages; run this after editing either
tools/build_icons.py         the inline SVG icon family
tools/build_seasons.py       the Seafood Seasons card data
tools/process-v2-images.py   regenerates the photography set
tools/process-hero-images.py regenerates the hero pairs and the concept hero
tools/process-logo.py        regenerates the three logo lockups
tools/process-gallery-images.py  regenerates the client's supplied gallery set
tools/process-news-images.py     web tiers for a photograph published with a news item
tools/bundle-preview.py      builds the single-file artifact preview
tools/make-netlify-zip.sh    builds the deployable zip, excluding this file and tools/
```

The nine HTML files are generated. **Edit the generators, not the HTML**, or the next
`python3 tools/build_pages.py` will overwrite the change.

### Cache busting: why every asset URL carries `?v=`

`netlify.toml` serves `/assets/*` with `max-age=31536000, immutable`. Against
filenames that never change, that is a promise the browser keeps: a returning
visitor can hold a year-old stylesheet and simply never see an update. This
already happened once - a report that the launcher *"is not showing on desktop
nor mobile"* turned out to be one browser holding an old cache while another,
fresh browser rendered the new build correctly. Nothing was wrong with the site.

`build_shell.py` now stamps every stylesheet and script with a content hash -
`asset("assets/css/natfish.css")` returns `assets/css/natfish.css?v=<8 hex>`,
the first 8 hex characters of the file's own SHA-256.

The URL changes when, and only when, the file's bytes change, so an edited file
is a cache miss and an unedited one still gets the full year of `immutable`.
Seven links per page are stamped: two stylesheets and five scripts. Images are
not - they are added and replaced, not edited in place.

**This only works if the pages are regenerated after an asset edit.** Change the
CSS without re-running `build_pages.py` and every page points at the old hash,
which is worse than no hash at all. `make-netlify-zip.sh` therefore recomputes
each hash from the packaged file, compares it against what the HTML asks for,
and **exits 1** on any mismatch rather than shipping a stale package. The
guard's failure path was tested by hand, not just its success path.

`netlify.toml` 301-redirects the three retired V1 URLs: `/cooperative.html` to `/about.html`,
`/seafood.html` to `/seafood-services.html`, and `/buyers.html` to `/contact.html#order`.

The rotating hero advances every 7 seconds, supports swipe, pauses on a hidden tab and while the
keyboard is inside it, and does not rotate at all under `prefers-reduced-motion`. It does **not** pause
on hover - see §3c. It has no visible controls, by client instruction in V1.

---

## TEMPORARY: the Short is publishing a claimed soundtrack

**Put this back before the site is left unattended.**

`assets/video/natfish-lobster-harvest.mp4` currently ships **with** its music.
That is the track WMG claimed on YouTube, which is why the embed was pulled and
why the clip is self-hosted at all. Hosting it here does not escape the claim -
it makes NATFISH the publisher instead of YouTube.

The client asked for it back so the board could see the clip as intended, for
the few days up to **Wednesday 9 September 2026**, knowing all of the above.
Their site, their call, logged here rather than argued twice.

Revert - one command and a repackage:

```
python3 tools/process-video.py \
  source-images/video/natfish-lobster-harvest-source.mp4 \
  natfish-lobster-harvest 1.5
python3 tools/build_pages.py && bash tools/make-netlify-zip.sh
```

Dropping `--with-audio` is the whole change; the script refuses to write a file
whose audio state does not match what was asked for. Also set `EXPECT_AUDIO`
back to `false` at the top of the video check in the QA suite, which is
asserting the temporary state on purpose so it cannot be forgotten quietly.

The permanent fix is a version of the clip whose soundtrack NATFISH has the
right to use, or the YouTube embed restored once the claim is resolved.

---

## Layers of SEO: what was built, and what is still the client's to supply

The client asked for the site to satisfy five layers from day one of launch, and
to load in three seconds or less. Both were treated as measurable, not aspirational.

### Speed: measured, not estimated

Core Web Vitals on the packaged copy, at 390px on a throttled 4G profile
(9 Mbps down, 170 ms RTT, 4x CPU slowdown, the profile Lighthouse uses for
mobile). Every page finishes loading in about one second, against a three
second target:

| page | bytes | LCP | CLS | load |
|---|---|---|---|---|
| index | 941K | 1092ms | 0 | 1140ms |
| about | 773K | 1100ms | 0 | 1125ms |
| seafood-services | 595K | 980ms | 0 | 1017ms |
| seafood-seasons | 537K | 1004ms | 0 | 1056ms |
| responsible | 575K | 944ms | 0.005 | 982ms |
| news | 577K | 1208ms | 0 | 970ms |
| gallery | 759K | 1072ms | 0 | 1158ms |
| natfish-ai | 449K | 996ms | 0 | 1033ms |
| contact | 515K | 1052ms | 0 | 1086ms |
| insights | 548K | 1220ms | 0 | 959ms |
| the article | 590K | 1028ms | 0 | 1079ms |

The one non-zero CLS, 0.005 on Responsible Fisheries, comes from a
`.split__media` block and predates this work. Google's "good" threshold is
0.1, so it is twenty times inside the bar. It is recorded here rather than
chased.

The largest single win was the Gallery page, which was pulling the whole 4.2 MB
video on first paint because the `<video>` carried `preload="metadata"`.
Chromium fetches the entire file for that value on a short clip. It is now
`preload="none"`, and Gallery went from 4955K to 759K on first paint with no
visible change: the poster frame still renders, and the clip loads when someone
presses play.

### SEO

Site architecture, crawlability and internal linking were already in place.
Added: a `BreadcrumbList` on all ten inner pages rather than only the two
Insights pages, derived from `NAV` so a renamed nav item renames the breadcrumb
with it. `tools/build_pages.py` now generates `sitemap.xml` instead of it being
hand-maintained, which closes the gap where a new page shipped uncrawled.

### AEO

This was the real gap. Five pages now carry a visible FAQ section with
`FAQPage` markup: About (5), Seafood & Services (5), Seafood Seasons (5),
Contact (5) and Responsible Fisheries (3). All 23 answers are in Spanish too.

Both the visible section and the markup are rendered from ONE list per page, so
they cannot drift. Google withdraws FAQ rich results when the markup states an
answer the visitor cannot read, and a test asserts every marked-up question and
answer appears in the rendered text of its own page.

What the FAQs deliberately do not answer: price, minimum order, lead time,
shipping, stock, certification status, capacity. Those are exactly the questions
an answer engine would most like to quote, and exactly the ones NATFISH answers
per enquiry. Where the question was unavoidable ("Does NatFish publish prices?")
the answer says who to ask.

### GEO and AIO

Every page now emits ONE `@graph` instead of separate disconnected blocks, with
`@id` cross-references so a machine reads one organisation described from
several pages rather than eleven unrelated organisations. `org_node()` is typed
`["Organization", "LocalBusiness"]` and carries the verified address, the
MARKET opening hours (not the office ones: `openingHoursSpecification` means the
hours the premises are open to customers, and publishing the office hours there
would tell a machine the counter is open until five when it shuts at half past
four), `areaServed`, `knowsAbout` species entities and three contact points.

Seafood & Services adds a `Brand`, an `ItemList` and six `Product` nodes, with
no `Offer`, price, availability, weight or grade on any of them. Product images
are read back from the same helper that writes the `<img>` tag, so the schema
can never name a derivative the packaging step has swept out.

`/llms.txt` is new: a plain-language map of the co-operative for language
models, generated from the same constants as the pages. It closes with an
explicit statement of what the site does not publish, and asks a model reading
it to send people to the team rather than answer on the co-operative's behalf.
A build-time assertion fails if any page lacks an `llms.txt` summary line.

### SXO

Already largely satisfied: mobile nav, focus rings, single H1 per page,
breadcrumbs, per-page closing CTAs, the AI pill, contact routes on every page.
The FAQ uses `<details>`/`<summary>` rather than a JavaScript accordion, so it
is keyboard-operable and correctly announced with no script, and the answers
stay in the DOM when shut, which is what search-in-page and an answer engine
both need.

### Not done, and why

No review, rating, award, certification or social-profile markup. All of them
are strong signals and all of them would be unsupported. If NATFISH supplies
verified certifications or social profiles, they are a small addition to
`org_node()`.

---

## Desktop header and AI panel, September 2026

Two changes asked for after launch, both desktop-only. The phone layout was
diffed before and after at 320, 360, 390, 414, 430 and 540px - panel, close
button, panel body, header, nav type, padding and overflow - and comes back
byte-identical. Nothing in this section touches a phone.

### A live bug found on the way: the Spanish nav overlapped the CTA

Not caused by these changes; it is on the deployed site now. The header
tightening band was written as `min-width: 1366px and max-width: 1399px`, and
1399 is too low for Spanish. Measured in Chromium against the live CSS, with
Spanish selected, "Contacto" ran underneath the Buyer Enquiry button by:

| width | overlap |
|---|---|
| 1400 | 71px |
| 1420 | 54px |
| 1440 | 37px |
| 1460 | 20px |
| 1480 | 2px |
| 1500+ | clear |

It never produced a horizontal scrollbar, which is why nobody caught it: the
row slid under the button rather than widening the page. `min-width: 0` on
`.nav` - added to absorb a 1px rounding overflow - is what let it happen
silently.

The band is now scoped to the language rather than to width alone,
`[lang|="es"]`, matching the `es` the switch writes onto `<html>`, and runs to
1535px where Spanish genuinely clears. That fixes the overlap AND frees the
English row to grow, which is what was asked for.

### The nav row

`.nav` now takes the space it already had (`flex: 1 1 auto`) and the list
distributes it (`space-between`, with the existing `gap` as the floor so the
row can never close tighter than today). The header gutter went 40px to 24px.
Type went to 0.92rem with 0.7rem of vertical padding.

At 1366x625 in English: type 13.12px to 14.72px, hit area 36px to 46px,
average gap 8px to 13px, and the row spans 804px to 935px - the dead space
between the language button and the first link drops from 116px to 18px, which
is the "extend them out to the language button" that was asked for.

Verified at 1366, 1380, 1399, 1400, 1420, 1440, 1460, 1480, 1499, 1500, 1536,
1600, 1728, 1920 and 2560 in both languages: clearance to the Buyer Enquiry
button is 15-16px everywhere and no page picks up a horizontal scrollbar.

### The AI panel

It was 420px wide and, on a 1366x768 laptop, 369px tall - about half the
height available. Three things were wrong with the geometry:

1. The 16rem height reserve included 76px held for the launcher pill sitting
   below the panel. The pill is now hidden while the panel is open, at every
   width, as it already was on phones - it launches something already on
   screen. Reserve is 11rem: 20px offset, the close button's 62px, the
   header's 88px.
2. 420px was a narrow column for a conversation. Now `min(560px, 100vw - 3rem)`.
3. The 720px cap stopped a tall monitor short. Now 860px.

| viewport | was | now | area |
|---|---|---|---|
| 1366x625 | 420x369 | 560x449 | +62% |
| 1440x720 | 420x464 | 560x544 | +56% |
| 1920x940 | 420x684 | 560x764 | +49% |

The close button still lands clear of the sticky header at every viewport
tested, which is the one thing that reserve exists to guarantee. Hiding the
pill is safe for its swim animation: closePanel() removes `.ai-panel-open`
from `<html>` before it calls resumeSwim(), so the pill is laid out again by
the time that measures its width - confirmed by measuring `--ai-travel` before
opening and after closing, unchanged at 1366, 1440 and 390.

---

## The stylesheets are now inlined into every page

Asked for by the client: "please put the stylesheet in the HTML". Done in
`inline_css()` in tools/build_shell.py, which replaces the two `<link>` tags.

**The one thing that had to be handled.** fonts.css writes its faces as
`url("../fonts/x.woff2")`, relative to /assets/css/. Inlined into a page at the
site root, `../fonts/` walks above the root and all four woff2 files 404 in
silence: the pages still render, in Georgia and Arial, which is the kind of
breakage nobody reports because it looks like a decision. inline_css() rewrites
them to `assets/fonts/` and raises if any path survives the rewrite. Nothing
else in either stylesheet is path-relative - the only other `url()` in 140KB is
an inline SVG data URI - so that rewrite is the whole difference between linked
and inlined.

**Guards added to tools/make-netlify-zip.sh**, because both failures are silent:

- the package refuses to build if any page links an external stylesheet, since
  assets/css is no longer shipped;
- it refuses to build if a webfont named by the inlined CSS is not in the
  package at the path it names, or if an unrewritten `../fonts/` survives.

**assets/css is no longer packaged.** Nothing references it, and shipping it
would leave two copies of the design to drift apart. It stays in the repo as
the source the generators read.

**Cost, measured on the packaged copy at 390px on throttled 4G.** It is
cheaper, not dearer, on a first visit - two render-blocking requests per page
disappear:

| | linked | inlined |
|---|---|---|
| requests, home | 18 | 16 |
| LCP range | 872-1124ms | 564-1024ms |
| load range | 858-1008ms | 711-1135ms |

Total bytes are unchanged; the CSS moved rather than multiplied. What it does
cost is cross-page caching: the stylesheet used to be fetched once and reused
for a year across all eleven pages, and now each page carries its own copy,
about 35KB gzipped. At a measured second per page against a three second
target there is room for that, and the client asked for it knowing the pages
would grow.

**What this does NOT change: the site is still more than its HTML.** The
JavaScript, the fonts, every photograph, the video, the favicons and the
manifest are separate files under assets/. Uploading only the .html files
would leave a site with no language switch, no NATFISH AI, no gallery
lightbox, no images and no webfonts. The zip is still the unit of deployment.

---

## The About page banner is now a photograph

The client supplied one photograph of the NATFISH premises as a pre-cropped
responsive pair, 1672x941 landscape and 941x1672 portrait, and asked for it as
the About hero. Every other page hero keeps the plain navy band; all of this is
scoped to a `.page-hero--photo` modifier.

**Why a new processor.** `tools/process-about-hero.py`, not
`tools/process-hero-images.py`. The carousel script rebuilds all five homepage
heroes from source files that are not in this repository, so running it to add
one photograph would have dropped five live heroes. The new script writes one
pair and its own dimension table and touches nothing else. Originals are kept
in `source-images/about-hero/`, which never ships.

**Art direction.** Same 600px line the homepage hero uses. On a phone the band
is roughly square; a landscape crop cropped to that loses the building off both
sides, so the portrait crop is served there. Confirmed in Chromium: desktop
takes `about-facility-desktop-1672.webp`, a phone takes
`about-facility-mobile-540.webp`, a tablet takes the desktop crop.

**The scrim is not decoration.** The photograph is bright sky over pale gravel
and the hero copy is white and pale turquoise. Measured on the rendered banner
with the scrim switched off, the breadcrumb sits at 2.38:1 on desktop and
1.37:1 on a phone, where it lands on open sky - against the 4.5:1 that small
text needs. With the scrim in place, measured at ten widths from 320 to 1920 in
both languages, every element passes; the worst case is the breadcrumb at
4.93:1 at 320px.

**A pre-existing failure found on the way, and NOT fixed globally.** The
`.eyebrow` on a page hero is `--teal-600`, a dark teal chosen to sit on white.
On the plain navy band it measures **2.88:1 on desktop and 2.81:1 on a phone**,
against the 4.5:1 it needs. That is true today on Responsible Fisheries, What's
New, Gallery, Seafood & Services, Seafood Seasons, Contact and NATFISH AI, and
has nothing to do with this photograph. Inside this banner it is overridden to
`--turq-300`, the colour the breadcrumb directly above it already uses, which
measures 7.07:1. Fixing it everywhere is a one-line change to `.page-hero
.eyebrow`, but it touches every page hero on a live site, so it is logged here
for the client to call rather than taken.

**Cost.** Measured on the packaged copy at 390px on throttled 4G, About page
only, before and after:

| | before | after |
|---|---|---|
| LCP | 1076ms (the footer logo) | 1128ms (the photograph) |
| CLS | 0 | 0 |
| transferred | 287K | 393K |

52ms and about 106K for the page, against a three second target. CLS stays at
zero because both crops carry their real `width`/`height`, so the box is
reserved before the file arrives.

---

## Miami 2026: a What's New story with its own article

The client supplied the full EN and ES copy, one photograph and a detailed
package. One item added, one page created, nothing else touched.

**Route.** `news-americas-food-beverage-show-2026.html`. The package preferred
`/news/americas-food-beverage-show-2026`; this site serves flat files at the
root with no directory routing, so the slug is the closest match that fits the
convention, which is what the package asked for where routing differs.

**It is the newest item, which is all that was needed.** `UPDATES[0]` is the
featured card on What's New AND the first of the two the homepage carries, so
inserting Miami at the top of that list fed both through the existing
component. No new widget, and Taiwan moved down intact - still its own card,
still linking out to Focus Taiwan in a new tab.

**The card links inward.** Every other update credits an outside source and
opens a new tab. This one has an article here, so `update_link()` gained an
`internal` flag: no `target="_blank"`, and no "opens in a new tab" for a
screen reader to announce about a link that does not.

**The photograph is never cropped.** `.update-card__media` is a fixed 16/9 box
and `.feature-update__media` is 4/3 falling to 16/9 on a phone. The Miami
photograph is 4:3 with four people standing full height in it, and a 16/9 box
takes a quarter of its height - on a phone it cut the group off at the knees,
which the package explicitly forbids. An opt-in `--natural` modifier holds the
box at `var(--ratio)`, the value `picture()` already writes onto the image, so
the frame matches the file exactly. Measured at 390, 1440 and on both pages:
box ratio 1.333 against a native 1.333, no crop anywhere.

**process-news-images.py is now incremental.** It regenerated `news_dims.py`
from whatever was in one source directory, and the Taiwan original is not in
this repository - so adding Miami the obvious way would have deleted Taiwan's
recorded dimensions and with them the width and height that stop its card
shifting as it loads. It now merges, and keeps entries whose source is absent.

**datePublished is 2026-10-14, the day it went up.** September 14-16 is the
event, and it appears where it belongs: the card's date label, the byline and
the body. The package was explicit that the two must not be conflated.

**Two things that disagreed and now do not.** `head()` hard-coded
`og:image:width` 1200 and `og:image:height` 630 for every page. This photograph
is 4:3, so it now takes real dimensions and its own alt. And the NewsArticle
schema was pointing at the 800px JPEG while declaring 1400x1050 - it now names
the 1400 file, which is the same one `og:image` uses, so the tags, the schema
and the file on disk all agree at 1400x1050.

**Spanish.** 34 new strings. The `<strong>` runs split each paragraph into
several text nodes and the runtime looks each up separately, so the fragments
are translated to join back up in order. Two constraints came out of reading
the runtime rather than guessing: it preserves the whitespace around a node and
looks up the trimmed middle, so a translation must not start with punctuation
where the English began with a space, and the comma that Spanish wants around
"a través de su unidad EXPORTBelize" was dropped rather than bolded.
Verified in the browser: the rebuilt paragraph reads correctly end to end.

**Speed.** Article LCP 788-952ms, What's New 1040-1140ms, throttled 4G at
390px. CLS 0 on repeated runs.

**For NATFISH to confirm before this is considered final** - flagged by the
package itself, not findings of mine:

- the paraphrase of Ms. Denise O'Brien's remarks, which is a paraphrase and is
  deliberately not set as a quotation;
- the digital business cards and QR codes at the event;
- that no title or role is implied for the other three people in the
  photograph, and none is stated anywhere.

---

## WebP everywhere, and the Miami 2026 gallery collection

Two jobs in one pass, because the second needed the room the first freed.

### The site now serves WebP only

The client asked for WebP "for all of them", believing the site was not using
it. It already was: every image has shipped a full WebP responsive ladder
since the V2 image work. What it ALSO shipped was one JPEG per image as a
`<picture>` fallback - 57 files, 7.09 MB - and that is what has gone.

The fallback was only ever reachable by a browser with no WebP support, which
means Safari 13 and earlier or IE. Those browsers cannot render this site
anyway: it uses `:has()`, `aspect-ratio`, `dvh` and `clamp()` throughout, so
the JPEG was insurance for visitors who would have seen a broken page with or
without it.

JPEG is KEPT in exactly three places, deliberately: `og-card`,
`og-article-spiny-lobster` and the Miami news photograph. Those are read by
Facebook, LinkedIn, WhatsApp and Slack scrapers rather than by browsers, and
those are the one audience that still cannot be relied on for WebP.

`shipped_jpeg()` became `shipped_image()` and now names the largest WebP, which
is what structured data should carry anyway.

**Package: 30.74 MiB before, 22.85 MiB after the switch alone.**

### The Miami 2026 collection

Nine photographs and the BELTRAIDE event video, as one collection directly
under the gallery hero - which is what makes it discoverable without touching
the filter bar below it.

The nine are deliberately NOT in `GALLERY_GROUPS`. That dict builds the
filterable grid further down the page, and putting them in would have printed
the same nine photographs twice on one page. They live in their own event
section instead, with the video, the BELTRAIDE credit and a link to the Miami
news article.

**Nothing is cropped.** Five of the nine are portrait and four landscape, and
the pack is explicit that no person, product text, QR code or Belize flag may
be cut. Every figure renders at its own ratio - measured at five viewports from
320 to 1440, zero of nine deviate from their native proportions.

**A bug the QA caught, not the code review.** `img_dir()` routes any stem
containing "belizean-pride" to products/, and one of the nine is
`miami-2026-belizean-pride-booth`. The processor wrote it to official/ and the
markup asked products/ for it: a silent 404 on the gallery page, visible only
as one console error at desktop widths. `miami-2026-` is now matched first.

**The video.** The supplied 6.37 MB MP4 re-encoded to 4.03 MB at CRF 33,
audio 56k. Compared frame for frame against the original at a point carrying
burnt-in captions: the captions, the Belizean Pride packaging text and the
speaker are indistinguishable. BELTRAIDE's branding, narration, graphics and
subtitles are all intact, `preload="none"` so four megabytes do not land on
someone opening the gallery for photographs, and the full 854x480 frame is
visible at every width - measured 1.779 from 320px up, because burnt-in
captions sit on the bottom edge and a cover-crop would take them off.

The tier ladder for these nine stops at 1400 and encodes at quality 80. The
card asks for at most 30vw, about 1150 device pixels on a retina desktop, so a
1600 tier was a quarter-megabyte a photograph that nothing would request.

**Package: 29.06 MiB.** Smaller than it was this morning, with nine
photographs and a four-megabyte video added.

### Still the client's to confirm

The pack states the site owner instructed direct publication of the BELTRAIDE
video and told us not to gate on a permission check, so it is published with
the credit "Video originally published by BELTRAIDE" and no claim of
endorsement or permission. If BELTRAIDE's position is ever in doubt, the video
is one file and one section.

## The hero carousel: Food Taipei out, two Miami 2026 frames in

The client sent two photographs and one instruction: take the Taiwan stand out
of the hero, put the four delegates in blue in its place, and give the man
beside the model sailboat a slide of his own.

**Six slides now, not five.** The order still runs from the water to the
market: diver on the dock, diver at sea, the boat catch, the two Miami frames,
then the Belizean Pride range. `hero-trade-show-stand` is out of `HERO_SLIDES`
and out of `HERO_PAIRS`, but its derivatives and its alt text are still in the
repository, so putting Food Taipei back is one line in each list.

**Neither photograph names anybody.** The client's own words for the second
one were "the counselor or the chairman, whoever he is", so the alt text says
"a NATFISH representative" and stops there. The standing rule holds: nobody is
identified unless the co-operative supplies and approves the name.

### The phone crops are ours, and that is worth knowing

The five original hero slides are pairs the client cropped themselves: a
landscape frame for the desktop hero and a 9:16 portrait frame for the phone,
where `.hero__media` is `100vw x 100vw*16/9`. These two arrived as landscape
only, 1672x941 each, so the portrait crop had to come from somewhere.

**The delegation.** Four people side by side span about two thirds of the
landscape frame's width. A 9:16 window of it is 529px out of 1672, so there is
no crop of that file that holds all four - whichever window you choose, two of
them fall outside it. What saved it is that the client had already supplied a
portrait photograph of the same four people, in the same clothes, on the same
street corner: `08_delegation_in_miami.jpg`, which is already in this
repository as a gallery photograph. The phone crop is cut from that instead,
so both crops of this slide are still the client's own photography of one
moment, which is all art direction is meant to be.

Even there the window is forced. The four of them span x 271 to 1142 of 1200,
and 900 is the widest 9:16 window a 1600px-tall source can give, so the crop
is 265..1165 with about ten pixels of air on the left and twenty on the right.
The pavement in the lower half comes with it: cropping the foreground out
would narrow the window and start cutting the people at the ends.

**The sailboat.** No portrait counterpart exists. The cap and face occupy
x 230..780 of the 1672px frame and the model sailboat x 950..1550, so holding
both would take a window about 1300px wide and a 9:16 window is 529. The phone crop is the
man: the whole cap, the face in profile and the co-operative crest on the
chest, which is where the right edge sits. The sailboat and its two Belize
flags stay in the desktop crop, where they read clearly.

That crop is 529px wide, which is every pixel the source has. On a 390px
phone at DPR 3 the browser wants about 1170, so this one slide is softer on a
high-density phone than the client's own 1080-wide crops are. **If they send
their own 1080x1920 crops of either photograph, drop them in
`source-images/hero-miami-2026/` and point the processor at them; nothing else
changes.**

### Three traps this turned up

**`tools/process-hero-images.py` was not run, on purpose.** It rebuilds all
five original slides from a delivery folder that is not in this repository, so
running it to add a slide would have silently dropped four live heroes.
`tools/process-miami-heroes.py` touches only the two stems it names, which is
the same rule the news, About and Miami gallery processors already follow.

**`img_dir()` would have started 404ing on the client's own photography.** It
asked whether a `hero-*` stem was in `HERO_PAIRS` and sent everything else to
concept/ - true only while the one concept hero was also the only hero outside
that set. Drop a hero out of the carousel and it would route a client
photograph to concept/. It now names the concept set instead, which is one
stem: `hero-2-boat-leaving-harbour`, still built because the Gallery's video
facade uses it as a poster.

**Two places hard-coded a 720px phone tier** that every client crop happened
to have and the 529px sailboat crop does not: `hero_preload()`, which would
have preloaded a 404, and the preview bundler's `data_uri()`, which would have
aborted the whole bundle. Both now pick the widest tier they can actually use.

**And one that was already there.** `tools/build_site_files.py` regenerates
`robots.txt` without the `llms.txt` pointer at the end of the shipped file -
so anyone re-running it quietly deleted that block, which is exactly what
happened here before it was caught. The pointer is in the generator now, and
the generator reproduces the shipped file byte for byte.

### Measured

Six slides, both languages, twelve pages at 1440 and 390: no console errors,
no failed requests, no horizontal overflow. Alt text swaps to Spanish on all
six. Core Web Vitals measured against the pre-change build on an identical
throttled profile - desktop LCP 5056ms against 5064ms, phone 3236ms against
3244ms, CLS 0 in both. The change is performance-neutral; the absolute figures
are a deliberately harsh 4x CPU and 1.6Mbps profile, not the client's network.

**Package: 29.26 MiB.** The Taiwan slide's files were 1.2 MB and the two new
slides are 1.1 MB, so this came in slightly under where it started.

### Worth raising with the client

The delegation photograph is now in two places: the hero, and the gallery's
Miami collection, where their portrait shot of the same moment is one of the
nine. Nobody sees both at once, but it is a repeat. Say the word and the
gallery one comes out.

## Two page hero banners: Seafood & Services, and What's New

The client sent finished artwork for two page heroes that had none: a product
collage carrying the "From Our Fishermen to Your Table" slogan for Seafood &
Services, and a single Belizean Pride queen conch carton for What's New. Each
came as a 16:9 desktop composition and a 4:5 phone composition, plus a 9:16
portrait variant marked optional.

The brief was explicit and narrow: those two slots only, no copy or metadata
touched, nothing laid over the artwork, nothing cropped out of it.

### Why this is not the About banner mechanism

`page_hero(photo=...)` already existed and would have been the obvious reuse.
It is wrong here, three times over. It puts the photograph BEHIND the copy,
crops it to the band with `object-fit: cover`, and lays a navy scrim over it
at up to 0.93 opacity so white text stays readable. Applied to this artwork
that means the carton or the slogan cut off, the brand colours muted, and the
page headline running across the box - and the printed packaging is the entire
reason the artwork exists.

So `page_hero(banner=...)` is a different thing, not a variant of it. The
artwork sits in the flow under the heading, at its own ratio, with nothing
over it. The two are mutually exclusive and `page_hero()` raises if it is
handed both, because a page that asked for both would get a photograph showing
through artwork, which is a mistake rather than a design.

**The frame takes its ratio from the file.** The generator writes the real
dimensions of each crop into `--ratio-d` and `--ratio-m` on the figure, and
the stylesheet switches between them on the same 600px line the `<source>`
does. That is what makes `cover` safe: the box and the picture are the same
shape, so there is nothing to crop. It also reserves the right height before
the image arrives, so the banner cannot shift the page while it loads.

Measured at twelve viewports from 320 to 2560, both pages: the rendered box
matches the file's own ratio to within 0.1%, which is rounding. Nothing is
cropped, letterboxed or stretched at any width, and the crop swaps at exactly
600/601.

**The 9:16 variants are not built.** The client's note asks for the tall crop
"only if the existing layout is actually tall", and it is not - this is a
block inside the page, not a full-screen hero, so a 9:16 frame would be most
of a phone screen of artwork. Both files are kept in `source-images/`.

### The package hit the 30 MiB ceiling, and what was done about it

The two banners added 1.4 MiB and took the deployment package to 30.63 MiB,
over the 30 MiB a single chat attachment can carry. Three tiers came out, in
increasing order of how much they cost:

**The banners' 1600w and 720w rungs - free.** A srcset picks the narrowest
tier that covers width x DPR. With 800, 1200 and 1920 present, the only
requests 1600 could answer are between 1200 and 1600, which is Windows at 125%
scaling; those are now answered by 1920 instead. Nobody is served a smaller
file for the want of 1600. 720 on the phone crop is the same case. Verified in
the browser: at DPR 1, 2 and 3, and at every viewport tested, exactly one
banner file is fetched and it is the right crop at the right rung. 401 KB.

**The homepage hero's 2400w rung - proposed, then reverted.** It was the next
cheapest 516 KB: the hero paints at 60vw, so 2400 is only chosen above about a
1600px viewport at DPR 2, and those displays would have got 1920 against a
1037px frame, still 1.85 device pixels per CSS pixel on a photograph. The
client's answer was that the brief meant the two named pages and nothing else,
including the homepage, so it went back. Correct call: it is their site and
the saving was a convenience for us, not a benefit to them.

**Package: 30.23 MiB, which went through as a single attachment after all.**
The 30 MiB figure this was engineered around turned out not to be a wall at
this size, so the homepage rung need never have come off. Worth remembering
before trading away quality against that number again: try the delivery
first, then optimise if it actually fails. What was NOT done, and should not be: re-encoding the new artwork at a
lower quality. It would have saved about the right amount and it is the one
change that would show, because printed carton wording is the subject.

The structural position is worth writing down, because this will keep
happening. 8.2 MiB of the package is two MP4s and 18.7 MiB is photography;
the site is simply larger than one attachment now. The levers, in the order
they should be reached for: re-encode `natfish-lobster-harvest.mp4`, which is
4.3 MB and the older of the two videos; re-encode the four outsized gallery
WebPs from an early delivery (`spiny-lobster-catch-on-boat` and
`spiny-lobster-handling-at-sea` are 497, 286, 279 and 243 KB where the current
standard is about 250 KB at 1400px); or hand the package over by a route that
is not a chat attachment. None of those is a decision to take unasked.

### A bug found on the way

`logo_node()` declared the logo as 1789x879 - the approved master artwork -
while pointing every crawler at `natfish-logo-1200.png`, which is 1200x590.
Same class of error as the news article image that was corrected earlier:
structured data naming dimensions the file it points at does not have. It now
names the file's own size. `LOGO_W`/`LOGO_H` stay as they are, because on an
`<img>` they are the right intrinsic ratio.

### Measured

Twelve pages at 1440 and 390 in both languages: no console errors, no failed
requests, no horizontal overflow. Both alt strings are the client's own text,
used verbatim, and both swap to Spanish.

Core Web Vitals against the pre-change build on an identical throttled profile
(1.6 Mbps, 4x CPU), LCP:

    What's New        desktop  3600 -> 3156 ms     phone  2576 -> 1972 ms
    Seafood &         desktop  1500 -> 3740 ms     phone  1400 -> 2432 ms

What's New got faster: its LCP used to be the featured article photograph
further down the page, and the preloaded banner now beats it. Seafood &
Services got slower, and that is not a defect to fix - it is what adding a
hero image to a page that had none costs. Its LCP element used to be a line of
text. CLS is 0 on both, because the frame reserves its height.

### Scope, verified rather than asserted

The client's correction was that the brief meant Seafood & Services and
What's New and nothing else, the homepage and About included. Proving that
takes more than reading the diff, because the stylesheet is inlined into every
page: adding the banner rules put 80 lines into all twelve HTML files, and
`logo_node()`'s fix changed a number in the structured data on every one of
them. Neither does anything a visitor sees, but "the rules are scoped, trust
me" is not evidence.

So: full-page screenshots of every other page, before and after, compared
byte for byte at 1440 DPR 1, 1728 DPR 2 and 390 DPR 3. Thirty-three
comparisons, thirty-three identical. After the conch banner came out of
What's New, Seafood & Services is the only page on the site whose pixels move
at all.

**The checker needs a warm-up load, and this took three runs to pin down.**
Early runs flagged a difference on whichever page happened to be compared
first - About twice, Contact once - and the same page passed at every other
profile in the same run. The first guess was that a competing run of the
checker was holding the browser, which fitted the evidence at the time and
was wrong: it kept happening with nothing else running. The actual cause is
cold start. The first page a fresh browser renders decodes the webfonts and
the 472 KB logo PNG for the first time, and the two servers land microseconds
apart on it; `networkidle` and `document.fonts.ready` both return before that
settles. A throwaway load of one page against each server before the first
real comparison ends it, and that is in the checker now.

Worth keeping because the failure mode is nasty: a comparison that reports a
difference that is not there trains you to wave the next one through. The
rule is that a disagreement gets diagnosed, not re-run until it agrees - and
the first diagnosis that fits is not necessarily the right one.

### What's New kept its plain band

The conch carton went into that hero and came straight back out: the client's
read was that it is not where that image belongs, and where it does belong is
a decision they have not made yet. The hero there is the plain navy band
again, identical to what it was.

Nothing about the conch artwork was deleted. The six derivatives are still in
`assets/img/official/`, the sources are in `source-images/page-banners-2026/`,
the alt text is still in `ALT` and its Spanish is still in `natfish_es.py`.
The packaging sweep leaves the files out of the deployment while nothing
references them, so putting the image anywhere later is one argument to
`page_hero()` - or, if it belongs somewhere that is not a page hero, an
already-processed tier ladder to point at.

The `banner=` mechanism stays regardless, because Seafood & Services uses it.

**Package: 29.86 MiB.**

### Worth raising with the client

The collage is a composed product scene rather than a documentary photograph,
and so are the four Belizean Pride carton images in `products/`, which carry
`RECREATION_NOTE` on the pages that show them. No note was added here, because
this artwork is the co-operative's own brand material rather than something
built for the site, and that is theirs to assert. Flagged rather than decided.

## A second Insights article: Belizean queen conch

The client asked for a new Insights piece on the back of a conch promotion
they had just run on Facebook, and for the site to be updated with it.

### Where the facts came from, and where they did not

The Facebook post itself could not be read from here. It is not publicly
indexed and the page needs a sign-in, so nothing in the article quotes it,
paraphrases it or assumes what it offered. The client was told that plainly.
Conch is the TOPIC because that is what they are promoting; the article does
not pretend to be a write-up of the campaign.

Every factual claim is taken from this site's own approved content, which is
the one source that is both accurate and already signed off:

- season dates, the quota caveat and the three size limits: `build_seasons.py`
  and `FAQ_PRODUCTS`
- frozen queen conch meat, 85% cleaned, packed in Belize City: the catalogue
- HACCP and United States FDA wording: `FAQ_RESPONSIBLE`
- "an open season is not a stock statement": the client's own FAQ answer,
  which was worth a section of its own because it is the thing buyers most
  often get wrong

Nothing asserts a tonnage, an export figure, a certification, an award or a
sales outcome. "85% cleaned" is stated as the grade NatFish supplies and is
NOT defined, because a definition of that trade term is not on the site and
inventing one would be the easiest mistake to make here.

**The spiny lobster article is the client's copy and says so. This one is
ours**, drafted at their request, and the header comment in `build_pages.py`
now records which is which so the distinction survives.

### The hero is the artwork they pulled from What's New

The conch carton banner went into the What's New hero on 27 October and came
straight back out: "I don't think it fits. I'll figure out where to place it
later." An article about queen conch is that place. It is the client's own
artwork, it was already processed and sitting unreferenced, and the subject
of the piece is literally the product on the carton.

Rendering it took the banner component rather than the article's usual
`hero_picture()`, and that is the whole point: `hero_picture` crops to the
figure with `object-fit: cover`, which on this artwork would cut the printed
wording off. `page_banner()` takes the frame ratio from the file, so nothing
is cropped. Measured on the page: the rendered box is 1.7778 against the
file's 1.7778.

`page_banner()` now takes a `cls`, because it is used on two different
grounds. On the navy page hero it carries a dark drop shadow; on a white
article page that reads as grime, so `.page-banner--article` swaps it for a
lighter lift and takes the same vertical rhythm as `.article__figure`.

### Insights now holds a list, not one article

`ARTICLE` and `ARTICLE_BODY` were singular throughout: the card helper, the
schema builder, the body renderer, the reading-time counter and the sitemap
all reached for the one article by name. They take an article now, and
`ARTICLES` is the list, newest first. Adding the next piece is a dict and a
body at the top of that list.

Two details worth keeping:

**`functools.partial`, not a lambda.** `PAGES` maps a slug to the function
that renders it. A lambda in that comprehension would close over the loop
variable and every article would render the last one in the list.

**No inline tags inside a paragraph.** The translation extractor keys on text
nodes, so an `<i>` or an `<a>` mid-sentence splits it into fragments that
have to be translated separately and reassembled, which is how the species
line in the FAQ came out broken once before. The lobster article italicises
its binomial inline and lives with it; this one does not, and where it needs
a link, the link is its own element. That is what the "link" body type is.

### Measured

Thirteen pages at 1440 and 390: no console errors, no failed requests, no
horizontal overflow. The only console line anywhere is the Chatbase embed's
CSP notice on the AI page, which predates all of this.

Spanish: 739 strings, 0 missing. All 36 new strings translated against the
vocabulary the site already uses, checked in the browser with the toggle, and
no English left in the article's headings after the switch.

Reading time 3 minutes, counted from the rendered text rather than guessed.
Social card generated at 1200x630 from the carton artwork, fitted by height
so the printed wording is not shaved; `make-social-card.py` now builds both
articles' cards rather than one.

**Package: 30.41 MiB**, up from 29.86 because the conch banner derivatives
are referenced again and so are back in the deployment.

### Still open

Whether anything specific from the Facebook promotion should be reflected in
the piece. The article stands on its own without it, but if the campaign made
a particular offer or named a format, the article is the natural place to
echo it and nobody here can see the post.

## TEMPORARY: the Christmas and New Year notice

Published 16 December 2026. **It goes stale on the morning of Monday 4
January 2027**, when regular hours resume.

To take it down: set `HOLIDAY_NOTICE_ACTIVE = False` in
`tools/build_shell.py` and rebuild. The band stops being emitted on both
pages that carry it, the CSS block matches nothing and can stay, and the
dates and the Spanish can stay too, as a starting point for next year.

### What was approved, and what was refused

The client was asked two things by email on 14 December and answered both.

The schedule is Ms. Denise O'Brien's, given verbatim. The **weekday names are
ours**, worked out from the calendar rather than supplied, so they were
checked against her schedule before publishing: both half days fall on a
Thursday, both closures run Friday and Saturday, and both "resume regular
hours" days are Mondays with a Sunday between that the co-operative does not
open on anyway. All four line up, which is the evidence that the dates were
transcribed correctly.

The greeting's scope was explicitly narrowed. The ask was whether the message
could thank members, customers and partners, wish them a Merry Christmas and
a prosperous New Year, **and** outline what to expect next year. The reply
approved the first three and refused the last: "no what to expect next year
tho". So there is no forward-looking sentence, and the comment above
`HOLIDAY_NOTICE` records that refusal so it is not helpfully added later by
someone who did not see the email.

### One thing the client has not confirmed

The question asked about "Natfish and the seafood market" and the answer gave
a single schedule, so the notice says the office and the market both keep
these hours. That is the natural reading but it was not stated, and the site
carries two different sets of regular hours for the two. If the market's
holiday hours differ, this is the line to change.

### Design note

The schedules reuse the `.hours` list from the Contact page so the holiday
dates read in the same shape as the regular opening times beside them, but
their rows STACK rather than sitting day-left / time-right. The regular lists
get away with one line a row because "Monday to Friday" and "8:00 a.m. to
5:00 p.m." are a predictable width; these are not. "Friday 25 December /
Closed" fits on one line and "Thursday 24 December / Closing at 12:00 p.m."
does not, so half the rows wrapped and half did not and the list stopped
reading as a list. Caught on the rendered page, not in the markup.

Thirteen pages at 1440 and 390: no console errors, no failed requests, no
horizontal overflow. Spanish 756 strings, 0 missing.

## TEMPORARY: the seasonal pop-up

Added 16 December 2026, on top of the holiday band. Same switch:
`HOLIDAY_NOTICE_ACTIVE = False` in `tools/build_shell.py` drops the band, the
`<dialog>`, its script tag and the script file from the deployment in one go.

### What is NOT in it, and why

The brief asked for a closing line about "bigger and better things in 2027".
That is the one thing the client refused, by email on 14 December: asked
whether the message could thank people, wish them well AND outline what to
expect next year, the answer was "no what to expect next year tho". The
pop-up therefore closes on "We look forward to welcoming you back in the New
Year", which is seasonal courtesy rather than a promise about next year's
work. The omission is recorded in the comment above `GREETING` so it is not
helpfully filled in later by someone who did not see the email, and the swap
was offered back to the client to clear with her if they want it.

### A native <dialog>, not a hand-rolled overlay

`showModal()` gives the focus trap, Escape, the inert background and the
backdrop for nothing, and all four are easy to get subtly wrong by hand.
Verified in the browser: Escape closes it, the button closes it, a click on
the backdrop closes it, it reopens on refresh, and focus is inside the card
while it is open.

With JavaScript off the markup is inert and invisible and the page is exactly
as it was. Nothing is lost, because the same hours are on the page itself.

### Three parts, because it does not fit

Measured content is about 830px on a desktop and past 1100 on a phone,
against 608px of room on a 360x640 handset. So the card is a flex column: a
corner close that never scrolls, a body that scrolls, and a foot that keeps
the dismiss button on screen. Letting the dismiss scroll away would have left
the only exits as the corner cross and the Escape key, which on a touch
screen is a trap. Checked at four sizes: at 1280x900 nothing scrolls at all,
and at the other three the body scrolls while both ways out stay visible.

### Frequency: once per visit

`FREQUENCY` in `assets/js/natfish-greeting.js` is `"session"`. It opens on
the first page a visitor lands on and stays shut while they read on, a
refresh included, until they come back in a new browser session. The client
asked for every load first and changed their mind once they saw that someone
reading four pages would meet it four times. `"load"` is still there, one
word away.

Tested by navigating ONE tab rather than opening four, which matters:
`sessionStorage` is per tab, so a test that opens a new page object each time
gets a fresh store every time and reports the suppression broken when it is
not. The first run of this test did exactly that.

### It takes itself down

`HOLIDAY_ENDS_MS` is midnight at the start of Monday 4 January 2027, Belize
time, which is 06:00 UTC, carried into the page as epoch milliseconds so the
browser does one integer comparison and no timezone parsing.

An inline script in the HEAD, not the deferred one at the foot, because a
deferred script runs after the HTML is parsed and the band would paint and
then vanish, which is worse to look at than either state. The head script
sets `data-season-over` on `<html>` before anything paints and the stylesheet
hides the band and the card. The greeting script checks the same attribute
rather than the date, so there is one source of truth. An attribute rather
than a class, because `no-js` already uses the class list on that element.

Verified against a faked clock: one second before the cutoff both the band
and the pop-up are there, one second after neither is, on the homepage and
the Contact page.

Two limits worth being honest about. It rests on the visitor's own clock, so
a device set to the wrong year sees the wrong thing. And with JavaScript off
nothing is set, so the band stays up. That is the right way round: before the
cutoff, which is the whole point of the notice, everyone sees the hours
including anyone without scripting, and after it the stale band is shown only
to a much smaller audience than the notice was for.

`HOLIDAY_NOTICE_ACTIVE = False` and a rebuild is still the real removal, and
is what should happen whenever the site is next touched after the season.

### Great Vibes

A third self-hosted face, OFL like the other two, fetched by the same script
and served from our own origin. No CDN was added. It is a single weight, so
about 43 KB for the latin subset against the 100 KB-plus the variable faces
cost. The latin-ext subset is also packaged, at 66 KB, and is never actually
downloaded by a visitor: `unicode-range` only fetches it for characters above
U+00FF, and neither the English nor the Spanish greeting has one. Worth
knowing if the package ever needs the space back.

### Measured

Thirteen pages at 1440 and 390: no console errors, no failed requests, no
horizontal overflow, and the pop-up present and open on every one. Spanish
763 strings, 0 missing, the whole card checked in the browser after the
toggle. Core Web Vitals against the build before it, same throttled profile:
desktop LCP 5140ms against 5064, phone 3296 against 3328, both inside the
run-to-run spread, and the LCP element is still the hero photograph rather
than the dialog, which is what the 450ms delay before opening is for. CLS
0.0088 desktop, against the 0.1 that counts as good.
