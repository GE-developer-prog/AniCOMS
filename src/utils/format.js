// Small shared formatting helpers. Pure functions, no side effects.

export function animeTitle(anime) {
  if (!anime) return 'Unknown title';
  return anime.title?.english || anime.title?.romaji || anime.title?.native || 'Unknown title';
}

export function stripHtml(html = '') {
  return html
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]*>/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function truncate(text = '', max = 180) {
  const clean = stripHtml(text);
  return clean.length > max ? `${clean.slice(0, max).trimEnd()}…` : clean;
}

const FORMAT_LABELS = {
  TV: 'TV Series',
  TV_SHORT: 'TV Short',
  MOVIE: 'Movie',
  SPECIAL: 'Special',
  OVA: 'OVA',
  ONA: 'ONA',
  MUSIC: 'Music',
};

export function formatLabel(format) {
  return FORMAT_LABELS[format] || format || 'Anime';
}

export function scoreLabel(score) {
  if (score === null || score === undefined) return null;
  return (score / 10).toFixed(1);
}

export function statusLabel(status, nextAiringEpisode) {
  if (status === 'RELEASING' && !nextAiringEpisode) return 'Not airing';
  const map = {
    FINISHED: 'Finished',
    RELEASING: 'Airing',
    NOT_YET_RELEASED: 'Coming soon',
    CANCELLED: 'Cancelled',
    HIATUS: 'On hiatus',
  };
  return map[status] || status || 'Unknown';
}

export function seasonLabel(season, year) {
  if (!season && !year) return null;
  const pretty = season ? season.charAt(0) + season.slice(1).toLowerCase() : '';
  return [pretty, year].filter(Boolean).join(' ');
}

export function classNames(...parts) {
  return parts.filter(Boolean).join(' ');
}

/** Deterministic gradient for artwork placeholders, based on the anime id. */
export function placeholderGradient(id = 0) {
  const palettes = [
    ['#00ABF0', '#6D28D9'],
    ['#8B5CF6', '#11111B'],
    ['#0EA5E9', '#312E81'],
    ['#6D28D9', '#DB2777'],
    ['#155E75', '#8B5CF6'],
    ['#1E3A8A', '#00ABF0'],
  ];
  const index = Math.abs(Number(id) || 0) % palettes.length;
  const [a, b] = palettes[index];
  return `linear-gradient(150deg, ${a}, ${b})`;
}
