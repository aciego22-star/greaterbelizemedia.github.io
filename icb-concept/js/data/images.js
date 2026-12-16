/* ============================================================================
   ICB.DATA.images — real imagery manifest.
   -----------------------------------------------------------------------------
   Every populated slot below uses REAL ICB material: the supplied
   headquarters photograph, frames from ICB's own "Life Happens Fast"
   campaign film, and photography cropped from ICB's "Protect Your
   Investment" campaign artwork. Generated concept artwork remains only
   where no official ICB visual is available yet (cargo), and those
   slots upgrade automatically when a src is added.

   pos: optional CSS object-position for the photo's focal point.
   The artwork layer beneath each slot remains as the loading state; a
   photo only fades in after it loads successfully, so nothing can ever
   render broken.
   ========================================================================== */
window.ICB = window.ICB || {};
ICB.DATA = ICB.DATA || {};

ICB.DATA.images = {
  slots: {
    "hero-1":           { src: null, alt: "Insurance Corporation of Belize headquarters" },
    "hero-2":           { src: null, alt: "Protect Your Investment campaign artwork" },
    "hero-3":           { src: null, alt: "The ICB story film" },
    "home-hero":        { src: null, alt: "Belizean coastline at dusk" },

    /* Product imagery: real ICB campaign material */
    "product-property": { src: "assets/img/products/property.jpg", pos: "center 42%",
                          alt: "A couple at the front steps of their Belizean home, from ICB's Life Happens Fast film" },
    "product-motor":    { src: "assets/img/products/motor.jpg", pos: "center 55%",
                          alt: "A couple with their vehicle, from ICB's Life Happens Fast film" },
    /* The supplied red-and-black motorboat photograph. WebP at three
       widths with a JPEG of the same frame as the fallback; no crop is
       baked in, so the hero decides how much of the frame to show and
       the whole boat is always available to it. The hero is shaped to
       suit this photograph rather than the other way round: see
       .page-hero--whole-media in css/site.css and heroPhoto on the
       marine product.

       No pos: the framing is responsive and lives in the stylesheet.

       The previous crop from ICB's Protect Your Investment artwork is
       still in the repository, at products/marine.jpg. Its path is
       deliberately not written in full here: build/build-single.js
       bundles every asset path it finds anywhere in the built file, and
       naming this one would carry an unused image into the preview. */
    "product-marine":   { src: "assets/img/products/marine-boat.jpg",
                          sizes: "100vw",
                          webp: [
                            { src: "assets/img/products/marine-boat-640.webp",  w: 640 },
                            { src: "assets/img/products/marine-boat-1000.webp", w: 1000 },
                            { src: "assets/img/products/marine-boat-1600.webp", w: 1600 }
                          ],
                          alt: "Red and black motorboat underway in Caribbean waters." },
    "product-cargo":    { src: "assets/img/products/cargo.jpg", pos: "center center",
                          alt: "A container ship, port cranes and freight trucks at a shipping terminal" },
    "product-liability":{ src: "assets/img/products/liability.jpg", pos: "center 38%",
                          alt: "A handshake across the desk with an ICB representative, from the Life Happens Fast film" },
    "product-mexican":  { src: "assets/img/products/mexican.jpg", pos: "center 55%",
                          alt: "The Aduana Mexico crossing at Subteniente Lopez on the Belize and Mexico border" },

    /* Interior page heroes */
    "insurance-hero":   { src: "assets/img/heroes/insurance.jpg", pos: "center center",
                          alt: "An Insurance Corporation of Belize office building" },
    "resources-hero":   { src: "assets/img/heroes/resources.jpg", pos: "center 60%",
                          alt: "The curved red facade of an Insurance Corporation of Belize building against the sky" },

    /* The Gallery banner: art direction, not merely a responsive size.

       A desktop banner and a phone want different SHAPES of the same
       photograph, so each shot carries a 16:9 crop for 769px and up and
       the original 4:3 below it, chosen by a media query on the source.
       The container is given the matching ratio at each breakpoint (see
       .page-hero--banner), so nothing is stretched and nothing is cropped
       by object-fit: the picture and the box are the same shape.

       Why 16:9 rather than the 21:9 that was asked for: at 21:9 the
       Corozal Border building loses either its roofline and the ICB
       lettering above it or both entrance doors, depending which way the
       crop is biased, and the Belize City branch loses the foot of its
       doors. 16:9 is the widest ratio that holds the signage, the
       roofline and the entrances on both. One number in the stylesheet
       changes it if ICB supply genuinely wider frames later.

       The third photograph that used to be in this rotation, the curved
       red facade, is not here: it is shot from below and a 16:9 crop cuts
       its roof off. It remains the Insurance page hero, where the 4:3 it
       needs is what it gets.

       These two are the OPENING frames, and the only two with a crop cut
       for the job. Every other branch photograph joins them underneath,
       appended from the gallery at the foot of this file, so the banner
       shows the whole country rather than a chosen pair. */
    "gallery-hero":     {
      pos: "center center",
      rotate: 5000,
      shots: [
        {
          alt: "The Insurance Corporation of Belize branch on Central America Boulevard, Belize City",
          src: "assets/img/branches/southside.jpg",
          sources: [
            { media: "(min-width: 769px)", type: "image/webp", sizes: "100vw",
              srcset: [{ src: "assets/img/gallery/banner/southside-16x9-1000.webp", w: 1000 },
                       { src: "assets/img/gallery/banner/southside-16x9-1435.webp", w: 1435 }] },
            { media: "(min-width: 769px)",
              srcset: [{ src: "assets/img/gallery/banner/southside-16x9.jpg" }] }
          ]
        },
        {
          alt: "The Insurance Corporation of Belize branch at the northern border, Corozal District",
          src: "assets/img/gallery/icb-branch-coastal.jpg",
          sources: [
            { media: "(min-width: 769px)", type: "image/webp", sizes: "100vw",
              srcset: [{ src: "assets/img/gallery/banner/border-16x9-1000.webp", w: 1000 },
                       { src: "assets/img/gallery/banner/border-16x9-1440.webp", w: 1440 }] },
            { media: "(min-width: 769px)",
              srcset: [{ src: "assets/img/gallery/banner/border-16x9.jpg" }] }
          ]
        }
      ],
      alt: "Insurance Corporation of Belize offices around the country"
    },
    /* ICB's signage on the headquarters wall, on the What's New page.
       Held right of centre so the roundel and the lettering sit clear
       of the copy column rather than behind it. */
    "news-hero":        { src: "assets/img/heroes/icb-sign-wide.webp", pos: "58% 34%",
                          alt: "The Insurance Corporation of Belize Limited name and roundel in steel on the headquarters wall" },

    /* The border kiosk, on the Tourist Short-Term Motor Insurance page. The same
       frame as the home carousel slide that links to it, held right of
       centre so the kiosk clears the copy column. */
    "visitor-motor-hero": { src: "assets/img/heroes/icb-kiosk-wide.webp", pos: "62% center",
                          alt: "The Insurance Corporation of Belize kiosk at the Benque Viejo border crossing" },
    "contact-hero":     { src: "assets/img/heroes/contact.jpg", pos: "72% center",
                          alt: "An ICB representative meeting with customers, from the Life Happens Fast film" },
    /* ICB supplied this frame on 8 Nov 2026 to replace the Daly Street
       street view that was here. It is the headquarters building itself,
       shot square on, and the hero is given --whole-media so the whole
       facade is in shot rather than a slice of it. */
    "locations-hero":   { src: "assets/img/heroes/icb-building-wide.webp", pos: "center 45%",
                          alt: "The Insurance Corporation of Belize headquarters building in Belize City" },

    "business-band":    { src: "assets/img/business-team.jpg", pos: "center 35%",
                          alt: "An ICB team member at work, from the Life Happens Fast film" },
    "claims-hero":      { src: "assets/img/gallery/service.jpg", pos: "center 30%",
                          alt: "A customer completing paperwork at an ICB desk, from the Life Happens Fast film" },
    "about-band":       { src: "assets/img/icb-hq.webp", alt: "Insurance Corporation of Belize headquarters in Belize City" },
    /* ICB has sent no careers photograph, so this borrows the one of
       their own staff at work. Swap the src when they send one. */
    "careers-hero":     { src: "assets/img/business-team.jpg", pos: "center 35%",
                          alt: "An ICB team member at work, from the Life Happens Fast film" }
  }
};

/* The Gallery banner rotates EVERY branch photograph, not a chosen two.

   The two above stay at the front, because they are the only two with a
   16:9 crop cut for the banner and the opening frame is the one worth
   getting exactly right. The rest are appended straight from
   ICB.DATA.gallery.branches, which is also what the grid further down
   the page is built from, so the banner and the grid can never fall out
   of step and a photograph that arrives tomorrow joins the rotation
   without anyone touching this file.

   They are the same files the grid uses, so a visitor who scrolls down
   finds them already in the browser's cache. Only the first two are
   fetched up front; rotateSlot in js/art.js asks for each of the others
   as its turn approaches.

   The two already at the front are skipped by location rather than by
   filename, because the Corozal Border banner crop was made from a
   different source file than the one in the grid. */
(function () {
  var hero = ICB.DATA.images.slots["gallery-hero"];
  var opening = { "belize-city-southside": true, "corozal-border": true };
  var branches = (ICB.DATA.gallery && ICB.DATA.gallery.branches) || [];

  branches.forEach(function (b) {
    if (!b.src || opening[b.locationId]) return;
    var loc = (ICB.DATA.locationById && ICB.DATA.locationById(b.locationId)) || {};
    hero.shots.push({
      src: b.src,
      webp: b.webp || null,
      pos: b.pos || null,
      alt: b.alt || (loc.name ? loc.name + ", Insurance Corporation of Belize" : "")
    });
  });
})();
