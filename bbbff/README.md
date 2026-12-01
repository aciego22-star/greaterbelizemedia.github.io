# BBBFF website

Static website for the **Belize Body Building & Fitness Federation (BBBFF)**. Built by a small Node script with no runtime dependencies. Content lives in JSON records, so adding an article or correcting a result never needs a layout change.

## Quick start

```bash
cd bbbff
npm run build        # art → pages → share images → pages   (output: dist/)
npm run serve        # http://localhost:8080 (behaves like Netlify: /path/ → index.html, 404.html)
npm run release      # build + single-file preview + ZIP + all tests
```

Requirements: Node 18+. Share images (`scripts/og.mjs`) and the browser tests use Playwright with Chromium. Without Playwright the build still works and keeps the existing share images. The photo script needs Python 3 with Pillow 11+.

| Command | What it does |
|---|---|
| `npm run build` | Preview build: `noindex` meta tag, `robots.txt` disallow and an `X-Robots-Tag` header, plus a preview bar and editorial-check boxes. |
| `SITE_URL=https://bbbff.example npm run build:production` | Public build: indexable, canonical and absolute Open Graph URLs, `sitemap.xml`, no preview notes. Refuses to run without `SITE_URL`. |
| `npm run preview` | Writes `deliverables/BBBFF_Board_Preview.html`, a single offline file made from `dist/`. |
| `npm run package` | Writes `deliverables/BBBFF_Netlify_Deploy.zip` with `index.html` at the root. |
| `npm test` | Publishing-flow test (draft and published update and article, a correction), then 62 acceptance checks against the **unzipped ZIP** and the preview file. Report: `.cache/check-report.json`. |

## Folder map

```
bbbff/
  build.mjs              site generator (templates for every page type)
  content/               ← editable records (see Content map)
  assets/                public files copied into the build
    site.css, site.js    styles and progressive-enhancement script
    brand/               logo badge, gold mark, favicons (made from the supplied logo)
    fonts/               Barlow Condensed + Source Sans 3 (OFL, self-hosted)
    art/                 provisional preview artwork (generated, replace with photos)
    photos/              photo crops for heroes and albums (created by process-photo.py)
    og/                  1200×630 share images (generated)
  source-assets/originals/   originals: NEVER published (the build only copies assets/)
  scripts/               art, og, preview, package, serve, check, test-template, process-photo
  test/fixtures/         sample records used only by the template test
  deliverables/          board preview HTML + Netlify ZIP
```

## Content map

| File | Holds | Used on |
|---|---|---|
| `content/settings.json` | Name, email, location, logo, social URLs, `baseUrl`, `preview` flag | Every page (header, footer, contact, share) |
| `content/sources.json` | Every external source: publisher, title, date, URL, check status | Referenced by ID from events, news, articles, timeline |
| `content/events.json` | Editions: date, venue, status, champion, divisions and placings, results status (`reported` / `confirmed` / `selected`), flags | `/competitions/`, `/competitions/<slug>/`, `/results/`, Home |
| `content/federation.json` | Purpose, people, timeline, earlier editions | `/federation/`, `/results/#earlier` |
| `content/articles.json` | `federation` (BBBFF's own texts, each gets `/articles/<slug>/`) and `archive` (attributed reading cards) | `/articles/` |
| `content/whats-new.json` | What’s New entries: headline, excerpt, full copy, category, `draft`/`published`, publication and revision dates, event/broadcast date, source credit, next step, hero, related event/media/publication | `/whats-new/`, `/whats-new/<slug>/`, Home teasers, edition pages |
| `content/videos.json` | Videos: publisher, watch URL, optional YouTube ID | `/gallery/#video`, `/videos/<slug>/` |
| `content/media.json` | Every hero slot (route, focal point, alt, credit, status, photo request) and albums with photos | All heroes, `/gallery/` |
| `content/archives.json` | Archives feature film (video, poster, caption, attribution) and the “More Belizean greats” profiles (bio, portrait image/alt/credit, sources) | `/archives/`, home slide 05, Video section |
| `content/pages.json` | Titles, intros and descriptions per main page, and the four home slides | Main pages |

Relations are stored once on the child record (an update's `event`, an album's `event`, a video's `event`). Edition pages collect them automatically. Every route gets its own title, description, Open Graph tags and share image.

## Common tasks

### Publish a What’s New update
1. Add a record at the top of `content/whats-new.json`:
   ```json
   { "id": "venue-2027", "slug": "mr-belize-2027-venue-change", "title": "Mr. Belize 2027 moves to …",
     "category": "Federation notice", "excerpt": "One sentence: what changed, who it affects, the effective date.",
     "status": "draft", "publishedOn": "2027-02-01", "revisedOn": "", "dateLabel": "Event date", "dateValue": "2027-03-20",
     "body": ["Paragraph… Links: {link:/athlete-guide/|Athlete Guide}. Email: {email}."],
     "nextStep": { "label": "See the event", "href": "/competitions/mr-belize-2027/" },
     "sourceCredit": "Issued by the federation.", "sourceNote": "", "sources": [],
     "hero": "whatsnew-venue-2027", "event": "mr-belize-2027",
     "related": { "videos": [], "albums": [], "articles": [] }, "corrections": [] }
   ```
2. Categories: `Federation notice` (only for announcements actually issued or approved by the federation), `Competition report`, `Interview`, `Archive spotlight`. Historical features add `"subjectYear": "2013"`. For an upcoming event, use `"dateLabel": "Event date"` so cards show the event date as well as the publication date.
3. Preview with `npm run build && npm run serve` (or `node build.mjs --drafts` to see drafts), then set `"status": "published"` and run `npm run release`. The newest three published entries appear on Home automatically.
4. **A show moves or is cancelled:** update the event record (`status`: `changed` or `cancelled`, new `date`/`venue`), publish one Federation notice, and set `"notice": "<update-slug>"` on the event. Every listing reads the event record, so all pages show the corrected schedule, and the event page links the notice. Share the story URL on Facebook.
5. **Correcting an update:** edit the record, set `revisedOn`, and add `{ "date": "…", "text": "What was corrected." }` to `corrections` where the change matters to readers. The URL never changes.
6. `/news/` and the earlier preview story addresses redirect permanently to `/whats-new/` (see `_redirects`, written by the build).

### Add a federation article
1. Add a record to `articles.json → federation`:
   ```json
   { "slug": "code-of-conduct", "title": "Exact title as supplied", "summary": "One sentence.",
     "issuer": "Belize Body Building & Fitness Federation", "author": "", "date": "2026-12-01",
     "version": "Adopted 1 December 2026", "body": ["## 1. Purpose", "Paragraph…"],
     "download": { "file": "/assets/docs/code-of-conduct.pdf", "type": "PDF", "size": "220 KB", "version": "v1" },
     "hero": "article-code-of-conduct", "event": "", "status": "published" }
   ```
   Lines starting with `## ` become headings, so the original section numbering is kept. Put any PDF in `assets/docs/`.
2. Add its hero slot to `media.json → heroes` (see *Replace preview art*) or omit `hero` to reuse the Articles artwork.
3. Use `"status": "draft"` while it is being checked. Drafts are excluded unless you build with `--drafts`.
4. `npm run release`. The empty-state sentence disappears automatically once one article is published.

### Upload an album (photos and video)
Albums live in `media.json → albums` and appear on **Photos & Video** (`/gallery/`), newest first.
* `kind`: `competition`, `collection` or `archive`. `eventDate` (YYYY-MM-DD) when known, otherwise `addedOn`; albums sort by `eventDate`, falling back to `addedOn`.
* **Home slide 04 follows the newest `competition` album automatically**: its picture (`slideHero`, else the album hero), `slideKicker`, `slideTitle`, `slideText`, `slideCta`, and the link to the album. Add a newer competition album and slide 04 changes on the next build. Give it a `slideHero` slot prepared at home sizes (1920×1080 and 1080×1920).
* Video items: convert the phone clip with `ffmpeg -i clip.mov -c:v libx264 -crf 27 -r 30 -pix_fmt yuv420p -movflags +faststart -c:a aac -b:a 96k assets/video/name.mp4`, take a poster frame (`ffmpeg -ss 5 -i assets/video/name.mp4 -frames:v 1 assets/video/name-poster.jpg`), then add `{ "id": "…", "type": "video", "video": "/assets/video/name.mp4", "poster": "…", "thumb": "…", "duration": "0:57", "caption": "…", "alt": "…", "credit": "…" }` to the album. Videos never autoplay; they play in the album viewer and are listed in the Video section.
* Keep clips short (under about 10 MB each): Netlify serves them directly, and the single-file preview embeds them.

1. Put originals in `source-assets/originals/`.
2. For each photo: `python3 scripts/process-photo.py album --id p2027-01 --src source-assets/originals/IMG_0001.jpg --focal 0.5,0.35`
3. Add an album to `media.json → albums` with `slug`, `title`, `event`, `year`, `hero`, `summary`, `intro` and the `photos` array. Paste each photo's printed fields and fill `caption` (competition, division, athletes left to right, year), `credit` and `alt`.
4. Photo order is the array order. The album URL `/gallery/<slug>/` stays the same when photos or captions change. Each photo is shareable as `/gallery/<slug>/#<photo-id>`.

### Link a video
Add to `videos.json`: `slug`, `title`, `publisher`, `label` (e.g. *Broadcaster coverage*), `date`, `summary`, `watchUrl`, `watchLabel`, `event`, `poster` (a hero slot id), `status`. Add `youtubeId` only when the publisher allows embedding. The player then loads from youtube-nocookie.com after a click, and the watch link always stays visible. Add `duration` and `captions` only when known.

### Correct a result
Edit the division in `events.json`. Keep official category names and accents exactly. Set `resultsStatus` to `confirmed` once the board issues a score sheet, and add `"scoreSheet": { "file": "/assets/docs/mr-belize-2026-scores.pdf", "type": "PDF", "size": "180 KB" }`. Placings use `place` (text, so `"Listed"` and `"Award"` work), `athlete`, optional `points`, `note` and `flag`. Flags show only in preview builds.

### Add an edition or announce an event
Add an event with `"status": "announced"` and a future `date`, plus `time`, `spectatorInfo`, `divisionList`, `checkIn`, `entryRoute` and `deadline` when known. It appears as *Upcoming* on Competitions and Home. For a change or cancellation set `status` to `changed` or `cancelled`. Every listing uses the same record, so the new status shows everywhere. Times are shown in Belize time.

### Replace preview art with an approved photo
```bash
python3 scripts/process-photo.py hero --id home-1 \
  --src source-assets/originals/edwin-award.jpg --focal 0.62,0.38 \
  --mobile-src source-assets/originals/edwin-award-portrait.jpg --mobile-focal 0.5,0.3
```
Paste the printed fields into that slot in `media.json` and fill `alt`, `caption`, `credit` and `usage`. Set `status` to `supplied` while the photographer credit or usage approval is pending (preview builds then show “Photo · credit to confirm”), and to `approved` once cleared. The art generator never touches a slot holding a photograph.

Name a person in `alt` or `caption` only when the federation has confirmed who it is; otherwise describe what is visible (bib number, pose, stage). The output sizes follow the brief: home 1920×1080 and 1080×1920; inner and detail pages 1920×960 and 1080×1350; share 1200×630; AVIF, WebP and JPEG.

### Social links
Set `settings.json → social.<network>.url`. An empty URL renders no button.

## Deploy, roll back

* **First deploy / board preview:** drag the *extracted* `BBBFF_Netlify_Deploy` folder (the one containing `index.html`) onto Netlify Drop, or upload the ZIP. `_headers` sets security headers and, in preview builds, `X-Robots-Tag: noindex`.
* **Public launch:** set the final domain, then `SITE_URL=https://… npm run build:production && npm run preview && npm run package && npm test`, and deploy.
* **Roll back:** Netlify keeps every deploy. *Deploys → pick the previous one → Publish deploy*. Each ZIP in `deliverables/` (tracked in git) is also a complete release.
* No credentials are stored in the project or the build.
