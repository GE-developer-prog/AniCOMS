// Official YouTube embed helpers. Trailers come from AniList trailer data
// (site: "youtube"), so links are the official uploads AniList references.

const VIDEO_ID = /^[\w-]{6,20}$/;

export function isYouTubeTrailer(trailer) {
  return Boolean(trailer && trailer.site === 'youtube' && VIDEO_ID.test(trailer.id || ''));
}

export function youtubeEmbedUrl(videoId, { autoplay = false } = {}) {
  if (!VIDEO_ID.test(videoId || '')) return null;
  const params = new URLSearchParams({ rel: '0', modestbranding: '1', playsinline: '1' });
  // Autoplay only after the visitor taps play — never with sound on page load.
  if (autoplay) params.set('autoplay', '1');
  return `https://www.youtube-nocookie.com/embed/${videoId}?${params.toString()}`;
}

export function youtubeWatchUrl(videoId) {
  return VIDEO_ID.test(videoId || '') ? `https://www.youtube.com/watch?v=${videoId}` : null;
}

export function youtubeThumbnailUrl(videoId) {
  return VIDEO_ID.test(videoId || '')
    ? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`
    : null;
}
