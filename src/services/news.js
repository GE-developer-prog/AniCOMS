// Anime news from Anime News Network's public RSS feed.
// Read through the free rss2json bridge (browsers cannot fetch RSS directly
// due to CORS). No account, no API key, no backend. Headlines + summaries
// only — full articles stay on ANN with attribution and outbound links.

const FEEDS = {
  anime: 'https://www.animenewsnetwork.com/all/rss.xml',
  western: 'https://www.cartoonbrew.com/feed',
};
const CACHE_TTL_MS = 15 * 60 * 1000;

const memoryCaches = {};

function readCache(kind) {
  const memoryCache = memoryCaches[kind];
  if (memoryCache && Date.now() - memoryCache.at < CACHE_TTL_MS) return memoryCache.items;
  try {
    const raw = sessionStorage.getItem(`anicoms-news-cache-${kind}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (Date.now() - parsed.at < CACHE_TTL_MS) {
      memoryCaches[kind] = parsed;
      return parsed.items;
    }
  } catch {
    /* ignore */
  }
  return null;
}

function writeCache(kind, items) {
  memoryCaches[kind] = { at: Date.now(), items };
  try {
    sessionStorage.setItem(`anicoms-news-cache-${kind}`, JSON.stringify(memoryCaches[kind]));
  } catch {
    /* ignore */
  }
}

export async function fetchAnimeNews(limit = 24, kind = 'anime') {
  const cached = readCache(kind);
  if (cached) return cached.slice(0, limit);
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    throw new Error('offline');
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const bridge = `https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(FEEDS[kind] || FEEDS.anime)}`;
    const response = await fetch(bridge, { signal: controller.signal });
    if (!response.ok) throw new Error(`News feed responded ${response.status}`);
    const data = await response.json();
    if (data.status !== 'ok' || !Array.isArray(data.items)) {
      throw new Error('News feed unavailable');
    }
    const items = data.items
      .filter((item) => item.title && item.link)
      .map((item) => ({
        title: item.title.trim(),
        link: item.link,
        pubDate: item.pubDate,
        description: (item.description || '')
          .replace(/&lt;/g, '<')
          .replace(/&gt;/g, '>')
          .replace(/<[^>]*>/g, '')
          .replace(/&amp;/g, '&')
          .replace(/&quot;/g, '"')
          .replace(/&#39;|&apos;/g, "'")
          .trim(),
        categories: item.categories?.length ? item.categories : [kind === 'western' ? 'Western' : 'Anime'],
        source: kind === 'western' ? 'Cartoon Brew' : 'Anime News Network',
      }));
    writeCache(kind, items);
    return items.slice(0, limit);
  } finally {
    clearTimeout(timer);
  }
}

export function newsDateLabel(pubDate) {
  const date = new Date(pubDate.replace(' ', 'T') + 'Z');
  if (Number.isNaN(date.getTime())) return '';
  const diffHours = Math.floor((Date.now() - date.getTime()) / 3600000);
  if (diffHours < 1) return 'Just now';
  if (diffHours < 24) return `${diffHours}h ago`;
  const days = Math.floor(diffHours / 24);
  if (days < 7) return `${days}d ago`;
  return date.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}
