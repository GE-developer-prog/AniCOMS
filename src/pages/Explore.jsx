import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import AnimeCard from '../components/AnimeCard.jsx';
import { FilterPanel, SearchBar } from '../components/SearchAndFilters.jsx';
import { EmptyState, ErrorState, SectionHeading, SkeletonGrid } from '../components/States.jsx';
import { fetchExplore, searchAnime, searchManga, mangaKindLabel } from '../services/anilist.js';
import { Link } from 'react-router-dom';
import { animeTitle } from '../utils/format.js';
import { fallbackAnime } from '../data/fallbackAnime.js';
import { useOnline, useToast } from '../context/AppProviders.jsx';
import { useReveal } from '../hooks/useReveal.js';
import WesternCard from '../components/WesternCard.jsx';
import { fetchWesternSections, isAiringNow, searchWestern, westernShowPath } from '../services/tvmaze.js';
import { classNames } from '../utils/format.js';

const DEFAULT_FILTERS = { genre: '', format: '', year: '', season: '', sort: 'popularity' };

export default function Explore() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState(params.get('q') || '');
  const [filters, setFilters] = useState({
    ...DEFAULT_FILTERS,
    genre: params.get('genre') || '',
  });
  const [items, setItems] = useState([]);
  const [pageInfo, setPageInfo] = useState(null);
  const [status, setStatus] = useState('loading'); // loading | ready | error | offline
  const [loadingMore, setLoadingMore] = useState(false);
  const [media, setMedia] = useState(params.get('media') || 'all'); // all | anime | western
  const [western, setWestern] = useState([]);
  const [westernStatus, setWesternStatus] = useState('idle');
  const [selectedWestern, setSelectedWestern] = useState(null);
  const [westernGenre, setWesternGenre] = useState('');
  const [westernStatusFilter, setWesternStatusFilter] = useState('all');
  const [westernYear, setWesternYear] = useState('any');
  const [westernSort, setWesternSort] = useState('popular');
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const searchRef = useRef(null);
  const requestRef = useRef(0);
  const { isOnline } = useOnline();
  const toast = useToast();

  useEffect(() => {
    if (params.get('focus') === 'search') {
      const timer = setTimeout(() => searchRef.current?.focus(), 350);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [params]);

  const load = useCallback(
    async (pageNumber = 1, append = false) => {
      const requestId = ++requestRef.current;
      if (append) setLoadingMore(true);
      else setStatus('loading');
      try {
        const { items: results, pageInfo: info } = await fetchExplore({
          search,
          ...filters,
          page: pageNumber,
        });
        if (requestRef.current !== requestId) return;
        setItems((current) => (append ? [...current, ...results] : results));
        setPageInfo(info);
        setStatus('ready');
      } catch (error) {
        if (requestRef.current !== requestId) return;
        if (!append && !search && !filters.genre && !filters.format) {
          // Offline preview so Explore is never an empty dead end.
          setItems(fallbackAnime);
          setPageInfo(null);
          setStatus('offline');
        } else {
          setStatus('error');
          toast.error(
            error.offline ? 'You are offline' : 'Search failed',
            error.offline
              ? 'Live search needs a connection. Your saved list still works offline.'
              : 'AniList could not be reached. Please try again.',
          );
        }
      } finally {
        setLoadingMore(false);
      }
    },
    [search, filters, toast],
  );

  // Debounce typing, react instantly to filter changes.
  useEffect(() => {
    const timer = setTimeout(() => load(1), search ? 450 : 0);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, filters]);

  useEffect(() => {
    if (isOnline && status === 'offline') load(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOnline]);

  useEffect(() => {
    const next = {};
    if (search) next.q = search;
    if (filters.genre) next.genre = filters.genre;
    setParams(next, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, filters.genre]);

  // Western animation (TVmaze) for the All / Western filter views.
  useEffect(() => {
    if (media === 'anime') return undefined;
    let alive = true;
    setWesternStatus('loading');
    const query = search.trim();
    const request = query
      ? searchWestern(query)
      : fetchWesternSections().then((sections) => {
          const merged = [...sections.hits, ...sections.dc, ...sections.marvel, ...(sections.trending || []), ...(sections.topRated || []), ...(sections.recentWestern || []), ...(sections.comingSoon || []), ...(sections.dcComingSoon || []), ...(sections.marvelComingSoon || []), ...(sections.airing || []), ...(sections.popularThisSeason || []), ...(sections.heroTrending || []), ...(sections.movies || []), ...(sections.moviesComingSoon || [])];
          return merged.filter((s, i, arr) => arr.findIndex((x) => x.id === s.id) === i);
        });
    const timer = setTimeout(() => {
      request
        .then((shows) => {
          if (!alive) return;
          setWestern(shows);
          setWesternStatus('ready');
        })
        .catch(() => {
          if (!alive) return;
          setWestern([]);
          setWesternStatus('error');
        });
    }, query ? 450 : 0);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [media, search]);

  // Live autocomplete: type "a" and matching titles drop down immediately,
  // anime from AniList and western from TVmaze, like a real search bar.
  useEffect(() => {
    const query = search.trim();
    if (!query) {
      setSuggestions([]);
      return undefined;
    }
    let alive = true;
    const timer = setTimeout(async () => {
      const [animeResults, westernResults, mangaResults] = await Promise.allSettled([
        media === 'western' ? Promise.resolve([]) : searchAnime(query, 5),
        media === 'anime' ? Promise.resolve([]) : searchWestern(query),
        searchManga(query, 5),
      ]);
      if (!alive) return;
      const anime = animeResults.status === 'fulfilled'
        ? animeResults.value.map((a) => ({
            key: `anime-${a.id}`,
            kind: 'Anime',
            title: animeTitle(a),
            meta: [a.seasonYear, a.format].filter(Boolean).join(' · '),
            image: a.coverImage?.large || a.coverImage?.extraLarge,
            to: `/anime/${a.id}`,
          }))
        : [];
      const westernShows = westernResults.status === 'fulfilled'
        ? westernResults.value.slice(0, 5).map((show) => ({
            key: show.id,
            kind: 'Western',
            title: show.title,
            meta: [show.year, show.network].filter(Boolean).join(' · '),
            image: show.image,
            show,
          }))
        : [];
      const manga = mangaResults.status === 'fulfilled'
        ? mangaResults.value.map((a) => ({
            key: `manga-${a.id}`,
            kind: mangaKindLabel(a),
            title: animeTitle(a),
            meta: [a.startDate?.year, a.format].filter(Boolean).join(' · '),
            image: a.coverImage?.large || a.coverImage?.extraLarge,
            to: `/manga/${a.id}`,
          }))
        : [];
      setSuggestions([...anime, ...westernShows, ...manga].slice(0, 12));
      setShowSuggestions(true);
    }, 300);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [search, media]);

  useReveal([status]);

  const activeFilterCount = Object.entries(filters).filter(
    ([key, value]) => value && value !== DEFAULT_FILTERS[key],
  ).length;

  return (
    <main className="bg-grid-glow mx-auto w-full max-w-[1440px] px-4 pb-16 pt-28 sm:px-6 lg:px-10">
      <SectionHeading
        eyebrow="Discover"
        title="Explore Animation"
        description="AniCOMS is mostly anime — filter between Anime (AniList), Western animation (TVmaze), or see All in one place."
      />

      <div
        className="glass mb-5 inline-flex flex-wrap gap-1 rounded-full p-1.5"
        role="group"
        aria-label="Filter by animation type"
      >
        {[
          ['all', 'All Animation', 'fa-solid fa-layer-group'],
          ['anime', 'Anime', 'fa-solid fa-dragon'],
          ['western', 'Western', 'fa-solid fa-mask'],
        ].map(([value, label, icon]) => (
          <button
            key={value}
            type="button"
            onClick={() => setMedia(value)}
            aria-pressed={media === value}
            className={classNames(
              'rounded-full px-4 py-2 text-sm font-bold transition active:scale-95 sm:px-5',
              media === value
                ? 'bg-brand-gradient btn-shine text-white shadow-glow-purple'
                : 'text-muted hover:text-brand-blue',
            )}
          >
            <i className={`${icon} mr-2`} aria-hidden="true" />
            {label}
          </button>
        ))}
      </div>

      <div className="relative grid gap-4">
        <SearchBar
          ref={searchRef}
          value={search}
          onChange={(value) => {
            setSearch(value);
            setShowSuggestions(true);
          }}
          placeholder="Search anime or western animation…"
        />
        {showSuggestions && search.trim() && suggestions.length > 0 && (
          <div
            className="bg-ink-2 ring-1 ring-white/10 absolute inset-x-0 top-[58px] z-40 overflow-hidden rounded-3xl shadow-glow-purple"
            role="listbox"
            aria-label="Search suggestions"
          >
            {suggestions.map((suggestion) => {
              const row = (
                <>
                  {suggestion.image ? (
                    <img src={suggestion.image} alt="" loading="lazy" className="h-14 w-10 shrink-0 rounded-lg object-cover" />
                  ) : (
                    <span className="bg-brand-gradient grid h-14 w-10 shrink-0 place-items-center rounded-lg text-white">
                      <i className="fa-solid fa-clapperboard" aria-hidden="true" />
                    </span>
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-bold">{suggestion.title}</span>
                    <span className="block text-xs text-muted">{suggestion.meta}</span>
                  </span>
                  <span className="shrink-0 rounded-full bg-white/[0.07] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-brand-blue">
                    {suggestion.kind}
                  </span>
                </>
              );
              const classes =
                'flex w-full items-center gap-3 px-4 py-2.5 text-left transition hover:bg-white/[0.06]';
              return suggestion.to ? (
                <Link key={suggestion.key} to={suggestion.to} className={classes} role="option" aria-selected="false">
                  {row}
                </Link>
              ) : (
                <button
                  key={suggestion.key}
                  type="button"
                  className={classes}
                  role="option"
                  aria-selected="false"
                  onClick={() => {
                    navigate(westernShowPath(suggestion.show));
                    setShowSuggestions(false);
                  }}
                >
                  {row}
                </button>
              );
            })}
          </div>
        )}
        {media !== 'western' && <FilterPanel filters={filters} onChange={setFilters} />}
      </div>

      {media !== 'western' && (
      <div className="mt-6 flex flex-wrap items-center gap-3 text-sm text-muted">
        {status === 'ready' && (
          <p>
            Showing <strong className="text-white">{items.length}</strong>
            {pageInfo?.total ? (
              <>
                {' '}of <strong className="text-white">{pageInfo.total.toLocaleString()}</strong>
              </>
            ) : null}{' '}
            anime{search ? (
              <>
                {' '}for “<span className="text-brand-blue">{search}</span>”
              </>
            ) : null}
          </p>
        )}
        {status === 'offline' && (
          <p className="inline-flex items-center gap-2 rounded-full border border-amber-300/30 bg-amber-300/10 px-3 py-1.5 text-amber-100">
            <i className="fa-solid fa-wifi" aria-hidden="true" />
            Offline preview catalogue — live search returns when you reconnect.
          </p>
        )}
        {(activeFilterCount > 0 || search) && (
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setFilters(DEFAULT_FILTERS);
            }}
            className="ml-auto rounded-full border border-white/15 px-4 py-1.5 text-xs font-bold transition hover:border-rose-400/60 hover:text-rose-300"
          >
            <i className="fa-solid fa-filter-circle-xmark mr-1.5" aria-hidden="true" />
            Clear search &amp; filters
          </button>
        )}
      </div>

      )}

      {media !== 'western' && (
      <div className="mt-6">
        {status === 'loading' && <SkeletonGrid count={18} />}
        {status === 'error' && (
          <ErrorState
            title={isOnline ? 'AniList is unreachable' : 'You are offline'}
            message={
              isOnline
                ? 'The catalogue could not be loaded right now. Check your connection and try again.'
                : 'Explore needs a connection for live results. Your saved list and cached pages still work.'
            }
            onRetry={() => load(1)}
          />
        )}
        {(status === 'ready' || status === 'offline') && items.length === 0 && (
          <EmptyState
            illustration="/images/illustrations/empty-search.svg"
            title="No anime found"
            message="Nothing matches that combination. Try a different spelling, or loosen a filter or two."
            actionLabel="Clear search & filters"
            onAction={() => {
              setSearch('');
              setFilters(DEFAULT_FILTERS);
            }}
          />
        )}
        {(status === 'ready' || status === 'offline') && items.length > 0 && (
          <>
            <div className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6">
              {items.map((anime) => (
                <AnimeCard key={anime.id} anime={anime} className="w-full sm:w-full lg:w-full" />
              ))}
            </div>
            {pageInfo?.hasNextPage && (
              <div className="mt-12 text-center">
                <button
                  type="button"
                  disabled={loadingMore}
                  onClick={() => load((pageInfo.currentPage || 1) + 1, true)}
                  className="bg-brand-gradient btn-shine rounded-full px-8 py-3.5 text-sm font-bold text-white shadow-glow-blue transition hover:brightness-110 disabled:opacity-60"
                >
                  {loadingMore ? (
                    <>
                      <i className="fa-solid fa-circle-notch fa-spin mr-2" aria-hidden="true" />
                      Loading more…
                    </>
                  ) : (
                    <>
                      Load more anime
                      <i className="fa-solid fa-chevron-down ml-2 text-[11px]" aria-hidden="true" />
                    </>
                  )}
                </button>
                <p className="mt-3 text-xs text-muted">
                  Page {pageInfo.currentPage} of {pageInfo.lastPage}
                </p>
              </div>
            )}
          </>
        )}
      </div>
      )}

      {media !== 'anime' && (
        <section className="mt-12">
          <SectionHeading
            eyebrow="Western animation · TVmaze"
            title={media === 'all' ? 'Western Animation' : 'Explore Western Animation'}
            description="DC, Marvel and western hits — updating automatically with new episodes and ratings."
          />
          {westernStatus === 'loading' && <SkeletonGrid count={12} />}
          {westernStatus === 'error' && (
            <ErrorState
              title="Western animation unreachable"
              message="TVmaze could not be reached right now. Anime results above still work."
            />
          )}
          {westernStatus === 'ready' && western.length === 0 && (
            <EmptyState
              title="No western shows found"
              message="Try another title — Batman, X-Men, Arcane…"
              actionLabel="Clear search"
              onAction={() => setSearch('')}
            />
          )}
          {westernStatus === 'ready' && western.length > 0 && (() => {
            const genres = [...new Set(western.flatMap((s) => s.genres || []))].filter((g) => g !== 'Anime').sort();
            const years = [...new Set(western.map((s) => s.year).filter(Boolean))].sort((a, b) => b - a);
            const filtered = western
              .filter((s) => !westernGenre || s.genres?.includes(westernGenre))
              .filter((s) => {
                if (westernStatusFilter === 'airing') return isAiringNow(s);
                if (westernStatusFilter === 'not-airing') return s.status !== 'Movie' && !isAiringNow(s);
                if (westernStatusFilter === 'coming') return s.status === 'In Development' || (s.premiered && s.premiered > new Date().toISOString().slice(0, 10)) || (s.status === 'Running' && s.nextEpisodeAirdate && (new Date(s.nextEpisodeAirdate) - new Date()) / 86400000 > 21);
                if (westernStatusFilter === 'movie') return s.status === 'Movie';
                return true;
              })
              .filter((s) => westernYear === 'any' || String(s.year) === westernYear)
              .sort((a, b) => {
                if (westernSort === 'rating') return (b.rating || 0) - (a.rating || 0);
                if (westernSort === 'newest') return String(b.premiered || '').localeCompare(String(a.premiered || ''));
                if (westernSort === 'oldest') return String(a.premiered || '9999').localeCompare(String(b.premiered || '9999'));
                return (b.weight || 0) - (a.weight || 0);
              });
            const selectClass = 'w-full appearance-none rounded-2xl border border-white/10 bg-card px-4 py-3 text-sm font-bold text-white outline-none focus:border-transparent [&>option]:bg-[#171724] [&>option]:text-white';
            return (
              <>
                <div className="glass mb-6 grid grid-cols-2 gap-4 rounded-[26px] p-5 lg:grid-cols-4">
                  <label className="block">
                    <span className="text-[11px] font-black uppercase tracking-[0.24em] text-muted">Genre (all)</span>
                    <select value={westernGenre} onChange={(e) => setWesternGenre(e.target.value)} className={`${selectClass} mt-2`}>
                      <option value="">All genres</option>
                      {genres.map((g) => <option key={g} value={g}>{g}</option>)}
                    </select>
                  </label>
                  <label className="block">
                    <span className="text-[11px] font-black uppercase tracking-[0.24em] text-muted">Status</span>
                    <select value={westernStatusFilter} onChange={(e) => setWesternStatusFilter(e.target.value)} className={`${selectClass} mt-2`}>
                      <option value="all">All statuses</option>
                      <option value="airing">Airing now</option>
                      <option value="not-airing">Not airing</option>
                      <option value="coming">Coming soon</option>
                      <option value="movie">Animated films</option>
                    </select>
                  </label>
                  <label className="block">
                    <span className="text-[11px] font-black uppercase tracking-[0.24em] text-muted">Release year</span>
                    <select value={westernYear} onChange={(e) => setWesternYear(e.target.value)} className={`${selectClass} mt-2`}>
                      <option value="any">Any year</option>
                      {years.map((y) => <option key={y} value={y}>{y}</option>)}
                    </select>
                  </label>
                  <label className="block">
                    <span className="text-[11px] font-black uppercase tracking-[0.24em] text-muted">Sort by</span>
                    <select value={westernSort} onChange={(e) => setWesternSort(e.target.value)} className={`${selectClass} mt-2`}>
                      <option value="popular">Most popular</option>
                      <option value="rating">Highest rated</option>
                      <option value="newest">Newest first</option>
                      <option value="oldest">Oldest first</option>
                    </select>
                  </label>
                </div>
                <p className="mb-4 text-sm text-muted">Showing <strong className="text-white">{Math.min(filtered.length, 48)}</strong> of <strong className="text-white">{filtered.length}</strong> western titles</p>
                {filtered.length === 0 ? (
                  <EmptyState title="No western titles match" message="Try another genre, status or year." actionLabel="Clear western filters" onAction={() => { setWesternGenre(''); setWesternStatusFilter('all'); setWesternYear('any'); }} />
                ) : (
            <div className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6">
              {filtered.slice(0, 48).map((show) => (
                <WesternCard key={show.id} show={show} className="w-full sm:w-full lg:w-full" />
              ))}
            </div>
                )}
              </>
            );
          })()}
        </section>
      )}


    </main>
  );
}
