import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { LogoMark } from './Logo.jsx';
import { PosterArt } from './AnimeCard.jsx';
import { useAlert, useOnline, useTheme, useToast, useWatchlist } from '../context/AppProviders.jsx';
import { fetchByGenres, fetchAnimeDetails, searchAnime, ANIME_GENRES } from '../services/anilist.js';
import { searchWestern, westernShowPath } from '../services/tvmaze.js';
import { fallbackAnime } from '../data/fallbackAnime.js';
import { animeTitle, classNames, scoreLabel } from '../utils/format.js';

// ─────────────────────────────────────────────────────────────────────────────
// Ani — the floating AniCOMS guide.
// Ani is a built-in, rule-based assistant that runs entirely in the visitor's
// browser: no backend, no account, no paid AI API and no data sent anywhere.
// It explains the web app, answers support questions, searches AniList live,
// recommends by genre and drives navigation.
// ─────────────────────────────────────────────────────────────────────────────

const QUICK_PROMPTS = [
  'What is AniCOMS?',
  'Recommend action anime',
  'How does My List work?',
  'Where can I watch legally?',
  'Take me to trailers',
  'Am I online?',
];

const PAGE_HELP = [
  [/^\/$/, 'You are on Home — the cinematic hero rotates trending anime, and every row below (Trending, Top-Rated, Hidden Gems, genre rows…) scrolls sideways. Tap any poster for full details.'],
  [/^\/explore/, 'You are on Explore — search by title, then filter by genre, format, year and season. Sorting and Load More all query AniList live.'],
  [/^\/movies/, 'You are on Anime Movies — only anime films live here: popular, highest-rated, recent, classics and recommendations.'],
  [/^\/recommendations/, 'You are on Recommendations — answer 7 quick questions and AniCOMS scores real anime against your taste with a compatibility percentage and reasons.'],
  [/^\/trailers/, 'You are on Trailers — official YouTube trailers for trending, popular and upcoming anime. Tap a card to play it here.'],
  [/^\/my-list/, 'You are on My List — everything you bookmarked, saved only in this browser. It survives refreshes, no account needed.'],
  [/^\/platforms/, 'You are on Platforms — the directory of legal places to watch anime, with streaming and offline-viewing info for each.'],
  [/^\/anime\//, 'You are on an anime details page — trailer, characters, related titles, similar recommendations, plus verified Where to Watch / Download sections.'],
];

let messageId = 0;
const makeMessage = (role, text, extra = {}) => ({ id: ++messageId, role, text, ...extra });

export default function FloatingAI() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const [showBubble, setShowBubble] = useState(false);
  const [messages, setMessages] = useState(() => [
    makeMessage(
      'assistant',
      'Hey, I\u2019m Ani — your AniCOMS guide. I can explain how this app works, find anime for you, check your connection and take you anywhere. What are we watching today?',
    ),
  ]);

  const navigate = useNavigate();
  const location = useLocation();
  const { isOnline } = useOnline();
  const { count, items, clearAllLocalData } = useWatchlist();
  const { confirm } = useAlert();
  const { theme, setTheme } = useTheme();
  const toast = useToast();
  const scrollRef = useRef(null);
  const inputRef = useRef(null);

  // One gentle proactive bubble per session.
  useEffect(() => {
    if (sessionStorage.getItem('anicoms-ani-greeted')) return undefined;
    const timer = setTimeout(() => setShowBubble(true), 6000);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, typing, open]);

  useEffect(() => {
    if (open) {
      setShowBubble(false);
      sessionStorage.setItem('anicoms-ani-greeted', '1');
      setTimeout(() => inputRef.current?.focus(), 250);
    }
    // Full-screen chat: lock page scroll behind it.
    document.body.style.overflow = open ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  useEffect(() => {
    const onKey = (event) => event.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Other parts of the app (e.g. the 404 page) can summon Ani.
  useEffect(() => {
    const summon = () => setOpen(true);
    window.addEventListener('anicoms:open-ani', summon);
    return () => window.removeEventListener('anicoms:open-ani', summon);
  }, []);

  const reply = useCallback((text, extra) => {
    setMessages((current) => [...current, makeMessage('assistant', text, extra)]);
  }, []);

  const answer = useCallback(
    async (raw) => {
      const text = raw.trim();
      const lower = text.toLowerCase();
      const has = (...words) => words.some((word) => lower.includes(word));

      // Navigation commands
      const destinations = [
        [['home', 'homepage'], '/', 'Home'],
        [['explore', 'browse', 'discover page'], '/explore', 'Explore'],
        [['movie'], '/movies', 'Anime Movies'],
        [['quiz', 'recommendation page'], '/recommendations', 'Recommendations'],
        [['trailer'], '/trailers', 'Trailers'],
        [['my list', 'watchlist page'], '/my-list', 'My List'],
        [['platform'], '/platforms', 'Platforms'],
        [['news'], '/news', 'Anime News'],
        [['western', 'dc', 'marvel'], '/western', 'Western Animation'],
      ];
      if (has('take me', 'go to', 'open', 'show me the', 'navigate')) {
        const match = destinations.find(([words]) => words.some((w) => lower.includes(w)));
        if (match) {
          navigate(match[1]);
          return reply(`Done — you\u2019re on ${match[2]} now. Anything else?`);
        }
      }

      // Theme control
      if (has('light mode', 'dark mode', 'theme')) {
        const target = has('light') ? 'light' : has('dark') ? 'dark' : theme === 'dark' ? 'light' : 'dark';
        setTheme(target);
        return reply(
          target === 'light'
            ? 'Light mode on — every background is now light with dark text. The sun/moon button in the top bar switches back anytime, and your choice is saved on this device.'
            : 'Dark mode on — back to the cinematic AniCOMS look. The sun/moon button in the top bar switches anytime.',
        );
      }

      // Online / offline status
      if (has('offline', 'online', 'connection', 'internet')) {
        return reply(
          isOnline
            ? 'You are online right now, so live AniList data, posters and trailers all work. The badge in the top bar (and my status dot) always shows your connection state.'
            : 'You are offline right now. AniCOMS still works: your saved list, cached pages and the offline preview catalogue stay available, and live data refreshes automatically when you reconnect.',
        );
      }

      // About the app
      if (has('what is anicoms', 'about this', 'what does this app', 'what can you do', 'features', 'help')) {
        return reply(
          'AniCOMS is a premium anime discovery app — no account, no sign-up, no backend. Here is what you can do:\n\n• Home: trending, popular, top-rated, hidden gems and genre rows\n• Explore: search + filter the full AniList catalogue\n• Anime Movies: films only, from classics to new releases\n• Recommendations: a 7-question quiz that scores anime against your taste\n• Trailers: official YouTube trailers, playable in-app\n• My List: your watchlist, saved in this browser\n• Platforms: legal places to watch, with offline-viewing info\n\nAsk me to recommend something, or tap a shortcut below.',
          {
            actions: [
              { label: 'Take the quiz', to: '/recommendations' },
              { label: 'Explore anime', to: '/explore' },
            ],
          },
        );
      }

      if (has('this page', 'where am i', 'what is this page')) {
        const help = PAGE_HELP.find(([pattern]) => pattern.test(location.pathname));
        return reply(help ? help[1] : 'This page does not exist — but the 404 page has a search box and shortcuts back to safety.');
      }

      // Account / privacy / data
      if (has('account', 'sign up', 'signup', 'register', 'login', 'log in', 'password')) {
        return reply(
          'You never need an account on AniCOMS — there is no sign-up, login or password anywhere. Open the site and everything just works. Your watchlist and quiz answers are stored locally in your browser.',
        );
      }
      if (has('privacy', 'my data', 'localstorage', 'local storage', 'sync')) {
        return reply(
          'Your data stays on this device. My List, recently viewed titles and quiz preferences live in your browser\u2019s LocalStorage — they are not uploaded, not synced across devices, and you can clear them anytime from My List.',
          { actions: [{ label: 'Open My List', to: '/my-list' }] },
        );
      }
      if (has('clear my data', 'delete my data', 'reset')) {
        const approved = await confirm({
          title: 'Clear all AniCOMS data?',
          message: 'This removes your watchlist, recently viewed titles and quiz preferences from this browser. It cannot be undone.',
          confirmText: 'Clear everything',
          danger: true,
          icon: 'fa-solid fa-trash-can',
        });
        if (approved) {
          clearAllLocalData();
          toast.success('Local data cleared', 'AniCOMS is back to a fresh start on this device.');
          return reply('Done — all AniCOMS data on this device has been cleared.');
        }
        return reply('No problem, nothing was deleted.');
      }

      // Watchlist
      if (has('my list', 'watchlist', 'saved', 'bookmark')) {
        if (has('how')) {
          return reply(
            'Tap the bookmark icon on any anime card (or “Add to My List” on its details page) and it is saved instantly in this browser — refresh the page and it is still there. Remove titles anytime from My List. No account, ever.',
            { actions: [{ label: 'Open My List', to: '/my-list' }] },
          );
        }
        if (!count) {
          return reply('Your list is empty right now. Tap the bookmark on any poster to start building it.', {
            actions: [{ label: 'Find anime to save', to: '/explore' }],
          });
        }
        return reply(
          `You have ${count} title${count === 1 ? '' : 's'} saved. Here ${count === 1 ? 'is' : 'are'} your most recent:`,
          { animeList: items.slice(0, 4), actions: [{ label: 'Open My List', to: '/my-list' }] },
        );
      }

      // Where to watch / download
      if (has('download')) {
        return reply(
          'AniCOMS only lists legal options. On each anime\u2019s details page, “Where Can I Download This Anime?” shows verified downloadable options if a provider legally offers them — in-app offline viewing (like Crunchyroll or Netflix downloads) is listed separately on the Platforms page, because it is not a downloadable file. We never link piracy sites.',
          { actions: [{ label: 'See platforms', to: '/platforms' }] },
        );
      }
      if (has('where can i watch', 'where to watch', 'stream', 'crunchyroll', 'netflix', 'legal')) {
        return reply(
          'Check the Platforms page for legal services — Crunchyroll, Netflix, Prime Video, Disney+, HIDIVE, official YouTube channels and more, each with streaming and offline-viewing details. On an anime\u2019s details page, verified title-specific watch links appear under “Where Can I Watch This Anime?” when available. Availability varies by country, so AniCOMS never guesses.',
          { actions: [{ label: 'Browse platforms', to: '/platforms' }] },
        );
      }

      // Quiz / recommendations
      if (has('quiz', 'recommend me', 'what should i watch', 'suggest')) {
        const genre = ANIME_GENRES.find((g) => lower.includes(g.toLowerCase()));
        if (!genre) {
          return reply(
            'Two ways: take the 7-question quiz for a scored, personalised list — or tell me a genre like “recommend romance anime” and I will pull top titles instantly.',
            { actions: [{ label: 'Start the quiz', to: '/recommendations' }] },
          );
        }
      }

      // Western cartoon recommendation via TVmaze+iTunes+TMDB partners
      if (has('cartoon', 'western') && has('recommend', 'suggest', 'show', 'find', 'best')) {
        const term = text.replace(/.*(?:recommend|suggest|show|find)\s+(?:me\s+)?(?:a\s+)?/i, '').replace(/\b(cartoon|western animation|western)\b/gi, '').trim() || 'animated';
        const shows = isOnline ? await searchWestern(term).catch(() => []) : [];
        if (shows.length) {
          return reply(`Western animation picks for you: ${shows.slice(0, 4).map((s) => s.title).join(', ')}.`, {
            actions: shows.slice(0, 3).map((s) => ({ label: s.title, to: westernShowPath(s) })),
          });
        }
        return reply('I could not fetch western animation right now — try again in a moment.', { actions: [{ label: 'Open Western', to: '/western' }] });
      }

      // "I need an anime like Naruto" — AniList recommendations for that title
      const likeMatch = text.match(/(?:like|similar to)\s+(.+?)(?:\s+anime)?$/i);
      if (likeMatch && has('anime', 'recommend', 'need', 'want', 'like', 'similar')) {
        const title = likeMatch[1].replace(/[?.!]+$/, '').trim();
        const found = isOnline ? await searchAnime(title, 3).catch(() => []) : [];
        if (found.length) {
          const details = await fetchAnimeDetails(found[0].id).catch(() => null);
          const similar = (details?.recommendations?.nodes || [])
            .map((n) => n.mediaRecommendation).filter(Boolean).slice(0, 4);
          if (similar.length) {
            return reply(`If you loved ${animeTitle(found[0])}, try these — AniList fans recommend them:`, {
              animeList: similar,
              actions: [{ label: `Open ${animeTitle(found[0])}`, to: `/anime/${found[0].id}` }],
            });
          }
        }
        return reply(`I could not find recommendations for “${title}” right now. Try the exact title, e.g. “anime like Naruto”.`);
      }

      // Genre recommendation (live)
      const genreMatch = ANIME_GENRES.find((g) => lower.includes(g.toLowerCase()));
      if (genreMatch && has('recommend', 'show', 'find', 'best', 'top', 'anime')) {
        const live = isOnline ? await fetchByGenres([genreMatch], 6).catch(() => []) : [];
        const results = live.length
          ? live
          : fallbackAnime.filter((anime) => anime.genres.includes(genreMatch));
        if (!results.length) return reply(`I could not fetch ${genreMatch} anime right now — AniList may be busy. Try again in a moment.`);
        return reply(
          live.length
            ? `Here are top-rated ${genreMatch} picks for you. Tap one for details and its trailer:`
            : `Live data is unreachable right now, so here are ${genreMatch} picks from the built-in catalogue:`,
          {
          animeList: results.slice(0, 4),
          actions: [{ label: `Explore all ${genreMatch}`, to: `/explore?genre=${encodeURIComponent(genreMatch)}` }],
        });
      }

      // Title search (live)
      const searchMatch = text.match(/^(?:search|find|look up|show me)\s+(?:for\s+)?(.+)$/i);
      if (searchMatch) {
        const query = searchMatch[1].replace(/\s+anime$/i, '').trim();
        const [live, western] = isOnline
          ? await Promise.all([searchAnime(query, 6).catch(() => []), searchWestern(query).catch(() => [])])
          : [[], []];
        const results = live.length
          ? live
          : fallbackAnime.filter((anime) =>
              animeTitle(anime).toLowerCase().includes(query.toLowerCase()),
            );
        if (!results.length && western.length) {
          return reply(`Found western animation for “${query}”: ${western.slice(0, 4).map((s) => s.title).join(', ')}.`, {
            actions: western.slice(0, 3).map((s) => ({ label: s.title, to: westernShowPath(s) })),
          });
        }
        if (!results.length) {
          return reply(`I found nothing for “${query}”. Check the spelling, or browse Explore with filters instead.`, {
            actions: [{ label: 'Open Explore', to: '/explore' }],
          });
        }
        return reply(`Here is what I found for “${query}”:`, { animeList: results.slice(0, 4) });
      }

      if (has('hello', 'hi', 'hey', 'yo')) {
        return reply(
          `Hey! ${isOnline ? 'You are online and live data is flowing.' : 'Heads up: you are offline, so I am working with saved and cached content.'} Ask me for a recommendation, search a title like “find Frieren”, or ask how anything here works.`,
        );
      }
      if (has('thank')) return reply('Anytime. Happy watching — and remember, your list is one bookmark tap away.');
      if (has('who made', 'developer', 'built')) {
        return reply('AniCOMS was developed & designed by GE. developer — the credit link is in the footer. The app itself is frontend-only: React, Vite and Tailwind CSS v4, powered by the AniList API.');
      }
      if (has('trailer')) {
        return reply('The Trailers page collects official YouTube trailers for trending, popular and upcoming anime — tap any card to play it without leaving AniCOMS.', {
          actions: [{ label: 'Watch trailers', to: '/trailers' }],
        });
      }
      if (has('movie', 'film')) {
        return reply('The Anime Movies page is films only — popular, highest-rated, recent releases, classics and recommendations, all filterable by genre.', {
          actions: [{ label: 'Browse movies', to: '/movies' }],
        });
      }

      return reply(
        'I can help with that kind of thing in a few ways: ask “what is AniCOMS?”, “recommend action anime”, “find Frieren”, “where can I watch legally?” or “take me to trailers”. What sounds good?',
      );
    },
    [clearAllLocalData, confirm, count, isOnline, items, location.pathname, navigate, reply, setTheme, theme, toast],
  );

  const send = useCallback(
    async (raw) => {
      const text = (raw ?? input).trim();
      if (!text || typing) return;
      setMessages((current) => [...current, makeMessage('user', text)]);
      setInput('');
      setTyping(true);
      try {
        await new Promise((resolve) => setTimeout(resolve, 450));
        await answer(text);
      } catch {
        reply('Something hiccuped on my side. Try asking again in a moment.');
      } finally {
        setTyping(false);
      }
    },
    [answer, input, reply, typing],
  );

  const statusDot = useMemo(
    () => (isOnline ? 'bg-emerald-400' : 'bg-rose-400'),
    [isOnline],
  );

  return (
    <>
      {/* Proactive bubble */}
      {showBubble && !open && (
        <div className="glass fixed bottom-24 right-4 z-[109] max-w-[240px] rounded-2xl rounded-br-md p-3.5 shadow-card animate-pop-in sm:right-6">
          <button
            type="button"
            aria-label="Dismiss Ani greeting"
            onClick={() => {
              setShowBubble(false);
              sessionStorage.setItem('anicoms-ani-greeted', '1');
            }}
            className="absolute right-2 top-2 grid h-6 w-6 place-items-center rounded-full text-muted hover:bg-white/10 hover:text-white"
          >
            <i className="fa-solid fa-xmark text-[10px]" aria-hidden="true" />
          </button>
          <p className="pr-5 text-[13px] leading-snug">
            <span className="font-display font-bold">I’m Ani.</span> Need help finding your next anime?
          </p>
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="bg-brand-gradient btn-shine mt-2.5 rounded-full px-3.5 py-1.5 text-xs font-bold text-white"
          >
            Ask Ani
          </button>
        </div>
      )}

      {/* Floating button */}
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-label={open ? 'Close Ani, the AniCOMS assistant' : 'Open Ani, the AniCOMS assistant'}
        className={classNames(
          'group fixed bottom-5 right-4 z-[110] flex items-center gap-2.5 rounded-full bg-ink-2/90 py-2 pl-2 pr-4 shadow-card ring-1 ring-brand-purple/50 backdrop-blur-xl transition duration-300 hover:scale-[1.04] hover:ring-brand-blue/70 active:scale-95 sm:bottom-6 sm:right-6',
          open && 'pointer-events-none translate-y-4 scale-90 opacity-0',
        )}
      >
        <span className="relative grid h-12 w-12 place-items-center">
          <span className="ai-pulse-ring absolute inset-0 rounded-full border-2 border-brand-blue/70" />
          <span className="bg-brand-gradient btn-shine absolute inset-0 rounded-full opacity-25 blur-md transition group-hover:opacity-50" />
          <span className="relative grid h-12 w-12 place-items-center rounded-full bg-ink ring-1 ring-white/15">
            <LogoMark className="h-9 w-9" />
          </span>
          <span
            title={isOnline ? 'Online' : 'Offline'}
            className={classNames('absolute -right-0.5 -top-0.5 h-3.5 w-3.5 rounded-full border-2 border-ink-2', statusDot)}
          />
        </span>
        <span className="text-left leading-none">
          <span className="block font-display text-sm font-bold">{open ? 'Close Ani' : 'Ask Ani'}</span>
          <span className="mt-1 block text-[10px] font-semibold uppercase tracking-[0.18em] text-muted">
            {isOnline ? 'AI guide · online' : 'AI guide · offline'}
          </span>
        </span>
      </button>

      {/* Full-screen chat panel */}
      <div
        className={classNames(
          'fixed inset-0 z-[110] flex h-[100dvh] w-full flex-col overflow-hidden bg-ink-2/[0.985] backdrop-blur-2xl transition-all duration-300',
          open ? 'pointer-events-auto scale-100 opacity-100' : 'pointer-events-none scale-[1.02] opacity-0',
        )}
        role="dialog"
        aria-label="Ani, the AniCOMS assistant"
        aria-hidden={!open}
      >
        <div className="bg-brand-gradient btn-shine relative shrink-0 px-5 py-4">
          <div className="mx-auto flex w-full max-w-4xl items-center gap-3">
            <span className="relative grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-ink/85 ring-1 ring-white/25">
              <LogoMark className="h-9 w-9" />
              <span className={classNames('absolute -right-1 -top-1 h-3.5 w-3.5 rounded-full border-2 border-ink-2', statusDot)} />
            </span>
            <div className="min-w-0 leading-tight">
              <p className="font-display text-[17px] font-bold text-white">Ani — AniCOMS Guide</p>
              <p className="mt-0.5 text-xs font-medium text-white/85">
                {isOnline ? 'Online · live anime data ready' : 'Offline · saved & cached mode'}
              </p>
            </div>
            <button
              type="button"
              aria-label="Close Ani"
              onClick={() => setOpen(false)}
              className="ml-auto grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/15 text-white transition hover:bg-white/30"
            >
              <i className="fa-solid fa-xmark" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto px-4 py-6 sm:px-6">
          <div className="mx-auto flex w-full max-w-3xl flex-col gap-3">
          {messages.map((message) => (
            <div key={message.id} className={classNames('flex', message.role === 'user' ? 'justify-end' : 'justify-start')}>
              <div
                className={classNames(
                  'max-w-[88%] rounded-3xl px-4 py-3 text-[15px] leading-relaxed sm:max-w-[78%]',
                  message.role === 'user'
                    ? 'bg-brand-gradient btn-shine rounded-br-md text-white shadow-glow-blue'
                    : 'rounded-bl-md bg-white/[0.07] text-zinc-100 ring-1 ring-white/[0.06]',
                )}
              >
                <p className="whitespace-pre-line">{message.text}</p>

                {message.animeList?.length > 0 && (
                  <ul className="mt-3 grid gap-2">
                    {message.animeList.map((anime) => (
                      <li key={anime.id}>
                        <Link
                          to={`/anime/${anime.id}`}
                          onClick={() => setOpen(false)}
                          className="flex items-center gap-3 rounded-xl bg-ink/50 p-2 ring-1 ring-white/[0.07] transition hover:ring-brand-blue/60"
                        >
                          <span className="h-14 w-10 shrink-0 overflow-hidden rounded-md">
                            <PosterArt anime={anime} />
                          </span>
                          <span className="min-w-0">
                            <span className="line-clamp-2 block text-[13px] font-semibold leading-snug">
                              {animeTitle(anime)}
                            </span>
                            <span className="mt-0.5 block text-[11px] text-muted">
                              {anime.seasonYear || ''}{' '}
                              {scoreLabel(anime.averageScore) ? `· ★ ${scoreLabel(anime.averageScore)}` : ''}
                              {anime.genres?.length ? ` · ${anime.genres.slice(0, 2).join(', ')}` : ''}
                            </span>
                          </span>
                          <i className="fa-solid fa-chevron-right ml-auto text-[10px] text-muted" aria-hidden="true" />
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}

                {message.actions?.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {message.actions.map((action) => (
                      <Link
                        key={action.label}
                        to={action.to}
                        onClick={() => setOpen(false)}
                        className="rounded-full border border-brand-blue/50 bg-brand-blue/10 px-3 py-1.5 text-xs font-bold text-brand-blue transition hover:bg-brand-blue hover:text-white"
                      >
                        {action.label}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}

          {typing && (
            <div className="flex justify-start" aria-label="Ani is typing">
              <div className="flex items-center gap-1.5 rounded-2xl rounded-bl-md bg-white/[0.07] px-4 py-3 ring-1 ring-white/[0.06]">
                {[0, 1, 2].map((dot) => (
                  <span
                    key={dot}
                    className="h-2 w-2 animate-typing rounded-full bg-brand-blue"
                    style={{ animationDelay: `${dot * 0.16}s` }}
                  />
                ))}
              </div>
            </div>
          )}
          </div>
        </div>

        <div className="shrink-0 border-t border-white/[0.07] px-4 pb-5 pt-3 sm:px-6">
          <div className="mx-auto w-full max-w-3xl">
          <div className="scrollbar-hide -mx-1 mb-3 flex gap-2 overflow-x-auto px-1 pb-1">
            {QUICK_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => send(prompt)}
                className="shrink-0 rounded-full bg-white/[0.06] px-3 py-1.5 text-xs font-semibold text-zinc-200 ring-1 ring-white/[0.07] transition hover:bg-brand-purple/25 hover:text-white"
              >
                {prompt}
              </button>
            ))}
          </div>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              send();
            }}
            className="flex items-center gap-2"
          >
            <label className="sr-only" htmlFor="ani-input">Ask Ani</label>
            <input
              id="ani-input"
              ref={inputRef}
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Ask Ani anything…"
              className="w-full rounded-full border border-white/10 bg-ink/70 px-4 py-3 text-sm outline-none transition placeholder:text-zinc-500 focus:border-transparent"
            />
            <button
              type="submit"
              aria-label="Send message to Ani"
              disabled={!input.trim() || typing}
              className="bg-brand-gradient btn-shine grid h-11 w-11 shrink-0 place-items-center rounded-full text-white shadow-glow-blue transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <i className="fa-solid fa-paper-plane text-sm" aria-hidden="true" />
            </button>
          </form>
          <p className="mt-2.5 text-center text-[10.5px] leading-snug text-muted">
            Ani is a built-in guide that runs in your browser — no account, and nothing you type is sent anywhere.
          </p>
          </div>
        </div>
      </div>
    </>
  );
}
