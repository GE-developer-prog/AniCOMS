import { useCallback, useEffect, useState } from 'react';
import AnimeRow from '../components/AnimeRow.jsx';
import WesternRow from '../components/WesternRow.jsx';
import WesternHero from '../components/WesternHero.jsx';
import PageHero from '../components/PageHero.jsx';
import { animeTitle } from '../utils/format.js';
import { FilterPanel } from '../components/SearchAndFilters.jsx';
import { ErrorState, SectionHeading, SkeletonRow } from '../components/States.jsx';
import { fetchMovieSections } from '../services/anilist.js';
import { fetchWesternSections } from '../services/tvmaze.js';
import useAutoRefresh from '../hooks/useAutoRefresh.js';
import { fallbackAnime } from '../data/fallbackAnime.js';
import { useOnline, useToast } from '../context/AppProviders.jsx';
import { useReveal } from '../hooks/useReveal.js';

const SECTIONS = [
  ['popular', 'Popular Anime Movies', 'The films everyone has seen — or should'],
  ['topRated', 'Highest-Rated Anime Movies', 'Masterpieces by AniList score'],
  ['recent', 'Recently Released Movies', 'New films from the last few years'],
  ['classics', 'Classic Anime Movies', 'Timeless films from before 2006'],
  ['recommended', 'Recommended For You', 'Loved by fans, picked for movie night'],
];

export default function AnimeMovies() {
  const [filters, setFilters] = useState({ genre: '', sort: 'popularity' });
  const [sections, setSections] = useState(null);
  const [western, setWestern] = useState(null);
  const [status, setStatus] = useState('loading');
  const { isOnline } = useOnline();
  const toast = useToast();

  const load = useCallback(async () => {
    setStatus('loading');
    try {
      const data = await fetchMovieSections({ genre: filters.genre, sort: filters.sort });
      setSections(data);
      setStatus('ready');
    } catch (error) {
      const movies = fallbackAnime.filter(
        (anime) => anime.format === 'MOVIE' && (!filters.genre || anime.genres.includes(filters.genre)),
      );
      setSections({ popular: movies, topRated: movies, recent: movies, classics: movies, recommended: movies });
      setStatus('offline');
      toast.warning(
        error.offline ? 'You are offline' : 'Live data unavailable',
        'Showing offline preview movies until AniList is reachable again.',
      );
    }
  }, [filters, toast]);

  useEffect(() => {
    load();
  }, [load]);

  const loadWestern = useCallback(async () => {
    try {
      setWestern(await fetchWesternSections());
    } catch {
      // Keep the last good western movie block on screen.
    }
  }, []);

  useEffect(() => {
    loadWestern();
  }, [loadWestern]);

  useAutoRefresh(loadWestern);

  useEffect(() => {
    if (isOnline && status === 'offline') load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOnline]);

  useReveal([status]);

  return (
    <main className="bg-grid-glow pb-14 pt-28">
      <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-10">
        <SectionHeading
          eyebrow="Movie night"
          title="Movies"
          description="Anime movies first, then western, DC and Marvel animated movies from the 3 partner APIs — animation only, never live action. Filter anime rows by genre."
        />
        {sections?.popular?.length > 0 && (
          <div className="mb-7">
            <PageHero
              label="Featured anime movies"
              slides={sections.popular.slice(0, 5).map((item, i) => ({
                id: item.id,
                image: item.bannerImage || item.coverImage?.extraLarge,
                eyebrow: `#${i + 1} Popular anime movie`,
                title: animeTitle(item),
                meta: item.averageScore ? `★ ${(item.averageScore / 10).toFixed(1)} / 10 · ${(item.genres || []).join(' · ')}` : (item.genres || []).join(' · '),
                description: item.description?.replace(/<[^>]*>/g, ''),
                href: `/anime/${item.id}`,
                cta: 'Explore movie',
              }))}
            />
          </div>
        )}
        <FilterPanel
          filters={filters}
          onChange={(next) => setFilters({ genre: next.genre, sort: next.sort })}
          showFormat={false}
          showSeason={false}
        />
        {status === 'offline' && (
          <p className="mt-5 inline-flex items-center gap-2 rounded-full border border-amber-300/30 bg-amber-300/10 px-3.5 py-1.5 text-sm text-amber-100">
            <i className="fa-solid fa-wifi" aria-hidden="true" />
            Offline preview mode — live movie data returns when you reconnect.
          </p>
        )}
      </div>

      <div className="mt-4">
        {status === 'loading' && (
          <>
            <SkeletonRow />
            <SkeletonRow />
            <SkeletonRow />
          </>
        )}
        {status !== 'loading' && sections && SECTIONS.every(([key]) => !sections[key]?.length) && (
          <ErrorState
            title="No movies match"
            message="No anime movies were found for that genre. Try another one."
            onRetry={() => setFilters({ genre: '', sort: 'popularity' })}
          />
        )}
        {status !== 'loading' &&
          sections &&
          SECTIONS.map(([key, title, description]) => (
            <AnimeRow key={key} title={title} description={description} items={sections[key]} />
          ))}
        {western && (
          <>
            <section className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 lg:px-10" aria-label="Western movie spotlight">
              <SectionHeading
                eyebrow="Western spotlight"
                title="Western, DC & Marvel Movies"
                description="Animated movies trending across TVmaze, iTunes and TMDB — animation only, never live action"
              />
              <div className="mt-6">
                <WesternHero items={(western.movies || []).length ? western.movies : western.heroTrending} />
              </div>
            </section>
            <WesternRow
              eyebrow="DC · Marvel · Western"
              title="Trending Western, DC & Marvel Movies"
              description="Animated movies from the iTunes and TMDB partners, with TVmaze series data behind the page"
              items={western.movies}
              ranked
            />
            <WesternRow
              eyebrow="Just dropped"
              title="Recent Western, DC & Marvel Releases"
              description="Newest real premiere and release dates from the 3 partner APIs"
              items={western.recentWestern}
            />
            <WesternRow
              eyebrow="On the way"
              title="Coming Soon — Animated Movies"
              description="Upcoming animated movies with real future release dates"
              items={western.moviesComingSoon}
            />
          </>
        )}
      </div>
    </main>
  );
}
