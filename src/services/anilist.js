// AniList GraphQL service layer.
// Docs: https://anilist.gitbook.io/anilist-apiv2-docs/
//
// AniList is a public API — no key or account is needed for these read
// queries, which is why it fits a frontend-only app. Requests are cached
// (memory + sessionStorage), de-duplicated while in flight, and sent through
// one paced queue. AniList's docs currently warn that the API is degraded to
// 30 requests/minute and also has a burst limiter, so AniCOMS must not fire
// the home chunks, news artwork lookups and search requests all at once.

const ENDPOINT = 'https://graphql.anilist.co';
const CACHE_TTL_MS = 15 * 60 * 1000;
const REQUEST_TIMEOUT_MS = 15000;
const MIN_REQUEST_GAP_MS = 650;
const MAX_RATE_LIMIT_WAIT_MS = 65 * 1000;

const memoryCache = new Map();
const inFlight = new Map();
const requestQueue = [];
let queueRunning = false;
let lastRequestStartedAt = 0;
let rateLimitCooldownUntil = 0;

export class AniListError extends Error {
  constructor(message, { status = null, offline = false, retryAfterMs = null } = {}) {
    super(message);
    this.name = 'AniListError';
    this.status = status;
    this.offline = offline;
    this.retryAfterMs = retryAfterMs;
  }
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function parseRetryAfterMs(response) {
  const retryAfter = response.headers.get('Retry-After');
  if (retryAfter) {
    const seconds = Number(retryAfter);
    if (Number.isFinite(seconds)) return Math.max(0, seconds * 1000);
    const retryAt = Date.parse(retryAfter);
    if (Number.isFinite(retryAt)) return Math.max(0, retryAt - Date.now());
  }
  const reset = Number(response.headers.get('X-RateLimit-Reset'));
  if (Number.isFinite(reset) && reset > 0) {
    return Math.max(0, reset * 1000 - Date.now());
  }
  return 60 * 1000;
}

/**
 * One AniList request at a time, with a small gap between starts. Lower
 * priority home-page chunks wait behind a visitor's search/details request.
 * A 429 cooldown blocks the whole queue, as AniList requires.
 */
function enqueueRequest(task, priority = 'normal') {
  const rank = priority === 'high' ? 0 : priority === 'low' ? 2 : 1;
  return new Promise((resolve, reject) => {
    const item = { task, rank, resolve, reject };
    const insertAt = requestQueue.findIndex((queued) => queued.rank > rank);
    if (insertAt === -1) requestQueue.push(item);
    else requestQueue.splice(insertAt, 0, item);
    runRequestQueue();
  });
}

async function runRequestQueue() {
  if (queueRunning) return;
  queueRunning = true;
  try {
    while (requestQueue.length) {
      const waitMs = Math.max(
        rateLimitCooldownUntil - Date.now(),
        lastRequestStartedAt + MIN_REQUEST_GAP_MS - Date.now(),
        0,
      );
      if (waitMs > 0) await sleep(waitMs);
      const item = requestQueue.shift();
      lastRequestStartedAt = Date.now();
      try {
        item.resolve(await item.task());
      } catch (error) {
        item.reject(error);
      }
    }
  } finally {
    queueRunning = false;
    if (requestQueue.length) runRequestQueue();
  }
}

const MEDIA_FIELDS = `
  id
  title { romaji english native }
  coverImage { extraLarge large color }
  bannerImage
  averageScore
  popularity
  trending
  seasonYear
  season
  format
  episodes
  duration
  status
  genres
  description(asHtml: false)
  trailer { id site thumbnail }
  nextAiringEpisode { episode airingAt }
  startDate { year month day }
`;

const MEDIA_WITH_TAGS = `
  ${MEDIA_FIELDS}
  tags { name rank isGeneralSpoiler }
`;

// Lighter field set for rows/grids — keeps batched queries fast and well
// inside AniList complexity limits. The hero row keeps full descriptions.
const MEDIA_CARD_FIELDS = MEDIA_FIELDS.replace('description(asHtml: false)', '');

function cacheKey(query, variables) {
  return `anicoms:anilist:${query.replace(/\s+/g, ' ').trim()}:${JSON.stringify(variables || {})}`;
}

function readSessionCache(key) {
  try {
    const raw = sessionStorage.getItem(key);
    if (!raw) return null;
    const { at, data } = JSON.parse(raw);
    if (Date.now() - at > CACHE_TTL_MS) return null;
    return data;
  } catch {
    return null;
  }
}

function readStaleCache(key) {
  try {
    const raw = sessionStorage.getItem(key) || localStorage.getItem(key);
    return raw ? JSON.parse(raw).data : null;
  } catch {
    return null;
  }
}

function writeSessionCache(key, data) {
  try {
    const payload = JSON.stringify({ at: Date.now(), data });
    sessionStorage.setItem(key, payload);
    try { localStorage.setItem(key, payload); } catch { /* ignore */ }
  } catch {
    // Storage full/blocked — memory cache still applies.
  }
}

export async function gql(query, variables = {}, { force = false, priority = 'normal' } = {}) {
  const key = cacheKey(query, variables);

  if (!force) {
    const cached = memoryCache.get(key);
    if (cached && Date.now() - cached.at < CACHE_TTL_MS) return cached.data;
    const session = readSessionCache(key);
    if (session) {
      memoryCache.set(key, { at: Date.now(), data: session });
      return session;
    }
    if (inFlight.has(key)) return inFlight.get(key);
  }

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new AniListError('You appear to be offline.', { offline: true });
  }

  const request = enqueueRequest(async () => {
    let rateLimitRetried = false;
    let transientRetried = false;

    // Bounded retries only. In particular, never retry a 400/complexity
    // error: sending the same rejected query again only spends more of the
    // degraded 30-request/minute allowance.
    for (;;) {
      try {
        return await attemptRequest();
      } catch (error) {
        const stale = readStaleCache(key);
        if (stale) return stale;

        if (
          error.status === 429 &&
          !rateLimitRetried &&
          error.retryAfterMs <= MAX_RATE_LIMIT_WAIT_MS
        ) {
          rateLimitRetried = true;
          // attemptRequest has already set the global cooldown. Holding this
          // queue slot while waiting also stops every other AniList call in
          // the app from ignoring AniList's Retry-After instruction.
          await sleep(Math.max(0, rateLimitCooldownUntil - Date.now()));
          continue;
        }

        const transient = !error.status || error.status >= 500;
        if (transient && !transientRetried && !error.offline) {
          transientRetried = true;
          await sleep(1500);
          continue;
        }
        throw error;
      }
    }

    async function attemptRequest() {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
      try {
        const response = await fetch(ENDPOINT, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ query, variables }),
          signal: controller.signal,
        });

        if (response.status === 429) {
          const retryAfterMs = parseRetryAfterMs(response);
          rateLimitCooldownUntil = Math.max(
            rateLimitCooldownUntil,
            Date.now() + retryAfterMs,
          );
          throw new AniListError('AniList rate limit reached. Waiting before retrying.', {
            status: 429,
            retryAfterMs,
          });
        }
        if (!response.ok) {
          let detail = '';
          try {
            const body = await response.json();
            detail = body?.errors?.[0]?.message || '';
          } catch { /* non-JSON error body */ }
          if (import.meta.env.DEV) {
            console.warn('[AniList]', response.status, detail || 'request failed');
          }
          throw new AniListError(detail || `AniList request failed (${response.status}).`, {
            status: response.status,
          });
        }

        const json = await response.json();
        if (json.errors?.length) {
          throw new AniListError(json.errors[0]?.message || 'AniList returned an error.', {
            status: 400,
          });
        }

        memoryCache.set(key, { at: Date.now(), data: json.data });
        writeSessionCache(key, json.data);
        return json.data;
      } catch (error) {
        if (error instanceof AniListError) throw error;
        if (error.name === 'AbortError') {
          throw new AniListError('The request timed out. Check your connection and retry.');
        }
        throw new AniListError('Could not reach AniList. Check your connection and retry.', {
          offline: typeof navigator !== 'undefined' && navigator.onLine === false,
        });
      } finally {
        clearTimeout(timer);
      }
    }
  }, priority);

  inFlight.set(key, request);
  request.finally(() => {
    if (inFlight.get(key) === request) inFlight.delete(key);
  }).catch(() => {});
  return request;
}

const page = (alias, args, perPage = 10, fields = MEDIA_CARD_FIELDS) => `
  ${alias}: Page(page: 1, perPage: ${perPage}) {
    media(type: ANIME, isAdult: false, ${args}) { ${fields} }
  }
`;

const genreRow = (alias, genre) =>
  page(alias, `genre_in: ["${genre}"], sort: POPULARITY_DESC`, 8);

/** Homepage rows in 5 small requests, sent one at a time through the
 * paced queue above. The core chunk goes first; movies/series and genre
 * rows are low priority so a visitor's search can jump ahead of them. */
export async function fetchHomeSections() {
  const year = new Date().getFullYear();
  const month = new Date().getMonth();
  const season = month < 3 ? 'WINTER' : month < 6 ? 'SPRING' : month < 9 ? 'SUMMER' : 'FALL';
  // Small chunks only — AniList's degraded API rejects heavier
  // multi-row queries with 400 (complexity). Paced queue + 15-min
  // cache keep the extra requests cheap.
  const chunks = [
    `query {
      ${page('trending', 'sort: TRENDING_DESC', 10, MEDIA_FIELDS)}
      ${page('popular', 'sort: POPULARITY_DESC')}
      ${page('popularWithFans', 'sort: FAVOURITES_DESC')}
      ${page('topRated', 'sort: SCORE_DESC')}
    }`,
    `query {
      ${page('popularThisSeason', `season: ${season}, seasonYear: ${year}, sort: POPULARITY_DESC`)}
      ${page('airingNow', 'status: RELEASING, sort: TRENDING_DESC')}
      ${page('comingSoon', 'status: NOT_YET_RELEASED, sort: POPULARITY_DESC')}
    }`,
    `query {
      ${page('movies', 'format: MOVIE, sort: POPULARITY_DESC')}
      ${page('series', 'format_in: [TV, TV_SHORT, ONA], sort: POPULARITY_DESC')}
      ${page('recent', `startDate_greater: ${year * 10000 + 101}, startDate_lesser: ${year * 10000 + 1231}, status_in: [RELEASING, FINISHED], sort: START_DATE_DESC`)}
      ${page('hiddenGems', 'averageScore_greater: 78, popularity_lesser: 60000, sort: SCORE_DESC')}
    }`,
    `query {
      ${genreRow('action', 'Action')}
      ${genreRow('adventure', 'Adventure')}
      ${genreRow('romance', 'Romance')}
      ${genreRow('comedy', 'Comedy')}
    }`,
    `query {
      shounenArt: Page(page: 1, perPage: 3) { media(type: ANIME, isAdult: false, tag: "Shounen", sort: POPULARITY_DESC) { ${MEDIA_FIELDS} } }
      isekaiArt: Page(page: 1, perPage: 3) { media(type: ANIME, isAdult: false, tag: "Isekai", sort: POPULARITY_DESC) { ${MEDIA_FIELDS} } }
      ${genreRow('fantasy', 'Fantasy')}
      ${genreRow('sciFi', 'Sci-Fi')}
      ${genreRow('psychological', 'Psychological')}
      ${genreRow('mystery', 'Mystery')}
    }`,
  ];
  const results = await Promise.allSettled(
    chunks.map((q, index) => gql(q, {}, { priority: index === 0 ? 'normal' : 'low' })),
  );
  const sections = {};
  let firstError = null;
  for (const result of results) {
    if (result.status === 'fulfilled') {
      for (const [key, value] of Object.entries(result.value)) sections[key] = value?.media || [];
    } else if (!firstError) firstError = result.reason;
  }
  if (!sections.trending?.length && firstError) throw firstError;
  if (sections.airingNow) sections.airingNow = sections.airingNow.filter((m) => m.nextAiringEpisode && m.nextAiringEpisode.airingAt * 1000 - Date.now() <= 31 * 86400000);
  return sections;
}

/** Personalised row: titles matching the visitor's favourite genres. */
export async function fetchByGenres(genres = [], perPage = 14) {
  const clean = [...new Set(genres.filter(Boolean))].slice(0, 3);
  if (!clean.length) return [];
  const query = `query ($genres: [String]) {
    Page(page: 1, perPage: ${perPage}) {
      media(type: ANIME, isAdult: false, genre_in: $genres, sort: SCORE_DESC) { ${MEDIA_FIELDS} }
    }
  }`;
  const data = await gql(query, { genres: clean });
  return data.Page?.media || [];
}

export const EXPLORE_SORTS = {
  popularity: 'POPULARITY_DESC',
  rating: 'SCORE_DESC',
  trending: 'TRENDING_DESC',
  newest: 'START_DATE_DESC',
  oldest: 'START_DATE',
  title: 'TITLE_ROMAJI',
};

export async function fetchExplore({
  search = '',
  genre = '',
  format = '',
  year = '',
  season = '',
  sort = 'popularity',
  page: pageNumber = 1,
  perPage = 24,
  searchMatch = false,
} = {}) {
  const query = `query (
    $page: Int, $perPage: Int, $search: String, $genre: String,
    $format: MediaFormat, $year: Int, $season: MediaSeason, $sort: [MediaSort], $adult: Boolean, $tag: String
  ) {
    Page(page: $page, perPage: $perPage) {
      pageInfo { total currentPage lastPage hasNextPage perPage }
      media(
        type: ANIME, isAdult: $adult, search: $search, genre: $genre, tag: $tag,
        format: $format, seasonYear: $year, season: $season, sort: $sort
      ) { ${MEDIA_CARD_FIELDS} }
    }
  }`;
  const variables = {
    page: pageNumber,
    perPage,
    search: search.trim() || undefined,
    genre: genre && !ANIME_TAGS.includes(genre) ? genre : undefined,
    tag: genre && ANIME_TAGS.includes(genre) ? genre : undefined,
    format: format || undefined,
    year: year ? Number(year) : undefined,
    season: season || undefined,
    sort: [searchMatch && search.trim() ? 'SEARCH_MATCH' : EXPLORE_SORTS[sort] || EXPLORE_SORTS.popularity],
    adult: genre === 'Hentai',
  };
  const data = await gql(query, variables);
  return {
    items: data.Page?.media || [],
    pageInfo: data.Page?.pageInfo || { hasNextPage: false, currentPage: pageNumber },
  };
}

export async function searchAnime(search, perPage = 8) {
  if (!search?.trim()) return [];
  const query = `query ($search: String, $perPage: Int) {
    Page(page: 1, perPage: $perPage) {
      media(type: ANIME, isAdult: false, search: $search, sort: [SEARCH_MATCH]) {
        id
        title { romaji english native }
        coverImage { extraLarge large color }
        averageScore
        seasonYear
        format
        episodes
        status
        genres
        nextAiringEpisode { episode airingAt }
      }
    }
  }`;
  const data = await gql(query, { search: search.trim(), perPage }, { priority: 'high' });
  return data.Page?.media || [];
}

/** Anime movies only — never mixed with live-action catalogue results. */
export async function fetchMovieSections({ genre = '', sort = 'popularity' } = {}) {
  const year = new Date().getFullYear();
  const genreArg = genre ? `genre_in: ["${genre}"], ` : '';
  const sortArg = EXPLORE_SORTS[sort] || EXPLORE_SORTS.popularity;
  const query = `query {
    ${page('popular', `${genreArg}format: MOVIE, sort: ${sortArg}`)}
    ${page('topRated', `${genreArg}format: MOVIE, sort: SCORE_DESC`)}
    ${page('recent', `${genreArg}format: MOVIE, startDate_greater: ${(year - 3) * 10000 + 101}, sort: START_DATE_DESC`)}
    ${page('classics', `${genreArg}format: MOVIE, startDate_lesser: 20061231, sort: SCORE_DESC`)}
    ${page('recommended', `${genreArg}format: MOVIE, averageScore_greater: 78, sort: POPULARITY_DESC`)}
  }`;
  const data = await gql(query);
  const sections = {};
  for (const [key, value] of Object.entries(data)) sections[key] = value?.media || [];
  return sections;
}

export async function fetchAnimeDetails(id) {
  const query = `query ($id: Int) {
    Media(id: $id, type: ANIME) {
      ${MEDIA_WITH_TAGS}
      title { romaji english native }
      synonyms
      averageScore
      meanScore
      favourites
      source
      studios(isMain: true) { nodes { name } }
      externalLinks { site url type }
      countryOfOrigin
      startDate { year month day }
      endDate { year month day }
      nextAiringEpisode { episode airingAt }
      characters(sort: ROLE, perPage: 12) {
        edges {
          role
          node { id name { full } image { large } }
          voiceActors(language: JAPANESE) { id name { full } image { large } }
        }
      }
      staff(perPage: 12) {
        edges { role node { id name { full } image { large } } }
      }
      relations {
        edges {
          relationType(version: 2)
          node { ${MEDIA_FIELDS} }
        }
      }
      recommendations(sort: RATING_DESC, perPage: 12) {
        nodes { mediaRecommendation { ${MEDIA_FIELDS} } }
      }
    }
  }`;
  const data = await gql(query, { id: Number(id) });
  return data.Media;
}

export async function fetchTrailerSections() {
  const query = `query {
    ${page('upcoming', 'status: NOT_YET_RELEASED, sort: POPULARITY_DESC', 30)}
    ${page('trending', 'sort: TRENDING_DESC', 30)}
    ${page('airing', 'status: RELEASING, sort: TRENDING_DESC', 30)}
  }`;
  const data = await gql(query);
  const withTrailer = (list) =>
    (list?.media || []).filter((anime) => anime.trailer?.site === 'youtube' && anime.trailer?.id);
  return {
    upcoming: withTrailer(data.upcoming),
    trending: withTrailer(data.trending),
    // Airing means AniList says RELEASING and a next episode is dated.
    airing: withTrailer(data.airing).filter((anime) => anime.nextAiringEpisode),
  };
}

export async function searchTrailers(search) {
  const items = await searchAnime(search, 30);
  return items.filter((anime) => anime.trailer?.site === 'youtube' && anime.trailer?.id);
}

/** Candidate pool for the recommendation quiz scoring algorithm. */
export async function fetchRecommendationPool() {
  const query = `query {
    popular: Page(page: 1, perPage: 50) {
      media(type: ANIME, isAdult: false, sort: POPULARITY_DESC) { ${MEDIA_WITH_TAGS} }
    }
    topRated: Page(page: 1, perPage: 50) {
      media(type: ANIME, isAdult: false, sort: SCORE_DESC) { ${MEDIA_WITH_TAGS} }
    }
    trending: Page(page: 1, perPage: 50) {
      media(type: ANIME, isAdult: false, sort: TRENDING_DESC) { ${MEDIA_WITH_TAGS} }
    }
  }`;
  const data = await gql(query);
  const merged = new Map();
  for (const anime of [...(data.popular?.media || []), ...(data.topRated?.media || []), ...(data.trending?.media || [])]) {
    if (!merged.has(anime.id)) merged.set(anime.id, anime);
  }
  return [...merged.values()];
}

export const ANIME_TAGS = [
  'Isekai', 'Shounen', 'Seinen', 'Shoujo', 'Josei', 'Kids',
  'Martial Arts', 'Military', 'School', 'Space', 'Super Power',
  'Vampire', 'Demons', 'Game', 'Historical', 'Parody', 'Samurai',
];

export const ANIME_GENRES = [
  'Action', 'Adventure', 'Comedy', 'Drama', 'Ecchi', 'Fantasy', 'Horror',
  'Mahou Shoujo', 'Mecha', 'Music', 'Mystery', 'Psychological', 'Romance',
  'Sci-Fi', 'Slice of Life', 'Sports', 'Supernatural', 'Thriller', 'Hentai',
];

export const ANIME_FORMATS = [
  { value: 'TV', label: 'TV Series' },
  { value: 'MOVIE', label: 'Movie' },
  { value: 'TV_SHORT', label: 'TV Short' },
  { value: 'OVA', label: 'OVA' },
  { value: 'ONA', label: 'ONA' },
  { value: 'SPECIAL', label: 'Special' },
];


/** Manga sections from AniList (type MANGA) — trending/popular/coming
 * soon/popular with fans/recent/airing now, same accuracy rules. */
export async function fetchMangaSections() {
  const year = new Date().getFullYear();
  const query = `query {
    trending: Page(page: 1, perPage: 14) { media(type: MANGA, isAdult: false, sort: TRENDING_DESC) { ${MEDIA_FIELDS} } }
    popular: Page(page: 1, perPage: 14) { media(type: MANGA, isAdult: false, sort: POPULARITY_DESC) { ${MEDIA_FIELDS} } }
    popularWithFans: Page(page: 1, perPage: 14) { media(type: MANGA, isAdult: false, sort: FAVOURITES_DESC) { ${MEDIA_FIELDS} } }
    comingSoon: Page(page: 1, perPage: 14) { media(type: MANGA, isAdult: false, status: NOT_YET_RELEASED, sort: POPULARITY_DESC) { ${MEDIA_FIELDS} } }
    recent: Page(page: 1, perPage: 14) { media(type: MANGA, isAdult: false, startDate_greater: ${year * 10000 + 101}, startDate_lesser: ${year * 10000 + 1231}, status_in: [RELEASING, FINISHED], sort: START_DATE_DESC) { ${MEDIA_FIELDS} } }
    airingNow: Page(page: 1, perPage: 14) { media(type: MANGA, isAdult: false, status: RELEASING, sort: TRENDING_DESC) { ${MEDIA_FIELDS} } }
  }`;
  const data = await gql(query, {}, { priority: 'low' });
  const sections = {};
  for (const [key, value] of Object.entries(data)) sections[key] = value?.media || [];
  return sections;
}


/** Light novels from AniList (type MANGA, format NOVEL). */
export async function fetchNovelSections() {
  const year = new Date().getFullYear();
  const base = 'type: MANGA, format: NOVEL, isAdult: false';
  const query = `query {
    trending: Page(page: 1, perPage: 14) { media(${base}, sort: TRENDING_DESC) { ${MEDIA_FIELDS} } }
    popular: Page(page: 1, perPage: 14) { media(${base}, sort: POPULARITY_DESC) { ${MEDIA_FIELDS} } }
    popularWithFans: Page(page: 1, perPage: 14) { media(${base}, sort: FAVOURITES_DESC) { ${MEDIA_FIELDS} } }
    comingSoon: Page(page: 1, perPage: 14) { media(${base}, status: NOT_YET_RELEASED, sort: POPULARITY_DESC) { ${MEDIA_FIELDS} } }
    recent: Page(page: 1, perPage: 14) { media(${base}, startDate_greater: ${year * 10000 + 101}, startDate_lesser: ${year * 10000 + 1231}, status_in: [RELEASING, FINISHED], sort: START_DATE_DESC) { ${MEDIA_FIELDS} } }
    airingNow: Page(page: 1, perPage: 14) { media(${base}, status: RELEASING, sort: TRENDING_DESC) { ${MEDIA_FIELDS} } }
  }`;
  const data = await gql(query, {}, { priority: 'low' });
  const sections = {};
  for (const [key, value] of Object.entries(data)) sections[key] = value?.media || [];
  return sections;
}


export async function fetchMangaDetails(id) {
  const query = `query ($id: Int) {
    Media(id: $id, type: MANGA) {
      ${MEDIA_WITH_TAGS}
      chapters volumes countryOfOrigin
      externalLinks { site url type }
      startDate { year month day }
      characters(sort: ROLE, perPage: 12) {
        edges { role node { id name { full } image { large } } }
      }
      staff(perPage: 12) {
        edges { role node { id name { full } image { large } } }
      }
      recommendations(sort: RATING_DESC, perPage: 12) {
        nodes { mediaRecommendation { ${MEDIA_FIELDS} } }
      }
      relations {
        edges { relationType node { id type format title { romaji english } coverImage { large } } }
      }
    }
  }`;
  const data = await gql(query, { id: Number(id) });
  return data?.Media || null;
}


export async function searchManga(search, perPage = 5) {
  if (!search?.trim()) return [];
  const query = `query ($search: String, $perPage: Int) {
    Page(page: 1, perPage: $perPage) {
      media(type: MANGA, isAdult: false, search: $search, sort: [SEARCH_MATCH]) {
        id title { romaji english native }
        coverImage { extraLarge large } averageScore format status countryOfOrigin
        startDate { year } genres
      }
    }
  }`;
  const data = await gql(query, { search: search.trim(), perPage }, { priority: 'high' });
  return data?.Page?.media || [];
}

export function mangaKindLabel(item) {
  if (item?.format === 'NOVEL') return 'Novel';
  if (item?.countryOfOrigin === 'KR') return 'Manhwa';
  if (item?.countryOfOrigin === 'CN' || item?.countryOfOrigin === 'TW') return 'Manhua';
  return 'Manga';
}
