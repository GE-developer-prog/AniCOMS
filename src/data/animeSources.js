// ─────────────────────────────────────────────────────────────────────────────
// Title-specific watch / download links — EDIT THIS FILE to add sources.
// The anime details page reads from here automatically.
//
// The key is the AniList anime ID (the number in the AniCOMS details URL,
// e.g. /anime/16498). `platformId` must match an id in src/data/platforms.js.
//
// Example (only add an entry after opening the URL yourself and confirming
// that THIS title is really available there):
//
// export const animeSources = {
//   16498: {
//     watch: [
//       { platformId: 'crunchyroll', url: 'https://www.crunchyroll.com/series/...', verified: true },
//     ],
//     download: [],
//   },
// };
//
// Rules:
//  • Only legal, authorised sources. No piracy or unauthorised download sites.
//  • `download` is ONLY for downloadable files a provider legally offers.
//    In-app offline viewing is not a download — that belongs in platforms.js
//    as `offlineViewing`, not here.
//  • If a title has no entry, AniCOMS honestly says no verified source is
//    listed yet instead of guessing availability.
// ─────────────────────────────────────────────────────────────────────────────

export const animeSources = {
  // Add verified title links here.
};

export function getAnimeSources(animeId) {
  const entry = animeSources[animeId] || animeSources[String(animeId)];
  return {
    watch: entry?.watch?.filter((source) => source.verified && source.url) || [],
    download: entry?.download?.filter((source) => source.verified && source.url) || [],
  };
}
