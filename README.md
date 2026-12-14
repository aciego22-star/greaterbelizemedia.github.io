# Prospecting tools

Command-line tools that build sales prospect lists. Modes 1–3 use the Google
Places API (New) and read the API key from the `GOOGLE_PLACES_API_KEY`
environment variable — the key is never stored in any file here. Mode 4 uses
free federal data and needs no key at all.

## Setup (once)

```bash
pip install -r requirements.txt
export GOOGLE_PLACES_API_KEY="your-key-here"
```

On Windows, use `setx GOOGLE_PLACES_API_KEY "your-key-here"` once, then open a
new Command Prompt.

Keep `places_search.py` in the same folder as the other tools — they all import it.

---

## Mode 1 — `prospect.py`: businesses with NO website

```bash
python3 prospect.py "Ocala, FL" "immigration attorney"
```

Searches `"{vertical} in {city}"`, follows Google's pagination up to 5 pages
(about 60 results in practice), and writes every business whose listing has no
website to `prospects_{city}_{vertical}.csv`, then prints how many were found,
how many had no website, and the percentage.

## Mode 2 — `belize_signals.py`: businesses WITH websites that target Belize

```bash
python3 belize_signals.py "Chetumal, Quintana Roo, Mexico" "dental clinic"
```

Opposite logic. It keeps businesses that *do* have a website, visits each site,
and looks for evidence that the business markets to Belizean customers.

It runs in two stages, so the quick API part and the slow crawling part can be
run separately:

```bash
# stage 1 only — Places search, writes candidates_{city}_{category}.csv
python3 belize_signals.py "Chetumal, Quintana Roo, Mexico" "hotel" --stage discover

# stage 2 only — reads that file, visits the websites
python3 belize_signals.py "Chetumal, Quintana Roo, Mexico" "hotel" --stage analyze

# both, one after the other (the default)
python3 belize_signals.py "Chetumal, Quintana Roo, Mexico" "hotel"
```

Stage 2 needs unrestricted internet access. If you run it somewhere that
filters outbound traffic, every row comes back
`[not crawled: homepage unreachable or blocked]`.

### What counts as a Belize signal

| Signal | Example |
| --- | --- |
| Belize / Belice / Belizean / Beliceño / Beliceña | "pacientes beliceños" |
| `+501` (Belize country code) | "+501 622-1234" |
| Belize City, Orange Walk, Corozal | "servicio a Orange Walk" |
| An English page on an otherwise Spanish site | `/en/services` in English |
| A link to an English version (`hreflang="en"` or an `/en/` path) | — |

Matching ignores accents and capitals, so `BELICEÑOS` and `beliceno` both hit.
The CSV records which keyword matched and a short snippet of the surrounding
text as evidence, so every flag can be checked by hand.

### Output columns

`belize_signals_{city}_{category}.csv`:

Business Name, Address, Phone, Website, Email, Contact Person, City, Category,
Belize Signal Found, Keyword Matched, Evidence Snippet

Rows that could not be checked say why in the Evidence column — for example
`[not crawled: social media profile]` — so a blank result is never confused with
"we looked and found nothing".

### How it behaves on other people's websites

* Reads public pages only. It never submits forms, logs in, or posts anything.
* **Never sends email.** Outreach is done manually by a person.
* Respects `robots.txt`, including `Crawl-delay`; skips sites that disallow it.
* Waits 1.5 seconds between requests and fetches at most 5 pages per site
  (homepage plus contact/about/services pages).
* Never touches social media platforms. If a business lists a Facebook page as
  its website, the URL is recorded but the page is not fetched.
* Emails are only recorded when the business publishes them on its own site.
  Addresses are never guessed or constructed.

When your team contacts these businesses, follow the marketing rules that apply
in the destination country.

### Checking the tool still works

```bash
python3 belize_signals.py --self-test
```

Runs 16 offline checks of the keyword, language, email, contact-name, social
media and robots.txt logic. No network or API key needed.

---

## Mode 3 — `site_age.py`: websites built before 2020

```bash
python3 site_age.py "Belize City, Belize" "hotel"
python3 site_age.py --input candidates_belize_all.csv --output site_age_belize.csv
```

Reads the same `candidates_{city}_{category}.csv` that mode 2's discover stage
writes, then judges how old each website looks. Two kinds of evidence:

**From the Internet Archive** — the year the site was first and last captured,
and whether today's homepage still matches its 2019 capture. That last check is
the strongest evidence there is: *"your website has not changed since 2019."*

**From the live homepage** — points are added for each dating signal:

| Signal | Points |
| --- | --- |
| No mobile viewport tag (not responsive) | 3 |
| Flash content (Flash died end of 2020) | 3 |
| 1990s/2000s HTML (`<font>`, `<center>`, `<marquee>`, `<frameset>`) | 3 |
| Copyright year before 2020 | 3 |
| Homepage unchanged since its 2019 capture | 3 |
| Universal Analytics `UA-` tag (shut down July 2023) | 2 |
| Dated builder (WordPress 4.x, Joomla 3, Drupal 7, FrontPage, Muse...) | 2 |
| jQuery 1.x / 2.x | 2 / 1 |
| No HTTPS | 2 |
| First archived before 2020 | 2 |
| Internet Explorer compatibility tag | 1 |
| Copyright year 2020-2022 | 1 |

6 or more points reads `likely pre-2020 build`, 3-5 `possibly dated`, under 3
`modern`. Sites that could not be reached read `not checked` with the reason.

**An old domain is not the same as an old site.** A business may have
registered its domain in 2004 and rebuilt the site last year, so the archive
date alone never produces a pre-2020 verdict — it only adds to what the live
page shows. Always open a site before pitching it.

This stage needs unrestricted internet access, to both the business's website
and `web.archive.org`. Archive requests are spaced 2 seconds apart.

```bash
python3 site_age.py --self-test
```

runs 20 offline checks of the scoring, copyright parsing, archive-response
handling and page-comparison logic.

---

## Mode 4 — `fmcsa.py`: owner-operated trucking companies

Finds small trucking carriers from the public FMCSA motor carrier census.
Uses **no Google API quota** — the federal data is free.

```bash
python3 fmcsa.py CA                          # whole state, default slice
python3 fmcsa.py CA --city BAKERSFIELD       # one city
python3 fmcsa.py CA --max-units 1            # strictly one-truck carriers
python3 fmcsa.py CA --max-drivers 2          # strictest owner-operator reading
python3 fmcsa.py --self-test                 # offline check of the logic
```

### Why not Places for this

Google Places has no concept of ownership structure or fleet size, and a
one-truck carrier usually has no storefront, no Google Business Profile and a
residential address. Searching Places for "trucking company" returns brokers,
big fleets, repair shops and CDL schools — not owner-operators.

The FMCSA census carries the field Places lacks: **power units (trucks) and
driver count**. One truck and one driver is the working definition of an
owner-operator.

### How a prospect is qualified

Neither census dataset has a website field, so the **email domain** stands in
for one — no crawling and no API calls:

| Email | Reading | Target |
|---|---|---|
| gmail / yahoo / hotmail / none | no business domain, so no website | **new build** |
| the carrier's own domain | owns a domain, so probably has a site | **rebuild** |

The rebuild file carries a `Website` column derived from that domain, so it
feeds straight into mode 3:

```bash
python3 site_age.py --input prospects_trucking_CA_LOS_ANGELES_has_domain.csv
```

A website is only ever derived from a domain the carrier demonstrably already
uses. No email address is ever guessed or constructed, and nothing is sent.

### Filters applied

| Filter | Default | Why |
|---|---|---|
| `status_code='A'` | on | the census marks roughly a third of records inactive |
| 1–3 power units | on | the owner-operator fleet size |
| MCS-150 filed within 24 months | `--months 24` | biases toward carriers still operating |
| drivers per truck | `--max-drivers-per-unit 3` | drops non-trucking businesses (a water utility with 2 trucks and 10 drivers) while keeping real team-driver carriers |
| hard driver cap | `--max-drivers` (off) | strictest owner-operator reading |
| registration year | `--added-from` / `--added-to` (off) | targets newly started carriers |
| phone published | `--require-phone` (off) | guarantees a way to make contact |

### Registration date is not the filing date

`--added-from` / `--added-to` filter on **`add_date`**, when the carrier first
entered the federal register — the closest thing the data has to when the
business started. That is a different field from `mcs150_date`, and confusing
the two inverts the result:

| Carrier | `add_date` | `mcs150_date` |
|---|---|---|
| `JOSE O HIDALGO` | 2002 | 2025 |
| `LUV1 TRANSPORT LLC` | 2026 | never filed |

Filtering on the filing date would keep the 24-year-old business and throw away
the brand-new one. So when targeting new carriers, pass `--months 0` to switch
the filing-date filter off — a carrier registered this year may not have filed
at all yet:

```bash
python3 fmcsa.py CA --city "LOS ANGELES" \
  --added-from 2025 --added-to 2026 --months 0 \
  --require-phone --single-file
```

`--single-file` writes one combined list instead of splitting it; the
`Email Type` column still shows which carriers own a domain.

### Two data quirks worth knowing

* Numeric fields are stored as **text**, so the queries cast them
  (`nbr_power_unit::number`) or the portal rejects the comparison.
* `add_date` and `mcs150_date` are **text in `DD-MON-YY` form** (`12-FEB-26`),
  not dates, so a date comparison in the query would silently return nonsense
  and sorting that text puts 2002 above 2026. Both are parsed in Python
  instead, and output carries a `Registered` column in `YYYY-MM-DD` form that
  sorts correctly in a spreadsheet, plus `Years Registered`.
* The two-digit year needs a century. Carrier registrations run back to the
  1970s, so `74` is 1974, not 2074: any year that would land in the future is
  read as last century's. Output is sorted newest registration first, on the
  reasoning that a carrier trading twenty years without a website has already
  decided it does not need one.

The portal throttles anonymous callers (HTTP 429) quite aggressively. The
tool backs off and retries, and a year range is pushed into the query so a
narrow slice downloads only the carriers it needs. Carriers are fetched
first, and the status lookup then picks whichever strategy fits the scope: for
a narrow slice it asks about only those DOT numbers in batches, and for a broad
one it filters the census server-side and pages it. A statewide pull of 19,000
carriers is 3 requests that way instead of 64. A status lookup that cannot be
completed returns "unknown" rather than a partial answer, because absence from
a partial active-set reads as "inactive" and would silently drop every carrier
on a page that was never fetched; the run then keeps its prospects and says so. A free Socrata app token in `SOCRATA_APP_TOKEN` lifts
the rate limit and is worth setting for repeated runs.

### Checking the tool still works

```bash
python3 fmcsa.py --self-test
```

runs 124 offline checks of the email classification, website derivation,
date parsing, fleet-size filters, status handling and de-duplication.

---

## Mode 5 — `haulers.py`: who can actually be found by searching

Splits a carrier list into businesses whose customers search for them and
broker-fed freight carriers, because the two need different pitches.

```bash
python3 haulers.py prospects_trucking_CA_no_site.csv
python3 haulers.py --self-test
```

A website does not win freight — loads come from load boards, brokers and
direct shipper contracts. So for a general freight carrier, "you need a
website" argues against the industry, which is why so many have gone twenty
years without one and are not wrong.

But a carrier list is not all freight carriers. A tow truck, a mover, a tree
service and a pool company all register with FMCSA because they run trucks,
and their customers do search for them. The business name sorts one from the
other, and each row is labelled:

| Customer | Meaning | Pitch |
|---|---|---|
| `consumer` | a member of the public searches and calls | website |
| `trade` | a GC or site manager finds and vets them | website |
| `freight` | fed by brokers and load boards | AI phone agent |

Patterns are ordered most-specific first, so "A1 TOWING AND CONSTRUCTION"
lands in towing rather than construction. Word boundaries matter: `TOWER` must
not match `TOW`, and `STREET` must not match `TREE` — both are in the tests.

Reads only a CSV `fmcsa.py` already wrote. No network, no cost.

### Checking the tool still works

```bash
python3 haulers.py --self-test
```

runs 27 offline checks of the segment patterns, the ordering rule, the word
boundaries, and that freight carriers are never tagged as searchable.

---

## Cost

Modes 1–3 request only four fields (name, address, phone, website). Two of
those — `nationalPhoneNumber` and `websiteUri` — are **Enterprise trigger
fields**, and a field mask is billed at the highest tier it touches, so these
searches bill as **Places API Text Search Enterprise**:

| SKU | Free per month | Per 1,000 after that |
|---|---|---|
| Text Search Essentials (IDs only) | unlimited | free |
| Text Search Pro | 5,000 | $32.00 |
| **Text Search Enterprise** ← our field mask | **1,000** | **$35.00** |

Free allowances are per SKU, per month; the old $200 monthly credit was
replaced by them. So the headroom is **1,000 requests a month, then about
$0.035 each**. One city/vertical search uses about 3 requests (Google caps Text
Search near 60 results however many pages are requested), which is roughly
**330 free searches a month**.

Dropping `nationalPhoneNumber` and `websiteUri` from the field mask would move
these searches to a cheaper tier — but mode 1 needs `websiteUri` to tell who
has no website, so the Enterprise tier is the cost of the question.

**Mode 4 costs nothing.** FMCSA data is free and has no per-request charge.
