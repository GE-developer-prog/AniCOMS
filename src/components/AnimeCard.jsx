import { Link } from 'react-router-dom';
import { useWatchlist } from '../context/AppProviders.jsx';
import { useTrailer } from './TrailerModal.jsx';
import { animeTitle, classNames, formatLabel, placeholderGradient, scoreLabel } from '../utils/format.js';
import { isYouTubeTrailer } from '../services/youtube.js';

export function PosterArt({ anime, className, eager = false }) {
  const cover = anime.coverImage?.extraLarge || anime.coverImage?.large;
  if (cover) {
    // Crunchyroll/Netflix-style clarity: serve the largest AniList cover,
    // let the browser pick via srcSet, and never stretch the artwork.
    const widthOf = (url, fallback) => url?.match(/\/w(\d+)\//)?.[1] || fallback;
    const srcSet = [
      anime.coverImage?.large &&
        `${anime.coverImage.large} ${widthOf(anime.coverImage.large, 230)}w`,
      anime.coverImage?.extraLarge &&
        `${anime.coverImage.extraLarge} ${widthOf(anime.coverImage.extraLarge, 460)}w`,
    ]
      .filter(Boolean)
      .join(', ');
    return (
      <img
        src={cover}
        srcSet={srcSet || undefined}
        sizes="(max-width: 640px) 46vw, (max-width: 1280px) 200px, 230px"
        alt={`${animeTitle(anime)} poster`}
        loading={eager ? 'eager' : 'lazy'}
        fetchPriority={eager ? 'high' : 'auto'}
        decoding="async"
        draggable={false}
        className={classNames('h-full w-full select-none object-cover object-center', className)}
        onError={(event) => {
          event.currentTarget.removeAttribute('srcset');
          event.currentTarget.src = '/images/placeholders/poster-placeholder.svg';
        }}
      />
    );
  }
  // Branded gradient art when AniList has no poster (or offline preview mode).
  return (
    <div
      className={classNames('relative flex h-full w-full flex-col items-center justify-center gap-2 p-4 text-center', className)}
      style={{ background: placeholderGradient(anime.id) }}
      role="img"
      aria-label={`${animeTitle(anime)} artwork unavailable`}
    >
      <img src="/images/brand/anicoms-icon.svg" alt="" className="h-12 w-12 opacity-90" loading="lazy" />
      <span className="font-display text-sm font-bold leading-snug text-white drop-shadow">
        {animeTitle(anime)}
      </span>
      <span className="text-[10px] font-semibold uppercase tracking-[0.24em] text-white/70">
        {anime.isOfflinePreview ? 'Offline preview' : 'Artwork unavailable'}
      </span>
    </div>
  );
}

export function SaveButton({ anime, className }) {
  const { isSaved, toggle } = useWatchlist();
  const saved = isSaved(anime.id);
  return (
    <button
      type="button"
      aria-label={saved ? `Remove ${animeTitle(anime)} from My List` : `Add ${animeTitle(anime)} to My List`}
      aria-pressed={saved}
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        toggle(anime);
      }}
      className={classNames(
        'grid h-9 w-9 place-items-center rounded-full text-sm backdrop-blur-md transition duration-300 hover:scale-110 active:scale-95',
        saved
          ? 'bg-brand-gradient btn-shine text-white shadow-glow-purple'
          : 'bg-ink/60 text-white hover:bg-ink/85',
        className,
      )}
    >
      <i className={saved ? 'fa-solid fa-bookmark' : 'fa-regular fa-bookmark'} aria-hidden="true" />
    </button>
  );
}

export default function AnimeCard({ anime, rank, className }) {
  const { openTrailer } = useTrailer();
  const score = scoreLabel(anime.averageScore);
  const hasTrailer = isYouTubeTrailer(anime.trailer);

  return (
    <article
      className={classNames(
        'group relative w-[162px] shrink-0 snap-start sm:w-[186px] lg:w-[204px]',
        className,
      )}
    >
      <Link
        to={['MANGA','NOVEL','ONE_SHOT'].includes(anime.format) ? `/manga/${anime.id}` : `/anime/${anime.id}`}
        className="anime-card-poster block overflow-hidden rounded-2xl bg-card shadow-card ring-1 ring-white/5 transition duration-500 hover:-translate-y-2"
        aria-label={`View details for ${animeTitle(anime)}`}
      >
        <div className="relative aspect-[2/3] overflow-hidden">
          <div className="h-full w-full transition duration-700 group-hover:scale-[1.06]">
            <PosterArt anime={anime} />
          </div>
          {/* Only a whisper of shade at the very bottom for the badges —
              the poster itself stays bright and fully visible. */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-ink/70 to-transparent" />

          {rank && (
            <>
              <span className="absolute left-2 top-2 rounded-lg bg-ink/70 px-2 py-1 font-display text-xs font-bold text-brand-blue backdrop-blur-md">
                #{rank}
              </span>
              {/* Giant outlined ranking numeral overlapping the poster base */}
              <span
                className="rank-numeral pointer-events-none absolute -bottom-3 left-0 font-display text-[92px] font-black leading-none"
                aria-hidden="true"
              >
                {rank}
              </span>
            </>
          )}
          {anime.status && !(anime.status === 'RELEASING' && anime.nextAiringEpisode) && (
            <span className="absolute right-2 top-2 rounded-full bg-ink/70 px-2 py-1 text-[10px] font-black uppercase tracking-wide text-zinc-300 backdrop-blur-md">
              {anime.status === 'NOT_YET_RELEASED'
                ? `Coming soon${anime.startDate?.year ? ` · ${[anime.startDate.day, anime.startDate.month, anime.startDate.year].filter(Boolean).join('/')}` : ''}`
                : anime.status === 'HIATUS' ? 'On hiatus' : 'Not airing'}
            </span>
          )}
          {anime.status === 'RELEASING' && anime.nextAiringEpisode && (
            <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-full bg-emerald-500/90 px-2 py-1 text-[10px] font-black uppercase tracking-wide text-white backdrop-blur-md">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" aria-hidden="true" />
              Airing
            </span>
          )}
          {anime.nextAiringEpisode?.episode && (
            <span
              className={`absolute left-2 ${rank ? 'top-10' : 'top-2'} inline-flex items-center gap-1 rounded-full bg-emerald-500/85 px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-white backdrop-blur-md`}
            >
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" aria-hidden="true" />
              Ep {anime.nextAiringEpisode.episode} soon
            </span>
          )}
          {score && (
            <span className={`absolute bottom-2 ${rank ? 'right-2' : 'left-2'} inline-flex items-center gap-1 rounded-full bg-ink/70 px-2 py-1 text-[11px] font-bold backdrop-blur-md`}>
              <i className="fa-solid fa-star text-amber-300" aria-hidden="true" />
              {score}
            </span>
          )}
          {/* Centre play button blooms in on hover — Netflix style */}
          <span
            className="pointer-events-none absolute inset-0 grid place-items-center opacity-0 transition duration-300 group-hover:opacity-100"
            aria-hidden="true"
          >
            <span className="bg-brand-gradient btn-shine grid h-14 w-14 scale-75 place-items-center rounded-full text-lg text-white shadow-glow-purple transition duration-300 group-hover:scale-100">
              <i className="fa-solid fa-play ml-0.5" />
            </span>
          </span>
          {hasTrailer && (
            <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-full bg-ink/70 px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-white backdrop-blur-md">
              <i className="fa-brands fa-youtube text-rose-400" aria-hidden="true" />
              Trailer
            </span>
          )}
        </div>
      </Link>

      <SaveButton anime={anime} className="absolute right-2 top-2 z-10" />

      <div className="px-0.5 pt-2.5">
        <Link to={['MANGA','NOVEL','ONE_SHOT'].includes(anime.format) ? `/manga/${anime.id}` : `/anime/${anime.id}`} className="block">
          <h3 className="line-clamp-2 min-h-[2.5em] text-[13.5px] font-semibold leading-snug transition group-hover:text-brand-blue sm:text-sm">
            {animeTitle(anime)}
          </h3>
        </Link>
        <p className="mt-1 flex flex-wrap items-center gap-x-2 text-[11.5px] text-muted">
          {anime.seasonYear && <span>{anime.seasonYear}</span>}
          <span className="rounded border border-white/15 px-1 py-px text-[10px] font-semibold uppercase tracking-wide">
            {formatLabel(anime.format)}
          </span>
          {anime.episodes ? <span>{anime.episodes} eps</span> : null}
        </p>
        {anime.genres?.length > 0 && (
          <p className="mt-1 line-clamp-1 text-[11.5px] text-muted/80">{anime.genres.slice(0, 3).join(' · ')}</p>
        )}
        {hasTrailer && (
          <button
            type="button"
            onClick={() => openTrailer(anime)}
            className="mt-1.5 text-[11.5px] font-semibold text-brand-blue transition hover:text-white"
          >
            <i className="fa-solid fa-play mr-1 text-[9px]" aria-hidden="true" />
            Watch trailer
          </button>
        )}
      </div>
    </article>
  );
}
