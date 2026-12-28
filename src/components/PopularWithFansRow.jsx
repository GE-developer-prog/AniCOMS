import { Link } from 'react-router-dom';
import { SectionHeading } from './States.jsx';
import { animeTitle, formatLabel } from '../utils/format.js';
import { westernShowPath } from '../services/tvmaze.js';

export default function PopularWithFansRow({ anime = [], western = [] }) {
  const items = [];
  const a = anime.map((item) => ({ kind: 'anime', item }));
  const w = western.slice(0, 3).map((item) => ({ kind: 'western', item }));
  a.forEach((entry, i) => {
    items.push(entry);
    if ((i + 1) % 4 === 0 && w.length) items.push(w.shift());
  });
  if (!items.length) return null;
  return (
    <section className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 lg:px-10">
      <SectionHeading eyebrow="Crowd favourites" title="Popular with Fans" description="The all-time crowd favourites, in widescreen." />
      <div className="scrollbar-none -mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-2 sm:-mx-6 sm:px-6 lg:-mx-10 lg:px-10">
        {items.map(({ kind, item }) => {
          const title = kind === 'anime' ? animeTitle(item) : item.title;
          const art = kind === 'anime' ? item.bannerImage || item.coverImage?.extraLarge : item.image;
          const score = kind === 'anime' ? (item.averageScore ? (item.averageScore / 10).toFixed(1) : null) : item.rating;
          const year = kind === 'anime' ? item.seasonYear || item.startDate?.year : item.year;
          const meta = kind === 'anime'
            ? [formatLabel(item.format), year, item.episodes ? `${item.episodes} eps` : null].filter(Boolean).join(' · ')
            : [item.status === 'Movie' ? 'Movie' : 'TV', year].filter(Boolean).join(' · ');
          return (
            <Link key={`${kind}-${item.id}`} to={kind === 'anime' ? `/anime/${item.id}` : westernShowPath(item)}
              className="group relative block w-[82vw] max-w-[430px] shrink-0 snap-start overflow-hidden rounded-[26px] ring-1 ring-white/[0.08] transition duration-500 hover:-translate-y-1.5 hover:shadow-glow-purple">
              <div className="relative aspect-[16/10] bg-card">
                {art && <img src={art} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105" />}
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/25 to-transparent" />
                {score && <span className="absolute left-3 top-3 rounded-full bg-black/60 px-2.5 py-1 text-xs font-black text-amber-300 backdrop-blur">★ {score}</span>}
                <div className="absolute inset-x-0 bottom-0 p-4">
                  {kind === 'western' && <span className="mb-1.5 inline-block rounded-full bg-brand-gradient px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-white">Western</span>}
                  <div className="flex flex-wrap gap-1.5">
                    {(item.genres || []).slice(0, 2).map((g) => <span key={g} className="rounded-full bg-black/50 px-2 py-0.5 text-[10px] font-bold text-white ring-1 ring-white/20 backdrop-blur">{g}</span>)}
                  </div>
                  <h3 className="mt-1.5 truncate font-display text-lg font-black text-white">{title}</h3>
                  <p className="text-xs text-white/70">{meta}</p>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
