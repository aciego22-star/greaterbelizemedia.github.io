# Orange Walk Multicare Hospital: Design System v2

Status: locked for the v2 redesign. Every color, size and motion value in the
build derives from this file. Change a token here first, then in
`assets/styles.css`, never the other way round.

Benchmark: Cleveland Clinic, Mayo Clinic, Mount Sinai. The goal is the calm
authority of an international medical center, built from what is specific to
this hospital: a white-fascia building with teal lettering on the Philip
Goldson Highway, a bilingual patient base, and a real eleven-physician roster.

---

## 1. Concept

**"Wayfinding."** Hospitals are navigated by signage: a plate, an arrow, a
department name in wide tracking. The site borrows that language from the
hospital's own facade (teal letters on horizontal white cladding) instead of
importing generic medical clip art. Concretely:

- Section labels are set like directional signs: small uppercase, wide
  tracking, a short teal rule before them, never a numbered "01 / 02".
- The hero overlay carries faint horizontal hairlines that echo the fascia
  cladding. This is the one decorative texture on the site.
- No DNA helixes, floating crosses, ECG squiggles, stock doctors or emoji.

Boldness is spent in one place: the editorial serif display type over
full-bleed photography. Everything around it stays quiet and exact.

---

## 2. Color tokens

| Token | Hex | Role |
|---|---|---|
| `--canvas` | `#F8FAFC` | Primary page ground |
| `--surface` | `#FFFFFF` | Cards, header glass base, form fields |
| `--hairline` | `#E2E8F0` | All 1px borders and dividers |
| `--navy` | `#0B192C` | Headings, header text, footer, authority sections |
| `--navy-raised` | `#13263E` | Cards and panels sitting on navy |
| `--teal` | `#0D9488` | Interactive accents, icons, active states, badges, focus rings |
| `--teal-ink` | `#0F766E` | Teal used **as text** on light grounds, and primary button fills |
| `--teal-light` | `#5EEAD4` | Teal used as text or icon on navy |
| `--teal-wash` | `#F0FDFA` | Badge and selected-state backgrounds |
| `--coral` | `#DC2626` | Emergency banner and emergency buttons **only** |
| `--coral-wash` | `#FEF2F2` | Emergency notice backgrounds only |
| `--text` | `#2A3A4D` | Body copy (navy-biased, not neutral grey) |
| `--muted` | `#5B6B7E` | Secondary copy, captions, meta |
| `--overlay` | `rgba(11, 25, 44, 0.65)` | Hero video and image scrim |

Contrast rules (WCAG 2.2 AA, checked):

- `#0D9488` against white is **3.74:1** in either direction. That passes for
  icons, borders, focus rings and active indicators (3:1 non-text minimum)
  but **fails for normal-size text**, including white labels on a
  `#0D9488` button. So:
  - teal text on light grounds uses `--teal-ink` (`#0F766E`, 5.47:1);
  - primary button fills use `--teal-ink` with white labels (5.47:1), and
    brighten to `--teal` only as a hover/active state behind 18px+ bold text.
  `--teal` stays the brand accent everywhere text contrast is not at stake.
- `--text` on `--canvas`: 11.1:1. `--muted` on `--canvas`: 5.2:1.
- `--teal-light` on `--navy`: 11.9:1. `--teal` on `--navy`: 4.7:1.
  White on `--coral`: 4.8:1.
- White over `--overlay`: 5.5:1 even where the frame beneath is pure white,
  so the scrim alone guarantees AA regardless of video content.

Coral is a reserved signal. If it appears anywhere other than an emergency
element, that is a bug.

Note: the brief calls `#F8FAFC` "warm alabaster", but that hex is a cool
slate. The hex is used as specified. If a genuinely warm ground is wanted,
the drop-in replacement is `#FAF8F5`.

Theme: single light theme by intent (hospital brand). `body` paints
`--canvas` explicitly so the page never borrows a host background.

---

## 3. Typography

| Role | Face | Notes |
|---|---|---|
| Display | **Instrument Serif** 400, with italic | Headlines only, 32px and up. One italic word per headline at most. |
| Text and UI | **DM Sans** variable (300 to 700, optical size axis) | Body, navigation, buttons, forms, data |

Both are self-hosted as woff2 from Fontsource (SIL Open Font License) in
`assets/fonts/`. No request ever goes to a font CDN. Fallback stacks:

- Display: `"Instrument Serif", "Iowan Old Style", "Palatino Linotype", Georgia, serif`
- Text: `"DM Sans", "Helvetica Neue", "Segoe UI", system-ui, sans-serif`

Scale (fluid between 390px and 1440px viewports):

| Token | Size | Line height | Use |
|---|---|---|---|
| `--fs-display` | 48 to 84px | 1.02 | Hero headline |
| `--fs-h1` | 40 to 60px | 1.05 | Page titles |
| `--fs-h2` | 32 to 44px | 1.1 | Section titles |
| `--fs-h3` | 20 to 22px | 1.3 | Card titles (DM Sans 600) |
| `--fs-lead` | 18 to 20px | 1.6 | Intro paragraphs |
| `--fs-body` | 17px | 1.65 | Running text |
| `--fs-small` | 14px | 1.5 | Captions, meta, form hints |
| `--fs-label` | 12px | 1.2 | Wayfinding labels: uppercase, 600, tracking 0.16em |

Rules: headings use `text-wrap: balance`; running text caps at 65 characters;
phone numbers, hours and counts use `font-variant-numeric: tabular-nums`.

---

## 4. Space, shape, depth

- Spacing scale (px): 4, 8, 12, 16, 24, 32, 48, 64, 96, 128.
- Major section padding: **96px** desktop (the brief's `py-24`), 64px mobile.
- Content width: 1240px max, 12-column grid, 24px gutters; 20px side margin
  on phones.
- Radii: 6px inputs and chips, 14px cards and panels, 999px buttons and
  pills. One family per element type, no `rounded-lg` everywhere.
- Borders before shadows: surfaces separate with `1px solid --hairline`.
  Shadows appear only on lift (hover, floating bars, drawers):
  - `--lift-1`: `0 1px 2px rgba(11,25,44,.06), 0 4px 12px rgba(11,25,44,.05)`
  - `--lift-2`: `0 12px 32px rgba(11,25,44,.12), 0 2px 6px rgba(11,25,44,.06)`
- Glass (header, hero preview cards, triage bar): `rgba(255,255,255,.72)`
  with `backdrop-filter: blur(16px) saturate(1.4)` and a hairline border.
  Solid `--surface` fallback where backdrop-filter is unsupported.

---

## 5. Motion

Physics-feeling, never decorative noise. CSS transitions plus a small
IntersectionObserver; no animation framework (the site has no build step).

| Token | Value | Use |
|---|---|---|
| `--ease-out` | `cubic-bezier(.22, 1, .36, 1)` | Reveals, drawers |
| `--ease-spring` | `cubic-bezier(.34, 1.56, .64, 1)` | Button press release, card lift |
| `--dur-fast` | 160ms | Hover, focus, press |
| `--dur-base` | 320ms | Card lift, menu |
| `--dur-slow` | 640ms | Scroll reveals, hero card entrance |

- Scroll reveal: 16px rise plus fade, staggered 60ms within a group.
- Images inside cards scale to 1.04 on hover over `--dur-slow`.
- Buttons: lift 1px on hover, compress to `scale(.98)` on press.
- `prefers-reduced-motion`: all of the above off, hero video paused on its
  poster, carousels static.

---

## 6. Iconography

Lucide (ISC license), inlined as SVG from the `lucide-static` package at
1.75px stroke, 24px grid, `currentColor`. Icons sit in a 44px rounded-square
well (`--teal-wash` ground, `--teal-ink` stroke) on light sections and bare
`--teal-light` on navy.

---

## 7. Accessibility floor

- Every interactive element: 44 x 44px minimum target, visible
  `:focus-visible` ring (2px `--teal`, 2px offset; white on navy).
- Video: muted, `playsinline`, loop, poster fallback, visible pause control,
  paused when offscreen or under reduced motion.
- Modals and drawers: focus trapped, Escape closes, focus returns to trigger,
  background `inert`.
- Language: `<html lang>` switches with EN | ES; every string, alt text and
  aria label exists in both languages.
- No horizontal scroll at any width from 320px up.

---

## 8. Content guardrails (carried over from the master brief)

These outrank visual preference. A design slot whose content is unconfirmed
ships with a clearly marked placeholder, never an invented fact.

1. The hospital's name is **Orange Walk Multicare Hospital**.
2. No "24/7" or 24-hour claim until the hospital confirms it.
3. No accreditation, certification, award or statistic unless supplied.
4. Physicians appear exactly as on the hospital's own roster graphic: name
   and specialty only. No invented credentials, schedules or languages.
5. NHI wording stays exactly as the hospital's own flyer: referrals accepted
   for registered persons in the Orange Walk and Corozal districts.
6. Forms remain front-end demonstrations that transmit nothing.
7. No em dash characters anywhere in copy, code comments or docs.
8. The official crest is never redrawn, recolored, cropped into or
   distorted. Images showing a corrupted crest are not used.

---

## 9. Asset register

Approved for use (genuine photographs or hospital-supplied graphics):

| Asset | Source | Planned use |
|---|---|---|
| Exterior with canopy and signage | earlier upload | Hero image 1, Contact, About |
| Operating theatre | earlier upload | Hero image 2, Surgery center tile |
| CT room, correct crest (1080x1920) | new upload | Hero image 3 and Imaging tile, cropped clear of the baked-in crest |
| Inpatient room | earlier upload | Patient journey, Maternity tile |
| Laboratory bench | earlier upload | Internal Medicine and Lab tile |
| Imaging workstation (anonymized) | earlier upload | Diagnostics spotlight |
| Physician roster, landscape version | new upload | Cropped into eleven circular portraits |
| Official crest | earlier upload | Header, footer |

Held pending a decision (see the build plan):

| Asset | Issue |
|---|---|
| Sunny exterior, wide and tall versions | Wall signs contain garbled text ("ORTHOPEDIC CARY") and the two versions list different specialties, which marks them as AI-edited renders. The signs also name services not otherwise confirmed (eye care, pharmacy, cardiology, ENT, urology services list). |
| CT room, landscape version | The crest reads "ULTICARE HOSPITAL" (letter missing), and the scanner is labeled a different model from the portrait version. Not usable as is. |
| `hero-video.mp4`, `hero-1/2/3.jpg` | Referenced by the brief but not present in the repository or uploads. |

---

## 10. Build plan

Stack decision: stay static HTML, CSS and vanilla JS. The deploy target is a
drag-and-drop upload to an Austere subdomain with no build step, so Tailwind
utilities, Framer Motion and a `/public/media` folder (React conventions in
the brief) are translated into this system: tokens as CSS custom properties,
motion as CSS plus IntersectionObserver, media in `assets/media/`.

### File architecture

```
owm-hospital/
  index.html            redesigned home
  centers.html          Centers of Excellence (replaces services.html; old URL redirects)
  specialists.html      NEW: full eleven-physician directory with filters and booking modal
  patients.html         Patient journey, campus, visiting, insurance and NHI
  about.html, gallery.html, insights.html, article-*.html, contact.html, owm-ai.html
                        reskinned to v2 tokens, content unchanged
  appointment.html      kept as the no-JavaScript fallback for the booking drawer
  assets/
    styles.css          rebuilt on these tokens
    main.js             header, hero, reveals, drawer, modals, filters, mobile bar
    i18n.js             unchanged engine, extended strings
    fonts/              Instrument Serif, DM Sans (woff2)
    icons.svg           Lucide sprite, only the icons used
    media/              hero-video.mp4 (when supplied), hero-1..3, portraits/
    images/             existing optimized photographs
```

### Home page, top to bottom

1. **Emergency strip** (coral, 36px): "Emergency? Call +501 675-2328".
   "24/7" appears only once confirmed, controlled by one setting.
2. **Utility header**, sticky glass: crest and wordmark; Centers,
   Specialists, Patients, About, Contact; tap-to-call emergency desk
   trigger; EN | ES; teal "Book a visit" button.
3. **Hero**, full-bleed: video background under the navy scrim with a
   pause/play toggle, falling back to the exterior photograph until the
   video file arrives. Left: wayfinding label, serif headline ("The best in
   surgical and medical care, close to *home*."), lead line, two actions.
   Right: three stacked glass preview cards (Exterior, Operating theatre,
   CT imaging), each a photo with a one-line caption; hover or focus
   brings a card forward, and on phones they become a swipeable row.
4. **Quick Triage & Patient Bar**, overlapping the hero's bottom edge:
   Book an appointment, Find a specialist, Emergency information, and the
   fourth action pending decision C below.
5. **Centers of Excellence bento**, asymmetric 12-column: Diagnostic
   Imaging (large, CT photo), Surgery (tall, theatre photo), Emergency
   Care, Maternity and Pediatrics, Internal Medicine. Each tile names the
   roster physicians who practice in it.
6. **Standards of care** trust bar on navy, built only from verifiable
   facts: on-site CT imaging, eleven physicians across ten specialties,
   NHI referrals accepted, bilingual English and Spanish care,
   location in Northern Belize. Accreditation slot held for supplied facts.
7. **Meet our specialists**: portrait cards (circle portrait, name,
   specialty tag, center), six shown with "View all eleven"; each card
   opens a consultation request modal (demo, transmits nothing).
8. **Diagnostics spotlight**: CT, X-ray, ultrasound, laboratory, with the
   flyer's stated CT hours flagged for confirmation.
9. **Patient journey and campus**: four-step journey; directions card for
   Mile 56.5 Philip Goldson Highway with Google Maps link; visiting hours
   and insurance/billing panels marked "awaiting hospital confirmation".
10. **NHI band** with the flyer's exact wording.
11. **Footer** on navy.
12. **Mobile bottom bar** (phones only, thumb zone): coral "Call
    emergency" and teal "Book a visit", hidden while the drawer is open.

Global: a slide-over **appointment drawer** reachable from every "Book"
action on every page, with the same fields and privacy rules as today's
form.

### Verification before handoff

Same gate as v1: link and anchor check, EN and ES on every page, no external
requests, no horizontal overflow at 320, 390, 834 and 1440px, reduced-motion
pass, keyboard pass through header, hero, bento, modal and drawer, contrast
spot checks, no em dashes, and refreshed screenshots plus the live preview
artifact.
