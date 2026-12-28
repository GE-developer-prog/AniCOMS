import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { shareUrl } from '../utils/share.js';
import { EmptyState } from '../components/States.jsx';
import StaffRow from '../components/StaffRow.jsx';
import { useTrailer } from '../components/TrailerModal.jsx';
import { fetchPartnerMovie, fetchWesternSections, fetchWesternTrailer } from '../services/tvmaze.js';
import WesternRow from '../components/WesternRow.jsx';
import { fetchWatchProviders } from '../services/tmdb.js';
import { useToast, useWatchlist } from '../context/AppProviders.jsx';

/**
 * AniCOMS page for partner animated movies (iTunes / TMDB) — the titles
 * TVmaze does not carry, like Spider-Verse or The Incredibles. Tapping a
 * movie anywhere in AniCOMS lands here, never on an outside site.
 */
export default function WesternMovieDetails() {
  const { movieId } = useParams();
  const navigate = useNavigate();
  const [movie, setMovie] = useState(null);
  const [status, setStatus] = useState('loading');
  const { toggle, isSaved } = useWatchlist();
  const { openTrailer } = useTrailer();
  const toast = useToast();
  const [trailerLoading, setTrailerLoading] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [providers, setProviders] = useState([]);
  const [related, setRelated] = useState([]);

  useEffect(() => {
    let alive = true;
    setStatus('loading');
    fetchPartnerMovie(movieId)
      .then((data) => {
        if (!alive) return;
        if (!data) {
          setStatus('missing');
          return;
        }
        setMovie(data);
        setStatus('ready');
        const match = /^tmdb-(movie|tv)-(\d+)$/.exec(data.id || '');
        if (match) fetchWatchProviders(match[1], match[2], 'NG', data.title).then((list) => alive && setProviders(list));
        fetchWesternSections().then((sections) => {
          if (!alive) return;
          const pool = [...(sections.movies || []), ...sections.dc, ...sections.marvel, ...sections.hits]
            .filter((x, i, arr) => arr.findIndex((y) => y.id === x.id) === i && x.id !== data.id);
          const scored = pool
            .map((x) => ({ x, score: (x.genres || []).filter((g) => (data.genres || []).includes(g) && g !== 'Animation').length * 10 + (x.rating || 0) }))
            .filter((v) => v.score > 0)
            .sort((a, b) => b.score - a.score)
            .slice(0, 14)
            .map((v) => v.x);
          setRelated(scored);
        }).catch(() => {});
      })
      .catch(() => alive && setStatus('missing'));
    return () => {
      alive = false;
    };
  }, [movieId]);

  if (status === 'loading') {
    return (
      <div className="mx-auto w-full max-w-[1200px] px-4 pb-20 pt-32 sm:px-6 lg:px-10">
        <div className="skeleton-surface h-10 w-72 rounded-full" />
        <div className="mt-8 flex gap-6">
          <div className="skeleton-surface aspect-[2/3] w-44 rounded-3xl" />
          <div className="flex-1">
            <div className="skeleton-surface h-5 w-3/4 rounded-full" />
            <div className="skeleton-surface mt-4 h-4 w-full rounded-full" />
            <div className="skeleton-surface mt-3 h-4 w-2/3 rounded-full" />
          </div>
        </div>
      </div>
    );
  }

  if (status === 'missing' || !movie) {
    return (
      <div className="mx-auto w-full max-w-[900px] px-4 pb-20 pt-32 sm:px-6">
        <EmptyState
          title="Movie not found"
          message="This animated movie could not be loaded from its source. It may have moved or the connection dropped."
          actionLabel="Back to Western"
          onAction={() => navigate('/western')}
        />
      </div>
    );
  }

  const saved = isSaved(movie.id);
  const saveItem = {
    id: movie.id,
    title: { english: movie.title },
    coverImage: { extraLarge: movie.image, large: movie.image },
    bannerImage: movie.backdrop || movie.image,
    averageScore: movie.rating ? Math.round(movie.rating * 10) : null,
    format: 'MOVIE',
    seasonYear: movie.year ? Number(movie.year) : null,
    genres: movie.genres,
    western: true,
  };

  const share = async () => {
    try {
      const result = await shareUrl({ title: `${movie.title} — AniCOMS`, url: window.location.href });
      if (result === 'copied') toast.success('Link copied', 'Share this movie with anyone.');
    } catch {
      toast.info('Share cancelled', 'The link was not shared.');
    }
  };

  return (
    <div className="pb-20">
      <section className="relative overflow-hidden pt-28">
        {(movie.backdrop || movie.image) && (
          <img
            src={movie.backdrop || movie.image}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 h-full w-full scale-105 object-cover object-[center_18%]"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-ink/55 via-ink/35 to-ink" />
        <div className="absolute inset-0 bg-gradient-to-r from-ink/70 via-transparent to-transparent" />
        <div className="relative mx-auto w-full max-w-[1200px] px-4 sm:px-6 lg:px-10">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="glass inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-bold transition hover:border-brand-blue/60 hover:text-brand-blue"
          >
            <i className="fa-solid fa-arrow-left" aria-hidden="true" />
            Back
          </button>
          <div className="mt-7 flex flex-col gap-7 sm:flex-row">
            {movie.image && (
              <div className="flex shrink-0 items-start gap-5">
                <img
                  src={movie.image}
                  alt={`${movie.title} poster`}
                  className="aspect-[2/3] w-36 rounded-[24px] object-cover shadow-glow-purple ring-1 ring-white/25 sm:w-52"
                />
                {movie.rating && (
                  <div className="pb-2 text-center">
                    <div
                      className="grid h-24 w-24 place-items-center rounded-full sm:h-28 sm:w-28"
                      style={{
                        background: `conic-gradient(#00ABF0 0%, #8B5CF6 ${movie.rating * 10}%, rgb(255 255 255 / 0.14) ${movie.rating * 10}%)`,
                      }}
                    >
                      <div className="grid h-[78px] w-[78px] place-items-center rounded-full bg-ink/85 backdrop-blur-md sm:h-[92px] sm:w-[92px]">
                        <span className="font-display text-2xl font-black text-white">
                          {movie.rating.toFixed(1)}
                        </span>
                      </div>
                    </div>
                    <p className="mt-2 text-[10px] font-black uppercase tracking-[0.22em] text-zinc-300">
                      TMDB score
                    </p>
                  </div>
                )}
              </div>
            )}
            <div className="min-w-0">
              <p className="text-[11px] font-black uppercase tracking-[0.28em] text-brand-blue">
                Western Animation · {movie.status}{movie.network ? ` · ${movie.network}` : ''}
              </p>
              <h1 className="mt-2 font-display text-4xl font-black leading-tight sm:text-5xl">
                {movie.title}
              </h1>
              <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-sm text-muted">
                {movie.rating && (
                  <span className="font-black text-amber-300">
                    <i className="fa-solid fa-star mr-1" aria-hidden="true" />
                    {movie.rating.toFixed(1)} / 10
                  </span>
                )}
                {movie.year && <span>{movie.year}</span>}
                {movie.runtime && <span>{movie.runtime} min</span>}
                {movie.advisory && <span>{movie.advisory}</span>}
                {movie.genres.length > 0 && <span>{movie.genres.join(' · ')}</span>}
                {movie.director && <span>Dir. {movie.director}</span>}
                {movie.studios && <span>Studio: {movie.studios}</span>}
                <span>Status: {movie.premiered && movie.premiered > new Date().toISOString().slice(0, 10) ? 'Coming soon' : (movie.releaseStatus === 'Ended' || movie.releaseStatus === 'Canceled' ? 'Finished' : movie.releaseStatus || 'Released')}</span>
                {movie.origin && <span>Origin: {movie.origin}</span>}
              </p>
              {movie.summary && (
                <p className="mt-4 max-w-3xl leading-relaxed text-muted">{movie.summary}</p>
              )}
              <div className="mt-7 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => toggle(saveItem)}
                  className="bg-brand-gradient btn-shine inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-bold text-white shadow-glow-purple transition hover:brightness-110 active:scale-95"
                >
                  <i className={saved ? 'fa-solid fa-bookmark' : 'fa-regular fa-bookmark'} aria-hidden="true" />
                  {saved ? 'Saved to My List' : 'Add to My List'}
                </button>
                <button
                  type="button"
                  disabled={trailerLoading}
                  onClick={async () => {
                    if (movie.trailerKey) {
                      openTrailer({ title: { english: movie.title }, trailer: { id: movie.trailerKey, site: 'youtube' } });
                      return;
                    }
                    setTrailerLoading(true);
                    const key = await fetchWesternTrailer(movie).catch(() => null);
                    setTrailerLoading(false);
                    if (key) {
                      openTrailer({ title: { english: movie.title }, trailer: { id: key, site: 'youtube' } });
                    } else if (movie.previewUrl) {
                      setShowPreview((value) => !value);
                    } else {
                      toast.info('No in-app trailer found', 'Opening a YouTube search for the official trailer.');
                      window.open(`https://www.youtube.com/results?search_query=${encodeURIComponent(`${movie.title} official trailer`)}`, '_blank', 'noopener,noreferrer');
                    }
                  }}
                  className="glass inline-flex items-center gap-2 rounded-full px-5 py-3 text-sm font-bold transition hover:border-rose-400/60 hover:text-rose-300 disabled:opacity-60"
                >
                  <i className={trailerLoading ? 'fa-solid fa-circle-notch animate-spin text-rose-400' : 'fa-brands fa-youtube text-rose-400'} aria-hidden="true" />
                  {trailerLoading ? 'Finding trailer…' : 'Watch trailer'}
                </button>
                <button
                  type="button"
                  onClick={share}
                  className="glass inline-flex items-center gap-2 rounded-full px-5 py-3 text-sm font-bold transition hover:border-brand-blue/60 hover:text-brand-blue"
                >
                  <i className="fa-solid fa-share-nodes" aria-hidden="true" />
                  Share
                </button>
                <Link
                  to="/platforms"
                  className="glass inline-flex items-center gap-2 rounded-full px-5 py-3 text-sm font-bold transition hover:border-brand-purple/60 hover:text-brand-purple"
                >
                  <i className="fa-solid fa-download" aria-hidden="true" />
                  Where to download
                </Link>
              </div>
              {providers.length > 0 && (
                <div className="mt-6">
                  <p className="text-[11px] font-black uppercase tracking-[0.24em] text-brand-blue">Where to watch legally</p>
                  <div className="mt-3 flex flex-wrap gap-2.5">
                    {providers.map((provider) => (
                      <a key={provider.id} href={provider.url || '/platforms'} target="_blank" rel="noopener noreferrer" className="glass inline-flex items-center justify-center rounded-full p-1.5 transition hover:border-brand-blue/60" title={provider.name} aria-label={`Watch on ${provider.name}`}>
                        <img src={provider.logo} alt="" loading="lazy" onError={(event) => { event.currentTarget.closest('a')?.remove(); }} className="h-11 w-11 shrink-0 rounded-full object-cover" />
                      </a>
                    ))}
                  </div>
                  <p className="mt-2 text-xs text-muted">Availability by country via TMDB/JustWatch. Platforms page and Where to download stay available.</p>
                </div>
              )}
              <p className="mt-5 text-xs text-muted">
                {movie.source === 'tmdb'
                  ? 'Data from TMDB. This product uses the TMDB API but is not endorsed or certified by TMDB.'
                  : 'Movie data from the iTunes catalogue.'}
              </p>
            </div>
          </div>
        </div>
      </section>

      {showPreview && movie.previewUrl && (
        <section className="mx-auto w-full max-w-[1200px] px-4 pt-10 sm:px-6 lg:px-10">
          <h2 className="font-display text-2xl font-black">Trailer preview</h2>
          <video
            src={movie.previewUrl}
            controls
            autoPlay
            playsInline
            className="mt-5 aspect-video w-full rounded-3xl bg-black ring-1 ring-white/10"
          />
        </section>
      )}

      {movie.cast.length > 0 && (
        <section className="mx-auto w-full max-w-[1200px] px-4 pt-12 sm:px-6 lg:px-10">
          <h2 className="font-display text-2xl font-black">
            <i className="fa-solid fa-microphone-lines mr-2.5 text-brand-purple" aria-hidden="true" />
            Cast & Voice Actors
          </h2>
          <p className="mt-1.5 text-sm text-muted">
            Real photos, real names and the character each person voices in {movie.title}.
          </p>
          <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {movie.cast.map((person) => (
              <article
                key={`${person.id}-${person.character}`}
                className="overflow-hidden rounded-3xl bg-card ring-1 ring-white/[0.06] transition hover:-translate-y-1 hover:ring-brand-purple/50"
              >
                {person.image ? (
                  <img
                    src={person.image}
                    alt={person.name}
                    loading="lazy"
                    className="aspect-[3/4] w-full object-cover"
                  />
                ) : (
                  <div className="grid aspect-[3/4] w-full place-items-center bg-ink-2 text-3xl text-muted">
                    <i className="fa-solid fa-user" aria-hidden="true" />
                  </div>
                )}
                <div className="p-3.5">
                  <p className="truncate text-sm font-bold">{person.name}</p>
                  {person.character && (
                    <p className="mt-0.5 truncate text-xs text-muted">as {person.character}</p>
                  )}
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
      <StaffRow people={movie.crew || []} />
      {related.length > 0 && (
        <div className="mx-auto w-full max-w-[1200px] px-4 pb-16 pt-12 sm:px-6 lg:px-10">
          <WesternRow
            eyebrow="More like this"
            title={`Related to ${movie.title}`}
            description="Similar cartoon, DC and Marvel picks matched by real genres and ratings from the APIs."
            items={related}
          />
        </div>
      )}
    </div>
  );
}
