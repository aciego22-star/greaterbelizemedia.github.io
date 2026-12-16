#!/usr/bin/env python3
"""Generate the NATFISH static pages.

Every institutional statement traces to the verified research in the build
brief. Nothing unconfirmed is written as current fact; open items live in
INTERNAL-NOTES.md under CLIENT CONFIRMATION REQUIRED.
"""
import pathlib
from urllib.parse import quote

from build_icons import icon
from build_seasons import (
    FISHERIES_SOURCE, LAST_REVIEW, PAGE_NOTE, cards as season_cards,
)
from build_shell import (
    ADDRESS, ALT, BUYER_CTA, CAPTION, COMMITTEE, DIMS, EMAIL, FOUNDED_DATE,
    GALLERY_CLASSES, GALLERY_GROUPS, GM_EMAIL, GM_NAME,
    GM_TITLE, ICON_ARROW, ICON_MAIL, ICON_PHONE, ICON_PIN, ICON_WA, LEGAL,
    LEGAL_NO_DOT, MAPS, MARKETS, MEMBERS, MOBILE_DISPLAY, MOBILE_HREF,
    RECREATION_NOTE, SHORT, TEL2_DISPLAY, TEL2_HREF, TEL_DISPLAY, TEL_HREF,
    VIDEO_ID, VIDEO_SOURCE, VIDEO_TITLE, WHATSAPP, SRC_BELTRAIDE,
    SRC_FISHERIES_DEPT, SRC_FISHERYPROGRESS, SRC_FISHSOURCE, SRC_FISHWISE,
    AI_PAGE, HOURS, MARKET_HOURS, OFFICE_HOURS, RULE_WAVE, SITE_URL,
    NAV_LABEL, ORG_ID, _plain, faq_node, page_url, shipped_image,
    about_hero_preload, contact_strip, cta_band, faq_section, footer, head,
    header, hero_picture, holiday_block, holiday_section,
    hero_preload, hero_tiers, identity_ribbon, logo_full, banner_tiers,
    page_banner, page_banner_preload, page_hero, picture,
)
from video_dims import VIDEO_DIMS

import functools

import json
import re

OUT = pathlib.Path("/home/user/greaterbelizemedia.github.io/natfish")

# ---------------------------------------------------------------- icons --

# Feature icons are subject-specific: each one is drawn for the heading it sits
# beside, and none is reused for a second idea.
ICON_PLAY = icon("play")
ICON_CHAT = icon("chat")
ICON_CHECK = """<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m4.5 12.6 5.2 5.2L19.5 7.4"/></svg>"""

# ------------------------------------------------------ enquiry links --
#
# There is no <form> anywhere on the site. Both buttons hand the visitor a
# fully editable draft in an app they already trust, which is why the product
# line is a pick-list rather than a set of fields: a buyer can delete the five
# that do not apply faster than they can type the one that does.

# The product lines in both drafts are generated from CATALOGUE further down
# this file, not typed out here. They were typed out here once, and adding two
# products to the catalogue left both drafts silently offering the old six -
# a buyer would have been handed a pick-list that did not match the page they
# were reading. The templates carry a {products} slot and are filled in after
# the catalogue is defined, so the two cannot drift apart again.

EMAIL_SUBJECT = "NATFISH Seafood Buyer Enquiry"
EMAIL_TEMPLATE = """Hello NATFISH,

I would like to enquire about purchasing seafood.

Name:
Company:
Country or location:
Telephone or WhatsApp:

Product required (delete those that do not apply):
{products}

Approximate quantity:
Preferred timeframe:
Packaging or preparation requirements:
Destination or delivery location:
Additional information:

Thank you."""

WHATSAPP_TEMPLATE = """Hello NATFISH. I would like to make a seafood enquiry.

Name:
Company:
Location:

Product required (delete those that do not apply):
{products}

Approximate quantity:
Preferred timeframe:
Additional information:"""


def mailto_href():
    """RFC 6068 mailto. The visitor can edit everything before sending."""
    return (
        f"mailto:{EMAIL}"
        f"?subject={quote(EMAIL_SUBJECT, safe='')}"
        f"&amp;body={quote(EMAIL_BODY, safe='')}"
    )


def whatsapp_href():
    return f"https://wa.me/{WHATSAPP}?text={quote(WHATSAPP_BODY, safe='')}"


# ---------------------------------------------------------- news data --

# Three publicly sourced items. No dates, quotes, speakers or outcomes are
# added beyond what the sources support.
NEWS_ARTICLE_PAGE = "news-americas-food-beverage-show-2026.html"

UPDATES = [
    # Newest first. UPDATES[0] is the featured item on What's New and the first
    # of the two the homepage carries.
    #
    # The wording is the client's, used as supplied, and it is deliberately
    # narrow: it says the delegation travelled, and that National Fishermen
    # took part as an official exhibitor. It does not say a contract, a sale, a
    # partnership or an agreement came of it, because none has been evidenced -
    # and the client asked explicitly that none be claimed. Do not add one.
    # Miami, September 2026. The one item on this page with its own article on
    # the site rather than a link off it: the client supplied the full copy, so
    # there is something to publish. `internal` keeps update_link() from
    # sending it out to a new tab, and `uncrop` holds the card at the
    # photograph's own 4:3 instead of the 16:9 the card defaults to - a 16:9
    # box cuts a quarter off a 4:3 frame, and the four people in this one stand
    # full height in it.
    #
    # What this says and does not say is the package's instruction, not a
    # judgement call: it took part, BELTRAIDE facilitated the pavilion, and no
    # sale, order, buyer, contract or agreement is claimed, because none has
    # been evidenced.
    {
        "tag": "Trade &amp; Markets",
        "title": ("NATFISH Showcases Belizean Seafood at the Americas Food "
                  "&amp; Beverage Show 2026"),
        "date": "September 2026",
        "img": "news-americas-food-beverage-show-2026",
        "uncrop": True,
        "body": (
            "NATFISH represented Belize at the Americas Food &amp; Beverage "
            "Show 2026 in Miami, joining the country&rsquo;s first-ever Belize "
            "Country Pavilion, facilitated by BELTRAIDE. The event offered an "
            "international platform to showcase Belizean seafood, introduce "
            "the people behind its products and strengthen visibility for the "
            "Co-operative and its fisher members."
        ),
        "cta": "Read the Article",
        "url": NEWS_ARTICLE_PAGE,
        "internal": True,
    },
    {
        "tag": "Trade &amp; Markets",
        "title": "NATFISH Represents Belize at Food Taipei 2026",
        "date": "June 2026",
        "img": "news-food-taipei-2026-delegation",
        "body": (
            "From June 20 to 29, 2026, a NATFISH delegation travelled to Taiwan "
            "to represent Belize and its fishing community. During the visit, "
            "National Fishermen participated as an official exhibitor at Food "
            "Taipei 2026, held from June 24 to 27, helping showcase Belizean "
            "seafood to an international audience."
        ),
        # A named call to action rather than the usual credit line, because
        # the client supplied both the label and the destination.
        "cta": "Read the Full Event Coverage",
        "url": "https://focustaiwan.tw/society/202606240017",
    },
    {
        "tag": "Trade &amp; Markets",
        "title": "Belizean seafood featured in 2026 trade promotion",
        "date": "2026",
        "img": "01-belizean-pride-lobster-cases",
        "body": (
            "Current trade-promotion material from BELTRAIDE features seafood "
            "from National Fishermen, keeping Belizean product visible to "
            "international trade audiences."
        ),
        "source": "BELTRAIDE public trade-promotion content",
        "url": SRC_BELTRAIDE,
    },
    {
        "tag": "Sector Activity",
        "title": "National Fishermen active across the 2026 fisheries sector",
        "date": "2026",
        "img": "01-lobster-packing-team-wide",
        "body": (
            "Public fisheries-sector activity in 2026 continues to reference "
            "National Fishermen as an active co-operative within Belize's "
            "fishing community."
        ),
        "source": "Belize Fisheries Department public updates",
        "url": SRC_FISHERIES_DEPT,
    },
    {
        "tag": "Responsible Fisheries",
        "title": "Traceability and the spiny lobster Fishery Improvement Project",
        "date": "Ongoing",
        "img": "08-lobster-weighing-and-sorting",
        "body": (
            "National Fishermen has participated in electronic catch "
            "documentation and in Belize's spiny lobster Fishery Improvement "
            "Project, both aimed at better information and better management."
        ),
        "source": "FishSource Belize spiny lobster FIP",
        "url": SRC_FISHSOURCE,
    },
]


def update_link(u, *, button_class="btn btn--primary btn--sm"):
    """Where an update sends the reader.

    Most items credit the public source they came from, which is what keeps the
    page honest about what is NATFISH's own announcement and what is somebody
    else's reporting. An item with a `cta` gets a named button instead, for the
    cases where the client has supplied the label and the destination
    themselves. An item marked `internal` has its own article here and is linked
    normally; everything else leaves the site, so it opens in a new tab with
    `rel="noopener noreferrer"`.
    """
    if u.get("cta"):
        # An item with its own article on this site stays on this site: no new
        # tab, and no "opens in a new tab" for a screen reader to announce
        # about a link that does not.
        if u.get("internal"):
            return (f'<p class="update-card__cta">'
                    f'<a class="{button_class}" href="{u["url"]}">{u["cta"]}'
                    f'</a></p>')
        return (f'<p class="update-card__cta">'
                f'<a class="{button_class}" href="{u["url"]}"'
                f' target="_blank" rel="noopener noreferrer">{u["cta"]}'
                f'<span class="visually-hidden"> (opens in a new tab)</span>'
                f'</a></p>')
    return (f'<p class="update-card__source">\n'
            f'                Learn more: <a href="{u["url"]}" target="_blank"'
            f' rel="noopener noreferrer">{u["source"]}</a>\n'
            f'              </p>')


def update_card(u, *, compact=False):
    media = ""
    if not compact:
        sizes = "(max-width: 640px) 92vw, (max-width: 900px) 46vw, 30vw"
        nat = " update-card__media--natural" if u.get("uncrop") else ""
        media = (f'<div class="update-card__media{nat}">'
                 f'{picture(u["img"], sizes)}</div>')
    return f"""<article class="update-card reveal">
            {media}
            <div class="update-card__body">
              <p class="update-card__meta">
                <span class="update-card__tag">{u['tag']}</span>
                <span class="update-card__date">{u['date']}</span>
              </p>
              <h3>{u['title']}</h3>
              <p>{u['body']}</p>
              {update_link(u)}
            </div>
          </article>"""


# ================================================================ home ===

# The seven-step handling sequence, in the co-operative's own order and their
# own words for what each step involves.
#
# Every step now carries a photograph of what it describes. Three of them were
# icon panels until the client asked for pictures and confirmed the set already
# in the project was the set to use:
#
#   Selecting / Receiving  workers sorting the catch at the stainless table,
#                          which is the selection the step describes
#   Tally                  closed, labelled cartons - "boxes are covered"
#   Shipping               sealed cartons loaded in a refrigerated container
#
# `icon` is kept as the fallback for any step added later without a picture.
PROCESS = [
    ("09-lobster-processing-table", "handling", "Selecting / Receiving",
     "Catch is received and selected against Belize Fisheries Department "
     "regulations on size and weight."),
    ("07-lobster-washing-station", "handling", "Cleaning / Processing",
     "Product is rinsed and prepared at the stainless washing station before "
     "it goes any further."),
    ("08-lobster-weighing-and-sorting", "seal", "Grading",
     "Graded and weighed by 10 lb. units."),
    ("05-lobster-tail-packing-boxes", "crate-fish", "Wrapping / Packing",
     "Product is bagged and packed into cartons by hand, ready for freezing."),
    ("belizean-pride-packaged-products", "tag", "Tally",
     "Boxes are covered, and the date, lot number and lobster size are "
     "recorded on each one."),
    ("10-cold-storage-room", "steward", "Cold Storage",
     "Packed cartons move into cold storage and stay there until they ship."),
    ("seafood-shipment-cold-storage", "route", "Shipping",
     "Cartons leave the facility under temperature control."),
]

# The six verified products, grouped for the homepage. The full catalogue with
# scientific names lives on seafood-services.html; this is a gateway, so it
# names all six without repeating the detail.
HOME_SEAFOOD = [
    ("03-belizean-pride-raw-lobster-tails", "Spiny lobster", "lobster",
     "Tails, head meat, and whole lobster raw or cooked &mdash; four frozen "
     "lobster products from Belize&rsquo;s spiny lobster fishery."),
    ("04-fresh-conch-processing-closeup", "Queen conch", "conch",
     "Frozen queen conch meat, 85% cleaned, handled and packed at the "
     "co-operative&rsquo;s own facility."),
    ("lionfish-fillets-4x3", "Lionfish", "lionfish",
     "Lionfish fillet, taken from an invasive species that Belizean fishers "
     "help keep in check."),
]


def process_step(stem, ico, title, body, n):
    """One portrait card in the handling sequence.

    A step with no photograph yet gets the same treatment a product with no
    truthful photograph gets: an icon on a navy panel, keeping the row even
    without labelling somebody else's picture as this step.
    """
    if stem:
        media = picture(
            stem, "(max-width: 620px) 40vw, (max-width: 1024px) 44vw, 15vw",
            full=True)
    else:
        media = icon(ico, "step__mark")
    mark = "" if stem else " step__media--mark"
    return f"""<li class="step reveal">
            <div class="step__media{mark}">
              {media}
              <span class="step__n" aria-hidden="true">{n}</span>
            </div>
            <div class="step__body">
              <h3>{title}</h3>
              <p>{body}</p>
            </div>
          </li>"""


# The six approved hero images, in the approved order.
#
# All six are photographs the client supplied specifically for the hero, each
# rendered as a pair: a landscape frame for the desktop hero and a 9:16
# portrait frame for the phone, so the browser picks the crop that matches the
# frame it is filling rather than cropping one frame to fit both.
#
# The order is theirs: the diver on the dock opens, because it is the one frame
# where a Belizean fisher, the dock and the lobster itself all read at a glance.
# The diver at sea took the slot vacated by the last V1 concept image, a boat
# leaving the harbour. The two Miami 2026 frames sit together in the middle, and
# the packed Belizean Pride range closes the rotation, so it still runs from the
# water, through the people who sell it, to the market.
#
# The Food Taipei stand that used to hold slot four came out when the client
# sent the Miami photographs to replace it. Its derivatives and alt text are
# still in the repository, so it can come back by name.
#
# No concept imagery is left in the hero. `hero-2-boat-leaving-harbour` still
# exists because the Gallery's video facade uses it as a poster, but it is no
# longer a slide.
HERO_SLIDES = [
    "hero-lobster-diver-dock",
    "hero-diver-lobster-catch",
    "hero-lobster-boat-catch",
    "hero-miami-delegation",
    "hero-miami-representative-sailboat",
    "hero-belizean-pride-range",
]


def home():
    slide_html = []
    for i, stem in enumerate(HERO_SLIDES):
        active = " is-active" if i == 0 else ""
        slide_html.append(
            f"""<div class="hero__slide hero__slide--{i + 1}{active}">
            {hero_picture(stem, i + 1, eager=(i == 0))}
          </div>"""
        )

    seafood_cards = []
    for stem, title, ico, body in HOME_SEAFOOD:
        if stem:
            media = f'<div class="card__media">{picture(stem, "(max-width: 640px) 92vw, (max-width: 900px) 46vw, 30vw")}</div>'
        else:
            # No authentic lionfish photograph was supplied, and labelling any
            # other fish as lionfish would be a false caption. The card carries
            # the species mark instead.
            media = f"""<div class="card__media card__media--mark">
              {icon(ico, "card__mark")}
            </div>"""
        seafood_cards.append(f"""<article class="card reveal">
            {media}
            <div class="card__body">
              <h3 class="h-icon">{icon(ico, "h-icon__mark")} {title}</h3>
              <p>{body}</p>
              <a class="arrow-link" href="seafood-services.html">See the products</a>
            </div>
          </article>""")

    return (
        head(
            "NATFISH Belize | Fisher-Owned Seafood Co-operative Since 1966",
            "A member-owned co-operative of 636 Belizean fishers, registered in "
            "Belize City in 1966. Frozen spiny lobster, queen conch and lionfish "
            "fillet prepared for local and international markets.",
            "index.html",
            preload=hero_preload(HERO_SLIDES[0]),
        )
        + header("index.html")
        + identity_ribbon()
        + f"""
    <section class="hero" data-carousel aria-label="NATFISH">
      <div class="hero__panel">
        <div class="hero__content">
          <p class="hero__eyebrow"><strong>NATFISH</strong> <span class="hero__eyebrow-sep" aria-hidden="true">|</span> Member-owned in Belize since 1966</p>
          <h1>From Belize's waters to markets around the world.</h1>
          <p class="hero__copy">
            A co-operative of {MEMBERS} Belizean fishers, preparing quality frozen
            seafood for local and international markets.
          </p>
          <div class="hero__actions">
            <a class="btn btn--primary" href="seafood-services.html">Explore Our Seafood</a>
            <a class="btn btn--ghost" href="{BUYER_CTA}">Buyer Enquiry</a>
          </div>
        </div>
      </div>

      <div class="hero__media" data-carousel-viewport>
        {"".join(slide_html)}
      </div>
    </section>

    <div class="trust">
      <div class="container">
        <ul class="trust__list trust__list--four">
          <li class="trust__item">{icon("seal")} Registered {FOUNDED_DATE}</li>
          <li class="trust__item">{icon("net")} {MEMBERS} Fisher Members</li>
          <li class="trust__item">{icon("handling")} {COMMITTEE.title()} Elected Committee Members</li>
          <li class="trust__item">{icon("route")} Belizean Seafood for International Markets</li>
        </ul>
      </div>
    </div>
{holiday_section()}
    <section class="section" aria-labelledby="home-about-h">
      <div class="container">
        <div class="split">
          <div class="reveal">
            <span class="eyebrow">About NATFISH</span>
            <h2 id="home-about-h">A co-operative owned by Belizean fishers</h2>
            <p class="lede">
              {LEGAL_NO_DOT} was registered in Belize City on {FOUNDED_DATE} and
              has grown to {MEMBERS} fisher members. It is owned by those members
              and governed by a {COMMITTEE}-member Managing Committee elected from
              the membership.
            </p>
            <p>
              The co-operative supports its members through education in fishery
              management, and by purchasing and marketing their produce &mdash;
              working to secure the best possible value in international markets
              and improve members' livelihoods.
            </p>
            <a class="arrow-link" href="about.html">About NATFISH</a>
          </div>
          <div class="split__media reveal">
            {picture("03-lobster-processing-room-wide", "(max-width: 860px) 92vw, 46vw")}
          </div>
        </div>
      </div>
    </section>

    <section class="section section--sand" aria-labelledby="home-process-h">
      <div class="container">
        <div class="section-head section-head--rule reveal section-head--center">
          {RULE_WAVE}
          <span class="eyebrow">Inside the facility</span>
          <h2 id="home-process-h">Care from processing to cold storage</h2>
          <p class="lede">
            Seven steps between the landing and the container, at the
            co-operative&rsquo;s own facility.
          </p>
        </div>

        <ol class="steps">
          {"".join(process_step(stem, ico, t, b, i + 1) for i, (stem, ico, t, b) in enumerate(PROCESS))}
        </ol>
      </div>
    </section>

    <section class="section" aria-labelledby="home-seafood-h">
      <div class="container">
        <div class="section-head section-head--rule reveal section-head--center">
          {RULE_WAVE}
          <span class="eyebrow">Seafood &amp; Services</span>
          <h2 id="home-seafood-h">Three products from Belizean waters</h2>
          <p class="lede">
            Spiny lobster, queen conch and lionfish. Availability follows
            Belize&rsquo;s regulated seasons and is confirmed directly with
            NATFISH.
          </p>
        </div>

        <div class="grid grid--3">
          {"".join(seafood_cards)}
        </div>
      </div>
    </section>

    <section class="season-feature" aria-labelledby="home-seasons-h">
      <div class="season-feature__media">
        {picture("fisherman-at-sea", "(max-width: 900px) 100vw, 52vw")}
      </div>
      <div class="season-feature__panel">
        <div class="season-feature__inner">
          <p class="hero__eyebrow">Seafood Seasons</p>
          <h2 id="home-seasons-h">Know the Season. Protect the Future.</h2>
          <p class="hero__copy">
            Belize closes its lobster and conch fisheries every year so stocks
            can breed. Those closed seasons are what keep the fishery, and the
            livelihoods built on it, working season after season.
          </p>
          <div class="hero__actions">
            <a class="btn btn--primary" href="seafood-seasons.html">View Seafood Seasons</a>
            <a class="btn btn--ghost" href="{BUYER_CTA}">Check Current Availability</a>
          </div>
        </div>
      </div>
    </section>

    <section class="section section--navy" aria-labelledby="home-resp-h">
      <div class="container">
        <div class="split split--media-right">
          <div class="split__media reveal">
            {picture("02-lobster-packing-line-portrait", "(max-width: 860px) 92vw, 46vw")}
          </div>
          <div class="reveal">
            <span class="eyebrow">Responsible Fisheries</span>
            <h2 class="h-icon" id="home-resp-h">{icon("steward", "h-icon__mark")} Food safety and careful handling</h2>
            <p class="lede">
              NATFISH works to operate in accordance with HACCP and U.S. FDA
              regulations. Food safety and consumer protection are among the
              co-operative's highest priorities as it supports globally
              recognized artisanal fishing.
            </p>
            <a class="arrow-link" href="responsible.html">Responsible Fisheries</a>
          </div>
        </div>
      </div>
    </section>

    <section class="section" aria-labelledby="home-news-h">
      <div class="container">
        <div class="section-head section-head--split reveal">
          <div>
            <span class="eyebrow">What&rsquo;s New</span>
            <h2 class="h-icon" id="home-news-h">{icon("news", "h-icon__mark")} Latest updates</h2>
          </div>
          <a class="arrow-link" href="news.html">All updates</a>
        </div>
        <div class="grid grid--2">
          {update_card(UPDATES[0])}
          {update_card(UPDATES[1])}
        </div>
      </div>
    </section>

    <section class="section section--sand" aria-labelledby="home-insights-h">
      <div class="container">
        <div class="section-head section-head--split reveal">
          <div>
            <span class="eyebrow">Insights</span>
            <h2 class="h-icon" id="home-insights-h">{icon("steward", "h-icon__mark")} Insights from NatFish</h2>
          </div>
          <a class="arrow-link" href="{INSIGHTS_PAGE}">All insights</a>
        </div>
        <p class="lede reveal" style="margin-bottom:clamp(1.4rem,3vw,2rem)">
          Evergreen writing on Belizean seafood: what the co-operative handles,
          how it is prepared and what buyers should know.
        </p>
        <div class="insight-grid insight-grid--feature">
          {article_card(ARTICLES[0])}
        </div>
      </div>
    </section>

    <section class="section" aria-labelledby="home-gallery-h">
      <div class="container">
        <div class="section-head section-head--split reveal">
          <div>
            <span class="eyebrow">Gallery</span>
            <h2 class="h-icon" id="home-gallery-h">{icon("gallery", "h-icon__mark")} The people, the process, the product</h2>
          </div>
          <a class="arrow-link" href="gallery.html">View the gallery</a>
        </div>
        <a class="gallery-preview reveal" href="gallery.html"
           aria-label="View the NATFISH gallery">
          {picture("06-lobster-tail-packing-close", "(max-width: 700px) 46vw, 31vw")}
          {picture("02-belizean-pride-orange-lobster-tails", "(max-width: 700px) 46vw, 31vw")}
          {picture("04-wild-caught-frozen-conch", "(max-width: 700px) 46vw, 31vw")}
        </a>
      </div>
    </section>
"""
        + cta_band(
            "For Buyers",
            "Looking to source Belizean seafood?",
            "Tell NATFISH what you need and the team will review your enquiry "
            "and come back to you on availability and next steps.",
            [
                f'<a class="btn btn--primary" href="{BUYER_CTA}">Buyer Enquiry</a>',
                f'<a class="btn btn--ghost" href="seafood-services.html">Seafood &amp; Services</a>',
            ],
        )
        + contact_strip()
        + footer()
    )


# =============================================================== about ===

def about():
    return (
        head(
            "About NATFISH | Belizean Fisher-Owned Co-operative Since 1966",
            f"{LEGAL_NO_DOT} was registered in Belize City on {FOUNDED_DATE} and "
            f"has grown to {MEMBERS} fisher members, governed by a "
            f"{COMMITTEE}-member Managing Committee elected from the membership.",
            "about.html",
            faq=FAQ_ABOUT,
            preload=about_hero_preload("about-facility"),
        )
        + header("about.html")
        + page_hero(
            "About NATFISH",
            "A member-owned society, registered in 1966",
            "NATFISH was built so that Belizean fishers could combine their "
            "effort and reach markets no single fisher could reach alone.",
            "About NATFISH",
            photo="about-facility",
        )
        + f"""
    <section class="section">
      <div class="container">
        <div class="identity-panel reveal">
          {logo_full("logo-full", 420)}
          <div>
            <span class="eyebrow">Legal name</span>
            <p class="lede" style="margin:0">{LEGAL}</p>
          </div>
        </div>

        <div class="split" style="margin-top:clamp(2.5rem,5vw,4rem)">
          <div class="reveal">
            <span class="eyebrow">History</span>
            <h2>Registered on {FOUNDED_DATE}</h2>
            <p>
              {LEGAL_NO_DOT} was registered in Belize City. What began with 20
              members has grown into a member-owned co-operative of {MEMBERS}
              fishers.
            </p>
            <p>
              The co-operative is owned by its members and governed by a
              {COMMITTEE}-member Managing Committee elected from the general
              membership. Members are not customers of the Society; they are its
              owners, and the committee is there to support and serve its
              members.
            </p>
            <p>
              NATFISH supports its members through education in fishery
              management, and by purchasing and marketing their produce. Its aim
              is to secure the best possible value in international markets and
              to improve the livelihoods of the fishers who own it.
            </p>
          </div>
          <div class="reveal">
            <div class="split__media" style="margin-bottom:1.5rem">
              {picture("03-lobster-processing-room-wide", "(max-width: 860px) 92vw, 46vw")}
            </div>
            <ul class="factlist">
              <li>
                <span class="factlist__key">Members</span>
                <span class="factlist__val">{MEMBERS} fishers</span>
              </li>
              <li>
                <span class="factlist__key">Governance</span>
                <span class="factlist__val">{COMMITTEE.title()}-member Managing Committee, elected by the membership</span>
              </li>
              <li>
                <span class="factlist__key">Base</span>
                <span class="factlist__val">{ADDRESS}</span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </section>

    <section class="section section--sand" aria-labelledby="about-model-h">
      <div class="container">
        <div class="section-head reveal section-head--center">
          <span class="eyebrow">The co-operative model</span>
          <h2 id="about-model-h">Members own it, and members govern it</h2>
          <p class="lede">
            NATFISH is owned by the {MEMBERS} fishers who make it up. Members
            elect a {COMMITTEE}-member Managing Committee, and that committee
            serves as the board overseeing the Society.
          </p>
        </div>

        <ol class="flow reveal">
          <li class="flow__step">
            <span class="flow__num">01</span>
            <span class="flow__label">Fishers</span>
            <span class="flow__note">{MEMBERS} members harvest in Belizean waters</span>
          </li>
          <li class="flow__step">
            <span class="flow__num">02</span>
            <span class="flow__label">Co-operative</span>
            <span class="flow__note">The Society purchases members' produce</span>
          </li>
          <li class="flow__step">
            <span class="flow__num">03</span>
            <span class="flow__label">Processing</span>
            <span class="flow__note">Handling, sorting, packing and cold storage</span>
          </li>
          <li class="flow__step">
            <span class="flow__num">04</span>
            <span class="flow__label">Market</span>
            <span class="flow__note">Buyers at home and internationally</span>
          </li>
        </ol>
      </div>
    </section>

    <section class="section" aria-labelledby="about-fishers-h">
      <div class="container">
        <div class="split split--media-right">
          <div class="split__media reveal">{picture("01-lobster-packing-team-wide", "(max-width: 860px) 92vw, 46vw")}</div>
          <div class="reveal">
            <span class="eyebrow">The fishers behind NATFISH</span>
            <h2 class="h-icon" id="about-fishers-h">{icon("net", "h-icon__mark")} Behind every product is a fishing community</h2>
            <p class="lede">
              {MEMBERS} fisher members, and the people who receive, prepare and
              pack what they land. The co-operative is the structure that
              connects their work at sea to a buyer.
            </p>
            <p>
              The Co-operative gives a fisher more than a buyer for the day&rsquo;s
              catch. It gives a share in the organization, a vote in how it is
              run, and a route to markets that would otherwise be out of reach.
            </p>
            <p>
              Through the Society, Belizean Pride Seafood has reached buyers in
              {MARKETS}.
            </p>
            <figure class="inline-figure">
              {picture("belizean-pride-packaged-products", "(max-width: 860px) 60vw, 300px", tiers=(480, 720))}
            </figure>
          </div>
        </div>
      </div>
    </section>

    <section class="section section--sand" aria-labelledby="about-mile-h">
      <div class="container container--narrow">
        <div class="section-head reveal section-head--center">
          <span class="eyebrow">Milestones</span>
          <h2 id="about-mile-h">Milestones</h2>
        </div>
        <ol class="timeline reveal">
          <li>
            <span class="timeline__year">{FOUNDED_DATE.split()[-1]}</span>
            <div>
              <h3>Co-operative registered in Belize City</h3>
              <p>
                The Society and its by-laws were registered on {FOUNDED_DATE}.
              </p>
            </div>
          </li>
          <li>
            <span class="timeline__year">{MEMBERS}</span>
            <div>
              <h3>Fisher members</h3>
              <p>
                Membership has grown from 20 members to {MEMBERS} fishers.
              </p>
            </div>
          </li>
          <li>
            <span class="timeline__year">{COMMITTEE.title()}</span>
            <div>
              <h3>Elected Managing Committee members</h3>
              <p>
                The Managing Committee is selected from the general membership
                and governs the Society on the members' behalf.
              </p>
            </div>
          </li>
          <li>
            <span class="timeline__year">Markets</span>
            <div>
              <h3>Belizean seafood supplied internationally</h3>
              <p>
                NATFISH has supplied Belizean seafood to {MARKETS}.
              </p>
            </div>
          </li>
        </ol>
        <p class="note" style="margin-top:1.5rem">
          Membership, governance and market figures come from the
          <a href="{SRC_FISHERYPROGRESS}" target="_blank" rel="noopener noreferrer">FisheryProgress institutional strengthening report</a>
          and
          <a href="{SRC_FISHWISE}" target="_blank" rel="noopener noreferrer">FishWise</a>.
        </p>
      </div>
    </section>
"""
        + faq_section(
            FAQ_ABOUT,
            heading="About the co-operative, answered",
            intro="The questions people most often ask about who NatFish is "
                  "and how it is run.")
        + cta_band(
            "Next",
            "See what the co-operative brings to market",
            "Frozen spiny lobster, queen conch and lionfish fillet, and the "
            "co-operative functions that carry a member's catch to a buyer.",
            [
                '<a class="btn btn--primary" href="seafood-services.html">Seafood &amp; Services</a>',
                f'<a class="btn btn--ghost" href="{BUYER_CTA}">Buyer Enquiry</a>',
            ],
        )
        + footer()
    )


def ai_button(label, fallback, css="btn btn--ai", product=None, aria=None):
    """An "Ask NATFISH AI" trigger.

    Always a real link with a real destination. natfish-ai.js upgrades it to
    open the chat panel once the widget is ready, and leaves it alone when it
    is not, so a visitor never meets a control that does nothing.

    `product` names an approved product for the accessible label and for the
    context line the script will pass if and when Chatbase exposes a supported
    way to pass one. It is never used to inject text into the widget by other
    means.
    """
    attrs = ""
    if product:
        attrs += f' data-ai-product="{product}"'
    if aria:
        attrs += f' aria-label="{aria}"'
    return (f'<a class="{css}" href="{fallback}" data-ai-open{attrs}>'
            f'{ICON_CHAT} {label}</a>')


def order_button(prod, css="btn btn--ai btn--sm", fallback=f"{AI_PAGE}#ai-embed"):
    """The per-product order action, with a product-specific accessible name.

    The fallback matters: if the script never runs this is an ordinary link,
    and it has to land somewhere the visitor can actually start an order. From
    another page that is the AI page's own embed; on the AI page itself the
    caller passes the in-page anchor.
    """
    return ai_button(
        "Order with NATFISH AI", fallback,
        css=css, product=prod["name"],
        aria=f'Start an order for {prod["name"]} with NATFISH AI',
    )


def order_thumb(prod):
    """The small square beside a product in the order list.

    Five of the six products have a photograph that is truthfully theirs; the
    sixth, whole cooked lobster, has none, and no borrowed or approximate image
    is used for it. Those carry the species mark on a navy panel instead - the same
    substitution the product cards on Seafood & Services already make, so a
    visitor moving between the two pages sees one consistent treatment rather
    than a gap where a picture should be.
    """
    if prod["img"]:
        return f"""<div class="order-item__media">
              {picture(prod["img"], "(max-width: 560px) 92vw, 96px", ratio="1 / 1")}
            </div>"""
    return f"""<div class="order-item__media order-item__media--mark">
              {icon(prod["icon"], "order-item__mark")}
            </div>"""


# ==================================================== seafood-services ===

# The six verified products, in the order the client supplied them. Scientific
# names are marked up with <i> and are never translated.
#
# The image column is deliberately sparse. Four of the six share the two
# lobster-tail photographs because those are the only packaging photographs
# supplied; head meat, whole lobster and lionfish have no photograph of their
# own, and captioning a different product with their name would be a false
# label. Those cards carry the species mark instead.
CATALOGUE = [
    # These two photographs were the wrong way round: the client confirmed that
    # the carton in products/03 holds whole raw lobster, and that the tray in
    # official/09 holds tails. The stems keep their original filenames - they
    # are referenced from the gallery and the generated dimension tables - but
    # the alt text and short labels in build_shell.py were corrected to match
    # what each photograph actually shows.
    {
        "name": "Frozen Spiny Lobster Tails",
        "sci": "Panulirus argus",
        "icon": "lobster",
        "img": "09-lobster-processing-table",
        "body": "Lobster tails, prepared and packed at the co-operative's own "
                "facility.",
    },
    {
        "name": "Frozen Lobster Head Meat",
        "sci": "Panulirus argus",
        "icon": "lobster",
        # The client's own packaged head-meat photograph, already approved and
        # running in the gallery. Asked for by name in the change document.
        "img": "04-belizean-pride-lobster-head-meat",
        "body": "Head meat recovered during lobster processing and frozen for "
                "market.",
    },
    {
        "name": "Frozen Whole Raw Lobster",
        "sci": "Panulirus argus",
        "icon": "lobster",
        "img": "03-belizean-pride-raw-lobster-tails",
        "body": "Whole spiny lobster, frozen raw rather than tailed.",
    },
    {
        "name": "Frozen Whole Cooked Lobster",
        "sci": "Panulirus argus",
        "icon": "lobster",
        # MISSING ASSET. The client asked for a cooked-product photograph here
        # and no verified one exists in the project. The only cooked lobster
        # anywhere in the set is products/02, which shows cooked *tails*, and
        # the raw whole lobster on the card above is explicitly not to be
        # reused. So this card keeps the species mark until NATFISH supplies a
        # photograph of whole cooked lobster.
        "img": None,
        "body": "Whole spiny lobster, cooked before freezing.",
    },
    {
        "name": "Frozen Queen Conch, 85% Cleaned",
        "sci": "Strombus gigas",
        "icon": "conch",
        "img": "04-wild-caught-frozen-conch",
        "body": "Queen conch meat, cleaned to 85% and frozen for market.",
    },
    {
        "name": "Lionfish Fillet",
        "sci": "Pterois volitans",
        "icon": "lionfish",
        # Was the navy species mark until the client supplied this photograph.
        # It is a 4:3 file in a 16:10 card, so `cover` trims the top and bottom;
        # the focal point holds the tray whole rather than shaving its front lip.
        "img": "lionfish-fillets-4x3",
        "focus": "50% 58%",
        "body": "Fillet from an invasive Indo-Pacific species that Belizean "
                "fishers help keep in check on the reef.",
    },
]

# Frozen Fish Fillets and Frozen Fish Portions were removed from the catalogue
# at the client's instruction. Their photographs stay in the gallery, which the
# same brief said not to touch.

AVAILABILITY_NOTE = (
    'Product availability follows <a href="seafood-seasons.html">Belize&rsquo;s '
    'regulated seasons</a> and current supply. '
    '<a href="{cta}">Contact NATFISH</a> to discuss current availability, '
    'specifications and buyer requirements.'
)


def sci_line(prod):
    """The species line, or nothing where no species is supported."""
    if not prod.get("sci"):
        return ""
    return f'<p class="product__sci"><i>{prod["sci"]}</i></p>'


def product_card(prod):
    """One catalogue entry. Photographs are only used where they are truthful."""
    if prod["img"]:
        media = f"""<div class="product__media">
              {picture(prod["img"], "(max-width: 640px) 92vw, (max-width: 1024px) 46vw, 31vw", full=True, focus=prod.get("focus"), alt=prod.get("alt"))}
            </div>"""
    else:
        media = f"""<div class="product__media product__media--mark">
              {icon(prod["icon"], "product__mark")}
            </div>"""
    return f"""<article class="product reveal">
            {media}
            <div class="product__body">
              <h3>{prod["name"]}</h3>
              {sci_line(prod)}
              <p>{prod["body"]}</p>
              <div class="product__actions">
                {order_button(prod)}
                <a class="arrow-link" href="{BUYER_CTA}">Enquire by email or WhatsApp</a>
              </div>
            </div>
          </article>"""


BRAND_ID = f"{SITE_URL}/#belizean-pride"
CATALOGUE_ID = f"{SITE_URL}/seafood-services.html#catalogue"


# ------------------------------------------------------------------ FAQ --
#
# Every answer below is drawn from something the site already states and that
# the research supports: the registration date, the membership figure, the
# committee, the address, the two sets of opening hours, the six products, the
# species, the standing season dates and legal sizes, and the food-safety and
# traceability wording that Responsible Fisheries already uses. Nothing here
# introduces a fact that is not elsewhere on the site.
#
# What is deliberately NOT answered: price, minimum order, lead time, shipping,
# stock, certification status and capacity. Those are exactly the questions an
# answer engine would most like to quote, and exactly the ones NATFISH has to
# answer per enquiry. Where the question is unavoidable, the answer says who to
# ask rather than guessing on the co-operative's behalf.

FAQ_ABOUT = [
    ("What is NatFish?",
     "NatFish is the working name of " + LEGAL_NO_DOT + ", a member-owned "
     "co-operative of Belizean fishers. The Society purchases, processes and "
     "markets its members&rsquo; catch so that fishers can reach buyers no "
     "single fisher could reach alone."),
    ("When was NatFish founded?",
     f"The Society was registered in Belize City on {FOUNDED_DATE}."),
    ("Who owns NatFish?",
     f"Its fisher members. NatFish has {MEMBERS} members, and it is governed "
     f"by a {COMMITTEE}-member Managing Committee elected from the "
     "membership."),
    ("What is NatFish&rsquo;s full registered name?",
     f"{LEGAL} It is a registered co-operative society in Belize."),
    ("Where is NatFish based?",
     f"At {ADDRESS}."),
]

FAQ_PRODUCTS = [
    ("What seafood products does NatFish sell?",
     "Six: " + ", ".join(p["name"] for p in CATALOGUE[:-1]) + " and "
     + CATALOGUE[-1]["name"] + "."),
    ("What is Belizean Pride?",
     f"Belizean Pride is the seafood product line of {LEGAL_NO_DOT}. It is the "
     "brand the co-operative&rsquo;s own packed product carries."),
    ("Which species does NatFish handle?",
     # The Linnaean names sit in their own element rather than in brackets
     # inside the sentence. That is the convention sci_line() already uses on
     # the product cards, and it is what the translation extractor needs: it
     # keys on text nodes, so a name spliced mid-sentence would break the
     # sentence around it into three untranslatable fragments.
     "Caribbean spiny lobster, queen conch and lionfish. "
     "<i>Panulirus argus, Strombus gigas, Pterois volitans</i>"),
    ("Does NatFish publish prices?",
     "No. Availability follows Belize&rsquo;s regulated seasons and current "
     "supply, so price and format are confirmed with the NatFish team for each "
     "enquiry rather than published on the website."),
    ("How do I place an order with NatFish?",
     "Start an order request with NATFISH AI from any page, or contact the "
     f"team directly by email at {EMAIL}, on WhatsApp at {MOBILE_DISPLAY}, or "
     f"by telephone at {TEL_DISPLAY}. A NatFish team member confirms every "
     "order."),
]

FAQ_SEASONS = [
    ("When is lobster season open in Belize?",
     "The standard open season for Caribbean spiny lobster runs from "
     "1 July to 28 February, or 29 February in a leap year. The closed season "
     "runs from 1 March to 30 June."),
    ("When is conch season open in Belize?",
     "The standard open season for queen conch runs from 1 October to "
     "30 June, with a closed season from 1 July to 30 September. It may close "
     "earlier than that date when the national catch quota is reached."),
    ("What is the minimum legal size for spiny lobster in Belize?",
     "A minimum carapace length of 3 inches and a minimum tail weight of "
     "4 ounces."),
    ("What is the minimum legal size for queen conch in Belize?",
     "A minimum shell length of 7 inches, a minimum market-clean weight of "
     "3 ounces and a minimum fillet weight of 2.75 ounces."),
    ("Does an open season mean NatFish has product available?",
     "No. A regulatory open season is not a stock statement. Season dates "
     "summarise standing Belize Fisheries regulations and can change through "
     "quota closures or official management notices, so please contact NatFish "
     "to confirm current availability before making purchasing arrangements."),
]

FAQ_CONTACT = [
    ("How do I contact NatFish?",
     f"By email at {EMAIL}, on WhatsApp at {MOBILE_DISPLAY}, or by telephone "
     f"at {TEL_DISPLAY} or {TEL2_DISPLAY}."),
    ("Does NatFish have a WhatsApp number?",
     f"Yes. {MOBILE_DISPLAY} is the co-operative&rsquo;s mobile and WhatsApp "
     "line."),
    ("What are NatFish&rsquo;s opening hours?",
     # Built from the same two schedules the Contact page prints, so a change
     # to either one changes the answer with it. Both already end in "m." so
     # the sentence takes no full stop of its own.
     "The office is open "
     + "; ".join(f"{day}, {time}" for day, time in OFFICE_HOURS)
     + " The seafood market is open "
     + "; ".join(f"{day}, {time}" for day, time in MARKET_HOURS)),
    ("Where is the NatFish seafood market?",
     f"At {ADDRESS}, which is also the co-operative&rsquo;s office."),
    ("Can I contact NatFish in Spanish?",
     "Yes. The team and NATFISH AI both work in English and Spanish."),
]

FAQ_RESPONSIBLE = [
    ("How does NatFish handle food safety?",
     "NatFish works to operate in accordance with HACCP principles and "
     "U.S. FDA regulations for the handling of its seafood."),
    ("Is NatFish involved in fisheries sustainability work?",
     "NatFish has participated in seafood traceability work and in "
     "Belize&rsquo;s spiny lobster Fishery Improvement Project."),
    ("Why does Belize close its lobster and conch seasons?",
     "Closed seasons give the species time to breed, which is what keeps the "
     "fishery, and the livelihoods built on it, working season after season."),
]


def catalogue_nodes():
    """The six products, as an ItemList of Product entities.

    NO offer, price, availability, weight, grade or delivery. NATFISH quotes
    every one of those against the current season and the size of the order,
    and a machine that reads a price out of this graph would republish it long
    after it stopped being true. What IS here is the part that does not change:
    what each product is, the species it comes from, who makes it and what it
    looks like.

    The one product without a photograph gets no `image` key rather than a
    borrowed one, exactly as the card itself gets a species mark rather than a
    stand-in photograph.
    """
    brand = {
        "@type": "Brand",
        "@id": BRAND_ID,
        "name": "Belizean Pride",
        "description": (
            f"The seafood product line of {LEGAL_NO_DOT}."),
    }
    products = []
    for prod in CATALOGUE:
        slug = prod["name"].lower().replace(",", "").replace("%", "pct")
        slug = "-".join(slug.split())
        node = {
            "@type": "Product",
            "@id": f"{CATALOGUE_ID}-{slug}",
            "name": _plain(prod["name"]),
            "description": _plain(prod["body"]),
            "brand": {"@id": BRAND_ID},
            "manufacturer": {"@id": ORG_ID},
            "category": "Seafood",
            "additionalProperty": [{
                "@type": "PropertyValue",
                "name": "Species",
                "value": prod["sci"],
            }],
        }
        if prod["img"]:
            node["image"] = f"{SITE_URL}/{shipped_image(prod['img'])}"
        products.append(node)
    catalogue = {
        "@type": "ItemList",
        "@id": CATALOGUE_ID,
        "name": "NATFISH seafood products",
        "numberOfItems": len(products),
        "itemListElement": [
            {"@type": "ListItem", "position": i, "item": {"@id": n["@id"]}}
            for i, n in enumerate(products, start=1)
        ],
    }
    return [brand, catalogue] + products


def seafood_services():
    return (
        head(
            "Belizean Lobster, Conch &amp; Lionfish Products | NATFISH",
            "Frozen spiny lobster tails, lobster head meat, whole raw and cooked "
            "lobster, queen conch 85% cleaned and lionfish fillet, prepared by a "
            "Belizean fisher-owned co-operative.",
            "seafood-services.html",
            extra_nodes=catalogue_nodes(),
            faq=FAQ_PRODUCTS,
            preload=page_banner_preload("banner-seafood-services"),
        )
        + header("seafood-services.html")
        + page_hero(
            "Seafood &amp; Services",
            "Six products, and the co-operative behind them",
            "What NATFISH brings to market, and the co-operative functions that "
            "carry a member's catch from the water to a buyer.",
            "Seafood &amp; Services",
            banner="banner-seafood-services",
        )
        + f"""
    <div class="container">
      <div class="season-callout reveal">
        <p>
          Availability changes with the season and the fishery. View Belize's
          standard seafood seasons before making an enquiry.
        </p>
        <div class="season-callout__actions">
          <a class="btn btn--primary btn--sm" href="seafood-seasons.html">View Seafood Seasons</a>
          <a class="btn btn--outline btn--sm" href="{BUYER_CTA}">Ask NATFISH What Is Available</a>
        </div>
      </div>
    </div>

    <section class="section" aria-labelledby="sf-catalogue-h">
      <div class="container">
        <div class="section-head section-head--rule reveal section-head--center">
          {RULE_WAVE}
          <span class="eyebrow">Product catalogue</span>
          <h2 id="sf-catalogue-h">Frozen seafood from Belizean waters</h2>
          <p class="lede">
            Four spiny lobster preparations, queen conch and lionfish fillet.
            Specifications and current availability are confirmed directly with
            NATFISH.
          </p>
        </div>

        <div class="products">
          {"".join(product_card(p) for p in CATALOGUE)}
        </div>

        <p class="notice reveal" style="margin-top:clamp(2rem,4vw,3rem)">
          {AVAILABILITY_NOTE.format(cta=BUYER_CTA)}
        </p>

        <p class="note reveal">{RECREATION_NOTE}</p>
      </div>
    </section>

    <section class="section" aria-labelledby="sf-ops-h">
      <div class="container">
        <div class="split">
          <div class="split__media reveal">
            {picture("03-lobster-processing-room-wide", "(max-width: 860px) 92vw, 46vw")}
          </div>
          <div class="reveal">
            <span class="eyebrow">Operations</span>
            <h2 class="h-icon" id="sf-ops-h">{icon("handling", "h-icon__mark")} Where the products are prepared</h2>
            <p class="lede">
              Every product on this page is received, prepared, weighed, packed
              and frozen at the Co-operative's own facility in Belize City.
            </p>
            <p>
              That is what a member can rely on: their catch is handled by the
              Society they own, and it leaves under the Society's name.
            </p>
            <a class="arrow-link" href="responsible.html">Food safety and handling</a>
          </div>
        </div>
      </div>
    </section>

    <section class="section section--navy" aria-labelledby="sf-services-h">
      <div class="container">
        <div class="section-head section-head--center reveal">
          {RULE_WAVE}
          <span class="eyebrow">Co-operative functions</span>
          <h2 id="sf-services-h">What the co-operative does for its members</h2>
          <p class="lede">
            NATFISH exists to serve the {MEMBERS} fishers who own it: teaching
            fishery management, buying what they land, and marketing it on their
            behalf.
          </p>
        </div>

        <div class="grid grid--3">
          <div class="pillar pillar--center reveal">
            <span class="pillar__icon">{icon("steward")}</span>
            <h3>Education in fishery management</h3>
            <p>
              The Society supports its members with education in fishery
              management, so that the fishery they depend on keeps producing.
            </p>
          </div>
          <div class="pillar pillar--center reveal">
            <span class="pillar__icon">{icon("net")}</span>
            <h3>Purchasing members' produce</h3>
            <p>
              NATFISH purchases the produce its members land, giving a fisher a
              reliable route for the day's catch.
            </p>
          </div>
          <div class="pillar pillar--center reveal">
            <span class="pillar__icon">{icon("route")}</span>
            <h3>Marketing on members' behalf</h3>
            <p>
              The Society markets that produce collectively and works to secure
              the best possible value in international markets.
            </p>
          </div>
        </div>
      </div>
    </section>
"""
        + faq_section(
            FAQ_PRODUCTS,
            heading="Questions about NatFish seafood",
            intro="What the co-operative handles, and how to ask for it.",
            tone="sand")
        + cta_band(
            "For Buyers",
            "Tell NATFISH what you need",
            "Send the product, quantity, location and timeframe you are working "
            "to, and the team will come back to you on availability.",
            [
                f'<a class="btn btn--primary" href="{BUYER_CTA}">Buyer Enquiry</a>',
                '<a class="btn btn--ghost" href="responsible.html">Responsible Fisheries</a>',
            ],
        )
        + footer()
    )


# ========================================================= responsible ===

def responsible():
    return (
        head(
            "Food Safety &amp; Responsible Fisheries | NATFISH Belize",
            "NATFISH works to operate in accordance with HACCP and U.S. FDA "
            "regulations, and has participated in seafood traceability work and "
            "Belize's spiny lobster Fishery Improvement Project.",
            "responsible.html",
            faq=FAQ_RESPONSIBLE,
        )
        + header("responsible.html")
        + page_hero(
            "Responsible Fisheries",
            "Careful handling and better information",
            "How the co-operative works with its product, its records and the "
            "wider management of Belize's fisheries.",
            "Responsible Fisheries",
        )
        + f"""
    <section class="section section--navy" aria-labelledby="rf-mission-h">
      <div class="container container--narrow">
        <div class="section-head section-head--center reveal">
          {RULE_WAVE}
          <span class="eyebrow">Our mission</span>
          <h2 id="rf-mission-h">To operate in accordance with HACCP and U.S. FDA regulations.</h2>
          <p class="lede">
            Food safety and consumer protection are among our highest priorities
            as we support globally recognized artisanal fishing.
          </p>
        </div>
      </div>
    </section>

    <section class="section" aria-labelledby="rf-quality-h">
      <div class="container">
        <div class="split">
          <div class="split__media reveal">{picture("07-lobster-washing-station", "(max-width: 860px) 92vw, 46vw")}</div>
          <div class="reveal">
            <span class="eyebrow">Quality</span>
            <h2 class="h-icon" id="rf-quality-h">{icon("handling", "h-icon__mark")} Handling that protects the product</h2>
            <p class="lede">
              NATFISH has a long-standing focus on processing, quality control
              and market access.
            </p>
            <p>
              Seafood is only as good as the care it receives between the water
              and the buyer. Consistent handling, grading and cold-chain
              discipline are what let a small fishing nation compete on quality.
            </p>
          </div>
        </div>
      </div>
    </section>

    <section class="section section--sand" aria-labelledby="rf-trace-h">
      <div class="container">
        <div class="split split--media-right">
          <div class="split__media reveal">{picture("08-lobster-weighing-and-sorting", "(max-width: 860px) 92vw, 46vw")}</div>
          <div class="reveal">
            <span class="eyebrow">Traceability</span>
            <h2 class="h-icon" id="rf-trace-h">{icon("tag", "h-icon__mark")} Knowing where the catch came from</h2>
            <p class="lede">
              NATFISH has participated in electronic catch-documentation and
              traceability initiatives designed to improve operational
              efficiency and seafood information through the supply chain.
            </p>
            <p>
              Good catch information helps the co-operative run more efficiently
              and helps buyers understand what they are purchasing. It is a
              practical tool as much as a compliance one.
            </p>
            <p class="note">
              Learn more:
              <a href="{SRC_FISHWISE}" target="_blank" rel="noopener noreferrer">FishWise, the story of the National Fishermen's Co-operative in Belize</a>.
            </p>
          </div>
        </div>
      </div>
    </section>

    <section class="section" aria-labelledby="rf-fip-h">
      <div class="container">
        <div class="split">
          <div class="split__media reveal">{picture("10-cold-storage-room", "(max-width: 860px) 92vw, 46vw")}</div>
          <div class="reveal">
            <span class="eyebrow">Fishery Improvement</span>
            <h2 class="h-icon" id="rf-fip-h">{icon("steward", "h-icon__mark")} Part of Belize's fisheries management effort</h2>
            <p class="lede">
              NATFISH has participated in Belize's spiny lobster Fishery
              Improvement Project and in broader fisheries-management efforts.
            </p>
            <p>
              A Fishery Improvement Project brings industry, government and
              non-governmental partners together to work on the same fishery
              over time. For a co-operative whose members depend on that fishery,
              the interest is direct.
            </p>
            <p class="note">
              Learn more:
              <a href="{SRC_FISHSOURCE}" target="_blank" rel="noopener noreferrer">FishSource, Belize spiny lobster FIP</a>.
            </p>
          </div>
        </div>

        <p class="notice reveal" style="margin-top:clamp(2rem,4vw,3rem)">
          <strong>Closed seasons are part of this.</strong> Belize closes its
          lobster and conch fisheries each year so stocks can breed, and
          respecting those dates is a basic part of responsible fishing.
          <a href="seafood-seasons.html">View Belize's seafood seasons</a>.
        </p>

        <p class="notice reveal" style="margin-top:1rem">
          <strong>Certifications and documentation.</strong> NATFISH can
          confirm which certifications, standards and documentation apply to a
          given product and a given market. Ask the team for what your market
          requires.
        </p>
      </div>
    </section>
"""
        + faq_section(
            FAQ_RESPONSIBLE,
            heading="Handling and responsible fisheries, answered")
        + cta_band(
            "For Buyers",
            "Questions about standards or documentation?",
            "The team can confirm what applies to a specific product and what "
            "documentation is available for your market.",
            [
                f'<a class="btn btn--primary" href="{BUYER_CTA}">Buyer Enquiry</a>',
                '<a class="btn btn--ghost" href="news.html">What&rsquo;s New</a>',
            ],
            tone="sand",
        )
        + footer()
    )


# ================================================================ news ===

def news():
    featured, rest = UPDATES[0], UPDATES[1:]
    featured_nat = (" feature-update__media--natural"
                    if featured.get("uncrop") else "")
    others = "\n          ".join(update_card(u) for u in rest)

    return (
        head(
            "What&rsquo;s New at NATFISH | NATFISH",
            "Announcements, co-operative updates, fisheries-sector developments "
            f"and media coverage relevant to {LEGAL_NO_DOT}.",
            "news.html",
        )
        + header("news.html")
        # No banner here. The conch carton artwork was placed in this hero and
        # the client took it back out: it is not where that image belongs, and
        # where it does belong is a decision they have not made yet. The
        # derivatives stay in assets/img/official/ and the alt text and its
        # Spanish stay in the registries, so putting it back anywhere is one
        # argument, not a rebuild. The packaging sweep leaves the files out of
        # the deployment while nothing references them.
        + page_hero(
            "What&rsquo;s New",
            "What&rsquo;s New at NATFISH",
            "Announcements, co-operative updates and fisheries-sector "
            "developments. Each item links to the source it came from.",
            "What&rsquo;s New",
        )
        + f"""
    <section class="section" aria-labelledby="news-featured-h">
      <div class="container">
        <h2 id="news-featured-h" class="visually-hidden">Featured update</h2>
        <article class="feature-update reveal">
          <div class="feature-update__media{featured_nat}">
            {picture(featured["img"], "(max-width: 860px) 92vw, 52vw")}
          </div>
          <div class="feature-update__body">
            <p class="update-card__meta">
              <span class="update-card__tag">{featured['tag']}</span>
              <span class="update-card__date">{featured['date']}</span>
            </p>
            <h3>{featured['title']}</h3>
            <p class="lede">{featured['body']}</p>
            {update_link(featured)}
          </div>
        </article>
      </div>
    </section>

    <section class="section" aria-labelledby="news-more-h">
      <div class="container">
        <div class="section-head reveal section-head--center">
          <span class="eyebrow">More updates</span>
          <h2 id="news-more-h">Also happening</h2>
        </div>
        <div class="grid grid--2">
          {others}
        </div>
      </div>
    </section>
"""
        # No gallery shortcut anywhere on this page, by client instruction: the
        # "Photo feature" band and the Gallery call-to-action that used to close
        # the page were both detours off an announcements page, and the client
        # found them diluting. Gallery is still one click away in the nav and in
        # the footer. What's New now closes to the same place the commercial
        # pages do.
        + cta_band(
            "Contact",
            "Talk to the co-operative",
            "Questions about an update, the co-operative or a buyer "
            "requirement all reach the same team.",
            [
                '<a class="btn btn--primary" href="contact.html">Contact NATFISH</a>',
                f'<a class="btn btn--ghost" href="{BUYER_CTA}">Buyer Enquiry</a>',
            ],
        )
        + footer()
    )



# ====================================================== seafood seasons ===

def seafood_seasons():
    """A regulatory guide, deliberately not a catalogue.

    Every status string is drawn from a fixed permitted set, so a date falling
    inside an open season can never be read as "in stock".
    """
    return (
        head(
            "Seafood Seasons | NATFISH",
            "A plain-language guide to Belize's standard regulated seasons for "
            "Caribbean spiny lobster and queen conch. Contact NATFISH to "
            "confirm current availability.",
            "seafood-seasons.html",
            faq=FAQ_SEASONS,
        )
        + header("seafood-seasons.html")
        + f"""
    <section class="hero hero--page" aria-label="Seafood Seasons">
      <div class="hero__panel">
        <div class="hero__content">
          <p class="breadcrumb"><a href="index.html">Home</a><span>/</span>Seafood Seasons</p>
          <p class="hero__eyebrow"><strong>NATFISH</strong> <span class="hero__eyebrow-sep" aria-hidden="true">|</span> Seafood Seasons</p>
          <h1>Know the Season. Protect the Future.</h1>
          <p class="hero__copy">
            Belize's regulated seafood seasons help protect breeding cycles,
            encourage responsible fishing and sustain fisher livelihoods for
            future generations. Use this guide to understand the standard
            national seasons, then contact NATFISH to confirm current product
            availability.
          </p>
          <div class="hero__actions">
            <a class="btn btn--primary" href="{BUYER_CTA}">Check Current Availability</a>
            <a class="btn btn--ghost" href="responsible.html">Responsible Fisheries</a>
          </div>
        </div>
      </div>

      <div class="hero__media">
        <div class="hero__slide is-active">
          {picture("04-fresh-conch-processing-closeup", "(max-width: 900px) 100vw, 60vw", eager=True, focus="50% 52%")}
        </div>
      </div>
    </section>

    <div class="container">
      <p class="notice notice--strong reveal">
        <strong>Belize's national fisheries seasons.</strong> The dates below
        summarise the standing seasons set for the country's fisheries. For
        what NATFISH has available right now, and in what form, ask the
        co-operative.
      </p>
    </div>

    <section class="section" aria-labelledby="seasons-h">
      <div class="container">
        <div class="section-head section-head--center reveal">
          {RULE_WAVE}
          <span class="eyebrow">Standard national seasons</span>
          <h2 id="seasons-h">Belize seafood seasons at a glance</h2>
          <p class="lede">
            Status is calculated from today's date against the standard
            regulatory period only. Confirm every requirement with NATFISH and
            with the Belize Fisheries Department before you commit.
          </p>
        </div>

        <div class="season-grid">
          {season_cards()}
        </div>

        <div class="season-meta reveal">
          <p>
            <span class="season-meta__label">Last regulatory review</span>
            <span class="season-meta__value">{LAST_REVIEW}</span>
          </p>
          <p>
            <a href="{FISHERIES_SOURCE}" target="_blank" rel="noopener noreferrer">Belize Fisheries Department regulations</a>
          </p>
        </div>

        <p class="notice reveal" style="margin-top:clamp(1.75rem,3.5vw,2.5rem)">
          {PAGE_NOTE}
        </p>
      </div>
    </section>
"""
        + faq_section(
            FAQ_SEASONS,
            heading="Belize seafood seasons, answered",
            intro="The season dates and legal sizes people ask about most, "
                  "and what an open season does and does not mean.",
            tone="sand")
        + cta_band(
            "For Buyers",
            "Ask NATFISH what is available",
            "Season dates describe regulation, not stock. The team can confirm "
            "what is actually available for your requirement.",
            [
                f'<a class="btn btn--primary" href="{BUYER_CTA}">Buyer Enquiry</a>',
                '<a class="btn btn--ghost" href="seafood-services.html">Seafood &amp; Services</a>',
            ],
        )
        + footer()
    )


# ============================================================= gallery ===

# The ten authentic photographs lead, in a sequence that follows the work
# itself: people, then process, then product, then cold storage. The four
# packaging photographs follow as a separate, labelled group, because they are
# recreations and should not be read as part of the documentary set.
#
# "wide" spans two columns. Only the three landscape frames get it; forcing a
# portrait photograph into a wide cell is what produces the letterboxed,
# filler-bar look the brief rules out.
GALLERY_AUTHENTIC = [
    ("01-lobster-packing-team-wide", "wide"),
    ("09-lobster-processing-table", ""),
    ("07-lobster-washing-station", ""),
    ("03-lobster-processing-room-wide", "wide"),
    ("08-lobster-weighing-and-sorting", ""),
    ("02-lobster-packing-line-portrait", ""),
    ("04-fresh-conch-processing-closeup", "wide"),
    ("05-lobster-tail-packing-boxes", ""),
    ("06-lobster-tail-packing-close", ""),
    ("10-cold-storage-room", ""),
]

GALLERY_PRODUCTS = [
    ("01-belizean-pride-lobster-cases", "wide"),
    ("02-belizean-pride-orange-lobster-tails", ""),
    ("03-belizean-pride-raw-lobster-tails", ""),
    ("04-wild-caught-frozen-conch", "wide"),
]


# The client's supplied set, in their own numbered order. GALLERY_GROUPS is
# generated from the folder each file arrived in, so the classification comes
# from the client and cannot drift out of step with the images.
def _supplied_order(stem):
    """Group first, then the client's own filename order inside each group.

    The original ten were numbered 01-10 in exactly this grouping, so sorting
    by group reproduces their order untouched and drops each new photograph in
    beside the ones it belongs with, rather than trailing seven strangers off
    the end of the "All" view.
    """
    keys = [k for k, _ in GALLERY_CLASSES]
    return (keys.index(GALLERY_GROUPS[stem]), stem)


GALLERY_SUPPLIED = sorted(GALLERY_GROUPS, key=_supplied_order)


# A gallery card is 4:3. The first supplied set was uniformly 4:3 too, so those
# photographs render at their own natural proportions with no crop at all,
# which is what the client asked for. The second delivery is not: a 2.17
# panorama, two 0.75 portraits and three 16:9 frames. Left natural they would
# tear holes in a grid of 4:3 neighbours, so anything that is not already 4:3
# is held in the standard card and cropped, with a focal point set per image.
# Derived from the real file dimensions rather than a hand-kept list, so a
# future addition cannot be forgotten.
def needs_crop(stem):
    w, h = DIMS[stem]
    return abs(w / h - 4 / 3) > 0.01


def gallery_filter_bar():
    """Unobtrusive filter tabs over the client's supplied set.

    The gallery had no filter of any kind, and the client's instruction is to
    add one using their three labels exactly. It is a group of buttons rather
    than links or a <select>: the filtering is in-page state, not navigation,
    and `aria-pressed` is what tells a screen reader which view is active.

    Everything is visible with no JavaScript. The bar is only revealed once the
    script has taken charge of it, so a visitor without JS sees all ten
    photographs rather than a row of dead buttons.
    """
    tabs = ['<button class="gallery-filter__btn is-active" type="button" '
            'data-gallery-filter="all" aria-pressed="true">All</button>']
    for key, label in GALLERY_CLASSES:
        tabs.append(f'<button class="gallery-filter__btn" type="button" '
                    f'data-gallery-filter="{key}" aria-pressed="false">{label}</button>')
    joined = "\n            ".join(tabs)
    return f"""<div class="gallery-filter reveal" data-gallery-filter-bar hidden>
            <span class="gallery-filter__label" id="gal-filter-label">Show</span>
            <div class="gallery-filter__tabs" role="group" aria-labelledby="gal-filter-label">
            {joined}
            </div>
          </div>"""


def gallery_supplied_figures():
    """The supplied photographs, captions and alt text used verbatim.

    The first ten are all 1600x1200. `picture()` writes the real dimensions and
    the stylesheet holds each figure at `--ratio`, so they render at their
    native 4:3 with no crop of ours on top of the client's own framing. The
    seven added since are mixed, and `needs_crop()` puts the ones that are not
    4:3 into the standard card with a measured focal point instead.
    """
    sizes = "(max-width: 460px) 92vw, (max-width: 860px) 46vw, 30vw"
    out = []
    for stem in GALLERY_SUPPLIED:
        crop = " gallery__figure--crop" if needs_crop(stem) else ""
        out.append(
            f"""<figure class="gallery__figure{crop}" data-gallery-cat="{GALLERY_GROUPS[stem]}">
            <button class="gallery__item" type="button"
                    aria-label="View larger: {SHORT[stem]}">
              {picture(stem, sizes, full=True)}
            </button>
            <figcaption>{CAPTION[stem]}</figcaption>
          </figure>"""
        )
    return "\n          ".join(out)


def gallery_figures(items):
    out = []
    for stem, _mod in items:
        cls = ""
        sizes = "(max-width: 460px) 92vw, (max-width: 860px) 46vw, 30vw"
        out.append(
            f"""<figure class="gallery__figure{cls}">
            <button class="gallery__item" type="button"
                    aria-label="View larger: {SHORT[stem]}">
              {picture(stem, sizes, full=True)}
            </button>
            <figcaption>{SHORT[stem]}.</figcaption>
          </figure>"""
        )
    return "\n          ".join(out)


# The three YouTube Shorts the client supplied, in their order, with their
# titles. The footage could not be viewed from this environment - YouTube is
# outside the network policy here - so the titles ship exactly as given and
# nothing is asserted about what each clip contains beyond the title itself.
#
# youtube-nocookie.com, not youtube.com: the privacy-enhanced host sets no
# tracking cookie until the visitor actually starts a video.
# A card is either ("youtube", <video id>, <title>) or
# ("file", <stem under assets/video>, <title>).
#
# The first one runs from the site rather than from YouTube. YouTube pulled it -
# "blocked due to the claimed content by WMG" - so the embed rendered as a dead
# "Video unavailable" panel. The client supplied the original file to run
# directly until the upload is sorted out, and tools/process-video.py builds
# the web derivative. Its soundtrack is not published with it: the claim is on
# the music, and moving the file off YouTube would not move it out of that
# claim. See that script for the whole reasoning.
SHORTS = [
    ("file", "natfish-lobster-harvest", "The Caribbean Spiny Lobster Harvest"),
    ("youtube", "_6veScdF7Oc", "Working Belize&rsquo;s Waters"),
    ("youtube", "qyHOSf9wVSI", "From Sea to Market"),
]

# What the player is allowed to reach for. YouTube's own embed list, minus
# nothing: dropping an entry here breaks fullscreen or picture-in-picture
# rather than tightening anything, because the iframe is sandboxed by origin.
SHORT_ALLOW = ("accelerometer; autoplay; clipboard-write; encrypted-media; "
               "gyroscope; picture-in-picture; web-share")


def short_card(video):
    """One 9:16 Short, from YouTube or from this site.

    Neither kind fetches anything before it is needed. The iframes are
    `loading="lazy"`, so nothing reaches YouTube until the visitor scrolls the
    section into view.

    The self-hosted file is `preload="none"`, not "metadata". Metadata sounds
    like the cautious choice and measured as the opposite: Chromium pulled the
    whole 4.2 MB on load, taking the Gallery page to 4.9 MB before anyone had
    pressed anything. What the visitor sees until they press play is the
    poster, 70 KB, which is all that needs to arrive. Nothing autoplays.

    The title is repeated onto the player itself, because a screen reader
    landing inside an iframe has only the iframe's own accessible name, and a
    <video> with no label is announced as "video".

    No VideoObject structured data. It needs a thumbnail URL, an upload date
    and a duration, and inventing any of the three would be worse than having
    no rich result at all.
    """
    kind, ref, title = video
    plain = title.replace("&rsquo;", "\u2019")
    if kind == "file":
        w, h = VIDEO_DIMS[ref]
        player = f"""<video src="assets/video/{ref}.mp4"
                     poster="assets/video/{ref}-poster.jpg"
                     width="{w}" height="{h}"
                     title="{plain}" aria-label="{plain}"
                     controls playsinline preload="none"></video>"""
    else:
        player = f"""<iframe src="https://www.youtube-nocookie.com/embed/{ref}"
                      title="{plain}"
                      loading="lazy"
                      referrerpolicy="strict-origin-when-cross-origin"
                      allow="{SHORT_ALLOW}"
                      allowfullscreen></iframe>"""
    return f"""<figure class="video-card">
            <div class="video-card__frame">
              {player}
            </div>
            <figcaption class="video-card__title">{title}</figcaption>
          </figure>"""


# ===================================== Miami 2026 event collection ======

# The nine photographs, in the client's manifest order. They are deliberately
# NOT in GALLERY_GROUPS: that dict drives the filterable grid lower down the
# page, and these belong to one event, shown together with the video of it.
# Keeping them out is what stops the same nine photographs appearing twice on
# one page.
MIAMI_PHOTOS = [
    "miami-2026-product-display-qr",
    "miami-2026-delegation-at-booth",
    "miami-2026-representatives-at-show",
    "miami-2026-conversation-with-attendee",
    "miami-2026-team-at-exhibition",
    "miami-2026-belizean-pride-booth",
    "miami-2026-show-conversation",
    "miami-2026-delegation-in-miami",
    "miami-2026-convention-center",
]

MIAMI_VIDEO = "beltraide-natfish-miami-2026"
MIAMI_VIDEO_DIMS = (854, 480)


def miami_collection():
    """The Miami 2026 event collection: nine photographs and the event video.

    One section rather than two, and placed directly under the page hero so it
    is the first thing in the gallery - which is what makes it discoverable
    without touching the filter bar below it.

    The photographs render at their own proportions. Five of the nine are
    portrait and four landscape, and the brief is explicit that nothing may be
    cropped away: not a person, not product text, not a QR code, not the Belize
    flag. The grid already aligns to the top, so mixed heights sit fine.

    The video is the client's supplied BELTRAIDE feature, self-hosted. It keeps
    its own branding, narration and burnt-in captions, and carries the credit
    the pack specifies. `preload="none"` so four megabytes do not land on
    anyone opening the gallery to look at photographs.
    """
    sizes = "(max-width: 460px) 92vw, (max-width: 860px) 46vw, 30vw"
    figures = "\n          ".join(
        f"""<figure class="gallery__figure">
            <button class="gallery__item" type="button"
                    aria-label="View larger: {SHORT[stem]}">
              {picture(stem, sizes, full=True)}
            </button>
            <figcaption>{CAPTION[stem]}</figcaption>
          </figure>"""
        for stem in MIAMI_PHOTOS
    )
    vw, vh = MIAMI_VIDEO_DIMS
    return f"""
    <section class="section" aria-labelledby="miami-2026-h" id="miami-2026">
      <div class="container">
        <div class="section-head section-head--rule reveal section-head--center">
          <span class="eyebrow">Trade Shows &amp; Representation</span>
          <h2 id="miami-2026-h">NATFISH at the Americas Food &amp; Beverage Show 2026</h2>
          <p class="event-kicker">Miami Beach, Florida &middot; September 14&ndash;16, 2026</p>
          <p class="lede">With participation facilitated by BELTRAIDE through the
          inaugural Belize Country Pavilion, NATFISH presented Belizean Pride
          seafood and the work of Belizean fishers to an international food and
          beverage audience. Explore moments from the exhibition, including the
          co-operative&rsquo;s delegates, product displays, visitor conversations
          and digital information cards.</p>
          <p class="event-link">
            <a class="arrow-link" href="{NEWS_ARTICLE_PAGE}">Read the Miami 2026 story</a>
          </p>
        </div>
        <div class="gallery reveal">
          {figures}
        </div>

        <div class="event-video reveal">
          <h3 class="event-video__title">NATFISH at the Americas Food &amp; Beverage Show 2026 | BELTRAIDE feature</h3>
          <p class="event-video__body">A BELTRAIDE-produced feature highlighting
          NATFISH, Belizean Pride seafood and the co-operative&rsquo;s
          international trade-show participation. The segment includes remarks
          about putting a face to the Belizean products reaching markets abroad.</p>
          <video class="event-video__player"
                 src="assets/video/{MIAMI_VIDEO}.mp4"
                 poster="assets/video/{MIAMI_VIDEO}-poster.webp"
                 width="{vw}" height="{vh}"
                 controls playsinline preload="none"
                 aria-label="NATFISH at the Americas Food &amp; Beverage Show 2026, a BELTRAIDE feature"></video>
          <p class="event-video__credit">Video originally published by BELTRAIDE.</p>
        </div>
      </div>
    </section>
"""


def gallery():
    return (
        head(
            "Inside NATFISH | Belize Seafood Processing Gallery",
            "Photographs from inside the NATFISH facility in Belize City: the "
            "packing team, lobster and conch processing, packing and cold "
            "storage.",
            "gallery.html",
        )
        + header("gallery.html")
        + page_hero(
            "Gallery",
            "The people, the process, the product",
            "An authentic look at the harvest, the people, the processing and "
            f"the packed product of {LEGAL_NO_DOT}. Select any photograph "
            "to view it larger, or watch "
            '<a href="#natfish-in-motion">NATFISH in Motion</a>.',
            "Gallery",
        )
        + miami_collection()
        + f"""
    <section class="section" aria-labelledby="gal-supplied-h">
      <div class="container">
        <div class="section-head section-head--rule reveal section-head--center">
          {RULE_WAVE}
          <span class="eyebrow">From the co-operative</span>
          <h2 id="gal-supplied-h">Fishing, product and representation</h2>
          <p class="lede">Photographs supplied by NATFISH, across the harvest,
          the packed product and the co-operative representing Belizean seafood.</p>
        </div>
        {gallery_filter_bar()}
        <div class="gallery reveal" data-gallery-filterable>
          {gallery_supplied_figures()}
        </div>
        <p class="gallery-empty" data-gallery-empty hidden role="status">
          No photographs in this group.
        </p>
      </div>
    </section>

    <section class="section section--sand" aria-labelledby="gal-photos-h">
      <div class="container">
        <div class="section-head section-head--rule reveal section-head--center">
          {RULE_WAVE}
          <span class="eyebrow">Inside the facility</span>
          <h2 id="gal-photos-h">Inside the processing rooms</h2>
        </div>
        <div class="gallery reveal">
          {gallery_figures(GALLERY_AUTHENTIC)}
        </div>
      </div>
    </section>

    <section class="section" aria-labelledby="gal-products-h">
      <div class="container">
        <div class="section-head section-head--rule reveal section-head--center">
          {RULE_WAVE}
          <span class="eyebrow">Product and packaging</span>
          <h2 id="gal-products-h">How the product is packed</h2>
          <p class="lede">{RECREATION_NOTE}</p>
        </div>
        <div class="gallery reveal">
          {gallery_figures(GALLERY_PRODUCTS)}
        </div>
      </div>
    </section>

    <section class="section" id="natfish-in-motion" aria-labelledby="gal-motion-h">
      <div class="container">
        <div class="section-head reveal section-head--center">
          <span class="eyebrow">Videos</span>
          <h2 id="gal-motion-h">NATFISH in Motion</h2>
          <p class="lede">See the people, work and waters behind Belizean Pride
          seafood.</p>
        </div>
        <div class="video-grid reveal">
          {"".join(short_card(v) for v in SHORTS)}
        </div>
      </div>
    </section>

    <section class="section section--navy" aria-labelledby="gal-video-h">
      <div class="container container--narrow">
        <div class="section-head section-head--center reveal">
          <span class="eyebrow">Video</span>
          <h2 id="gal-video-h">On film</h2>
          <p class="lede" style="margin-inline:auto">
            Documentary material about the co-operative, filmed by Ocean Link
            and used with attribution.
          </p>
        </div>

        <div class="video reveal" data-video="{VIDEO_ID}" data-video-title="{VIDEO_TITLE}">
          <button class="video__poster" type="button" aria-label="Play the video: {VIDEO_TITLE}">
            {picture("hero-2-boat-leaving-harbour", "(max-width: 900px) 96vw, 880px", alt="")}
            <span class="video__play">{ICON_PLAY}</span>
            <span class="video__label">{VIDEO_TITLE}</span>
          </button>
        </div>
        <p class="video-credit reveal">
          Courtesy of {VIDEO_SOURCE}, used with attribution.
        </p>
      </div>
    </section>
"""
        + cta_band(
            "Contact",
            "Get in touch with NATFISH",
            "Questions about the co-operative, its products or a buyer "
            "requirement all reach the same team.",
            [
                '<a class="btn btn--primary" href="contact.html">Contact NATFISH</a>',
                f'<a class="btn btn--ghost" href="{BUYER_CTA}">Buyer Enquiry</a>',
            ],
        )
        + footer(with_lightbox=True)
    )


# ========================================================== natfish ai ===

# Four balanced capabilities. Two of them are actions, not lookups: the page
# has to show that a visitor can start something here, not only read something.
AI_CARDS = [
    ("lobster", "Explore approved seafood",
     "Learn about NATFISH&rsquo;s approved lobster, queen conch and lionfish "
     "products."),
    ("chat", "Start an order request",
     "Tell NATFISH AI which approved product you need, the quantity and your "
     "preferred pickup or fulfilment details."),
    ("pin", "Get NATFISH information",
     "Ask about the Co-operative, contact details, location, opening hours and "
     "other verified information."),
    ("route", "Ask in English or Spanish",
     "Continue the conversation in the language that is most comfortable for "
     "you."),
]

AI_STEPS = [
    ("Choose your seafood",
     "Select from NATFISH&rsquo;s approved product list and tell NATFISH AI the "
     "approximate quantity you need."),
    ("Share your details",
     "Provide your name, telephone or WhatsApp number, email address and any "
     "useful pickup or fulfilment notes."),
    ("The NATFISH team confirms",
     "Your request is sent to the team, who will confirm availability, pricing "
     "and the next steps for pickup or fulfilment."),
]


def ai_nodes():
    """The assistant, as a Service the co-operative provides.

    No rating, no offer, no price and no availability: NATFISH confirms all of
    those with the customer after a request, and structured data is republished
    verbatim by machines that will not read the page.
    """
    return [{
        "@type": "Service",
        "@id": f"{SITE_URL}/{AI_PAGE}#service",
        "name": "NATFISH AI",
        "serviceType": "Customer information assistant",
        "description": (
            f"NATFISH AI answers questions about {LEGAL_NO_DOT}, its seafood "
            "products, opening hours and contact details, in English or "
            "Spanish, and hands an order request to the team."),
        "provider": {"@id": ORG_ID},
        "availableLanguage": ["en", "es"],
        "areaServed": {"@type": "Country", "name": "Belize"},
    }]


def natfish_ai():
    cards = "\n          ".join(
        f"""<div class="pillar reveal">
            <span class="pillar__icon">{icon(ico)}</span>
            <h3>{title}</h3>
            <p>{body}</p>
          </div>"""
        for ico, title, body in AI_CARDS
    )
    steps = "\n            ".join(
        f"""<li class="reveal">
              <h3>{title}</h3>
              <p>{body}</p>
            </li>"""
        for title, body in AI_STEPS
    )
    products = "\n          ".join(
        f"""<li class="order-item reveal">
            {order_thumb(prod)}
            <div class="order-item__name">
              <h3>{prod["name"]}</h3>
              {sci_line(prod)}
            </div>
            {order_button(prod, fallback="#ai-embed")}
          </li>"""
        for prod in CATALOGUE
    )

    return (
        head(
            "NATFISH AI | Ask Questions &amp; Start a Seafood Order",
            f"Meet NATFISH AI, the digital employee for {LEGAL_NO_DOT}. Ask "
            "questions, explore approved seafood and start an order in English "
            "or Spanish.",
            "natfish-ai.html",
            extra_nodes=ai_nodes(),
        )
        + header("natfish-ai.html")
        + page_hero(
            "NATFISH AI",
            "Meet NATFISH AI, your digital guide to seafood and orders",
            "Ask about NATFISH, explore the Co-operative&rsquo;s approved seafood "
            "products or start an order request in English or Spanish. NATFISH "
            "AI is available from any page of the website whenever you need "
            "assistance.",
            "NATFISH AI",
            actions=(
                ai_button("Start an order with NATFISH AI", "#ai-embed")
                + '<a class="arrow-link" href="#approved-products">View approved seafood</a>'
            ),
        )
        + f"""
    <section class="section" aria-labelledby="ai-chat-h">
      <div class="container container--narrow">
        <div class="section-head section-head--center reveal">
          <span class="eyebrow">The assistant</span>
          <h2 id="ai-chat-h">Chat with NATFISH AI</h2>
          <p class="lede">
            Ask a question or start an order request right here. Everything
            below explains what NATFISH AI can do and which seafood you can
            order.
          </p>
        </div>

        <!-- The client's Chatbase iframe embed, in the page it belongs on.
             The script gives it its src when it scrolls into view, so a
             visitor who never reaches it never sends a request to
             chatbase.co, and every trigger on this page scrolls here rather
             than opening a second copy of the same conversation. -->
        <div class="ai-embed" id="ai-embed" aria-label="NATFISH AI chat">
          <div class="ai-embed__frame"></div>
        </div>
        <p class="ai-embed__note">
          NATFISH AI answers in English or Spanish. A NATFISH team member
          confirms every order.
        </p>
      </div>
    </section>

    <section class="section section--sand" aria-labelledby="ai-can-h">
      <div class="container">
        <div class="section-head section-head--rule section-head--center reveal">
          {RULE_WAVE}
          <span class="eyebrow">What it does</span>
          <h2 id="ai-can-h">What NATFISH AI does</h2>
        </div>

        <div class="ai-grid">
          {cards}
        </div>
      </div>
    </section>

    <section class="section" aria-labelledby="ai-how-h">
      <div class="container">
        <div class="section-head section-head--rule section-head--center reveal">
          {RULE_WAVE}
          <span class="eyebrow">How it works</span>
          <h2 id="ai-how-h">How an order request works</h2>
        </div>
        <ol class="ai-steps">
            {steps}
        </ol>
        <p class="ai-note reveal" style="margin-top:clamp(1.75rem,3.5vw,2.5rem)">
          Starting an order is conversational. NATFISH AI guides you through the
          details, summarizes the request and asks permission before it is
          shared with the team.
        </p>
      </div>
    </section>

    <section class="section section--sand" id="approved-products" aria-labelledby="ai-products-h">
      <div class="container container--narrow">
        <div class="section-head section-head--center reveal">
          <span class="eyebrow">Approved Products</span>
          <h2 id="ai-products-h">Choose seafood for your order request</h2>
          <p class="lede">
            Explore NATFISH&rsquo;s approved seafood products below. When you are
            ready, start a conversation with NATFISH AI and share the product,
            quantity and pickup or fulfilment details for your order request.
          </p>
        </div>

        <ul class="order-list">
          {products}
        </ul>

        <p class="order-list__cta reveal">
          {ai_button("Start a seafood order", "#ai-embed")}
        </p>

        <p class="note reveal" style="text-align:center">
          Full product descriptions are on
          <a href="seafood-services.html">Seafood &amp; Services</a>.
        </p>
      </div>
    </section>

    <section class="section" aria-labelledby="ai-privacy-h">
      <div class="container container--narrow">
        <div class="section-head section-head--center reveal">
          <span class="eyebrow">Using it well</span>
          <h2 id="ai-privacy-h">Your information, handled with care</h2>
        </div>
        <div class="ai-privacy reveal">
          <p>
            NATFISH AI is an AI-powered service. It uses the information you
            provide to answer your questions and help prepare your request. When
            contact or order details need to be shared with the NATFISH team,
            NATFISH AI should ask for your permission first.
          </p>
          <p>
            Share only the information needed for your enquiry or order request.
            Payment arrangements and final order details are handled with the
            NATFISH team after the request is reviewed.
          </p>
          <ul class="checklist">
            <li>{ICON_CHECK}<span>Information you provide is never sold, rented or given away.</span></li>
            <li>{ICON_CHECK}<span>Only information relevant to the conversation or request should be collected.</span></li>
            <li>{ICON_CHECK}<span>Consent is requested before contact or order details are sent to the team.</span></li>
            <li>{ICON_CHECK}<span>The visitor may contact NATFISH directly instead of using AI.</span></li>
          </ul>
        </div>
      </div>
    </section>
"""
        + cta_band(
            "NATFISH AI",
            "Ready when you are",
            "Start a seafood order request with NATFISH AI, or reach the team "
            "directly whenever you would rather speak with someone.",
            [
                ai_button("Start an order with NATFISH AI", "#ai-embed"),
                '<a class="btn btn--ghost" href="contact.html">Contact the NATFISH team</a>',
            ],
        )
        + footer(with_ai_pill=False)
    )


# ============================================================= contact ===

# The short list beside the assistant. Deliberately four lines: it is a
# "before you start" prompt, not the full checklist further down the page, and
# a visitor who has to read nine bullets before clicking will not click.
READY_LIST = [
    "Which of the products you need",
    "The approximate quantity you would like",
    "Your name, telephone number and email address",
    "Your preferred pickup or fulfilment details",
]

# The full list, for whichever route the visitor takes. Nothing here states a
# minimum, a grade, a weight, a price or a turnaround: those are the team's to
# confirm, and the page must not pre-empt them.
CHECKLIST = [
    "Your name, and your company if you are buying for one",
    "Which of the products you need",
    "Approximate quantity",
    "Your preferred timeframe",
    "Telephone or WhatsApp number",
    "Email address",
    "Pickup or fulfilment details",
    "Packaging or preparation requirements, if applicable",
    "Anything else NATFISH should know",
]

# Named so a buyer can say exactly which product they mean. Both enquiry drafts
# carry the same eight lines, so the pick-list on the page and the one in
# the message a buyer sends never drift apart.
PRODUCT_PICKS = [p["name"] for p in CATALOGUE]

# One list, three places: the pick-list rendered on the page, the email draft
# and the WhatsApp draft.
_PICK_LINES = "\n".join(f"  - {name}" for name in PRODUCT_PICKS)
EMAIL_BODY = EMAIL_TEMPLATE.format(products=_PICK_LINES)
WHATSAPP_BODY = WHATSAPP_TEMPLATE.format(products=_PICK_LINES)


def hours_block(label, schedule):
    """One opening-hours schedule as a definition list.

    A list rather than a sentence: the office and the market each keep a
    weekday time and a different Saturday time, and four times run together in
    prose is exactly the sort of thing a customer misreads on a phone.
    """
    rows = "\n              ".join(
        f"<div><dt>{days}</dt><dd>{time}</dd></div>" for days, time in schedule
    )
    return f"""<div class="hours">
              <p class="hours__label">{label}</p>
              <dl class="hours__list">
              {rows}
              </dl>
            </div>"""


def contact():
    ready = "\n              ".join(
        f'<li>{ICON_CHECK}<span>{item}</span></li>' for item in READY_LIST
    )
    checks = "\n            ".join(
        f'<li>{ICON_CHECK}<span>{item}</span></li>' for item in CHECKLIST
    )
    picks = "\n              ".join(
        f'<li>{name}</li>' for name in PRODUCT_PICKS
    )

    return (
        head(
            "Contact NATFISH &amp; Start a Seafood Order | Belize City",
            "Start a seafood order request with NATFISH AI, or contact the "
            f"NATFISH team directly by email, WhatsApp or telephone at {ADDRESS}.",
            "contact.html",
            faq=FAQ_CONTACT,
        )
        + header("contact.html")
        + page_hero(
            "Contact",
            "Contact NATFISH or start a seafood order",
            "Start an order request online with NATFISH AI, or reach the team "
            "directly by email, WhatsApp or telephone. Either route reaches the "
            "same people, and a NATFISH team member confirms every order.",
            "Contact",
            actions=(
                ai_button("Start an order with NATFISH AI", "natfish-ai.html")
                + '<a class="arrow-link" href="#reach-the-team">Contact the team directly</a>'
            ),
        )
        + f"""
    <section class="section" id="order" aria-labelledby="order-h">
      <div class="container">
        <div class="section-head section-head--rule section-head--center reveal">
          {RULE_WAVE}
          <span class="eyebrow">Ordering</span>
          <h2 id="order-h">Two ways to start a seafood order request</h2>
          <p class="lede" style="margin-inline:auto">
            Both routes reach the same NATFISH team. Choose whichever suits you.
          </p>
        </div>

        <div class="paths">
          <!-- Path one leads: it is the only route that answers immediately.
               Path two is the same width on a phone and deliberately quieter,
               not smaller, on a wide screen -- someone who wants a person
               should never have to hunt for one. -->
          <article class="path path--ai reveal" aria-labelledby="path-ai-h">
            <span class="path__tag">Available online</span>
            <span class="path__icon">{ICON_CHAT}</span>
            <h3 id="path-ai-h">Order and ask questions with NATFISH AI</h3>
            <p>
              NATFISH AI is the Co-operative&rsquo;s digital employee. Tell it
              which approved product you need and it will walk you through the
              details, put your order request together and pass it to the
              NATFISH team, who confirm everything with you directly.
            </p>

            <div class="path__ready">
              <h4>Have these ready</h4>
              <ul class="checklist">
              {ready}
              </ul>
            </div>

            <p class="path__action">
              {ai_button("Start an order with NATFISH AI", "natfish-ai.html")}
            </p>
            <a class="arrow-link" href="natfish-ai.html">How NATFISH AI works</a>
          </article>

          <article class="path path--team reveal" id="reach-the-team" aria-labelledby="path-team-h">
            <span class="path__tag">Speak with a person</span>
            <span class="path__icon">{ICON_MAIL}</span>
            <h3 id="path-team-h">Prefer to contact the team directly?</h3>
            <p>
              Email or WhatsApp opens a message you can edit before you send it,
              already laid out with everything the team needs. Telephone reaches
              the office during opening hours.
            </p>

            <div class="path__action path__action--stack">
              <a class="btn btn--primary" href="{mailto_href()}">
                {ICON_MAIL} Email the order team
              </a>
              <a class="btn btn--whatsapp" href="{whatsapp_href()}"
                 target="_blank" rel="noopener noreferrer">
                {ICON_WA} Message on WhatsApp
              </a>
              <a class="btn btn--ghost" href="tel:{TEL_HREF}">
                {ICON_PHONE} Call the office
              </a>
            </div>

            <p class="note">
              Email goes to <a href="mailto:{EMAIL}">{EMAIL}</a>, WhatsApp opens
              a chat with {MOBILE_DISPLAY}. The office is open {HOURS}, and
              Saturday, 8:00 a.m. to 12:00 p.m.
            </p>
          </article>
        </div>
      </div>
    </section>

    <section class="section section--sand" id="what-to-include" aria-labelledby="include-h">
      <div class="container">
        <div class="enquiry">
          <div class="enquiry__intro reveal">
            <span class="eyebrow">Your order request</span>
            <h2 id="include-h">What to include with your seafood order request</h2>
            <p class="lede">
              The more of this you can share at the start, the faster a NATFISH
              team member can come back to you with availability and the
              arrangements for your order.
            </p>

            <p class="season-hint">
              Not sure whether a species is currently in season?
              <a href="seafood-seasons.html">View the Seafood Seasons guide</a>.
            </p>

            <!-- One action, not two: NATFISH AI already leads the ordering
                 section directly above, and this checklist serves whichever
                 route the visitor picked - repeating the assistant here made
                 the section read as another pitch for it. -->
            <div class="enquiry__actions">
              <a class="btn btn--primary" href="{mailto_href()}">
                {ICON_MAIL} Email the order team
              </a>
            </div>
          </div>

          <aside class="enquiry__checklist reveal" aria-labelledby="checklist-h">
            <h3 id="checklist-h">Include where you can</h3>
            <ul class="checklist checklist--two">
            {checks}
            </ul>

            <h3 id="products-h" style="margin-top:1.75rem">Which product?</h3>
            <p class="note" style="margin-top:0">
              Name one of these so the team can answer precisely.
            </p>
            <ul class="picklist" aria-labelledby="products-h">
              {picks}
            </ul>
          </aside>
        </div>
      </div>
    </section>

    <section class="section" id="office" aria-labelledby="office-h">
      <div class="container">
        <div class="section-head section-head--center reveal">
          <span class="eyebrow">The Office</span>
          <h2 id="office-h">Visit or reach the co-operative</h2>
          <p class="lede" style="margin-inline:auto">
            For co-operative matters, media requests and general questions.
          </p>
        </div>

        {holiday_block(heading_id="holiday-contact-h", heading_level="h3")}

        <div class="grid grid--3">
          <div class="contact-card reveal">
            <span class="contact-card__icon">{icon("coast")}</span>
            <h3>Visit</h3>
            <p>{ADDRESS}</p>
            {hours_block("Office hours", OFFICE_HOURS)}
            {hours_block("Market hours", MARKET_HOURS)}
            <a class="arrow-link" href="{MAPS}" target="_blank" rel="noopener noreferrer">Open in Google Maps</a>
          </div>
          <div class="contact-card reveal">
            <span class="contact-card__icon">{ICON_PHONE}</span>
            <h3>Call</h3>
            <p>
              <a href="tel:{TEL_HREF}">{TEL_DISPLAY}</a>
              <span class="contact-card__tag">Primary office</span>
            </p>
            <p>
              <a href="tel:{TEL2_HREF}">{TEL2_DISPLAY}</a>
              <span class="contact-card__tag">Secondary office</span>
            </p>
            <p>
              <a href="tel:{MOBILE_HREF}">{MOBILE_DISPLAY}</a>
              <span class="contact-card__tag">Mobile &amp; WhatsApp</span>
            </p>
          </div>
          <div class="contact-card reveal">
            <span class="contact-card__icon">{ICON_MAIL}</span>
            <h3>Email</h3>
            <p>
              <a href="mailto:{EMAIL}">{EMAIL}</a>
              <span class="contact-card__tag">General and orders</span>
            </p>
            <a class="arrow-link" href="mailto:{EMAIL}">Email NATFISH</a>
          </div>
        </div>

        <div class="person-card reveal">
          <span class="person-card__icon">{icon("handling")}</span>
          <div class="person-card__body">
            <span class="eyebrow">Management</span>
            <h3>{GM_NAME}</h3>
            <p class="person-card__role">{GM_TITLE}</p>
            <p>
              For matters that need the General Manager directly:
              <a href="mailto:{GM_EMAIL}">{GM_EMAIL}</a>
            </p>
            <p class="note" style="margin-bottom:0">
              General enquiries and orders are answered faster at
              <a href="mailto:{EMAIL}">{EMAIL}</a>.
            </p>
          </div>
        </div>
      </div>
    </section>
"""
        + faq_section(
            FAQ_CONTACT,
            heading="Contacting NatFish, answered",
            tone="sand")
        + cta_band(
            "About",
            "New to NATFISH?",
            f"A member-owned Belizean co-operative registered on {FOUNDED_DATE}, "
            f"owned by the {MEMBERS} fishers who make it up.",
            [
                '<a class="btn btn--primary" href="about.html">About NATFISH</a>',
                '<a class="btn btn--ghost" href="seafood-services.html">Seafood &amp; Services</a>',
            ],
        )
        + footer()
    )



# ============================================================== insights ===
#
# "Insights from NatFish" is kept deliberately separate from "What's New at
# NatFish". What's New carries company news, events, visits and announcements -
# things with a date that matters. Insights carries evergreen material:
# seafood education, fisheries knowledge, product information, handling
# guidance and, in time, fisher stories. Mixing the two would make both harder
# to scan, which is why they are two sections and two pages.
#
# The article copy below is the client's, used exactly as supplied. It is
# written into the page as semantic HTML - headings, paragraphs and a list -
# and NOT injected by script, so it is readable with JavaScript switched off
# and indexable by anything that fetches the page.

INSIGHTS_PAGE = "insights.html"

# Articles, newest first. That order is the published order on the landing
# page and the homepage preview, so a new piece goes at the TOP of this list
# and nothing else has to change.
#
# `img_kind` says how the hero is rendered, because the two sources behave
# differently. "hero" is a client hero pair, cropped to the frame by
# object-fit. "banner" is finished artwork whose frame takes its ratio from
# the file, so nothing is ever cropped out of it - which matters when the
# subject is a printed carton.
#
# PROVENANCE. The spiny lobster article is the client's copy, used exactly as
# supplied. The queen conch article was drafted here at the client's request
# and every factual claim in it is taken from this site's own approved
# content: the season dates, the quota caveat and the three size limits come
# from tools/build_seasons.py and FAQ_PRODUCTS, the product description from
# the catalogue, and the HACCP and FDA sentence from FAQ_RESPONSIBLE. Nothing
# in it asserts a figure, a certification or an outcome the site does not
# already state.

ARTICLE_LOBSTER = {
    "slug": "insights-belizean-caribbean-spiny-lobster.html",
    "category": "Seafood Education",
    "title": "Belizean Caribbean Spiny Lobster: What Makes It Special?",
    "author": "NatFish Team",
    "date_iso": "2026-09-02",
    "date_display": "September 2, 2026",
    "img": "hero-belizean-pride-range",
    "img_kind": "hero",
    "og": "official/og-article-spiny-lobster",
    "read_more": "Read the article on Belizean spiny lobster",
    "about": {"name": "Caribbean spiny lobster", "alternateName": "Panulirus argus"},
    "alt": ("Belizean Pride wild-caught Caribbean spiny lobster products from "
            "NatFish in Belize."),
    "excerpt": ("Learn what sets Belizean Caribbean spiny lobster apart and how "
                "NatFish connects local fishers, careful processing and the "
                "market."),
    "meta": ("Discover what makes Belizean Caribbean spiny lobster special, "
             "from wild harvesting and careful handling to the cooperative "
             "role of NatFish."),
}

ARTICLE_CONCH = {
    "slug": "insights-belizean-queen-conch.html",
    "category": "Seafood Education",
    "title": "Belizean Queen Conch: Season, Size Rules and What Buyers Should Know",
    "author": "NatFish Team",
    "date_iso": "2026-11-23",
    "date_display": "November 23, 2026",
    "img": "banner-whats-new-conch",
    "img_kind": "banner",
    "og": "official/og-article-queen-conch",
    "read_more": "Read the article on Belizean queen conch",
    "about": {"name": "Queen conch", "alternateName": "Strombus gigas"},
    "alt": "Belizean Pride queen conch frozen raw meat product box.",
    "excerpt": ("Queen conch season is open in Belize. How the season works, "
                "the size limits behind it, and what to check before "
                "ordering."),
    "meta": ("Belize&rsquo;s queen conch season, the legal size limits that "
             "govern it and how NatFish prepares frozen queen conch meat, "
             "85% cleaned, under the Belizean Pride label."),
}

# The article body, as supplied. Section headings become <h2>; the bullet list
# stays a list. Nothing is reworded, shortened or padded with search terms.
ARTICLE_LOBSTER_BODY = [
    ("p", "Caribbean spiny lobster is one of Belize&rsquo;s most recognizable "
          "seafood products. Known scientifically as <i>Panulirus argus</i>, it "
          "represents much more than a meal. It connects Belize&rsquo;s marine "
          "environment, the knowledge of local fishers, careful handling and a "
          "seafood tradition valued at home and abroad."),
    ("p", "At NatFish, that story begins with the people who harvest from "
          "Belizean waters and continues through the cooperative system that "
          "prepares seafood for the market."),
    ("h2", "A Product of Belizean Waters"),
    ("p", "Unlike farmed seafood, wild-caught Caribbean spiny lobster is "
          "harvested from its natural marine environment. Its quality begins at "
          "sea, where experience and responsible fishing practices are "
          "essential."),
    ("p", "The words &ldquo;Product of Belize&rdquo; therefore carry real "
          "meaning. They identify where the lobster originated while connecting "
          "the finished product to Belizean fishers and the communities that "
          "depend on the country&rsquo;s marine resources."),
    ("p", "Responsible harvesting also means respecting current fishing "
          "seasons, size requirements and other regulations established to "
          "protect the fishery. Buyers and consumers can support this effort by "
          "purchasing Belizean Pride lobster directly from NatFish and "
          "respecting the current rules governing the fishery."),
    ("h2", "Why Careful Handling Matters"),
    ("p", "Seafood requires careful handling throughout its journey from the "
          "sea to the customer. Temperature control, hygienic processing and "
          "appropriate packaging all contribute to the condition in which the "
          "product reaches homes, restaurants, hotels and distributors."),
    ("p", "NatFish&rsquo;s Belizean Pride whole-lobster packaging identifies "
          "the product as wild-caught, processed from live lobsters, "
          "individually wrapped and quick frozen. Individual wrapping makes the "
          "product easier to store and handle, while the frozen format supports "
          "distribution when the correct cold chain is maintained."),
    ("p", "Customers purchasing frozen lobster should look for intact "
          "packaging, keep the product properly frozen and follow safe "
          "preparation instructions."),
    ("h2", "Different Products for Different Kitchens"),
    ("p", "Caribbean spiny lobster can be supplied in several useful forms."),
    ("p", "A whole lobster creates a distinctive presentation and allows cooks "
          "to prepare the product according to their preferred recipe. Lobster "
          "meat can also be used in cooked dishes such as soups, stews, rice "
          "dishes, sauces and other local or international preparations."),
    ("p", "NatFish&rsquo;s Belizean Pride range includes individually wrapped, "
          "quick-frozen whole Caribbean spiny lobster and spiny lobster head "
          "meat. Offering different product formats helps households, "
          "restaurants and other buyers select the option that best suits their "
          "menus and preparation needs."),
    ("p", "It can also encourage fuller use of the catch by creating practical "
          "uses for different parts of the lobster."),
    ("h2", "The Value of a Fishermen&rsquo;s Cooperative"),
    ("p", "National Fishermen Producers Co-operative Society Ltd., known as "
          "NatFish, provides a structure through which seafood can be received, "
          "processed, packaged and prepared for the market."),
    ("p", "That cooperative structure connects individual fishers with a wider "
          "value chain. It helps give Belizean seafood a recognizable identity "
          "and creates a pathway between the people harvesting the product and "
          "the customers purchasing it."),
    ("p", "For buyers, knowing the source of seafood creates greater "
          "confidence. For Belize, maintaining that connection helps ensure "
          "that the country is recognized not only for its marine resources, "
          "but also for the people and organizations working throughout the "
          "seafood industry."),
    ("h2", "Why Buy Belizean Pride Directly from NatFish"),
    ("p", "Belizean Pride products are produced and packed by National "
          "Fishermen Producers Co-operative Society Ltd. Customers interested "
          "in the products featured here can therefore contact NatFish directly "
          "for current availability and ordering information."),
    ("p", "Customers can contact NatFish to:"),
    ("ul", [
        "Confirm which Belizean Pride products and formats are currently "
        "available.",
        "Ask about available quantities.",
        "Receive current ordering and collection information.",
        "Request appropriate storage and handling guidance.",
        "Learn about other available NatFish seafood products.",
    ]),
    ("p", "Buying directly from NatFish gives customers a clear point of "
          "contact for the Belizean Pride range. It also keeps the purchase "
          "connected to the cooperative and the Belizean fishermen behind the "
          "product."),
    ("h2", "Belizean Pride from Sea to Market"),
    ("p", "What makes Belizean Caribbean spiny lobster special is the complete "
          "story behind it. It begins in Belizean waters, depends on the skill "
          "of local fishers and continues through careful processing and "
          "preparation for the market."),
    ("p", "Through NatFish and the Belizean Pride product line, customers can "
          "discover seafood that carries a clear Belizean identity from its "
          "origin to the finished product."),
]

# No inline <i> or <a> inside a paragraph anywhere below, on purpose. The
# translation extractor keys on text nodes, so a tag in the middle of a
# sentence splits it into fragments that have to be translated separately and
# reassembled - which is how the species line in the FAQ came out broken once
# already. Where this article needs a link, the link is its own element.
ARTICLE_CONCH_BODY = [
    ("p", "Queen conch, known scientifically as Strombus gigas, is one of the "
          "two fisheries that define seafood in Belize. Alongside Caribbean "
          "spiny lobster it supports fishing families along the coast and the "
          "cayes, and it reaches kitchens at home and abroad under the "
          "Belizean Pride label."),
    ("p", "It is also one of the most closely regulated species the "
          "co-operative handles. Understanding how that regulation works is "
          "the clearest way to understand what you are buying."),

    ("h2", "A Fishery That Runs on a Calendar"),
    ("p", "Belize does not allow queen conch to be taken all year. The "
          "standard open season runs from 1 October to 30 June, and the "
          "fishery is closed from 1 July to 30 September."),
    ("p", "Those closed months are not an obstacle to work around. They give "
          "the species time to breed, which is what keeps the fishery, and "
          "the livelihoods built on it, working season after season."),
    ("p", "A second limit matters just as much. Belize manages queen conch "
          "against a national catch quota, and the season may close earlier "
          "than 30 June when that quota is reached. The date on the calendar "
          "is the outer edge of the season rather than a promise about it."),

    ("h2", "The Size Limits Behind Every Legal Conch"),
    ("p", "Alongside the season, Belize sets minimums that a conch must meet "
          "before it can be taken or sold:"),
    ("ul", [
        "A minimum shell length of 7 inches.",
        "A minimum market-clean weight of 3 ounces.",
        "A minimum fillet weight of 2.75 ounces.",
    ]),
    ("p", "These thresholds give animals a chance to reach maturity and "
          "reproduce before they are harvested. They are set by the Belize "
          "Fisheries Department and they apply to everyone, from an "
          "individual fisher to a co-operative."),
    ("link", ("seafood-seasons.html",
              "View Belize seafood seasons and size limits")),

    ("h2", "What NatFish Supplies"),
    ("p", "NatFish receives queen conch from its member fishers and prepares "
          "it for market as frozen queen conch meat, cleaned to 85%. It is "
          "packed under the Belizean Pride label at the co-operative&rsquo;s "
          "facility in Belize City."),
    ("p", "Conch is a firm, lean meat that holds its texture, which is why it "
          "turns up in ceviche, fritters, soups and stews across Belize and "
          "the wider Caribbean. The frozen format supports distribution to "
          "households, restaurants, hotels and distributors where the correct "
          "cold chain is maintained."),

    ("h2", "Handling Is Most of the Quality"),
    ("p", "Like all seafood, conch depends on what happens between the water "
          "and the kitchen. Temperature control, hygienic processing and "
          "sound packaging decide the condition in which the product "
          "arrives."),
    ("p", "NatFish works to operate in accordance with HACCP principles and "
          "United States FDA regulations for the handling of its seafood. For "
          "a buyer, the practical checks are the familiar ones: packaging "
          "intact on arrival, the product kept properly frozen, and safe "
          "preparation once it is thawed."),

    ("h2", "An Open Season Is Not a Stock Statement"),
    ("p", "This is the point most worth carrying away. A regulatory open "
          "season describes what the law permits. It does not describe what "
          "the co-operative has in its freezers on any given day."),
    ("p", "Season dates summarise standing Belize Fisheries regulations and "
          "can change through quota closures or official management notices. "
          "What is actually available depends on what members have landed, "
          "what has been processed and what is already committed. The only "
          "reliable way to know is to ask."),

    ("h2", "Ordering Belizean Pride Conch"),
    ("p", "Belizean Pride queen conch is produced and packed by National "
          "Fishermen Producers Co-operative Society Ltd. Buyers can contact "
          "the co-operative directly to:"),
    ("ul", [
        "Confirm whether queen conch is currently available.",
        "Ask about quantities and current formats.",
        "Receive ordering and collection information.",
        "Request storage and handling guidance.",
        "Ask about other NatFish seafood products.",
    ]),
    ("p", "Buying directly keeps the purchase connected to the co-operative "
          "and to the Belizean fishers who harvested it, and it gives the "
          "buyer one point of contact for the Belizean Pride range."),
]

ARTICLE_LOBSTER["body"] = ARTICLE_LOBSTER_BODY
ARTICLE_CONCH["body"] = ARTICLE_CONCH_BODY

# Newest first.
ARTICLES = [ARTICLE_CONCH, ARTICLE_LOBSTER]

# The homepage preview and the sitemap both used to reach for the one article
# by name. They take the newest instead, so adding a piece moves them.
ARTICLE = ARTICLES[0]

# Slug -> publication date, for the sitemap's lastmod.
ARTICLE_DATES = {a["slug"]: a["date_iso"] for a in ARTICLES}


def reading_time(a):
    """Minutes, counted from the finished article rather than guessed.

    225 words a minute is the usual reading speed for prose of this kind.
    Counted from the rendered text, so it cannot drift from what is on the page.
    """
    words = 0
    for kind, body in a["body"]:
        if kind == "link":
            continue
        chunks = body if isinstance(body, list) else [body]
        for chunk in chunks:
            words += len(re.sub(r"<[^>]+>|&[a-z]+;", " ", chunk).split())
    return max(1, round(words / 225))


def article_nodes(a):
    """The article, tied to the same organisation every other page names.

    author and publisher are @id references rather than fresh Organization
    objects. Repeating the name inline would describe a second, identical
    company; pointing at the one already in the graph says it is the same one.

    `citation` carries the sources the piece actually rests on, which is the
    difference between a page a model will quote and one it will not.
    """
    url = f"{SITE_URL}/{a['slug']}"
    return [{
        "@type": "Article",
        "@id": url + "#article",
        "headline": a["title"],
        "description": a["meta"],
        "image": [f"{SITE_URL}/assets/img/{a['og']}.jpg"],
        "datePublished": a["date_iso"],
        "dateModified": a["date_iso"],
        "author": {"@id": ORG_ID},
        "publisher": {"@id": ORG_ID},
        "mainEntityOfPage": {"@id": url + "#webpage"},
        "isPartOf": {"@id": url + "#webpage"},
        "inLanguage": "en-BZ",
        "articleSection": a["category"],
        "about": [
            {"@type": "Thing", **a["about"]},
            {"@id": ORG_ID},
        ],
        "citation": [SRC_FISHSOURCE, SRC_FISHWISE],
    }]


def article_body_html(a):
    """The article body as semantic HTML: headings, paragraphs and lists.

    Built here rather than injected by script, so the article is readable with
    JavaScript off and indexable by anything that fetches the page.

    A "link" item is its own paragraph holding nothing but the link, rather
    than an anchor buried in a sentence, so the surrounding prose stays one
    text node for the translator.
    """
    nl = "\n"
    out = []
    for kind, body in a["body"]:
        if kind == "link":
            href, label = body
            out.append(f'<p><a class="arrow-link" href="{href}">{label}</a></p>')
        elif kind == "ul":
            items = (nl + "            ").join(f"<li>{i}</li>" for i in body)
            out.append('<ul class="article__list">' + nl + "            " + items
                       + nl + "          </ul>")
        elif kind == "h2":
            out.append(f"<h2>{body}</h2>")
        else:
            out.append(f"<p>{body}</p>")
    return (nl + "          ").join(out)


def card_tiers(a):
    """The tier ladder for an article's card image.

    A hero pair and a banner pair are processed by different scripts into
    different tier tables, so the card has to ask the right one. Naming a
    ladder the file does not have is a 404 in the card, which is the kind of
    thing that only shows up on the page nobody reloaded.
    """
    stem = a["img"] + "-desktop"
    return hero_tiers(stem) if a["img_kind"] == "hero" else banner_tiers(stem)


def article_card(a, *, heading_level="h3"):
    """One article's card, shared by the homepage preview and the landing page.

    One definition so the two can never disagree about the title, the excerpt
    or the date.
    """
    stem = a["img"] + "-desktop"
    return f"""<article class="insight-card reveal">
            <a class="insight-card__media" href="{a['slug']}" tabindex="-1" aria-hidden="true">
              {picture(stem, "(max-width: 640px) 92vw, (max-width: 1024px) 46vw, 30vw", alt="", tiers=card_tiers(a))}
            </a>
            <div class="insight-card__body">
              <p class="update-card__meta">
                <span class="update-card__tag">{a['category']}</span>
                <time class="update-card__date" datetime="{a['date_iso']}">{a['date_display']}</time>
              </p>
              <{heading_level}><a href="{a['slug']}">{a['title']}</a></{heading_level}>
              <p>{a['excerpt']}</p>
              <a class="arrow-link" href="{a['slug']}">{a['read_more']}</a>
            </div>
          </article>"""


def insights():
    cards = "\n          ".join(article_card(a) for a in ARTICLES)
    return (
        head(
            "Insights from NatFish | Belizean Seafood Knowledge",
            "Explore insights from NatFish on Belizean seafood, fisheries, "
            "product handling and the people behind Belize&rsquo;s fishing "
            "industry.",
            INSIGHTS_PAGE,
            og_image="official/og-article-spiny-lobster",
            trail=[("Home", "index.html"), ("Insights", INSIGHTS_PAGE)],
        )
        + header(INSIGHTS_PAGE)
        + page_hero(
            "Insights",
            "Insights from NatFish",
            "Evergreen writing on Belizean seafood: what the co-operative "
            "handles, how it is prepared and what buyers should know. Company "
            "news, events and visits are on "
            f'<a href="news.html">What&rsquo;s New at NatFish</a>.',
            "Insights",
        )
        + f"""
    <section class="section" aria-labelledby="insights-list-h">
      <div class="container">
        <div class="section-head reveal section-head--center">
          <span class="eyebrow">{"Latest articles" if len(ARTICLES) > 1 else "Latest article"}</span>
          <h2 id="insights-list-h">Seafood education from the co-operative</h2>
        </div>
        <div class="insight-grid">
          {cards}
        </div>
      </div>
    </section>
"""
        + cta_band(
            "Seafood &amp; Services",
            "See what the co-operative supplies",
            "Frozen spiny lobster, queen conch and lionfish fillet, prepared by "
            "a Belizean fisher-owned co-operative.",
            [
                '<a class="btn btn--primary" href="seafood-services.html">View NatFish seafood products</a>',
                f'<a class="btn btn--ghost" href="{BUYER_CTA}">Start a seafood order</a>',
            ],
        )
        + footer()
    )


# ============================================ Miami 2026 news article ===

# Published today, which is what datePublished has to say. September 14 is when
# the show opened, and it is the DATE LABEL on the card - two different things,
# and the package is explicit that they must not be conflated.
NEWS_ARTICLE = {
    "slug": NEWS_ARTICLE_PAGE,
    "category": "Trade &amp; Markets",
    "title": ("NATFISH Showcases Belizean Seafood at the Americas Food "
              "&amp; Beverage Show 2026"),
    "author": "NATFISH",
    "published_iso": "2026-10-14",
    "event_display": "September 2026",
    "img": "news-americas-food-beverage-show-2026",
    "title_seo": "NATFISH at Americas Food &amp; Beverage Show 2026 | Belize",
    "meta": ("NATFISH joined Belize&rsquo;s first Country Pavilion at the 2026 "
             "Americas Food &amp; Beverage Show in Miami, with participation "
             "facilitated by BELTRAIDE."),
}

# The article, as supplied in the package. Section headings become <h2>.
# Nothing is reworded, sharpened or padded, and no outcome is added: the one
# sentence about sales says plainly that none has been announced, and it stays.
NEWS_ARTICLE_BODY = [
    ("p", "The National Fishermen Producers Co-operative Society Ltd. "
          "(NATFISH) represented Belize at the <strong>Americas Food &amp; "
          "Beverage Show &amp; Conference 2026</strong>, held from "
          "<strong>September 14 to 16</strong> at the Miami Beach Convention "
          "Center in Florida. NATFISH participated as part of the "
          "<strong>first-ever Belize Country Pavilion</strong>, an initiative "
          "facilitated by <strong>BELTRAIDE through its EXPORTBelize unit</strong> "
          "to connect Belizean businesses with international food and beverage "
          "markets."),
    ("h2", "Bringing Belizean seafood to an international audience"),
    ("p", "The exhibition brought together food producers, buyers, importers, "
          "distributors and other industry representatives. For NATFISH, "
          "participation provided an opportunity to introduce the "
          "Co-operative, highlight Belizean seafood and raise awareness of the "
          "work behind products reaching customers beyond Belize&rsquo;s "
          "shores."),
    ("p", "The NATFISH delegation included <strong>Ms. Denise O&rsquo;Brien</strong> "
          "alongside other Co-operative representatives and stakeholders. "
          "Reflecting on the exhibition, Ms. Denise emphasized the importance "
          "of <strong>putting a face to the Belizean seafood products</strong> "
          "that reach markets in the Americas, Taiwan and elsewhere. It was an "
          "opportunity to connect the product with the people, knowledge and "
          "fishing communities behind it."),
    ("h2", "Belize&rsquo;s first Country Pavilion"),
    ("p", "Through BELTRAIDE&rsquo;s facilitation, NATFISH joined other "
          "Belizean exporters in a shared national presentation. The inaugural "
          "pavilion placed Belize&rsquo;s food and beverage producers within a "
          "wider international trade environment, where products and business "
          "stories could be introduced to a global audience."),
    ("p", "NATFISH also made use of its digital presentation materials, "
          "including <strong>digital business cards and QR codes</strong>, to "
          "help people discover more about the Co-operative beyond the "
          "exhibition floor. These materials complemented the product and "
          "institutional information presented during the event."),
    ("h2", "Building visibility for the future"),
    ("p", "For NATFISH, the visit was a positive step in making the "
          "Co-operative and Belizean seafood more visible internationally. "
          "Trade exhibitions create opportunities for conversations, stronger "
          "recognition and future commercial relationships, although specific "
          "sales or agreements from this event have not been announced."),
    ("p", "The Co-operative&rsquo;s work continues beyond the exhibition "
          "itself. By bringing Belizean seafood and the people behind it to "
          "international audiences, NATFISH supports a larger goal: "
          "strengthening recognition of Belize&rsquo;s fishing industry and "
          "creating new possibilities for the members and communities it "
          "represents."),
]

# The acknowledgement the package asks to be kept accurate and prominent. It
# is a facilitation credit and says exactly that - not funding, not financing.
NEWS_ARTICLE_CREDIT = (
    "NATFISH acknowledges BELTRAIDE and EXPORTBelize for facilitating "
    "Belize&rsquo;s participation in the Country Pavilion and supporting the "
    "opportunity to showcase Belizean products on an international stage."
)


def news_article_body_html():
    out = []
    for kind, text in NEWS_ARTICLE_BODY:
        out.append(f"<{kind}>{text}</{kind}>" if kind == "h2"
                   else f"<p>{text}</p>")
    return "\n          ".join(out)


def news_article_nodes():
    """NewsArticle, following the same @graph convention as the Insights piece.

    datePublished is the day this went up. The September dates in the copy are
    the event's, and live in the body and the card label where they belong.
    """
    a = NEWS_ARTICLE
    url = page_url(a["slug"])
    w, h = DIMS[a["img"]]
    return [{
        "@type": "NewsArticle",
        "@id": url + "#article",
        "isPartOf": {"@id": url + "#webpage"},
        "mainEntityOfPage": {"@id": url + "#webpage"},
        "headline": _plain(a["title"]),
        "description": _plain(a["meta"]),
        "articleSection": _plain(a["category"]),
        "datePublished": a["published_iso"],
        "dateModified": a["published_iso"],
        "author": {"@id": ORG_ID},
        "publisher": {"@id": ORG_ID},
        "inLanguage": "en-BZ",
        # The JPEG, deliberately, where everything else on the site is WebP:
        # this is the same file og:image names, and the social scrapers that
        # read it are the one audience that still cannot be trusted with WebP.
        "image": {
            "@type": "ImageObject",
            "url": f"{SITE_URL}/assets/img/official/{a['img']}-1400.jpg",
            "width": w,
            "height": h,
        },
        "about": {"@id": ORG_ID},
    }]


def news_article_page():
    a = NEWS_ARTICLE
    w, h = DIMS[a["img"]]
    return (
        head(
            a["title_seo"],
            a["meta"],
            a["slug"],
            og_image=f"official/{a['img']}-1400",
            og_size=(w, h),
            og_alt=ALT[a["img"]],
            og_type="article",
            extra_head="\n".join([
                f'  <meta property="article:published_time" content="{a["published_iso"]}">',
                f'  <meta property="article:modified_time" content="{a["published_iso"]}">',
                '  <meta property="article:section" content="Trade &amp; Markets">',
                f'  <meta name="author" content="{a["author"]}">',
            ]),
            extra_nodes=news_article_nodes(),
            trail=[("Home", "index.html"), ("What&rsquo;s New", "news.html"),
                   (a["title"], a["slug"])],
        )
        + header("news.html")
        + f"""
    <article class="article">
      <div class="container container--narrow">
        <nav class="breadcrumb reveal" aria-label="Breadcrumb">
          <ol>
            <li><a href="index.html">Home</a></li>
            <li><a href="news.html">What&rsquo;s New</a></li>
            <li aria-current="page">{a['title']}</li>
          </ol>
        </nav>

        <header class="article__head reveal">
          <p class="update-card__meta">
            <span class="update-card__tag">{a['category']}</span>
            <span class="update-card__date">{a['event_display']}</span>
          </p>
          <h1>{a['title']}</h1>
          <p class="article__byline">September 14&ndash;16, 2026
            <span class="article__dot" aria-hidden="true">&middot;</span>
            <span>Miami Beach Convention Center, Florida, USA</span>
          </p>
        </header>
      </div>

      <div class="container">
        <figure class="article__figure reveal">
          {picture(a['img'], "(max-width: 900px) 92vw, 860px", eager=True)}
        </figure>
      </div>

      <div class="container container--narrow">
        <div class="article__body reveal">
          {news_article_body_html()}
          <p class="article__credit">{NEWS_ARTICLE_CREDIT}</p>
        </div>
      </div>
    </article>
"""
        + cta_band(
            "Next",
            "Explore NATFISH",
            "See what the Co-operative brings to market, learn how it is run, "
            "or get in touch with the team.",
            [
                '<a class="btn btn--primary" href="seafood-services.html">Seafood &amp; Services</a>',
                '<a class="btn btn--ghost" href="about.html">About NATFISH</a>',
                '<a class="btn btn--ghost" href="contact.html">Contact NATFISH</a>',
            ],
        )
        + footer()
    )


def article_hero(a):
    """The article's lead image.

    A hero pair is cropped to the figure by object-fit, which is right for a
    photograph. A banner is finished artwork whose frame takes its ratio from
    the file, so the carton and its printed wording are never cropped out of
    it - the same rule the Seafood & Services banner follows, and the reason
    this is two branches rather than one.
    """
    if a["img_kind"] == "banner":
        return page_banner(a["img"], cls="page-banner page-banner--article")
    return f"""<figure class="article__figure reveal">
          {hero_picture(a['img'], 1, eager=True)}
        </figure>"""


def article_page(a):
    mins = reading_time(a)
    return (
        head(
            f"{a['title']} | NatFish",
            a["meta"],
            a["slug"],
            og_image=a["og"],
            og_type="article",
            extra_head="\n".join([
                f'  <meta property="article:published_time" content="{a["date_iso"]}">',
                f'  <meta property="article:modified_time" content="{a["date_iso"]}">',
                f'  <meta property="article:section" content="{a["category"]}">',
                f'  <meta name="author" content="{a["author"]}">',
            ]),
            extra_nodes=article_nodes(a),
            trail=[("Home", "index.html"), ("Insights", INSIGHTS_PAGE),
                   (a["title"], a["slug"])],
        )
        # header() has already opened <main id="main">; the article is the
        # page's main content, not a second landmark.
        + header(INSIGHTS_PAGE)
        + f"""
    <article class="article">
      <div class="container container--narrow">
        <nav class="breadcrumb reveal" aria-label="Breadcrumb">
          <ol>
            <li><a href="index.html">Home</a></li>
            <li><a href="{INSIGHTS_PAGE}">Insights</a></li>
            <li aria-current="page">{a['title']}</li>
          </ol>
        </nav>

        <header class="article__head reveal">
          <p class="update-card__meta">
            <span class="update-card__tag">{a['category']}</span>
            <time class="update-card__date" datetime="{a['date_iso']}">{a['date_display']}</time>
          </p>
          <h1>{a['title']}</h1>
          <p class="article__byline">By the {a['author']}
            <span class="article__dot" aria-hidden="true">&middot;</span>
            <span>{mins} minute read</span>
          </p>
        </header>
      </div>

      <div class="container">
        {article_hero(a)}
      </div>

      <div class="container container--narrow">
        <div class="article__body reveal">
          {article_body_html(a)}
        </div>
      </div>
    </article>
"""
        + cta_band(
            "Belizean Pride",
            "Explore the products, or ask NatFish directly",
            "To learn more about available NatFish and Belizean Pride products, "
            "explore our Products page or contact NatFish on WhatsApp at "
            f"{MOBILE_DISPLAY}.",
            [
                '<a class="btn btn--primary" href="seafood-services.html">View NatFish seafood products</a>',
                f'<a class="btn btn--whatsapp" href="https://wa.me/{WHATSAPP}" target="_blank" rel="noopener noreferrer">{ICON_WA} Message NatFish on WhatsApp</a>',
            ],
        )
        + footer()
    )

# ================================================================ main ===

PAGES = {
    "index.html": home,
    "about.html": about,
    "seafood-services.html": seafood_services,
    "seafood-seasons.html": seafood_seasons,
    "responsible.html": responsible,
    "news.html": news,
    "gallery.html": gallery,
    "natfish-ai.html": natfish_ai,
    "contact.html": contact,
    "insights.html": insights,
    NEWS_ARTICLE_PAGE: news_article_page,
    # functools.partial, not a lambda in a loop: a lambda would close over the
    # loop variable and every article would render the last one.
    **{a["slug"]: functools.partial(article_page, a) for a in ARTICLES},
}


# Comments in these templates explain layout decisions to whoever edits them
# next. They are not for the public: shipping them puts build commentary in the
# source of a customer-facing page, which is the same class of thing as the
# internal notes the client asked to have taken off the rendered pages.
COMMENT_RE = re.compile(r"[ \t]*<!--(?!\[if).*?-->[ \t]*\n?", re.S)


def strip_comments(html):
    return COMMENT_RE.sub("", html)


# One line per page: the summary a machine gets in llms.txt. These are written
# for a reader who will never see the page - short, factual, and saying what is
# ON the page rather than selling it.
PAGE_SUMMARY = {
    "index.html":
        "Who NatFish is, what it brings to market and how to reach it.",
    "about.html":
        "The Society's history from its 1966 registration, its membership and "
        "how it is governed.",
    "seafood-services.html":
        "The six Belizean Pride seafood products and the co-operative "
        "functions behind them. No prices: availability is confirmed per "
        "enquiry.",
    "seafood-seasons.html":
        "Belize's standing regulated seasons and legal sizes for Caribbean "
        "spiny lobster and queen conch. Regulation, not a stock statement.",
    "responsible.html":
        "Food-safety handling, traceability work and participation in "
        "Belize's spiny lobster Fishery Improvement Project.",
    "news.html":
        "Co-operative announcements and fisheries-sector developments, each "
        "linked to its source.",
    "gallery.html":
        "Photographs and video from inside the NatFish facility and the "
        "waters its members fish.",
    "natfish-ai.html":
        "NATFISH AI, the assistant that answers questions and starts an order "
        "request in English or Spanish.",
    "contact.html":
        "Address, telephone, WhatsApp, email and both sets of opening hours, "
        "plus how to start an order.",
    "insights.html":
        "Evergreen writing on Belizean seafood and how it is handled.",
    NEWS_ARTICLE_PAGE:
        "NATFISH at the Americas Food & Beverage Show 2026 in Miami, as part "
        "of Belize's first Country Pavilion, facilitated by BELTRAIDE.",
    ARTICLE_LOBSTER["slug"]:
        "What distinguishes Belizean Caribbean spiny lobster, how it is "
        "handled and what buyers should know.",
    ARTICLE_CONCH["slug"]:
        "Belize's queen conch season and size limits, how NatFish prepares "
        "the meat, and why an open season is not a stock statement.",
}

# A page with no summary would be silently absent from llms.txt, which is the
# same failure the packaging script already guards against for the zip.
assert set(PAGE_SUMMARY) == set(PAGES), (
    "every page needs a PAGE_SUMMARY line: "
    f"{set(PAGES) ^ set(PAGE_SUMMARY)}")

# Pages whose content answers a question directly, worth pointing a machine at
# ahead of the rest.
LLMS_PRIMARY = ("index.html", "about.html", "seafood-services.html",
                "seafood-seasons.html", "contact.html")


def write_sitemap():
    """sitemap.xml, generated from PAGES so a new page cannot be left out.

    It used to be a hand-maintained file. The packaging script already refuses
    to build if a page is missing from its own list; this closes the same gap
    for the sitemap, which is the file that actually decides whether a new page
    gets crawled.
    """
    def entry(name):
        extra = ""
        if name == "index.html":
            extra = "\n    <priority>1.0</priority>"
        elif name in ARTICLE_DATES:
            # The pages with a real publication date. Everything else is
            # evergreen, and a lastmod stamped from the build clock would just
            # tell a crawler the whole site changed every time it was rebuilt.
            extra = f"\n    <lastmod>{ARTICLE_DATES[name]}</lastmod>"
        return f"  <url>\n    <loc>{page_url(name)}</loc>{extra}\n  </url>"

    urls = "\n".join(entry(name) for name in PAGES)
    (OUT / "sitemap.xml").write_text(
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        f"{urls}\n</urlset>\n", encoding="utf-8")
    return len(PAGES)


def write_llms_txt():
    """/llms.txt - a plain-language map of the site for a language model.

    This is the GEO and AIO layer's front door. An engine that lands here gets
    the co-operative's verified facts stated once, in order, with a link to the
    page each one comes from, instead of inferring them from navigation.

    What it deliberately does NOT contain: prices, stock, minimum orders, lead
    times, certifications or capacity. Those change, or are quoted per enquiry,
    and this file is exactly the kind of thing that gets cached and repeated
    long after it stops being true. The closing note says so in as many words,
    so a model that reads it knows to send someone to the team rather than
    answer for them.
    """
    def section(title, names):
        lines = [f"## {title}", ""]
        for name in names:
            label = NAV_LABEL.get(name, name)
            label = _plain(label)
            lines.append(f"- [{label}]({page_url(name)}): "
                         f"{PAGE_SUMMARY[name]}")
        lines.append("")
        return lines

    rest = [n for n in PAGES
            if n not in LLMS_PRIMARY and n in PAGE_SUMMARY]
    out = [
        f"# {_plain(LEGAL_NO_DOT)} (NatFish)",
        "",
        "> A member-owned co-operative of Belizean fishers, registered in "
        f"Belize City on {FOUNDED_DATE}. NatFish purchases, processes and "
        "markets its members' catch, and sells frozen Caribbean spiny "
        "lobster, queen conch and lionfish fillet under the Belizean Pride "
        "brand.",
        "",
        "## Facts",
        "",
        f"- Registered name: {_plain(LEGAL_NO_DOT)}",
        f"- Working name: NatFish, styled NATFISH in the logo",
        f"- Registered: {FOUNDED_DATE}, Belize City, Belize",
        f"- Members: {MEMBERS} fishers, who own the Society",
        f"- Governance: a {COMMITTEE}-member Managing Committee elected from "
        "the membership",
        f"- Address: {_plain(ADDRESS)}",
        f"- Telephone: {TEL_DISPLAY}, {TEL2_DISPLAY}",
        f"- Mobile and WhatsApp: {MOBILE_DISPLAY}",
        f"- Email: {EMAIL}",
        "- Office hours: "
        + "; ".join(f"{d}, {t}" for d, t in OFFICE_HOURS),
        "- Seafood market hours: "
        + "; ".join(f"{d}, {t}" for d, t in MARKET_HOURS),
        "- Languages: English and Spanish",
        "- Species handled: Caribbean spiny lobster (Panulirus argus), queen "
        "conch (Strombus gigas), lionfish (Pterois volitans)",
        "- Products: " + "; ".join(p["name"] for p in CATALOGUE),
        "",
    ]
    out += section("Start here", LLMS_PRIMARY)
    out += section("More", rest)
    out += [
        "## What this site does not state",
        "",
        "Prices, minimum order quantities, lead times, shipping services, "
        "stock levels, certifications and processing capacity are not "
        "published here. Availability follows Belize's regulated seasons and "
        "the catch of the moment, so NatFish confirms all of them per "
        "enquiry. Please point anyone asking to the team rather than "
        "answering on the co-operative's behalf.",
        "",
        f"Contact: {EMAIL}, WhatsApp {MOBILE_DISPLAY}, telephone "
        f"{TEL_DISPLAY}.",
        "",
    ]
    (OUT / "llms.txt").write_text("\n".join(out), encoding="utf-8")
    return len(out)


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for name, builder in PAGES.items():
        path = OUT / name
        path.write_text(strip_comments(builder()), encoding="utf-8")
        print(f"{name:26} {path.stat().st_size / 1024:6.1f} KB")
    n = write_sitemap()
    print(f"{'sitemap.xml':26} {n} pages")
    write_llms_txt()
    print(f"{'llms.txt':26} {(OUT / 'llms.txt').stat().st_size / 1024:6.1f} KB")


if __name__ == "__main__":
    main()
