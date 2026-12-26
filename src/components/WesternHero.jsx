import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { classNames } from '../utils/format.js';
import { isAiringNow, westernShowPath } from '../services/tvmaze.js';

const ROTATE_MS = 7000;

/** Western hero slider — DC, Marvel and western hits get their own stage. */
export default function WesternHero({ items }) {
  const slides = [...(items || [])].filter((show) => show.image)
    .sort((a, b) => Number(isAiringNow(b)) - Number(isAiringNow(a)) || (b.weight || 0) - (a.weight || 0))
    .slice(0, 6);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const reducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  useEffect(() => {
    if (paused || reducedMotion || slides.length < 2) return undefined;
    const timer = setInterval(() => setIndex((i) => (i + 1) % slides.length), ROTATE_MS);
    return () => clearInterval(timer);
  }, [paused, reducedMotion, slides.length]);

  if (!slides.length) return null;
  const show = slides[index % slides.length];

  return (
    <section
      className="ring-gradient relative isolate overflow-hidden rounded-[32px] shadow-glow-purple"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      aria-label="Featured western animation"
      data-dark-surface
    >
      {slides.map((slide, slideIndex) => (
        <div
          key={slide.id}
          aria-hidden={slideIndex !== index}
          className={classNames(
            'absolute inset-0 transition-opacity duration-[1200ms]',
            slideIndex === index ? 'opacity-100' : 'opacity-0',
          )}
        >
          {(slideIndex === index || slideIndex === (index + 1) % slides.length) && (
            <img
              src={slide.image}
              alt=""
              loading={slideIndex === 0 ? 'eager' : 'lazy'}
              className={classNames(
                'h-full w-full scale-110 select-none object-cover object-[center_22%] ',
                slideIndex === index && !reducedMotion &&
                  'transition-transform duration-[8000ms] ease-out',
              )}
            />
          )}
        </div>
      ))}
      <div className="absolute inset-0 bg-gradient-to-r from-ink/70 via-ink/20 to-transparent" />
      <div className="absolute inset-0 bg-gradient-to-t from-ink/75 via-transparent to-transparent" />
      <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-brand-purple/30 blur-3xl" aria-hidden="true" />
      <div className="pointer-events-none absolute -bottom-32 left-1/3 h-64 w-64 rounded-full bg-brand-blue/20 blur-3xl" aria-hidden="true" />

      <div className="relative flex min-h-[430px] flex-col justify-end p-6 sm:min-h-[480px] sm:p-9">
        <div key={show.id} className="max-w-2xl">
          <p className="inline-flex items-center gap-2 rounded-full border border-brand-purple/50 bg-brand-purple/15 px-3 py-1.5 text-[11px] font-black uppercase tracking-[0.24em] text-brand-purple backdrop-blur-md">
            <i className="fa-solid fa-mask" aria-hidden="true" />
            #{index + 1} Western spotlight
          </p>
          <div className="mt-5 flex items-end gap-5">
            <img
              src={show.image}
              alt={`${show.title} poster`}
              className="hidden w-28 shrink-0 -rotate-2 rounded-2xl object-cover shadow-glow-purple ring-2 ring-white/25 transition duration-500 hover:rotate-0 hover:scale-105 sm:block lg:w-32"
            />
            <div className="min-w-0">
              <h2 className="font-display text-3xl font-black leading-[1.05] text-white drop-shadow-lg sm:text-5xl">
                {show.title}
              </h2>
              <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm text-zinc-200">
                {show.rating && (
                  <span className="font-black text-amber-300">
                    <i className="fa-solid fa-star mr-1" aria-hidden="true" />
                    {show.rating.toFixed(1)} <span className="font-medium text-zinc-400">/ 10</span>
                  </span>
                )}
                {show.year && <span>{show.year}</span>}
                <span>{show.status === 'Movie' ? 'Movie' : isAiringNow(show) ? 'Airing now' : show.status === 'In Development' || (show.nextEpisodeAirdate && (new Date(show.nextEpisodeAirdate) - new Date()) / 86400000 > 21) ? 'Coming soon' : 'Not airing'}</span>
                {show.network && <span>{show.network}</span>}
              </p>
              {show.genres?.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {show.genres.map((genre) => (
                    <span
                      key={genre}
                      className="rounded-full border border-white/25 bg-black/35 px-3 py-1 text-xs font-bold text-white backdrop-blur-md"
                    >
                      {genre}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
          {show.summary && (
            <p className="mt-4 line-clamp-2 max-w-xl text-[15px] leading-relaxed text-zinc-200/90">
              {show.summary}
            </p>
          )}
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              to={westernShowPath(show)}
              className="bg-brand-gradient btn-shine inline-flex items-center gap-2.5 rounded-full px-6 py-3.5 text-sm font-bold text-white shadow-glow-purple transition hover:scale-[1.03] hover:brightness-110 active:scale-95"
            >
              Explore title <i className="fa-solid fa-arrow-right" aria-hidden="true" />
            </Link>
            <Link
              to="/cast"
              className="glass inline-flex items-center gap-2.5 rounded-full px-6 py-3.5 text-sm font-bold text-white transition hover:bg-white/15"
            >
              <i className="fa-solid fa-users text-brand-blue" aria-hidden="true" /> Cast
            </Link>
          </div>
        </div>

        {slides.length > 1 && (
          <div className="absolute bottom-9 right-9 hidden gap-2.5 lg:flex" aria-label="Western hero titles">
            {slides.map((slide, slideIndex) => (
              <button
                key={`thumb-${slide.id}`}
                type="button"
                aria-label={`Show ${slide.title}`}
                onClick={() => setIndex(slideIndex)}
                className={classNames(
                  'overflow-hidden rounded-xl ring-2 transition duration-300 hover:-translate-y-1',
                  slideIndex === index
                    ? 'ring-brand-blue shadow-glow-blue'
                    : 'opacity-60 ring-white/15 hover:opacity-100',
                )}
              >
                <img src={slide.image} alt="" loading="lazy" className="h-20 w-14 object-cover" />
              </button>
            ))}
          </div>
        )}

        {slides.length > 1 && (
          <div className="mt-8 flex max-w-xl items-center gap-2" aria-label="Western hero progress">
            {slides.map((slide, slideIndex) => (
              <button
                key={`bar-${slide.id}`}
                type="button"
                aria-label={`Show ${slide.title}`}
                onClick={() => setIndex(slideIndex)}
                className="group h-5 flex-1"
              >
                <span className="block h-1 overflow-hidden rounded-full bg-white/25 transition group-hover:bg-white/40">
                  {slideIndex === index && (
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
                  {slideIndex < index && <span className="block h-full w-full bg-white/60" />}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
