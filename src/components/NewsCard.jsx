import { useEffect, useRef, useState } from 'react';
import { newsDateLabel } from '../services/news.js';
import { searchAnime } from '../services/anilist.js';
import { searchWestern } from '../services/tvmaze.js';
import { shareUrl } from '../utils/share.js';

const CATEGORY_STYLE = {
  Anime: ['fa-solid fa-clapperboard', 'text-brand-blue'],
  Manga: ['fa-solid fa-book-open', 'text-brand-purple'],
  Review: ['fa-solid fa-star', 'text-amber-400'],
  Interest: ['fa-solid fa-fire', 'text-rose-400'],
  'Live-Action': ['fa-solid fa-video', 'text-emerald-400'],
  Games: ['fa-solid fa-gamepad', 'text-violet-400'],
};

// ANN's RSS feed carries no pictures, so AniCOMS matches the headline to the
// anime on AniList and uses its real banner artwork as the news picture.
// Lookups are queued (max 3 at a time) and only start when a card is near the
// screen, so a 30-headline News page never fires 30 AniList requests at once
// and risks AniList's rate limit or a slow phone.
const imageCache = new Map();
const lookupQueue = [];
let activeLookups = 0;
const MAX_CONCURRENT_LOOKUPS = 3;

function runLookupQueue() {
  while (activeLookups < MAX_CONCURRENT_LOOKUPS && lookupQueue.length > 0) {
    const job = lookupQueue.shift();
    activeLookups += 1;
    job().finally(() => {
      activeLookups -= 1;
      runLookupQueue();
    });
  }
}

function queueLookup(task) {
  return new Promise((resolve) => {
    lookupQueue.push(() => task().then(resolve, () => resolve(null)));
    runLookupQueue();
  });
}

function candidateTitle(headline) {
  const quoted = headline.match(/['"“]([^'"”]{3,60})['"”]/);
  if (quoted) return quoted[1];
  const cleaned = headline
    .replace(/\s+(Anime|Manga|Film|Movie|Series|TV|OVA|ONA)\b.*$/i, '')
    .replace(/\s+(Gets|Reveals|Announces|Casts|Unveils|Continues|Premieres|Streams|Joins|Wins|Review).*$/i, '')
    .trim();
  return cleaned.length >= 3 ? cleaned : headline;
}

function findNewsImage(headline, source) {
  const cacheKey = `${source || 'anime'}:${headline}`;
  if (imageCache.has(cacheKey)) return imageCache.get(cacheKey);
  const lookup = queueLookup(async () => {
    try {
      // Western news (Cartoon Brew) also carries no pictures in its feed, so
      // match the headline to the show on TVmaze and use its real poster.
      const title = candidateTitle(headline);
      const shorter = title.split(/[:\-–]/)[0].trim();
      const attempts = [...new Set([title, shorter, title.split(' ').slice(0, 4).join(' ')])].filter((x) => x.length >= 3);
      if (source === 'Cartoon Brew') {
        for (const attempt of attempts) {
          const shows = await searchWestern(attempt);
          if (shows?.[0]?.image) return shows[0].image;
        }
        return null;
      }
      for (const attempt of attempts) {
        const results = await searchAnime(attempt, 3);
        const first = results?.[0];
        const art = first?.bannerImage || first?.coverImage?.extraLarge || first?.coverImage?.large;
        if (art) return art;
      }
      return null;
    } catch {
      return null;
    }
  });
  // Cache the promise itself so duplicate headlines share one lookup.
  imageCache.set(cacheKey, lookup);
  return lookup;
}

export default function NewsCard({ item }) {
  const category = item.categories?.[0] || 'Anime';
  const [icon, color] = CATEGORY_STYLE[category] || ['fa-solid fa-newspaper', 'text-brand-blue'];
  const [image, setImage] = useState(item.image || null);
  const [imageFailed, setImageFailed] = useState(false);
    const cardRef = useRef(null);

  useEffect(() => {
    if (item.image) return undefined;
    let alive = true;
    const startLookup = () => {
      findNewsImage(item.title, item.source).then((found) => {
        if (alive && found) setImage(found);
      });
    };
    const node = cardRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      startLookup();
      return () => {
        alive = false;
      };
    }
    // Fetch the picture only as the card approaches the screen; the gradient
    // header holds the exact space meanwhile, so nothing jumps or hangs.
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect();
          startLookup();
        }
      },
      { rootMargin: '400px 0px' },
    );
    observer.observe(node);
    return () => {
      alive = false;
      observer.disconnect();
    };
  }, [item.image, item.title]);

  return (
    <article
      ref={cardRef}
      className="group relative flex h-full flex-col overflow-hidden rounded-3xl bg-card ring-1 ring-white/[0.06] transition duration-500 hover:-translate-y-1.5 hover:shadow-glow-purple hover:ring-brand-purple/40"
    >
      <div className="relative aspect-[16/8] shrink-0 overflow-hidden bg-ink-2">
        {image && !imageFailed ? (
          <img
            src={image}
            alt=""
            loading="lazy"
            onError={() => setImageFailed(true)}
            className="h-full w-full object-cover object-center transition duration-700 group-hover:scale-105"
          />
        ) : (
          <div className="bg-brand-gradient grid h-full w-full place-items-center opacity-90">
            <i className={`${icon} text-5xl text-white/85`} aria-hidden="true" />
          </div>
        )}
        <span
          className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent"
          aria-hidden="true"
        />
        <span className="glass absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-white">
          <i className={`${icon} ${color}`} aria-hidden="true" />
          {category}
        </span>
        <span className="absolute bottom-3 right-3 rounded-full bg-black/60 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur">
          {newsDateLabel(item.pubDate)}
        </span>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <h3 className="line-clamp-3 font-display text-[16px] font-bold leading-snug">
          {item.title}
        </h3>
        {item.description && (
          <p className="mt-2 line-clamp-3 flex-1 text-sm leading-relaxed text-muted">
            {item.description}
          </p>
        )}
        <div className="mt-4 flex items-center justify-between gap-3">
        <a
          href={item.link}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 text-sm font-bold text-brand-blue transition hover:gap-3 hover:text-brand-purple"
          aria-label={`Read on ${item.source || 'Anime News Network'}: ${item.title}`}
        >
          Read on {item.source || 'Anime News Network'}
          <i className="fa-solid fa-arrow-up-right-from-square text-[11px]" aria-hidden="true" />
        </a>
        <button
          type="button"
          onClick={() => shareUrl({ title: item.title, url: item.link }).catch(() => {})}
          aria-label={`Share for: ${item.title}`}
          className="glass inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-xs font-bold transition hover:border-brand-purple/60 hover:text-brand-purple active:scale-95"
        >
          <i className="fa-solid fa-share-nodes" aria-hidden="true" />
          Share
        </button>
        </div>
      </div>
    </article>
  );
}
