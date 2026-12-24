// Western animation from TVmaze — public API, no account, no key, no backend.
// TVmaze updates show data, ratings, schedules and next-episode info itself,
// so AniCOMS western sections stay current the same way AniList keeps anime current.

const API = 'https://api.tvmaze.com';
const CACHE_TTL_MS = 10 * 60 * 1000;
const cache = new Map();

let queue = Promise.resolve();
let lastRequestAt = 0;

function getJson(path) {
  const hit = cache.get(path);
  if (hit && Date.now() - hit.at < CACHE_TTL_MS) return Promise.resolve(hit.data);
  const run = async () => {
    const wait = Math.max(0, 350 - (Date.now() - lastRequestAt));
    if (wait) await new Promise((r) => setTimeout(r, wait));
    lastRequestAt = Date.now();
    if (typeof navigator !== 'undefined' && !navigator.onLine) throw new Error('offline');
    for (let attempt = 0; attempt < 2; attempt += 1) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 12000);
      try {
        const response = await fetch(`${API}${path}`, { signal: controller.signal });
        if (response.status === 429 && attempt === 0) {
          await new Promise((r) => setTimeout(r, 2500));
          lastRequestAt = Date.now();
          continue;
        }
        if (!response.ok) throw new Error(`TVmaze responded ${response.status}`);
        const data = await response.json();
        cache.set(path, { at: Date.now(), data });
        return data;
      } finally {
        clearTimeout(timer);
      }
    }
    throw new Error('TVmaze rate limit');
  };
  const result = queue.then(run, run);
  queue = result.catch(() => {});
  return result;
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
    nextEpisodeAirdate: show._embedded?.nextepisode?.airdate || null,
  };
}

const isAnimation = (show) => show && show.type === 'Animation';

// Airing means an episode is actually coming within 45 days — a show
// "Running; returning next year" (e.g. Family Guy) is NOT airing now.
export function isAiringNow(show) {
  // Actually airing = Running AND a dated next episode within 21 days.
  // No date, or a date further out, is NOT airing — no guessing.
  if (!show || show.status !== 'Running' || !show.nextEpisodeAirdate) return false;
  const days = (new Date(show.nextEpisodeAirdate) - new Date()) / 86400000;
  return days >= -1 && days <= 21;
}

async function broadSearch(q) {
  const results = await getJson(`/search/shows?q=${encodeURIComponent(q)}&embed[]=nextepisode`);
  return results.map((r) => r.show).filter(isAnimation).map(normaliseShow);
}

const SEARCH_ALIASES = {
  tmnt: 'Teenage Mutant Ninja Turtles',
  'ninja turtles': 'Teenage Mutant Ninja Turtles',
  atla: 'Avatar The Last Airbender',
  lok: 'The Legend of Korra',
  ppg: 'The Powerpuff Girls',
  knd: 'Codename Kids Next Door',
  fosters: "Foster's Home for Imaginary Friends",
  'fairly oddparents': 'The Fairly OddParents',
  'ed edd eddy': 'Ed Edd n Eddy',
  'scooby doo': 'Scooby-Doo',
  'tom and jerry': 'Tom and Jerry',
  'looney tunes': 'Looney Tunes',
  'young justice': 'Young Justice',
  'justice league unlimited': 'Justice League Unlimited',
};

export async function searchWestern(query, { exactOnly = false } = {}) {
  const raw = query.trim();
  const alias = SEARCH_ALIASES[raw.toLowerCase().replace(/\s+\d{4}$/, '')];
  const q = alias ? `${alias}${raw.match(/\s+(\d{4})$/) ? ` ${raw.match(/\s+(\d{4})$/)[1]}` : ''}` : raw;
  if (!q) return [];
  const tokens = q.toLowerCase().split(/\s+/).filter((t) => t.length > 2);
  const score = (show) => tokens.filter((t) => show.title.toLowerCase().includes(t)).length;
  // One request first. Extra variants only when the first result does not
  // actually match the typed title (misspellings like "Harvey breeks",
  // word order like "rex generator", grammar like "my adventure of
  // Superman") — capped at 3 requests so we never trip TVmaze 429 again.
  let shows = [];
  try { shows = await broadSearch(q); } catch { shows = []; }
  const best = shows.reduce((max, show) => Math.max(max, score(show)), 0);
  if (!exactOnly && best < tokens.length) {
    const merge = (found) => {
      const seen = new Set(shows.map((s) => s.id));
      found.forEach((show) => { if (!seen.has(show.id)) shows.push(show); });
    };
    try {
      const single = await getJson(`/singlesearch/shows?q=${encodeURIComponent(q)}&embed[]=nextepisode`);
      if (isAnimation(single)) merge([normaliseShow(single)]);
    } catch { /* fuzzy single-search found nothing */ }
    const longest = [...tokens].sort((a, b) => b.length - a.length)[0];
    if (longest && longest !== q.toLowerCase()) {
      try { merge(await broadSearch(longest)); } catch { /* keep first results */ }
    }
  }
  const year = q.match(/\b(19|20)\d{2}\b/)?.[0];
  return shows.sort((a, b) =>
    score(b) - score(a) ||
    Number(year && b.year === year) - Number(year && a.year === year) ||
    (b.weight || 0) - (a.weight || 0));
}

async function searchMany(queries) {
  const batches = await Promise.allSettled(queries.map((q) => searchWestern(q, { exactOnly: true })));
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
    searchMany(['Batman', 'Superman', 'Justice League', 'Harley Quinn', 'Young Justice', 'Teen Titans', 'Creature Commandos', 'Batman Caped Crusader', 'My Adventures with Superman', 'Kite Man', 'Green Lantern', 'Aquaman King of Atlantis']),
    searchMany(['X-Men', 'Spider-Man', 'Avengers', 'What If', 'Moon Girl', 'Iron Man', 'Your Friendly Neighborhood Spider-Man', 'Eyes of Wakanda', 'Marvel Zombies', 'Hulk', 'Guardians of the Galaxy', 'Big Hero 6']),
    searchMany([
      'Arcane', 'Rick and Morty', 'Avatar The Last Airbender', 'Invincible',
      'Gravity Falls', 'BoJack Horseman', 'Blue Eye Samurai', 'Castlevania',
      'The Legend of Vox Machina', 'Bob\'s Burgers', 'Danny Phantom', 'SpongeBob SquarePants', 'The Simpsons', 'Adventure Time', 'Steven Universe', 'Family Guy', 'American Dad', 'South Park', 'Ben 10', 'Generator Rex', 'Inside Job', 'The Lion Guard',
    ]),
  ]);
  const topRated = [...dc, ...marvel, ...hits]
    .filter((s, i, arr) => arr.findIndex((x) => x.id === s.id) === i)
    .filter((s) => s.rating)
    .sort((a, b) => b.rating - a.rating)
    .slice(0, 14);
  const airing = [...dc, ...marvel, ...hits]
    .filter((s, i, arr) => arr.findIndex((x) => x.id === s.id) === i)
    .filter(isAiringNow)
    .slice(0, 14);
  const trending = [...dc, ...marvel, ...hits]
    .filter((s, i, arr) => arr.findIndex((x) => x.id === s.id) === i)
    .sort((a, b) =>
      Number(isAiringNow(b)) - Number(isAiringNow(a)) || (b.weight || 0) - (a.weight || 0))
    .slice(0, 14);
  const today = new Date().toISOString().slice(0, 10);
  const isComingSoon = (show) =>
    show.status === 'In Development' ||
    (show.premiered && show.premiered > today) ||
    (show.status === 'Running' && show.nextEpisodeAirdate &&
      (new Date(show.nextEpisodeAirdate) - new Date()) / 86400000 > 45);
  const comingSoon = [...dc, ...marvel, ...hits]
    .filter((s, i, arr) => arr.findIndex((x) => x.id === s.id) === i)
    .filter(isComingSoon)
    .slice(0, 14);
  const byRating = (list) =>
    [...list].filter((show) => show.rating).sort((a, b) => b.rating - a.rating).slice(0, 14);
  return {
    dc, marvel, hits, topRated, airing, trending, comingSoon,
    dcComingSoon: dc.filter(isComingSoon).slice(0, 14),
    marvelComingSoon: marvel.filter(isComingSoon).slice(0, 14),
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
