import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import HeroSection from '../components/HeroSection.jsx';
import AnimeRow from '../components/AnimeRow.jsx';
import { HeroSkeleton, SkeletonRow } from '../components/States.jsx';
import { fetchByGenres, fetchHomeSections, fetchMangaSections, fetchNovelSections } from '../services/anilist.js';
import { fallbackSections } from '../data/fallbackAnime.js';
import { useOnline, useToast, useWatchlist } from '../context/AppProviders.jsx';
import { useReveal } from '../hooks/useReveal.js';
import useAutoRefresh from '../hooks/useAutoRefresh.js';
import NewsCard from '../components/NewsCard.jsx';
import { SectionHeading } from '../components/States.jsx';
import { fetchAnimeNews } from '../services/news.js';
import WesternRow from '../components/WesternRow.jsx';
import AnimatedFilmsRow from '../components/AnimatedFilmsRow.jsx';
import HighestRatedRow from '../components/HighestRatedRow.jsx';
import PopularWithFansRow from '../components/PopularWithFansRow.jsx';
import WesternHero from '../components/WesternHero.jsx';
import { fetchWesternSections } from '../services/tvmaze.js';

const ROWS = [
  ['trending', 'Trending Anime', 'On fire right now', true],
  ['popularThisSeason', 'This Season — Anime', 'The most popular anime airing this season on AniList — season and year update automatically', true],
  ['popular', 'Popular Anime', 'Most watched of all time', true],
  ['topRated', 'Highest Rated of All Time — Anime', 'The chart toppers, ranked by fan score on AniList', true],
  ['movies', 'Popular Anime Movies', 'Big-screen anime essentials'],
  ['series', 'Popular Anime Series', 'Series everyone is talking about'],
  ['airingNow', 'Airing Now', 'New episodes dropping this season'],
  ['comingSoon', 'Coming Soon Anime', 'Announced anime on the way — exactly as AniList lists them, not yet released'],
  ['recent', 'Recently Released', 'Fresh from the current seasons'],
  ['hiddenGems', 'Hidden Gems', 'Highly rated, criminally under-watched'],
  ['action', 'Action Anime', 'Fights, power-ups and adrenaline'],
  ['adventure', 'Adventure Anime', 'Journeys worth taking'],
  ['romance', 'Romance Anime', 'Love stories that land'],
  ['comedy', 'Comedy Anime', 'Guaranteed to make you laugh'],
  ['fantasy', 'Fantasy Anime', 'Magic, dragons and other worlds'],
  ['sciFi', 'Sci-Fi Anime', 'Futures, mecha and big ideas'],
  ['psychological', 'Psychological Anime', 'Stories that get inside your head'],
  ['mystery', 'Mystery Anime', 'Secrets waiting to be solved'],
];

function QuizBanner() {
  return (
    <section className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 lg:px-10">
      <div
        data-reveal
        className="relative overflow-hidden rounded-[28px] bg-card px-6 py-9 ring-1 ring-brand-purple/30 sm:px-10"
      >
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(520px_240px_at_8%_0%,rgb(0_171_240/0.28),transparent_65%),radial-gradient(560px_260px_at_95%_110%,rgb(109_40_217/0.4),transparent_65%)]" />
        <img
          src="/images/illustrations/no-recommendations.svg"
          alt=""
          loading="lazy"
          className="pointer-events-none absolute -right-4 top-1/2 hidden h-44 -translate-y-1/2 opacity-80 md:block"
        />
        <div className="relative max-w-xl">
          <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-brand-blue">
            Personalised for you
          </p>
          <h2 className="mt-2 font-display text-2xl font-bold leading-tight sm:text-3xl">
            Not sure what to watch? <span className="text-gradient">Take the 60-second quiz.</span>
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-muted">
            Five questions about your taste, then AniCOMS scores real anime against your
            answers — with a compatibility percentage and the reasons why. No account needed.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              to="/recommendations"
              className="bg-brand-gradient btn-shine inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-bold text-white shadow-glow-purple transition hover:scale-[1.03] hover:brightness-110"
            >
              <i className="fa-solid fa-wand-magic-sparkles" aria-hidden="true" />
              Find my anime
            </Link>
            <Link
              to="/platforms"
              className="glass inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-bold transition hover:bg-white/15"
            >
              <i className="fa-solid fa-tv text-brand-blue" aria-hidden="true" />
              Where to watch legally
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

export default function Home() {
  const [sections, setSections] = useState(null);
  const [recommended, setRecommended] = useState([]);
  const [offlinePreview, setOfflinePreview] = useState(false);
  const [news, setNews] = useState([]);
  const [western, setWestern] = useState(null);
  const [manga, setManga] = useState(null);
  const [novels, setNovels] = useState(null);
  const [westernNews, setWesternNews] = useState([]);
  const { favouriteGenres, quizPreferences } = useWatchlist();
  const { isOnline } = useOnline();
  const toast = useToast();

  const load = useCallback(async () => {
    try {
      const data = await fetchHomeSections();
      setSections(data);
      setOfflinePreview(false);
      const personal = favouriteGenres.length
        ? await fetchByGenres(favouriteGenres).catch(() => [])
        : [];
      setRecommended(personal.length ? personal : data.topRated?.slice(0, 14) || []);
    } catch (error) {
      // Never a broken homepage: fall back to the labelled offline catalogue.
      const fallback = fallbackSections();
      setSections(fallback);
      setRecommended(fallback.recommended);
      setOfflinePreview(true);
      toast.warning(
        error.offline ? 'You are offline' : 'Live data unavailable',
        'Showing the AniCOMS offline preview catalogue. Live anime returns automatically when AniList is reachable.',
        { duration: 6000 },
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [favouriteGenres.join('|')]);

  useEffect(() => {
    load();
  }, [load]);

  // New anime/trailers/ratings appear automatically — no backend, no redeploy.
  useAutoRefresh(load);

  // Western rows load separately so they never block the anime home.
  // Hero stays anime-only; DC/Marvel/western appear as rows below.
  const loadWestern = useCallback(async () => {
    // Retry once on failure and keep the last good western block on
    // screen instead of blanking it when a refresh hits a rate limit.
    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        setWestern(await fetchWesternSections());
        return;
      } catch {
        if (attempt === 0) await new Promise((r) => setTimeout(r, 3000));
      }
    }
  }, []);

  useEffect(() => {
    loadWestern();
  }, [loadWestern]);

  useAutoRefresh(loadWestern);
  const loadManga = useCallback(() => {
    // Delayed + sequential so manga/novel never burst AniList's
    // rate limit alongside the Home anime chunks.
    setTimeout(() => {
      fetchMangaSections().then(setManga).catch(() => {})
        .finally(() => fetchNovelSections().then(setNovels).catch(() => {}));
    }, 4000);
  }, []);
  useEffect(loadManga, [loadManga]);
  useAutoRefresh(loadManga);

  useEffect(() => {
    fetchAnimeNews(3)
      .then(setNews)
      .catch(() => setNews([]));
    fetchAnimeNews(3, 'western')
      .then(setWesternNews)
      .catch(() => setWesternNews([]));
  }, []);

  // Refresh live data the moment the connection returns.
  useEffect(() => {
    if (isOnline && offlinePreview) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOnline]);

  useReveal([sections]);

  if (!sections) {
    return (
      <main>
        <HeroSkeleton />
        <SkeletonRow />
        <SkeletonRow />
        <SkeletonRow />
      </main>
    );
  }

  const personalised = Boolean(quizPreferences || favouriteGenres.length);

  return (
    <main className="bg-grid-glow">
      <HeroSection items={sections.trending} />

      {offlinePreview && (
        <div className="mx-auto w-full max-w-[1440px] px-4 pt-5 sm:px-6 lg:px-10">
          <p className="flex flex-wrap items-center gap-2.5 rounded-2xl border border-amber-300/30 bg-amber-300/10 px-4 py-3 text-sm text-amber-100">
            <i className="fa-solid fa-wifi" aria-hidden="true" />
            <span>
              <strong>Offline preview mode.</strong> Live AniList data could not be reached, so
              you are browsing a built-in catalogue. Your saved list still works.
            </span>
            <button
              type="button"
              onClick={load}
              className="ml-auto rounded-full bg-amber-300/20 px-3.5 py-1.5 text-xs font-bold transition hover:bg-amber-300/35"
            >
              Retry live data
            </button>
          </p>
        </div>
      )}

      <AnimeRow
        eyebrow="On fire"
        title={ROWS[0][1]}
        description={ROWS[0][2]}
        items={sections.trending}
        ranked
      />
      <AnimeRow
        eyebrow={personalised ? 'Based on your taste' : 'Start here'}
        title="Recommended For You"
        description={
          personalised
            ? 'Picked from your quiz answers and saved genres'
            : 'Take the quiz and this row becomes personal'
        }
        items={recommended}
        action={
          <Link to="/recommendations" className="mr-1 text-sm font-semibold text-brand-blue hover:text-white">
            Take the quiz
          </Link>
        }
      />

      {ROWS.slice(1, 5).map(([key, title, description, ranked]) => (
        <AnimeRow key={key} title={title} description={description} items={sections[key]} ranked={ranked} />
      ))}
      <PopularWithFansRow anime={sections.popularWithFans} western={western?.topRated || western?.trending || []} />

      <section className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 lg:px-10">
        <SectionHeading
          eyebrow="Anime genres"
          title="Explore Anime Genres"
          description="Action, Adventure-style moods, Isekai, Shounen and more — tap one and Explore opens filtered to anime that have it"
        />
        <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
          {[
            ['Action', 'High Voltage', 'text-orange-300'],
            ['Fantasy', 'Other Worlds', 'text-sky-300'],
            ['Romance', 'Slow Burn', 'text-pink-300'],
            ['Sci-Fi', 'Future Shock', 'text-emerald-300'],
            ['Slice of Life', 'Cosy & Calm', 'text-amber-300'],
            ['Psychological', 'Mind Games', 'text-violet-300'],
            ['Comedy', 'Good Vibes', 'text-lime-300'],
            ['Adventure', 'Grand Journey', 'text-amber-300'],
            ['Isekai', 'Another World', 'text-cyan-300'],
            ['Shounen', 'Never Give Up', 'text-red-300'],
            ['Drama', 'Feel Everything', 'text-indigo-300'],
            ['Thriller', 'Edge of Seat', 'text-purple-300'],
          ].map(([genre, mood, moodClass]) => {
            const artPool = genre === 'Shounen' ? sections?.shounenArt : genre === 'Isekai' ? sections?.isekaiArt : null;
            const art = (artPool || []).find((item) => item.bannerImage || item.coverImage?.extraLarge)
              || Object.values(sections || {}).flat()
                .find((item) => (item?.genres?.includes(genre) || item?.tags?.some((tag) => tag.name === genre)) && (item.bannerImage || item.coverImage?.extraLarge));
            return (
              <Link
                key={genre}
                to={`/explore?genre=${encodeURIComponent(genre)}`}
                data-reveal
                className="group relative block overflow-hidden rounded-[26px] ring-1 ring-white/[0.08] transition duration-500 hover:-translate-y-1.5 hover:shadow-glow-purple hover:ring-brand-purple/60"
              >
                <div className="relative aspect-[16/10] bg-card">
                  {!art && (
                    <span className="bg-brand-gradient absolute inset-0 grid place-items-center opacity-40">
                      <i className="fa-solid fa-clapperboard text-4xl text-white/80" aria-hidden="true" />
                    </span>
                  )}
                  {art && (
                    <img
                      src={art.bannerImage || art.coverImage.extraLarge}
                      alt=""
                      loading="lazy"
                      className="absolute inset-0 h-full w-full object-cover opacity-70 transition duration-700 group-hover:scale-110 group-hover:opacity-90"
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/35 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5">
                    <p className={`text-[10px] font-black uppercase tracking-[0.26em] ${moodClass}`}>{mood}</p>
                    <p className="mt-1 flex items-center justify-between font-display text-lg font-black text-white sm:text-xl">
                      {genre}
                      <i className="fa-solid fa-arrow-right text-xs text-brand-blue transition group-hover:translate-x-1.5" aria-hidden="true" />
                    </p>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </section>


      {western && (
        <>
          <section className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 lg:px-10" aria-label="Western animation spotlight">
            <SectionHeading
              eyebrow="Western spotlight"
              title="DC, Marvel & Western Animation"
              description="Trending across all 3 partner APIs — TVmaze DC, Marvel and western series plus iTunes and TMDB animated movies, airing shows first"
              action={
                <Link to="/western" className="mr-1 shrink-0 text-sm font-semibold text-brand-blue hover:text-brand-purple">
                  Open Western <i className="fa-solid fa-arrow-right text-[11px]" aria-hidden="true" />
                </Link>
              }
            />
            <div className="mt-6">
              <WesternHero items={western.heroTrending?.length ? western.heroTrending : western.trending} />
            </div>
          </section>
          <WesternRow
            eyebrow="DC · Marvel · Western"
            title="Trending Western Animation"
            description="DC, Marvel and western hits — ranked from live TVmaze data, airing shows first"
            items={western.trending}
            ranked
            action={
              <Link to="/western" className="mr-1 shrink-0 text-sm font-semibold text-brand-blue hover:text-brand-purple">
                All western <i className="fa-solid fa-arrow-right text-[11px]" aria-hidden="true" />
              </Link>
            }
          />
          <WesternRow
            eyebrow="This season"
            title="This Season — Western, DC & Marvel"
            description="Currently running or premiered this season — ended shows excluded, ranked by popularity across the 3 partner APIs"
            items={western.popularThisSeason}
            ranked
          />
          <WesternRow
            eyebrow="New episodes dropping"
            title="Airing Now — Western Animation"
            description="Only shows with a real next episode dated within 21 days — no fake airing labels"
            items={western.airing}
          />
          <WesternRow
            eyebrow="Just dropped"
            title="Recent Releases — Western, DC & Marvel"
            description="Newest real premiere and release dates from TVmaze, iTunes and TMDB — already out, newest first"
            items={western.recentWestern}
          />
          <WesternRow
            eyebrow="On the way"
            title="Coming Soon — DC, Marvel & Western"
            description="Announced DC, Marvel and western animation plus upcoming animated movies, straight from the partner APIs"
            items={[
              ...new Map(
                [
                  ...(western.dcComingSoon || []),
                  ...(western.marvelComingSoon || []),
                  ...(western.comingSoon || []),
                  ...(western.moviesComingSoon || []),
                ].map((show) => [show.id, show]),
              ).values(),
            ].slice(0, 14)}
          />
          <AnimatedFilmsRow
            items={western.movies}
            description={`Spider-Verse, Pixar and beyond — animated features worth your evening, in widescreen. ${(western.movies || []).length} DC, Marvel and western animated films live from iTunes and TMDB${western.movies?.[0] ? `, top pick: ${western.movies[0].title}` : ''}`}
          />
          <HighestRatedRow anime={sections.topRated} western={western.topRated} />
          <section className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 lg:px-10" aria-label="Western animation genres">
            <SectionHeading
              eyebrow="Cartoon genres"
              title="Explore Western Genres"
              description="Tap a genre to see DC, Marvel and western cartoons that have it — genres exactly as TVmaze lists them"
            />
            <div className="mt-6 grid grid-cols-2 gap-3.5 lg:grid-cols-4">
              {[...new Set([...(western.dc || []), ...(western.marvel || []), ...(western.hits || [])].flatMap((show) => show.genres || []))]
                .filter((genre) => genre !== 'Anime')
                .slice(0, 8)
                .map((genre) => {
                  const art = [...(western.dc || []), ...(western.marvel || []), ...(western.hits || [])]
                    .find((show) => show.genres?.includes(genre) && show.image);
                  return (
                    <Link
                      key={genre}
                      to={`/western?genre=${encodeURIComponent(genre)}`}
                      data-reveal
                      className="group relative block overflow-hidden rounded-[26px] ring-1 ring-white/[0.08] transition duration-500 hover:-translate-y-1.5 hover:shadow-glow-purple hover:ring-brand-purple/60"
                    >
                      <div className="relative aspect-[16/10] bg-card">
                        {!art && (
                          <span className="bg-brand-gradient absolute inset-0 grid place-items-center opacity-40">
                            <i className="fa-solid fa-mask text-4xl text-white/80" aria-hidden="true" />
                          </span>
                        )}
                        {art && (
                          <img src={art.image} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover object-[center_22%] opacity-70 transition duration-700 group-hover:scale-110 group-hover:opacity-90" />
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/35 to-transparent" />
                        <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5">
                          <p className="text-[10px] font-black uppercase tracking-[0.26em] text-brand-purple">Western · DC · Marvel</p>
                          <p className="mt-1 flex items-center justify-between font-display text-lg font-black text-white sm:text-xl">
                            {genre}
                            <i className="fa-solid fa-arrow-right text-xs text-brand-blue transition group-hover:translate-x-1.5" aria-hidden="true" />
                          </p>
                        </div>
                      </div>
                    </Link>
                  );
                })}
            </div>
          </section>
        </>
      )}

      {news.length > 0 && (
        <section className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 lg:px-10">
          <SectionHeading
            eyebrow="Live from Anime News Network"
            title="Latest Anime News"
            description="Announcements, trailers and release dates as they break"
            action={
              <Link to="/news" className="mr-1 shrink-0 text-sm font-semibold text-brand-blue hover:text-brand-purple">
                All news <i className="fa-solid fa-arrow-right text-[11px]" aria-hidden="true" />
              </Link>
            }
          />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {news.map((item) => (
              <div key={item.link} data-reveal>
                <NewsCard item={item} />
              </div>
            ))}
          </div>
        </section>
      )}

      {westernNews.length > 0 && (
        <section className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 lg:px-10">
          <SectionHeading
            eyebrow="Live from Cartoon Brew"
            title="Latest Western, DC & Marvel News"
            description="Western animation, DC and Marvel animated headlines as they break"
            action={
              <Link to="/news?kind=western" className="mr-1 shrink-0 text-sm font-semibold text-brand-blue hover:text-brand-purple">
                All western news <i className="fa-solid fa-arrow-right text-[11px]" aria-hidden="true" />
              </Link>
            }
          />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {westernNews.map((item) => (
              <div key={item.link} data-reveal>
                <NewsCard item={item} />
              </div>
            ))}
          </div>
        </section>
      )}

      {manga?.trending?.length > 0 && (
        <section className="mx-auto w-full max-w-[1440px] px-4 pt-4 sm:px-6 lg:px-10">
          <SectionHeading eyebrow="Manga, Comics & Novels" title="Manga Spotlight" description="Trending manga hero and rows from AniList — full page at Manga." />
        </section>
      )}
      {manga?.trending?.length > 0 && <HeroSection items={manga.trending} />}
      {manga && [['trending','Trending Manga',true],['popular','Popular Manga',true],['popularWithFans','Popular with Fans — Manga',true],['airingNow','Airing Now — Manga'],['recent','Recently Released Manga'],['comingSoon','Coming Soon Manga']].map(([key,title,ranked]) => (
        <AnimeRow key={key} title={title} description="Live from AniList manga data" items={manga[key]} ranked={ranked} />
      ))}

      {novels?.trending?.length > 0 && <HeroSection items={novels.trending} />}
      {novels && [['trending','Trending Novels',true],['popular','Popular Novels',true],['popularWithFans','Popular with Fans — Novels',true],['airingNow','Airing Now — Novels'],['recent','Recently Released Novels'],['comingSoon','Coming Soon Novels']].map(([key,title,ranked]) => (
        <AnimeRow key={key} title={title} description="Light novels live from AniList" items={novels[key]} ranked={ranked} />
      ))}

      <QuizBanner />

      {ROWS.slice(5).map(([key, title, description]) => (
        <AnimeRow key={key} title={title} description={description} items={sections[key]} />
      ))}
    </main>
  );
}
