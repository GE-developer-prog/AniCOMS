import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import AnimeRow from '../components/AnimeRow.jsx';
import EpisodeCountdown from '../components/EpisodeCountdown.jsx';
import NewsShareCard from '../components/NewsShareCard.jsx';
import { PosterArt } from '../components/AnimeCard.jsx';
import { DetailSkeleton, EmptyState } from '../components/States.jsx';
import { useTrailer } from '../components/TrailerModal.jsx';
import { fetchAnimeDetails } from '../services/anilist.js';
import { findFallbackAnime } from '../data/fallbackAnime.js';
import { getAnimeSources } from '../data/animeSources.js';
import { getPlatformById } from '../data/platforms.js';
import { isYouTubeTrailer, youtubeThumbnailUrl } from '../services/youtube.js';
import { useOnline, useToast, useWatchlist } from '../context/AppProviders.jsx';
import { useReveal } from '../hooks/useReveal.js';
import {
  animeTitle, formatLabel, scoreLabel, seasonLabel, statusLabel, stripHtml,
} from '../utils/format.js';

function MetaItem({ icon, label, value }) {
  if (!value) return null;
  return (
    <div className="rounded-2xl bg-card px-4 py-3 ring-1 ring-white/[0.06]">
      <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-muted">
        <i className={`${icon} mr-1.5 text-brand-blue`} aria-hidden="true" />
        {label}
      </p>
      <p className="mt-1 text-sm font-semibold">{value}</p>
    </div>
  );
}

function SourceSection({ title, icon, sources, emptyText, illustration }) {
  return (
    <section className="rounded-3xl bg-card p-5 ring-1 ring-white/[0.06] sm:p-6" data-reveal>
      <h2 className="font-display text-lg font-bold">
        <i className={`${icon} mr-2 text-brand-blue`} aria-hidden="true" />
        {title}
      </h2>
      {sources.length ? (
        <ul className="mt-4 grid gap-3">
          {sources.map((source) => {
            const platform = getPlatformById(source.platformId);
            return (
              <li key={`${source.platformId}-${source.url}`}>
                <a
                  href={source.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex items-center gap-3.5 rounded-2xl bg-ink-2 p-3.5 ring-1 ring-white/[0.07] transition hover:ring-brand-blue/60"
                >
                  {platform?.logo && (
                    <img src={platform.logo} alt="" loading="lazy" className="h-11 w-11 rounded-xl" />
                  )}
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-bold">
                      {platform?.name || source.platformId}
                    </span>
                    <span className="block text-xs text-emerald-300">
                      <i className="fa-solid fa-badge-check mr-1" aria-hidden="true" />
                      Verified link
                    </span>
                  </span>
                  <i className="fa-solid fa-arrow-up-right-from-square ml-auto text-xs text-muted transition group-hover:text-brand-blue" aria-hidden="true" />
                </a>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="mt-3 flex items-center gap-4">
          <img src={illustration} alt="" loading="lazy" className="hidden h-20 w-auto sm:block" />
          <div>
            <p className="text-sm leading-relaxed text-muted">{emptyText}</p>
            <Link to="/platforms" className="mt-2 inline-block text-sm font-bold text-brand-blue hover:text-white">
              Browse legal platforms
              <i className="fa-solid fa-arrow-right ml-1.5 text-[11px]" aria-hidden="true" />
            </Link>
          </div>
        </div>
      )}
    </section>
  );
}

export default function AnimeDetails() {
  const { id } = useParams();
  const [anime, setAnime] = useState(null);
  const [status, setStatus] = useState('loading');
  const [sharingCard, setSharingCard] = useState(false);
  const { isSaved, toggle, markViewed } = useWatchlist();
  const { openTrailer } = useTrailer();
  const { isOnline } = useOnline();
  const toast = useToast();

  const load = useCallback(async () => {
    setStatus('loading');
    const fallback = findFallbackAnime(id);
    if (fallback) {
      setAnime(fallback);
      setStatus('ready');
      return;
    }
    try {
      const data = await fetchAnimeDetails(id);
      if (!data) throw new Error('Not found');
      setAnime(data);
      setStatus('ready');
    } catch (error) {
      setStatus(error.status === 404 ? 'not-found' : 'error');
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (anime) {
      markViewed(anime);
      document.title = `${animeTitle(anime)} — AniCOMS`;
    }
    return () => {
      document.title = 'AniCOMS — Discover Your Next Anime';
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [anime?.id]);

  useReveal([status]);

  const sources = useMemo(() => getAnimeSources(id), [id]);

  if (status === 'loading') {
    return (
      <main className="bg-grid-glow">
        <DetailSkeleton />
      </main>
    );
  }

  if (status === 'not-found' || status === 'error') {
    return (
      <main className="bg-grid-glow mx-auto w-full max-w-[1440px] px-4 pb-16 pt-32 sm:px-6 lg:px-10">
        <EmptyState
          illustration="/images/illustrations/lost-404.svg"
          title={status === 'not-found' ? 'This anime does not exist' : 'Could not load this anime'}
          message={
            status === 'not-found'
              ? 'The title you are looking for is not in the AniList catalogue — it may have been removed or the link is wrong.'
              : isOnline
                ? 'AniList could not be reached. Check your connection and try again.'
                : 'You are offline, and this title is not in your cached pages yet.'
          }
          actionLabel={status === 'error' ? 'Try again' : 'Explore anime instead'}
          {...(status === 'error' ? { onAction: load } : { actionTo: '/explore' })}
        />
      </main>
    );
  }

  const saved = isSaved(anime.id);
  const score = scoreLabel(anime.averageScore);
  const hasTrailer = isYouTubeTrailer(anime.trailer);
  const characters = anime.characters?.edges || [];
  const relations = (anime.relations?.edges || []).filter((edge) => edge.node?.id);
  const recommendations = (anime.recommendations?.nodes || [])
    .map((node) => node.mediaRecommendation)
    .filter(Boolean);
  const alternativeTitles = [
    anime.title?.romaji,
    anime.title?.native,
    ...(anime.synonyms || []).slice(0, 3),
  ].filter((title, index, all) => title && title !== animeTitle(anime) && all.indexOf(title) === index);

  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: `${animeTitle(anime)} — AniCOMS`, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      toast.success('Link copied', 'Share this anime with anyone.');
    } catch {
      toast.info('Share cancelled', 'The link was not shared.');
    }
  };

  return (
    <main className="bg-grid-glow pb-16">
      {/* Backdrop hero */}
      <section className="relative isolate overflow-hidden" data-dark-surface>
        {anime.bannerImage ? (
          <img
            src={anime.bannerImage}
            alt=""
            fetchPriority="high"
            className="absolute inset-0 h-full w-full select-none object-cover object-[center_25%]"
          />
        ) : (
          <div className="absolute inset-0 bg-[radial-gradient(800px_420px_at_15%_0%,rgb(0_171_240/0.32),transparent),radial-gradient(900px_520px_at_88%_10%,rgb(109_40_217/0.42),transparent)]" />
        )}
        <div data-hero-fade className="absolute inset-0 bg-gradient-to-t from-ink via-ink/40 to-ink/20" />

        <div className="relative mx-auto w-full max-w-[1440px] px-4 pb-10 pt-32 sm:px-6 lg:px-10">
          <Link to="/explore" className="glass inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold transition hover:bg-white/15">
            <i className="fa-solid fa-arrow-left" aria-hidden="true" /> Back to Explore
          </Link>

          <div className="mt-8 flex flex-col gap-7 sm:flex-row sm:items-end">
            <div className="w-40 shrink-0 overflow-hidden rounded-3xl shadow-card ring-1 ring-white/15 sm:w-52">
              <div className="aspect-[2/3]">
                <PosterArt anime={anime} eager />
              </div>
            </div>
            <div className="min-w-0 max-w-3xl">
              <p className="inline-flex rounded-full border border-brand-blue/40 bg-brand-blue/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.22em] text-brand-blue backdrop-blur-md">
                {formatLabel(anime.format)}
                {anime.seasonYear ? ` · ${anime.seasonYear}` : ''}
              </p>
              <h1 className="mt-3 font-display text-3xl font-bold leading-[1.06] drop-shadow-lg sm:text-5xl">
                {animeTitle(anime)}
              </h1>
              {alternativeTitles.length > 0 && (
                <p className="mt-2.5 text-sm text-zinc-300">
                  Also known as: {alternativeTitles.join(' · ')}
                </p>
              )}
              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
                {score && anime.averageScore && (
                  <span className="inline-flex items-center gap-2.5" title="AniList average score">
                    <span className="relative grid h-12 w-12 shrink-0 place-items-center">
                      <svg viewBox="0 0 44 44" className="h-12 w-12 -rotate-90" aria-hidden="true">
                        <circle cx="22" cy="22" r="19" fill="none" strokeWidth="4" className="stroke-white/15" />
                        <circle
                          cx="22"
                          cy="22"
                          r="19"
                          fill="none"
                          strokeWidth="4"
                          strokeLinecap="round"
                          stroke="url(#anicoms-score-gradient)"
                          strokeDasharray={`${(anime.averageScore / 100) * 119.4} 119.4`}
                        />
                        <defs>
                          <linearGradient id="anicoms-score-gradient" x1="0" y1="0" x2="1" y2="1">
                            <stop offset="0%" stopColor="#00ABF0" />
                            <stop offset="100%" stopColor="#8B5CF6" />
                          </linearGradient>
                        </defs>
                      </svg>
                      <span className="absolute font-display text-[13px] font-black text-white">
                        {anime.averageScore}%
                      </span>
                    </span>
                    <span className="font-bold text-amber-300">
                      <i className="fa-solid fa-star mr-1.5" aria-hidden="true" />
                      {score} <span className="font-medium text-zinc-400">/ 10 AniList score</span>
                    </span>
                  </span>
                )}
                {anime.episodes ? <span>{anime.episodes} episodes</span> : null}
                {anime.duration ? <span>{anime.duration} min each</span> : null}
                <span>{statusLabel(anime.status, anime.nextAiringEpisode)}</span>
              </div>
              {(anime.genres?.length > 0 || anime.tags?.length > 0) && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {(anime.tags || [])
                    .filter((tag) => ['Shounen', 'Seinen', 'Shoujo', 'Josei', 'Kids'].includes(tag.name))
                    .map((tag) => (
                      <span
                        key={tag.name}
                        className="bg-brand-gradient rounded-full px-3.5 py-1.5 text-xs font-black text-white shadow-glow-purple"
                        title="Demographic"
                      >
                        {tag.name}
                      </span>
                    ))}
                  {(anime.genres || []).map((genre) => (
                    <Link
                      key={genre}
                      to={`/explore?genre=${encodeURIComponent(genre)}`}
                      className="glass rounded-full px-3.5 py-1.5 text-xs font-bold transition hover:border-brand-blue/70 hover:text-brand-blue"
                    >
                      {genre}
                    </Link>
                  ))}
                </div>
              )}
              <div className="mt-7 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => toggle(anime)}
                  aria-pressed={saved}
                  className={
                    saved
                      ? 'glass inline-flex items-center gap-2.5 rounded-full px-6 py-3.5 text-sm font-bold text-brand-blue transition hover:bg-white/15'
                      : 'bg-brand-gradient btn-shine inline-flex items-center gap-2.5 rounded-full px-6 py-3.5 text-sm font-bold text-white shadow-glow-blue transition hover:brightness-110'
                  }
                >
                  <i className={saved ? 'fa-solid fa-bookmark' : 'fa-regular fa-bookmark'} aria-hidden="true" />
                  {saved ? 'In My List — tap to remove' : 'Add to My List'}
                </button>
                {hasTrailer && (
                  <button
                    type="button"
                    onClick={() => openTrailer(anime)}
                    className="glass inline-flex items-center gap-2.5 rounded-full px-6 py-3.5 text-sm font-bold transition hover:bg-white/15"
                  >
                    <i className="fa-solid fa-play text-brand-blue" aria-hidden="true" />
                    Watch trailer
                  </button>
                )}
                <button
                  type="button"
                  onClick={share}
                  className="glass inline-flex items-center gap-2.5 rounded-full px-5 py-3.5 text-sm font-bold transition hover:bg-white/15"
                >
                  <i className="fa-solid fa-share-nodes" aria-hidden="true" />
                  Share
                </button>
                <button
                  type="button"
                  onClick={() => setSharingCard(true)}
                  className="glass inline-flex items-center gap-2.5 rounded-full px-5 py-3.5 text-sm font-bold transition hover:border-brand-purple/60 hover:text-brand-purple"
                >
                  <i className="fa-solid fa-image" aria-hidden="true" />
                  Share card
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-10">
        {anime.isOfflinePreview && (
          <p className="mt-6 inline-flex items-center gap-2 rounded-full border border-amber-300/30 bg-amber-300/10 px-3.5 py-1.5 text-sm text-amber-100">
            <i className="fa-solid fa-wifi" aria-hidden="true" />
            Offline preview — full details, characters and trailer load when AniList is reachable.
          </p>
        )}

        <div className="mt-8">
          <EpisodeCountdown anime={anime} />
        </div>

        {anime.description && (
          <section className="mt-8 max-w-4xl" data-reveal>
            <h2 className="font-display text-xl font-bold">Synopsis</h2>
            <p className="mt-3 leading-relaxed text-zinc-300">{stripHtml(anime.description)}</p>
          </section>
        )}

        <section
          className="mt-8 grid gap-3"
          style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))' }}
          data-reveal
          aria-label="Anime facts"
        >
          <MetaItem icon="fa-solid fa-star" label="Rating" value={score ? `${score} / 10` : null} />
          <MetaItem icon="fa-solid fa-calendar" label="Season" value={seasonLabel(anime.season, anime.seasonYear)} />
          <MetaItem icon="fa-solid fa-clapperboard" label="Format" value={formatLabel(anime.format)} />
          <MetaItem icon="fa-solid fa-list-ol" label="Episodes" value={anime.episodes || null} />
          <MetaItem icon="fa-solid fa-signal" label="Status" value={statusLabel(anime.status, anime.nextAiringEpisode)} />
          <MetaItem
            icon="fa-solid fa-building"
            label="Studio"
            value={anime.studios?.nodes?.map((s) => s.name).join(', ') || null}
          />
        </section>

        {anime.tags?.length > 0 && (
          <section className="mt-8" data-reveal>
            <h2 className="font-display text-lg font-bold">Themes &amp; tags</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {anime.tags
                .filter((tag) => !tag.isGeneralSpoiler)
                .slice(0, 14)
                .map((tag) => (
                  <span key={tag.name} className="rounded-full bg-brand-purple/15 px-3 py-1.5 text-xs font-semibold text-violet-200 ring-1 ring-brand-purple/25">
                    {tag.name}
                  </span>
                ))}
            </div>
          </section>
        )}

        {/* Trailer */}
        <section className="mt-12" data-reveal>
          <h2 className="font-display text-xl font-bold">Trailer</h2>
          {hasTrailer ? (
            <button
              type="button"
              onClick={() => openTrailer(anime)}
              className="group relative mt-4 block aspect-video w-full max-w-4xl overflow-hidden rounded-3xl ring-1 ring-white/10 transition hover:ring-brand-purple/60"
              aria-label={`Play the official trailer for ${animeTitle(anime)}`}
            >
              <img
                src={anime.bannerImage || anime.trailer.thumbnail || youtubeThumbnailUrl(anime.trailer.id)}
                alt={`${animeTitle(anime)} trailer thumbnail`}
                loading="lazy"
                className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
              />
              <span className="absolute inset-0 bg-gradient-to-t from-ink/80 via-transparent to-transparent" />
              <span className="bg-brand-gradient btn-shine absolute left-1/2 top-1/2 grid h-[72px] w-[72px] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full text-xl text-white shadow-glow-purple transition group-hover:scale-110">
                <i className="fa-solid fa-play ml-1" aria-hidden="true" />
              </span>
              <span className="glass absolute bottom-4 left-4 rounded-full px-3 py-1.5 text-xs font-bold">
                <i className="fa-brands fa-youtube mr-1.5 text-rose-400" aria-hidden="true" />
                Official trailer on YouTube
              </span>
            </button>
          ) : (
            <div className="mt-4 flex max-w-4xl items-center gap-5 rounded-3xl bg-card p-6 ring-1 ring-white/[0.06]">
              <img src="/images/illustrations/missing-trailer.svg" alt="" loading="lazy" className="h-24 w-auto" />
              <div>
                <p className="font-display font-bold">No official trailer listed</p>
                <p className="mt-1 text-sm leading-relaxed text-muted">
                  AniList has no verified YouTube trailer for this title yet. Browse the Trailers
                  page for titles that do.
                </p>
                <Link to="/trailers" className="mt-2 inline-block text-sm font-bold text-brand-blue hover:text-white">
                  Browse trailers <i className="fa-solid fa-arrow-right ml-1 text-[11px]" aria-hidden="true" />
                </Link>
              </div>
            </div>
          )}
        </section>

        {/* Watch / download sources */}
        <div className="mt-12 grid gap-5 lg:grid-cols-2">
          <SourceSection
            title="Where Can I Watch This Anime?"
            icon="fa-solid fa-play"
            sources={sources.watch}
            illustration="/images/illustrations/no-sources.svg"
            emptyText="No verified title-specific watch link is listed yet, so AniCOMS will not guess availability. Check the legal platforms directory — catalogues vary by country."
          />
          <SourceSection
            title="Where Can I Download This Anime?"
            icon="fa-solid fa-download"
            sources={sources.download}
            illustration="/images/illustrations/no-sources.svg"
            emptyText="No authorised downloadable-file option is verified for this title. Some platforms offer official in-app offline viewing instead — that is listed per platform, and it is not a downloadable file."
          />
        </div>

        {/* Characters */}
        {characters.length > 0 && (
          <section className="mt-14" data-reveal>
            <h2 className="font-display text-xl font-bold"><i className="fa-solid fa-masks-theater mr-2.5 text-brand-blue" aria-hidden="true" />Characters in the Show</h2>
            <p className="mt-1.5 text-sm text-muted">The anime characters and who voices them.</p>
            <div className="scrollbar-hide -mx-4 mt-5 flex gap-4 overflow-x-auto px-4 pb-2 sm:-mx-6 sm:px-6 lg:-mx-10 lg:px-10">
              {characters.map((edge) => (
                <article
                  key={edge.node.id}
                  className="w-[132px] shrink-0 overflow-hidden rounded-2xl bg-card ring-1 ring-white/[0.06] transition hover:-translate-y-1 hover:ring-brand-purple/50"
                >
                  {edge.node.image?.large ? (
                    <img
                      src={edge.node.image.large}
                      alt={edge.node.name.full}
                      loading="lazy"
                      className="aspect-[3/4] w-full object-cover"
                    />
                  ) : (
                    <div className="grid aspect-[3/4] w-full place-items-center bg-ink-2">
                      <img src="/images/brand/anicoms-icon.svg" alt="" className="h-10 w-10 opacity-70" loading="lazy" />
                    </div>
                  )}
                  <div className="p-3">
                    <h3 className="line-clamp-2 text-[13px] font-bold leading-snug">{edge.node.name.full}</h3>
                    <p className="mt-1 text-[11px] font-semibold uppercase tracking-wide text-brand-blue">
                      {edge.role?.toLowerCase()}
                    </p>
                    {edge.voiceActors?.[0] && (
                      <div className="mt-2 flex items-center gap-2 border-t border-white/[0.06] pt-2">
                        {edge.voiceActors[0].image?.large && (
                          <img
                            src={edge.voiceActors[0].image.large}
                            alt={edge.voiceActors[0].name.full}
                            loading="lazy"
                            className="h-9 w-9 shrink-0 rounded-full object-cover ring-1 ring-brand-purple/50"
                          />
                        )}
                        <p className="line-clamp-2 text-[11px] leading-tight text-muted">
                          <span className="font-bold text-zinc-200">{edge.voiceActors[0].name.full}</span>
                          <span className="block">Voice actor</span>
                        </p>
                      </div>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {characters.some((edge) => edge.voiceActors?.[0]) && (
          <section className="mt-12" data-reveal>
            <h2 className="font-display text-xl font-bold">
              <i className="fa-solid fa-users mr-2.5 text-brand-purple" aria-hidden="true" />
              Cast — Voice Actors
            </h2>
            <p className="mt-1.5 text-sm text-muted">Real photos and real names of the voice cast.</p>
            <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
              {characters
                .filter((edge) => edge.voiceActors?.[0])
                .map((edge) => (
                  <article
                    key={`cast-${edge.node.id}`}
                    className="overflow-hidden rounded-3xl bg-card ring-1 ring-white/[0.06] transition hover:-translate-y-1 hover:ring-brand-purple/50"
                  >
                    {edge.voiceActors[0].image?.large ? (
                      <img
                        src={edge.voiceActors[0].image.large}
                        alt={edge.voiceActors[0].name.full}
                        loading="lazy"
                        className="aspect-[3/4] w-full object-cover"
                      />
                    ) : (
                      <div className="grid aspect-[3/4] w-full place-items-center bg-ink-2">
                        <img src="/images/brand/anicoms-icon.svg" alt="" className="h-10 w-10 opacity-70" loading="lazy" />
                      </div>
                    )}
                    <div className="p-3.5">
                      <h3 className="line-clamp-2 text-sm font-black leading-snug">{edge.voiceActors[0].name.full}</h3>
                      <p className="mt-1 line-clamp-2 text-xs text-muted">as {edge.node.name.full}</p>
                    </div>
                  </article>
                ))}
            </div>
          </section>
        )}
      </div>

      {relations.length > 0 && (
        <div className="mt-8">
          <AnimeRow
            title="Related Anime"
            description="Sequels, prequels, spin-offs and more"
            items={relations.map((edge) => edge.node)}
          />
        </div>
      )}
      {recommendations.length > 0 && (
        <AnimeRow
          title="Similar Recommendations"
          description="Fans of this title also loved these"
          items={recommendations}
        />
      )}

      {sharingCard && (
        <NewsShareCard
          item={{
            title: animeTitle(anime),
            categories: [anime.format === 'MOVIE' ? 'Anime Movie' : 'Anime'],
            source: 'AniList',
            rating: score,
            link: window.location.href,
          }}
          image={anime.bannerImage || anime.coverImage?.extraLarge}
          onClose={() => setSharingCard(false)}
        />
      )}
    </main>
  );
}
