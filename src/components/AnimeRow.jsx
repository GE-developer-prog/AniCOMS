import { useRef } from 'react';
import AnimeCard from './AnimeCard.jsx';
import { SectionHeading } from './States.jsx';

/** Horizontally scrollable anime row with arrow controls. */
export default function AnimeRow({ eyebrow, title, description, items, ranked = false, action }) {
  const scrollerRef = useRef(null);

  if (!items?.length) return null;

  const scrollBy = (direction) => {
    const node = scrollerRef.current;
    if (!node) return;
    node.scrollBy({ left: direction * node.clientWidth * 0.8, behavior: 'smooth' });
  };

  return (
    <section className="mx-auto w-full max-w-[1440px] px-4 py-5 sm:px-6 lg:px-10">
      <SectionHeading
        eyebrow={eyebrow}
        title={title}
        description={description}
        action={
          <div className="hidden shrink-0 items-center gap-2 sm:flex">
            {action}
            <button
              type="button"
              aria-label={`Scroll ${title} left`}
              onClick={() => scrollBy(-1)}
              className="glass grid h-10 w-10 place-items-center rounded-full transition hover:border-brand-blue/60 hover:text-brand-blue"
            >
              <i className="fa-solid fa-chevron-left text-xs" aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label={`Scroll ${title} right`}
              onClick={() => scrollBy(1)}
              className="glass grid h-10 w-10 place-items-center rounded-full transition hover:border-brand-purple/60 hover:text-brand-purple"
            >
              <i className="fa-solid fa-chevron-right text-xs" aria-hidden="true" />
            </button>
          </div>
        }
      />
      <div
        ref={scrollerRef}
        data-reveal
        className="scrollbar-hide -mx-4 flex snap-x snap-mandatory gap-3.5 overflow-x-auto px-4 pb-2 pt-1 sm:-mx-6 sm:gap-4 sm:px-6 lg:-mx-10 lg:px-10"
      >
        {items.map((anime, index) => (
          <AnimeCard key={anime.id} anime={anime} rank={ranked ? index + 1 : undefined} />
        ))}
      </div>
    </section>
  );
}
