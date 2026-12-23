import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import AnimeCard from '../components/AnimeCard.jsx';
import AnimeRow from '../components/AnimeRow.jsx';
import { EmptyState, SectionHeading } from '../components/States.jsx';
import { useAlert, useToast, useWatchlist } from '../context/AppProviders.jsx';
import { animeTitle } from '../utils/format.js';
import { useReveal } from '../hooks/useReveal.js';

export default function MyList() {
  const {
    items, count, clear, importItems, recentlyViewed, quizPreferences,
    setQuizPreferences, clearAllLocalData,
  } = useWatchlist();
  const importRef = useRef(null);
  const { confirm } = useAlert();
  const toast = useToast();
  const [sort, setSort] = useState('recent');

  useReveal([count]);

  const sorted = [...items].sort((a, b) => {
    if (sort === 'title') return animeTitle(a).localeCompare(animeTitle(b));
    if (sort === 'rating') return (b.averageScore || 0) - (a.averageScore || 0);
    return (b.savedAt || 0) - (a.savedAt || 0);
  });

  const clearList = async () => {
    const approved = await confirm({
      title: 'Clear your whole list?',
      message: `This removes all ${count} saved title${count === 1 ? '' : 's'} from this browser. This cannot be undone.`,
      confirmText: 'Clear My List',
      danger: true,
      icon: 'fa-solid fa-trash-can',
    });
    if (approved) {
      clear();
      toast.success('My List cleared', 'Your watchlist on this device is empty.');
    }
  };

  const clearPreferences = async () => {
    const approved = await confirm({
      title: 'Clear saved preferences?',
      message: 'Your quiz answers and recently viewed titles will be removed from this browser. Your watchlist stays.',
      confirmText: 'Clear preferences',
      icon: 'fa-solid fa-sliders',
    });
    if (approved) {
      setQuizPreferences(null);
      toast.success('Preferences cleared', 'Quiz answers removed from this device.');
    }
  };

  const clearEverything = async () => {
    const approved = await confirm({
      title: 'Delete all AniCOMS data?',
      message: 'Watchlist, recently viewed titles and quiz preferences will all be removed from this browser. This cannot be undone.',
      confirmText: 'Delete everything',
      danger: true,
      icon: 'fa-solid fa-triangle-exclamation',
    });
    if (approved) {
      clearAllLocalData();
      toast.success('All local data deleted', 'AniCOMS is back to a fresh start on this device.');
    }
  };

  const copyList = async () => {
    const text = items
      .map((anime, index) => `${index + 1}. ${animeTitle(anime)}${anime.seasonYear ? ` (${anime.seasonYear})` : ''}`)
      .join('\n');
    try {
      await navigator.clipboard.writeText(`My AniCOMS list:\n${text}`);
      toast.success('List copied', 'Paste it anywhere to share your watchlist.');
    } catch {
      toast.error('Copy failed', 'Your browser blocked clipboard access.');
    }
  };

  const exportList = () => {
    const backup = {
      app: 'AniCOMS',
      exportedAt: new Date().toISOString(),
      items,
      quizPreferences,
    };
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' }),
    );
    const link = document.createElement('a');
    link.href = url;
    link.download = 'anicoms-my-list-backup.json';
    link.click();
    URL.revokeObjectURL(url);
    toast.success('Backup downloaded', 'Import this file on any device to restore your list.');
  };

  const importList = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      const added = importItems(data.items || data);
      if (data.quizPreferences) setQuizPreferences(data.quizPreferences);
      toast.success(
        'List imported',
        added > 0 ? `${added} title${added === 1 ? '' : 's'} added to My List.` : 'Everything in that backup is already saved.',
      );
    } catch {
      toast.error('Import failed', 'That file is not a valid AniCOMS backup.');
    }
  };

  return (
    <main className="bg-grid-glow mx-auto w-full max-w-[1440px] px-4 pb-16 pt-28 sm:px-6 lg:px-10">
      <SectionHeading
        eyebrow="Saved on this device"
        title="My List"
        description="Your personal watchlist — no account, stored only in this browser, and still here after you refresh. It does not sync across devices."
        action={
          count > 0 ? (
            <span className="bg-brand-gradient btn-shine shrink-0 rounded-full px-4 py-2 text-sm font-extrabold text-white shadow-glow-purple">
              {count} saved
            </span>
          ) : null
        }
      />

      {count === 0 ? (
        <>
          <div className="mb-6">
            <button
              type="button"
              onClick={() => importRef.current?.click()}
              className="glass rounded-full px-4 py-2.5 text-sm font-bold transition hover:border-brand-purple/60 hover:text-brand-purple"
            >
              <i className="fa-solid fa-file-import mr-2" aria-hidden="true" />
              Import a backup from another device
            </button>
            <input
              ref={importRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              aria-label="Import AniCOMS backup file"
              onChange={importList}
            />
          </div>
          <EmptyState
          illustration="/images/illustrations/empty-watchlist.svg"
          title="Your list is empty"
          message="Tap the bookmark icon on any anime poster and it will be saved here instantly — no sign-up, ever."
            actionLabel="Discover anime to save"
            actionTo="/explore"
          />
        </>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <label className="relative">
              <span className="sr-only">Sort My List</span>
              <select
                value={sort}
                onChange={(event) => setSort(event.target.value)}
                className="appearance-none rounded-full border border-white/10 bg-card py-2.5 pl-4 pr-10 text-sm font-semibold outline-none transition hover:border-white/25 focus:border-brand-blue/70"
              >
                <option value="recent">Recently added</option>
                <option value="title">Title A–Z</option>
                <option value="rating">Highest rated</option>
              </select>
              <i className="fa-solid fa-chevron-down pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[10px] text-muted" aria-hidden="true" />
            </label>
            <button
              type="button"
              onClick={copyList}
              className="glass rounded-full px-4 py-2.5 text-sm font-bold transition hover:border-brand-blue/60 hover:text-brand-blue"
            >
              <i className="fa-solid fa-copy mr-2" aria-hidden="true" />
              Copy list
            </button>
            <button
              type="button"
              onClick={exportList}
              className="glass rounded-full px-4 py-2.5 text-sm font-bold transition hover:border-brand-blue/60 hover:text-brand-blue"
            >
              <i className="fa-solid fa-file-export mr-2" aria-hidden="true" />
              Export backup
            </button>
            <button
              type="button"
              onClick={() => importRef.current?.click()}
              className="glass rounded-full px-4 py-2.5 text-sm font-bold transition hover:border-brand-purple/60 hover:text-brand-purple"
            >
              <i className="fa-solid fa-file-import mr-2" aria-hidden="true" />
              Import backup
            </button>
            <input
              ref={importRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              aria-label="Import AniCOMS backup file"
              onChange={importList}
            />
            <Link
              to="/explore"
              className="glass rounded-full px-4 py-2.5 text-sm font-bold transition hover:border-brand-purple/60 hover:text-brand-purple"
            >
              <i className="fa-solid fa-plus mr-2" aria-hidden="true" />
              Add more
            </Link>
            <button
              type="button"
              onClick={clearList}
              className="ml-auto rounded-full border border-rose-400/40 px-4 py-2.5 text-sm font-bold text-rose-300 transition hover:bg-rose-400/10"
            >
              <i className="fa-solid fa-trash-can mr-2" aria-hidden="true" />
              Clear list
            </button>
          </div>

          <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6">
            {sorted.map((anime) => (
              <AnimeCard key={anime.id} anime={anime} className="w-full sm:w-full lg:w-full" />
            ))}
          </div>
          <p className="mt-6 text-xs text-muted">
            Tap the filled bookmark on any poster to remove it — you will get an Undo option in the
            notification.
          </p>
        </>
      )}

      {recentlyViewed.length > 0 && (
        <div className="mt-10">
          <AnimeRow
            eyebrow="Keep going"
            title="Recently Viewed"
            description="Titles you opened on this device"
            items={recentlyViewed}
          />
        </div>
      )}

      {/* Local data controls */}
      <section className="mt-14 rounded-3xl bg-card p-6 ring-1 ring-white/[0.06] sm:p-7" data-reveal>
        <h2 className="font-display text-lg font-bold">
          <i className="fa-solid fa-hard-drive mr-2 text-brand-blue" aria-hidden="true" />
          Your data on this device
        </h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
          AniCOMS has no accounts and no backend. Your watchlist
          {quizPreferences ? ', quiz answers' : ''} and recently viewed titles are stored in this
          browser&apos;s LocalStorage only — never uploaded, never synced. You are in full control:
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          {quizPreferences && (
            <button
              type="button"
              onClick={clearPreferences}
              className="glass rounded-full px-5 py-2.5 text-sm font-bold transition hover:border-brand-blue/60 hover:text-brand-blue"
            >
              Clear quiz preferences
            </button>
          )}
          <button
            type="button"
            onClick={clearEverything}
            className="rounded-full border border-rose-400/40 px-5 py-2.5 text-sm font-bold text-rose-300 transition hover:bg-rose-400/10"
          >
            Delete all AniCOMS data
          </button>
        </div>
      </section>
    </main>
  );
}
