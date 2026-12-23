import { useCallback, useEffect, useState } from 'react';
import WesternCard from '../components/WesternCard.jsx';
import WesternHero from '../components/WesternHero.jsx';
import NewsShareCard from '../components/NewsShareCard.jsx';
import { SearchBar } from '../components/SearchAndFilters.jsx';
import { EmptyState, ErrorState, SectionHeading, SkeletonRow } from '../components/States.jsx';
import { fetchNextEpisode, fetchWesternCast, fetchWesternSections, searchWestern } from '../services/tvmaze.js';
import { useOnline, useToast, useWatchlist } from '../context/AppProviders.jsx';
import { useReveal } from '../hooks/useReveal.js';
import useAutoRefresh from '../hooks/useAutoRefresh.js';

function WesternRow({ eyebrow, title, description, items, ranked, onOpen }) {
  if (!items?.length) return null;
  return (
    <section className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 lg:px-10">
      <SectionHeading eyebrow={eyebrow} title={title} description={description} />
      <div className="scrollbar-none -mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-2 sm:-mx-6 sm:px-6 lg:-mx-10 lg:px-10">
        {items.map((show, index) => (
          <WesternCard key={show.id} show={show} rank={ranked ? index + 1 : null} />
        ))}
      </div>
    </section>
  );
}

export function WesternDetail({ show, onClose }) {
  const [next, setNext] = useState(null);
  const [cast, setCast] = useState([]);
  const [sharing, setSharing] = useState(false);
  const { toggle, isSaved } = useWatchlist();
  const saved = isSaved(show.id);

  useEffect(() => {
    let alive = true;
    fetchNextEpisode(show).then((episode) => {
      if (alive) setNext(episode);
    });
    fetchWesternCast(show.tvmazeId).then((people) => {
      if (alive) setCast(people);
    });
    const onKey = (event) => event.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      alive = false;
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [show, onClose]);

  const saveItem = {
    id: show.id,
    title: { english: show.title },
    coverImage: { extraLarge: show.image, large: show.image },
    bannerImage: show.image,
    averageScore: show.rating ? Math.round(show.rating * 10) : null,
    format: 'TV',
    seasonYear: show.year ? Number(show.year) : null,
    genres: show.genres,
    western: true,
  };

  return (
    <div
      className="fixed inset-0 z-[90] grid place-items-end bg-black/70 backdrop-blur-sm sm:place-items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={show.title}
      onClick={onClose}
    >
      <div
        className="max-h-[92dvh] w-full max-w-2xl overflow-y-auto rounded-t-[28px] bg-ink-2 p-6 shadow-glow-purple ring-1 ring-white/10 sm:rounded-[28px]"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex gap-5">
          {show.image && (
            <img
              src={show.image}
              alt={`${show.title} poster`}
              className="w-28 shrink-0 rounded-2xl object-cover shadow-card sm:w-36"
            />
          )}
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-brand-blue">
              Western Animation{show.network ? ` · ${show.network}` : ''}
            </p>
            <h2 className="mt-1.5 font-display text-2xl font-black leading-tight">{show.title}</h2>
            <p className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-sm text-muted">
              {show.rating && (
                <span className="font-bold text-amber-300">
                  <i className="fa-solid fa-star mr-1" aria-hidden="true" />
                  {show.rating.toFixed(1)} / 10
                </span>
              )}
              {show.year && <span>{show.year}</span>}
              <span>{show.status}</span>
            </p>
            {show.genres.length > 0 && (
              <p className="mt-2 text-xs font-semibold text-muted">{show.genres.join(' · ')}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close details"
            className="glass ml-auto grid h-10 w-10 shrink-0 place-items-center rounded-full transition hover:rotate-90 hover:text-brand-blue"
          >
            <i className="fa-solid fa-xmark" aria-hidden="true" />
          </button>
        </div>
        {show.summary && <p className="mt-5 text-sm leading-relaxed text-muted">{show.summary}</p>}
        {next && (
          <p className="mt-4 flex items-center gap-2.5 rounded-2xl border border-emerald-400/25 bg-emerald-400/10 px-4 py-3 text-sm">
            <i className="fa-solid fa-bell text-emerald-400" aria-hidden="true" />
            <span>
              Next episode: <strong>S{next.season} E{next.number}</strong>
              {next.name ? ` “${next.name}”` : ''}
              {next.airdate ? ` — ${next.airdate}` : ''}
            </span>
          </p>
        )}
        {cast.length > 0 && (
          <div className="mt-6">
            <h3 className="font-display text-base font-bold">
              <i className="fa-solid fa-microphone-lines mr-2 text-brand-purple" aria-hidden="true" />
              Voice Actors
            </h3>
            <div className="scrollbar-none -mx-6 mt-3 flex gap-3 overflow-x-auto px-6 pb-1">
              {cast.map((person) => (
                <div key={`${person.id}-${person.character}`} className="w-24 shrink-0 text-center">
                  {person.image ? (
                    <img src={person.image} alt={person.character || person.actor} loading="lazy" className="mx-auto h-24 w-20 rounded-2xl object-cover ring-1 ring-white/10" />
                  ) : (
                    <span className="bg-brand-gradient mx-auto grid h-24 w-20 place-items-center rounded-2xl text-2xl text-white">
                      <i className="fa-solid fa-user" aria-hidden="true" />
                    </span>
                  )}
                  <p className="mt-2 line-clamp-2 text-xs font-bold leading-tight">{person.actor}</p>
                  {person.character && <p className="mt-0.5 line-clamp-1 text-[11px] text-muted">as {person.character}</p>}
                </div>
              ))}
            </div>
          </div>
        )}
        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => toggle(saveItem)}
            className="bg-brand-gradient btn-shine inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold text-white shadow-glow-purple transition hover:brightness-110 active:scale-95"
          >
            <i className={saved ? 'fa-solid fa-bookmark' : 'fa-regular fa-bookmark'} aria-hidden="true" />
            {saved ? 'Saved to My List' : 'Add to My List'}
          </button>
          <button
            type="button"
            onClick={() => setSharing(true)}
            className="glass inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold transition hover:border-brand-purple/60 hover:text-brand-purple active:scale-95"
          >
            <i className="fa-solid fa-share-nodes" aria-hidden="true" />
            Share card
          </button>
          <a
            href={`https://www.youtube.com/results?search_query=${encodeURIComponent(`${show.title} official trailer`)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="glass inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold transition hover:border-rose-400/60 hover:text-rose-300"
          >
            <i className="fa-brands fa-youtube text-rose-400" aria-hidden="true" />
            Find official trailer
          </a>
          {show.officialSite && (
            <a
              href={show.officialSite}
              target="_blank"
              rel="noopener noreferrer"
              className="glass inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold transition hover:border-brand-blue/60 hover:text-brand-blue"
            >
              Official site
              <i className="fa-solid fa-arrow-up-right-from-square text-[11px]" aria-hidden="true" />
            </a>
          )}
          <a
            href={show.tvmazeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="glass inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold transition hover:border-brand-purple/60 hover:text-brand-purple"
          >
            More on TVmaze
            <i className="fa-solid fa-arrow-up-right-from-square text-[11px]" aria-hidden="true" />
          </a>
        </div>
      </div>
      {sharing && (
        <NewsShareCard
          item={{
            title: show.title,
            categories: ['Western Animation'],
            source: show.network || 'TVmaze',
            rating: show.rating ? show.rating.toFixed(1) : null,
            link: show.tvmazeUrl,
          }}
          image={show.image}
          onClose={() => setSharing(false)}
        />
      )}
    </div>
  );
}

export default function Western() {
  const [sections, setSections] = useState(null);
  const [status, setStatus] = useState('loading');
  const [search, setSearch] = useState('');
  const [results, setResults] = useState(null);
  const [selected, setSelected] = useState(null);
  const [universe, setUniverse] = useState('all'); // all | dc | marvel | hits | airing | top
  const [genre, setGenre] = useState('');
  const { isOnline } = useOnline();
  const toast = useToast();

  const load = useCallback(async () => {
    try {
      setSections(await fetchWesternSections());
      setStatus('ready');
    } catch {
      setStatus('error');
      toast.warning('Western animation unavailable', 'TVmaze could not be reached. Anime sections still work.');
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (isOnline && status === 'error') load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOnline]);

  // New DC/Marvel/western episodes and ratings flow in automatically.
  useAutoRefresh(load);

  useEffect(() => {
    const query = search.trim();
    if (!query) {
      setResults(null);
      return undefined;
    }
    const timer = setTimeout(() => {
      searchWestern(query)
        .then(setResults)
        .catch(() => setResults([]));
    }, 450);
    return () => clearTimeout(timer);
  }, [search]);

  useReveal([status]);

  return (
    <main className="bg-grid-glow pb-16 pt-28">
      <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-10">
        <SectionHeading
          eyebrow="Beyond anime · powered by TVmaze"
          title="Western Animation"
          description="AniCOMS is mostly anime — this is the western corner: DC, Marvel and the best animated series, updating automatically with new episodes, ratings and schedules. No account, no key."
          action={
            status === 'ready' ? (
              <span className="glass inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm font-bold">
                <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" aria-hidden="true" />
                Live updates
              </span>
            ) : null
          }
        />
        {sections?.trending?.length > 0 && (
          <div className="mb-7">
            <WesternHero items={sections.trending} />
          </div>
        )}
        <SearchBar value={search} onChange={setSearch} placeholder="Search western animation — Batman, X-Men, Arcane…" />
        <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Filter western animation">
          {[
            ['all', 'All Western', 'fa-solid fa-layer-group'],
            ['trending', 'Trending', 'fa-solid fa-fire'],
            ['dc', 'DC', 'fa-solid fa-shield-halved'],
            ['marvel', 'Marvel', 'fa-solid fa-mask'],
            ['hits', 'Western Hits', 'fa-solid fa-fire'],
            ['airing', 'Airing Now', 'fa-solid fa-tower-broadcast'],
            ['coming', 'Coming Soon', 'fa-solid fa-hourglass-half'],
            ['top', 'Top Rated', 'fa-solid fa-star'],
          ].map(([value, label, icon]) => (
            <button
              key={value}
              type="button"
              onClick={() => setUniverse(value)}
              aria-pressed={universe === value}
              className={
                universe === value
                  ? 'bg-brand-gradient btn-shine rounded-full px-4 py-2 text-sm font-bold text-white shadow-glow-purple transition active:scale-95'
                  : 'glass rounded-full px-4 py-2 text-sm font-bold transition hover:border-brand-blue/60 hover:text-brand-blue active:scale-95'
              }
            >
              <i className={`${icon} mr-2`} aria-hidden="true" />
              {label}
            </button>
          ))}
        </div>
      </div>

      {sections && !results && (
        <div className="mx-auto w-full max-w-[1440px] px-4 pt-2 sm:px-6 lg:px-10">
          <p className="text-[11px] font-black uppercase tracking-[0.24em] text-muted">Genres from TVmaze</p>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {[...new Set([...(sections.dc || []), ...(sections.marvel || []), ...(sections.hits || [])].flatMap((show) => show.genres || []))]
              .sort()
              .map((item) => (
                <button
                  key={item}
                  type="button"
                  aria-pressed={genre === item}
                  onClick={() => setGenre(genre === item ? '' : item)}
                  className={
                    genre === item
                      ? 'bg-brand-gradient rounded-full px-4 py-1.5 text-xs font-black text-white shadow-glow-blue transition active:scale-95'
                      : 'glass rounded-full px-4 py-1.5 text-xs font-bold transition hover:border-brand-purple/60 hover:text-brand-purple active:scale-95'
                  }
                >
                  {item}
                </button>
              ))}
          </div>
        </div>
      )}

      {genre && sections && !results && (
        <WesternRow
          eyebrow="Genre"
          title={`${genre} Western Animation`}
          description={`Every ${genre} title across DC, Marvel and western hits — genres exactly as TVmaze lists them`}
          items={[...(sections.dc || []), ...(sections.marvel || []), ...(sections.hits || [])]
            .filter((show, index, arr) => arr.findIndex((x) => x.id === show.id) === index)
            .filter((show) => show.genres?.includes(genre))}
        />
      )}

      {results && (
        <section className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 lg:px-10">
          <SectionHeading title={`Results for “${search.trim()}”`} description={`${results.length} animated shows found`} />
          {results.length === 0 ? (
            <EmptyState
              title="No animated shows match"
              message="Try another title — TVmaze covers DC, Marvel and western animation broadly."
              actionLabel="Clear search"
              onAction={() => setSearch('')}
            />
          ) : (
            <div className="flex flex-wrap gap-4">
              {results.map((show) => (
                <WesternCard key={show.id} show={show} />
              ))}
            </div>
          )}
        </section>
      )}

      {status === 'loading' && (
        <>
          <SkeletonRow />
          <SkeletonRow />
        </>
      )}

      {status === 'error' && (
        <div className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 lg:px-10">
          <ErrorState
            title="Western animation unreachable"
            message="TVmaze could not be reached right now. Check your connection — it returns automatically."
            onRetry={load}
          />
        </div>
      )}

      {status === 'ready' && sections && !results && (
        <>
          {(universe === 'all' || universe === 'trending') && <WesternRow eyebrow="On fire" title="Trending Western Animation" description="The western animated series everyone is watching right now, ranked by TVmaze popularity" items={sections.trending} ranked />}
          {(universe === 'all' || universe === 'dc') && <WesternRow eyebrow="DC Universe" title="DC Animation" description="Batman, Superman, Justice League and more — new episodes update automatically" items={sections.dc} ranked />}
          {(universe === 'all' || universe === 'marvel') && <WesternRow eyebrow="Marvel Universe" title="Marvel Animation" description="X-Men, Spider-Man, Avengers and the newest Marvel animated series" items={sections.marvel} ranked />}
          {(universe === 'all' || universe === 'dc' || universe === 'top') && <WesternRow eyebrow="Highest rated DC" title="Top-Rated DC Animation" description="The highest rated DC animated series on TVmaze" items={sections.dcTopRated} ranked />}
          {(universe === 'all' || universe === 'marvel' || universe === 'top') && <WesternRow eyebrow="Highest rated Marvel" title="Top-Rated Marvel Animation" description="The highest rated Marvel animated series on TVmaze" items={sections.marvelTopRated} ranked />}
          {(universe === 'all' || universe === 'airing') && <WesternRow eyebrow="Still airing" title="Airing Now" description="Western animated series with episodes still coming" items={sections.airing} />}
          {(universe === 'all' || universe === 'top') && <WesternRow eyebrow="Best of the west" title="Top-Rated Western Animation" description="Highest rated across DC, Marvel and modern classics" items={sections.topRated} ranked />}
          {(universe === 'all' || universe === 'hits') && <WesternRow eyebrow="Modern classics" title="Western Hits" description="Arcane, Invincible, Avatar and the shows everyone talks about" items={sections.hits} />}
          {(universe === 'all' || universe === 'coming') && sections.comingSoon?.length > 0 && <WesternRow eyebrow="On the way" title="Coming Soon — Western Animation" description="Announced western animation exactly as TVmaze lists it: in development or premiering in the future" items={sections.comingSoon} />}
          {(universe === 'dc' || universe === 'coming') && sections.dcComingSoon?.length > 0 && <WesternRow eyebrow="DC on the way" title="Coming Soon — DC Animation" description="Upcoming DC animation as listed on TVmaze" items={sections.dcComingSoon} />}
          {(universe === 'marvel' || universe === 'coming') && sections.marvelComingSoon?.length > 0 && <WesternRow eyebrow="Marvel on the way" title="Coming Soon — Marvel Animation" description="Upcoming Marvel animation as listed on TVmaze" items={sections.marvelComingSoon} />}
        </>
      )}

      <p className="mx-auto mt-8 w-full max-w-[1440px] px-4 text-center text-xs text-muted sm:px-6 lg:px-10">
        Western animation data via the public{' '}
        <a href="https://www.tvmaze.com" target="_blank" rel="noopener noreferrer" className="font-bold text-brand-blue hover:text-brand-purple">
          TVmaze
        </a>{' '}
        API. Anime remains AniCOMS' main focus, powered by AniList.
      </p>

    </main>
  );
}
