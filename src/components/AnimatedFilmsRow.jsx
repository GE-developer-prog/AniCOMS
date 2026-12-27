import { Link } from 'react-router-dom';
import { SectionHeading } from './States.jsx';
import { westernShowPath } from '../services/tvmaze.js';
import { useWatchlist } from '../context/AppProviders.jsx';

export default function AnimatedFilmsRow({ items = [], description }) {
  const { toggle, isSaved } = useWatchlist();
  if (!items.length) return null;
  return (
    <section className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 lg:px-10" aria-label="Animated films">
      <SectionHeading
        eyebrow="Film corner"
        title="Animated Films"
        description={description}
        action={
          <Link to="/movies" className="glass shrink-0 rounded-full px-5 py-2.5 text-sm font-bold transition hover:border-brand-purple/60 hover:text-brand-purple">
            See all <i className="fa-solid fa-arrow-right ml-1 text-xs" aria-hidden="true" />
          </Link>
        }
      />
      <div className="no-scrollbar -mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-2 sm:-mx-6 sm:px-6 lg:-mx-10 lg:px-10">
        {items.map((movie) => {
          const saved = isSaved(movie.id);
          return (
            <article
              key={movie.id}
              className="group relative w-[82vw] max-w-[430px] shrink-0 snap-start overflow-hidden rounded-[28px] ring-1 ring-white/[0.08] transition duration-500 hover:-translate-y-1.5 hover:shadow-glow-purple hover:ring-brand-purple/60 sm:w-[430px]"
            >
              <Link to={westernShowPath(movie)} className="block" aria-label={movie.title}>
                <div className="relative aspect-[16/10] bg-card">
                  {movie.image && (
                    <img src={movie.image} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover object-[center_24%] transition duration-700 group-hover:scale-110" />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/35 to-transparent" />
                  {movie.rating > 0 && (
                    <span className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-black/55 px-3 py-1.5 text-sm font-black text-amber-300 backdrop-blur">
                      <i className="fa-solid fa-star text-xs" aria-hidden="true" /> {Number(movie.rating).toFixed(1)}
                    </span>
                  )}
                  <div className="absolute inset-x-0 bottom-0 p-5">
                    <span className="bg-brand-gradient inline-block rounded-full px-3 py-1 text-[10px] font-black uppercase tracking-[0.18em] text-white">Western</span>
                    {(() => {
                      const text = `${movie.title} ${movie.summary || ''}`.toLowerCase();
                      const franchise = /batman|superman|justice league|wonder woman|dc\b/.test(text) ? 'DC'
                        : /spider|avengers|x-men|marvel|iron man|hulk|thor/.test(text) ? 'Marvel'
                        : /pixar|toy story|coco|wall/.test(text) ? 'Pixar' : null;
                      return franchise ? (
                        <span className="ml-1.5 inline-block rounded-full border border-white/30 bg-black/40 px-3 py-1 text-[10px] font-black uppercase tracking-[0.18em] text-white backdrop-blur">{franchise}</span>
                      ) : null;
                    })()}
                    {!!movie.genres?.length && (
                      <span className="mt-2.5 flex flex-wrap gap-1.5">
                        {movie.genres.slice(0, 3).map((genre) => (
                          <span key={genre} className="rounded-full border border-white/25 bg-black/35 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur">{genre}</span>
                        ))}
                      </span>
                    )}
                    <h3 className="mt-2.5 truncate font-display text-2xl font-black text-white">{movie.title}</h3>
                    <p className="mt-1 text-sm font-semibold text-white/70">Movie{movie.year ? ` · ${movie.year}` : ''}</p>
                  </div>
                </div>
              </Link>
              <button
                type="button"
                onClick={() => toggle({ id: movie.id, title: movie.title, image: movie.image, format: 'MOVIE', western: true })}
                aria-label={saved ? `Remove ${movie.title} from My List` : `Save ${movie.title} to My List`}
                className="absolute right-4 top-4 grid h-11 w-11 place-items-center rounded-full bg-black/55 text-white backdrop-blur transition hover:scale-110 active:scale-95"
              >
                <i className={saved ? 'fa-solid fa-bookmark text-brand-blue' : 'fa-regular fa-bookmark'} aria-hidden="true" />
              </button>
            </article>
          );
        })}
      </div>
    </section>
  );
}
