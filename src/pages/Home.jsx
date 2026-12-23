import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import HeroSection from '../components/HeroSection.jsx';
import AnimeRow from '../components/AnimeRow.jsx';
import { HeroSkeleton, SkeletonRow } from '../components/States.jsx';
import { fetchByGenres, fetchHomeSections } from '../services/anilist.js';
import { fallbackSections } from '../data/fallbackAnime.js';
import { useOnline, useToast, useWatchlist } from '../context/AppProviders.jsx';
import { useReveal } from '../hooks/useReveal.js';
import useAutoRefresh from '../hooks/useAutoRefresh.js';
import NewsCard from '../components/NewsCard.jsx';
import { SectionHeading } from '../components/States.jsx';
import { fetchAnimeNews } from '../services/news.js';

const ROWS = [
  ['trending', 'Trending Anime', 'On fire right now', true],
  ['popular', 'Popular Anime', 'Most watched of all time', true],
  ['topRated', 'Top-Rated Anime', 'The highest scores on AniList', true],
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

  useEffect(() => {
    fetchAnimeNews(3)
      .then(setNews)
      .catch(() => setNews([]));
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

      {ROWS.slice(1, 4).map(([key, title, description, ranked]) => (
        <AnimeRow key={key} title={title} description={description} items={sections[key]} ranked={ranked} />
      ))}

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

      <QuizBanner />

      <section className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 lg:px-10">
        <SectionHeading
          eyebrow="Browse by mood"
          title="Explore Genres"
          description="Jump straight into a genre — filters open ready in Explore"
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
            ['Thriller', 'Edge of Seat', 'text-purple-300'],
          ].map(([genre, mood, moodClass]) => {
            const art = Object.values(sections || {})
              .flat()
              .find((item) => item?.genres?.includes(genre) && (item.bannerImage || item.coverImage?.extraLarge));
            return (
              <Link
                key={genre}
                to={`/explore?genre=${encodeURIComponent(genre)}`}
                data-reveal
                className="group relative block overflow-hidden rounded-[26px] ring-1 ring-white/[0.08] transition duration-500 hover:-translate-y-1.5 hover:shadow-glow-purple hover:ring-brand-purple/60"
              >
                <div className="relative aspect-[16/10] bg-card">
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

      {ROWS.slice(4).map(([key, title, description]) => (
        <AnimeRow key={key} title={title} description={description} items={sections[key]} />
      ))}
    </main>
  );
}
