import { useMemo, useState } from 'react';
import PlatformCard from '../components/PlatformCard.jsx';
import { SearchBar } from '../components/SearchAndFilters.jsx';
import { EmptyState, SectionHeading } from '../components/States.jsx';
import { platformCategories, platforms } from '../data/platforms.js';
import { classNames } from '../utils/format.js';
import { useReveal } from '../hooks/useReveal.js';

export default function Platforms() {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');

  const visible = useMemo(() => {
    const query = search.trim().toLowerCase();
    return platforms.filter((platform) => {
      const matchesCategory = category === 'All' || platform.category === category;
      const matchesSearch =
        !query ||
        platform.name.toLowerCase().includes(query) ||
        platform.description.toLowerCase().includes(query) ||
        platform.category.toLowerCase().includes(query);
      return matchesCategory && matchesSearch;
    });
  }, [search, category]);

  useReveal([visible.length]);

  return (
    <main className="bg-grid-glow mx-auto w-full max-w-[1440px] px-4 pb-16 pt-28 sm:px-6 lg:px-10">
      <SectionHeading
        eyebrow="Watch legally"
        title="Anime Platforms"
        description="Authorised services for streaming anime — with honest streaming, offline-viewing and availability notes. Catalogues vary by country, so always check the platform for your region."
      />

      <div className="grid gap-4">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search platforms…"
          label="Search platforms"
        />
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter platforms by category">
          {platformCategories.map((item) => (
            <button
              key={item}
              type="button"
              aria-pressed={category === item}
              onClick={() => setCategory(item)}
              className={classNames(
                'rounded-full px-4 py-2 text-[13px] font-bold transition',
                category === item
                  ? 'bg-brand-gradient btn-shine text-white shadow-glow-blue'
                  : 'bg-white/[0.06] text-zinc-300 hover:bg-white/[0.12]',
              )}
            >
              {item}
            </button>
          ))}
          <span className="ml-auto self-center text-sm text-muted">
            {visible.length} platform{visible.length === 1 ? '' : 's'}
          </span>
        </div>
      </div>

      {visible.length ? (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {visible.map((platform) => (
            <PlatformCard key={platform.id} platform={platform} />
          ))}
        </div>
      ) : (
        <EmptyState
          illustration="/images/illustrations/empty-search.svg"
          title="No platform matches"
          message="Try a different search, or browse every category."
          actionLabel="Show all platforms"
          onAction={() => {
            setSearch('');
            setCategory('All');
          }}
        />
      )}

      <section className="mt-14 grid gap-5 md:grid-cols-3" data-reveal>
        {[
          {
            icon: 'fa-solid fa-play',
            title: 'Streaming',
            text: 'Watch instantly over the internet inside the platform\u2019s app or website. This is how most anime is legally watched.',
          },
          {
            icon: 'fa-solid fa-mobile-screen',
            title: 'Official offline viewing',
            text: 'Some apps let subscribers save episodes inside the app for offline viewing. That is not a downloadable video file you own.',
          },
          {
            icon: 'fa-solid fa-shield-halved',
            title: 'Why legal only?',
            text: 'Legal platforms pay the studios and creators behind your favourite anime. AniCOMS never lists piracy or unauthorised download sites.',
          },
        ].map((card) => (
          <article key={card.title} className="rounded-3xl bg-card p-6 ring-1 ring-white/[0.06]">
            <span className="bg-brand-gradient btn-shine grid h-12 w-12 place-items-center rounded-2xl text-white shadow-glow-purple">
              <i className={card.icon} aria-hidden="true" />
            </span>
            <h3 className="mt-4 font-display text-[17px] font-bold">{card.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-muted">{card.text}</p>
          </article>
        ))}
      </section>
    </main>
  );
}
