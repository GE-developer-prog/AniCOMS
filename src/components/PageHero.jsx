import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { classNames } from '../utils/format.js';

const ROTATE_MS = 7000;

/**
 * Shared peak hero slider for Top Rated / News.
 * slides: { id, image, eyebrow, title, meta, description, href, cta, external }
 */
export default function PageHero({ slides, label }) {
  const items = (slides || []).filter((slide) => slide.image).slice(0, 6);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const reducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  useEffect(() => {
    if (paused || reducedMotion || items.length < 2) return undefined;
    const timer = setInterval(() => setIndex((i) => (i + 1) % items.length), ROTATE_MS);
    return () => clearInterval(timer);
  }, [paused, reducedMotion, items.length]);

  if (!items.length) return null;
  const slide = items[index % items.length];

  return (
    <section
      className="relative isolate overflow-hidden rounded-[32px] ring-1 ring-white/[0.08]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      aria-label={label}
      data-dark-surface
    >
      {items.map((item, itemIndex) => (
        <div
          key={item.id}
          aria-hidden={itemIndex !== index}
          className={classNames(
            'absolute inset-0 transition-opacity duration-[1200ms]',
            itemIndex === index ? 'opacity-100' : 'opacity-0',
          )}
        >
          {(itemIndex === index || itemIndex === (index + 1) % items.length) && (
            <img
              src={item.image}
              alt=""
              loading={itemIndex === 0 ? 'eager' : 'lazy'}
              className="h-full w-full scale-105 select-none object-cover object-[center_20%]"
            />
          )}
        </div>
      ))}
      <div className="absolute inset-0 bg-gradient-to-r from-ink/80 via-ink/30 to-transparent" />
      <div className="absolute inset-0 bg-gradient-to-t from-ink/85 via-transparent to-transparent" />

      <div className="relative flex min-h-[400px] flex-col justify-end p-6 sm:min-h-[460px] sm:p-9">
        <div key={slide.id} className="max-w-2xl">
          <p className="inline-flex items-center gap-2 rounded-full border border-brand-blue/50 bg-brand-blue/15 px-3 py-1.5 text-[11px] font-black uppercase tracking-[0.24em] text-brand-blue backdrop-blur-md">
            {slide.eyebrow}
          </p>
          <h2 className="mt-4 font-display text-3xl font-black leading-[1.08] text-white drop-shadow-lg sm:text-5xl">
            {slide.title}
          </h2>
          {slide.meta && <p className="mt-3 text-sm font-semibold text-zinc-200">{slide.meta}</p>}
          {slide.description && (
            <p className="mt-3 line-clamp-2 max-w-xl text-[15px] leading-relaxed text-zinc-200/90">
              {slide.description}
            </p>
          )}
          {slide.href && (
            <div className="mt-6">
              {slide.external ? (
                <a
                  href={slide.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bg-brand-gradient btn-shine inline-flex items-center gap-2.5 rounded-full px-6 py-3.5 text-sm font-bold text-white shadow-glow-purple transition hover:scale-[1.03] hover:brightness-110 active:scale-95"
                >
                  {slide.cta || 'Open'} <i className="fa-solid fa-arrow-right" aria-hidden="true" />
                </a>
              ) : (
                <Link
                  to={slide.href}
                  className="bg-brand-gradient btn-shine inline-flex items-center gap-2.5 rounded-full px-6 py-3.5 text-sm font-bold text-white shadow-glow-purple transition hover:scale-[1.03] hover:brightness-110 active:scale-95"
                >
                  {slide.cta || 'Explore title'} <i className="fa-solid fa-arrow-right" aria-hidden="true" />
                </Link>
              )}
            </div>
          )}
        </div>

        {items.length > 1 && (
          <div className="mt-8 flex max-w-xl items-center gap-2" aria-label={`${label} progress`}>
            {items.map((item, itemIndex) => (
              <button
                key={`bar-${item.id}`}
                type="button"
                aria-label={`Show ${item.title}`}
                onClick={() => setIndex(itemIndex)}
                className="group h-5 flex-1"
              >
                <span className="block h-1 overflow-hidden rounded-full bg-white/25 transition group-hover:bg-white/40">
                  {itemIndex === index && (
                    <span
                      key={`fill-${index}-${paused}`}
                      className="bg-brand-gradient block h-full rounded-full"
                      style={{
                        animation:
                          paused || reducedMotion
                            ? 'none'
                            : `hero-progress ${ROTATE_MS}ms linear forwards`,
                        width: paused || reducedMotion ? '100%' : undefined,
                      }}
                    />
                  )}
                  {itemIndex < index && <span className="block h-full w-full bg-white/60" />}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
