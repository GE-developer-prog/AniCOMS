import WesternCard from './WesternCard.jsx';
import { SectionHeading } from './States.jsx';

/** Horizontal western-animation row, shared by Home and Western pages.
 * Renders nothing when empty — no fake rows when an API has no
 * qualifying titles (e.g. nothing truly airing right now). */
export default function WesternRow({ eyebrow, title, description, items, ranked, action }) {
  if (!items?.length) return null;
  return (
    <section className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 lg:px-10">
      <SectionHeading eyebrow={eyebrow} title={title} description={description} action={action} />
      <div className="scrollbar-none -mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-2 sm:-mx-6 sm:px-6 lg:-mx-10 lg:px-10">
        {items.map((show, index) => (
          <WesternCard key={show.id} show={show} rank={ranked ? index + 1 : null} />
        ))}
      </div>
    </section>
  );
}
