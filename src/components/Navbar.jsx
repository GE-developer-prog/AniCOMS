import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import Logo from './Logo.jsx';
import { useOnline, useTheme, useToast, useWatchlist } from '../context/AppProviders.jsx';
import { fetchHomeSections } from '../services/anilist.js';
import { fallbackAnime } from '../data/fallbackAnime.js';
import { classNames } from '../utils/format.js';

export const NAV_LINKS = [
  { to: '/', label: 'Home', icon: 'fa-solid fa-house' },
  { to: '/explore', label: 'Explore', icon: 'fa-solid fa-compass' },
  { to: '/movies', label: 'Movies', icon: 'fa-solid fa-clapperboard' },
  { to: '/manga', label: 'Manga & Novels', icon: 'fa-solid fa-book-open' },
  { to: '/recommendations', label: 'Recommendations', icon: 'fa-solid fa-wand-magic-sparkles' },
  { to: '/trailers', label: 'Trailers', icon: 'fa-solid fa-play' },
  { to: '/news', label: 'News', icon: 'fa-solid fa-newspaper' },
  { to: '/western', label: 'Western', icon: 'fa-solid fa-mask' },
  { to: '/cast', label: 'Cast', icon: 'fa-solid fa-users' },
  { to: '/top-rated', label: 'Top Rated', icon: 'fa-solid fa-trophy' },
  { to: '/my-list', label: 'My List', icon: 'fa-solid fa-bookmark' },
  { to: '/platforms', label: 'Platforms', icon: 'fa-solid fa-tv' },
];

const PRIMARY_LINKS = NAV_LINKS.filter((link) =>
  ['/', '/explore', '/news', '/western', '/my-list'].includes(link.to),
);
const MORE_LINKS = NAV_LINKS.filter((link) => !PRIMARY_LINKS.includes(link));

export function OnlineBadge({ compact = false }) {
  const { isOnline } = useOnline();
  return (
    <span
      title={isOnline ? 'You are online — live data enabled' : 'You are offline — saved & cached content only'}
      className={classNames(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold',
        isOnline
          ? 'border-emerald-400/30 bg-emerald-400/10 text-emerald-300'
          : 'border-rose-400/40 bg-rose-400/10 text-rose-300',
      )}
    >
      <span className={classNames('relative flex h-2 w-2')}>
        <span
          className={classNames(
            'absolute inline-flex h-full w-full rounded-full opacity-60',
            isOnline ? 'animate-ping bg-emerald-400' : 'bg-rose-400',
          )}
        />
        <span
          className={classNames(
            'relative inline-flex h-2 w-2 rounded-full',
            isOnline ? 'bg-emerald-400' : 'bg-rose-400',
          )}
        />
      </span>
      {compact ? (isOnline ? 'Online' : 'Offline') : isOnline ? 'Online' : 'Offline mode'}
    </span>
  );
}

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const { count } = useWatchlist();
  const { theme, toggleTheme } = useTheme();
  const toast = useToast();
  const location = useLocation();
  const navigate = useNavigate();

  const surpriseMe = async () => {
    try {
      const sections = await fetchHomeSections();
      const pool = sections.trending?.length ? sections.trending : fallbackAnime;
      const pick = pool[Math.floor(Math.random() * pool.length)];
      navigate(`/anime/${pick.id}`);
      toast.info('Surprise pick', 'AniCOMS chose this one for you.');
    } catch {
      const pick = fallbackAnime[Math.floor(Math.random() * fallbackAnime.length)];
      navigate(`/anime/${pick.id}`);
    }
  };

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => { setMenuOpen(false); setMoreOpen(false); }, [location.pathname]);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [menuOpen]);

  const linkClass = ({ isActive }) =>
    classNames(
      'relative whitespace-nowrap rounded-full px-2.5 py-2 text-[13px] font-semibold transition duration-300 xl:px-3.5 xl:text-[13.5px]',
      isActive
        ? 'bg-white/10 text-white shadow-[inset_0_0_0_1px_rgb(139_92_246/0.45)]'
        : 'text-zinc-300 hover:bg-white/5 hover:text-white',
    );

  return (
    <header
      className={classNames(
        'fixed inset-x-0 top-0 z-[100] transition-all duration-500',
        scrolled || menuOpen
          ? 'header-blur border-b border-white/[0.08] shadow-card'
          : 'bg-gradient-to-b from-ink/85 to-transparent',
      )}
    >
      <nav
        className="mx-auto flex h-[68px] w-full max-w-[1440px] items-center gap-2 px-3 min-[400px]:px-4 sm:gap-3 sm:px-6 lg:px-10"
        aria-label="Main navigation"
      >
        <Logo />
        <div className="relative ml-4 hidden items-center gap-1 lg:flex">
          {PRIMARY_LINKS.map((link) => (
            <NavLink key={link.to} to={link.to} end={link.to === '/'} className={linkClass}>
              {link.label}
              {link.to === '/my-list' && count > 0 && (
                <span className="bg-brand-gradient btn-shine ml-1.5 rounded-full px-1.5 py-0.5 text-[10px] font-bold text-white">
                  {count}
                </span>
              )}
            </NavLink>
          ))}
          <button
            type="button"
            aria-expanded={moreOpen}
            onClick={() => setMoreOpen((open) => !open)}
            className={classNames(
              'whitespace-nowrap rounded-full px-3.5 py-2 text-[13.5px] font-semibold transition',
              MORE_LINKS.some((link) => link.to === location.pathname)
                ? 'bg-white/10 text-white shadow-[inset_0_0_0_1px_rgb(139_92_246/0.45)]'
                : 'text-zinc-300 hover:bg-white/5 hover:text-white',
            )}
          >
            More
            <i className={`fa-solid fa-chevron-down ml-1.5 text-[10px] transition ${moreOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
          </button>
          {moreOpen && (
            <div className="glass absolute left-full top-full z-50 mt-3 w-60 -translate-x-full rounded-3xl p-2 shadow-glow-purple">
              {MORE_LINKS.map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  className={({ isActive }) =>
                    classNames(
                      'flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-semibold transition',
                      isActive ? 'bg-brand-gradient text-white' : 'text-zinc-200 hover:bg-white/10',
                    )
                  }
                >
                  <i className={classNames(link.icon, 'w-5 text-center')} aria-hidden="true" />
                  {link.label}
                </NavLink>
              ))}
            </div>
          )}
        </div>

        <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2.5">
          <span className="hidden md:block">
            <OnlineBadge compact />
          </span>
          <button
            type="button"
            aria-label="Surprise me with a random anime"
            title="Surprise me"
            onClick={surpriseMe}
            className="glass hidden h-10 w-10 place-items-center rounded-full transition hover:border-brand-purple/60 hover:text-brand-purple sm:grid"
          >
            <i className="fa-solid fa-shuffle text-sm" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            aria-pressed={theme === 'light'}
            title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
            onClick={() => {
              toggleTheme();
              toast.info(
                theme === 'dark' ? 'Light mode on' : 'Dark mode on',
                theme === 'dark'
                  ? 'Every background is now light. Your choice is saved on this device.'
                  : 'Back to the cinematic dark AniCOMS look.',
              );
            }}
            className="glass grid h-9 w-9 place-items-center overflow-hidden rounded-full sm:h-10 sm:w-10 transition hover:border-amber-300/70 hover:text-amber-300"
          >
            <i
              key={theme}
              className={`${theme === 'dark' ? 'fa-solid fa-sun' : 'fa-solid fa-moon'} text-sm animate-pop-in`}
              aria-hidden="true"
            />
          </button>
          <button
            type="button"
            aria-label="Search anime (Ctrl+K)"
            title="Search (Ctrl+K)"
            onClick={() => window.dispatchEvent(new Event('anicoms:open-search'))}
            className="glass grid h-9 w-9 place-items-center rounded-full transition hover:border-brand-blue/60 sm:h-10 sm:w-10 hover:text-brand-blue"
          >
            <i className="fa-solid fa-magnifying-glass text-sm" aria-hidden="true" />
          </button>
          <Link
            to="/recommendations"
            className="bg-brand-gradient btn-shine hidden whitespace-nowrap rounded-full px-4 py-2.5 text-[13px] font-bold text-white shadow-glow-blue transition hover:brightness-110 lg:block"
          >
            <i className="fa-solid fa-wand-magic-sparkles mr-1.5" aria-hidden="true" />
            Find my anime
          </Link>
          <button
            type="button"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
            className="glass grid h-9 w-9 place-items-center rounded-full transition hover:border-brand-purple/60 sm:h-10 sm:w-10 lg:hidden"
          >
            <i className={menuOpen ? 'fa-solid fa-xmark' : 'fa-solid fa-bars'} aria-hidden="true" />
          </button>
        </div>
      </nav>

      {/* Mobile / tablet menu */}
      <div
        className={classNames(
          'overflow-hidden transition-[max-height,opacity] duration-500 ease-out lg:hidden',
          menuOpen ? 'max-h-[calc(100dvh-68px)] opacity-100' : 'max-h-0 opacity-0',
        )}
      >
        <div className="max-h-[calc(100dvh-68px)] overflow-y-auto bg-ink/95 px-4 pb-6 pt-2 backdrop-blur-2xl sm:px-6">
          <div className="mb-3 flex items-center justify-between">
            <OnlineBadge />
            <span className="text-xs text-muted">No account needed</span>
          </div>
          <div className="mb-3 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              aria-pressed={theme === 'light'}
              className="glass flex items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-bold"
            >
              <i className={theme === 'dark' ? 'fa-solid fa-sun text-amber-300' : 'fa-solid fa-moon text-brand-purple'} aria-hidden="true" />
              {theme === 'dark' ? 'Light mode' : 'Dark mode'}
            </button>
            <button
              type="button"
              onClick={surpriseMe}
              className="glass flex items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-bold"
            >
              <i className="fa-solid fa-shuffle text-brand-blue" aria-hidden="true" />
              Surprise me
            </button>
          </div>
          <ul className="grid gap-1.5">
            {NAV_LINKS.map((link, index) => (
              <li
                key={link.to}
                style={{ transitionDelay: menuOpen ? `${index * 40}ms` : '0ms' }}
                className={classNames(
                  'transition-all duration-500',
                  menuOpen ? 'translate-x-0 opacity-100' : 'translate-x-4 opacity-0',
                )}
              >
                <NavLink
                  to={link.to}
                  end={link.to === '/'}
                  className={({ isActive }) =>
                    classNames(
                      'flex items-center gap-3.5 rounded-2xl px-4 py-3.5 font-display text-[15px] font-semibold transition',
                      isActive
                        ? 'bg-brand-gradient btn-shine text-white shadow-glow-purple'
                        : 'bg-white/[0.04] text-zinc-200 hover:bg-white/[0.08]',
                    )
                  }
                >
                  <i className={classNames(link.icon, 'w-5 text-center')} aria-hidden="true" />
                  {link.label}
                  {link.to === '/my-list' && count > 0 && (
                    <span className="ml-auto rounded-full bg-white/20 px-2 py-0.5 text-xs font-bold">
                      {count}
                    </span>
                  )}
                  <i className="fa-solid fa-chevron-right ml-auto text-[10px] opacity-50" aria-hidden="true" />
                </NavLink>
              </li>
            ))}
          </ul>
          <p className="mt-4 px-1 text-xs leading-relaxed text-muted">
            Your watchlist and quiz answers are saved only in this browser — nothing to sign up for.
          </p>
        </div>
      </div>
    </header>
  );
}
