/**
 * Shared data types for Cojac's Sumptuous Rumpopo.
 * The family edits the files in src/content/ — these types keep those edits safe.
 */

/** How certain we are about a product or variant this season. */
export type Availability =
  | 'available' // confirmed by the family for this season
  | 'limited' // confirmed, but only a few left
  | 'sold-out' // confirmed, none left, cannot be added to an order
  | 'on-menu' // on this season's confirmed menu (not a live stock count)
  | 'ask' // not yet confirmed this season, customer may ask on WhatsApp
  | 'coming-soon'; // announced but not yet taking requests

export interface ProductVariant {
  /** Optional photo for this size, shown on the card while it is selected (e.g. gallon jugs). */
  image?: ProductImage;
  variantId: string;
  /** e.g. "750 ml bottle" — only enter sizes the family has confirmed. */
  bottleSize: string;
  /** Price in Belize dollars. Leave null until the family approves the price. */
  priceBZD: number | null;
  availability: Availability;
  /** Optional maximum per order request. */
  quantityLimit?: number;
  /** Internal flag for illustrative preview data — never shown as real. */
  illustrative?: boolean;
}

export interface FlavourPalette {
  /** Main liquid colour used in the illustrated bottle and card accents. */
  cream: string;
  /** Deeper shade for gradients. */
  deep: string;
  /** Accent (ribbon / foil). */
  accent: string;
}

export interface ProductImage {
  src: string;
  mobileSrc?: string;
  base?: string;
  alt: string;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  subtitle: string;
  /** Short flavour narrative. Use the family's own words wherever possible. */
  description: string;
  /**
   * Approved product photos. `src` = desktop 4:3 JPG, `mobileSrc` = mobile 4:5 JPG
   * (both in /public/products). `base` enables the optimised WebP versions that
   * follow the naming convention <base>_Desktop_1600x1200 / _800x600 and
   * <base>_Mobile_1080x1350 / _540x675. Leave empty to show the illustrated bottle.
   */
  images: ProductImage[];
  seasonalCollection: 'classic' | 'customer-favourite' | 'seasonal' | 'new-release' | 'gift';
  /** Set false to hide the flavour from the site entirely. */
  active: boolean;
  /** Featured on the homepage. */
  highlighted: boolean;
  /**
   * true only when the family has confirmed this flavour is on the current season's menu.
   * Unconfirmed flavours appear with "Ask about availability".
   */
  confirmedThisSeason: boolean;
  variants: ProductVariant[];
  containsAlcohol: boolean;
  alcoholInformation: string | null;
  /** Approved allergen list, e.g. ["Egg", "Milk"]. null = not yet confirmed. */
  allergens: string[] | null;
  ingredientsDisclosure: string | null;
  dietaryLabel: string | null;
  leadTime: string | null;
  collectionOrDeliveryOptions: string[] | null;
  /** Internal notes for the family / developers — never rendered. */
  editorialNotes?: string;
  palette: FlavourPalette;
}

export type FulfilmentId = 'delivery' | 'pickup' | 'shipping' | 'advise';

export interface FulfilmentOption {
  id: FulfilmentId;
  label: string;
  description: string;
  /** Only switch on options the family has approved. */
  enabled: boolean;
  /** Ask the customer for an area / town / address hint. */
  asksForArea: boolean;
  areaLabel?: string;
  /** Few-word summary shown in the season announcement, e.g. "within Belize City limits". */
  short?: string;
  /** Short label used in the WhatsApp message, e.g. "Delivery (Belize City)". */
  messageLabel?: string;
  /** Label for the address field when `asksForArea` is true. */
  addressHint?: string;
  /** How the charge is named in the order summary, e.g. "Delivery charge". */
  chargeLabel: string;
  /** Charge in BZD. 0 = no charge. null = a charge applies; amount confirmed by Cojac's. */
  feeBZD: number | null;
}

export interface CartLine {
  /** productId + variantId — unique per line. */
  key: string;
  productId: string;
  variantId: string | null;
  quantity: number;
  note: string;
}

export interface OrderDetails {
  name: string;
  fulfilment: FulfilmentId | '';
  area: string;
  preferredDate: string;
  notes: string;
  /** 'cash' or 'transfer' (see content/payments.ts). */
  payment: 'cash' | 'transfer' | '';
  /** Customer's bank for transfers. */
  bank: 'heritage' | 'belize-bank' | 'atlantic' | '';
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
  /** Only published FAQs appear on the site. Draft answers wait for family approval. */
  published: boolean;
  category: 'ordering' | 'product' | 'delivery' | 'general';
}

export interface MediaItem {
  id: string;
  platform: 'youtube' | 'facebook';
  kind: 'video' | 'reel';
  url: string;
  /** YouTube video id — enables click-to-play embed. */
  youtubeId?: string;
  title: string;
  /** Exact title as published on the source, for reference. */
  sourceTitle?: string;
  publisher?: string;
  thumbnail?: string;
  /** Upload date on YouTube (YYYY-MM-DD). Enables VideoObject structured data. */
  uploadDate?: string;
  featured: boolean;
}

export interface GalleryItem {
  id: string;
  /** Shared file name of the desktop/mobile pair in /public/gallery (see content/gallery.ts). */
  base: string;
  alt: string;
  caption: string;
  category: 'product' | 'packaging' | 'process' | 'memories' | 'events';
}
