// Offline preview catalogue.
//
// Used ONLY when the AniList API cannot be reached (visitor offline, API
// down, rate limited) so AniCOMS never looks broken. These are well-known
// titles with basic factual metadata and original one-line descriptions —
// scores and trailer IDs verified from AniList, and posters are real
// artwork bundled locally (live mode uses AniList artwork). The UI labels this mode clearly
// and swaps back to live data as soon as the API responds.

// Real poster artwork bundled locally (sourced from TMDB's image CDN),
// so images show clearly even with no connection at all.
const localPoster = (slug, banner = false) =>
  `/images/anime/${slug}${banner ? '-banner' : ''}.jpg`;

// Scores + official YouTube trailer IDs verified from AniList (2026-12-22).
const item = (id, english, romaji, year, format, episodes, genres, description, poster, score, trailerId) => ({
  id: -id,
  title: { english, romaji, native: null },
  // Real poster artwork bundled in public/images/anime/, so even the
  // offline preview shows proper Crunchyroll/Netflix-style imagery.
  coverImage: {
    extraLarge: localPoster(poster),
    large: localPoster(poster),
    color: null,
  },
  bannerImage: localPoster(poster, true),
  averageScore: score,
  popularity: null,
  trending: null,
  seasonYear: year,
  season: null,
  format,
  episodes,
  duration: null,
  status: 'FINISHED',
  genres,
  tags: [],
  description,
  trailer: trailerId ? { id: trailerId, site: 'youtube', thumbnail: null } : null,
  isOfflinePreview: true,
});

export const fallbackAnime = [
  item(1, 'Attack on Titan', 'Shingeki no Kyojin', 2013, 'TV', 25, ['Action', 'Drama', 'Fantasy'], 'Humanity fights for survival behind giant walls against man-eating Titans.', 'attack-on-titan', 85, 'LHtdKWJdif4'),
  item(2, 'Fullmetal Alchemist: Brotherhood', 'Hagane no Renkinjutsushi', 2009, 'TV', 64, ['Action', 'Adventure', 'Drama'], 'Two brothers search for the Philosopher\u2019s Stone to undo a forbidden alchemy mistake.', 'fullmetal-alchemist-brotherhood', 90, '1ac3_YdSSy0'),
  item(3, 'Death Note', 'Death Note', 2006, 'TV', 37, ['Mystery', 'Psychological', 'Supernatural'], 'A student finds a notebook that kills anyone whose name is written in it.', 'death-note', 84, 'NLJZ-YgAt-c'),
  item(4, 'Demon Slayer', 'Kimetsu no Yaiba', 2019, 'TV', 26, ['Action', 'Adventure', 'Fantasy'], 'A kind-hearted boy joins the Demon Slayer Corps to save his sister.', 'demon-slayer', 82, '6vMuWuWlW4I'),
  item(5, 'Jujutsu Kaisen', 'Jujutsu Kaisen', 2020, 'TV', 24, ['Action', 'Supernatural'], 'A student swallows a cursed finger and enters the world of jujutsu sorcerers.', 'jujutsu-kaisen', 84, 'RIyb52EMx8c'),
  item(6, 'One Piece', 'One Piece', 1999, 'TV', null, ['Action', 'Adventure', 'Comedy', 'Fantasy'], 'Monkey D. Luffy and his crew sail the Grand Line searching for the One Piece.', 'one-piece', 87, null),
  item(7, 'Naruto', 'Naruto', 2002, 'TV', 220, ['Action', 'Adventure'], 'A young ninja dreams of becoming Hokage and earning his village\u2019s respect.', 'naruto', 80, '-G9BqkgZXRA'),
  item(8, 'Spirited Away', 'Sen to Chihiro no Kamikakushi', 2001, 'MOVIE', 1, ['Adventure', 'Drama', 'Fantasy'], 'A girl wanders into a bathhouse for spirits and must find her way home.', 'spirited-away', 86, 'ByXuk9QqQkk'),
  item(9, 'Your Name', 'Kimi no Na wa', 2016, 'MOVIE', 1, ['Drama', 'Romance', 'Supernatural'], 'Two teenagers mysteriously begin swapping bodies across time and distance.', 'your-name', 86, 'k4xGqY5IDBE'),
  item(10, 'Cowboy Bebop', 'Cowboy Bebop', 1998, 'TV', 26, ['Action', 'Adventure', 'Sci-Fi'], 'Bounty hunters drift through space chasing criminals and their own pasts.', 'cowboy-bebop', 86, 'OhNwckCLzis'),
  item(11, 'Steins;Gate', 'Steins;Gate', 2011, 'TV', 24, ['Sci-Fi', 'Thriller', 'Psychological'], 'A self-proclaimed mad scientist discovers a way to send messages to the past.', 'steins-gate', 89, '27OZc-ku6is'),
  item(12, 'Hunter x Hunter (2011)', 'Hunter x Hunter', 2011, 'TV', 148, ['Action', 'Adventure', 'Fantasy'], 'Gon leaves home to become a Hunter and find his father.', 'hunter-x-hunter', 89, 'd6kBeJjTGnY'),
  item(13, 'Vinland Saga', 'Vinland Saga', 2019, 'TV', 24, ['Action', 'Adventure', 'Drama'], 'A young Viking warrior is consumed by revenge in a brutal age of war.', 'vinland-saga', 87, '5xqEp7R9SYM'),
  item(14, 'Mob Psycho 100', 'Mob Psycho 100', 2016, 'TV', 12, ['Action', 'Comedy', 'Supernatural'], 'A powerful young psychic tries to live an ordinary life.', 'mob-psycho-100', 84, 'mV39saBlBLI'),
  item(15, 'Frieren: Beyond Journey\u2019s End', 'Sousou no Frieren', 2023, 'TV', 28, ['Adventure', 'Drama', 'Fantasy'], 'An elven mage outlives her hero party and learns what human life means.', 'frieren', 90, 'tR8YH0G67Rk'),
  item(16, 'Spy x Family', 'Spy x Family', 2022, 'TV', 12, ['Action', 'Comedy'], 'A spy, an assassin and a telepath form a pretend family that becomes real.', 'spy-x-family', 83, '_VRxEEBa1XU'),
  item(17, 'A Silent Voice', 'Koe no Katachi', 2016, 'MOVIE', 1, ['Drama', 'Romance'], 'A former bully seeks redemption and reconnection years later.', 'a-silent-voice', 89, 'Sy4bPCuzfiQ'),
  item(18, 'Princess Mononoke', 'Mononoke Hime', 1997, 'MOVIE', 1, ['Action', 'Adventure', 'Fantasy'], 'A prince is caught between forest gods and an iron-making town.', 'princess-mononoke', 85, '4OiMOHRDs14'),
];

export function fallbackSections() {
  const byGenre = (genre) => fallbackAnime.filter((a) => a.genres.includes(genre));
  const movies = fallbackAnime.filter((a) => a.format === 'MOVIE');
  const series = fallbackAnime.filter((a) => a.format !== 'MOVIE');
  return {
    trending: fallbackAnime.slice(0, 12),
    popular: [...fallbackAnime].reverse().slice(0, 12),
    topRated: fallbackAnime.slice(2, 14),
    recommended: fallbackAnime.slice(4, 16),
    movies,
    series: series.slice(0, 12),
    recent: [...fallbackAnime].sort((a, b) => b.seasonYear - a.seasonYear).slice(0, 12),
    hiddenGems: fallbackAnime.slice(9, 18),
    airingNow: fallbackAnime.slice(3, 15),
    comingSoon: fallbackAnime.slice(12, 18),
    action: byGenre('Action'),
    adventure: byGenre('Adventure'),
    romance: byGenre('Romance'),
    comedy: byGenre('Comedy'),
    fantasy: byGenre('Fantasy'),
    sciFi: byGenre('Sci-Fi'),
    psychological: byGenre('Psychological'),
    mystery: byGenre('Mystery'),
  };
}

export function findFallbackAnime(id) {
  return fallbackAnime.find((anime) => anime.id === Number(id)) || null;
}
