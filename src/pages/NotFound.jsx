import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import gsap from 'gsap';
import { LogoMark } from '../components/Logo.jsx';
import { SearchBar } from '../components/SearchAndFilters.jsx';
import { fetchHomeSections } from '../services/anilist.js';
import { fallbackAnime } from '../data/fallbackAnime.js';
import { animeTitle } from '../utils/format.js';

/**
 * AniCOMS' own 404: "Episode Not Found" — a lost-in-another-world scene
 * with a glitching 404, a working search, quick links, a random anime
 * rescue button and a direct line to Ani, the floating guide.
 */
export default function NotFound() {
  const location = useLocation();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [rescuing, setRescuing] = useState(false);

  useEffect(() => {
    document.title = '404 — Episode Not Found · AniCOMS';
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let ctx;
    if (!reduced) {
      ctx = gsap.context(() => {
        gsap.fromTo(
          '.notfound-rise',
          { y: 30, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.8, stagger: 0.1, ease: 'power3.out' },
        );
        gsap.to('.notfound-orb', { y: -14, duration: 2.6, repeat: -1, yoyo: true, ease: 'sine.inOut' });
        gsap.to('.notfound-star', {
          opacity: 0.15, duration: 1.4, repeat: -1, yoyo: true,
          stagger: { each: 0.18, from: 'random' }, ease: 'sine.inOut',
        });
      });
    }
    return () => {
      document.title = 'AniCOMS — Discover Your Next Anime';
      ctx?.revert();
    };
  }, []);

  const randomAnime = async () => {
    setRescuing(true);
    try {
      const sections = await fetchHomeSections();
      const pool = sections.trending?.length ? sections.trending : fallbackAnime;
      const pick = pool[Math.floor(Math.random() * pool.length)];
      navigate(`/anime/${pick.id}`);
    } catch {
      const pick = fallbackAnime[Math.floor(Math.random() * fallbackAnime.length)];
      navigate(`/anime/${pick.id}`);
    } finally {
      setRescuing(false);
    }
  };

  const submitSearch = (value) => {
    setSearch(value);
  };

  return (
    <main className="relative isolate overflow-hidden">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(700px_420px_at_50%_18%,rgb(109_40_217/0.34),transparent_68%),radial-gradient(520px_320px_at_18%_70%,rgb(0_171_240/0.2),transparent_65%),radial-gradient(520px_320px_at_85%_75%,rgb(139_92_246/0.22),transparent_65%)]" />
      {Array.from({ length: 26 }).map((_, i) => (
        <span
          key={i}
          className="notfound-star pointer-events-none absolute rounded-full bg-white"
          style={{
            left: `${(i * 37) % 100}%`,
            top: `${(i * 23) % 78}%`,
            width: i % 5 === 0 ? 3 : 2,
            height: i % 5 === 0 ? 3 : 2,
            opacity: 0.75,
            boxShadow: '0 0 8px rgb(0 171 240 / 0.9)',
          }}
        />
      ))}

      <div className="relative mx-auto flex min-h-[100dvh] w-full max-w-3xl flex-col items-center justify-center px-4 pb-24 pt-32 text-center sm:px-6">
        <div className="notfound-rise relative">
          <span className="absolute left-1/2 top-1/2 h-44 w-44 -translate-x-1/2 -translate-y-1/2 animate-spin-slow rounded-full border border-dashed border-brand-purple/40" />
          <span className="notfound-orb relative grid h-28 w-28 place-items-center rounded-[30px] bg-ink-2/85 shadow-glow-purple ring-1 ring-white/10 backdrop-blur">
            <LogoMark className="h-[76px] w-[76px]" />
          </span>
        </div>

        <p className="notfound-rise mt-9 text-[11px] font-bold uppercase tracking-[0.4em] text-brand-blue">
          Error 404 · Episode not found
        </p>
        <h1 className="notfound-rise mt-3 font-logo text-[76px] font-extrabold leading-none tracking-[0.06em] animate-glitch sm:text-[110px]">
          4<span className="text-gradient">0</span>4
        </h1>
        <h2 className="notfound-rise mt-4 font-display text-2xl font-bold sm:text-3xl">
          You got isekai&apos;d to a page that doesn&apos;t exist
        </h2>
        <p className="notfound-rise mt-3 max-w-xl text-[15px] leading-relaxed text-muted">
          The portal dropped you at{' '}
          <code className="rounded-md bg-white/[0.07] px-2 py-0.5 font-mono text-[13px] text-brand-blue">
            {location.pathname}
          </code>{' '}
          — but there is no episode here. Search for an anime, jump back to a safe world, or let
          Ani rescue you.
        </p>

        <form
          className="notfound-rise mt-8 w-full max-w-lg"
          onSubmit={(event) => {
            event.preventDefault();
            navigate(search.trim() ? `/explore?q=${encodeURIComponent(search.trim())}` : '/explore');
          }}
        >
          <SearchBar
            value={search}
            onChange={submitSearch}
            placeholder="Search for the anime you meant…"
            label="Search anime from the 404 page"
          />
        </form>

        <div className="notfound-rise mt-7 flex flex-wrap items-center justify-center gap-3">
          <Link
            to="/"
            className="bg-brand-gradient btn-shine inline-flex items-center gap-2 rounded-full px-6 py-3.5 text-sm font-bold text-white shadow-glow-blue transition hover:scale-[1.03] hover:brightness-110"
          >
            <i className="fa-solid fa-house" aria-hidden="true" />
            Return home
          </Link>
          <button
            type="button"
            onClick={randomAnime}
            disabled={rescuing}
            className="glass inline-flex items-center gap-2 rounded-full px-6 py-3.5 text-sm font-bold transition hover:border-brand-purple/70 hover:text-brand-purple disabled:opacity-60"
          >
            <i className={rescuing ? 'fa-solid fa-circle-notch fa-spin' : 'fa-solid fa-shuffle'} aria-hidden="true" />
            {rescuing ? 'Opening a portal…' : 'Random anime rescue'}
          </button>
          <button
            type="button"
            onClick={() => window.dispatchEvent(new Event('anicoms:open-ani'))}
            className="glass inline-flex items-center gap-2 rounded-full px-6 py-3.5 text-sm font-bold transition hover:border-brand-blue/70 hover:text-brand-blue"
          >
            <i className="fa-solid fa-robot" aria-hidden="true" />
            Ask Ani for help
          </button>
        </div>

        <nav aria-label="Popular destinations" className="notfound-rise mt-10">
          <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-muted">Popular worlds</p>
          <div className="mt-3.5 flex flex-wrap justify-center gap-2">
            {[
              ['/explore', 'Explore'],
              ['/movies', 'Anime Movies'],
              ['/recommendations', 'Recommendations'],
              ['/trailers', 'Trailers'],
              ['/my-list', 'My List'],
              ['/platforms', 'Platforms'],
            ].map(([to, label]) => (
              <Link
                key={to}
                to={to}
                className="rounded-full bg-white/[0.05] px-4 py-2 text-[13px] font-semibold ring-1 ring-white/[0.08] transition hover:bg-brand-purple/25 hover:text-white"
              >
                {label}
              </Link>
            ))}
          </div>
        </nav>

        <p className="notfound-rise mt-10 inline-flex items-center gap-2 text-xs text-muted">
          <img src="/images/illustrations/lost-404.svg" alt="" className="h-8 w-auto" loading="lazy" />
          AniCOMS · {animeTitle(fallbackAnime[14])} fans call this a filler episode.
        </p>
      </div>
    </main>
  );
}
