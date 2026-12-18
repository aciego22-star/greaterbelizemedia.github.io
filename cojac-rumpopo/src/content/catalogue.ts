/**
 * ─────────────────────────────────────────────────────────────────────────────
 *  FLAVOUR CATALOGUE — edit each season. See docs/HANDOVER.md.
 *
 *  2026/27 menu supplied by the family (Nov 2026): six flavours (Coquito
 *  replaced Dark Chocolate Peppermint on 12 Nov 2026), each in a
 *  Half liter (500 mL) and a Liter (1 L) bottle, with approved BZD prices and
 *  product photography in /public/products.
 *
 *  Availability is "on-menu" (on this season's menu) — not a live stock count.
 *  Cojac's confirms availability on WhatsApp. Allergen and ingredient fields stay
 *  null until the family approves them for each flavour.
 * ─────────────────────────────────────────────────────────────────────────────
 */
import type { Product, ProductImage, ProductVariant } from '../types';
import { buildFlags } from './site';
import { t } from '../i18n/lang';

const ALCOHOL_NOTE = t('Contains alcohol. For adults of legal drinking age only.', 'Contiene alcohol. Solo para adultos mayores de edad.');
const HALF = t('Half liter (500 mL)', 'Medio litro (500 mL)');
const LITER = t('Liter (1 L)', 'Litro (1 L)');

/** Two sizes and two prices, in BZD, as supplied by the family. */
function sizes(halfLiter: number, liter: number): ProductVariant[] {
  return [
    { variantId: 'half-liter', bottleSize: HALF, priceBZD: halfLiter, availability: 'on-menu' },
    { variantId: 'liter', bottleSize: LITER, priceBZD: liter, availability: 'on-menu' },
  ];
}

/** Desktop + mobile photo pair from the supplied image package. */
function photo(base: string, flavour: string): ProductImage[] {
  return [
    {
      base,
      src: `/products/${base}_Desktop_1600x1200.jpg`,
      mobileSrc: `/products/${base}_Mobile_1080x1350.jpg`,
      alt: t(`A liter bottle of Cojac’s ${flavour} Rumpopo in front of white poinsettias and a Christmas tree, with its half liter and liter prices`, `Una botella de litro de rumpopo Cojac’s ${flavour} frente a flores de Pascua blancas y un árbol de Navidad, con sus precios de medio litro y litro`),
    },
  ];
}

/** The two gift-wrapped wine bottle photos supplied 18 Dec 2026. */
function wineImage(base: string, green: boolean): ProductImage {
  return {
    base,
    src: `/products/${base}_Desktop_1600x1200.jpg`,
    mobileSrc: `/products/${base}_Mobile_1080x1350.jpg`,
    alt: green
      ? t('Cojac’s rumpopo in a green wine bottle with a gold top, gift wrapped with a green bow and red ribbon. Quart, $50.', 'Rumpopo Cojac’s en una botella de vino verde con tapa dorada, envuelta para regalo con un moño verde y listón rojo. Cuarto de galón, $50.')
      : t('Cojac’s rumpopo in a premium wine bottle with a gold top, gift wrapped with a gold bow and red ribbon. Quart, $50.', 'Rumpopo Cojac’s en una botella de vino premium con tapa dorada, envuelta para regalo con un moño dorado y listón rojo. Cuarto de galón, $50.'),
  };
}

const common = {
  active: true,
  confirmedThisSeason: true,
  containsAlcohol: true,
  alcoholInformation: ALCOHOL_NOTE,
  allergens: null,
  ingredientsDisclosure: null,
  leadTime: null,
  collectionOrDeliveryOptions: null,
} as const;

export const products: Product[] = [
  {
    ...common,
    id: 'classic-vanilla',
    slug: 'classic-vanilla',
    name: 'Classic Vanilla Rumpopo',
    subtitle: t('Where it all started', 'Donde todo comenzó'),
    description: t(
      'Classic Vanilla may have started it all. The familiar holiday favourite our story began with, made to be rich, smooth and creamy.',
      'Classic Vanilla quizá lo empezó todo. El favorito navideño de siempre con el que comenzó nuestra historia, hecho para ser rico, suave y cremoso.',
    ),
    images: photo('Cojacs_Classic_Vanilla_Rumpopo', 'Classic Vanilla'),
    seasonalCollection: 'classic',
    highlighted: true,
    // Gallon added 10 Dec 2026 (owners' post: "Starting at $110 for Classic Vanilla").
    variants: [...sizes(17, 32), {
        variantId: 'gallon',
        bottleSize: t('Gallon', 'Galón'),
        priceBZD: 110,
        availability: 'on-menu',
        image: {
          base: 'Cojacs_Classic_Vanilla_Gallon',
          src: '/products/Cojacs_Classic_Vanilla_Gallon_Desktop_1600x1200.jpg',
          mobileSrc: '/products/Cojacs_Classic_Vanilla_Gallon_Mobile_1080x1350.jpg',
          alt: t('Gallon jugs of Cojac’s Classic Vanilla Rumpopo on a granite counter', 'Galones de rumpopo Cojac’s Classic Vanilla sobre un mostrador de granito'),
        },
      },],
    dietaryLabel: null,
    palette: { cream: '#F3E6C8', deep: '#D9BF8C', accent: '#7A1F2B' },
  },
  {
    ...common,
    id: 'peanut-delight',
    slug: 'peanut-delight',
    name: 'Peanut Delight Rumpopo',
    subtitle: t('A customer favourite', 'Un favorito de los clientes'),
    description:
      t(
        'One of the flavours many customers now look forward to just as much as the original. Proof that some traditions are worth reinventing.',
        'Uno de los sabores que muchos clientes ahora esperan tanto como el original. La prueba de que algunas tradiciones merecen reinventarse.',
      ),
    images: photo('Cojacs_Peanut_Delight_Rumpopo', 'Peanut Delight'),
    seasonalCollection: 'customer-favourite',
    highlighted: true,
    variants: sizes(20, 38),
    dietaryLabel: null,
    editorialNotes: 'Likely peanut allergen, publish the allergen list only once the family approves it.',
    palette: { cream: '#E6C79A', deep: '#B98A52', accent: '#1F4A3A' },
  },
  {
    ...common,
    id: 'pumpkin-spice',
    slug: 'pumpkin-spice',
    name: 'Pumpkin Spice Rumpopo',
    subtitle: t('A customer favourite', 'Un favorito de los clientes'),
    description: t(
      'A customer favourite with its own seasonal twist, for anyone who believes Christmas should be a little more than classic.',
      'Un favorito de los clientes con su propio toque de temporada, para quienes creen que la Navidad debe ser un poco más que clásica.',
    ),
    images: photo('Cojacs_Pumpkin_Spice_Rumpopo', 'Pumpkin Spice'),
    seasonalCollection: 'customer-favourite',
    highlighted: true,
    variants: sizes(22, 42),
    dietaryLabel: null,
    palette: { cream: '#E9B97E', deep: '#C27B3E', accent: '#7A1F2B' },
  },
  {
    ...common,
    id: 'white-chocolate-hazelnut',
    slug: 'white-chocolate-hazelnut',
    name: 'White Chocolate w/ Hazelnut Rumpopo',
    subtitle: t('Seasonal creation', 'Creación de temporada'),
    description: t(
      'White chocolate and hazelnut, made the Cojac’s way. A seasonal creation for anyone looking for something different to discover.',
      'Chocolate blanco y avellana, al estilo Cojac’s. Una creación de temporada para quienes buscan algo diferente por descubrir.',
    ),
    images: photo('Cojacs_White_Chocolate_Hazelnut_Rumpopo', 'White Chocolate w/ Hazelnut'),
    seasonalCollection: 'seasonal',
    highlighted: true,
    variants: sizes(25, 48),
    dietaryLabel: null,
    editorialNotes: 'Name suggests a tree-nut (hazelnut) allergen, confirm before publishing allergens.',
    palette: { cream: '#F1E6CF', deep: '#D6C29C', accent: '#7A1F2B' },
  },
  {
    ...common,
    id: 'coquito',
    slug: 'coquito',
    name: 'Coquito Rumpopo',
    subtitle: t('New this season', 'Nuevo esta temporada'),
    description: t(
      'New to the menu this season: Coquito, a festive holiday favourite, poured the Cojac’s way.',
      'Nuevo en el menú esta temporada: Coquito, un favorito festivo de las fiestas, servido al estilo Cojac’s.',
    ),
    images: photo('Cojacs_Coquito_Rumpopo', 'Coquito'),
    seasonalCollection: 'new-release',
    highlighted: false,
    variants: sizes(25, 45),
    dietaryLabel: null,
    editorialNotes: 'Added 12 Nov 2026. Confirm ingredients/allergens before publishing them.',
    palette: { cream: '#F1E4C8', deep: '#D2BC8E', accent: '#7A1F2B' },
  },
  {
    ...common,
    id: 'snickerdeluxe',
    slug: 'snickerdeluxe',
    name: 'Snickerdeluxe Rumpopo',
    subtitle: t('Seasonal creation', 'Creación de temporada'),
    description: t(
      'One of Cojac’s seasonal creations: a little more indulgent, and something different to discover this Christmas.',
      'Una de las creaciones de temporada de Cojac’s: un poco más indulgente, y algo diferente por descubrir esta Navidad.',
    ),
    images: photo('Cojacs_Snickerdeluxe_Rumpopo', 'Snickerdeluxe'),
    seasonalCollection: 'seasonal',
    highlighted: false,
    variants: sizes(25, 45),
    dietaryLabel: null,
    palette: { cream: '#B9937A', deep: '#8A6450', accent: '#7A1F2B' },
  },
  {
    // Supplied 18 Dec 2026: rumpopo in a premium wine bottle (plain or green), quart, BZD $50, gift wrapped.
    ...common,
    id: 'premium-wine-bottle',
    slug: 'premium-wine-bottle',
    name: t('Rumpopo in a Premium Wine Bottle', 'Rumpopo en botella de vino premium'),
    subtitle: t('Gift wrapped, with sleeve and cork', 'Envuelta para regalo, con funda y corcho'),
    description: t(
      'Rumpopo in a premium wine bottle with a sleeve and cork, gift wrapped and ready to give. Choose the wine bottle or the green wine bottle. One quart.',
      'Rumpopo en una botella de vino premium con funda y corcho, envuelta para regalo y lista para dar. Elige la botella de vino o la botella de vino verde. Un cuarto de galón.',
    ),
    images: [wineImage('Cojacs_Premium_Wine_Bottle', false)],
    seasonalCollection: 'gift',
    highlighted: false,
    variants: [
      { variantId: 'wine-bottle', bottleSize: t('Wine bottle (quart)', 'Botella de vino (cuarto de galón)'), priceBZD: 50, availability: 'on-menu', image: wineImage('Cojacs_Premium_Wine_Bottle', false) },
      { variantId: 'green-wine-bottle', bottleSize: t('Green wine bottle (quart)', 'Botella de vino verde (cuarto de galón)'), priceBZD: 50, availability: 'on-menu', image: wineImage('Cojacs_Premium_Green_Wine_Bottle', true) },
    ],
    dietaryLabel: null,
    palette: { cream: '#F3E6C8', deep: '#D9BF8C', accent: '#7A1F2B' },
  },
  {
    // Gift pack launched 1 Dec 2026: one 8 oz can of each of the six flavours. Listed last.
    ...common,
    id: 'csr-rumpopo-flight',
    slug: 'csr-rumpopo-flight',
    name: 'CSR Rumpopo Flight',
    subtitle: t('Gift pack: six flavours', 'Paquete de regalo: seis sabores'),
    description: t(
      'An 8 oz can of each of our six flavours (Classic Vanilla, Pumpkin Spice, Peanut Delight, Snickerdeluxe, White Chocolate Hazelnut and Coquito), nicely wrapped and ready for gifting. Perfect for your KK, a colleague, a friend, or a little treat for yourself.',
      'Una lata de 8 oz de cada uno de nuestros seis sabores (Classic Vanilla, Pumpkin Spice, Peanut Delight, Snickerdeluxe, White Chocolate Hazelnut y Coquito), bien envueltas y listas para regalar. Perfecto para tu KK, un compañero, un amigo o un gustito para ti.',
    ),
    images: [
      {
        base: 'Cojacs_CSR_Rumpopo_Flight',
        src: '/products/Cojacs_CSR_Rumpopo_Flight_Desktop_1600x1200.jpg',
        mobileSrc: '/products/Cojacs_CSR_Rumpopo_Flight_Mobile_1080x1350.jpg',
        alt: t(
          'The CSR Rumpopo Flight: six 8 oz cans of Cojac’s rumpopo gift wrapped with a red ribbon and a “Thanks for boarding our Rumpopo Flight” tag',
          'El CSR Rumpopo Flight: seis latas de 8 oz de rumpopo Cojac’s envueltas para regalo con un listón rojo y una etiqueta “Thanks for boarding our Rumpopo Flight”',
        ),
      },
    ],
    seasonalCollection: 'gift',
    highlighted: false,
    variants: [{ variantId: 'flight', bottleSize: t('6 × 8 oz cans', '6 latas de 8 oz'), priceBZD: 75, availability: 'on-menu' }],
    dietaryLabel: null,
    leadTime: t('Please order at least one day in advance.', 'Haz tu pedido con al menos un día de anticipación.'),
    palette: { cream: '#F3E6C8', deep: '#D9BF8C', accent: '#7A1F2B' },
  },
];

/**
 * Sections on the Find Your Flavour page, in display order. Each section lists the
 * flavours whose `seasonalCollection` is in `includes`. Empty sections are hidden.
 */
export const collections: { id: string; includes: Product['seasonalCollection'][]; title: string; intro: string }[] = [
  {
    id: 'classics',
    includes: ['classic', 'customer-favourite'],
    title: t('The Classic & Customer Favourites', 'El clásico y los favoritos de los clientes'),
    intro: t(
      'Classic Vanilla started it all, and these are the flavours many customers now look forward to just as much as the original. Classic Vanilla also comes by the gallon.',
      'Classic Vanilla lo empezó todo, y estos son los sabores que muchos clientes ahora esperan tanto como el original. Classic Vanilla también viene por galón.',
    ),
  },
  {
    id: 'seasonal',
    includes: ['seasonal', 'new-release'],
    title: t('Seasonal Creations', 'Creaciones de temporada'),
    intro: t('There’s always something different to discover.', 'Siempre hay algo diferente por descubrir.'),
  },
  {
    id: 'gifts',
    includes: ['gift'],
    title: t('Wine Bottles & Gift Packs', 'Botellas de vino y paquetes de regalo'),
    intro: t(
      'Gift wrapped and ready to give: rumpopo in a premium wine bottle, and the CSR Rumpopo Flight with all six flavours (please order the Flight at least one day in advance).',
      'Envueltos y listos para regalar: rumpopo en botella de vino premium, y el CSR Rumpopo Flight con los seis sabores (pide el Flight con al menos un día de anticipación).',
    ),
  },
];

/** The two sizes every flavour comes in (for FAQs and summaries). */
export const sizeNames = [HALF, LITER];

/**
 * Internal stakeholder preview only (npm run build:illustrative): sample sizes
 * for any flavour that has none. Not used now that the real menu is in place.
 */
const illustrativeVariants: ProductVariant[] = [
  { variantId: 'sample-a', bottleSize: 'Sample size A', priceBZD: null, availability: 'ask', illustrative: true },
  { variantId: 'sample-b', bottleSize: 'Sample size B', priceBZD: null, availability: 'ask', illustrative: true },
];

export function getCatalogue(): Product[] {
  const list = products.filter((p) => p.active);
  if (!buildFlags.illustrativeMenu) return list;
  return list.map((p) => (p.variants.length ? p : { ...p, variants: illustrativeVariants }));
}

/** The rumpopo flavours only (gift packs such as the Rumpopo Flight left out). */
export function getFlavours(): Product[] {
  return getCatalogue().filter((p) => p.seasonalCollection !== 'gift');
}

export function findProduct(id: string): Product | undefined {
  return getCatalogue().find((p) => p.id === id);
}

/** Lowest approved price on the menu, e.g. for "from BZD $17". */
export function lowestPrice(): number | null {
  const prices = getFlavours().flatMap((p) => p.variants.map((v) => v.priceBZD).filter((n): n is number => n !== null));
  return prices.length ? Math.min(...prices) : null;
}
