import { Link } from 'react-router-dom';
import { SectionHeading } from './States.jsx';
import { westernShowPath } from '../services/tvmaze.js';
import { animeTitle } from '../utils/format.js';

export default function HighestRatedRow({ anime = [], western = [] }) {
  const items = [
    ...anime.slice(0, 8).map((item) => ({
      key: `anime-${item.id}`,
      title: animeTitle(item),
      image: item.bannerImage || item.coverImage?.extraLarge,
      score: item.averageScore ? item.averageScore / 10 : 0,
      badge: 'Anime',
      meta: `${item.format || 'Anime'}${item.seasonYear ? ` · ${item.seasonYear}` : ''}`,
      to: `/anime/${item.id}`,
    })),
    ...western.slice(0, 8).map((show) => ({
      key: `western-${show.id}`,
      title: show.title,
      image: show.image,
      score: show.rating || 0,
      badge: 'Western',
      meta: `${show.status === 'Movie' ? 'Movie' : 'Series'}${show.year ? ` · ${show.year}` : ''}`,
      to: westernShowPath(show),
    })),
  ]
    .filter((item) => item.image && item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 14);
  if (!items.length) return null;
  return (
    <section className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 lg:px-10" aria-label="Highest rated of all time">
      <SectionHeading
        eyebrow="Chart toppers"
        title="Highest Rated of All Time"
        description="Anime, DC, Marvel and western animation in one row — ranked by fan score across AniList, TVmaze, iTunes and TMDB, updating from the APIs"
        action={
          <Link to="/top-rated" className="glass shrink-0 rounded-full px-5 py-2.5 text-sm font-bold transition hover:border-brand-purple/60 hover:text-brand-purple">
            See all <i className="fa-solid fa-arrow-right ml-1 text-xs" aria-hidden="true" />
          </Link>
        }
      />
      <div className="no-scrollbar -mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-2 sm:-mx-6 sm:px-6 lg:-mx-10 lg:px-10">
        {items.map((item, index) => (
          <Link
            key={item.key}
            to={item.to}
            className="group relative w-[82vw] max-w-[430px] shrink-0 snap-start overflow-hidden rounded-[28px] ring-1 ring-white/[0.08] transition duration-500 hover:-translate-y-1.5 hover:shadow-glow-purple hover:ring-brand-purple/60 sm:w-[430px]"
          >
            <div className="relative aspect-[16/10] bg-card">
              <img src={item.image} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover object-[center_24%] transition duration-700 group-hover:scale-110" />
              <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/35 to-transparent" />
              <span className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-black/55 px-3 py-1.5 text-sm font-black text-amber-300 backdrop-blur">
                <i className="fa-solid fa-star text-xs" aria-hidden="true" /> {item.score.toFixed(1)}
              </span>
              <span className="text-outline absolute bottom-3 right-4 font-display text-6xl font-black leading-none text-white/25">{index + 1}</span>
              <div className="absolute inset-x-0 bottom-0 p-5 pr-20">
                <span className="bg-brand-gradient inline-block rounded-full px-3 py-1 text-[10px] font-black uppercase tracking-[0.18em] text-white">{item.badge}</span>
                <h3 className="mt-2.5 truncate font-display text-2xl font-black text-white">{item.title}</h3>
                <p className="mt-1 text-sm font-semibold text-white/70">{item.meta}</p>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
