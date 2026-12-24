import { useEffect, useMemo, useRef, useState } from 'react';
import AnimeCard from '../components/AnimeCard.jsx';
import WesternCard from '../components/WesternCard.jsx';
import PageHero from '../components/PageHero.jsx';
import { animeTitle } from '../utils/format.js';
import { EmptyState, SectionHeading, SkeletonRow } from '../components/States.jsx';
import { fetchHomeSections } from '../services/anilist.js';
import { fetchWesternSections, westernShowPath } from '../services/tvmaze.js';
import { fallbackAnime } from '../data/fallbackAnime.js';
import { useReveal } from '../hooks/useReveal.js';

const FILTERS = [
  { id: 'all', label: 'All', icon: 'fa-solid fa-layer-group' },
  { id: 'anime', label: 'Anime', icon: 'fa-solid fa-dragon' },
  { id: 'dc', label: 'DC', icon: 'fa-solid fa-mask' },
  { id: 'marvel', label: 'Marvel', icon: 'fa-solid fa-shield-halved' },
  { id: 'western', label: 'Other Western', icon: 'fa-solid fa-tv' },
];

export default function TopRated() {
  const [filter, setFilter] = useState('all');
  const [anime, setAnime] = useState(null);
  const [western, setWestern] = useState(null);
  const [selected, setSelected] = useState(null);
  const resultsRef = useRef(null);
  useReveal();

  useEffect(() => {
    let alive = true;
    fetchHomeSections()
      .then((sections) => {
        if (alive) setAnime(sections.topRated?.length ? sections.topRated : fallbackAnime);
      })
      .catch(() => {
        if (alive) setAnime(fallbackAnime);
      });
    fetchWesternSections()
      .then((sections) => {
        if (alive) setWestern(sections);
      })
      .catch(() => {
        if (alive) setWestern({ dcTopRated: [], marvelTopRated: [], topRated: [], hits: [] });
      });
    return () => {
      alive = false;
    };
  }, []);

  const otherWestern = useMemo(() => {
    if (!western) return [];
    const dcMarvel = new Set([
      ...(western.dcTopRated || []).map((show) => show.id),
      ...(western.marvelTopRated || []).map((show) => show.id),
    ]);
    return (western.topRated || []).filter((show) => !dcMarvel.has(show.id));
  }, [western]);

  const showAnime = filter === 'all' || filter === 'anime';
  const showDc = filter === 'all' || filter === 'dc';
  const showMarvel = filter === 'all' || filter === 'marvel';
  const showWestern = filter === 'all' || filter === 'western';

  return (
    <div className="pt-28">
      <section className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-10" data-reveal>
        <p className="text-[11px] font-black uppercase tracking-[0.3em] text-brand-blue">
          Highest scores · Ranked
        </p>
        <h1 className="mt-3 font-display text-4xl font-black leading-tight sm:text-5xl">
          Top Rated
        </h1>
        <p className="mt-3 max-w-2xl text-muted">
          The highest rated anime and western animation, ranked by real scores — anime from
          AniList, DC, Marvel and other western shows from TVmaze. Updates automatically.
        </p>
        {anime?.length > 0 && (
          <div className="mt-8">
            <PageHero
              label="Top rated spotlight"
              slides={[
                ...anime.slice(0, 3).map((item, i) => ({
                  id: `anime-${item.id}`,
                  image: item.bannerImage || item.coverImage?.extraLarge,
                  eyebrow: `#${i + 1} Highest rated anime`,
                  title: animeTitle(item),
                  meta: item.averageScore ? `★ ${(item.averageScore / 10).toFixed(1)} / 10 · ${(item.genres || []).join(' · ')}` : (item.genres || []).join(' · '),
                  description: item.description?.replace(/<[^>]*>/g, ''),
                  href: `/anime/${item.id}`,
                  cta: 'Explore title',
                })),
                ...(western?.topRated || []).slice(0, 3).map((show, i) => ({
                  id: `western-${show.id}`,
                  image: show.image,
                  eyebrow: `#${i + 1} Highest rated western`,
                  title: show.title,
                  meta: show.rating ? `★ ${show.rating.toFixed(1)} / 10 · ${(show.genres || []).join(' · ')}` : (show.genres || []).join(' · '),
                  description: show.summary,
                  href: westernShowPath(show),
                  cta: 'Explore title',
                })),
              ]}
            />
          </div>
        )}
        <div className="mt-7 flex flex-wrap gap-2.5" role="tablist" aria-label="Top rated filter">
          {FILTERS.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={filter === item.id}
              onClick={() => {
                setFilter(item.id);
                requestAnimationFrame(() =>
                  resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
                );
              }}
              className={
                filter === item.id
                  ? 'bg-brand-gradient inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-black text-white shadow-glow-purple transition active:scale-95'
                  : 'glass inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold transition hover:border-brand-purple/60 hover:text-brand-purple active:scale-95'
              }
            >
              <i className={item.icon} aria-hidden="true" />
              {item.label}
            </button>
          ))}
        </div>
      </section>

      <div ref={resultsRef} className="scroll-mt-24" />
      {showAnime && (
        <section className="mx-auto w-full max-w-[1440px] px-4 py-7 sm:px-6 lg:px-10" data-reveal>
          <SectionHeading
            eyebrow="Highest rated anime"
            title="Top-Rated Anime"
            description="The highest scores on AniList"
          />
          {anime ? (
            <div className="scrollbar-none -mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-2 sm:-mx-6 sm:px-6 lg:-mx-10 lg:px-10">
              {anime.map((item, index) => (
                <AnimeCard key={item.id} anime={item} rank={index + 1} />
              ))}
            </div>
          ) : (
            <SkeletonRow />
          )}
        </section>
      )}

      {showDc && (
        <WesternTopRow
          eyebrow="Highest rated DC"
          title="Top-Rated DC Animation"
          items={western?.dcTopRated}
         
        />
      )}
      {showMarvel && (
        <WesternTopRow
          eyebrow="Highest rated Marvel"
          title="Top-Rated Marvel Animation"
          items={western?.marvelTopRated}
         
        />
      )}
      {showWestern && (
        <WesternTopRow
          eyebrow="Highest rated western"
          title="Top-Rated Other Western Animation"
          description="Arcane, Avatar, Invincible and modern classics beyond DC and Marvel"
          items={western ? otherWestern : null}
         
        />
      )}

      {western && !western.topRated?.length && filter !== 'anime' && (
        <div className="mx-auto w-full max-w-[1440px] px-4 py-8 sm:px-6 lg:px-10">
          <EmptyState
            title="Western ratings unreachable"
            description="TVmaze could not be reached right now. It returns automatically."
          />
        </div>
      )}

    </div>
  );
}

function WesternTopRow({ eyebrow, title, description, items, onOpen }) {
  return (
    <section className="mx-auto w-full max-w-[1440px] px-4 py-7 sm:px-6 lg:px-10" data-reveal>
      <SectionHeading eyebrow={eyebrow} title={title} description={description} />
      {items ? (
        items.length ? (
          <div className="scrollbar-none -mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-2 sm:-mx-6 sm:px-6 lg:-mx-10 lg:px-10">
            {items.map((show, index) => (
              <WesternCard key={show.id} show={show} rank={index + 1} />
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted">No rated titles in this category yet.</p>
        )
      ) : (
        <SkeletonRow />
      )}
    </section>
  );
}
