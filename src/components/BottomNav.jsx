import { NavLink } from 'react-router-dom';
import { useWatchlist } from '../context/AppProviders.jsx';
import { classNames } from '../utils/format.js';

const ITEMS = [
  { to: '/', label: 'Home', icon: 'fa-solid fa-house' },
  { to: '/explore', label: 'Discover', icon: 'fa-solid fa-compass' },
  { to: '/news', label: 'News', icon: 'fa-solid fa-newspaper' },
  { to: '/western', label: 'Western', icon: 'fa-solid fa-mask' },
  { to: '/my-list', label: 'My List', icon: 'fa-solid fa-bookmark' },
];

/** App-style bottom navigation for phones — AniCOMS colours, not a copy. */
export default function BottomNav() {
  const { count } = useWatchlist();
  return (
    <nav
      aria-label="Mobile navigation"
      className="glass fixed inset-x-3 bottom-3 z-[95] rounded-[26px] shadow-glow-purple lg:hidden"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      <ul className="grid grid-cols-5">
        {ITEMS.map((item) => (
          <li key={item.to}>
            <NavLink
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                classNames(
                  'relative flex flex-col items-center gap-1 px-1 py-2.5 text-[10.5px] font-bold transition',
                  isActive ? 'text-brand-blue' : 'text-zinc-400 hover:text-white',
                )
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    className={classNames(
                      'bg-brand-gradient absolute top-0 h-1 rounded-full transition-all duration-500',
                      isActive ? 'w-8 opacity-100' : 'w-0 opacity-0',
                    )}
                    aria-hidden="true"
                  />
                  <span className="relative">
                    <i className={classNames(item.icon, 'text-[17px]')} aria-hidden="true" />
                    {item.to === '/my-list' && count > 0 && (
                      <span className="bg-brand-gradient absolute -right-3 -top-1.5 rounded-full px-1.5 py-px text-[9px] font-black text-white">
                        {count}
                      </span>
                    )}
                  </span>
                  {item.label}
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
