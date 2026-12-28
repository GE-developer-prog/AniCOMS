# AniCOMS

Explore anime & western animation, get recommendations, see cast, trailers,
news — and where to legally watch, download and read them.

Premium frontend-only discovery platform in AniCOMS blue `#00ABF0` and
purple `#8B5CF6`, built with React, Vite and Tailwind CSS v4.
Live: https://anicoms.netlify.app · Developed by GE. developer.

**No backend. No database. No accounts.** Visitors open the site and start
discovering immediately. My List, quiz preferences and recently viewed
titles live in the visitor's browser LocalStorage (on-device only).

## Features

- **Home** — anime-only trending hero (exact AniList trending order),
  This Season, Popular, Popular with Fans wide cards, Highest Rated of
  All Time — Anime, 12 anime genre art tiles, then western block:
  western trending hero first, Trending / This Season / Airing Now /
  Recent Releases (this year, series + movies) / Coming Soon rows,
  Animated Films wide cards (released movies only, DC/Marvel/Pixar
  badges), combined Highest Rated of All Time (anime + western),
  western genre tiles, anime + western/DC/Marvel news, Manga Spotlight
  hero + rows, Novel hero + rows, quiz banner, Airing Now (still
  releasing this month), Coming Soon, Recently Released (this year
  only, auto-rolls), Hidden Gems and genre rows.
- **Explore** — All / Anime / Western, live search everywhere with
  accurate Anime / Western / Manga / Novel / Manhwa tags, genre + tag
  filters (Isekai, Shounen, demographics), western filter panel
  (genre/status/year/sort, full pool incl. Coming Soon), autocomplete.
- **Western, DC & Marvel** — partner APIs working together: TVmaze
  (series, episode dates, cast/characters/crew), iTunes (animated
  movies), TMDB (Animation only, Discover catalogue, cast/crew,
  trailers, where-to-watch providers). Animation only, never live
  action, anime filtered out of the western pool. Accurate Airing
  (dated next episode within 21 days), Coming Soon with dates,
  Finished status, studios, origin, related titles.
- **Manga, Manhwa & Novels** — AniList manga/novel sections and page
  (More dropdown): trending hero, Trending / Popular / Popular with
  Fans / Airing Now / Recently Released / Coming Soon rows, internal
  show page with characters, staff (author/artist), similar, related,
  trailer when AniList lists one, and where-to-read platform logos.
  Western DC/Marvel comics have no free no-key API, so they are not
  faked; reading platforms are listed on the Platforms page.
- **Show pages (all)** — cover, fitted 2:3 poster, rating, release
  date/year, status incl. Finished, origin, studio, genres, summary,
  episode countdown in the viewer's local time (anime + western),
  Characters, Cast with real actor photos, Staff, Related/Similar,
  where-to-watch/read as platform logos in one wrapping row (tap opens
  the platform with the title), share URL / copy link, My List.
  Tapping any title stays inside AniCOMS.
- **Movies** — anime movies plus western/DC/Marvel animated movies
  with their own hero, trending/recent/coming-soon rows.
- **Trailers** — Upcoming / Trending / Airing anime trailers plus
  separate western hero and Trending / Upcoming / Airing western
  trailers, in-app player, no autoplay with sound.
- **Recommendations** — 7-question level-aware quiz
  (Newbie / Mid / Veteran / Otaku, watched titles excluded, Aura
  farmer + Main character energy priorities, Sports included),
  scored locally from live API catalogues, anime first + western
  picks, Copy recommendation button.
- **Ani guide** — rule-based in-browser assistant: site/support
  knowledge, live trending/popular/recent/airing/coming-soon across
  AniList + TVmaze + iTunes + TMDB, title info (release date, rating,
  status, episodes), cast/characters/staff guidance, "anime/western/
  manga like X", description recommendations with exact count,
  "more", and Copy recommendation.
- **News** — Anime News Network + Cartoon Brew (western/DC/Marvel
  animation), matched artwork with fallbacks, share URL / copy link
  only (no share cards, no like/comment).
- **Platforms** — legal streaming directory with real logos, plus
  Read Manga & Comics category (MANGA Plus, WEBTOON, Tapas, VIZ,
  Marvel Unlimited, DC Universe Infinite, BOOK☆WALKER) with each
  platform's own logo. Legal only, never piracy sites.
- **My List** — instant on-device save, persistent storage request,
  Copy list only ("My watch list:").
- **Download AniCOMS** — PWA: Download button on website footer only;
  no footer and no Download button on every page inside the
  downloaded app (Android + iPhone home-screen). Offline/bad-network:
  service worker caches shell, posters and API data, last-good data
  shows instantly then auto-refreshes (first visit needs internet).
- Dark/light mode, blurry header, slim-phone header, mobile bottom
  nav, Ctrl/Cmd+K search, big-logo + ANICOMS loading screen,
  smooth scroll only (no scroll reveal animation, no blue top bar),
  no blue input focus border, skeleton/empty/error states,
  reduced-motion respected, lazy images, route code splitting.

## Tech stack

React 19 · Vite 8 · Tailwind CSS v4 · React Router DOM 7 · GSAP ·
Lenis · Font Awesome · oxlint.

Data (all frontend, accurate labels derived from source status/dates):
AniList GraphQL (anime/manga/novels, no key), TVmaze (western series,
no key), iTunes Search (animated movies, no key), TMDB (optional
read token, Animation only), Anime News Network + Cartoon Brew RSS.
Requests are paced, cached and de-duplicated below each API's rate
limit, with stale-cache fallback instead of invented data.

## Run locally

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production build -> dist/
npm run preview  # preview the production build
npm run lint
```

Optional `.env` in project root (no quotes):

```
VITE_TMDB_READ_TOKEN=your_long_read_access_token
```

## Deploy

Git route (recommended, keeps TMDB token): connect the GitHub repo to
Netlify, set `VITE_TMDB_READ_TOKEN` in Netlify environment variables,
build `npm run build`, publish `dist`, Node 22 (`netlify.toml`).
Manual drag-and-drop does not run a build — only drop a built `dist/`
folder, never the source folder. A manual drop built without the
TMDB token switches TMDB off (TVmaze + iTunes still work).

## Rules

Legal/authorised sources only. No piracy sites. No invented
availability, dates, ratings or trailers — empty means the API lists
none. Recommendation percentages are algorithmic compatibility
scores, not AI predictions.
