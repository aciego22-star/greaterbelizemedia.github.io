import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { heroIntervalMs, heroSlides } from '../content/hero';
import { asset } from '../lib/whatsapp';
import { t } from '../i18n/lang';

function SlidePicture({ s, i, alt, className }: { s: (typeof heroSlides)[number]; i: number; alt: string; className?: string }) {
  return (
    <picture className={className} aria-hidden={className ? true : undefined}>
      <source
        media="(max-width: 767px)"
        type="image/webp"
        srcSet={`${asset(`${s.mobile}-540.webp`)} 540w, ${asset(`${s.mobile}-720.webp`)} 720w, ${asset(`${s.mobile}.webp`)} 941w`}
        sizes="100vw"
      />
      <source media="(max-width: 767px)" srcSet={asset(`${s.mobile}.jpg`)} />
      <source
        type="image/webp"
        srcSet={`${asset(`${s.desktop}-960.webp`)} 960w, ${asset(`${s.desktop}-1280.webp`)} 1280w, ${asset(`${s.desktop}.webp`)} 1672w`}
        sizes="100vw"
      />
      <img
        src={asset(`${s.desktop}.jpg`)}
        width={1672}
        height={941}
        alt={alt}
        decoding="async"
        loading={i === 0 ? 'eager' : 'lazy'}
        {...(i === 0 && !className ? { fetchpriority: 'high' } : {})}
      />
    </picture>
  );
}

function Slide({ i, active, show }: { i: number; active: boolean; show: boolean }) {
  const s = heroSlides[i];
  return (
    <div
      className={`hero-slides__slide ${active ? 'is-active' : ''} ${s.fit === 'contain' ? 'hero-slides__slide--contain' : ''} ${s.still ? 'hero-slides__slide--still' : ''} ${s.blurFill ? 'hero-slides__slide--blurfill' : ''}`}
      style={
        s.backdrop || s.mobilePosition
          ? ({
              ...(s.backdrop && { '--slide-bg-desktop': s.backdrop.desktop, '--slide-bg-mobile': s.backdrop.mobile }),
              ...(s.mobilePosition && { '--slide-pos-mobile': s.mobilePosition }),
            } as CSSProperties)
          : undefined
      }
      role="group"
      aria-roledescription={t('slide', 'diapositiva')}
      aria-label={`${i + 1} ${t('of', 'de')} ${heroSlides.length}`}
      aria-hidden={!active}
    >
      {show && (
        <>
          {/* Computers: a soft blurred copy of the same image fills any side margins
              (same file, so nothing extra downloads). Hidden on phones. */}
          <SlidePicture s={s} i={i} className="hero-slides__backdrop" alt="" />
          {s.href ? (
            <Link to={s.href} className="hero-slides__link" aria-label={s.linkLabel} tabIndex={active ? 0 : -1}>
              <SlidePicture s={s} i={i} alt={s.alt} />
            </Link>
          ) : (
            <SlidePicture s={s} i={i} alt={s.alt} />
          )}
        </>
      )}
    </div>
  );
}

/**
 * Full-bleed homepage slideshow. Rotates every 6 seconds and loops. It pauses with
 * its pause button, while a keyboard user is inside it, and when the tab is hidden,
 * and starts paused for visitors who ask for reduced motion. (It keeps rotating
 * under the mouse pointer, so a resting pointer never stops it.)
 *
 * Loading: only the first slide is in the pre-rendered HTML. The second loads once
 * the page has finished loading; after that each next slide loads as soon as the
 * current one appears. The slideshow never moves to a slide whose image has not
 * arrived yet, so there is never a blank frame.
 */
export function HeroSlideshow() {
  const n = heroSlides.length;
  const [current, setCurrent] = useState(0);
  const [loaded, setLoaded] = useState<Set<number>>(() => new Set([0]));
  const [paused, setPaused] = useState(false);
  const [keyboardInside, setKeyboardInside] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [pageLoaded, setPageLoaded] = useState(false);
  const root = useRef<HTMLElement>(null);

  const ensureLoaded = useCallback(
    (i: number) =>
      setLoaded((prev) => {
        if (prev.has(i)) return prev;
        const next = new Set(prev);
        next.add(i);
        return next;
      }),
    [],
  );

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) setPaused(true);
    const onVis = () => setHidden(document.hidden);
    document.addEventListener('visibilitychange', onVis);
    const onLoad = () => setPageLoaded(true);
    if (document.readyState === 'complete') onLoad();
    else window.addEventListener('load', onLoad, { once: true });
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('load', onLoad);
    };
  }, []);

  // Fetch the next slide's image early (after the page has loaded, so the first
  // image the visitor sees is never slowed down).
  useEffect(() => {
    if (pageLoaded && n > 1) ensureLoaded((current + 1) % n);
  }, [current, pageLoaded, n, ensureLoaded]);

  const go = useCallback(
    (i: number) => {
      const target = ((i % n) + n) % n;
      ensureLoaded(target);
      setCurrent(target);
    },
    [n, ensureLoaded],
  );

  useEffect(() => {
    if (paused || keyboardInside || hidden || n < 2) return;
    let cancelled = false;
    let stopWaiting = () => {};
    const timer = window.setTimeout(() => {
      const nextIndex = (current + 1) % n;
      const img = root.current
        ?.querySelectorAll<HTMLElement>('.hero-slides__slide')
        [nextIndex]?.querySelector<HTMLImageElement>('picture:not(.hero-slides__backdrop) img');
      if (!img || (img.complete && img.naturalWidth > 0)) {
        go(nextIndex);
        return;
      }
      // Not arrived yet: move on as soon as it has (or after 10 s at the latest).
      const proceed = () => {
        if (!cancelled) go(nextIndex);
      };
      img.addEventListener('load', proceed, { once: true });
      img.addEventListener('error', proceed, { once: true });
      const fallback = window.setTimeout(proceed, 10000);
      stopWaiting = () => {
        img.removeEventListener('load', proceed);
        img.removeEventListener('error', proceed);
        window.clearTimeout(fallback);
      };
    }, heroIntervalMs);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      stopWaiting();
    };
  }, [current, paused, keyboardInside, hidden, go, n]);

  if (!n) return null;
  return (
    <section
      ref={root}
      className="hero-slides"
      aria-roledescription={t('carousel', 'carrusel')}
      aria-label={t('Cojac’s holiday photos', 'Fotos navideñas de Cojac’s')}
      onFocus={(e) => {
        // Pause for keyboard users only; a mouse click on a dot should not stop it.
        if ((e.target as HTMLElement).matches(':focus-visible')) setKeyboardInside(true);
      }}
      onBlur={(e) => {
        if (!root.current?.contains(e.relatedTarget as Node)) setKeyboardInside(false);
      }}
    >
      <div className="hero-slides__track" aria-live={paused ? 'polite' : 'off'}>
        {heroSlides.map((s, i) => (
          <Slide key={s.id} i={i} active={i === current} show={loaded.has(i) || i === current} />
        ))}
      </div>
      {n > 1 && (
        <div className="hero-slides__controls">
          <button
            type="button"
            className="hero-slides__pause"
            onClick={() => setPaused((p) => !p)}
            aria-label={paused ? t('Play slideshow', 'Reproducir presentación') : t('Pause slideshow', 'Pausar presentación')}
          >
            {paused ? (
              <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M7 4.5v15l13-7.5-13-7.5Z" fill="currentColor" />
              </svg>
            ) : (
              <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M6 4h4v16H6zM14 4h4v16h-4z" fill="currentColor" />
              </svg>
            )}
          </button>
          <div className="hero-slides__dots">
            {heroSlides.map((s, i) => (
              <button
                key={s.id}
                type="button"
                className={`hero-slides__dot ${i === current ? 'is-active' : ''}`}
                aria-label={t(`Show photo ${i + 1} of ${n}`, `Mostrar foto ${i + 1} de ${n}`)}
                aria-current={i === current}
                onClick={() => go(i)}
              >
                <span />
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
