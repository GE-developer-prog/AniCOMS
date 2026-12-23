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
