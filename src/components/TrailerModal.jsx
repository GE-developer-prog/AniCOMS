import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { animeTitle } from '../utils/format.js';
import { isYouTubeTrailer, youtubeEmbedUrl, youtubeWatchUrl } from '../services/youtube.js';

const TrailerContext = createContext(null);
export const useTrailer = () => useContext(TrailerContext);

/** Global trailer player — any card, hero or page can open it. */
export function TrailerProvider({ children }) {
  const [current, setCurrent] = useState(null); // { anime }

  const openTrailer = useCallback((anime) => {
    if (isYouTubeTrailer(anime?.trailer)) setCurrent({ anime });
  }, []);
  const closeTrailer = useCallback(() => setCurrent(null), []);

  useEffect(() => {
    if (!current) return undefined;
    const onKey = (event) => event.key === 'Escape' && closeTrailer();
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [current, closeTrailer]);

  const value = useMemo(() => ({ openTrailer, closeTrailer }), [openTrailer, closeTrailer]);
  const anime = current?.anime;

  return (
    <TrailerContext.Provider value={value}>
      {children}
      {anime && (
        <div
          className="fixed inset-0 z-[125] grid place-items-center bg-ink/85 p-3 backdrop-blur-md animate-fade-in sm:p-6"
          role="presentation"
          onClick={closeTrailer}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`${animeTitle(anime)} trailer`}
            className="w-full max-w-4xl animate-pop-in"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-brand-blue">
                  Official trailer
                </p>
                <h2 className="truncate font-display text-lg font-bold sm:text-xl">{animeTitle(anime)}</h2>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <a
                  href={youtubeWatchUrl(anime.trailer.id)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="glass hidden rounded-full px-4 py-2 text-xs font-semibold transition hover:bg-white/15 sm:block"
                >
                  <i className="fa-brands fa-youtube mr-1.5 text-rose-400" aria-hidden="true" />
                  Watch on YouTube
                </a>
                <button
                  type="button"
                  onClick={closeTrailer}
                  aria-label="Close trailer"
                  className="glass grid h-10 w-10 place-items-center rounded-full transition hover:bg-white/15"
                >
                  <i className="fa-solid fa-xmark" aria-hidden="true" />
                </button>
              </div>
            </div>
            <div className="ring-gradient relative aspect-video overflow-hidden rounded-3xl shadow-card">
              <iframe
                key={anime.trailer.id}
                src={youtubeEmbedUrl(anime.trailer.id, { autoplay: true })}
                title={`${animeTitle(anime)} — official trailer`}
                className="absolute inset-0 h-full w-full"
                allow="accelerometer; autoplay; encrypted-media; picture-in-picture"
                allowFullScreen
                loading="lazy"
              />
            </div>
            <p className="mt-3 text-center text-xs text-muted">
              Trailer streamed from the official YouTube upload referenced by AniList.
            </p>
          </div>
        </div>
      )}
    </TrailerContext.Provider>
  );
}
