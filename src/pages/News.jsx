import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import NewsCard from '../components/NewsCard.jsx';
import PageHero from '../components/PageHero.jsx';
import { fallbackAnime } from '../data/fallbackAnime.js';
import { SearchBar } from '../components/SearchAndFilters.jsx';
import { EmptyState, ErrorState, SectionHeading } from '../components/States.jsx';
import { fetchAnimeNews } from '../services/news.js';
import { useOnline, useToast } from '../context/AppProviders.jsx';
import { useReveal } from '../hooks/useReveal.js';
import useAutoRefresh from '../hooks/useAutoRefresh.js';
import { classNames } from '../utils/format.js';

export default function News() {
  const [items, setItems] = useState(null);
  const [status, setStatus] = useState('loading');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [searchParams] = useSearchParams();
  const [kind, setKind] = useState(searchParams.get('kind') === 'western' ? 'western' : 'anime'); // anime | western
  const { isOnline } = useOnline();
  const toast = useToast();

  const load = useCallback(async () => {
    try {
      setStatus('loading');
      const news = await fetchAnimeNews(30, kind);
      setItems(news);
      setStatus('ready');
    } catch {
      setStatus('error');
      toast.warning(
        'News unavailable',
        'The Anime News Network feed could not be reached. Everything else in AniCOMS still works.',
      );
    }
  }, [toast, kind]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (isOnline && status === 'error') load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOnline]);

  // Headlines refresh themselves — no backend, no redeploy.
  useAutoRefresh(load);

  const categories = useMemo(() => {
    const set = new Set(['All']);
    (items || []).forEach((item) => item.categories?.forEach((c) => set.add(c)));
    return [...set].slice(0, 8);
  }, [items]);

  const filtered = useMemo(() => {
    return (items || []).filter((item) => {
      const matchesCategory = category === 'All' || item.categories?.includes(category);
      const query = search.trim().toLowerCase();
      const matchesSearch =
        !query ||
        item.title.toLowerCase().includes(query) ||
        item.description.toLowerCase().includes(query);
      return matchesCategory && matchesSearch;
    });
  }, [items, category, search]);

  useReveal([status, filtered.length]);

  return (
    <main className="bg-grid-glow mx-auto w-full max-w-[1440px] px-4 pb-16 pt-28 sm:px-6 lg:px-10">
      <SectionHeading
        eyebrow={kind === 'western' ? 'Live from Cartoon Brew' : 'Live from Anime News Network'}
        title={kind === 'western' ? 'Western Animation News' : 'Anime News'}
        description={kind === 'western' ? 'DC, Marvel and western animation headlines from Cartoon Brew — updating automatically as news breaks. AniCOMS stays mostly anime; this is the western corner.' : 'The latest announcements, trailers, casting and release dates — updating automatically as news breaks. Headlines link to the full story on Anime News Network.'}
        action={
          status === 'ready' ? (
            <span className="glass inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm font-bold">
              <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" aria-hidden="true" />
              Live feed
            </span>
          ) : null
        }
      />

      {items?.length > 0 && (
        <div className="mb-7">
          <PageHero
            label="Top headlines"
            slides={items.slice(0, 5).map((item, i) => ({
              id: item.link,
              image: fallbackAnime[i % fallbackAnime.length]?.bannerImage,
              eyebrow: `Top headline · ${item.source || (kind === 'western' ? 'Cartoon Brew' : 'Anime News Network')}`,
              title: item.title,
              meta: (item.categories || []).join(' · '),
              description: item.description,
              href: item.link,
              cta: 'Read full story',
              external: true,
            }))}
          />
        </div>
      )}
      <div className="glass mb-5 inline-flex flex-wrap gap-1 rounded-full p-1.5" role="group" aria-label="Filter news type">
        {[
          ['anime', 'Anime News', 'fa-solid fa-dragon'],
          ['western', 'Western News', 'fa-solid fa-mask'],
        ].map(([value, label, icon]) => (
          <button
            key={value}
            type="button"
            onClick={() => {
              setKind(value);
              setCategory('All');
            }}
            aria-pressed={kind === value}
            className={classNames(
              'rounded-full px-4 py-2 text-sm font-bold transition active:scale-95 sm:px-5',
              kind === value
                ? 'bg-brand-gradient btn-shine text-white shadow-glow-purple'
                : 'text-muted hover:text-brand-blue',
            )}
          >
            <i className={`${icon} mr-2`} aria-hidden="true" />
            {label}
          </button>
        ))}
      </div>

      <div className="grid gap-4">
        <SearchBar value={search} onChange={setSearch} placeholder="Search headlines…" />
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter news by category">
          {categories.map((name) => (
            <button
              key={name}
              type="button"
              onClick={() => setCategory(name)}
              aria-pressed={category === name}
              className={classNames(
                'rounded-full px-4 py-2 text-sm font-bold transition active:scale-95',
                category === name
                  ? 'bg-brand-gradient btn-shine text-white shadow-glow-purple'
                  : 'glass hover:border-brand-blue/60 hover:text-brand-blue',
              )}
            >
              {name}
            </button>
          ))}
        </div>
      </div>

      {status === 'loading' && (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3" aria-label="Loading news">
          {Array.from({ length: 9 }).map((_, index) => (
            <div key={index} className="skeleton-surface h-52 rounded-3xl" aria-hidden="true" />
          ))}
        </div>
      )}

      {status === 'error' && (
        <div className="mt-8">
          <ErrorState
            title="News feed unreachable"
            message="AniCOMS could not reach the Anime News Network feed right now. Check your connection — headlines return automatically."
            onRetry={load}
          />
        </div>
      )}

      {status === 'ready' && filtered.length === 0 && (
        <div className="mt-8">
          <EmptyState
            illustration="/images/illustrations/empty-search.svg"
            title="No headlines match"
            message="Try a different search or category — new stories land throughout the day."
            actionLabel="Show all news"
            onAction={() => {
              setSearch('');
              setCategory('All');
            }}
          />
        </div>
      )}

      {status === 'ready' && filtered.length > 0 && (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => (
            <div key={item.link} data-reveal>
              <NewsCard item={item} />
            </div>
          ))}
        </div>
      )}

      <p className="mt-10 text-center text-xs text-muted">
        Headlines and summaries via the public{' '}
        <a
          href="https://www.animenewsnetwork.com"
          target="_blank"
          rel="noopener noreferrer"
          className="font-bold text-brand-blue hover:text-brand-purple"
        >
          Anime News Network
        </a>{' '}
        RSS feed. Full articles belong to ANN.
      </p>
    </main>
  );
}
