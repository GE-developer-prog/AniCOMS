// Optional TMDB enrichment layer.
//
// AniCOMS is fully functional without TMDB: AniList supplies the anime
// catalogue, artwork and trailer references. TMDB is only used when a
// browser-safe read token is provided via VITE_TMDB_READ_TOKEN, and only
// as an extra metadata source — TMDB is not anime-only, so its results are
// never treated as anime by default.
//
// Security note: any VITE_ variable is shipped to the browser. Only use a
// token TMDB permits for browser-side use, restricted as far as possible.
// Never place a private or administrative credential here.

const TOKEN = import.meta.env.VITE_TMDB_READ_TOKEN;
const API_BASE = 'https://api.themoviedb.org/3';
const IMAGE_BASE = 'https://image.tmdb.org/t/p';

export const tmdbEnabled = Boolean(TOKEN);

export function tmdbImageUrl(path, size = 'w500') {
  return path ? `${IMAGE_BASE}/${size}${path}` : null;
}

export async function searchTmdbTitle(title) {
  if (!tmdbEnabled || !title) return null;
  try {
    const response = await fetch(
      `${API_BASE}/search/multi?query=${encodeURIComponent(title)}&include_adult=false`,
      { headers: { Authorization: `Bearer ${TOKEN}`, Accept: 'application/json' } },
    );
    if (!response.ok) return null;
    const data = await response.json();
    const match = data.results?.find(
      (item) => item.media_type === 'tv' || item.media_type === 'movie',
    );
    if (!match) return null;
    return {
      id: match.id,
      mediaType: match.media_type,
      overview: match.overview || null,
      backdrop: tmdbImageUrl(match.backdrop_path, 'w1280'),
      poster: tmdbImageUrl(match.poster_path, 'w500'),
      attribution: 'Data from TMDB. This product uses the TMDB API but is not endorsed or certified by TMDB.',
    };
  } catch {
    return null; // Enrichment must never break the page.
  }
}

/** Animated movies + series from TMDB (genre 16 = Animation only,
 * so Batman cartoon films appear, live-action Batman never does).
 * Japanese-original animation is anime, not western — it belongs to
 * AniList with an Anime tag, so it is kept out of this western pool
 * (same rule as the TVmaze Anime-genre filter in tvmaze.js). */
export async function searchTmdbAnimation(query) {
  if (!tmdbEnabled || !query) return [];
  try {
    const response = await fetch(
      `${API_BASE}/search/multi?query=${encodeURIComponent(query)}&include_adult=false`,
      { headers: { Authorization: `Bearer ${TOKEN}`, Accept: 'application/json' } },
    );
    if (!response.ok) return [];
    const data = await response.json();
    return (data.results || [])
      .filter((item) => (item.media_type === 'movie' || item.media_type === 'tv')
        && (item.genre_ids || []).includes(16)
        && item.original_language !== 'ja' && !(item.origin_country || []).includes('JP'))
      .map((item) => ({
        id: `tmdb-${item.media_type}-${item.id}`,
        tvmazeId: null,
        title: item.title || item.name,
        type: 'Animation',
        genres: ['Animation'],
        status: item.media_type === 'movie' ? 'Movie' : 'Series',
        premiered: item.release_date || item.first_air_date || null,
        year: (item.release_date || item.first_air_date || '').slice(0, 4) || null,
        rating: item.vote_average || null,
        weight: Math.round(item.popularity || 0),
        network: 'TMDB',
        image: tmdbImageUrl(item.poster_path, 'w500'),
        summary: item.overview || '',
        officialSite: `https://www.themoviedb.org/${item.media_type}/${item.id}`,
        source: 'tmdb',
        nextEpisodeUrl: null,
        nextEpisodeAirdate: null,
      }));
  } catch { return []; }
}

/** Full details + cast for one TMDB animated title, for the AniCOMS
 * movie page. Animation genre checked again here so a hand-typed URL
 * can never pull a live-action title into AniCOMS. */
export async function fetchTmdbDetails(mediaType, id) {
  if (!tmdbEnabled || !id) return null;
  try {
    const response = await fetch(
      `${API_BASE}/${mediaType}/${id}?append_to_response=credits,videos`,
      { headers: { Authorization: `Bearer ${TOKEN}`, Accept: 'application/json' } },
    );
    if (!response.ok) return null;
    const item = await response.json();
    if (!(item.genres || []).some((genre) => genre.id === 16)) return null;
    // Japanese-original animation is anime (AniList side), never a
    // western movie page — even from a hand-typed URL.
    if (item.original_language === 'ja' || (item.origin_country || []).includes('JP') || (item.production_countries || []).some((c) => c.iso_3166_1 === 'JP')) return null;
    const trailer = (item.videos?.results || []).find(
      (video) => video.site === 'YouTube' && video.type === 'Trailer' && video.official,
    ) || (item.videos?.results || []).find((video) => video.site === 'YouTube');
    return {
      id: `tmdb-${mediaType}-${item.id}`,
      tvmazeId: null,
      title: item.title || item.name,
      type: 'Animation',
      genres: (item.genres || []).map((genre) => genre.name),
      status: mediaType === 'movie' ? 'Movie' : 'Series',
      premiered: item.release_date || item.first_air_date || null,
      year: (item.release_date || item.first_air_date || '').slice(0, 4) || null,
      rating: item.vote_average || null,
      weight: Math.round(item.popularity || 0),
      network: 'TMDB',
      image: tmdbImageUrl(item.poster_path, 'w500'),
      backdrop: tmdbImageUrl(item.backdrop_path, 'w1280'),
      summary: item.overview || '',
      runtime: item.runtime || item.episode_run_time?.[0] || null,
      studios: (item.production_companies || []).map((c) => c.name).join(', ') || null,
      origin: (() => { const code = (item.production_countries || [])[0]?.iso_3166_1 || (item.origin_country || [])[0]; try { return code ? new Intl.DisplayNames(['en'], { type: 'region' }).of(code) : null; } catch { return code || null; } })(),
      releaseStatus: item.status || null,
      officialSite: `https://www.themoviedb.org/${mediaType}/${item.id}`,
      source: 'tmdb',
      trailerKey: trailer?.key || null,
      crew: (item.credits?.crew || []).filter((person) => ['Director','Writer','Producer','Executive Producer','Creator','Screenplay'].includes(person.job)).slice(0, 12).map((person) => ({
        id: person.id, name: person.name, role: person.job,
        image: person.profile_path ? `${IMAGE_BASE}/w185${person.profile_path}` : null,
      })),
      cast: (item.credits?.cast || []).slice(0, 12).map((person) => ({
        id: person.id,
        name: person.name,
        character: person.character || '',
        image: tmdbImageUrl(person.profile_path, 'w185'),
      })),
    };
  } catch { return null; }
}

/** Discover western animation straight from TMDB's catalogue (not just
 * search): popular animated movies/series and upcoming animated movies.
 * Animation genre only, Japanese-original excluded (anime side). */
export async function discoverTmdbAnimation(kind = 'popular') {
  if (!tmdbEnabled) return [];
  const today = new Date().toISOString().slice(0, 10);
  const paths = kind === 'upcoming'
    ? [`/discover/movie?with_genres=16&without_original_language=ja&primary_release_date.gte=${today}&sort_by=popularity.desc&include_adult=false`]
    : [
        '/discover/movie?with_genres=16&without_original_language=ja&sort_by=popularity.desc&include_adult=false',
        '/discover/movie?with_genres=16&without_original_language=ja&sort_by=popularity.desc&include_adult=false&page=2',
        '/discover/tv?with_genres=16&without_original_language=ja&sort_by=popularity.desc&include_adult=false',
      ];
  try {
    const batches = await Promise.allSettled(paths.map(async (path) => {
      const response = await fetch(`${API_BASE}${path}`, {
        headers: { Authorization: `Bearer ${TOKEN}`, Accept: 'application/json' },
      });
      if (!response.ok) return [];
      const data = await response.json();
      const mediaType = path.includes('/discover/tv') ? 'tv' : 'movie';
      return (data.results || [])
        .filter((item) => item.original_language !== 'ja' && !(item.origin_country || []).includes('JP') && item.poster_path)
        .map((item) => ({
          id: `tmdb-${mediaType}-${item.id}`,
          tvmazeId: null,
          title: item.title || item.name,
          type: 'Animation',
          genres: ['Animation'],
          status: mediaType === 'movie' ? 'Movie' : 'Series',
          premiered: item.release_date || item.first_air_date || null,
          year: (item.release_date || item.first_air_date || '').slice(0, 4) || null,
          rating: item.vote_average || null,
          weight: Math.round(item.popularity || 0),
          network: 'TMDB',
          image: tmdbImageUrl(item.poster_path, 'w500'),
          summary: item.overview || '',
          officialSite: `https://www.themoviedb.org/${mediaType}/${item.id}`,
          source: 'tmdb',
          nextEpisodeUrl: null,
          nextEpisodeAirdate: null,
        }));
    }));
    return batches.flatMap((b) => (b.status === 'fulfilled' ? b.value : []));
  } catch { return []; }
}


/** Where to watch (legal providers by country) from TMDB/JustWatch. */
const PROVIDER_SEARCH = {
  Netflix: (q) => `https://www.netflix.com/search?q=${q}`,
  'Disney Plus': (q) => `https://www.disneyplus.com/search?q=${q}`,
  'Amazon Prime Video': (q) => `https://www.amazon.com/s?k=${q}&i=instant-video`,
  'Apple TV Plus': (q) => `https://tv.apple.com/search?term=${q}`,
  'Apple TV': (q) => `https://tv.apple.com/search?term=${q}`,
  Max: (q) => `https://play.max.com/search?q=${q}`,
  'HBO Max': (q) => `https://play.max.com/search?q=${q}`,
  Hulu: (q) => `https://www.hulu.com/search?q=${q}`,
  'Paramount Plus': (q) => `https://www.paramountplus.com/search/?q=${q}`,
  Peacock: (q) => `https://www.peacocktv.com/search?q=${q}`,
  Crunchyroll: (q) => `https://www.crunchyroll.com/search?q=${q}`,
};

export async function fetchWatchProviders(mediaType, id, country = 'NG', title = '') {
  if (!tmdbEnabled || !id) return [];
  try {
    const response = await fetch(`${API_BASE}/${mediaType}/${id}/watch/providers`, {
      headers: { Authorization: `Bearer ${TOKEN}`, Accept: 'application/json' },
    });
    if (!response.ok) return [];
    const data = await response.json();
    const region = data.results?.[country] || data.results?.US || null;
    if (!region) return [];
    const seen = new Set();
    return [...(region.flatrate || []), ...(region.free || []), ...(region.ads || [])]
      .filter((p) => !seen.has(p.provider_id) && seen.add(p.provider_id))
      .map((p) => ({ id: p.provider_id, name: p.provider_name, logo: tmdbImageUrl(p.logo_path, 'w92'), url: (title && PROVIDER_SEARCH[p.provider_name]?.(encodeURIComponent(title))) || region.link || null }));
  } catch { return []; }
}

/** Where to watch for a western SERIES known only by title/year (TVmaze
 * shows carry no TMDB id). Accuracy guard: exact normalised title match,
 * Animation genre, non-Japanese original, and year must agree when both
 * sides have one — otherwise no providers are shown rather than guessed. */
export async function fetchWatchProvidersForSeries(title, year) {
  if (!tmdbEnabled || !title) return [];
  const norm = (t) => (t || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  try {
    const response = await fetch(
      `${API_BASE}/search/tv?query=${encodeURIComponent(title)}&include_adult=false`,
      { headers: { Authorization: `Bearer ${TOKEN}`, Accept: 'application/json' } },
    );
    if (!response.ok) return [];
    const data = await response.json();
    const matches = (data.results || []).filter((item) =>
      norm(item.name) === norm(title)
      && (item.genre_ids || []).includes(16)
      && item.original_language !== 'ja' && !(item.origin_country || []).includes('JP')
      && (!year || !item.first_air_date || item.first_air_date.slice(0, 4) === String(year)));
    if (matches.length !== 1) return [];
    return fetchWatchProviders('tv', matches[0].id, 'NG', title);
  } catch { return []; }
}
