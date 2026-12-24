import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { EmptyState, SectionHeading } from '../components/States.jsx';
import { SearchBar } from '../components/SearchAndFilters.jsx';
import { fetchAnimeDetails, searchAnime } from '../services/anilist.js';
import { fetchWesternCast, searchWestern } from '../services/tvmaze.js';
import { platforms } from '../data/platforms.js';
import { useReveal } from '../hooks/useReveal.js';
import { animeTitle } from '../utils/format.js';

const FEATURED_WESTERN = [
  { id: 55138, title: 'Arcane: League of Legends' },
  { id: 757, title: 'Batman: The Animated Series' },
  { id: 216, title: 'Rick and Morty' },
];

function CastCard({ photo, realName, role, characterPhoto }) {
  return (
    <article className="w-[150px] shrink-0 overflow-hidden rounded-3xl bg-card ring-1 ring-white/[0.06] transition hover:-translate-y-1 hover:ring-brand-purple/50">
      {photo ? (
        <img src={photo} alt={realName} loading="lazy" className="aspect-[3/4] w-full object-cover" />
      ) : (
        <div className="bg-brand-gradient grid aspect-[3/4] w-full place-items-center text-4xl text-white">
          <i className="fa-solid fa-user" aria-hidden="true" />
        </div>
      )}
      <div className="p-3.5">
        <h3 className="line-clamp-2 text-sm font-black leading-snug">{realName}</h3>
        <p className="mt-1 line-clamp-2 text-xs text-muted">
          {role ? <>as <span className="font-bold text-brand-blue">{role}</span></> : 'Voice actor'}
        </p>
        {characterPhoto && (
          <img
            src={characterPhoto}
            alt={role || realName}
            loading="lazy"
            className="mt-3 h-14 w-11 rounded-xl object-cover ring-1 ring-white/10"
          />
        )}
      </div>
    </article>
  );
}

function CastRow({ title, people }) {
  if (!people?.length) return null;
  return (
    <section className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 lg:px-10" data-reveal>
      <SectionHeading eyebrow="Cast & roles" title={title} />
      <div className="scrollbar-none -mx-4 flex gap-4 overflow-x-auto px-4 pb-2 sm:-mx-6 sm:px-6 lg:-mx-10 lg:px-10">
        {people.map((person, index) => (
          <CastCard key={`${person.realName}-${person.role}-${index}`} {...person} />
        ))}
      </div>
    </section>
  );
}

export default function Cast() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [selected, setSelected] = useState(null);
  const [featured, setFeatured] = useState([]);
  const [searching, setSearching] = useState(false);
  useReveal();

  useEffect(() => {
    let alive = true;
    Promise.all(
      FEATURED_WESTERN.map(async (show) => ({
        title: show.title,
        people: (await fetchWesternCast(show.id)).map((person) => ({
          photo: person.image,
          realName: person.actor,
          role: person.character,
        })),
      })),
    ).then((rows) => {
      if (alive) setFeatured(rows.filter((row) => row.people.length));
    });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    const term = query.trim();
    if (term.length < 2) {
      setResults([]);
      return undefined;
    }
    const timer = setTimeout(async () => {
      setSearching(true);
      const [anime, western] = await Promise.all([
        searchAnime(term, 6).catch(() => []),
        searchWestern(term).catch(() => []),
      ]);
      setResults([
        ...anime.map((item) => ({ kind: 'anime', id: item.id, title: animeTitle(item), image: item.coverImage?.large })),
        ...western.filter((item) => item.tvmazeId).slice(0, 6).map((item) => ({ kind: 'western', id: item.tvmazeId, title: item.title, image: item.image })),
      ]);
      setSearching(false);
    }, 350);
    return () => clearTimeout(timer);
  }, [query]);

  const openCast = async (item) => {
    setResults([]);
    setQuery(item.title);
    if (item.kind === 'western') {
      const people = await fetchWesternCast(item.id);
      setSelected({
        title: item.title,
        people: people.map((person) => ({
          photo: person.image,
          realName: person.actor,
          role: person.character,
        })),
      });
    } else {
      const details = await fetchAnimeDetails(item.id).catch(() => null);
      const people = (details?.characters?.edges || [])
        .filter((edge) => edge.voiceActors?.[0])
        .map((edge) => ({
          photo: edge.voiceActors[0].image?.large,
          realName: edge.voiceActors[0].name.full,
          role: edge.node.name.full,
          characterPhoto: edge.node.image?.large,
        }));
      setSelected({ title: item.title, people });
    }
  };

  const downloadPlatforms = platforms.filter(
    (platform) => platform.offlineViewing,
  );

  return (
    <div className="pt-28">
      <section className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-10" data-reveal>
        <p className="text-[11px] font-black uppercase tracking-[0.3em] text-brand-blue">
          Real people · Real roles
        </p>
        <h1 className="mt-3 font-display text-4xl font-black leading-tight sm:text-5xl">
          Cast & Voice Actors
        </h1>
        <p className="mt-3 max-w-2xl text-muted">
          The real faces and names behind your favourite characters — anime voice actors from
          AniList and western animation cast from TVmaze, with the role each person plays.
        </p>
        <div className="relative mt-7 max-w-2xl">
          <SearchBar
            value={query}
            onChange={setQuery}
            placeholder="Search any anime or western show for its cast…"
          />
          {results.length > 0 && (
            <div className="glass absolute inset-x-0 top-full z-30 mt-2 overflow-hidden rounded-3xl shadow-glow-purple">
              {results.map((item) => (
                <button
                  key={`${item.kind}-${item.id}`}
                  type="button"
                  onClick={() => openCast(item)}
                  className="flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-white/10"
                >
                  {item.image && (
                    <img src={item.image} alt="" className="h-12 w-9 rounded-lg object-cover" />
                  )}
                  <span className="min-w-0 flex-1 truncate font-bold">{item.title}</span>
                  <span className="rounded-full bg-brand-purple/20 px-2.5 py-1 text-[10px] font-black uppercase tracking-wide text-brand-purple">
                    {item.kind}
                  </span>
                </button>
              ))}
            </div>
          )}
          {searching && <p className="mt-2 text-xs text-muted">Searching cast…</p>}
        </div>
      </section>

      {selected ? (
        selected.people.length ? (
          <CastRow title={`Cast of ${selected.title}`} people={selected.people} />
        ) : (
          <div className="mx-auto w-full max-w-[1440px] px-4 py-10 sm:px-6 lg:px-10">
            <EmptyState
              title="No cast listed yet"
              description="The source has not published cast for this title yet. Try another title."
            />
          </div>
        )
      ) : (
        featured.map((row) => <CastRow key={row.title} title={row.title} people={row.people} />)
      )}

      <section className="mx-auto w-full max-w-[1440px] px-4 py-10 sm:px-6 lg:px-10" data-reveal>
        <SectionHeading
          eyebrow="Legal downloads"
          title="Where to Download"
          description="Official platforms that let you download episodes and movies for offline viewing inside their apps. AniCOMS only links legal sources — no piracy sites, ever."
        />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {downloadPlatforms.map((platform) => (
            <article
              key={platform.id}
              className="rounded-3xl bg-card p-5 ring-1 ring-white/[0.06] transition hover:-translate-y-1 hover:ring-brand-blue/50"
            >
              <div className="flex items-center gap-3">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white/[0.06] ring-1 ring-white/10">
                  <img
                    src={platform.logo}
                    alt={`${platform.name} logo`}
                    loading="lazy"
                    className="h-8 w-8 object-contain"
                  />
                </span>
                <h3 className="font-display text-lg font-black">{platform.name}</h3>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-muted">
                {platform.description} {platform.regions}
              </p>
              <a
                href={platform.website}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-brand-blue transition hover:text-brand-purple"
              >
                Open {platform.name}
                <i className="fa-solid fa-arrow-up-right-from-square text-[11px]" aria-hidden="true" />
              </a>
            </article>
          ))}
        </div>
        <Link
          to="/platforms"
          className="bg-brand-gradient btn-shine mt-7 inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-bold text-white shadow-glow-purple transition hover:brightness-110"
        >
          <i className="fa-solid fa-download" aria-hidden="true" />
          See all watch & download platforms
        </Link>
      </section>
    </div>
  );
}
