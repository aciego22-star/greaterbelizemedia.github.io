#!/usr/bin/env python3
"""Shared shell for the NATFISH pages: head, header, footer, components.

Imported by build_pages.py. The generated .html files are the deliverable and
can be hand-edited afterwards.

Accuracy tiers used throughout:
  VERIFIED FACT              supported by the research sources in the brief
  DESIGN / COPY TREATMENT    presentation, no factual claim
  CLIENT CONFIRMATION REQ.   never written onto a public page, see INTERNAL-NOTES
"""

import datetime
import hashlib
import json
import pathlib
import re

from build_icons import icon

SITE = "NATFISH"

# --------------------------------------------------------- cache busting --
#
# WHY THIS EXISTS. netlify.toml serves /assets/* with
# `max-age=31536000, immutable`, and `immutable` means exactly that: the
# browser is told never to revalidate for a year. With stable filenames, a
# returning visitor therefore keeps the CSS and JavaScript they first
# downloaded no matter what is deployed afterwards. The HTML updates (it is
# max-age=0), but it keeps pointing at the same asset URLs, so the update
# never lands. That is not hypothetical - it is what made a freshly deployed
# site look unchanged in one browser and correct in another.
#
# A content hash in the query string fixes it without giving up the caching:
# the URL changes only when the bytes change, so an unchanged asset stays
# cached for a year and a changed one is a different URL and is fetched.
#
# The hash is read from disk AT BUILD TIME, so `python3 tools/build_pages.py`
# has to be the LAST step after editing any stylesheet or script. Running it
# first would stamp the previous hash. make-netlify-zip.sh verifies this
# before packaging and refuses to build a zip with stale hashes.

ASSETS = pathlib.Path(__file__).resolve().parent.parent


def asset(rel):
    """`assets/css/natfish.css` -> `assets/css/natfish.css?v=<8 hex>`.

    A missing file returns the plain path rather than failing the build: the
    generators must still run on a checkout that has not built its derivatives
    yet, and a missing stylesheet is a louder failure elsewhere anyway.
    """
    path = ASSETS / rel
    if not path.is_file():
        return rel
    digest = hashlib.sha256(path.read_bytes()).hexdigest()[:8]
    return f"{rel}?v={digest}"

# The exact registered name supplied by the client for V2. The earlier build
# carried an apostrophe-and-hyphen spelling of the middle two words, which is
# not how the co-operative writes its own name.
LEGAL = "National Fishermen Producers Co-operative Society Ltd."
# The legal name already ends in a full stop, so anywhere it is followed by
# sentence punctuation we use the trimmed form and add a single period.
LEGAL_NO_DOT = LEGAL.rstrip(".")

# ---------------------------------------------------------------- contacts --
# Client-verified in the V2 update. The V1 build's directory-sourced BTL email
# address and its temporary concept WhatsApp routing number are both retired,
# and neither literal value may reappear anywhere in the project.

GM_NAME = "Ms. Denise O&rsquo;Brien"
GM_TITLE = "General Manager"
GM_EMAIL = "deniseobrien125@gmail.com"

TEL_DISPLAY = "+501 227-3165"
TEL_HREF = "+5012273165"
TEL2_DISPLAY = "+501 227-8039"
TEL2_HREF = "+5012278039"
MOBILE_DISPLAY = "+501 628-1449"
MOBILE_HREF = "+5016281449"
WHATSAPP = "5016281449"

EMAIL = "nationalfishermen@gmail.com"
ADDRESS = "#1 Angel Lane, Belize City, Belize"
# Supplied by the client, and the only opening hours the site has ever claimed:
# the fabricated hours on the V1 storefront image were one of the reasons that
# image had to be destroyed.
#
# Two schedules, not one. The office and the market keep different Saturday and
# weekday closing times, and a visitor planning a trip to Angel Lane needs the
# market times, not the office's.
OFFICE_HOURS = [
    ("Monday to Friday", "8:00 a.m. to 5:00 p.m."),
    ("Saturday", "8:00 a.m. to 12:00 p.m."),
]
MARKET_HOURS = [
    ("Monday to Friday", "8:00 a.m. to 4:30 p.m."),
    ("Saturday", "8:00 a.m. to 11:30 a.m."),
]

# The one-line form, for a sentence that has room for the weekday office hours
# and nothing more. Everywhere with room for the full picture uses the lists.
HOURS = "Monday to Friday, 8:00 a.m. to 5:00 p.m."

# ------------------------------------------------------- holiday notice --
#
# TEMPORARY. This is dated content and it goes stale on 4 January 2027, the
# morning regular hours resume. Set HOLIDAY_NOTICE_ACTIVE to False and rebuild
# and the band disappears from every page that carries it; nothing else has to
# be touched and the dates below can stay for next year's reference.
#
# PROVENANCE. The schedule is the client's, given by Ms. Denise O'Brien by
# email on 14 December 2026 in reply to a direct question about hours for the
# rest of the year. The dates and times are hers exactly. The WEEKDAY NAMES
# are ours, worked out from the calendar rather than supplied, and they check
# out against the schedule: the two half days fall on Thursdays, the two
# closures run Friday and Saturday, and both "resume regular hours" days are
# Mondays with a Sunday in between that the co-operative does not open on
# anyway.
#
# The greeting is approved and its SCOPE is approved too. The client was asked
# whether the message could thank members, customers and partners, wish them a
# Merry Christmas and a prosperous New Year, AND outline what to expect next
# year. The reply approved the first three and refused the last: "no what to
# expect next year tho". So there is no forward-looking sentence here, and one
# must not be added without asking again.
HOLIDAY_NOTICE_ACTIVE = True

# When the notice takes ITSELF down, with nobody rebuilding anything.
#
# Midnight at the start of Monday 4 January 2027, Belize time, which is the
# morning regular hours resume and the moment the schedule below stops being
# true. Belize is UTC-6 all year, so that is 06:00 UTC, and it is carried into
# the page as epoch milliseconds rather than a date string: the browser then
# does a single integer comparison and no timezone parsing, which is the part
# that goes wrong.
#
# This is a CLIENT-SIDE expiry, so it rests on the visitor's own clock. A
# device set to the wrong year sees the wrong thing, which is the price of
# expiring without a rebuild. HOLIDAY_NOTICE_ACTIVE is still the real switch:
# setting it to False and rebuilding removes the markup altogether rather than
# hiding it.
HOLIDAY_ENDS = datetime.datetime(2027, 1, 4, 6, 0, 0,
                                 tzinfo=datetime.timezone.utc)
HOLIDAY_ENDS_MS = int(HOLIDAY_ENDS.timestamp() * 1000)
HOLIDAY_ENDS_HUMAN = "Monday 4 January 2027, 00:00 Belize time"

HOLIDAY_NOTICE = {
    "eyebrow": "Season&rsquo;s greetings",
    "heading": "Holiday hours at NatFish",
    "message": (
        "The co-operative thanks its members, its customers and its partners "
        "for their continued support throughout the year, and wishes everyone "
        "a Merry Christmas and a prosperous New Year."
    ),
    "intro": (
        "The office and the seafood market keep the hours below over "
        "Christmas and New Year. Regular hours apply on every other day."
    ),
    "schedules": [
        ("Christmas", [
            ("Thursday 24 December", "Closing at 12:00 p.m."),
            ("Friday 25 December", "Closed"),
            ("Saturday 26 December", "Closed"),
            ("Monday 28 December", "Regular hours resume"),
        ]),
        ("New Year", [
            ("Thursday 31 December", "Closing at 12:00 p.m."),
            ("Friday 1 January", "Closed"),
            ("Saturday 2 January", "Closed"),
            ("Monday 4 January", "Regular hours resume"),
        ]),
    ],
}


def holiday_block(*, heading_id, heading_level="h2"):
    """The holiday hours and the season's greeting, as one block.

    Returns "" when the notice is switched off, so every call site empties
    itself at once rather than each page needing its own guard.

    The schedules reuse the `.hours` list the Contact page already uses for
    regular opening times, so a visitor reads the holiday dates in the same
    shape as the hours directly beside them.
    """
    if not HOLIDAY_NOTICE_ACTIVE:
        return ""
    n = HOLIDAY_NOTICE
    cards = []
    for label, rows in n["schedules"]:
        items = "\n                ".join(
            f"<div><dt>{day}</dt><dd>{time}</dd></div>" for day, time in rows)
        cards.append(
            f'<div class="hours">\n'
            f'                <p class="hours__label">{label}</p>\n'
            f'                <dl class="hours__list">\n'
            f'                {items}\n'
            f'                </dl>\n'
            f'              </div>')
    schedules = "\n              ".join(cards)
    return f"""<div class="holiday reveal">
            <div class="holiday__intro">
              <span class="eyebrow">{n['eyebrow']}</span>
              <{heading_level} id="{heading_id}">{n['heading']}</{heading_level}>
              <p class="holiday__message">{n['message']}</p>
              <p class="holiday__intro-note">{n['intro']}</p>
            </div>
            <div class="holiday__schedules">
              {schedules}
            </div>
          </div>"""


# The pop-up copy. Separate from HOLIDAY_NOTICE's because the band on the page
# is read in passing and this is read once, deliberately, by someone who has
# just had it put in front of them.
#
# WHAT IS NOT HERE. The client asked, by email on 14 December, whether the
# seasonal message could also "outline what they can expect from us next
# year", and the answer was no: "no what to expect next year tho". So there is
# no line here promising bigger and better things in 2027, however natural it
# would read. If that changes, the client has to say so first.
GREETING = {
    "script": "Merry Christmas and a Happy New Year",
    "heading": "Season&rsquo;s greetings from NatFish",
    "lead": (
        "From the management and staff of National Fishermen Producers "
        "Co-operative Society Ltd. to our members, our customers and our "
        "partners: warm greetings this festive season."
    ),
    "hours_intro": "Please note our opening hours over the holidays.",
    "thanks": (
        "Thank you for your patronage throughout 2026, and for the support "
        "you have shown the co-operative here on our website. We look "
        "forward to welcoming you back in the New Year."
    ),
    "close": "Close",
    "close_label": "Close the seasonal greeting",
}


def greeting_dialog():
    """The seasonal greeting, as a modal shown once the page has painted.

    A native <dialog> opened with showModal(), not a hand-rolled overlay. That
    is what gives the focus trap, Escape to dismiss, the inert background and
    the backdrop, none of which are worth reimplementing and all of which are
    easy to get subtly wrong. The markup is inert and invisible until the
    script opens it, so a visitor with JavaScript off sees the page exactly as
    it is - the same hours are on the page itself, so nothing is lost.

    Returns "" when the notice is switched off, which also drops the script
    tag that drives it.
    """
    if not HOLIDAY_NOTICE_ACTIVE:
        return ""
    g = GREETING
    cards = []
    for label, rows in HOLIDAY_NOTICE["schedules"]:
        items = "\n              ".join(
            f"<div><dt>{day}</dt><dd>{time}</dd></div>" for day, time in rows)
        cards.append(
            f'<div class="hours">\n'
            f'              <p class="hours__label">{label}</p>\n'
            f'              <dl class="hours__list">\n'
            f'              {items}\n'
            f'              </dl>\n'
            f'            </div>')
    schedules = "\n            ".join(cards)
    # Three parts, not one: a corner close that never scrolls away, a body
    # that scrolls when it has to, and a foot that keeps the dismiss button on
    # screen. The card is taller than a short laptop window and much taller
    # than a phone, and a modal whose only way out has scrolled off the bottom
    # is a trap.
    return f"""
  <dialog class="greeting" id="greeting" aria-labelledby="greeting-h">
    <button type="button" class="greeting__close" data-greeting-close
            aria-label="{g['close_label']}">
      <span aria-hidden="true">&times;</span>
    </button>

    <div class="greeting__body">
      <img class="greeting__logo" src="{asset('assets/img/natfish-logo-400.png')}"
           width="{LOGO_W}" height="{LOGO_H}" alt="{LEGAL_NO_DOT}" loading="lazy" decoding="async">

      <p class="greeting__script">{g['script']}</p>
      <h2 class="visually-hidden" id="greeting-h">{g['heading']}</h2>

      <p class="greeting__lead">{g['lead']}</p>

      <p class="greeting__hours-intro">{g['hours_intro']}</p>
      <div class="greeting__schedules">
            {schedules}
      </div>

      <p class="greeting__thanks">{g['thanks']}</p>
    </div>

    <div class="greeting__foot">
      <button type="button" class="btn btn--primary greeting__dismiss" data-greeting-close>{g['close']}</button>
    </div>
  </dialog>
"""


def holiday_expiry_script():
    """Marks the document when the season is over, before anything paints.

    Inline and in the head on purpose. An external or deferred script runs
    after the HTML is parsed, so the band would paint and then vanish, which
    is a worse thing to show than either state. This runs first and sets an
    attribute the stylesheet keys on, so the band is never painted at all
    after the cutoff.

    The attribute, not a class: `no-js` already uses the class list on the
    same element and this has nothing to do with it.

    With JavaScript off nothing is set and the notice stays visible. That is
    the right way round. Before the cutoff, which is the whole point of the
    notice, everyone sees the hours including anyone without scripting; after
    it, a visitor with no JavaScript sees a stale band until the next rebuild,
    and that is a far smaller audience than the one the notice is for.
    """
    if not HOLIDAY_NOTICE_ACTIVE:
        return ""
    return (
        "  <!-- The seasonal notice takes itself down at "
        f"{HOLIDAY_ENDS_HUMAN}. -->\n"
        "  <script>"
        f"if(Date.now()>={HOLIDAY_ENDS_MS})"
        "document.documentElement.dataset.seasonOver=\"1\";"
        "</script>\n"
    )


def greeting_script():
    """The one script tag the greeting needs, and only while it is up."""
    if not HOLIDAY_NOTICE_ACTIVE:
        return ""
    return f"\n  <script src=\"{asset('assets/js/natfish-greeting.js')}\" defer></script>"


def holiday_section():
    """The holiday block as a section of its own, for the homepage."""
    if not HOLIDAY_NOTICE_ACTIVE:
        return ""
    return f"""
    <section class="section section--sand holiday-band" aria-labelledby="holiday-h">
      <div class="container">
        {holiday_block(heading_id="holiday-h")}
      </div>
    </section>
"""
MAPS = ("https://www.google.com/maps/search/?api=1&amp;query="
        "%231+Angel+Lane%2C+Belize+City%2C+Belize")

# ------------------------------------------------------------------ facts --
# Every figure below was supplied by the client for V2 and is safe to publish.
# "since 1966" is used in copy rather than a computed age, which would go stale.

FOUNDED_DATE = "29 April 1966"
FOUNDED_ISO = "1966-04-29"
MEMBERS = "636"
COMMITTEE = "seven"
MARKETS = ("the United States, Canada, Mexico, the West Indies, Taiwan "
           "and Australia")

VIDEO_ID = "4FoxQom2WFQ"
VIDEO_TITLE = "The National Fishermen Co-operative of Belize"
VIDEO_SOURCE = "Ocean Link"

SRC_FISHWISE = "https://fishwise.org/dive-deeper/resource/belize-fisheries-the-story-of-the-national-fishermens-co-operative-in-belize/"
SRC_FISHERYPROGRESS = "https://fisheryprogress.org/sites/default/files/documents_tasks/FINAL%20REPORT-NFC-INSTITUTIONAL-STRENGTHENING.pdf"
SRC_FISHSOURCE = "https://www.fishsource.org/fip_page/1184"
SRC_BELTRAIDE = "https://www.facebook.com/BELTRAIDE/"
SRC_FISHERIES_DEPT = "https://www.facebook.com/FisheriesDepartmentBelize/"

NAV = [
    ("Home", "index.html"),
    ("About NATFISH", "about.html"),
    ("Seafood &amp; Services", "seafood-services.html"),
    ("Seafood Seasons", "seafood-seasons.html"),
    ("Responsible Fisheries", "responsible.html"),
    ("What&rsquo;s New", "news.html"),
    ("Insights", "insights.html"),
    ("Gallery", "gallery.html"),
    ("NATFISH AI", "natfish-ai.html"),
    ("Contact", "contact.html"),
]

BUYER_CTA = "contact.html#order"

LOGO_ALT = "NATFISH &ndash; National Fishermen Producers Co-operative Society Ltd."

# ----------------------------------------------------------------- images --
# Two tiers, and the distinction is editorial, not technical.
#
# OFFICIAL  ten photographs supplied by the General Manager. These document
#           NATFISH's own people, rooms and product, so their alt text names
#           NATFISH directly.
# PRODUCTS  packaging photographs recreated from an older pamphlet. They are
#           not a record of a specific day or a named person, so their captions
#           stay generic and never assert a date, an employee or a shipment.

OFFICIAL = "assets/img/official"
PRODUCTS = "assets/img/products"
# The three approved homepage hero images. Separate folder because their
# provenance is different: these are illustrative sea-and-boat photographs from
# the original concept pack, not photographs the General Manager supplied of
# NATFISH's own people and rooms. Their alt text follows the concept-imagery
# rule from the original brief and never asserts that a person, vessel or catch
# belongs to NATFISH.
CONCEPT = "assets/img/concept"

# Every hero stem that lives in concept/ rather than official/. One is left:
# `hero-2-boat-leaving-harbour`, which is no longer a carousel slide but is
# still built because the Gallery's video facade uses it as a poster. Anything
# else named `hero-*` is the client's own photography.
HERO_CONCEPT = {"hero-2-boat-leaving-harbour"}

# GALLERY  ten photographs the client supplied for the Gallery page, already
#          standardised by them to 1600x1200 and sorted into three named
#          classifications. Their own folder because the supplied filenames
#          collide numerically with official/, and because two of them carry
#          "belizean-pride" in the name, which img_dir() otherwise routes to
#          products/ - the folder for recreations rather than photographs.
GALLERY = "assets/img/gallery"

# Intrinsic dimensions of the largest derivative, written by
# tools/process-v2-images.py. Carried into width/height on every <img> so no
# image can shift the layout while it loads.
from v2_dims import DIMS  # noqa: E402
from hero_dims import HERO_DIMS, HERO_TIERS_BY_STEM  # noqa: E402
from gallery_dims import (GALLERY_DIMS, GALLERY_GROUPS,  # noqa: E402
                          GALLERY_TIERS)
from news_dims import NEWS_DIMS  # noqa: E402
from about_dims import ABOUT_DIMS, ABOUT_TIERS  # noqa: E402
from miami_dims import MIAMI_DIMS, MIAMI_TIERS  # noqa: E402
from miami_hero_dims import MIAMI_HERO_DIMS, MIAMI_HERO_TIERS  # noqa: E402
from banner_dims import BANNER_DIMS, BANNER_TIERS  # noqa: E402

DIMS = {**DIMS, **HERO_DIMS, **GALLERY_DIMS, **NEWS_DIMS, **ABOUT_DIMS,
        **MIAMI_DIMS, **MIAMI_HERO_DIMS, **BANNER_DIMS}

# The two Miami hero slides were processed on their own, so their tiers arrive
# in their own table rather than in hero_dims.py. hero_tiers() reads one dict,
# so they are folded in here instead of being a second lookup at the call site.
HERO_TIERS_BY_STEM = {**HERO_TIERS_BY_STEM, **MIAMI_HERO_TIERS}


# The Miami collection reads its tiers through the same table picture() already
# consults, but stays OUT of GALLERY_GROUPS: that dict is what builds the
# filterable grid, and these nine live in their own event section instead.
GALLERY_TIERS = {**GALLERY_TIERS, **MIAMI_TIERS}

# A photo credit, not a disclaimer. The four Belizean Pride carton photographs
# in products/ are recreations built from NATFISH product material rather than
# documentary shots, so the pages that show them say so in one plain sentence.
# Everything else on the site is a real photograph.
RECREATION_NOTE = (
    "Lobster and conch packaging photographs were recreated from NATFISH "
    "product material."
)

ALT = {
    # ---- Miami 2026, the Americas Food & Beverage Show ----
    # Captions supplied in the client's manifest and used verbatim, in both
    # languages. They describe only what is visible: no name, title or role
    # is attached to anyone in these photographs, and nothing is claimed
    # about orders, buyers or agreements.
    "miami-2026-product-display-qr":
        "NATFISH exhibition display featuring Belizean Pride seafood, a model sailboat and QR-code information cards.",
    "miami-2026-delegation-at-booth":
        "NATFISH representatives and partners at the Belize Country Pavilion in Miami.",
    "miami-2026-representatives-at-show":
        "Three NATFISH representatives at the Americas Food &amp; Beverage Show 2026.",
    "miami-2026-conversation-with-attendee":
        "Exhibition visitors learn about NATFISH and Belizean Pride products at the booth.",
    "miami-2026-team-at-exhibition":
        "NATFISH representatives at their display inside the international trade exhibition.",
    "miami-2026-belizean-pride-booth":
        "Belizean Pride seafood packaging, traditional sailboat and representatives at NATFISH&rsquo;s stand.",
    "miami-2026-show-conversation":
        "A NATFISH representative speaks with an attendee beside the Belize flag and model sailboat.",
    "miami-2026-delegation-in-miami":
        "NATFISH delegates photographed together during their visit to Miami.",
    "miami-2026-convention-center":
        "NATFISH delegation outside the Miami Beach Convention Center.",

    # Four delegates beside the show's own welcome, thank-you and show-rules
    # boards. Described as what it is - attendees at event signage - because
    # the package is explicit that it is not a booth or a product display, and
    # because no title or name is attached to anyone in it beyond the one the
    # client has confirmed in the article copy.
    "news-americas-food-beverage-show-2026":
        "Four members of the NATFISH delegation standing beside the welcome "
        "signage at the Americas Food &amp; Beverage Show 2026 in Miami.",

    # The two crops of the About hero are the same photograph, so they carry
    # the same description. It says what is in the frame and nothing more: the
    # sign on the gable is the co-operative's own, which is the whole reason
    # this photograph can open the page about who NATFISH is.
    "about-facility":
        "The NATFISH premises in Belize: a timber-clad upper floor above a "
        "pink shipping-container ground floor, with the National Fishermen "
        "Producers Co-operative Society Limited sign on the gable and the "
        "receiving bay open behind the gate.",
    "01-lobster-packing-team-wide":
        "NATFISH workers in hairnets, masks and aprons preparing lobster along a "
        "stainless steel bench in the co-operative&rsquo;s processing room.",
    "02-lobster-packing-line-portrait":
        "NATFISH workers bagging lobster tails and packing them into cartons at "
        "the end of the processing line.",
    "03-lobster-processing-room-wide":
        "A wide view of the NATFISH processing hall, with workers at stainless "
        "benches and packing cartons stacked along the wall.",
    "04-fresh-conch-processing-closeup":
        "Freshly landed queen conch meat spread across a stainless steel table "
        "during processing at NATFISH.",
    "05-lobster-tail-packing-boxes":
        "Individually bagged lobster tails being packed into cartons at NATFISH.",
    "06-lobster-tail-packing-close":
        "A close view of gloved hands placing bagged lobster tails into a carton.",
    "07-lobster-washing-station":
        "NATFISH workers in aprons and gloves rinsing lobster at the stainless "
        "washing station.",
    "08-lobster-weighing-and-sorting":
        "A NATFISH worker weighing lobster on a digital scale beside sorting bins.",
    # Corrected: the client confirmed this tray holds tails, not whole lobster.
    "09-lobster-processing-table":
        "NATFISH workers sorting spiny lobster tails across a stainless "
        "processing table.",
    "10-cold-storage-room":
        "Racked trays inside the NATFISH cold storage room, cold vapour drifting "
        "between the shelves.",
    "news-food-taipei-2026-delegation":
        "National Fishermen delegation at Food Taipei Mega Shows 2026 in Taiwan.",
    "hero-lobster-diver-dock":
        "A diver walking along a wooden dock with a string of freshly caught "
        "spiny lobster in one hand and his fins in the other.",
    "hero-lobster-boat-catch":
        "Two fishers aboard a skiff tied up at a dock, a morning catch of spiny "
        "lobster filling the hull and packed into crates.",
    "hero-diver-lobster-catch":
        "A diver in a wetsuit standing in open turquoise water, holding a "
        "spiny lobster up by its antennae.",
    "hero-belizean-pride-range":
        "Belizean Pride packaging beside the NATFISH mark: a carton of "
        "wild-caught Caribbean spiny lobster, a box of spiny lobster head meat "
        "and individually wrapped tails.",
    "hero-trade-show-stand":
        "A seafood trade show stand hung with Belizean Pride banners, four "
        "people in matching shirts standing behind a table of spiny lobster "
        "and conch cartons.",
    # The two Miami 2026 slides. Neither names anyone: the co-operative has
    # not supplied names or roles for these photographs, so the alt text says
    # what a sighted visitor sees and stops there.
    "hero-miami-delegation":
        "Four NATFISH delegates in matching light blue shirts bearing the "
        "co-operative crest, standing together on a palm lined street in "
        "Miami Beach.",
    "hero-miami-representative-sailboat":
        "A NATFISH representative seated at the exhibition stand beside a "
        "model Belizean sailboat flying two Belize flags.",
    # The two page banners. This alt text is the client's own, supplied with
    # the artwork and used verbatim, the same rule the gallery set follows.
    "banner-seafood-services":
        "Belizean Pride lobster and conch seafood products by NATFISH, from "
        "our fishermen to your table.",
    "banner-whats-new-conch":
        "Belizean Pride queen conch frozen raw meat product box.",
    "hero-2-boat-leaving-harbour":
        "A small fishing boat heading out of the harbour past moored skiffs and "
        "the waterfront.",
    # ---- the client's supplied gallery set --------------------------------
    # Alt text and captions below are the client's own words, supplied with the
    # images and used verbatim. Do not paraphrase them: they are the client's
    # statement about their own photographs, and three of them name NATFISH
    # directly, which is theirs to assert and not ours.
    "01-lobster-fisher-boat-catch":
        "Belizean lobster fisher aboard a boat filled with a fresh spiny "
        "lobster catch",
    "02-lobster-harvest-boat":
        "Two Belizean lobster fishers displaying their catch aboard a harvest "
        "boat",
    "03-belizean-pride-frozen-lobster-10kg":
        "Belizean Pride wild-caught Caribbean spiny lobster in a 10-kilogram box",
    "04-belizean-pride-lobster-head-meat":
        "Belizean Pride packaged spiny lobster head meat",
    "05-frozen-fish-fillets-box":
        "Individually packaged frozen fish fillets prepared for distribution",
    "06-frozen-fish-portions-box":
        "Individually packaged frozen fish portions in a distribution box",
    "07-belizean-pride-exhibition-display":
        "Belizean Pride lobster and conch products displayed at an "
        "international exhibition",
    "08-natfish-delegation-black-uniforms":
        "NATFISH representatives standing behind a Belizean Pride product "
        "display",
    "09-natfish-delegation-white-uniforms":
        "NATFISH delegation in white uniforms behind a Belizean Pride "
        "exhibition display",
    "10-natfish-team-group":
        "NATFISH team members and partners gathered for a group photograph",
    "01-belizean-pride-lobster-cases":
        "Cartons of frozen Belizean spiny lobster tails packed for cold storage.",
    "02-belizean-pride-orange-lobster-tails":
        "A carton of individually bagged cooked spiny lobster tails.",
    # Corrected: the client confirmed this carton holds whole raw lobster. The
    # filename still says "tails" because it is referenced from the generated
    # dimension tables; the description is what the page actually reads out.
    "03-belizean-pride-raw-lobster-tails":
        "A carton of whole raw spiny lobster, frozen and packed for market.",
    "04-wild-caught-frozen-conch":
        "A carton of frozen queen conch meat, bagged for shipping.",

    # The second supplied gallery delivery. Alt text is the client's own, used
    # word for word: it describes only what is visible, names nobody, and
    # claims no date, location, title or outcome.
    "lionfish-fillets-4x3":
        "Frozen lionfish fillets individually packaged in a white food-grade "
        "tray.",
    "fisherman-two-spiny-lobsters":
        "Belizean fisher seated on a boat and holding two Caribbean spiny "
        "lobsters.",
    "coastal-fishing-structures":
        "Wooden fishing structures in coastal water beside mangroves in "
        "Belize.",
    "fisherman-spiny-lobster":
        "Belizean fisher standing at sea and holding a Caribbean spiny "
        "lobster.",
    # "NatFish", not "NATFISH", in these three: the client supplied the exact
    # wording and has asked for the mixed-case form in ordinary copy, reserving
    # the all-caps form for the logo. Their strings ship unaltered.
    "natfish-food-taipei-2026":
        "Four NatFish representatives at the Food Taipei Mega Shows 2026 "
        "display.",
    "natfish-workshop":
        "NatFish representatives seated around a conference table during a "
        "workshop.",
    "natfish-workshop-group":
        "NatFish participants standing together for a group photograph after "
        "a workshop.",

    # The third delivery. Alt text is the client's own, word for word. Two
    # things it deliberately does not say: the fish one fisher is holding is
    # not named as a species, because NATFISH has not confirmed what it is,
    # and the loaded container is described as transport, not as an export.
    "spiny-lobster-catch-on-boat":
        "Fishers aboard a boat handling a large catch of Caribbean spiny "
        "lobsters.",
    "spiny-lobster-handling-at-sea":
        "Gloved fishers handling Caribbean spiny lobsters aboard a boat.",
    "lobster-catch-and-transport-crates":
        "Caribbean spiny lobsters and ventilated transport crates inside a "
        "fishing boat.",
    "fisher-with-catch-in-belizean-waters":
        "Fisher in clear Caribbean water holding a freshly caught fish.",
    "fisherman-at-sea":
        "Belizean fisherman standing aboard a fishing vessel at sea.",
    "belizean-pride-packaged-products":
        "Boxes of Belizean Pride seafood products arranged for distribution.",
    "seafood-shipment-cold-storage":
        "Sealed seafood cartons stacked inside a refrigerated transport "
        "compartment.",
}

# The client's supplied gallery captions, used verbatim and already punctuated.
# Kept apart from SHORT because SHORT entries are label fragments that the
# gallery template ends with a full stop of its own; these are finished
# sentences and must not have one appended.
CAPTION = {
    "miami-2026-product-display-qr":
        "NATFISH exhibition display featuring Belizean Pride seafood, a model sailboat and QR-code information cards.",
    "miami-2026-delegation-at-booth":
        "NATFISH representatives and partners at the Belize Country Pavilion in Miami.",
    "miami-2026-representatives-at-show":
        "Three NATFISH representatives at the Americas Food &amp; Beverage Show 2026.",
    "miami-2026-conversation-with-attendee":
        "Exhibition visitors learn about NATFISH and Belizean Pride products at the booth.",
    "miami-2026-team-at-exhibition":
        "NATFISH representatives at their display inside the international trade exhibition.",
    "miami-2026-belizean-pride-booth":
        "Belizean Pride seafood packaging, traditional sailboat and representatives at NATFISH&rsquo;s stand.",
    "miami-2026-show-conversation":
        "A NATFISH representative speaks with an attendee beside the Belize flag and model sailboat.",
    "miami-2026-delegation-in-miami":
        "NATFISH delegates photographed together during their visit to Miami.",
    "miami-2026-convention-center":
        "NATFISH delegation outside the Miami Beach Convention Center.",

    "01-lobster-fisher-boat-catch":
        "A Belizean lobster fisher displaying part of a fresh harvest.",
    "02-lobster-harvest-boat":
        "Lobster fishers displaying their catch aboard a harvest boat.",
    "03-belizean-pride-frozen-lobster-10kg":
        "Belizean Pride wild-caught Caribbean spiny lobster.",
    "04-belizean-pride-lobster-head-meat":
        "Belizean Pride spiny lobster head meat.",
    "05-frozen-fish-fillets-box":
        "Frozen fish fillets prepared for distribution.",
    "06-frozen-fish-portions-box":
        "Frozen fish portions prepared for distribution.",
    "07-belizean-pride-exhibition-display":
        "Belizean Pride products presented at an international exhibition.",
    "08-natfish-delegation-black-uniforms":
        "NATFISH representatives presenting Belizean Pride products.",
    "09-natfish-delegation-white-uniforms":
        "The NATFISH delegation representing Belizean seafood products.",
    "10-natfish-team-group":
        "NATFISH team members and partners.",

    # The second delivery, captions used word for word from the client's table.
    "lionfish-fillets-4x3": "Packaged frozen lionfish fillets.",
    "fisherman-two-spiny-lobsters":
        "A Belizean fisher holding two Caribbean spiny lobsters at sea.",
    "coastal-fishing-structures":
        "Coastal fishing structures near mangroves in Belize.",
    "fisherman-spiny-lobster":
        "A Belizean fisher with a Caribbean spiny lobster.",
    "natfish-food-taipei-2026":
        "NatFish representatives at Food Taipei Mega Shows 2026.",
    "natfish-workshop": "NatFish representatives participating in a workshop.",
    "natfish-workshop-group":
        "NatFish participants gathered after a workshop.",

    # The third delivery, captions used word for word from the client's table.
    "spiny-lobster-catch-on-boat":
        "Fishers handling a Caribbean spiny lobster catch at sea.",
    "spiny-lobster-handling-at-sea":
        "Careful handling of a Caribbean spiny lobster catch aboard a fishing "
        "vessel.",
    "lobster-catch-and-transport-crates":
        "A lobster catch and transport crates aboard a fishing vessel.",
    "fisher-with-catch-in-belizean-waters":
        "A fisher displaying a fresh catch in Belizean waters.",
    "fisherman-at-sea": "A Belizean fisherman working at sea.",
    "belizean-pride-packaged-products":
        "Belizean Pride seafood products prepared for distribution.",
    "seafood-shipment-cold-storage":
        "Packaged seafood prepared for temperature-controlled transport.",
}

# The classifications, in the client's order and with their exact labels. The
# first three came from the folder names of the original supplied set. The
# fourth was added for the workshop photographs in the second delivery, whose
# brief classifies them as Training: a workshop is not a trade show, and
# filing it under "Trade Shows & Representation" would have been the one
# inaccurate mapping in the set.
GALLERY_CLASSES = [
    ("fishing", "Fishing &amp; Harvest"),
    ("products", "Products &amp; Processing"),
    ("trade", "Trade Shows &amp; Representation"),
    ("training", "Training &amp; Workshops"),
]

# Short labels for the carousel status region and gallery captions.
SHORT = {
    "miami-2026-product-display-qr": "Product display and QR cards",
    "miami-2026-delegation-at-booth": "Representatives at the Belize pavilion",
    "miami-2026-representatives-at-show": "Three representatives at the show",
    "miami-2026-conversation-with-attendee": "Visitors at the NATFISH booth",
    "miami-2026-team-at-exhibition": "The team at the exhibition display",
    "miami-2026-belizean-pride-booth": "The Belizean Pride stand",
    "miami-2026-show-conversation": "A conversation beside the Belize flag",
    "miami-2026-delegation-in-miami": "The delegation in Miami",
    "miami-2026-convention-center": "Outside the convention center",

    "01-lobster-packing-team-wide": "The packing team at work",
    "02-lobster-packing-line-portrait": "Bagging and boxing lobster tails",
    "03-lobster-processing-room-wide": "Inside the processing room",
    "04-fresh-conch-processing-closeup": "Queen conch during processing",
    "05-lobster-tail-packing-boxes": "Packing lobster tails into cartons",
    "06-lobster-tail-packing-close": "Bagged tails, carton by carton",
    "07-lobster-washing-station": "Rinsing at the washing station",
    "08-lobster-weighing-and-sorting": "Weighing and sorting the catch",
    "09-lobster-processing-table": "Sorting spiny lobster tails",
    "10-cold-storage-room": "The cold storage room",
    "news-food-taipei-2026-delegation": "The NATFISH delegation at Food Taipei 2026",
    "hero-lobster-diver-dock": "Bringing the lobster catch up the dock",
    "hero-lobster-boat-catch": "A morning lobster catch aboard the skiff",
    "hero-diver-lobster-catch": "A spiny lobster brought up from the reef",
    "hero-belizean-pride-range": "The Belizean Pride range",
    "hero-trade-show-stand": "Belizean Pride on show at a seafood trade show",
    "hero-miami-delegation": "The delegation in Miami Beach",
    "hero-miami-representative-sailboat": "Beside the model Belizean sailboat",
    "hero-2-boat-leaving-harbour": "Heading out of the harbour",
    # The client's set uses its supplied caption as its label too, so the
    # "View larger" announcement matches the caption a sighted visitor reads.
    "01-lobster-fisher-boat-catch": "A Belizean lobster fisher displaying part of a fresh harvest",
    "02-lobster-harvest-boat": "Lobster fishers displaying their catch aboard a harvest boat",
    "03-belizean-pride-frozen-lobster-10kg": "Belizean Pride wild-caught Caribbean spiny lobster",
    "04-belizean-pride-lobster-head-meat": "Belizean Pride spiny lobster head meat",
    "05-frozen-fish-fillets-box": "Frozen fish fillets prepared for distribution",
    "06-frozen-fish-portions-box": "Frozen fish portions prepared for distribution",
    "07-belizean-pride-exhibition-display": "Belizean Pride products presented at an international exhibition",
    "08-natfish-delegation-black-uniforms": "NATFISH representatives presenting Belizean Pride products",
    "09-natfish-delegation-white-uniforms": "The NATFISH delegation representing Belizean seafood products",
    "10-natfish-team-group": "NATFISH team members and partners",
    "01-belizean-pride-lobster-cases": "Frozen lobster tails, cased",
    "02-belizean-pride-orange-lobster-tails": "Cooked lobster tails, bagged",
    "03-belizean-pride-raw-lobster-tails": "Whole raw lobster, cased",
    "04-wild-caught-frozen-conch": "Frozen queen conch meat",
    "lionfish-fillets-4x3": "Packaged frozen lionfish fillets",
    "fisherman-two-spiny-lobsters": "A fisher holding two spiny lobsters",
    "coastal-fishing-structures": "Coastal fishing structures near mangroves",
    "fisherman-spiny-lobster": "A fisher with a spiny lobster",
    "natfish-food-taipei-2026": "NatFish at Food Taipei Mega Shows 2026",
    "natfish-workshop": "A NatFish workshop in progress",
    "natfish-workshop-group": "NatFish participants after a workshop",
    "spiny-lobster-catch-on-boat": "A spiny lobster catch handled at sea",
    "spiny-lobster-handling-at-sea": "Handling spiny lobster aboard a vessel",
    "lobster-catch-and-transport-crates": "A lobster catch and transport crates",
    "fisher-with-catch-in-belizean-waters": "A fresh catch in Belizean waters",
    "fisherman-at-sea": "A Belizean fisherman at sea",
    "belizean-pride-packaged-products": "Belizean Pride products, boxed",
    "seafood-shipment-cold-storage": "Cartons loaded for cold transport",
}

# Photographs whose subject sits away from the frame centre. Rendered as a
# utility class rather than an inline style so the crop can differ between
# desktop and mobile in the stylesheet.
FOCUS = {
    "01-lobster-packing-team-wide": "focus-left",
    "03-lobster-processing-room-wide": "focus-centre",
    "04-fresh-conch-processing-closeup": "focus-centre",
    "10-cold-storage-room": "focus-top",
    # The second gallery delivery is the first set that is not uniformly 4:3,
    # so these three carry a measured crop rather than the centre default. The
    # values were read off the rendered tiles, not guessed: see the comment
    # beside the rules in the stylesheet.
    "fisherman-spiny-lobster": "focus-diver",
    "fisherman-two-spiny-lobsters": "focus-boat",
    "natfish-workshop-group": "focus-group",
    # Third delivery. Five of the seven are portrait or near-portrait, so the
    # 4:3 card keeps between 42 and 56 per cent of their height and the choice
    # of which part matters. The four not listed here read correctly centred.
    "spiny-lobster-catch-on-boat": "focus-catch-top",
    "spiny-lobster-handling-at-sea": "focus-gunwale",
    "belizean-pride-packaged-products": "focus-pride-boxes",
}


def img_dir(stem):
    """Authentic photographs live in official/, recreations in products/.

    The hero mixes both. The client's responsive pairs are their own
    photography and sit in official/; the one surviving V1 hero is illustrative
    concept imagery and stays in concept/, which is what keeps the two
    provenances - and the two different alt-text rules - from blurring.
    """
    if stem in GALLERY_GROUPS:
        return GALLERY
    if stem.startswith("hero-"):
        # Named rather than inferred. This used to ask whether the stem was a
        # client pair and send everything else to concept/, which was true
        # only while the one concept hero was also the only single-source one.
        # Drop a hero out of the carousel and that test would start routing
        # the client's own photograph to concept/ - a silent 404. The concept
        # imagery is a closed set of one, so that is what is listed.
        base = stem.rsplit("-desktop", 1)[0].rsplit("-mobile", 1)[0]
        return CONCEPT if base in HERO_CONCEPT else OFFICIAL
    # Before the brand check below. One of the nine Miami photographs is
    # "miami-2026-belizean-pride-booth", and the substring test would have
    # routed it to products/ while the processor wrote it to official/ - a 404
    # on the gallery page, caught by the sweep rather than by reading the code.
    # These are the client's own event photography and belong in official/.
    if stem.startswith("miami-2026-"):
        return OFFICIAL
    if "belizean-pride" in stem or "wild-caught" in stem:
        return PRODUCTS
    return OFFICIAL


PICTURE_TIERS = (480, 800, 1400)


def gallery_tiers(stem):
    """The widths actually written for a gallery photograph.

    The first supplied set was uniformly 1600px wide, so every one of them had
    all three tiers and the list could be a constant. The second delivery is
    not: one file is 720px wide, another 1200, three 1280. Naming a 1400w
    derivative for a 720px source is either a 404 or a lie to the browser's
    density calculation, so the processor records what it wrote and the markup
    reads it back.
    """
    return tuple(GALLERY_TIERS.get(stem, PICTURE_TIERS))


def shipped_image(stem):
    """The largest derivative of `stem` that actually ships, as a site path.

    Used by structured data, which wants the biggest version available rather
    than the one the card happens to render. WebP, like everything else the
    pages reference now; Google reads WebP for structured data and image
    results, and every tier in the ladder is named in a srcset, so the largest
    is guaranteed to survive the packaging sweep.
    """
    tiers = gallery_tiers(stem) if stem in GALLERY_TIERS else PICTURE_TIERS
    return f"{img_dir(stem)}/{stem}-{tiers[-1]}.webp"


def picture(stem, sizes, css="", *, eager=False, alt=None, full=False,
            ratio=None, focus=None, tiers=None):
    """A responsive <picture>: WebP first, JPEG fallback, three width tiers.

    width/height come from the real derivative rather than a shared constant,
    because the V2 set mixes 1.60 landscape with 0.56 portrait and a single
    assumed height would reserve the wrong box for most of them.

    `ratio` overrides the aspect-ratio the CSS should hold the frame at, for
    the few places where a deliberate crop differs from the file's own shape.
    `focus` sets object-position for a single placement, where the shared
    FOCUS entry for that image is not the right crop for this particular frame.
    """
    if tiers is None:
        tiers = gallery_tiers(stem) if stem in GALLERY_TIERS else PICTURE_TIERS
    alt_text = ALT[stem] if alt is None else alt
    loading = (
        ' loading="eager" fetchpriority="high"'
        if eager
        else ' loading="lazy" decoding="async"'
    )
    w, h = DIMS[stem]
    d = img_dir(stem)

    # Seven of the ten client photographs are portrait. Tagging them lets the
    # stylesheet give a tall photograph a tall frame instead of cover-cropping
    # it into a landscape box, and --ratio carries the file's true shape so the
    # frame can match it exactly rather than settling for one stock ratio.
    portrait = h > w
    classes = [c for c in (css, FOCUS.get(stem, ""),
                           "is-portrait" if portrait else "") if c]
    cls = f' class="{" ".join(classes)}"' if classes else ""
    shape = ratio or f"{w} / {h}"
    decls = [f"--ratio:{shape}"]
    if focus:
        # Per-image crop, set here rather than injected into the tag afterwards
        # so there is only ever one style attribute on the element.
        decls.append(f"object-position:{focus}")
    style = f' style="{";".join(decls)}"'
    # The lightbox reads data-full at click time and shows the image at its
    # natural proportions, so it points at the largest derivative.
    # WebP, not JPEG. The lightbox is the only thing that ever asks for the
    # largest tier, and shipping it in both formats cost 7.3 MB for a file that
    # only an engine with no WebP support could need - and that engine is one
    # the lightbox's own JavaScript already predates. The script falls back to
    # the thumbnail the card is already showing if this fails to decode, so
    # that engine gets a smaller photograph rather than a broken one.
    data_full = f' data-full="{d}/{stem}-{tiers[-1]}.webp"' if full else ""

    # `tiers` defaults to the three every in-page photograph has. It is a
    # parameter because the hero pairs are generated on their own ladder and a
    # srcset that names a tier nobody wrote is a 404 on the page.
    # The WebP <source> carries the full responsive ladder; the <img> carries
    # one JPEG. That is the plain <picture> fallback pattern, and the reason it
    # is not a ladder too is arithmetic: a second full ladder in a format only
    # reachable by an engine with no WebP support cost six megabytes across the
    # site and could be selected by nothing that had already taken the <source>
    # above it. What is left still serves that engine a real photograph at a
    # sensible width - just not a retina ladder of them.
    webp = ", ".join(f"{d}/{stem}-{t}.webp {t}w" for t in tiers)
    fallback = tiers[min(1, len(tiers) - 1)]
    return f"""<picture>
          <source type="image/webp" srcset="{webp}" sizes="{sizes}">
          <img src="{d}/{stem}-{fallback}.webp" width="{w}" height="{h}" alt="{alt_text}"{cls}{style}{loading}{data_full}>
        </picture>"""


# The client-approved artwork is 1789x879. Carried as a constant so every
# placement writes the same intrinsic ratio and nothing can reflow while the
# logo loads.
LOGO_W, LOGO_H = 1789, 879

LOGO_SRCSET = ("assets/img/natfish-logo-400.png 400w, "
               "assets/img/natfish-logo-800.png 800w, "
               "assets/img/natfish-logo-1200.png 1200w")


# The hero breakpoint. Below it the hero stacks and the photograph runs full
# width; above it the photograph takes 60% of a split layout. The same number
# is the media condition on the phone crop, so the art direction and the layout
# switch on the same line.
HERO_BP = 900
HERO_SIZES = f"(max-width: {HERO_BP}px) 100vw, 60vw"

# The phone crop is served below this width, not below HERO_BP. Between the two
# the hero is already stacked, but the frame there is still a wide band (768 x
# 380 on a tablet, about 2:1), and a 9:16 portrait file dropped into a 2:1 band
# keeps only a third of its height. The landscape crop is the better source for
# that shape, so the art direction switches at the width where the frame itself
# turns portrait-ish, which is not where the layout stacks.
HERO_PHONE_BP = 600

# A single-source hero has no portrait crop, so below HERO_PHONE_BP its 1.78
# landscape file is `cover`-cropped into a frame that is roughly square. The
# rendered image is then far wider than the viewport - frame height x 1.78,
# which at a 1.08 frame ratio works out near 1.9 viewport widths - and a plain
# `100vw` hint would pick a tier about half the width actually painted, which
# is visibly soft. The 190vw term states the real painted width so the browser
# picks the tier it is going to need.
HERO_SIZES_SINGLE = (f"(max-width: {HERO_PHONE_BP}px) 190vw, "
                     f"(max-width: {HERO_BP}px) 100vw, 60vw")

# Single-source heroes (the surviving concept image) still use the old three
# tiers. The client's responsive pairs carry their own, because their two crops
# have different natural widths and are served to different screens.
# The tiers a stem actually has on disk, from the generator. A source narrower
# than a tier is not upscaled, so the two most recent heroes (1672px and 1920px
# wide) have no 2400 derivative - and a srcset that listed one would be a 404 on
# the page. Never hard-code the tier list here again.
def hero_tiers(stem):
    return HERO_TIERS_BY_STEM[stem]



# The single width the phone crop falls back to when WebP is unavailable. 720
# rather than 1080: this is the last-resort path on an old phone, and 720 is
# the widest of these files that is not most of a megabyte.
HERO_PHONE_FALLBACK = 720


def hero_phone_fallback(mob):
    """The widest phone tier at or under HERO_PHONE_FALLBACK.

    This used to be the constant itself, which was safe only while every
    phone crop came from the client at 1080 wide and therefore had a 720
    derivative. One of the Miami crops is 529 wide - it is a 9:16 window cut
    out of a landscape frame, so that is all the pixels there are - and
    naming a 720 file for it would have been a preload straight to a 404.
    """
    tiers = hero_tiers(mob)
    under = [t for t in tiers if t <= HERO_PHONE_FALLBACK]
    return max(under) if under else min(tiers)

# Heroes the client supplied as a pre-cropped desktop/phone pair. Anything in
# this set is published as `<stem>-desktop-*` and `<stem>-mobile-*` and is
# rendered with a `media`-switched <source>, not with a focal point.
# `hero-trade-show-stand`, the Food Taipei stand, left this set when the
# client replaced it with the Miami delegation. Its derivatives are still in
# official/ and its alt text is still below, so it can be put back in one
# line, but nothing references it and the packaging sweep leaves it out of the
# deployment.
HERO_PAIRS = {
    "hero-lobster-diver-dock",
    "hero-diver-lobster-catch",
    "hero-lobster-boat-catch",
    "hero-miami-delegation",
    "hero-miami-representative-sailboat",
    "hero-belizean-pride-range",
}


def _srcset(d, stem, tiers, ext):
    return ", ".join(f"{d}/{stem}-{t}.{ext} {t}w" for t in tiers)


def hero_picture(stem, index, *, eager):
    """One carousel slide.

    A pair slide is art-directed: the client cropped a 2400x1080 landscape
    frame for the desktop hero and a 1080x1920 portrait frame for the phone, so
    the browser is given both and picks by the same 900px line the layout uses.
    Because each crop is already composed for its own frame, no focal point is
    applied to a pair - `object-position` stays at the default centre.

    A single-source slide has no phone crop, so it keeps the older approach:
    one photograph, cropped by a per-slide focal point in the stylesheet. Those
    focal points cannot be inline styles because they differ by breakpoint.

    The alt text is the full ALT description, not the SHORT label. The hero is
    the first thing on the page and carries real meaning, so a screen reader
    should get the sentence rather than the caption.
    """
    d = img_dir(stem)
    loading = (' loading="eager" fetchpriority="high"' if eager
               else ' loading="lazy" decoding="async"')
    if stem not in HERO_PAIRS:
        w, h = DIMS[stem]
        return f"""<picture>
            <source type="image/webp" srcset="{_srcset(d, stem, hero_tiers(stem), 'webp')}" sizes="{HERO_SIZES_SINGLE}">
            <img src="{d}/{stem}-800.webp" width="{w}" height="{h}" alt="{ALT[stem]}"{loading}>
          </picture>"""

    mob, desk = f"{stem}-mobile", f"{stem}-desktop"
    mw, mh = DIMS[mob]
    dw, dh = DIMS[desk]
    phone = f"(max-width: {HERO_PHONE_BP}px)"
    return f"""<picture>
            <source media="{phone}" type="image/webp" srcset="{_srcset(d, mob, hero_tiers(mob), 'webp')}" sizes="100vw" width="{mw}" height="{mh}">
            <source type="image/webp" srcset="{_srcset(d, desk, hero_tiers(desk), 'webp')}" sizes="{HERO_SIZES}">
            <img src="{d}/{desk}-1400.webp" width="{dw}" height="{dh}" alt="{ALT[stem]}"{loading}>
          </picture>"""


def hero_preload(stem):
    """Preload only the first slide.

    The other two are lazy: they are behind opacity 0 for at least seven
    seconds, and preloading all three would put two images the visitor may
    never see ahead of the fonts and the stylesheet.

    For a pair, both crops are preloaded with the matching `media`, so a phone
    fetches the portrait file and a desktop the landscape one. Without `media`
    the browser would speculatively fetch the wrong crop and then fetch the
    right one again - two full hero downloads on the first paint.
    """
    d = img_dir(stem)
    if stem not in HERO_PAIRS:
        return (f'  <link rel="preload" as="image" type="image/webp"\n'
                f'        href="{d}/{stem}-800.webp"\n'
                f'        imagesrcset="{_srcset(d, stem, hero_tiers(stem), "webp")}"'
                f' imagesizes="{HERO_SIZES_SINGLE}" fetchpriority="high">\n')

    mob, desk = f"{stem}-mobile", f"{stem}-desktop"
    phone = f"(max-width: {HERO_PHONE_BP}px)"
    return (f'  <link rel="preload" as="image" type="image/webp" media="{phone}"\n'
            f'        href="{d}/{mob}-{hero_phone_fallback(mob)}.webp"\n'
            f'        imagesrcset="{_srcset(d, mob, hero_tiers(mob), "webp")}"'
            f' imagesizes="100vw" fetchpriority="high">\n'
            f'  <link rel="preload" as="image" type="image/webp"'
            f' media="(min-width: {HERO_PHONE_BP + 1}px)"\n'
            f'        href="{d}/{desk}-1400.webp"\n'
            f'        imagesrcset="{_srcset(d, desk, hero_tiers(desk), "webp")}"'
            f' imagesizes="{HERO_SIZES}" fetchpriority="high">\n')


def logo_img(css, sizes):
    """The complete approved lockup: emblem, wordmark and organization name.

    One asset for every placement. The earlier build carried a second, compact
    lockup for the header with the organization name erased, because at header
    scale those lines fall to about 5px. The client has since asked for the
    approved logo whole and unclipped everywhere, so the compact lockup is
    gone and the name is present at every size, small but never cut.

    Legibility never rests on the image alone: the organization name is also
    real selectable text in the footer, in the About identity panel and in
    every page title.
    """
    cls = f' class="{css}"' if css else ""
    return (f'<img{cls} src="assets/img/natfish-logo-800.png"\n'
            f'             srcset="{LOGO_SRCSET}"\n'
            f'             sizes="{sizes}" width="{LOGO_W}" height="{LOGO_H}"\n'
            f'             alt="{LOGO_ALT}">')


def logo_header():
    return f"""<a class="logo" href="index.html">
          {logo_img("", "130px")}
        </a>"""


def logo_full(css="logo-full", width=380):
    return logo_img(css, f"{width}px")


SITE_URL = "https://natfish.bz"
SITE_SHORT = "NatFish"

# The og:image alt is fixed for every page that does not override it: it
# describes the shared card, not the page.
OG_CARD_ALT = ("Belizean Pride wild-caught Caribbean spiny lobster products "
               "from NatFish in Belize.")

FAVICONS = """  <link rel="icon" href="favicon.ico" sizes="any">
  <link rel="icon" type="image/png" sizes="32x32" href="favicon-32x32.png">
  <link rel="icon" type="image/png" sizes="16x16" href="favicon-16x16.png">
  <link rel="apple-touch-icon" sizes="180x180" href="apple-touch-icon.png">
  <link rel="manifest" href="site.webmanifest">
"""


# ---------------------------------------------------------------- schema --
#
# One <script type="application/ld+json"> per page holding one @graph, not a
# pile of separate blocks. The difference is not cosmetic: separate blocks
# describe several unrelated things, and a graph describes one thing that the
# other nodes point at. Every page's WebPage node says isPartOf the WebSite,
# the WebSite says its publisher is the Organization, the Article says the same
# Organization published it, and every one of those references is the same
# @id. That is what lets a crawler - or a model - resolve "NATFISH" on the
# gallery page and "National Fishermen Producers Co-operative Society Ltd." in
# the article to a single entity rather than three lookalikes.
#
# Nothing here is asserted that the site does not already say in words. No
# price, no availability, no rating, no social profile, no employee count, no
# certification: those were never supplied, and structured data is the worst
# place to guess, because it is machine-read and repeated verbatim.

ORG_ID = f"{SITE_URL}/#organization"
SITE_ID = f"{SITE_URL}/#website"
LOGO_ID = f"{SITE_URL}/#logo"


def page_url(path):
    """The absolute URL of a page. The homepage is the bare domain."""
    return SITE_URL + "/" if path == "index.html" else f"{SITE_URL}/{path}"


def _plain(text):
    """Entity references are for HTML. JSON gets the characters themselves."""
    return (text.replace("&rsquo;", "\u2019").replace("&amp;", "&")
                .replace("&mdash;", "\u2014").replace("&ndash;", "\u2013"))


def _hours(schedule):
    """OpeningHoursSpecification from one of the schedules in the contacts.

    The times are written for people - "8:00 a.m. to 5:00 p.m." - and schema
    wants 24-hour clock, so they are parsed rather than duplicated as a second
    hand-maintained list that could drift away from what the page shows.
    """
    days = {"Monday to Friday": ["Monday", "Tuesday", "Wednesday", "Thursday",
                                 "Friday"],
            "Saturday": ["Saturday"]}
    out = []
    for label, span in schedule:
        opens, closes = (_clock(t) for t in span.split(" to "))
        out.append({"@type": "OpeningHoursSpecification",
                    "dayOfWeek": days[label], "opens": opens, "closes": closes})
    return out


def _clock(text):
    """"8:00 a.m." -> "08:00"; "4:30 p.m." -> "16:30"."""
    m = re.match(r"(\d{1,2}):(\d{2})\s*([ap])\.m\.", text.strip())
    h, mins, half = int(m.group(1)), m.group(2), m.group(3)
    if half == "p" and h != 12:
        h += 12
    if half == "a" and h == 12:
        h = 0
    return f"{h:02d}:{mins}"


def logo_node():
    """The logo, hoisted to its own graph node.

    It is referenced twice from the organisation (logo and image) and could be
    referenced again by an Article. Defining it once at the top of the graph
    means every reference is a pointer to the same entity rather than one
    inline definition and a dangling id.
    """
    return {
        "@type": "ImageObject",
        "@id": LOGO_ID,
        "url": f"{SITE_URL}/assets/img/natfish-logo-1200.png",
        "contentUrl": f"{SITE_URL}/assets/img/natfish-logo-1200.png",
        # The dimensions of the FILE this points at, not of the master
        # artwork. LOGO_W/LOGO_H are 1789x879, the approved original, and are
        # right for the intrinsic ratio on an <img>; naming them here told
        # every crawler the 1200px derivative was 1789 wide, which is the same
        # mistake the news article's image carried before it was corrected.
        "width": 1200,
        "height": 590,
        "caption": _plain(LEGAL),
    }


def org_node():
    """The co-operative, as one entity every other node points at.

    Organization AND LocalBusiness: it is a registered society and it is also a
    seafood market at a street address that the public can walk into. The
    opening hours are the MARKET's, not the office's - openingHoursSpecification
    means the hours the premises are open to customers, and publishing the
    office hours there would tell a machine the counter is open until five when
    it closes at half past four.
    """
    return {
        "@type": ["Organization", "LocalBusiness"],
        "@id": ORG_ID,
        "name": _plain(LEGAL),
        "legalName": _plain(LEGAL),
        "alternateName": ["NatFish", "NATFISH", "National Fishermen"],
        "url": f"{SITE_URL}/",
        "logo": {"@id": LOGO_ID},
        "image": {"@id": LOGO_ID},
        "description": (
            "A member-owned co-operative of Belizean fishers, registered in "
            "Belize City in 1966, which purchases, processes and markets its "
            "members' catch."),
        "foundingDate": FOUNDED_ISO,
        "foundingLocation": {"@type": "Place", "name": "Belize City, Belize"},
        "address": {
            "@type": "PostalAddress",
            "streetAddress": "#1 Angel Lane",
            "addressLocality": "Belize City",
            "addressCountry": "BZ",
        },
        "telephone": TEL_HREF,
        "email": EMAIL,
        "openingHoursSpecification": _hours(MARKET_HOURS),
        # Where the co-operative's seafood has actually reached, which is the
        # one market claim the research supports.
        "areaServed": [{"@type": "Country", "name": n} for n in
                       ("Belize", "United States", "Canada", "Mexico",
                        "Taiwan", "Australia")],
        # Topic entities. These are what the site genuinely covers, and they
        # are the hooks an answer engine uses to decide the page is about
        # Caribbean spiny lobster rather than lobster in general.
        "knowsAbout": [
            "Caribbean spiny lobster", "Panulirus argus", "Queen conch",
            "Strombus gigas", "Lionfish", "Pterois volitans",
            "Belize fisheries regulations", "Seafood processing",
            "Fishing co-operatives",
        ],
        "contactPoint": [
            {"@type": "ContactPoint", "contactType": "sales",
             "name": "Primary office", "telephone": TEL_HREF, "email": EMAIL,
             "availableLanguage": ["en", "es"]},
            {"@type": "ContactPoint", "contactType": "customer service",
             "name": "Secondary office", "telephone": TEL2_HREF,
             "availableLanguage": ["en", "es"]},
            {"@type": "ContactPoint", "contactType": "sales",
             "name": "Mobile and WhatsApp", "telephone": MOBILE_HREF,
             "availableLanguage": ["en", "es"]},
        ],
    }


def website_node():
    return {
        "@type": "WebSite",
        "@id": SITE_ID,
        "name": SITE_SHORT,
        "alternateName": _plain(LEGAL),
        "url": f"{SITE_URL}/",
        "inLanguage": "en-BZ",
        "publisher": {"@id": ORG_ID},
    }


def webpage_node(path, title, description, og_image, has_breadcrumb):
    node = {
        "@type": "WebPage",
        "@id": page_url(path) + "#webpage",
        "url": page_url(path),
        "name": _plain(title),
        "description": _plain(description),
        "isPartOf": {"@id": SITE_ID},
        "about": {"@id": ORG_ID},
        "inLanguage": "en-BZ",
        "primaryImageOfPage": {
            "@type": "ImageObject",
            "url": f"{SITE_URL}/assets/img/{og_image}.jpg",
        },
    }
    if has_breadcrumb:
        node["breadcrumb"] = {"@id": page_url(path) + "#breadcrumb"}
    return node


NAV_LABEL = dict((href, label) for label, href in NAV)


def default_trail(path):
    """Home / <this page>, derived from the nav so the two cannot diverge.

    Every inner page already prints exactly this as its visible breadcrumb, and
    Google requires the markup to match what the visitor can see. Deriving both
    from NAV means renaming a nav item renames the breadcrumb with it.
    """
    label = NAV_LABEL.get(path)
    if path == "index.html" or label is None:
        return None
    return [("Home", "index.html"), (label, path)]


def breadcrumb_node(path, trail):
    return {
        "@type": "BreadcrumbList",
        "@id": page_url(path) + "#breadcrumb",
        "itemListElement": [
            {"@type": "ListItem", "position": i, "name": _plain(name),
             "item": page_url(p)}
            for i, (name, p) in enumerate(trail, start=1)
        ],
    }


def faq_section(pairs, *, heading="Frequently asked questions",
                eyebrow="Q &amp; A", intro="", tone=""):
    """The visible FAQ, rendered from the SAME pairs that build the markup.

    <details>/<summary>, not a JavaScript accordion. It is keyboard-operable
    and screen-reader-correct with no script at all, it survives the artifact
    bundle, and its content is in the DOM whether it is open or shut, which is
    what both a reader with search-in-page and an answer engine need.

    Google's own rule for FAQ markup is that every question and answer has to
    be visible on the page. Passing one list to this function and the same list
    to faq_node() is what guarantees that, rather than a promise to keep two
    copies in step.
    """
    items = "\n          ".join(
        f"""<details class="faq__item reveal">
            <summary class="faq__q"><span>{q}</span>{icon("chevron", "faq__chev")}</summary>
            <div class="faq__a"><p>{a}</p></div>
          </details>"""
        for q, a in pairs
    )
    lede = f'\n        <p class="lede">{intro}</p>' if intro else ""
    cls = f" section--{tone}" if tone else ""
    return f"""
    <section class="section{cls}" id="faq" aria-labelledby="faq-h">
      <div class="container container--narrow">
        <span class="eyebrow">{eyebrow}</span>
        <h2 id="faq-h">{heading}</h2>{lede}
        <div class="faq">
          {items}
        </div>
      </div>
    </section>
"""


def faq_node(path, pairs):
    """FAQPage from question/answer pairs.

    The answers are lifted from what the page already says. Nothing is
    introduced here that a visitor cannot read on the page itself - a FAQ that
    only exists in the markup is the sort of thing that gets a site's rich
    results pulled, and it would be a lie besides.
    """
    return {
        "@type": "FAQPage",
        "@id": page_url(path) + "#faq",
        "mainEntity": [
            {"@type": "Question", "name": _plain(q),
             "acceptedAnswer": {"@type": "Answer", "text": _plain(a)}}
            for q, a in pairs
        ],
    }


def graph_jsonld(nodes):
    payload = {"@context": "https://schema.org", "@graph": nodes}
    body = json.dumps(payload, indent=2, ensure_ascii=False)
    body = "\n".join("  " + line for line in body.split("\n"))
    return f'  <script type="application/ld+json">\n{body}\n  </script>\n'


def inline_css():
    """Both stylesheets, as one <style> block for the page to carry itself.

    The client asked for the CSS to live in the HTML rather than beside it.
    Two things have to be handled for that to be safe:

    1. fonts.css writes its faces as url("../fonts/x.woff2"), which is relative
       to /assets/css/. Inlined into a page at the site root, "../fonts/" walks
       above the root and the four woff2 files 404 in silence - the pages still
       render, in Georgia and Arial, which is the kind of breakage nobody
       reports because it looks deliberate. The paths are rewritten to
       "assets/fonts/", which is what they resolve to from a page.

    2. Order matters: the faces have to be declared before the rules that use
       them, same as the two <link> tags they replace.

    Nothing else in either file is path-relative - the only other url() in the
    whole stylesheet is an inline SVG data URI - so this rewrite is the entire
    difference between linked and inlined.
    """
    fonts = (ASSETS / "assets/css/fonts.css").read_text()
    fonts = fonts.replace('url("../fonts/', 'url("assets/fonts/')
    if "../fonts/" in fonts:
        raise SystemExit("inline_css: a font path was not rewritten")
    main = (ASSETS / "assets/css/natfish.css").read_text()
    # A literal "</style>" anywhere in the CSS would end the block early. There
    # is none, and this is the check that keeps it that way.
    body = fonts + "\n" + main
    if "</style>" in body.lower():
        raise SystemExit("inline_css: CSS contains a literal </style>")
    return "  <style>\n" + body + "\n  </style>"


def head(title, description, path, og_image="official/og-card", preload="",
         extra_nodes=(), og_type="website", extra_head="", trail=None,
         faq=None, og_size=(1200, 630), og_alt=None):
    """The shared document head.

    `path` is the page's own filename, and everything absolute is built from
    it: the canonical, og:url and the structured data all resolve against
    SITE_URL. That is the production domain, never the temporary preview host -
    a canonical pointing at a preview subdomain teaches search engines the
    wrong home for the page and is very hard to undo. The preview is kept out
    of the index by a header instead; see netlify.toml.

    `lang="en-BZ"` because this is Belizean English. The Spanish runtime swaps
    the attribute at load time when a visitor chooses Spanish.

    Every favicon and the manifest are referenced relatively. Every page in
    this site sits at the root, so a relative path resolves the same from all
    of them, and it keeps the site working when it is served from a
    subdirectory - which is exactly how it is previewed.
    """
    # The homepage's canonical is the bare domain, not /index.html: that is the
    # URL people link to and the one the host serves at the root, so it is the
    # one the sitemap and the canonical must both name.
    url = page_url(path)
    img = f"{SITE_URL}/assets/img/{og_image}.jpg"

    # Every page carries the whole graph: the organisation, the site, this
    # page, its trail, and whatever else the page is (an article, a product
    # list, a set of answers). Repeating the organisation on all eleven costs
    # about a kilobyte before compression and means no page can be crawled in
    # isolation without the crawler learning who published it.
    if trail is None:
        trail = default_trail(path)
    nodes = [org_node(), logo_node(), website_node()]
    if trail:
        nodes.append(breadcrumb_node(path, trail))
    nodes.append(webpage_node(path, title, description, og_image, bool(trail)))
    if faq:
        nodes.append(faq_node(path, faq))
    nodes.extend(extra_nodes)
    jsonld = graph_jsonld(nodes)

    return f"""<!DOCTYPE html>
<html lang="en-BZ" class="no-js">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{title}</title>
  <meta name="description" content="{description}">
  <meta name="theme-color" content="#052b45">
  <link rel="canonical" href="{url}">

  <meta property="og:type" content="{og_type}">
  <meta property="og:site_name" content="{SITE_SHORT}">
  <meta property="og:locale" content="en_BZ">
  <meta property="og:title" content="{title}">
  <meta property="og:description" content="{description}">
  <meta property="og:url" content="{url}">
  <meta property="og:image" content="{img}">
  <meta property="og:image:width" content="{og_size[0]}">
  <meta property="og:image:height" content="{og_size[1]}">
  <meta property="og:image:alt" content="{og_alt or OG_CARD_ALT}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="{title}">
  <meta name="twitter:description" content="{description}">
  <meta name="twitter:image" content="{img}">
  <meta name="twitter:image:alt" content="{og_alt or OG_CARD_ALT}">
{extra_head}
{FAVICONS}
  <!-- Self-hosted Bitter and Source Sans 3. The latin subsets are preloaded
       because they carry the headline and the first paragraph; font-display
       swap means the fallback shows immediately and nothing is ever invisible. -->
  <link rel="preload" href="assets/fonts/bitter-latin.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="preload" href="assets/fonts/source-sans-3-latin.woff2" as="font" type="font/woff2" crossorigin>
{holiday_expiry_script()}{inline_css()}
{preload}{jsonld}</head>
<body>
  <a class="skip-link" href="#main">Skip to main content</a>
"""


def header(active):
    items = []
    for label, href in NAV:
        current = ' aria-current="page"' if href == active else ""
        items.append(
            f'<li><a class="nav__link" href="{href}"{current}>{label}</a></li>'
        )
    links = "\n            ".join(items)

    return f"""
  <header class="site-header">
    <div class="container header-inner">
      {logo_header()}

      <!-- Language control. Stays between the logo and the hamburger at every
           width, so it is reachable on a phone without opening the menu. -->
      <button class="lang-toggle" type="button" data-lang-toggle
              aria-label="Switch language to Espanol"
              data-label-en="Switch language to Espanol"
              data-label-es="Cambiar idioma a English">
        <span class="lang-toggle__globe" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85"
               stroke-linecap="round" stroke-linejoin="round" focusable="false">
            <circle cx="12" cy="12" r="9"/>
            <path d="M3.2 9.4h17.6M3.2 14.6h17.6"/>
            <path d="M12 3a15 15 0 0 1 0 18a15 15 0 0 1 0-18z"/>
          </svg>
        </span>
        <span class="lang-toggle__label" data-lang-label>English</span>
      </button>

      <button class="nav-toggle" type="button" aria-expanded="false"
              aria-controls="primary-nav" aria-label="Open menu">
        <span class="nav-toggle__bars"></span>
      </button>

      <nav class="nav" id="primary-nav" aria-label="Primary">
        <ul class="nav__list">
            {links}
        </ul>
        <div class="nav__cta">
          <a class="btn btn--primary" href="{BUYER_CTA}">Buyer Enquiry</a>
        </div>
      </nav>

      <div class="header-cta">
        <a class="btn btn--primary btn--sm" href="{BUYER_CTA}">Buyer Enquiry</a>
      </div>
    </div>
  </header>

  <main id="main">
"""


ICON_PIN = icon("pin")
ICON_PHONE = icon("phone")
ICON_MAIL = icon("mail")
ICON_WA = icon("whatsapp")
ICON_ARROW = icon("arrow")


# The rope-and-wave rule that used to open a section head. The client asked for
# every decorative line beside or above a title to go, and this was one of them:
# a wave glyph followed by a short horizontal stroke. It is emptied rather than
# deleted because it appears at thirteen call sites across the generators, and
# an empty string keeps those call sites honest about where the mark used to be
# should the client ever want it back. Nothing renders.
RULE_WAVE = ""


def identity_ribbon():
    """The registered name, given its own band rather than buried in a photo.

    This is an institutional identifier, not hero copy, so it reads as a
    registry line: legal name, jurisdiction, year of registration. It sits
    between the header and the hero so it supports the logo instead of
    competing with it.
    """
    return f"""
    <div class="identity-ribbon">
      <div class="container identity-ribbon__inner">
        <p class="identity-ribbon__name">{LEGAL}</p>
        <p class="identity-ribbon__meta">
          <span>Belize</span>
          <span class="identity-ribbon__sep" aria-hidden="true"></span>
          <span>Established 1966</span>
        </p>
      </div>
    </div>
"""


def cta_band(eyebrow, heading, copy, actions, *, tone="navy"):
    """Closing call to action.

    Each page closes differently so the same harbour band does not repeat at the
    foot of every page.
    """
    cls = {
        "navy": "section section--navy",
        "sand": "section section--sand",
        "plain": "section",
    }[tone]
    buttons = "\n            ".join(actions)
    return f"""
    <section class="{cls} section--tight cta-band">
      <div class="container container--narrow">
        <div class="section-head section-head--center reveal" style="margin-bottom:0">
          <span class="eyebrow">{eyebrow}</span>
          <h2>{heading}</h2>
          <p class="lede" style="margin-inline:auto">{copy}</p>
          <div class="cta-band__actions">
            {buttons}
          </div>
        </div>
      </div>
    </section>
"""


def contact_strip():
    """Compact contact row. Used on the homepage only."""
    return f"""
    <section class="section section--tight" aria-labelledby="contact-strip-h">
      <div class="container">
        <div class="contact-strip">
          <div class="reveal">
            <span class="eyebrow">Contact</span>
            <h2 id="contact-strip-h" style="margin-bottom:0.35rem">Talk to NATFISH</h2>
            <p class="note" style="margin:0">{ADDRESS}</p>
          </div>
          <ul class="contact-strip__list reveal">
            <li>{icon("coast")}<a href="{MAPS}" target="_blank" rel="noopener noreferrer">{ADDRESS}</a></li>
            <li>{ICON_PHONE}<a href="tel:{TEL_HREF}">{TEL_DISPLAY}</a></li>
            <li>{ICON_WA}<a href="tel:{MOBILE_HREF}">{MOBILE_DISPLAY}</a></li>
            <li>{ICON_MAIL}<a href="mailto:{EMAIL}">{EMAIL}</a></li>
          </ul>
          <div class="reveal">
            <a class="btn btn--primary" href="{BUYER_CTA}">Buyer Enquiry</a>
          </div>
        </div>
      </div>
    </section>
"""


AI_PAGE = "natfish-ai.html"


def ai_pill():
    """The site-wide launcher.

    A real link, not a button with href="#". Its href is the NATFISH AI page,
    so the control still does something useful with JavaScript off, with the
    Chatbase embed blocked, or before the agent id has been supplied. The
    script upgrades it in place: once the widget is ready a click docks it to
    the right edge and opens the chat panel instead of navigating.

    It lives in the footer markup rather than being injected by script, so it
    is in the document from first paint and cannot cause a layout shift.

    The nested __body span exists for one reason: the pill drifts horizontally
    and bobs vertically at different speeds, and two animations cannot share
    the transform property. The outer element swims, the inner one bobs.
    """
    return f"""
  <a class="ai-pill" href="{AI_PAGE}" data-ai-open
     aria-label="Open NATFISH AI chat">
    <span class="ai-pill__body">
      <span class="ai-pill__badge" aria-hidden="true">
        <img src="assets/img/natfish-icon.png" width="180" height="180" alt="" loading="lazy" decoding="async">
      </span>
      <span class="ai-pill__label">Ask NATFISH AI</span>
    </span>
  </a>
  <p class="visually-hidden" id="ai-status" role="status" aria-live="polite"></p>
"""


def footer(with_lightbox=False, with_ai_pill=True):
    """with_ai_pill=False is for natfish-ai.html only: that page carries the
    chat embed in the page itself, so a floating "Ask NATFISH AI" launcher
    there is a button for a thing the visitor is already looking at - and on a
    phone it sat on top of the embed's caption."""
    nav_links = "\n            ".join(
        f'<li><a href="{href}">{label}</a></li>' for label, href in NAV[1:]
    )

    lightbox = ""
    if with_lightbox:
        lightbox = """
  <div class="lightbox" id="lightbox" role="dialog" aria-modal="true" aria-label="Image viewer">
    <button class="lightbox__btn lightbox__close" type="button" data-lightbox="close" aria-label="Close viewer">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="m5 5 14 14M19 5 5 19"></path></svg>
    </button>
    <button class="lightbox__btn lightbox__prev" type="button" data-lightbox="prev" aria-label="Previous image">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 5-7 7 7 7"></path></svg>
    </button>
    <button class="lightbox__btn lightbox__next" type="button" data-lightbox="next" aria-label="Next image">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 5 7 7-7 7"></path></svg>
    </button>
    <figure class="lightbox__figure">
      <img alt="">
      <figcaption class="lightbox__caption"></figcaption>
    </figure>
  </div>
"""

    return f"""  </main>

  <footer class="site-footer">
    <div class="container">
      <div class="footer-grid">
        <div class="footer-about">
          <div class="footer-logo-panel">
            {logo_full("", 300)}
          </div>
          <p>
            {LEGAL_NO_DOT}. A member-owned Belizean co-operative in Belize
            City, purchasing and marketing the produce of {MEMBERS} fishers at
            home and abroad.
          </p>
        </div>

        <div>
          <h4>Explore</h4>
          <ul class="footer-list">
            {nav_links}
          </ul>
        </div>

        <div>
          <h4>Contact</h4>
          <ul class="footer-list footer-list--contact">
            <li><a href="{MAPS}" target="_blank" rel="noopener noreferrer">{ADDRESS}</a></li>
            <li><a href="tel:{TEL_HREF}">{TEL_DISPLAY}</a> <span class="footer-tag">Office</span></li>
            <li><a href="tel:{MOBILE_HREF}">{MOBILE_DISPLAY}</a> <span class="footer-tag">Mobile &amp; WhatsApp</span></li>
            <li><a href="mailto:{EMAIL}">{EMAIL}</a></li>
          </ul>
          <p style="margin-top:1rem">
            <a class="btn btn--outline btn--sm btn--onDark" href="{BUYER_CTA}">Buyer Enquiry</a>
          </p>
        </div>
      </div>

      <div class="footer-bottom">
        <p>&copy; <span data-year>2026</span> {LEGAL_NO_DOT}.</p>
        <p>Registered in Belize City on {FOUNDED_DATE}.</p>
      </div>

      <!-- Attribution: centred, secondary to NATFISH, and the studio name is
           the only clickable part. -->
      <p class="site-credit">
        <span data-i18n-text="Website designed and developed by">Website designed and developed by</span>
        <a href="https://austereautomations.com/" target="_blank" rel="noopener noreferrer">Austere Automations</a>
      </p>
    </div>
  </footer>
{ai_pill() if with_ai_pill else ''}{lightbox}{greeting_dialog()}
  <p class="visually-hidden" id="lang-status" role="status" aria-live="polite"></p>

  <script src="{asset('assets/js/natfish-strings.js')}"></script>
  <script src="{asset('assets/js/natfish-i18n.js')}"></script>
  <script src="{asset('assets/js/natfish-seasons.js')}"></script>
  <script src="{asset('assets/js/natfish.js')}"></script>
  <script src="{asset('assets/js/natfish-ai.js')}" defer></script>{greeting_script()}
</body>
</html>
"""


def about_hero_tiers(stem):
    return ABOUT_TIERS[stem]


def about_hero_picture(stem):
    """The About banner photograph, art-directed.

    The client cropped the same photograph twice - 1672x941 landscape for the
    banner and 941x1672 portrait for the phone - so the browser is handed both
    and picks on the same 600px line the homepage hero uses. On a phone the
    band is roughly square, and a landscape crop cropped to that loses the
    building off both sides; the portrait crop keeps it centred.

    Not decorative, so not aria-hidden: this is the co-operative's own premises
    with its own sign on the gable, on the page about the co-operative. It gets
    a real description.
    """
    d = img_dir(f"{stem}-desktop")
    mob, desk = f"{stem}-mobile", f"{stem}-desktop"
    mw, mh = DIMS[mob]
    dw, dh = DIMS[desk]
    phone = f"(max-width: {HERO_PHONE_BP}px)"
    return f"""<picture>
          <source media="{phone}" type="image/webp" srcset="{_srcset(d, mob, about_hero_tiers(mob), 'webp')}" sizes="100vw" width="{mw}" height="{mh}">
          <source type="image/webp" srcset="{_srcset(d, desk, about_hero_tiers(desk), 'webp')}" sizes="100vw" width="{dw}" height="{dh}">
          <img src="{d}/{desk}-1200.webp" width="{dw}" height="{dh}" alt="{ALT[stem]}" loading="eager" fetchpriority="high" decoding="async">
        </picture>"""


def about_hero_preload(stem):
    """The banner is the largest thing painted on that page, so it is the LCP.

    Both crops are preloaded behind their own `media`, so a phone fetches the
    portrait file and a desktop the landscape one. Without `media` the browser
    speculatively fetches one crop and then the other - two full downloads
    before the first paint.
    """
    d = img_dir(f"{stem}-desktop")
    mob, desk = f"{stem}-mobile", f"{stem}-desktop"
    phone = f"(max-width: {HERO_PHONE_BP}px)"
    return (f'  <link rel="preload" as="image" type="image/webp" media="{phone}"\n'
            f'        href="{d}/{mob}-720.webp"\n'
            f'        imagesrcset="{_srcset(d, mob, about_hero_tiers(mob), "webp")}"'
            f' imagesizes="100vw" fetchpriority="high">\n'
            f'  <link rel="preload" as="image" type="image/webp"'
            f' media="(min-width: {HERO_PHONE_BP + 1}px)"\n'
            f'        href="{d}/{desk}-1200.webp"\n'
            f'        imagesrcset="{_srcset(d, desk, about_hero_tiers(desk), "webp")}"'
            f' imagesizes="100vw" fetchpriority="high">\n')


def banner_tiers(stem):
    return BANNER_TIERS[stem]


def page_banner(stem, *, cls="page-banner"):
    """The artwork banner that sits under a page hero's heading.

    Not `about_hero_picture()` and not `hero_picture()`, because both of those
    paint into a frame of the layout's choosing and let `object-fit: cover`
    throw away whatever does not fit. That is right for a photograph of a
    building or a dock and wrong here: these are the client's own product
    compositions, and what would be cropped is the printed carton wording and
    the "From Our Fishermen to Your Table" slogan, which are the reason the
    artwork exists. So the frame takes its ratio from the file and the picture
    fills it exactly - no crop, no letterbox, no stretch, at every width.

    The two crops have different ratios, so the ratio is handed to the
    stylesheet as two custom properties and switched on the same 600px line
    the <source> is, rather than being inferred from the <img> - which carries
    the desktop file's dimensions and would be wrong on a phone.

    `cls` exists because this is used in two places with different grounds:
    the navy page hero, where it carries a dark drop shadow, and the lead
    figure of an Insights article, which is on white. Same markup and the same
    no-crop guarantee, different surface.
    """
    d = img_dir(stem)
    mob, desk = f"{stem}-mobile", f"{stem}-desktop"
    mw, mh = DIMS[mob]
    dw, dh = DIMS[desk]
    phone = f"(max-width: {HERO_PHONE_BP}px)"
    return f"""<figure class="{cls}" style="--ratio-d:{dw} / {dh}; --ratio-m:{mw} / {mh}">
          <picture>
            <source media="{phone}" type="image/webp" srcset="{_srcset(d, mob, banner_tiers(mob), 'webp')}" sizes="100vw" width="{mw}" height="{mh}">
            <source type="image/webp" srcset="{_srcset(d, desk, banner_tiers(desk), 'webp')}" sizes="(max-width: 1248px) 100vw, 1200px" width="{dw}" height="{dh}">
            <img src="{d}/{desk}-1200.webp" width="{dw}" height="{dh}" alt="{ALT[stem]}" loading="eager" fetchpriority="high" decoding="async">
          </picture>
        </figure>"""


def page_banner_preload(stem):
    """The banner is the largest image on its page, so it is the LCP.

    Both crops are preloaded behind their own `media`. Without it the browser
    speculatively fetches one crop and then the other, which is two full
    banner downloads before the first paint.
    """
    d = img_dir(stem)
    mob, desk = f"{stem}-mobile", f"{stem}-desktop"
    phone = f"(max-width: {HERO_PHONE_BP}px)"
    # Named from the table rather than hard-coded. `href` is only the fallback
    # for a browser with no `imagesrcset`, but a hard-coded 720 here was a
    # preload straight to a 404 the moment that tier came out of the ladder.
    small = max(t for t in banner_tiers(mob) if t <= HERO_PHONE_FALLBACK)
    return (f'  <link rel="preload" as="image" type="image/webp" media="{phone}"\n'
            f'        href="{d}/{mob}-{small}.webp"\n'
            f'        imagesrcset="{_srcset(d, mob, banner_tiers(mob), "webp")}"'
            f' imagesizes="100vw" fetchpriority="high">\n'
            f'  <link rel="preload" as="image" type="image/webp"'
            f' media="(min-width: {HERO_PHONE_BP + 1}px)"\n'
            f'        href="{d}/{desk}-1200.webp"\n'
            f'        imagesrcset="{_srcset(d, desk, banner_tiers(desk), "webp")}"'
            f' imagesizes="(max-width: 1248px) 100vw, 1200px" fetchpriority="high">\n')


def page_hero(eyebrow, title, lede, crumb, actions="", photo=None, banner=None):
    """The inner-page banner.

    `actions` renders inside the band rather than as a block underneath it. A
    call to action stranded on white below the hero reads as a leftover strip,
    which is exactly the complaint that removed the previous one.

    `photo` puts a photograph BEHIND the band. The navy gradient stays beneath
    it and a scrim goes over it, because the copy here is white and this
    photograph is bright sky and pale gravel - without the scrim the breadcrumb
    and the lede fall below readable contrast.

    `banner` puts artwork UNDER the heading instead, in the flow, at the
    artwork's own ratio. The difference is not decoration: a photograph behind
    the copy is cropped by the band and dimmed by the scrim, and both of those
    are destructive to artwork whose subject is printed packaging. Nothing is
    laid over a banner and nothing is cropped out of one.

    The two are alternatives, not layers. A page that asked for both would get
    a photograph showing through artwork, which is a mistake rather than a
    design, so it is refused here instead of being rendered.
    """
    if photo and banner:
        raise SystemExit("page_hero: a hero takes a photo or a banner, not both")
    block = f'\n        <div class="page-hero__actions">{actions}</div>' if actions else ""
    media = (f'\n      <div class="page-hero__media">{about_hero_picture(photo)}</div>'
             if photo else "")
    art = f'\n        {page_banner(banner)}' if banner else ""
    mod = " page-hero--photo" if photo else (" page-hero--banner" if banner else "")
    return f"""
    <section class="page-hero{mod}">{media}
      <span class="page-hero__watermark" aria-hidden="true">NATFISH</span>
      <div class="container">
        <p class="breadcrumb"><a href="index.html">Home</a><span>/</span>{crumb}</p>
        <span class="eyebrow">{eyebrow}</span>
        <h1>{title}</h1>
        <p class="lede">{lede}</p>{block}{art}
      </div>
    </section>
"""
