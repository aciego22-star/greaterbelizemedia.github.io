# Duke Marine, working notes for Claude

Read this before touching anything. It holds the things a fresh session cannot
infer from the code, and the mistakes already made once.

`README.md` and `DEPLOY.md` in `duke-marine/` describe the stack and structure.
This file is about how the work is actually run.

## What this is

- Live client site: **dukemarinebz.com**. Astro static site in `duke-marine/`.
- Branch: **`claude/duke-marine-corporate-site-gmzqdg`**. Never push elsewhere.
- Client: **Miss Louisa Duke**, Manager. Duke Marine is a family business in
  Belize City, founded 1991 by Paul and Ruth Duke. Mile 4½ Philip Goldson Highway.
- Built and maintained by **Albert Ciego, Austere Automations**, Belize.
- One repo holds several unrelated client sites, one branch each. Stay on this one.

`DEPLOY.md` is out of date: it describes moving the site to its own repository,
which never happened. The real deployment is below.

## Hard rules

**1. Never deploy.** Albert deploys by hand, dropping a zip into Netlify. Build
the site, hand him the zip, stop there. Do not connect anything to Netlify, and
do not treat a push as a release.

**2. This is live.** Someone's business is on it. Preserve everything you were
not asked to change, and prove it rather than assume it (see Verifying below).

**3. No em dashes.** Anywhere in written content: articles, client emails,
anything Louisa or her customers may read.

**4. No outbound links in articles** without Louisa's express permission. Name
authorities in plain text instead, the way the Belize Fisheries Department and
the PUC are named in the existing guides. The one exception is the Port
Authority notice, which she asked for and which carries their links by request.

**5. Invoices never go in this repository**, or anywhere near the website.
Scratchpad only. This has been stated more than once and it matters.

**6. Never draw, reconstruct or approximate the Austere Automations logo.** A
reconstruction was produced once and rejected. Ask Albert for the image file, or
extract it from a previous invoice PDF.

**7. Show him a preview before he uploads.** He reviews, and he has been caught
out before by not looking closely, so make the preview show the real thing.

## Building and verifying

```bash
cd duke-marine && npm run build     # 122 pages at the time of writing
```

Before handing over any change, prove nothing else moved:

```bash
git worktree add --detach /tmp/base <previous-commit>
cd /tmp/base/duke-marine && ln -s <repo>/duke-marine/node_modules node_modules && npm run build
diff -rq /tmp/base/duke-marine/dist <repo>/duke-marine/dist
```

Then report two things: which pages changed in **visible text** (strip tags and
diff), and which changed only in markup. Expect the sitemap to differ on every
build, because `lastmod` is stamped at build time. Expect blog pages to differ
whenever an article is added, because the related-article lists rotate.

Useful checks that have each caught something real:
- Every internal `href`/`src` across `dist/` resolves to a file.
- Headless Chromium over every page at 1440 and 390: console errors, failed
  requests, horizontal overflow, images that never load.
- Layout shift (CLS) per page. Articles should sit near 0.00, not 0.1 or above.

Chromium lives at `/opt/pw-browsers/chromium`; Playwright is preinstalled.
Use **`python3.13`** for image work. `python3` is 3.11 and its Pillow is broken.

## Content

Articles are Markdown in `src/content/news/`, schema in `src/content.config.ts`.

- `pinned: true` holds an article at the top of the blog regardless of date.
  The Port Authority notice uses it and should stay there through 2027.
- `hideCover: true` drops the cover image, for a piece that opens with its own
  artwork.
- `image` is the cover and the share card. `imageMobile` is an optional upright
  cut shown below 640px, for artwork composed landscape.
- `series` / `seriesPart` drive the "Continue the Series" navigation. The
  running series is **"Duke Marine On the Water Guide"**, currently parts 1 to 4.
- Product links are `/products/<slug>`; slugs live in `src/data/products.ts`.
  Check a slug exists before linking it. Several items Louisa mentions in
  conversation, such as first aid kits, distress kits, VHF radios and compasses,
  are **not** in the catalogue, so they cannot be linked.

Write from primary sources. The licensing guide is built on the Port Authority's
and the PUC's own documents, and says so. Do not state a requirement the source
does not support: a compass is good seamanship, but it is not on the Port
Authority's list of eight, however often it comes up.

## Traps already hit, do not re-hit

- **Resolving `public/`.** Use `intrinsicSize` from `src/lib/image-size.ts`.
  Resolving `../../../public` against `import.meta.url` silently fails from some
  pages, because Astro does not give every page module the same depth at build
  time. It failed from the blog index for weeks behind an empty `catch`.
- **Article covers must be `loading="eager"` with `fetchpriority="high"`.** The
  cover is the LCP element. Lazy-loading it put every article at CLS 0.12 to
  0.24. Do not "optimise" it back to lazy.
- **Covers and cards are shown whole**, at natural ratio, capped in height. They
  were cropped to a fixed box once and it beheaded people in portrait photos.
  Albert noticed, and was not pleased.
- **No `transform: none` in the Header's mobile block.** It sat there with the
  opacity rules and cancelled the hide-on-scroll translate, so the bar stayed
  pinned across the whole page on a phone.
- **The header hide uses hysteresis** (`initHeader` in `src/scripts/main.ts`).
  Per-event delta decisions made it flicker on momentum scroll.
- **GFM autolinks bare `www.`** inside raw `<a>` tags, producing empty anchors
  and insecure links. Use Markdown links.
- **Netlify `_headers` must live in `public/`** to reach the deployed folder.
- Product photos are 800x800 on pure white and cut out cleanly by flooding in
  from the border, but a few carry baked-in shadows and need their own
  threshold. Some cannot be cut at all.

## Nothing on this machine is durable

The container is replaced without warning and the scratchpad goes with it. It
has already taken the invoice templates and the logo once. Only what is
**pushed to the branch** survives, so commit messages are the real memory here:
write them to explain why, with the measurements, not just what changed.
