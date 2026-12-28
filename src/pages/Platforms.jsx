// ─────────────────────────────────────────────────────────────────────────────
// AniCOMS platform directory — EDIT THIS FILE to add or update platforms.
// The Platforms page and every platform card read from here automatically.
// You never need to touch a component to change a platform or its URL.
//
// Fields:
//   id             unique slug (also used by src/data/animeSources.js)
//   name           display name
//   category       "Anime Streaming" | "General Streaming" | "Free Official Channels"
//   description    one or two honest sentences
//   logo           path under public/ (original AniCOMS initial tile)
//   website        OFFICIAL homepage only — verify it before adding
//   streaming      true if the platform streams anime
//   offlineViewing true = official in-app offline viewing, false = not offered,
//                  null = varies by plan/region (UI shows "Check platform")
//   regions        short, honest availability note (catalogues vary by country)
//   verified       true only after you have opened `website` and confirmed it
//
// Only add legal, authorised services. No piracy sites, ever.
// ─────────────────────────────────────────────────────────────────────────────

export const platformCategories = [
  'All',
  'Anime Streaming',
  'General Streaming',
  'Free Official Channels',
  'Read Manga & Comics',
];

export const platforms = [
  {
    id: 'crunchyroll',
    name: 'Crunchyroll',
    category: 'Anime Streaming',
    description:
      'The largest dedicated anime streaming service, with simulcasts from Japan and a deep catalogue of series and movies.',
    logo: '/images/platforms/crunchyroll-real.jpg',
    website: 'https://www.crunchyroll.com',
    streaming: true,
    offlineViewing: true,
    regions: 'Available in many countries; catalogue varies by region.',
    verified: true,
  },
  {
    id: 'netflix',
    name: 'Netflix',
    category: 'General Streaming',
    description:
      'Global streaming service with a growing anime library, including Netflix Original anime series and films.',
    logo: '/images/platforms/netflix-real.jpg',
    website: 'https://www.netflix.com',
    streaming: true,
    offlineViewing: true,
    regions: 'Available in most countries; anime catalogue varies by region.',
    verified: true,
  },
  {
    id: 'prime-video',
    name: 'Amazon Prime Video',
    category: 'General Streaming',
    description:
      'Amazon\u2019s streaming service with anime series and movies included with Prime, plus rental and purchase options.',
    logo: '/images/platforms/prime-video-real.jpg',
    website: 'https://www.primevideo.com',
    streaming: true,
    offlineViewing: true,
    regions: 'Available in many countries; catalogue varies by region.',
    verified: true,
  },
  {
    id: 'disney-plus',
    name: 'Disney+',
    category: 'General Streaming',
    description:
      'Disney\u2019s streaming service, home to a selection of anime including some exclusive series.',
    logo: '/images/platforms/disney-plus-real.jpg',
    website: 'https://www.disneyplus.com',
    streaming: true,
    offlineViewing: true,
    regions: 'Available in many countries; catalogue varies by region.',
    verified: true,
  },
  {
    id: 'hulu',
    name: 'Hulu',
    category: 'General Streaming',
    description:
      'US streaming service with a solid anime section, including simulcast and dubbed series.',
    logo: '/images/platforms/hulu.svg',
    website: 'https://www.hulu.com',
    streaming: true,
    offlineViewing: null,
    regions: 'Primarily available in the United States.',
    verified: true,
  },
  {
    id: 'hidive',
    name: 'HIDIVE',
    category: 'Anime Streaming',
    description:
      'Anime-focused streaming service known for simulcasts, dubs and uncensored versions of selected titles.',
    logo: '/images/platforms/hidive.svg',
    website: 'https://www.hidive.com',
    streaming: true,
    offlineViewing: null,
    regions: 'Available in selected countries; check the site for yours.',
    verified: true,
  },
  {
    id: 'youtube',
    name: 'YouTube — Official Anime Channels',
    category: 'Free Official Channels',
    description:
      'Official distributor channels publish full anime episodes legally and free in supported regions.',
    logo: '/images/platforms/youtube-real.svg',
    website: 'https://www.youtube.com',
    streaming: true,
    offlineViewing: null,
    regions: 'Episode availability depends on the channel and your region.',
    verified: true,
  },
  {
    id: 'ani-one-asia',
    name: 'Ani-One Asia (YouTube)',
    category: 'Free Official Channels',
    description:
      'Official YouTube channel streaming licensed anime episodes free across much of Asia.',
    logo: '/images/platforms/ani-one-asia.svg',
    website: 'https://www.youtube.com/@AniOneAsia',
    streaming: true,
    offlineViewing: false,
    regions: 'Licensed for selected Asian regions.',
    verified: true,
  },
  {
    id: 'muse-asia',
    name: 'Muse Asia (YouTube)',
    category: 'Free Official Channels',
    description:
      'Official YouTube channel from Muse Communication with free licensed anime episodes in Asia.',
    logo: '/images/platforms/muse-asia.svg',
    website: 'https://www.youtube.com/@MuseAsia',
    streaming: true,
    offlineViewing: false,
    regions: 'Licensed for selected Asian regions.',
    verified: true,
  },
  {
    id: 'bilibili',
    name: 'Bilibili',
    category: 'Anime Streaming',
    description:
      'Major Chinese video platform with a large licensed anime catalogue in supported regions.',
    logo: '/images/platforms/bilibili-real.svg',
    website: 'https://www.bilibili.tv',
    streaming: true,
    offlineViewing: null,
    regions: 'Catalogue and access vary by region.',
    verified: true,
  },
  {
    id: 'paramount-plus',
    name: 'Paramount+',
    category: 'Western Animation',
    description:
      'Paramount streaming home for Nickelodeon and CBS animation, with in-app downloads on supported plans.',
    logo: '/images/platforms/paramount-plus-real.jpg',
    website: 'https://www.paramountplus.com',
    streaming: true,
    offlineViewing: true,
    regions: 'Available in supported countries; catalogue varies by region.',
    verified: true,
  },
  {
    id: 'hbo-max',
    name: 'HBO / Max',
    category: 'Western Animation',
    description:
      'HBO and Warner Bros. animation home, including DC animated series and films, with in-app downloads on supported plans.',
    logo: '/images/platforms/hbo-real.jpg',
    website: 'https://www.max.com',
    streaming: true,
    offlineViewing: true,
    regions: 'Available in supported countries; catalogue varies by region.',
    verified: true,
  },
  {
    id: 'mangaplus', name: 'MANGA Plus', category: 'Read Manga & Comics',
    description: 'Shueisha official manga app — read One Piece, Jujutsu Kaisen and more legally, new chapters free.',
    logo: 'https://www.google.com/s2/favicons?domain=mangaplus.shueisha.co.jp&sz=128', website: 'https://mangaplus.shueisha.co.jp', streaming: false, offlineViewing: null,
    regions: 'Available in many countries; catalogue varies by region.', verified: true,
  },
  {
    id: 'webtoon', name: 'WEBTOON', category: 'Read Manga & Comics',
    description: 'Official manhwa and webcomics platform — Tower of God, Solo Leveling-style series and originals.',
    logo: 'https://www.google.com/s2/favicons?domain=www.webtoons.com&sz=128', website: 'https://www.webtoons.com', streaming: false, offlineViewing: true,
    regions: 'Available in most countries.', verified: true,
  },
  {
    id: 'tapas', name: 'Tapas', category: 'Read Manga & Comics',
    description: 'Licensed manhwa, manga and novels — official English releases, free episodes daily.',
    logo: 'https://www.google.com/s2/favicons?domain=tapas.io&sz=128', website: 'https://tapas.io', streaming: false, offlineViewing: true,
    regions: 'Available in many countries.', verified: true,
  },
  {
    id: 'viz', name: 'VIZ Manga', category: 'Read Manga & Comics',
    description: 'VIZ official manga service — Shonen Jump titles legally in English.',
    logo: 'https://www.google.com/s2/favicons?domain=www.viz.com&sz=128', website: 'https://www.viz.com', streaming: false, offlineViewing: null,
    regions: 'Mainly US, Canada, UK, Ireland, Australia, New Zealand.', verified: true,
  },
  {
    id: 'marvel-unlimited', name: 'Marvel Unlimited', category: 'Read Manga & Comics',
    description: 'Marvel official comics subscription — read Marvel comics legally.',
    logo: 'https://www.google.com/s2/favicons?domain=www.marvel.com&sz=128', website: 'https://www.marvel.com/comics/unlimited', streaming: false, offlineViewing: true,
    regions: 'Available in many countries; catalogue varies by region.', verified: true,
  },
  {
    id: 'dc-universe-infinite', name: 'DC Universe Infinite', category: 'Read Manga & Comics',
    description: 'DC official comics subscription — read Batman, Superman and DC comics legally.',
    logo: 'https://www.google.com/s2/favicons?domain=www.dcuniverseinfinite.com&sz=128', website: 'https://www.dcuniverseinfinite.com', streaming: false, offlineViewing: true,
    regions: 'Availability varies by country.', verified: true,
  },
  {
    id: 'bookwalker', name: 'BOOK☆WALKER', category: 'Read Manga & Comics',
    description: 'Official light novel and manga store — English light novels legally.',
    logo: 'https://www.google.com/s2/favicons?domain=bookwalker.com&sz=128', website: 'https://bookwalker.com', streaming: false, offlineViewing: true,
    regions: 'Available in many countries.', verified: true,
  },
];

export function getPlatformById(id) {
  return platforms.find((platform) => platform.id === id) || null;
}
