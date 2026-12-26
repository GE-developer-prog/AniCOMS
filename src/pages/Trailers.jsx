import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { SearchBar } from '../components/SearchAndFilters.jsx';
import { EmptyState, ErrorState, SectionHeading } from '../components/States.jsx';
import PageHero from '../components/PageHero.jsx';
import WesternHero from '../components/WesternHero.jsx';
import { useTrailer } from '../components/TrailerModal.jsx';
import { fetchTrailerSections, searchTrailers } from '../services/anilist.js';
import { fetchWesternSections, fetchWesternTrailer, westernShowPath } from '../services/tvmaze.js';
import { fallbackAnime } from '../data/fallbackAnime.js';
import { youtubeThumbnailUrl } from '../services/youtube.js';
import { animeTitle, scoreLabel } from '../utils/format.js';
import { useOnline, useToast } from '../context/AppProviders.jsx';
import { useReveal } from '../hooks/useReveal.js';
import useAutoRefresh from '../hooks/useAutoRefresh.js';

function TrailerCard({ anime }) {
  const { openTrailer } = useTrailer();
  const thumbnail =
    anime.bannerImage || anime.trailer.thumbnail || youtubeThumbnailUrl(anime.trailer.id);
  const score = scoreLabel(anime.averageScore);
  return (
    <article
      data-reveal
      className="group overflow-hidden rounded-3xl bg-card ring-1 ring-white/[0.06] transition duration-500 hover:-translate-y-1.5 hover:shadow-glow-purple hover:ring-brand-purple/50"
    >
      <button
        type="button"
        onClick={() => openTrailer(anime)}
        className="relative block aspect-video w-full overflow-hidden text-left"
        aria-label={`Play the official trailer for ${animeTitle(anime)}`}
      >
        {thumbnail ? (
          <img
            src={thumbnail}
            alt={`${animeTitle(anime)} trailer thumbnail`}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover transition duration-700 group-hover:scale-108"
          />
        ) : (
          <span className="grid h-full w-full place-items-center bg-ink-2">
            <img src="/images/illustrations/missing-trailer.svg" alt="" className="h-24" loading="lazy" />
          </span>
        )}
        <span className="absolute inset-0 bg-gradient-to-t from-ink/85 via-transparent to-ink/20" />
        <span className="bg-brand-gradient btn-shine absolute left-1/2 top-1/2 grid h-14 w-14 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full text-white shadow-glow-purple transition duration-300 group-hover:scale-110">
          <i className="fa-solid fa-play ml-0.5" aria-hidden="true" />
        </span>
        <span className="glass absolute bottom-3 left-3 rounded-full px-2.5 py-1 text-[11px] font-bold">
          <i className="fa-brands fa-youtube mr-1 text-rose-400" aria-hidden="true" />
          Official trailer
        </span>
        {score && (
          <span className="glass absolute bottom-3 right-3 rounded-full px-2.5 py-1 text-[11px] font-bold">
            <i className="fa-solid fa-star mr-1 text-amber-300" aria-hidden="true" />
            {score}
          </span>
        )}
      </button>
      <div className="p-4">
        <Link to={`/anime/${anime.id}`} className="block">
          <h3 className="line-clamp-1 font-display text-[15px] font-bold transition hover:text-brand-blue">
            {animeTitle(anime)}
          </h3>
        </Link>
        <p className="mt-1 text-xs text-muted">
          {[anime.seasonYear, anime.genres?.slice(0, 2).join(' · ')].filter(Boolean).join(' · ')}
        </p>
      </div>
    </article>
  );
}

function TrailerSection({ title, description, items }) {
  if (!items?.length) return null;
  return (
    <section className="mt-12">
      <SectionHeading title={title} description={description} />
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {items.slice(0, 8).map((anime) => (
          <TrailerCard key={anime.id} anime={anime} />
        ))}
      </div>
    </section>
  );
}

function WesternTrailerCard({ show }) {
  const { openTrailer } = useTrailer();
  const toast = useToast();
  const [loading, setLoading] = useState(false);
  const play = async () => {
    setLoading(true);
    const key = await fetchWesternTrailer(show).catch(() => null);
    setLoading(false);
    if (key) {
      openTrailer({ title: { english: show.title }, trailer: { id: key, site: 'youtube' } });
    } else if (show.previewUrl) {
      window.open(show.previewUrl, '_blank', 'noopener,noreferrer');
    } else {
      toast.info('No in-app trailer found', 'Opening a YouTube search for the official trailer.');
      window.open(
        `https://www.youtube.com/results?search_query=${encodeURIComponent(`${show.title} official trailer`)}`,
        '_blank',
        'noopener,noreferrer',
      );
    }
  };
  return (
    <article
      data-reveal
      className="group overflow-hidden rounded-3xl bg-card ring-1 ring-white/[0.06] transition duration-500 hover:-translate-y-1.5 hover:shadow-glow-purple hover:ring-brand-purple/50"
    >
      <button
        type="button"
        onClick={play}
        disabled={loading}
        className="relative block aspect-video w-full overflow-hidden text-left disabled:opacity-70"
        aria-label={`Play the official trailer for ${show.title}`}
      >
        {show.image ? (
          <img src={show.image} alt={`${show.title} poster`} loading="lazy" decoding="async" className="h-full w-full object-cover object-[center_22%] transition duration-700 group-hover:scale-108" />
        ) : (
          <span className="grid h-full w-full place-items-center bg-ink-2">
            <img src="/images/illustrations/missing-trailer.svg" alt="" className="h-24" loading="lazy" />
          </span>
        )}
        <span className="absolute inset-0 bg-gradient-to-t from-ink/85 via-transparent to-ink/20" />
        <span className="bg-brand-gradient btn-shine absolute left-1/2 top-1/2 grid h-14 w-14 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full text-white shadow-glow-purple transition duration-300 group-hover:scale-110">
          <i className={loading ? 'fa-solid fa-circle-notch animate-spin' : 'fa-solid fa-play ml-0.5'} aria-hidden="true" />
        </span>
        <span className="glass absolute bottom-3 left-3 rounded-full px-2.5 py-1 text-[11px] font-bold">
          <i className="fa-brands fa-youtube mr-1 text-rose-400" aria-hidden="true" />
          {loading ? 'Finding trailer…' : 'Official trailer'}
        </span>
        {show.rating && (
          <span className="glass absolute bottom-3 right-3 rounded-full px-2.5 py-1 text-[11px] font-bold">
            <i className="fa-solid fa-star mr-1 text-amber-300" aria-hidden="true" />
            {show.rating.toFixed(1)}
          </span>
        )}
      </button>
      <div className="p-4">
        <Link to={westernShowPath(show)} className="block">
          <h3 className="line-clamp-1 font-display text-[15px] font-bold transition hover:text-brand-blue">{show.title}</h3>
        </Link>
        <p className="mt-1 text-xs text-muted">
          {[show.year, show.status === 'Movie' ? 'Movie' : null, show.genres?.slice(0, 2).join(' · ')].filter(Boolean).join(' · ')}
        </p>
      </div>
    </article>
  );
}

function WesternTrailerSection({ title, description, items }) {
  if (!items?.length) return null;
  return (
    <section className="mt-12">
      <SectionHeading title={title} description={description} />
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {items.slice(0, 8).map((show) => (
          <WesternTrailerCard key={show.id} show={show} />
        ))}
      </div>
    </section>
  );
}

function TrailerSkeleton() {
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" aria-label="Loading trailers">
      {Array.from({ length: 8 }).map((_, i) => (
        <div key={i}>
          <div className="skeleton-surface aspect-video rounded-3xl" />
          <div className="skeleton-surface mt-3 h-4 w-3/4 rounded-full" />
          <div className="skeleton-surface mt-2 h-3 w-2/5 rounded-full" />
        </div>
      ))}
    </div>
  );
}

export default function Trailers() {
  const [search, setSearch] = useState('');
  const [sections, setSections] = useState(null);
  const [western, setWestern] = useState(null);
  const [results, setResults] = useState(null);
  const [status, setStatus] = useState('loading');
  const { isOnline } = useOnline();
  const toast = useToast();

  const load = useCallback(async () => {
    setStatus('loading');
    try {
      setSections(await fetchTrailerSections());
      setStatus('ready');
    } catch (error) {
      // Built-in catalogue has verified official trailer IDs, so the page
      // still works (playback itself needs YouTube).
      const withTrailers = fallbackAnime.filter((anime) => anime.trailer?.id);
      setSections({
        upcoming: withTrailers.slice(4, 12),
        trending: withTrailers.slice(0, 8),
        airing: [...withTrailers].reverse().slice(0, 8),
      });
      setStatus('ready');
      toast.warning(
        error.offline ? 'You are offline' : 'Live data unavailable',
        'Showing built-in official trailers. Playback needs an internet connection.',
      );
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const loadWestern = useCallback(async () => {
    try {
      setWestern(await fetchWesternSections());
    } catch {
      // Keep the last good western trailer sections on screen.
    }
  }, []);

  useEffect(() => {
    loadWestern();
  }, [loadWestern]);

  useAutoRefresh(loadWestern);

  // New official trailers appear automatically when AniList adds them.
  useAutoRefresh(load);

  useEffect(() => {
    if (!search.trim()) {
      setResults(null);
      return undefined;
    }
    const timer = setTimeout(async () => {
      setStatus('searching');
      try {
        setResults(await searchTrailers(search));
        setStatus('ready');
      } catch {
        setResults([]);
        setStatus('ready');
        toast.error('Trailer search failed', 'Check your connection and try again.');
      }
    }, 450);
    return () => clearTimeout(timer);
  }, [search, toast]);

  useReveal([status, results]);

  return (
    <main className="bg-grid-glow mx-auto w-full max-w-[1440px] px-4 pb-16 pt-28 sm:px-6 lg:px-10">
      <SectionHeading
        eyebrow="Press play"
        title="Trailers"
        description="Official trailers for upcoming, trending and airing anime — plus western, DC and Marvel animation from the 3 partner APIs. Nothing autoplays with sound — you press play."
      />
      {sections?.trending?.length > 0 && !search && (
        <div className="mb-7">
          <PageHero
            label="Trending trailers"
            slides={sections.trending.slice(0, 5).map((item, i) => ({
              id: item.id,
              image: item.bannerImage || item.coverImage?.extraLarge,
              eyebrow: `#${i + 1} Trending trailer`,
              title: animeTitle(item),
              meta: item.averageScore ? `★ ${(item.averageScore / 10).toFixed(1)} / 10 · ${(item.genres || []).join(' · ')}` : (item.genres || []).join(' · '),
              description: 'Official trailer inside — tap Explore, then Watch trailer. No autoplay with sound.',
              href: `/anime/${item.id}`,
              cta: 'Watch trailer',
            }))}
          />
        </div>
      )}
      <SearchBar
        value={search}
        onChange={setSearch}
        placeholder="Search trailers by anime title…"
        label="Search trailers"
      />

      <div className="mt-8">
        {(status === 'loading' || status === 'searching') && <TrailerSkeleton />}
        {status === 'error' && (
          <ErrorState
            title={isOnline ? 'Trailers could not load' : 'You are offline'}
            message="Trailers stream from official YouTube uploads, so they need an internet connection."
            onRetry={load}
          />
        )}
        {status === 'ready' && results !== null && (
          results.length ? (
            <TrailerSection
              title={`Trailers for “${search}”`}
              description={`${results.length} official trailer${results.length === 1 ? '' : 's'} found`}
              items={results}
            />
          ) : (
            <EmptyState
              illustration="/images/illustrations/missing-trailer.svg"
              title="No trailer found"
              message={`No official YouTube trailer is listed for “${search}” yet. Try another title.`}
              actionLabel="Clear search"
              onAction={() => setSearch('')}
            />
          )
        )}
        {status === 'ready' && results === null && sections && (
          <>
            <TrailerSection title="Upcoming Anime Trailers" description="AniList not-yet-released anime with official trailers — get hyped for what is coming" items={sections.upcoming} />
            <TrailerSection title="Trending Anime Trailers" description="What everyone is watching right now on AniList" items={sections.trending} />
            <TrailerSection title="Airing Anime Trailers" description="Currently releasing anime with a dated next episode" items={sections.airing} />
            {western && (
              <>
                <section className="mt-16" aria-label="Western animation trailer spotlight">
                  <SectionHeading
                    eyebrow="Western spotlight"
                    title="DC, Marvel & Western Trailers"
                    description="Western animation gets its own hero stage — trending across TVmaze, iTunes and TMDB, airing shows first"
                  />
                  <div className="mt-6">
                    <WesternHero items={western.heroTrending?.length ? western.heroTrending : western.trending} />
                  </div>
                </section>
                <WesternTrailerSection
                  title="Trending Western Trailers"
                  description="Trending across the 3 partner APIs — DC, Marvel and other western animation, airing shows first"
                  items={western.heroTrending?.length ? western.heroTrending : western.trending}
                />
                <WesternTrailerSection
                  title="Upcoming Western Trailers"
                  description="Announced DC, Marvel and western animation plus upcoming animated movies from TVmaze, iTunes and TMDB"
                  items={[...new Map([...(western.dcComingSoon || []), ...(western.marvelComingSoon || []), ...(western.comingSoon || []), ...(western.moviesComingSoon || [])].map((s) => [s.id, s])).values()]}
                />
                <WesternTrailerSection
                  title="Airing Western Trailers"
                  description="Only shows with a real next episode dated within 21 days"
                  items={western.airing}
                />
              </>
            )}
          </>
        )}
      </div>
    </main>
  );
}
