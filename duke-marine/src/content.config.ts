import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

/**
 * News/articles live as Markdown so they read and edit like blog posts.
 * Products, brands and team are typed data modules under src/data.
 */
const news = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/news' }),
  schema: z.object({
    title: z.string(),
    date: z.coerce.date(),
    excerpt: z.string(),
    category: z.string().default('News'),
    author: z.string().default('Duke Marine'),
    seed: z.string().optional(),
    /** Feature image: article cover plus social sharing. */
    image: z.string().optional(),
    imageAlt: z.string().optional(),
    /**
     * Portrait cut of the cover, shown on phones. For artwork composed for
     * landscape, where the same frame shrunk to phone width leaves the
     * subject too small to read. Site convention, as in the heroes: the
     * base name is the upright mobile art, `-desktop` the wide one.
     */
    imageMobile: z.string().optional(),
    /** Focal point for the cover crop, e.g. "center 52%". */
    imagePosition: z.string().optional(),
    /** Optional different image for the blog listing card. */
    cardImage: z.string().optional(),
    cardImageAlt: z.string().optional(),
    /** Decorative full-bleed image behind the article title. */
    heroImage: z.string().optional(),
    /**
     * Hold this article at the top of the blog, above newer ones. For a
     * notice that stays relevant past its publication date, such as a
     * public announcement with a deadline attached.
     */
    pinned: z.boolean().default(false),
    /**
     * Drop the cover picture from the top of the article. For a piece that
     * opens with its own artwork, such as a public notice, the cover would
     * only repeat it. `image` still feeds the share card and the listing.
     */
    hideCover: z.boolean().default(false),
    /** SEO overrides; fall back to title and excerpt when omitted. */
    seoTitle: z.string().optional(),
    metaDescription: z.string().optional(),
    /** Editorial series, e.g. "Duke Marine On the Water Guide". */
    series: z.string().optional(),
    seriesPart: z.number().optional(),
  }),
});

export const collections = { news };
