import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PosterArt } from './AnimeCard.jsx';
import { searchAnime, searchManga, mangaKindLabel } from '../services/anilist.js';
import { searchWestern, westernShowPath } from '../services/tvmaze.js';
import { fallbackAnime } from '../data/fallbackAnime.js';
import { animeTitle, classNames, scoreLabel } from '../utils/format.js';
import { useTheme } from '../context/AppProviders.jsx';

const QUICK_ACTIONS = [
  { label: 'Explore anime', icon: 'fa-solid fa-compass', to: '/explore' },
  { label: 'Anime movies', icon: 'fa-solid fa-clapperboard', to: '/movies' },
  { label: 'Take the recommendation quiz', icon: 'fa-solid fa-wand-magic-sparkles', to: '/recommendations' },
  { label: 'Watch trailers', icon: 'fa-solid fa-play', to: '/trailers' },
  { label: 'My List', icon: 'fa-solid fa-bookmark', to: '/my-list' },
  { label: 'Legal platforms', icon: 'fa-solid fa-tv', to: '/platforms' },
  { label: 'Latest anime news', icon: 'fa-solid fa-newspaper', to: '/news' },
  { label: 'Western animation (DC & Marvel)', icon: 'fa-solid fa-mask', to: '/western' },
];

/**
 * Ctrl/Cmd+K command palette — live anime search plus quick actions.
 * Pure frontend: AniList search with a built-in catalogue fallback.
 */
export default function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [highlight, setHighlight] = useState(0);
  const inputRef = useRef(null);
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();

  const close = useCallback(() => {
    setOpen(false);
    setQuery('');
    setResults([]);
    setHighlight(0);
  }, []);

  useEffect(() => {
    const onKey = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setOpen((value) => !value);
      }
      if (event.key === 'Escape') close();
    };
    const onOpen = () => setOpen(true);
    window.addEventListener('keydown', onKey);
    window.addEventListener('anicoms:open-search', onOpen);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('anicoms:open-search', onOpen);
    };
  }, [close]);

  useEffect(() => {
    if (open) {
      document.body.style.overflow = 'hidden';
      setTimeout(() => inputRef.current?.focus(), 60);
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      return undefined;
    }
    setSearching(true);
    const timer = setTimeout(async () => {
      const [live, western, manga] = await Promise.all([
        searchAnime(query, 5).catch(() => []),
        searchWestern(query).catch(() => []),
        searchManga(query, 5).catch(() => []),
      ]);
      const animeFound = live.length
        ? live
        : fallbackAnime.filter((anime) =>
            animeTitle(anime).toLowerCase().includes(query.trim().toLowerCase()),
          );
      setResults([
        ...animeFound.slice(0, 5).map((anime) => ({ kind: 'anime', anime })),
        ...western.slice(0, 5).map((show) => ({ kind: 'western', show })),
        ...manga.slice(0, 5).map((anime) => ({ kind: 'manga', anime })),
      ]);
      setHighlight(0);
      setSearching(false);
    }, 320);
    return () => clearTimeout(timer);
  }, [query]);

  if (!open) return null;

  const choose = (result) => {
    close();
    if (result.kind === 'western') navigate(westernShowPath(result.show));
    else if (result.kind === 'manga') navigate(`/manga/${result.anime.id}`);
    else navigate(`/anime/${result.anime.id}`);
  };

  return (
    <div
      className="fixed inset-0 z-[128] bg-ink/70 p-3 pt-[10dvh] backdrop-blur-md animate-fade-in sm:p-6 sm:pt-[12dvh]"
      role="presentation"
      onClick={close}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Search AniCOMS"
        className="ring-gradient mx-auto w-full max-w-xl overflow-hidden rounded-[26px] shadow-card animate-pop-in"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-white/10 px-5 py-4">
          <i className="fa-solid fa-magnifying-glass text-brand-blue" aria-hidden="true" />
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'ArrowDown') {
                event.preventDefault();
                setHighlight((h) => Math.min(results.length - 1, h + 1));
              }
              if (event.key === 'ArrowUp') {
                event.preventDefault();
                setHighlight((h) => Math.max(0, h - 1));
              }
              if (event.key === 'Enter' && results[highlight]) choose(results[highlight]);
            }}
            placeholder="Search anime or western animation…"
            aria-label="Search anime and western animation"
            className="w-full bg-transparent text-[16px] outline-none placeholder:text-zinc-500"
          />
          {searching && (
            <i className="fa-solid fa-circle-notch fa-spin text-brand-blue" aria-hidden="true" />
          )}
          <kbd className="shrink-0 rounded-md border border-white/15 px-2 py-1 text-[10px] font-bold text-muted">
            ESC
          </kbd>
        </div>

        <div className="max-h-[52dvh] overflow-y-auto p-2.5">
          {results.length > 0 && (
            <ul aria-label="Anime results">
              {results.map((result, index) => {
                const anime = result.kind !== 'western' ? result.anime : null;
                const show = result.kind === 'western' ? result.show : null;
                return (
                <li key={anime ? `a-${anime.id}` : `w-${show.id}`}>
                  <button
                    type="button"
                    onMouseEnter={() => setHighlight(index)}
                    onClick={() => choose(result)}
                    className={classNames(
                      'flex w-full items-center gap-3.5 rounded-2xl p-2.5 text-left transition',
                      index === highlight ? 'bg-brand-purple/20' : 'hover:bg-white/[0.05]',
                    )}
                  >
                    <span className="h-16 w-11 shrink-0 overflow-hidden rounded-lg">
                      {anime ? <PosterArt anime={anime} /> : show.image ? <img src={show.image} alt="" className="h-full w-full object-cover" /> : null}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="line-clamp-1 font-display text-[15px] font-bold">
                        {anime ? animeTitle(anime) : show.title}
                      </span>
                      <span className="mt-0.5 block text-xs text-muted">
                        {anime
                          ? [result.kind === 'manga' ? mangaKindLabel(anime) : 'Anime', anime.seasonYear || anime.startDate?.year, anime.genres?.slice(0, 3).join(' · ')].filter(Boolean).join(' · ')
                          : ['Western', show.year, show.genres?.slice(0, 3).join(' · ')].filter(Boolean).join(' · ')}
                      </span>
                    </span>
                    {anime && scoreLabel(anime.averageScore) && (
                      <span className="shrink-0 text-sm font-bold text-amber-400">
                        <i className="fa-solid fa-star mr-1 text-xs" aria-hidden="true" />
                        {scoreLabel(anime.averageScore)}
                      </span>
                    )}
                  </button>
                </li>
                );
              })}
            </ul>
          )}

          {query.trim() && !searching && results.length === 0 && (
            <p className="px-4 py-8 text-center text-sm text-muted">
              Nothing found for “{query}”. Try another title.
            </p>
          )}

          {!query.trim() && (
            <>
              <p className="px-3 pb-1.5 pt-2 text-[11px] font-bold uppercase tracking-[0.22em] text-muted">
                Quick actions
              </p>
              <ul>
                {QUICK_ACTIONS.map((action) => (
                  <li key={action.to}>
                    <button
                      type="button"
                      onClick={() => {
                        close();
                        navigate(action.to);
                      }}
                      className="flex w-full items-center gap-3.5 rounded-2xl px-3.5 py-3 text-left text-sm font-semibold transition hover:bg-white/[0.05]"
                    >
                      <i className={`${action.icon} w-5 text-center text-brand-blue`} aria-hidden="true" />
                      {action.label}
                      <i className="fa-solid fa-chevron-right ml-auto text-[10px] text-muted" aria-hidden="true" />
                    </button>
                  </li>
                ))}
                <li>
                  <button
                    type="button"
                    onClick={() => {
                      toggleTheme();
                      close();
                    }}
                    className="flex w-full items-center gap-3.5 rounded-2xl px-3.5 py-3 text-left text-sm font-semibold transition hover:bg-white/[0.05]"
                  >
                    <i
                      className={`${theme === 'dark' ? 'fa-solid fa-sun' : 'fa-solid fa-moon'} w-5 text-center text-amber-400`}
                      aria-hidden="true"
                    />
                    Switch to {theme === 'dark' ? 'light' : 'dark'} mode
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => {
                      close();
                      window.dispatchEvent(new Event('anicoms:open-ani'));
                    }}
                    className="flex w-full items-center gap-3.5 rounded-2xl px-3.5 py-3 text-left text-sm font-semibold transition hover:bg-white/[0.05]"
                  >
                    <i className="fa-solid fa-robot w-5 text-center text-brand-purple" aria-hidden="true" />
                    Ask Ani, the AI guide
                  </button>
                </li>
              </ul>
            </>
          )}
        </div>

        <p className="border-t border-white/10 px-5 py-3 text-center text-[11px] text-muted">
          <kbd className="font-bold">↑↓</kbd> navigate · <kbd className="font-bold">Enter</kbd> open ·{' '}
          <kbd className="font-bold">Ctrl+K</kbd> anywhere to search
        </p>
      </div>
    </div>
  );
}
