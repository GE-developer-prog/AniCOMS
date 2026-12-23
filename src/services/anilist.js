// AniList GraphQL service layer.
// Docs: https://anilist.gitbook.io/anilist-apiv2-docs/
//
// AniList is a public API — no key or account is needed for these read
// queries, which is why it fits a frontend-only app. Requests are cached
// (memory + sessionStorage), de-duplicated while in flight, timed out, and
// batched with GraphQL aliases so a page of many rows costs one request.
// That keeps AniCOMS comfortably inside AniList's rate limits.

const ENDPOINT = 'https://graphql.anilist.co';
const CACHE_TTL_MS = 15 * 60 * 1000;
const REQUEST_TIMEOUT_MS = 20000;

const memoryCache = new Map();
const inFlight = new Map();

export class AniListError extends Error {
  constructor(message, { status = null, offline = false } = {}) {
    super(message);
    this.name = 'AniListError';
    this.status = status;
    this.offline = offline;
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

export async function gql(query, variables = {}, { force = false } = {}) {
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

  const request = (async () => {
    let lastError = null;
    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        return await attemptRequest();
      } catch (error) {
        lastError = error;
        if (error.status === 429 || attempt === 2) {
          const stale = readStaleCache(key);
          if (stale) return stale;
          throw error;
        }
        await new Promise((resolve) => setTimeout(resolve, 1200 * (attempt + 1)));
      }
    }
    throw lastError;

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
        throw new AniListError('AniList rate limit reached. Please wait a moment and retry.', {
          status: 429,
        });
      }
      if (!response.ok) {
        throw new AniListError(`AniList request failed (${response.status}).`, {
          status: response.status,
        });
      }

      const json = await response.json();
      if (json.errors?.length) {
        throw new AniListError(json.errors[0]?.message || 'AniList returned an error.');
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
  })();
  request.finally(() => inFlight.delete(key)).catch(() => {});

  inFlight.set(key, request);
  return request;
}

const page = (alias, args, perPage = 10, fields = MEDIA_CARD_FIELDS) => `
  ${alias}: Page(page: 1, perPage: ${perPage}) {
    media(type: ANIME, isAdult: false, ${args}) { ${fields} }
  }
`;

const genreRow = (alias, genre) =>
  page(alias, `genre_in: ["${genre}"], sort: POPULARITY_DESC`, 8);

/** One request powering every homepage row. */
export async function fetchHomeSections() {
  const year = new Date().getFullYear();
  const query = `query {
    ${page('trending', 'sort: TRENDING_DESC', 10, MEDIA_FIELDS)}
    ${page('popular', 'sort: POPULARITY_DESC')}
    ${page('topRated', 'sort: SCORE_DESC')}
    ${page('movies', 'format: MOVIE, sort: POPULARITY_DESC')}
    ${page('series', 'format_in: [TV, TV_SHORT, ONA], sort: POPULARITY_DESC')}
    ${page('recent', `seasonYear_greater: ${year - 2}, sort: START_DATE_DESC`)}
    ${page('hiddenGems', 'averageScore_greater: 78, popularity_lesser: 60000, sort: SCORE_DESC')}
    ${page('airingNow', 'status: RELEASING, sort: TRENDING_DESC')}
    ${page('comingSoon', 'status: NOT_YET_RELEASED, sort: POPULARITY_DESC')}
    ${genreRow('action', 'Action')}
    ${genreRow('adventure', 'Adventure')}
    ${genreRow('romance', 'Romance')}
    ${genreRow('comedy', 'Comedy')}
    ${genreRow('fantasy', 'Fantasy')}
    ${genreRow('sciFi', 'Sci-Fi')}
    ${genreRow('psychological', 'Psychological')}
    ${genreRow('mystery', 'Mystery')}
  }`;
  const data = await gql(query);
  const sections = {};
  for (const [key, value] of Object.entries(data)) {
    sections[key] = value?.media || [];
  }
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
      ) { ${MEDIA_FIELDS} }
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
    sort: [EXPLORE_SORTS[sort] || EXPLORE_SORTS.popularity],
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
  const { items } = await fetchExplore({ search, perPage, sort: 'popularity' });
  return items;
}

/** Anime movies only — never mixed with live-action catalogue results. */
export async function fetchMovieSections({ genre = '', sort = 'popularity' } = {}) {
  const year = new Date().getFullYear();
  const genreArg = genre ? `genre_in: ["${genre}"], ` : '';
  const sortArg = EXPLORE_SORTS[sort] || EXPLORE_SORTS.popularity;
  const query = `query {
    ${page('popular', `${genreArg}format: MOVIE, sort: ${sortArg}`)}
    ${page('topRated', `${genreArg}format: MOVIE, sort: SCORE_DESC`)}
    ${page('recent', `${genreArg}format: MOVIE, seasonYear_greater: ${year - 3}, sort: START_DATE_DESC`)}
    ${page('classics', `${genreArg}format: MOVIE, seasonYear_lesser: 2006, sort: SCORE_DESC`)}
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
    ${page('trending', 'sort: TRENDING_DESC', 30)}
    ${page('popular', 'sort: POPULARITY_DESC', 30)}
    ${page('upcoming', 'status: NOT_YET_RELEASED, sort: POPULARITY_DESC', 30)}
    ${page('recent', 'sort: START_DATE_DESC', 30)}
  }`;
  const data = await gql(query);
  const withTrailer = (list) =>
    (list?.media || []).filter((anime) => anime.trailer?.site === 'youtube' && anime.trailer?.id);
  return {
    trending: withTrailer(data.trending),
    popular: withTrailer(data.popular),
    upcoming: withTrailer(data.upcoming),
    recent: withTrailer(data.recent),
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
  }`;
  const data = await gql(query);
  const merged = new Map();
  for (const anime of [...(data.popular?.media || []), ...(data.topRated?.media || [])]) {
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
