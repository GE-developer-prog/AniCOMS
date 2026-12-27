import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { PosterArt, SaveButton } from './AnimeCard.jsx';
import { useTrailer } from './TrailerModal.jsx';
import { animeTitle, classNames, formatLabel, scoreLabel, truncate } from '../utils/format.js';
import { isYouTubeTrailer } from '../services/youtube.js';

const ROTATE_MS = 7000;

/** Cinematic rotating hero fed by live trending anime with banner art. */
export default function HeroSection({ items }) {
  // Exact AniList trending order — never skip a title for lacking a
  // banner, or #1 trending disappears from the hero while the row
  // below shows it. Cover art is the backdrop fallback.
  const slides = useMemo(() => (items || []).slice(0, 6), [items]);

  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const contentRef = useRef(null);
  const { openTrailer } = useTrailer();
  const reducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  useEffect(() => {
    if (paused || reducedMotion || slides.length < 2) return undefined;
    const timer = setInterval(() => setIndex((i) => (i + 1) % slides.length), ROTATE_MS);
    return () => clearInterval(timer);
  }, [paused, reducedMotion, slides.length]);

  useEffect(() => {
    if (!contentRef.current || reducedMotion) return;
    const tween = gsap.fromTo(
      contentRef.current.children,
      { y: 26, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.75, stagger: 0.09, ease: 'power3.out' },
    );
    return () => tween.kill();
  }, [index, reducedMotion]);

  if (!slides.length) return null;
  const anime = slides[index % slides.length];
  const score = scoreLabel(anime.averageScore);
  const backdrop = anime.bannerImage || anime.coverImage?.extraLarge;

  return (
    <section
      className="relative isolate min-h-[560px] w-full overflow-hidden sm:min-h-[640px] lg:min-h-[92dvh]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      aria-label="Featured anime"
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
          {/* Only the visible slide + the next one load artwork — no lag */}
          {(slide.bannerImage || slide.coverImage?.extraLarge) &&
            (slideIndex === index || slideIndex === (index + 1) % slides.length) && (
            <img
              src={slide.bannerImage || slide.coverImage.extraLarge}
              alt=""
              loading={slideIndex === 0 ? 'eager' : 'lazy'}
              fetchPriority={slideIndex === 0 ? 'high' : 'auto'}
              className={classNames(
                'h-full w-full select-none object-cover object-[center_28%]',
                slideIndex === index && !reducedMotion && 'scale-105 transition-transform duration-[8000ms] ease-out',
              )}
            />
          )}
        </div>
      ))}
      {!backdrop && (
        <>
          <div className="absolute inset-0 bg-[radial-gradient(800px_420px_at_20%_10%,rgb(0_171_240/0.4),transparent),radial-gradient(900px_520px_at_85%_20%,rgb(109_40_217/0.55),transparent)]" />
          <div
            key={`poster-${anime.id}`}
            className="absolute right-[6%] top-1/2 hidden w-56 -translate-y-1/2 rotate-3 overflow-hidden rounded-[28px] opacity-90 shadow-glow-purple ring-1 ring-white/20 animate-fade-in lg:block xl:w-64"
            aria-hidden="true"
          >
            <div className="aspect-[2/3]">
              <PosterArt anime={anime} />
            </div>
          </div>
        </>
      )}
      {/* Netflix-style: artwork stays vivid on the right, shade only
          behind the text on the left and along the bottom edge. */}
      <div data-hero-shade className="absolute inset-0 bg-gradient-to-r from-ink/92 via-ink/45 to-transparent" />
      <div data-hero-fade className="absolute inset-0 bg-gradient-to-t from-ink via-transparent to-ink/25" />

      <div className="relative mx-auto flex min-h-[560px] w-full max-w-[1440px] flex-col justify-end px-4 pb-20 pt-32 sm:min-h-[640px] sm:px-6 lg:min-h-[92dvh] lg:px-10">
        <div ref={contentRef} key={anime.id} className="max-w-2xl">
          <p className="inline-flex items-center gap-2 rounded-full border border-brand-blue/40 bg-brand-blue/10 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.24em] text-brand-blue backdrop-blur-md">
            <i className="fa-solid fa-fire" aria-hidden="true" />
            #{index + 1} Trending now
          </p>
          <h1 className="mt-4 font-display text-[34px] font-bold leading-[1.04] drop-shadow-lg sm:text-5xl lg:text-[58px]">
            {animeTitle(anime)}
          </h1>
          <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-zinc-200">
            {score && (
              <span className="inline-flex items-center gap-1.5 font-bold text-amber-300">
                <i className="fa-solid fa-star" aria-hidden="true" /> {score}
                <span className="font-medium text-zinc-400">/ 10</span>
              </span>
            )}
            {anime.seasonYear && <span>{anime.seasonYear}</span>}
            <span className="rounded-md border border-white/25 px-1.5 py-0.5 text-[11px] font-bold uppercase tracking-wide">
              {formatLabel(anime.format)}
            </span>
            {anime.episodes ? <span>{anime.episodes} episodes</span> : null}
            {anime.popularity > 0 && (
              <span className="text-zinc-300">
                {anime.popularity >= 1000 ? `${(anime.popularity / 1000).toFixed(1)}K` : anime.popularity} watching
              </span>
            )}
          </div>
          {anime.genres?.length > 0 && (
            <div className="mt-3.5 flex flex-wrap gap-2">
              {anime.genres.map((genre) => (
                <Link
                  key={genre}
                  to={`/explore?genre=${encodeURIComponent(genre)}`}
                  className="rounded-full border border-white/25 bg-black/35 px-3.5 py-1.5 text-xs font-bold text-white backdrop-blur-md transition hover:border-brand-blue hover:text-brand-blue"
                >
                  {genre}
                </Link>
              ))}
            </div>
          )}
          {anime.description && (
            <p className="mt-4 line-clamp-3 max-w-xl text-[15px] leading-relaxed text-zinc-200/90">
              {truncate(anime.description, 260)}
            </p>
          )}
          <div className="mt-7 flex flex-wrap items-center gap-3">
            {isYouTubeTrailer(anime.trailer) && (
              <button
                type="button"
                onClick={() => openTrailer(anime)}
                className="bg-brand-gradient btn-shine inline-flex items-center gap-2.5 rounded-full px-6 py-3.5 text-sm font-bold text-white shadow-glow-blue transition hover:scale-[1.03] hover:brightness-110 active:scale-95"
              >
                <i className="fa-solid fa-play" aria-hidden="true" /> Watch trailer
              </button>
            )}
            <Link
              to={`/anime/${anime.id}`}
              className="glass inline-flex items-center gap-2.5 rounded-full px-6 py-3.5 text-sm font-bold transition hover:bg-white/15"
            >
              <i className="fa-solid fa-circle-info text-brand-blue" aria-hidden="true" /> View details
            </Link>
            <span className="inline-flex items-center gap-2">
              <SaveButton anime={anime} className="!h-12 !w-12 border border-white/20 text-base" />
              <span className="hidden text-sm font-semibold text-zinc-200 sm:block">My List</span>
            </span>
          </div>
        </div>

        {slides.length > 1 && (
          <div className="mt-9 flex max-w-xl items-center gap-2" aria-label="Hero progress">
            {slides.map((slide, slideIndex) => (
              <button
                key={`bar-${slide.id}`}
                type="button"
                aria-label={`Show ${animeTitle(slide)}`}
                onClick={() => setIndex(slideIndex)}
                className="group h-5 flex-1"
              >
                <span className="block h-1 overflow-hidden rounded-full bg-white/25 transition group-hover:bg-white/40">
                  {slideIndex === index && (
                    <span
                      key={`fill-${index}-${paused}`}
                      className="bg-brand-gradient block h-full rounded-full"
                      style={{
                        animation: paused || reducedMotion ? 'none' : `hero-progress ${ROTATE_MS}ms linear forwards`,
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
        {slides.length > 1 && (
          <div className="mt-4 flex items-end gap-2.5" role="tablist" aria-label="Featured anime selector">
            {slides.map((slide, slideIndex) => (
              <button
                key={slide.id}
                type="button"
                role="tab"
                aria-selected={slideIndex === index}
                aria-label={`Show ${animeTitle(slide)}`}
                title={animeTitle(slide)}
                onClick={() => setIndex(slideIndex)}
                className={classNames(
                  'relative overflow-hidden rounded-xl transition-all duration-500',
                  slideIndex === index
                    ? 'h-16 w-11 opacity-100 ring-2 ring-brand-blue shadow-glow-blue sm:h-[76px] sm:w-[52px]'
                    : 'h-12 w-8 opacity-55 ring-1 ring-white/25 hover:opacity-90 sm:h-14 sm:w-10',
                )}
              >
                <PosterArt anime={slide} />
                {slideIndex === index && (
                  <span className="bg-brand-gradient btn-shine absolute inset-x-0 bottom-0 h-1" aria-hidden="true" />
                )}
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
