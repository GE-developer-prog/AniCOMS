import { forwardRef } from 'react';
import { ANIME_FORMATS, ANIME_GENRES, ANIME_TAGS } from '../services/anilist.js';
import { classNames } from '../utils/format.js';

export const SearchBar = forwardRef(function SearchBar(
  { value, onChange, placeholder = 'Search anime by title…', label = 'Search anime' },
  ref,
) {
  return (
    <label className="glass group flex items-center gap-3 rounded-full px-5 py-1.5 transition focus-within:border-brand-blue/70 focus-within:shadow-glow-blue">
      <i className="fa-solid fa-magnifying-glass text-brand-blue" aria-hidden="true" />
      <span className="sr-only">{label}</span>
      <input
        ref={ref}
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="w-full bg-transparent py-2.5 text-[15px] outline-none placeholder:text-zinc-500"
      />
      {value && (
        <button
          type="button"
          aria-label="Clear search"
          onClick={() => onChange('')}
          className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-muted transition hover:bg-white/10 hover:text-white"
        >
          <i className="fa-solid fa-xmark text-xs" aria-hidden="true" />
        </button>
      )}
    </label>
  );
});

const selectClass =
  'w-full appearance-none rounded-xl border border-white/10 bg-card px-3.5 py-2.5 pr-9 text-sm font-medium outline-none transition hover:border-white/25 focus:border-brand-blue/70';

function FilterSelect({ label, value, onChange, children }) {
  return (
    <label className="relative block">
      <span className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.18em] text-muted">
        {label}
      </span>
      <select value={value} onChange={(event) => onChange(event.target.value)} className={selectClass} aria-label={label}>
        {children}
      </select>
      <i className="fa-solid fa-chevron-down pointer-events-none absolute bottom-3.5 right-3.5 text-[10px] text-muted" aria-hidden="true" />
    </label>
  );
}

const SORT_OPTIONS = [
  { value: 'popularity', label: 'Most popular' },
  { value: 'rating', label: 'Highest rated' },
  { value: 'trending', label: 'Trending' },
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'title', label: 'Title A–Z' },
];

export function FilterPanel({ filters, onChange, showFormat = true, showSeason = true }) {
  const years = [];
  for (let year = new Date().getFullYear() + 1; year >= 1960; year -= 1) years.push(year);
  const set = (key) => (value) => onChange({ ...filters, [key]: value });

  return (
    <div className="glass rounded-3xl p-4 sm:p-5">
      <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Quick genres">
        {['', 'Action', 'Romance', 'Comedy', 'Fantasy', 'Isekai', 'Shounen', 'Psychological'].map((genre) => (
          <button
            key={genre || 'all'}
            type="button"
            aria-pressed={filters.genre === genre}
            onClick={() => set('genre')(genre)}
            className={classNames(
              'rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition',
              filters.genre === genre
                ? 'bg-brand-gradient btn-shine text-white shadow-glow-blue'
                : 'bg-white/[0.06] text-zinc-300 hover:bg-white/[0.12]',
            )}
          >
            {genre || 'All genres'}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <FilterSelect label="Genre (all)" value={filters.genre || ''} onChange={set('genre')}>
          <option value="">All genres</option>
          <optgroup label="Genres">
            {ANIME_GENRES.map((genre) => (
              <option key={genre} value={genre}>{genre}</option>
            ))}
          </optgroup>
          <optgroup label="Tags & demographics">
            {ANIME_TAGS.map((tag) => (
              <option key={tag} value={tag}>{tag}</option>
            ))}
          </optgroup>
        </FilterSelect>
        {showFormat && (
          <FilterSelect label="Format" value={filters.format || ''} onChange={set('format')}>
            <option value="">All formats</option>
            {ANIME_FORMATS.map((format) => (
              <option key={format.value} value={format.value}>{format.label}</option>
            ))}
          </FilterSelect>
        )}
        <FilterSelect label="Release year" value={filters.year || ''} onChange={set('year')}>
          <option value="">Any year</option>
          {years.map((year) => (
            <option key={year} value={year}>{year}</option>
          ))}
        </FilterSelect>
        {showSeason && (
          <FilterSelect label="Season" value={filters.season || ''} onChange={set('season')}>
            <option value="">Any season</option>
            <option value="WINTER">Winter</option>
            <option value="SPRING">Spring</option>
            <option value="SUMMER">Summer</option>
            <option value="FALL">Fall</option>
          </FilterSelect>
        )}
        <FilterSelect label="Sort by" value={filters.sort || 'popularity'} onChange={set('sort')}>
          {SORT_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>{option.label}</option>
          ))}
        </FilterSelect>
      </div>
    </div>
  );
}
