/**
 * HOMEPAGE HERO SLIDESHOW
 * Supplied by the family (Nov 2026). Rotates every `intervalMs`, in this order, and loops.
 * Each slide has a desktop (16:9) and a mobile (9:16) image in /public/hero. The build
 * (scripts/make-webp.mjs) makes the smaller sizes phones and laptops load, plus a light
 * JPG fallback; the large PNG originals are kept in /originals/hero (not deployed).
 * To add, remove or reorder slides, edit this list — nothing else needs to change.
 */
import { t } from '../i18n/lang';

export interface HeroSlide {
  id: string;
  /** Path without extension, e.g. '/hero/Cojacs_Hero_01_Cocktail_Desktop_16x9' */
  desktop: string;
  mobile: string;
  alt: string;
  /**
   * 'contain' shows the whole image (for artwork with words or prices near the edges);
   * any spare space is filled with `backdrop`. Photos use the default 'cover'.
   */
  fit?: 'cover' | 'contain';
  /**
   * Phones: which part of a 'cover' photo to keep when the frame trims it, e.g.
   * 'center top' keeps words near the top whole. Default 'center'.
   */
  mobilePosition?: string;
  /** Phones: fill any spare space beside a 'contain' slide with a blurred copy of it (instead of a flat backdrop). */
  blurFill?: boolean;
  /** Skip the gentle zoom-in on phones (for artwork with words right up to its edges). */
  still?: boolean;
  /** Optional page the slide opens when tapped (a site path such as '/holiday-blog/…'). */
  href?: string;
  /** What the link says to screen readers, e.g. 'Read about the CSR Rumpopo Flight'. */
  linkLabel?: string;
  /** CSS backgrounds behind a 'contain' slide, matched to the artwork's edges. */
  backdrop?: { desktop: string; mobile: string };
}

export const heroIntervalMs = 6000;

export const heroSlides: HeroSlide[] = [
  {
    // Gallon offer supplied by the family (10 Dec 2026): shown first; tapping it opens its story.
    // Wide version made from the landscape banner (shown whole on a blurred copy of itself);
    // tall phone version supplied by the family (10 Dec 2026).
    id: 'gallon-rumpopo',
    desktop: '/hero/Cojacs_Hero_Gallon_Rumpopo_Desktop_16x9',
    mobile: '/hero/Cojacs_Hero_Gallon_Rumpopo_Mobile_9x16',
    alt: t(
      'Available now: Vanilla Rumpopo, $110 a gallon. Rows of gallon jugs of Cojac’s Sumptuous Rumpopo. WhatsApp 621-8372, Belize City, delivery $7, countrywide shipping.',
      'Ya disponible: Vanilla Rumpopo, $110 el galón. Filas de galones de Cojac’s Sumptuous Rumpopo. WhatsApp 621-8372, Ciudad de Belice, entrega $7, envíos a todo el país.',
    ),
    href: '/holiday-blog/gallon-rumpopo-holiday-functions',
    fit: 'contain',
    blurFill: true,
    still: true,
    linkLabel: t('Read about gallon-sized rumpopo and add a gallon to your basket', 'Lee sobre el rumpopo por galón y añade un galón a tu canasta'),
  },
  {
    // New gift pack supplied by the family (1 Dec 2026): shown second; tapping it opens its story.
    id: 'rumpopo-flight',
    desktop: '/hero/Cojacs_Hero_Rumpopo_Flight_Desktop_16x9',
    mobile: '/hero/Cojacs_Hero_Rumpopo_Flight_Mobile_9x16',
    alt: t(
      'Available now: the CSR Rumpopo Flight, six signature flavours in a gift package. Six 8 oz cans of Cojac’s Sumptuous Rumpopo wrapped with a red ribbon: Classic Vanilla, Pumpkin Spice, Peanut Delight, Snickers Deluxe, White Chocolate Hazelnut and Coquito. $75. WhatsApp 621-8372, Belize City. We deliver ($7) and ship countrywide.',
      'Ya disponible: el CSR Rumpopo Flight, seis sabores insignia en un paquete de regalo. Seis latas de 8 oz de Cojac’s Sumptuous Rumpopo envueltas con un listón rojo: Classic Vanilla, Pumpkin Spice, Peanut Delight, Snickers Deluxe, White Chocolate Hazelnut y Coquito. $75. WhatsApp 621-8372, Ciudad de Belice. Entregamos ($7) y enviamos a todo el país.',
    ),
    href: '/holiday-blog/csr-rumpopo-flight-gift-pack',
    linkLabel: t('Read about the CSR Rumpopo Flight and add it to your basket', 'Lee sobre el CSR Rumpopo Flight y añádelo a tu canasta'),
    fit: 'contain',
    backdrop: {
      desktop: '#bb081c',
      mobile: 'linear-gradient(180deg, #a3040f calc((100% - 56px) * 0.72), #013818 0)',
    },
  },
  {
    // Promotion supplied by the family (Nov 2026).
    id: 'rumpopo-slush',
    desktop: '/hero/Cojacs_Hero_00_Rumpopo_Slush_Desktop_16x9',
    mobile: '/hero/Cojacs_Hero_00_Rumpopo_Slush_Mobile_9x16',
    alt: t(
      'Sumptuous Rumpopo Slush, available now, exclusively at Puma Freetown, $12. Extra boozy! A Cojac’s Sumptuous Rumpopo slush in collaboration with Puma Freetown: a special blend with extra rum.',
      'Sumptuous Rumpopo Slush, ya disponible, exclusivamente en Puma Freetown, $12. ¡Con más alcohol! Un slush de Cojac’s Sumptuous Rumpopo en colaboración con Puma Freetown: una mezcla especial con más ron.',
    ),
    fit: 'contain',
    backdrop: {
      desktop: 'linear-gradient(90deg, #316d10 0 50%, #bf0403 50% 100%)',
      mobile: '#2e6c07',
    },
  },
  {
    // Supplied by the family (Nov 2026): shown after the Slush promotion.
    id: 'trimming-the-tree',
    desktop: '/hero/Cojacs_Hero_Trimming_The_Tree_Desktop_16x9',
    mobile: '/hero/Cojacs_Hero_Trimming_The_Tree_Mobile_9x16',
    alt: t(
      'A bottle of Cojac’s Sumptuous Rum Po-Po beside a glass of rumpopo topped with nutmeg, in front of a lit Christmas tree. Trimming the tree? Add rumpopo to that!',
      'Una botella de Cojac’s Sumptuous Rum Po-Po junto a un vaso de rumpopo con nuez moscada, frente a un árbol de Navidad iluminado. Texto: «Trimming the tree? Add rumpopo to that!» (¿Decorando el árbol? ¡Agrégale rumpopo!)',
    ),
    // The words sit near the top: on phones, trim from the bottom only.
    mobilePosition: 'center top',
  },
  {
    id: 'cocktail',
    desktop: '/hero/Cojacs_Hero_01_Cocktail_Desktop_16x9',
    mobile: '/hero/Cojacs_Hero_01_Cocktail_Mobile_9x16',
    alt: t(
      'A bottle of Cojac’s rumpopo beside a glass of rumpopo in front of a lit Christmas tree',
      'Una botella de rumpopo Cojac’s junto a un vaso de rumpopo frente a un árbol de Navidad iluminado',
    ),
  },
  {
    id: 'gift-bags',
    desktop: '/hero/Cojacs_Hero_02_Gift_Bags_Desktop_16x9',
    mobile: '/hero/Cojacs_Hero_02_Gift_Bags_Mobile_9x16',
    alt: t('Rows of Cojac’s rumpopo bottles wrapped in red Christmas gift bags', 'Filas de botellas de rumpopo Cojac’s envueltas en bolsas de regalo navideñas rojas'),
  },
  {
    id: 'glass-bottles',
    desktop: '/hero/Cojacs_Hero_03_Glass_Bottles_Desktop_16x9',
    mobile: '/hero/Cojacs_Hero_03_Glass_Bottles_Mobile_9x16',
    alt: t('Three Cojac’s rumpopo bottles in blue and red among Christmas decorations', 'Tres botellas de rumpopo Cojac’s en azul y rojo entre adornos navideños'),
  },
  {
    id: 'holiday-collection',
    desktop: '/hero/Cojacs_Hero_04_Holiday_Collection_Desktop_16x9',
    mobile: '/hero/Cojacs_Hero_04_Holiday_Collection_Mobile_9x16',
    alt: t('A holiday collection of Cojac’s rumpopo bottles surrounded by Christmas ornaments', 'Una colección navideña de botellas de rumpopo Cojac’s rodeada de adornos de Navidad'),
  },
];
