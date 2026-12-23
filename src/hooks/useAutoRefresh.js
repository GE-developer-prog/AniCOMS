import { useEffect, useRef } from 'react';

/**
 * Keeps live AniList data fresh without any backend:
 * - refetches when the visitor returns to the tab after being away
 * - refetches every 10 minutes while the page stays open
 * The AniList service caches for 5 minutes, so this never spams the API —
 * new anime, trailers, ratings and seasons simply appear on their own.
 */
export default function useAutoRefresh(refresh, { intervalMs = 10 * 60 * 1000 } = {}) {
  const refreshRef = useRef(refresh);
  refreshRef.current = refresh;
  const lastRunRef = useRef(Date.now());

  useEffect(() => {
    const maybeRefresh = () => {
      if (document.visibilityState !== 'visible') return;
      if (!navigator.onLine) return;
      if (Date.now() - lastRunRef.current < 5 * 60 * 1000) return;
      lastRunRef.current = Date.now();
      refreshRef.current?.();
    };
    const timer = setInterval(maybeRefresh, intervalMs);
    document.addEventListener('visibilitychange', maybeRefresh);
    window.addEventListener('focus', maybeRefresh);
    window.addEventListener('online', maybeRefresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', maybeRefresh);
      window.removeEventListener('focus', maybeRefresh);
      window.removeEventListener('online', maybeRefresh);
    };
  }, [intervalMs]);
}
