import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { EmptyState } from '../components/States.jsx';
import StaffRow from '../components/StaffRow.jsx';
import { fetchEpisodeCounts, fetchNextEpisode, fetchWesternCast, fetchWesternCrew, fetchWesternSections, fetchWesternShow, fetchWesternTrailer } from '../services/tvmaze.js';
import WesternRow from '../components/WesternRow.jsx';
import { useTrailer } from '../components/TrailerModal.jsx';
import { useToast, useWatchlist } from '../context/AppProviders.jsx';
import { useReveal } from '../hooks/useReveal.js';
import EpisodeCountdown from '../components/EpisodeCountdown.jsx';
import { fetchWatchProvidersForSeries } from '../services/tmdb.js';

export default function WesternDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [show, setShow] = useState(null);
  const [cast, setCast] = useState([]);
  const [crew, setCrew] = useState([]);
  const [next, setNext] = useState(null);
  const [counts, setCounts] = useState(null);
  const [related, setRelated] = useState([]);
  const [providers, setProviders] = useState([]);
  const [status, setStatus] = useState('loading');
    const { toggle, isSaved } = useWatchlist();
  const toast = useToast();
  const { openTrailer } = useTrailer();
  const [trailerLoading, setTrailerLoading] = useState(false);
  useReveal([show]);

  useEffect(() => {
    let alive = true;
    setStatus('loading');
    fetchWesternShow(id)
      .then(async (data) => {
        if (!alive) return;
        if (!data) {
          setStatus('missing');
          return;
        }
        setShow(data);
        setStatus('ready');
        fetchWatchProvidersForSeries(data.title, data.year).then((list) => alive && setProviders(list));
        fetchWesternCrew(data.tvmazeId).then((list) => alive && setCrew(list));
        const [people, episode, episodeCounts] = await Promise.all([
          fetchWesternCast(data.tvmazeId),
          fetchNextEpisode(data),
          fetchEpisodeCounts(data.tvmazeId),
        ]);
        fetchWesternSections().then((sections) => {
          if (!alive) return;
          const pool = [...sections.dc, ...sections.marvel, ...sections.hits, ...(sections.movies || [])]
            .filter((s, i, arr) => arr.findIndex((x) => x.id === s.id) === i && s.id !== data.id);
          const scored = pool
            .map((s) => ({ s, score: (s.genres || []).filter((g) => data.genres?.includes(g)).length * 10 + (s.rating || 0) }))
            .filter((x) => x.score > 0)
            .sort((a, b) => b.score - a.score)
            .slice(0, 14)
            .map((x) => x.s);
          setRelated(scored);
        }).catch(() => {});
        if (alive) {
          setCast(people);
          setNext(episode);
          setCounts(episodeCounts);
        }
      })
      .catch(() => alive && setStatus('missing'));
    return () => {
      alive = false;
    };
  }, [id]);

  if (status === 'loading') {
    return (
      <div className="mx-auto w-full max-w-[1200px] px-4 pb-20 pt-32 sm:px-6 lg:px-10">
        <div className="skeleton-surface h-10 w-72 rounded-full" />
        <div className="mt-8 flex gap-6">
          <div className="skeleton-surface aspect-[2/3] w-44 rounded-3xl" />
          <div className="flex-1">
            <div className="skeleton-surface h-5 w-3/4 rounded-full" />
            <div className="skeleton-surface mt-4 h-4 w-full rounded-full" />
            <div className="skeleton-surface mt-3 h-4 w-2/3 rounded-full" />
          </div>
        </div>
      </div>
    );
  }

  if (status === 'missing' || !show) {
    return (
      <div className="mx-auto w-full max-w-[900px] px-4 pb-20 pt-32 sm:px-6">
        <EmptyState
          title="Show not found"
          description="This western animation could not be loaded from TVmaze. It may have moved or the connection dropped."
          actionLabel="Back to Western"
          onAction={() => navigate('/western')}
        />
      </div>
    );
  }

  const saved = isSaved(show.id);
  const saveItem = {
    id: show.id,
    title: { english: show.title },
    coverImage: { extraLarge: show.image, large: show.image },
    bannerImage: show.image,
    averageScore: show.rating ? Math.round(show.rating * 10) : null,
    format: 'TV',
    seasonYear: show.year ? Number(show.year) : null,
    genres: show.genres,
    western: true,
  };

  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: `${show.title} — AniCOMS`, url });
      } else {
        await navigator.clipboard.writeText(url);
        toast.success('Link copied', 'Share this show with anyone.');
      }
    } catch {
      toast.info('Share cancelled', 'The link was not shared.');
    }
  };

  return (
    <div className="pb-20">
      <section className="relative overflow-hidden pt-28">
        {show.image && (
          <img
            src={show.image}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 h-full w-full scale-105 object-cover object-[center_18%]"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-ink/55 via-ink/35 to-ink" />
        <div className="absolute inset-0 bg-gradient-to-r from-ink/70 via-transparent to-transparent" />
        <div className="relative mx-auto w-full max-w-[1200px] px-4 sm:px-6 lg:px-10">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="glass inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-bold transition hover:border-brand-blue/60 hover:text-brand-blue"
          >
            <i className="fa-solid fa-arrow-left" aria-hidden="true" />
            Back
          </button>
          <div className="mt-7 flex flex-col gap-7 sm:flex-row" data-reveal>
            {show.image && (
              <div className="flex shrink-0 items-start gap-5">
                <img
                  src={show.image}
                  alt={`${show.title} poster`}
                  className="aspect-[2/3] w-36 rounded-[24px] object-cover shadow-glow-purple ring-1 ring-white/25 sm:w-52"
                />
                {show.rating && (
                  <div className="pb-2 text-center">
                    <div
                      className="grid h-24 w-24 place-items-center rounded-full sm:h-28 sm:w-28"
                      style={{
                        background: `conic-gradient(#00ABF0 0%, #8B5CF6 ${show.rating * 10}%, rgb(255 255 255 / 0.14) ${show.rating * 10}%)`,
                      }}
                    >
                      <div className="grid h-[78px] w-[78px] place-items-center rounded-full bg-ink/85 backdrop-blur-md sm:h-[92px] sm:w-[92px]">
                        <span className="font-display text-2xl font-black text-white">
                          {show.rating.toFixed(1)}
                        </span>
                      </div>
                    </div>
                    <p className="mt-2 text-[10px] font-black uppercase tracking-[0.22em] text-zinc-300">
                      TVmaze score
                    </p>
                  </div>
                )}
              </div>
            )}
            <div className="min-w-0">
              <p className="text-[11px] font-black uppercase tracking-[0.28em] text-brand-blue">
                Western Animation{show.network ? ` · ${show.network}` : ''}
              </p>
              <h1 className="mt-2 font-display text-4xl font-black leading-tight sm:text-5xl">
                {show.title}
              </h1>
              <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-sm text-muted">
                {show.rating && (
                  <span className="font-black text-amber-300">
                    <i className="fa-solid fa-star mr-1" aria-hidden="true" />
                    {show.rating.toFixed(1)} / 10
                  </span>
                )}
                {show.year && <span>{show.year}</span>}
                <span>{show.status === 'Ended' ? 'Finished' : show.status}</span>
                {show.origin && <span>Origin: {show.origin}</span>}
                {show.genres.length > 0 && <span>{show.genres.join(' · ')}</span>}
              </p>
              {show.network && (
                <p className="mt-3 text-sm text-muted">
                  <span className="font-black uppercase tracking-widest text-brand-blue">Studio / Network: </span>
                  {show.network}
                </p>
              )}
              {show.summary && (
                <p className="mt-4 max-w-3xl leading-relaxed text-muted">{show.summary}</p>
              )}
              {next && <EpisodeCountdown westernNext={next} dropped={counts?.dropped} total={counts?.total} />}
              {next && (
                <p className="mt-5 flex max-w-xl items-center gap-2.5 rounded-2xl border border-emerald-400/25 bg-emerald-400/10 px-4 py-3 text-sm">
                  <i className="fa-solid fa-bell text-emerald-400" aria-hidden="true" />
                  <span>
                    Next episode: <strong>S{next.season} E{next.number}</strong>
                    {next.name ? ` “${next.name}”` : ''}
                    {next.airdate ? ` — ${next.airdate}` : ''}
                  </span>
                </p>
              )}
              <div className="mt-7 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => toggle(saveItem)}
                  className="bg-brand-gradient btn-shine inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-bold text-white shadow-glow-purple transition hover:brightness-110 active:scale-95"
                >
                  <i className={saved ? 'fa-solid fa-bookmark' : 'fa-regular fa-bookmark'} aria-hidden="true" />
                  {saved ? 'Saved to My List' : 'Add to My List'}
                </button>
                <button
                  type="button"
                  onClick={share}
                  className="glass inline-flex items-center gap-2 rounded-full px-5 py-3 text-sm font-bold transition hover:border-brand-blue/60 hover:text-brand-blue"
                >
                  <i className="fa-solid fa-share-nodes" aria-hidden="true" />
                  Share
                </button>
                <button
                  type="button"
                  disabled={trailerLoading}
                  onClick={async () => {
                    setTrailerLoading(true);
                    const key = await fetchWesternTrailer(show).catch(() => null);
                    setTrailerLoading(false);
                    if (key) {
                      openTrailer({ title: { english: show.title }, trailer: { id: key, site: 'youtube' } });
                    } else {
                      toast.info('No in-app trailer found', 'Opening a YouTube search for the official trailer.');
                      window.open(`https://www.youtube.com/results?search_query=${encodeURIComponent(`${show.title} official trailer`)}`, '_blank', 'noopener,noreferrer');
                    }
                  }}
                  className="glass inline-flex items-center gap-2 rounded-full px-5 py-3 text-sm font-bold transition hover:border-rose-400/60 hover:text-rose-300 disabled:opacity-60"
                >
                  <i className={trailerLoading ? 'fa-solid fa-circle-notch animate-spin text-rose-400' : 'fa-brands fa-youtube text-rose-400'} aria-hidden="true" />
                  {trailerLoading ? 'Finding trailer…' : 'Watch trailer'}
                </button>
                {show.officialSite && (
                  <a
                    href={show.officialSite}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="glass inline-flex items-center gap-2 rounded-full px-5 py-3 text-sm font-bold transition hover:border-brand-blue/60 hover:text-brand-blue"
                  >
                    Official site
                    <i className="fa-solid fa-arrow-up-right-from-square text-[11px]" aria-hidden="true" />
                  </a>
                )}
                <Link
                  to="/platforms"
                  className="glass inline-flex items-center gap-2 rounded-full px-5 py-3 text-sm font-bold transition hover:border-brand-purple/60 hover:text-brand-purple"
                >
                  <i className="fa-solid fa-download" aria-hidden="true" />
                  Where to download
                </Link>
              </div>
              {providers.length > 0 && (
                <div className="mt-6">
                  <p className="text-[11px] font-black uppercase tracking-[0.24em] text-brand-blue">Where to watch legally</p>
                  <div className="mt-3 flex flex-wrap gap-2.5">
                    {providers.map((provider) => (
                      <a key={provider.id} href={provider.url || '/platforms'} target="_blank" rel="noopener noreferrer" className="glass inline-flex items-center justify-center rounded-full p-1.5 transition hover:border-brand-blue/60" title={provider.name} aria-label={`Watch on ${provider.name}`}>
                        <img src={provider.logo} alt="" loading="lazy" onError={(event) => { event.currentTarget.closest('a')?.remove(); }} className="h-11 w-11 shrink-0 rounded-full object-cover" />
                      </a>
                    ))}
                  </div>
                  <p className="mt-2 text-xs text-muted">Availability by country via TMDB/JustWatch. Platforms page and Where to download stay available.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-[1200px] px-4 pt-12 sm:px-6 lg:px-10" data-reveal>
        <h2 className="font-display text-2xl font-black">
          <i className="fa-solid fa-microphone-lines mr-2.5 text-brand-purple" aria-hidden="true" />
          Cast & Voice Actors
        </h2>
        <p className="mt-1.5 text-sm text-muted">
          Real photos, real names and the role each person plays in {show.title}.
        </p>
        {cast.length ? (
          <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {cast.map((person) => (
              <article
                key={`${person.id}-${person.character}`}
                className="overflow-hidden rounded-3xl bg-card ring-1 ring-white/[0.06] transition hover:-translate-y-1 hover:ring-brand-purple/50"
              >
                {person.image ? (
                  <img
                    src={person.image}
                    alt={person.actor}
                    loading="lazy"
                    className="aspect-[3/4] w-full object-cover"
                  />
                ) : (
                  <div className="bg-brand-gradient grid aspect-[3/4] w-full place-items-center text-4xl text-white">
                    <i className="fa-solid fa-user" aria-hidden="true" />
                  </div>
                )}
                <div className="p-3.5">
                  <h3 className="line-clamp-2 text-sm font-black leading-snug">{person.actor}</h3>
                  {person.character && (
                    <p className="mt-1 text-xs text-muted">
                      as <span className="font-bold text-brand-blue">{person.character}</span>
                    </p>
                  )}
                </div>
              </article>
            ))}
          </div>
        ) : (
          <p className="mt-5 text-sm text-muted">
            TVmaze has not published cast for this show yet.
          </p>
        )}
      </section>

      {cast.some((person) => person.characterImage) && (
        <section className="mx-auto w-full max-w-[1200px] px-4 pt-12 sm:px-6 lg:px-10" data-reveal>
          <h2 className="font-display text-2xl font-black">
            <i className="fa-solid fa-masks-theater mr-2.5 text-brand-blue" aria-hidden="true" />
            Characters in the Show
          </h2>
          <p className="mt-1.5 text-sm text-muted">
            The cartoon characters of {show.title} and who voices them.
          </p>
          <div className="scrollbar-none -mx-4 mt-6 flex gap-4 overflow-x-auto px-4 pb-2 sm:-mx-6 sm:px-6 lg:-mx-10 lg:px-10">
            {cast
              .filter((person) => person.characterImage)
              .map((person) => (
                <article
                  key={`char-${person.id}-${person.character}`}
                  className="w-[132px] shrink-0 overflow-hidden rounded-3xl bg-card ring-1 ring-white/[0.06] transition hover:-translate-y-1 hover:ring-brand-blue/50"
                >
                  <img
                    src={person.characterImage}
                    alt={person.character || ''}
                    loading="lazy"
                    className="aspect-[3/4] w-full object-cover"
                  />
                  <div className="p-3">
                    <h3 className="line-clamp-2 text-[13px] font-black leading-snug">{person.character}</h3>
                    <p className="mt-1 line-clamp-1 text-[11px] text-muted">Voiced by {person.actor}</p>
                  </div>
                </article>
              ))}
          </div>
        </section>
      )}
      <StaffRow people={crew} />
      {related.length > 0 && (
        <div className="mx-auto w-full max-w-[1200px] px-4 pb-16 pt-12 sm:px-6 lg:px-10">
          <WesternRow
            eyebrow="More like this"
            title={`Related to ${show.title}`}
            description="Similar cartoon, DC and Marvel picks matched by real genres and ratings from the APIs."
            items={related}
          />
        </div>
      )}
    </div>
  );
}
