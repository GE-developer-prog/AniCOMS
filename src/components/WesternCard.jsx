import { useNavigate } from 'react-router-dom';
import { isAiringNow, westernShowPath } from '../services/tvmaze.js';

export default function WesternCard({ show, rank, onOpen, className = '' }) {
  const navigate = useNavigate();
  const open = () => { if (onOpen) onOpen(show); else navigate(westernShowPath(show)); };
  return (
    <article className={`group relative w-[162px] shrink-0 snap-start sm:w-[186px] lg:w-[204px] ${className}`}>
      <button
        type="button"
        onClick={open}
        className="anime-card-poster block w-full overflow-hidden rounded-2xl bg-card text-left shadow-card ring-1 ring-white/5 transition duration-500 hover:-translate-y-2"
        aria-label={`View details for ${show.title}`}
      >
        <div className="relative aspect-[2/3] overflow-hidden">
          {show.image ? (
            <img
              src={show.image}
              alt={`${show.title} poster`}
              loading="lazy"
              className="h-full w-full object-cover object-center transition duration-700 group-hover:scale-[1.06]"
            />
          ) : (
            <div className="bg-brand-gradient grid h-full w-full place-items-center">
              <i className="fa-solid fa-tv text-4xl text-white/85" aria-hidden="true" />
            </div>
          )}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-ink/70 to-transparent" />
          {rank && (
            <>
              <span className="absolute left-2 top-2 rounded-lg bg-ink/70 px-2 py-1 font-display text-xs font-bold text-brand-blue backdrop-blur-md">
                #{rank}
              </span>
              <span
                className="rank-numeral pointer-events-none absolute -bottom-3 left-0 font-display text-[92px] font-black leading-none"
                aria-hidden="true"
              >
                {rank}
              </span>
            </>
          )}
          {show.status && !isAiringNow(show) && (
            <span className="absolute right-2 top-2 rounded-full bg-ink/70 px-2 py-1 text-[10px] font-black uppercase tracking-wide text-zinc-300 backdrop-blur-md">
              {show.status === 'In Development' || (show.premiered && show.premiered > new Date().toISOString().slice(0, 10)) || (show.nextEpisodeAirdate && (new Date(show.nextEpisodeAirdate) - new Date()) / 86400000 > 21) ? `Coming soon${(show.premiered && show.premiered > new Date().toISOString().slice(0, 10)) ? ` · ${show.premiered}` : show.nextEpisodeAirdate ? ` · ${show.nextEpisodeAirdate}` : ''}` : show.status === 'Movie' ? 'Movie' : show.status === 'Ended' ? 'Finished' : 'Not airing'}
            </span>
          )}
          {isAiringNow(show) && (
            <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-full bg-emerald-500/85 px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-white backdrop-blur-md">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" aria-hidden="true" />
              Airing
            </span>
          )}
          {show.rating && (
            <span className={`absolute bottom-2 ${rank ? 'right-2' : 'left-2'} inline-flex items-center gap-1 rounded-full bg-ink/70 px-2 py-1 text-[11px] font-bold text-white backdrop-blur-md`}>
              <i className="fa-solid fa-star text-amber-300" aria-hidden="true" />
              {show.rating.toFixed(1)}
            </span>
          )}
        </div>
      </button>
      <h3 className="mt-3 line-clamp-2 min-h-[40px] text-[15px] font-bold leading-snug">{show.title}</h3>
      <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
        {show.year && <span>{show.year}</span>}
        <span className="rounded-md bg-white/[0.07] px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide">
          Western
        </span>
        {show.network && <span>{show.network}</span>}
      </p>
      {show.genres.length > 0 && (
        <p className="mt-1 line-clamp-1 text-xs text-muted">{show.genres.slice(0, 3).join(' · ')}</p>
      )}
    </article>
  );
}
