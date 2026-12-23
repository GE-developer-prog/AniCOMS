// Western animation from TVmaze — public API, no account, no key, no backend.
// TVmaze updates show data, ratings, schedules and next-episode info itself,
// so AniCOMS western sections stay current the same way AniList keeps anime current.

const API = 'https://api.tvmaze.com';
const CACHE_TTL_MS = 10 * 60 * 1000;
const cache = new Map();

async function getJson(path) {
  const hit = cache.get(path);
  if (hit && Date.now() - hit.at < CACHE_TTL_MS) return hit.data;
  if (typeof navigator !== 'undefined' && !navigator.onLine) throw new Error('offline');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const response = await fetch(`${API}${path}`, { signal: controller.signal });
    if (!response.ok) throw new Error(`TVmaze responded ${response.status}`);
    const data = await response.json();
    cache.set(path, { at: Date.now(), data });
    return data;
  } finally {
    clearTimeout(timer);
  }
}

export function normaliseShow(show) {
  if (!show) return null;
  return {
    id: `tv-${show.id}`,
    tvmazeId: show.id,
    title: show.name,
    type: show.type,
    genres: show.genres || [],
    status: show.status,
    premiered: show.premiered,
    year: show.premiered ? show.premiered.slice(0, 4) : null,
    rating: show.rating?.average || null,
    weight: show.weight || 0,
    network: show.webChannel?.name || show.network?.name || null,
    image: show.image?.original || show.image?.medium || null,
    summary: (show.summary || '').replace(/<[^>]*>/g, '').trim(),
    officialSite: show.officialSite || null,
    tvmazeUrl: show.url,
    nextEpisodeUrl: show._links?.nextepisode?.href || null,
  };
}

const isAnimation = (show) => show && show.type === 'Animation' && show.image;

export async function searchWestern(query) {
  const results = await getJson(`/search/shows?q=${encodeURIComponent(query)}`);
  return results.map((r) => r.show).filter(isAnimation).map(normaliseShow);
}

async function searchMany(queries) {
  const batches = await Promise.allSettled(queries.map((q) => searchWestern(q)));
  const seen = new Set();
  const shows = [];
  batches.forEach((batch) => {
    if (batch.status !== 'fulfilled') return;
    batch.value.forEach((show) => {
      if (!seen.has(show.id)) {
        seen.add(show.id);
        shows.push(show);
      }
    });
  });
  return shows.sort((a, b) => (b.weight || 0) - (a.weight || 0));
}

export async function fetchWesternSections() {
  const [dc, marvel, hits] = await Promise.all([
    searchMany(['Batman', 'Superman', 'Justice League', 'Harley Quinn', 'Young Justice', 'Teen Titans']),
    searchMany(['X-Men', 'Spider-Man', 'Avengers', 'What If', 'Moon Girl', 'Iron Man']),
    searchMany([
      'Arcane', 'Rick and Morty', 'Avatar The Last Airbender', 'Invincible',
      'Gravity Falls', 'BoJack Horseman', 'Blue Eye Samurai', 'Castlevania',
      'The Legend of Vox Machina', 'Bob\'s Burgers',
    ]),
  ]);
  const topRated = [...dc, ...marvel, ...hits]
    .filter((s, i, arr) => arr.findIndex((x) => x.id === s.id) === i)
    .filter((s) => s.rating)
    .sort((a, b) => b.rating - a.rating)
    .slice(0, 14);
  const airing = [...dc, ...marvel, ...hits]
    .filter((s, i, arr) => arr.findIndex((x) => x.id === s.id) === i)
    .filter((s) => s.status === 'Running')
    .slice(0, 14);
  const trending = [...dc, ...marvel, ...hits]
    .filter((s, i, arr) => arr.findIndex((x) => x.id === s.id) === i)
    .sort((a, b) => (b.weight || 0) - (a.weight || 0))
    .slice(0, 14);
  const byRating = (list) =>
    [...list].filter((show) => show.rating).sort((a, b) => b.rating - a.rating).slice(0, 14);
  return {
    dc, marvel, hits, topRated, airing, trending,
    dcTopRated: byRating(dc),
    marvelTopRated: byRating(marvel),
  };
}

export async function fetchNextEpisode(show) {
  if (!show?.nextEpisodeUrl) return null;
  try {
    const path = show.nextEpisodeUrl.replace(API, '');
    const episode = await getJson(path);
    return {
      name: episode.name,
      season: episode.season,
      number: episode.number,
      airdate: episode.airdate,
      airstamp: episode.airstamp,
    };
  } catch {
    return null;
  }
}

/** Cast (voice actors) for a western show from TVmaze. */
export async function fetchWesternCast(showId) {
  try {
    const response = await fetch(`${API}/shows/${showId}/cast`);
    if (!response.ok) return [];
    const data = await response.json();
    return data.slice(0, 12).map((entry) => ({
      id: entry.person?.id,
      actor: entry.person?.name,
      character: entry.character?.name,
      image: entry.person?.image?.medium || entry.character?.image?.medium || null,
      characterImage: entry.character?.image?.medium || null,
    })).filter((c) => c.actor);
  } catch {
    return [];
  }
}

/** One western show by TVmaze id, for its own details page. */
export async function fetchWesternShow(id) {
  const show = await getJson(`/shows/${id}`);
  if (!show || show.type !== 'Animation') return null;
  return normaliseShow(show);
}
