// Western animation from TVmaze — public API, no account, no key, no backend.
// TVmaze updates show data, ratings, schedules and next-episode info itself,
// so AniCOMS western sections stay current the same way AniList keeps anime current.

import { discoverTmdbAnimation, fetchTmdbDetails, searchTmdbAnimation } from './tmdb.js';

const API = 'https://api.tvmaze.com';
const CACHE_TTL_MS = 10 * 60 * 1000;
const cache = new Map();

let queue = Promise.resolve();
let lastRequestAt = 0;

function readPersisted(path) {
  try {
    const raw = localStorage.getItem(`anicoms-tvmaze:${path}`);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}

function getJson(path) {
  const hit = cache.get(path) || readPersisted(path);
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
        try { localStorage.setItem(`anicoms-tvmaze:${path}`, JSON.stringify({ at: Date.now(), data })); } catch { /* storage full */ }
        return data;
      } finally {
        clearTimeout(timer);
      }
    }
    throw new Error('TVmaze rate limit');
  };
  const result = queue.then(run, run);
  queue = result.catch(() => {});
  // Never fail the page for a refresh: if the live request dies but we
  // have an older cached copy, serve that instead of an error.
  return result.catch((error) => {
    const stale = cache.get(path) || readPersisted(path);
    if (stale) return stale.data;
    throw error;
  });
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
    origin: show.network?.country?.name || show.webChannel?.country?.name || null,
    image: show.image?.original || show.image?.medium || null,
    summary: (show.summary || '').replace(/<[^>]*>/g, '').trim(),
    officialSite: show.officialSite || null,
    tvmazeUrl: show.url,
    nextEpisodeUrl: show._links?.nextepisode?.href || null,
    nextEpisodeAirdate: show._embedded?.nextepisode?.airdate || null,
    previousEpisodeAirdate: show._embedded?.previousepisode?.airdate || null,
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
  const results = await getJson(`/search/shows?q=${encodeURIComponent(q)}&embed[]=nextepisode&embed[]=previousepisode`);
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
    try { merge(await searchItunesMovies(q)); } catch { /* backup unavailable */ }
    try { merge(await searchTmdbAnimation(q)); } catch { /* TMDB optional */ }
    const longest = [...tokens].sort((a, b) => b.length - a.length)[0];
    if (longest && longest !== q.toLowerCase()) {
      try { merge(await broadSearch(longest)); } catch { /* keep first results */ }
    }
    // Fuzzy single-search LAST, and only for 3–4 word titles (word
    // order / grammar like "my adventure of superman") when nothing
    // above matched well. Short partial typing ("the incre") and
    // long movie titles skip it — singlesearch just 404s on those
    // and spams the console. Short misspellings are covered by the
    // longest-word broad search above.
    const bestAfter = shows.reduce((max, show) => Math.max(max, score(show)), 0);
    if (tokens.length >= 3 && tokens.length <= 4 && bestAfter < tokens.length && !/[;:]/.test(q) && !/\b(19|20)\d{2}\b/.test(q) && !/\b(oscar|shortlist|interview|interviews|festival|award|awards|announces|reveals|trailer|review)\b/i.test(q)) {
      try {
        const single = await getJson(`/singlesearch/shows?q=${encodeURIComponent(q)}&embed[]=nextepisode&embed[]=previousepisode`);
        if (isAnimation(single)) merge([normaliseShow(single)]);
      } catch { /* fuzzy single-search found nothing */ }
    }
  }
  const year = q.match(/\b(19|20)\d{2}\b/)?.[0];
  // Western tag must mean western: TVmaze also lists anime (genre
  // "Anime") — those belong to AniList with an Anime tag, never here.
  return shows
    .filter((show) => !(show.genres || []).includes('Anime'))
    .sort((a, b) =>
    score(b) - score(a) ||
    Number(year && b.year === year) - Number(year && a.year === year) ||
      (b.weight || 0) - (a.weight || 0));
}

// Backup catalogue: iTunes Search API (free, no key) covers animated
// MOVIES TVmaze lacks — Spider-Verse, Incredibles, Batman films.
// Apple allows roughly 20 Search API calls a minute, and AniCOMS asks
// for the western sections on Home, Western, Movies, Trailers and
// more — so every iTunes search is cached (memory + localStorage,
// 30 minutes, stale copy served if a refresh fails) and identical
// searches already in flight share one request. Without this, a few
// page changes burst past Apple's limit and Animated Films / western
// movies come back empty even though the catalogue has them.
const ITUNES_CACHE_TTL_MS = 30 * 60 * 1000;
const itunesCache = new Map();
const itunesInFlight = new Map();

function readPersistedItunes(key) {
  try {
    const raw = localStorage.getItem(`anicoms-itunes-v2:${key}`);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}

async function searchItunesMovies(q) {
  const key = q.trim().toLowerCase();
  const hit = itunesCache.get(key) || readPersistedItunes(key);
  if (hit && Date.now() - hit.at < ITUNES_CACHE_TTL_MS) return hit.data;
  if (itunesInFlight.has(key)) return itunesInFlight.get(key);
  const run = (async () => {
    // country=US pins the full US storefront (Apple's documented
    // default) so every visitor searches the same catalogue instead
    // of a smaller local store that may not list these films.
    const url = `https://itunes.apple.com/search?term=${encodeURIComponent(q)}&media=movie&entity=movie&limit=25&country=US`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    try {
      const response = await fetch(url, { signal: controller.signal });
      if (!response.ok) return hit?.data || [];
      const data = await response.json();
      const movies = (data.results || [])
        // Animation only, never live action: the genre must say
        // Animation/Family/Kids, OR the title/description must call
        // it animated — Spider-Verse is filed under Action &
        // Adventure, so genre alone used to throw it away. Anime
        // films (iTunes files them under its Anime genre) stay out:
        // they belong to AniList with an Anime tag, never Western.
        .filter((r) => !/anime/i.test(r.primaryGenreName || '')
          && (/animat|family|kids/i.test(r.primaryGenreName || '')
            || /\banimat(ed|ion)\b/i.test(`${r.trackName || ''} ${r.longDescription || r.shortDescription || ''}`)))
        .map((r) => ({
          id: `itunes-${r.trackId}`,
          tvmazeId: null,
          title: r.trackName,
          type: 'Animation',
          genres: [...new Set(['Animation', r.primaryGenreName].filter(Boolean))],
          status: 'Movie',
          premiered: r.releaseDate?.slice(0, 10) || null,
          year: r.releaseDate?.slice(0, 4) || null,
          rating: null,
          weight: 50,
          network: 'Apple TV',
          image: r.artworkUrl100?.replace('100x100', '600x600') || null,
          summary: r.longDescription || r.shortDescription || '',
          officialSite: r.trackViewUrl || null,
          source: 'itunes',
          nextEpisodeUrl: null,
          nextEpisodeAirdate: null,
        }));
      // Only cache real results: an empty answer (rate limit, blip)
      // must not hide the row for the next 30 minutes.
      if (movies.length) {
        itunesCache.set(key, { at: Date.now(), data: movies });
        try { localStorage.setItem(`anicoms-itunes-v2:${key}`, JSON.stringify({ at: Date.now(), data: movies })); } catch { /* storage full */ }
      }
      return movies.length ? movies : (hit?.data || []);
    } catch {
      return hit?.data || [];
    } finally {
      clearTimeout(timer);
      itunesInFlight.delete(key);
    }
  })();
  itunesInFlight.set(key, run);
  return run;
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
    searchMany(['Batman', 'Superman', 'Justice League', 'Harley Quinn', 'Young Justice', 'Teen Titans', 'Creature Commandos', 'Batman Caped Crusader', 'My Adventures with Superman', 'Kite Man', 'Green Lantern', 'Aquaman King of Atlantis', 'Wonder Woman', 'The Flash', 'Shazam', 'Static Shock', 'Batman Beyond']),
    searchMany(['X-Men', 'Spider-Man', 'Avengers', 'What If', 'Moon Girl', 'Iron Man', 'Your Friendly Neighborhood Spider-Man', 'Eyes of Wakanda', 'Marvel Zombies', 'Hulk', 'Guardians of the Galaxy', 'Big Hero 6', 'Wolverine', 'Fantastic Four', 'Deadpool', 'Daredevil', 'Thor']),
    searchMany([
      'Arcane', 'Rick and Morty', 'Avatar The Last Airbender', 'Invincible',
      'Gravity Falls', 'BoJack Horseman', 'Blue Eye Samurai', 'Castlevania',
      'The Legend of Vox Machina', 'Bob\'s Burgers', 'Danny Phantom', 'SpongeBob SquarePants', 'The Simpsons', 'Adventure Time', 'Steven Universe', 'Family Guy', 'American Dad', 'South Park', 'Ben 10', 'Generator Rex', 'Inside Job', 'The Lion Guard', 'Bluey', 'Miraculous', 'Hazbin Hotel', 'Helluva Boss', 'The Amazing Digital Circus', 'Paw Patrol',
    ]),
  ]);
  const today = new Date().toISOString().slice(0, 10);
  // Animated movies (iTunes + TMDB partners) and TMDB catalogue series.
  // Accuracy rules: Animated Films holds released MOVIES only — TMDB
  // Discover also returns series and upcoming films, and those used to
  // land in this pool labelled "Movie". Series join the western series
  // pool instead; future-dated films go to Coming Soon only. Dedupe is
  // title+year (same title, different year = different film), and the
  // released list is score-sorted before slicing so TMDB titles are not
  // cut off just because iTunes answered first.
  let movies = [];
  let moviesComingSoon = [];
  let catalogueSeries = [];
  try {
    const batches = await Promise.allSettled([
      searchItunesMovies('animated movie'), searchItunesMovies('Pixar'),
      searchItunesMovies('Batman animated'), searchItunesMovies('Marvel animated'),
      searchItunesMovies('Spider-Verse'), searchItunesMovies('DreamWorks'),
      searchItunesMovies('DC animated'), searchItunesMovies('Disney animated'),
      searchTmdbAnimation('Batman animated'), searchTmdbAnimation('Spider-Verse'),
      searchTmdbAnimation('DC animated'), searchTmdbAnimation('Marvel animated'),
      discoverTmdbAnimation('popular'), discoverTmdbAnimation('upcoming'),
    ]);
    const seen = new Set();
    const pool = batches.flatMap((b) => (b.status === 'fulfilled' ? b.value : []))
      .filter((m) => {
        const key = `${(m.title || '').toLowerCase().trim()}|${m.year || ''}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
    const filmPool = pool.filter((m) => m.status === 'Movie');
    catalogueSeries = pool.filter((m) => m.status === 'Series' && m.image);
    const filmScore = (m) => Math.min(m.weight || 0, 60) + (m.rating || 0) * 4;
    movies = filmPool
      .filter((m) => !m.premiered || m.premiered <= today)
      .sort((a, b) => filmScore(b) - filmScore(a))
      .slice(0, 24);
    moviesComingSoon = filmPool
      .filter((m) => m.premiered && m.premiered > today)
      .sort((a, b) => a.premiered.localeCompare(b.premiered))
      .slice(0, 48);
  } catch { movies = []; moviesComingSoon = []; catalogueSeries = []; }
  const seriesPool = [...dc, ...marvel, ...hits, ...catalogueSeries]
    .filter((s, i, arr) => arr.findIndex((x) => x.id === s.id) === i);
  const topRated = seriesPool
    .filter((s) => s.rating)
    .sort((a, b) => b.rating - a.rating)
    .slice(0, 14);
  const airing = seriesPool.filter(isAiringNow).slice(0, 14);
  const trending = [...seriesPool]
    .sort((a, b) =>
      Number(isAiringNow(b)) - Number(isAiringNow(a)) || (b.weight || 0) - (a.weight || 0))
    .slice(0, 14);
  const isComingSoon = (show) =>
    show.status === 'In Development' ||
    (show.premiered && show.premiered > today) ||
    (show.status === 'Running' && show.nextEpisodeAirdate &&
      (new Date(show.nextEpisodeAirdate) - new Date()) / 86400000 > 21);
  const comingSoon = seriesPool.filter(isComingSoon).slice(0, 48);
  const byRating = (list) =>
    [...list].filter((show) => show.rating).sort((a, b) => b.rating - a.rating).slice(0, 14);
  // Recent releases: real premiere/release dates from all 3 partners
  // (TVmaze series + iTunes/TMDB movies), already out, newest first.
  const twoYearsAgo = new Date(Date.now() - 730 * 86400000).toISOString().slice(0, 10);
  const thisYear = `${new Date().getFullYear()}-01-01`;
  const recentDate = (s) => [s.previousEpisodeAirdate, s.premiered].filter(Boolean).sort().at(-1);
  const recentWestern = [...seriesPool, ...movies]
    .filter((s, i, arr) => arr.findIndex((x) => x.id === s.id) === i)
    .filter((s) => { const d = recentDate(s); return d && d <= today && d >= thisYear; })
    .filter((s) => !(s.genres || []).includes('Anime'))
    .sort((a, b) => recentDate(b).localeCompare(recentDate(a)))
    .slice(0, 14);
  // Western hero trending: all 3 partners merged (TVmaze DC/Marvel/
  // hits + iTunes/TMDB animated movies), airing first, then a score
  // from each API's own popularity weight (capped) plus rating.
  const heroTrending = [...seriesPool, ...movies]
    .filter((s, i, arr) => arr.findIndex((x) => x.id === s.id) === i)
    .filter((s) => s.image && !(s.genres || []).includes('Anime'))
    .sort((a, b) =>
      Number(isAiringNow(b)) - Number(isAiringNow(a)) ||
      (Math.min(b.weight || 0, 100) + (b.rating || 0) * 2) -
        (Math.min(a.weight || 0, 100) + (a.rating || 0) * 2))
    .slice(0, 8);
  // Popular this season (western): currently Running on TVmaze (active
  // this season, not ended), truly airing now, or premiered in the last
  // 3 months — ranked by API popularity weight + rating. Running is
  // included because between seasons (e.g. Christmas break) nothing may
  // have a dated next episode or a fresh premiere, and an empty row
  // would hide itself; ended shows never enter.
  const seasonStart = new Date(Date.now() - 92 * 86400000).toISOString().slice(0, 10);
  const popularThisSeason = [...seriesPool, ...movies]
    .filter((s, i, arr) => arr.findIndex((x) => x.id === s.id) === i)
    .filter((s) => s.image && !(s.genres || []).includes('Anime'))
    .filter((s) =>
      isAiringNow(s) ||
      (s.status === 'Running' && (s.weight || 0) >= 75) ||
      (s.premiered && s.premiered >= seasonStart && s.premiered <= today))
    .sort((a, b) =>
      (Math.min(b.weight || 0, 100) + (b.rating || 0) * 2) -
      (Math.min(a.weight || 0, 100) + (a.rating || 0) * 2))
    .slice(0, 14);
  return {
    dc, marvel, hits: [...hits, ...catalogueSeries.filter((s) => !hits.some((h) => h.id === s.id))], topRated, airing, trending, comingSoon, moviesComingSoon, movies,
    recentWestern, heroTrending, popularThisSeason,
    dcComingSoon: dc.filter(isComingSoon).slice(0, 48),
    marvelComingSoon: marvel.filter(isComingSoon).slice(0, 48),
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
  if (!id || id === 'null' || id === 'undefined') return null;
  const show = await getJson(`/shows/${id}`);
  if (!show || show.type !== 'Animation' || (show.genres || []).includes('Anime')) return null;
  return normaliseShow(show);
}

/** AniCOMS page for any western title: TVmaze series get their show
 * page, partner movies (iTunes/TMDB) get the AniCOMS movie page —
 * users are never redirected off AniCOMS just for tapping a title. */
export function westernShowPath(show) {
  if (!show) return '/western';
  return show.tvmazeId ? `/western/${show.tvmazeId}` : `/western/movie/${show.id}`;
}

/** One partner movie by its AniCOMS id (itunes-{trackId} or
 * tmdb-{movie|tv}-{id}), for the AniCOMS movie page. */
export async function fetchPartnerMovie(movieId) {
  const itunes = /^itunes-(\d+)$/.exec(movieId || '');
  if (itunes) {
    try {
      const response = await fetch(`https://itunes.apple.com/lookup?id=${itunes[1]}`);
      if (!response.ok) return null;
      const data = await response.json();
      const r = (data.results || [])[0];
      if (!r) return null;
      return {
        id: `itunes-${r.trackId}`,
        tvmazeId: null,
        title: r.trackName,
        type: 'Animation',
        genres: [r.primaryGenreName].filter(Boolean),
        status: 'Movie',
        premiered: r.releaseDate?.slice(0, 10) || null,
        year: r.releaseDate?.slice(0, 4) || null,
        rating: null,
        weight: 50,
        network: 'Apple TV',
        image: r.artworkUrl100?.replace('100x100', '600x600') || null,
        backdrop: null,
        summary: r.longDescription || r.shortDescription || '',
        runtime: r.trackTimeMillis ? Math.round(r.trackTimeMillis / 60000) : null,
        director: r.artistName || null,
        advisory: r.contentAdvisoryRating || null,
        previewUrl: r.previewUrl || null,
        officialSite: r.trackViewUrl || null,
        source: 'itunes',
        trailerKey: null,
        cast: [],
      };
    } catch { return null; }
  }
  const tmdb = /^tmdb-(movie|tv)-(\d+)$/.exec(movieId || '');
  if (tmdb) return fetchTmdbDetails(tmdb[1], tmdb[2]);
  return null;
}

const trailerCache = new Map();

/** Official YouTube trailer key for a western title, via TMDB (the
 * partner that carries trailer records — TVmaze has none). Exact
 * title match preferred, year breaks ties. Returns null when TMDB
 * has no trailer or no token is configured; callers fall back to a
 * YouTube search instead of showing a broken player. */
export async function fetchWesternTrailer(show) {
  if (!show?.title) return null;
  if (show.trailerKey) return show.trailerKey;
  const cacheKey = show.id || show.title.toLowerCase();
  if (trailerCache.has(cacheKey)) return trailerCache.get(cacheKey);
  let key = null;
  try {
    const found = await searchTmdbAnimation(show.title);
    const wanted = show.title.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    const ranked = found
      .map((item) => ({
        item,
        exact: item.title.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim() === wanted,
        yearMatch: show.year && item.year === String(show.year),
      }))
      .sort((a, b) => Number(b.exact) - Number(a.exact) || Number(b.yearMatch) - Number(a.yearMatch));
    const best = ranked.find((entry) => entry.exact) || ranked[0];
    if (best) {
      const match = /^tmdb-(movie|tv)-(\d+)$/.exec(best.item.id);
      if (match) {
        const details = await fetchTmdbDetails(match[1], match[2]);
        key = details?.trailerKey || null;
      }
    }
  } catch { key = null; }
  trailerCache.set(cacheKey, key);
  return key;
}

/** Episode counts for a western show: dropped vs total listed by TVmaze. */
export async function fetchEpisodeCounts(showId) {
  try {
    const episodes = await getJson(`/shows/${showId}/episodes`);
    if (!Array.isArray(episodes)) return null;
    const today = new Date().toISOString().slice(0, 10);
    return {
      total: episodes.length,
      dropped: episodes.filter((e) => e.airdate && e.airdate <= today).length,
    };
  } catch { return null; }
}


export async function fetchWesternCrew(showId) {
  try {
    const response = await fetch(`${API}/shows/${showId}/crew`);
    if (!response.ok) return [];
    const data = await response.json();
    return data.slice(0, 12).map((entry) => ({
      id: entry.person?.id, name: entry.person?.name, role: entry.type,
      image: entry.person?.image?.medium || null,
    })).filter((person) => person.name);
  } catch { return []; }
}
