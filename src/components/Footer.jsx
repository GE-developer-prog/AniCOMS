import { Link } from 'react-router-dom';
import Logo from './Logo.jsx';
import { NAV_LINKS, OnlineBadge } from './Navbar.jsx';
import InstallApp from './InstallApp.jsx';

export default function Footer() {
  return (
    <footer className="relative mt-10 border-t border-white/[0.07] bg-ink-2/80">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-brand-blue/70 to-transparent" />
      <div className="mx-auto grid w-full max-w-[1440px] gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr] lg:px-10">
        <div>
          <Logo />
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted">
            A premium anime discovery platform — trending titles, movies, trailers and
            personalised recommendations, with no account and no backend. Open it and
            start discovering.
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-2.5">
            <OnlineBadge />
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 px-2.5 py-1 text-[11px] font-semibold text-zinc-300">
              <i className="fa-solid fa-lock text-brand-blue" aria-hidden="true" />
              Saved locally on your device
            </span>
            <InstallApp />
          </div>
        </div>

        <nav aria-label="Footer">
          <h3 className="font-display text-sm font-bold uppercase tracking-[0.2em] text-zinc-300">Explore</h3>
          <ul className="mt-4 grid gap-2.5 text-sm">
            {NAV_LINKS.map((link) => (
              <li key={link.to}>
                <Link to={link.to} className="text-muted transition hover:text-brand-blue">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div>
          <h3 className="font-display text-sm font-bold uppercase tracking-[0.2em] text-zinc-300">Good to know</h3>
          <ul className="mt-4 grid gap-2.5 text-sm leading-relaxed text-muted">
            <li>
              <i className="fa-solid fa-database mr-2 text-brand-purple" aria-hidden="true" />
              Anime data &amp; artwork from the{' '}
              <a href="https://anilist.co" target="_blank" rel="noopener noreferrer" className="font-semibold text-zinc-200 hover:text-brand-blue">
                AniList
              </a>{' '}
              API. Offline-preview posters via TMDB image CDN — this product uses the TMDB API
              but is not endorsed or certified by TMDB.
            </li>
            <li>
              <i className="fa-brands fa-youtube mr-2 text-rose-400" aria-hidden="true" />
              Trailers play from official YouTube uploads.
            </li>
            <li>
              <i className="fa-solid fa-shield-halved mr-2 text-brand-blue" aria-hidden="true" />
              Only legal, authorised watch sources are listed.
            </li>
            <li>
              <i className="fa-solid fa-mobile-screen mr-2 text-brand-purple" aria-hidden="true" />
              Your list lives in this browser and does not sync across devices.
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/[0.06]">
        <div className="mx-auto flex w-full max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-5 text-xs text-muted sm:px-6 lg:px-10">
          <p>© {new Date().getFullYear()} AniCOMS. Discover your next anime.</p>
          <p>
            Developed &amp; designed by{' '}
            <a
              href="https://gedeveloper.netlify.app"
              target="_blank"
              rel="noopener noreferrer"
              className="text-gradient font-bold transition hover:opacity-80"
            >
              GE. developer
            </a>
          </p>
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="inline-flex items-center gap-1.5 font-semibold text-zinc-300 transition hover:text-brand-blue"
          >
            Back to top <i className="fa-solid fa-arrow-up text-[10px]" aria-hidden="true" />
          </button>
        </div>
      </div>
    </footer>
  );
}
