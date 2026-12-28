export default function StaffRow({ title = 'Staff', people = [] }) {
  const list = people.filter((person) => person?.name);
  if (!list.length) return null;
  return (
    <section className="mx-auto w-full max-w-[1440px] px-4 py-8 sm:px-6 lg:px-10">
      <h2 className="font-display text-xl font-bold">
        <i className="fa-solid fa-clapperboard mr-2.5 text-brand-blue" aria-hidden="true" />
        {title}
      </h2>
      <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        {list.map((person, index) => (
          <article key={`${person.id || person.name}-${index}`} className="glass overflow-hidden rounded-[20px] text-center">
            {person.image ? (
              <img src={person.image} alt={person.name} loading="lazy" className="aspect-square w-full object-cover" />
            ) : (
              <div className="grid aspect-square w-full place-items-center bg-brand-purple/20 font-display text-3xl font-black">
                {person.name.slice(0, 1)}
              </div>
            )}
            <div className="p-3">
              <p className="line-clamp-1 text-sm font-bold">{person.name}</p>
              {person.role && <p className="mt-0.5 line-clamp-2 text-xs text-muted">{person.role}</p>}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
