import type { CSSProperties } from 'react';
import { collections, getCatalogue } from '../content/catalogue';
import { FlavourCard } from './FlavourCard';
import { Reveal } from './ui';

/**
 * The full menu (flavours, gallon, wine bottles, gift packs) as add-to-basket
 * cards, grouped by collection. Used on Find Your Flavour and on the Order page.
 */
export function MenuCollections({ level = 2 }: { level?: 2 | 3 }) {
  const catalogue = getCatalogue();
  const Heading = level === 2 ? 'h2' : 'h3';
  return (
    <>
      {collections.map((c) => {
        const items = catalogue.filter((p) => c.includes.includes(p.seasonalCollection));
        if (!items.length) return null;
        return (
          <section key={c.id} className="collection" aria-labelledby={`col-${c.id}`}>
            <Reveal className="collection__head">
              <Heading id={`col-${c.id}`} className="display-m">
                {c.title}
              </Heading>
              <p>{c.intro}</p>
            </Reveal>
            <div className={`flavour-grid ${items.length === 1 ? 'flavour-grid--single' : ''}`} style={{ '--cols': Math.min(items.length, 4) } as CSSProperties}>
              {items.map((p, i) => (
                <Reveal key={p.id} delay={i * 90} id={p.slug} className="flavour-grid__item">
                  <FlavourCard product={p} />
                </Reveal>
              ))}
            </div>
          </section>
        );
      })}
    </>
  );
}
