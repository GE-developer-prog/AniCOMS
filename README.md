# AniCOMS

A premium, frontend-only anime discovery, exploration and recommendation
platform. Cinematic dark UI in AniCOMS blue `#00ABF0` and purple `#8B5CF6`,
built with React, Vite and Tailwind CSS v4.

**No backend. No database. No accounts.** Visitors open the site and start
discovering anime immediately. Watchlist, quiz preferences and recently
viewed titles live in the visitor's browser LocalStorage.

## Features

- **Home** — rotating cinematic hero from live trending anime, plus Trending,
  Popular, Top-Rated, Recommended For You, Movies, Series, Recently Released,
  Hidden Gems and 8 genre rows.
- **Explore** — live search with genre, format, year and season filters,
  six sort orders, and Load More pagination.
- **Anime Movies** — films only: popular, highest-rated, recent, classics,
  recommended; genre filter + sorting.
- **Anime details** — backdrop, poster, synopsis, facts, tags, official
  trailer, characters with voice actors, related anime, similar
  recommendations, and clearly separated *Where Can I Watch* /
  *Where Can I Download* sections with verified links only.
- **Recommendations quiz** — 5 questions scored by a weighted JavaScript
  algorithm (genres, themes, length, mood, priorities) with compatibility
  percentages and reasons. No paid AI API.
- **Trailers** — official YouTube trailers (trending, popular, upcoming,
  recent) with search and an in-app player. Nothing autoplays with sound.
- **My List** — LocalStorage watchlist with sorting, copy-to-share, undo
  on remove, recently viewed, and full local-data controls.
- **Platforms** — legal streaming directory with search and category filters.
- **Dark + light mode** — sun/moon toggle in the navbar (and mobile menu).
  Light mode flips every background light with dark text; dark mode is the
  cinematic default. The choice is saved on the device, applied before first
  paint (no flash), and Ani can switch it too ("light mode" / "dark mode").
- **Ctrl/Cmd+K command palette** — live anime search with posters and
  ratings, quick page actions, theme switch and Ask Ani, fully keyboard
  driven (arrows + Enter + Esc).
- **Surprise me** — shuffle button in the navbar jumps to a random trending
  anime. A gradient scroll-progress bar tracks reading position.
- **Real artwork everywhere** — live mode uses AniList posters/banners; the
  built-in catalogue bundles 18 real posters + banners locally
  (`public/images/anime/`, optimised to ~3.9 MB total) with AniList-verified
  scores and official trailer IDs, so images show clearly even offline.
- **Ani, the floating AI guide** — fixed bottom-right assistant whose chat
  opens **full screen**. It explains the app, answers support questions,
  searches anime live, recommends by genre, switches theme and navigates
  for you. Rule-based and fully in-browser: nothing typed is sent anywhere.
- **Toast notifications + styled alert dialogs** in the AniCOMS UI language
  (no browser `alert()` / `confirm()` anywhere).
- **Online/offline detection** — live status badge in the navbar, status dot
  on Ani, toasts on change, an offline banner, and an offline preview
  catalogue so the app never looks broken without a connection.
- **Branded loading experience** — GSAP logo intro once per session, with
  progress tied to real readiness, never blocking on the API.
- **Its own 404 page** — "Episode Not Found": glitching 404, working search,
  random-anime rescue and an Ask Ani button.
- Skeleton loading, empty and error states everywhere; GSAP ScrollTrigger
  reveals; Lenis smooth scrolling; `prefers-reduced-motion` respected;
  lazy-loaded images and route-level code splitting.

## Tech stack

React 19 · Vite · Tailwind CSS v4 (Vite plugin) · React Router DOM ·
GSAP + ScrollTrigger · Lenis · Font Awesome icons.

Data: [AniList GraphQL API](https://anilist.gitbook.io/anilist-apiv2-docs/)
(public, no key required — requests are batched with aliases, cached and
de-duplicated to respect rate limits). Trailers use official YouTube embeds
from AniList trailer data. An optional TMDB enrichment layer lives in
`src/services/tmdb.js` and stays off unless a browser-safe token is provided.

## Run locally

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production build -> dist/
npm run preview  # preview the production build
```

No environment variables are required. See `.env.example` for the optional
TMDB token — never put a private credential in a `VITE_` variable; anything
there ships to the browser.

## Deploy (static hosting)

Build output is `dist/`. SPA fallback routing is already configured:

- **Netlify / Cloudflare Pages** — `public/_redirects` (`/* /index.html 200`).
  Build command `npm run build`, publish directory `dist`.
- **Vercel** — `vercel.json` rewrites all routes to `index.html`.
  Framework preset: Vite.

Directly opening or refreshing nested routes (e.g. `/anime/16498`) works.

## Editing platforms and watch links (no component changes)

- **Platform directory:** edit `src/data/platforms.js` — add a platform
  object (id, name, category, description, logo, official website,
  streaming/offline flags, regions, verified) and it appears automatically.
- **Title-specific links:** edit `src/data/animeSources.js` — key by AniList
  anime ID, with `watch` and `download` arrays of
  `{ platformId, url, verified }`. Only add a link after opening it and
  confirming that title is really available there. `download` is only for
  downloadable files a provider legally offers; in-app offline viewing
  belongs in `platforms.js`. Titles without an entry honestly show
  "no verified source listed yet" instead of guessed availability.

Only legal, authorised sources. No piracy sites.

## Project structure

```text
public/
  favicon.svg
  images/brand/          anicoms-logo.svg, anicoms-icon.svg, light + purple variants
  images/platforms/      platform marks
  images/illustrations/  empty / error / 404 artwork
  images/placeholders/   poster placeholder
src/
  components/  Navbar, Footer, HeroSection, AnimeCard, AnimeRow, FloatingAI,
               LoadingScreen, TrailerModal, SearchAndFilters, PlatformCard,
               States (skeletons/empty/error), Logo
  pages/       Home, Explore, AnimeMovies, AnimeDetails, Recommendations,
               Trailers, MyList, Platforms, NotFound
  services/    anilist.js, tmdb.js, youtube.js
  data/        platforms.js, animeSources.js, fallbackAnime.js
  context/     AppProviders.jsx (toasts, alerts, online status, watchlist)
  hooks/       useReveal.js (GSAP ScrollTrigger)
  utils/       format.js, recommendation.js (quiz + scoring)
```

## Notes & limits

- LocalStorage data does not sync across devices or browsers, and clearing
  browser data removes it. The UI says this plainly.
- Recommendation percentages are algorithmic compatibility scores, labelled
  as such — not AI predictions.
- Ani, the floating guide, is a built-in rule-based assistant (no backend,
  no LLM API). It is honest about that in its own footer.
- Platform availability varies by country; AniCOMS never claims a title is
  on a platform without a verified title-specific link.
