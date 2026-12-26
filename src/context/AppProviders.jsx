import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { animeTitle, classNames } from '../utils/format.js';

// ─────────────────────────────────────────────────────────────────────────────
// App-wide providers: Toasts, styled Alerts, Online/Offline status and the
// LocalStorage watchlist. Everything here runs in the visitor's browser —
// no account, no backend, no personal information ever leaves the device.
// ─────────────────────────────────────────────────────────────────────────────

const ToastContext = createContext(null);
const AlertContext = createContext(null);
const OnlineContext = createContext(null);
const WatchlistContext = createContext(null);
const ThemeContext = createContext(null);

export const useToast = () => useContext(ToastContext);
export const useAlert = () => useContext(AlertContext);
export const useOnline = () => useContext(OnlineContext);
export const useWatchlist = () => useContext(WatchlistContext);
export const useTheme = () => useContext(ThemeContext);

export const STORAGE_KEYS = {
  watchlist: 'anicoms-watchlist',
  recentlyViewed: 'anicoms-recently-viewed',
  quizPreferences: 'anicoms-quiz-preferences',
  settings: 'anicoms-settings',
};

function readStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

let persistRequested = false;

/** Ask the browser to mark AniCOMS storage as persistent, so the
 * phone does not auto-delete My List when storage runs low.
 * (Manual "clear site data" and uninstall still erase it — only a
 * server account could survive those, and AniCOMS has no backend.) */
function requestPersistentStorage() {
  if (persistRequested) return;
  persistRequested = true;
  try {
    navigator.storage?.persist?.().catch(() => {});
  } catch {
    // Unsupported browser: storage stays best-effort.
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    if (key === STORAGE_KEYS.watchlist) requestPersistentStorage();
  } catch {
    // Private mode / storage full: the app keeps working in-memory.
  }
}

/* ── Toast notifications ─────────────────────────────────────────────────── */

const TOAST_STYLES = {
  success: { icon: 'fa-solid fa-circle-check', accent: 'text-emerald-400', bar: 'bg-emerald-400' },
  error: { icon: 'fa-solid fa-circle-exclamation', accent: 'text-rose-400', bar: 'bg-rose-400' },
  warning: { icon: 'fa-solid fa-triangle-exclamation', accent: 'text-amber-300', bar: 'bg-amber-300' },
  info: { icon: 'fa-solid fa-circle-info', accent: 'text-brand-blue', bar: 'bg-brand-gradient' },
  offline: { icon: 'fa-solid fa-wifi', accent: 'text-rose-400', bar: 'bg-rose-400' },
  online: { icon: 'fa-solid fa-wifi', accent: 'text-emerald-400', bar: 'bg-emerald-400' },
};

function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const idRef = useRef(0);

  const dismiss = useCallback((id) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const toast = useCallback(
    ({ type = 'info', title, message, duration = 4200, action } = {}) => {
      const id = ++idRef.current;
      setToasts((current) => [...current.slice(-3), { id, type, title, message, duration, action }]);
      if (duration > 0) setTimeout(() => dismiss(id), duration);
      return id;
    },
    [dismiss],
  );

  const api = useMemo(
    () => ({
      toast,
      success: (title, message, options) => toast({ type: 'success', title, message, ...options }),
      error: (title, message, options) => toast({ type: 'error', title, message, ...options }),
      warning: (title, message, options) => toast({ type: 'warning', title, message, ...options }),
      info: (title, message, options) => toast({ type: 'info', title, message, ...options }),
      dismiss,
    }),
    [toast, dismiss],
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed bottom-24 left-3 z-[120] flex w-[calc(100vw-6.5rem)] max-w-sm flex-col gap-2.5 sm:bottom-6 sm:left-6"
      >
        {toasts.map((item) => {
          const style = TOAST_STYLES[item.type] || TOAST_STYLES.info;
          return (
            <div
              key={item.id}
              role="status"
              className="glass pointer-events-auto relative overflow-hidden rounded-2xl border border-white/10 shadow-card animate-toast-in"
            >
              <div className="flex items-start gap-3 p-3.5 pr-10">
                <span className={classNames('mt-0.5 text-lg', style.accent)}>
                  <i className={style.icon} aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  {item.title && (
                    <p className="font-display text-sm font-semibold leading-snug">{item.title}</p>
                  )}
                  {item.message && (
                    <p className="mt-0.5 text-[13px] leading-snug text-muted">{item.message}</p>
                  )}
                  {item.action && (
                    <button
                      type="button"
                      onClick={() => {
                        item.action.onClick?.();
                        dismiss(item.id);
                      }}
                      className="mt-2 text-[13px] font-semibold text-brand-blue transition hover:text-white"
                    >
                      {item.action.label}
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  aria-label="Dismiss notification"
                  onClick={() => dismiss(item.id)}
                  className="absolute right-2.5 top-2.5 grid h-7 w-7 place-items-center rounded-full text-muted transition hover:bg-white/10 hover:text-white"
                >
                  <i className="fa-solid fa-xmark text-xs" aria-hidden="true" />
                </button>
              </div>
              {item.duration > 0 && (
                <span
                  className={classNames('toast-progress absolute bottom-0 left-0 h-0.5 w-full', style.bar)}
                  style={{ animationDuration: `${item.duration}ms` }}
                />
              )}
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

/* ── Styled alert / confirm dialogs (replace window.alert / confirm) ────── */

function AlertProvider({ children }) {
  const [dialog, setDialog] = useState(null);
  const resolverRef = useRef(null);

  const close = useCallback((result) => {
    setDialog(null);
    resolverRef.current?.(result);
    resolverRef.current = null;
  }, []);

  const confirm = useCallback(
    ({
      title = 'Are you sure?',
      message = '',
      confirmText = 'Confirm',
      cancelText = 'Cancel',
      danger = false,
      icon = 'fa-solid fa-circle-question',
    } = {}) =>
      new Promise((resolve) => {
        resolverRef.current = resolve;
        setDialog({ kind: 'confirm', title, message, confirmText, cancelText, danger, icon });
      }),
    [],
  );

  const alert = useCallback(
    ({ title = 'AniCOMS', message = '', confirmText = 'Got it', icon = 'fa-solid fa-bell' } = {}) =>
      new Promise((resolve) => {
        resolverRef.current = resolve;
        setDialog({ kind: 'alert', title, message, confirmText, icon });
      }),
    [],
  );

  useEffect(() => {
    if (!dialog) return undefined;
    const onKey = (event) => {
      if (event.key === 'Escape') close(false);
      if (event.key === 'Enter') close(true);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [dialog, close]);

  const api = useMemo(() => ({ confirm, alert }), [confirm, alert]);

  return (
    <AlertContext.Provider value={api}>
      {children}
      {dialog && (
        <div
          className="fixed inset-0 z-[130] grid place-items-center bg-ink/70 p-4 backdrop-blur-sm animate-fade-in"
          role="presentation"
          onClick={() => close(false)}
        >
          <div
            role="alertdialog"
            aria-modal="true"
            aria-label={dialog.title}
            className="ring-gradient w-full max-w-md rounded-3xl p-6 shadow-card animate-pop-in sm:p-7"
            onClick={(event) => event.stopPropagation()}
          >
            <div
              className={classNames(
                'mb-4 grid h-14 w-14 place-items-center rounded-2xl text-2xl',
                dialog.danger
                  ? 'bg-rose-500/15 text-rose-400'
                  : 'bg-brand-gradient btn-shine text-white shadow-glow-purple',
              )}
            >
              <i className={dialog.icon} aria-hidden="true" />
            </div>
            <h2 className="font-display text-xl font-bold">{dialog.title}</h2>
            {dialog.message && <p className="mt-2 text-sm leading-relaxed text-muted">{dialog.message}</p>}
            <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
              {dialog.kind === 'confirm' && (
                <button
                  type="button"
                  onClick={() => close(false)}
                  className="rounded-full border border-white/15 px-5 py-2.5 text-sm font-semibold transition hover:bg-white/10"
                >
                  {dialog.cancelText}
                </button>
              )}
              <button
                type="button"
                autoFocus
                onClick={() => close(true)}
                className={classNames(
                  'rounded-full px-5 py-2.5 text-sm font-semibold text-white transition hover:brightness-110',
                  dialog.danger ? 'bg-rose-600' : 'bg-brand-gradient btn-shine shadow-glow-blue',
                )}
              >
                {dialog.confirmText}
              </button>
            </div>
          </div>
        </div>
      )}
    </AlertContext.Provider>
  );
}

/* ── Online / offline detection ──────────────────────────────────────────── */

function OnlineProvider({ children }) {
  const { toast } = useToast();
  const [isOnline, setIsOnline] = useState(
    () => typeof navigator === 'undefined' || navigator.onLine,
  );
  const [lastChangedAt, setLastChangedAt] = useState(null);
  const firstRender = useRef(true);

  useEffect(() => {
    const goOnline = () => {
      setIsOnline(true);
      setLastChangedAt(new Date());
      toast({
        type: 'online',
        title: 'Back online',
        message: 'Connection restored. Live anime data will refresh automatically.',
      });
    };
    const goOffline = () => {
      setIsOnline(false);
      setLastChangedAt(new Date());
      toast({
        type: 'offline',
        title: 'You are offline',
        message: 'AniCOMS keeps working with your saved list and cached pages.',
        duration: 6000,
      });
    };
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    if (firstRender.current) {
      firstRender.current = false;
      if (!navigator.onLine) {
        toast({
          type: 'offline',
          title: 'You are offline',
          message: 'Showing cached and saved content until your connection returns.',
          duration: 6000,
        });
      }
    }
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, [toast]);

  const value = useMemo(() => ({ isOnline, lastChangedAt }), [isOnline, lastChangedAt]);
  return <OnlineContext.Provider value={value}>{children}</OnlineContext.Provider>;
}

/* ── Watchlist, recently viewed and quiz preferences (LocalStorage) ─────── */

function snapshot(anime) {
  return {
    id: anime.id,
    title: anime.title,
    coverImage: anime.coverImage,
    bannerImage: anime.bannerImage || null,
    averageScore: anime.averageScore ?? null,
    seasonYear: anime.seasonYear ?? null,
    format: anime.format || null,
    episodes: anime.episodes ?? null,
    genres: anime.genres || [],
    trailer: anime.trailer || null,
    savedAt: Date.now(),
  };
}

function WatchlistProvider({ children }) {
  const { toast } = useToast();
  const [items, setItems] = useState(() => readStorage(STORAGE_KEYS.watchlist, []));
  const [recentlyViewed, setRecentlyViewed] = useState(() =>
    readStorage(STORAGE_KEYS.recentlyViewed, []),
  );
  const [quizPreferences, setQuizPreferencesState] = useState(() =>
    readStorage(STORAGE_KEYS.quizPreferences, null),
  );

  useEffect(() => writeStorage(STORAGE_KEYS.watchlist, items), [items]);
  useEffect(() => writeStorage(STORAGE_KEYS.recentlyViewed, recentlyViewed), [recentlyViewed]);

  const isSaved = useCallback((id) => items.some((item) => item.id === id), [items]);

  const add = useCallback(
    (anime, { silent = false } = {}) => {
      setItems((current) =>
        current.some((item) => item.id === anime.id) ? current : [snapshot(anime), ...current],
      );
      if (!silent) {
        toast({
          type: 'success',
          title: 'Added to My List',
          message: `${animeTitle(anime)} is saved on this device.`,
        });
      }
    },
    [toast],
  );

  const remove = useCallback(
    (anime, { silent = false } = {}) => {
      setItems((current) => current.filter((item) => item.id !== anime.id));
      if (!silent) {
        toast({
          type: 'info',
          title: 'Removed from My List',
          message: animeTitle(anime),
          action: { label: 'Undo', onClick: () => add(anime, { silent: true }) },
        });
      }
    },
    [toast, add],
  );

  const toggle = useCallback(
    (anime) => {
      if (isSaved(anime.id)) remove(anime);
      else add(anime);
    },
    [isSaved, add, remove],
  );

  const clear = useCallback(() => setItems([]), []);

  // Import a previously exported watchlist backup (merges, de-duplicated).
  const importItems = useCallback((incoming) => {
    if (!Array.isArray(incoming)) return 0;
    const valid = incoming.filter((item) => item && item.id && item.title);
    let added = 0;
    setItems((current) => {
      const known = new Set(current.map((item) => item.id));
      const fresh = valid.filter((item) => !known.has(item.id));
      added = fresh.length;
      return [...fresh, ...current];
    });
    return added;
  }, []);

  const markViewed = useCallback((anime) => {
    if (!anime?.id) return;
    setRecentlyViewed((current) =>
      [snapshot(anime), ...current.filter((item) => item.id !== anime.id)].slice(0, 12),
    );
  }, []);

  const setQuizPreferences = useCallback((preferences) => {
    setQuizPreferencesState(preferences);
    if (preferences) writeStorage(STORAGE_KEYS.quizPreferences, preferences);
    else {
      try {
        localStorage.removeItem(STORAGE_KEYS.quizPreferences);
      } catch {
        /* ignore */
      }
    }
  }, []);

  const clearAllLocalData = useCallback(() => {
    setItems([]);
    setRecentlyViewed([]);
    setQuizPreferences(null);
    for (const key of Object.values(STORAGE_KEYS)) {
      try {
        localStorage.removeItem(key);
      } catch {
        /* ignore */
      }
    }
  }, [setQuizPreferences]);

  const favouriteGenres = useMemo(() => {
    const counts = new Map();
    for (const item of items) {
      for (const genre of item.genres || []) counts.set(genre, (counts.get(genre) || 0) + 1);
    }
    const fromQuiz = quizPreferences?.genres || [];
    return [...new Set([...fromQuiz, ...[...counts.entries()].sort((a, b) => b[1] - a[1]).map(([g]) => g)])];
  }, [items, quizPreferences]);

  const value = useMemo(
    () => ({
      items,
      count: items.length,
      isSaved,
      add,
      remove,
      toggle,
      clear,
      importItems,
      recentlyViewed,
      markViewed,
      quizPreferences,
      setQuizPreferences,
      clearAllLocalData,
      favouriteGenres,
    }),
    [
      items, isSaved, add, remove, toggle, clear, importItems, recentlyViewed, markViewed,
      quizPreferences, setQuizPreferences, clearAllLocalData, favouriteGenres,
    ],
  );

  return <WatchlistContext.Provider value={value}>{children}</WatchlistContext.Provider>;
}

/* ── Dark / light theme ──────────────────────────────────────────────────── */

function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(() => {
    try {
      return localStorage.getItem('anicoms-theme') === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  });

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'light' ? '#F4F6FB' : '#09090F');
    try {
      localStorage.setItem('anicoms-theme', theme);
    } catch {
      /* ignore */
    }
  }, [theme]);

  const setTheme = useCallback((next) => setThemeState(next === 'light' ? 'light' : 'dark'), []);
  const toggleTheme = useCallback(
    () => setThemeState((current) => (current === 'dark' ? 'light' : 'dark')),
    [],
  );

  const value = useMemo(
    () => ({ theme, isDark: theme === 'dark', setTheme, toggleTheme }),
    [theme, setTheme, toggleTheme],
  );
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export default function AppProviders({ children }) {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AlertProvider>
          <OnlineProvider>
            <WatchlistProvider>{children}</WatchlistProvider>
          </OnlineProvider>
        </AlertProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
