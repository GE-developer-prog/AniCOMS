import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { fetchMangaDetails, mangaKindLabel } from '../services/anilist.js';
import { animeTitle, statusLabel, stripHtml } from '../utils/format.js';
import { EmptyState } from '../components/States.jsx';
import AnimeRow from '../components/AnimeRow.jsx';
import StaffRow from '../components/StaffRow.jsx';
import { useTrailer } from '../components/TrailerModal.jsx';
import { shareUrl } from '../utils/share.js';
import { useToast, useWatchlist } from '../context/AppProviders.jsx';

export default function MangaDetails() {
  const { id } = useParams();
  const [manga, setManga] = useState(null);
  const [status, setStatus] = useState('loading');
  const { openTrailer } = useTrailer();
  const toast = useToast();
  const { isSaved, toggle } = useWatchlist();

  useEffect(() => {
    let alive = true;
    fetchMangaDetails(id)
      .then((data) => { if (alive) { setManga(data); setStatus(data ? 'ready' : 'error'); } })
      .catch(() => alive && setStatus('error'));
    return () => { alive = false; };
  }, [id]);

  if (status === 'loading') return <main className="mx-auto max-w-[1440px] px-4 py-20 text-muted">Loading…</main>;
  if (!manga) return <main className="mx-auto max-w-[1440px] px-4 py-20"><EmptyState title="Manga not found" message="AniList could not find this title." actionLabel="Back to Manga" onAction={() => window.history.back()} /></main>;

  const title = animeTitle(manga);
  const reading = (manga.externalLinks || []).filter((link) => link.url);
  const saved = isSaved(manga.id);
  const share = async () => {
    const result = await shareUrl({ title, url: window.location.href });
    toast(result === 'copied' ? 'Link copied' : 'Shared');
  };

  return (
    <main>
      <section className="relative overflow-hidden">
        {manga.bannerImage && <img src={manga.bannerImage} alt="" className="absolute inset-0 h-full w-full object-cover opacity-50" />}
        <div className="absolute inset-0 bg-gradient-to-t from-[#09090F] via-[#09090F]/70 to-transparent" />
        <div className="relative mx-auto max-w-[1440px] px-4 pt-32 sm:px-6 lg:px-10">
          <button type="button" onClick={() => window.history.back()} className="glass inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold transition hover:bg-white/15">
            <i className="fa-solid fa-arrow-left mr-2" aria-hidden="true" />Back
          </button>
        </div>
        <div className="relative mx-auto flex max-w-[1440px] flex-col gap-6 px-4 py-8 sm:flex-row sm:px-6 lg:px-10">
          <img src={manga.coverImage?.extraLarge || manga.coverImage?.large} alt="" className="aspect-[2/3] w-40 shrink-0 self-start rounded-[24px] object-cover ring-1 ring-white/15 sm:w-44" />
          <div className="min-w-0">
            <p className="text-xs font-black uppercase tracking-[0.24em] text-brand-blue">{mangaKindLabel(manga)} · {statusLabel(manga.status)}</p>
            <h1 className="mt-2 font-display text-3xl font-black sm:text-5xl">{title}</h1>
            <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
              {manga.averageScore && <span>★ {(manga.averageScore / 10).toFixed(1)}</span>}
              {manga.startDate?.year && <span>{manga.startDate.year}</span>}
              {manga.chapters && <span>{manga.chapters} chapters</span>}
              {manga.volumes && <span>{manga.volumes} volumes</span>}
              {manga.countryOfOrigin && <span>Origin: {manga.countryOfOrigin === 'JP' ? 'Japan' : manga.countryOfOrigin === 'KR' ? 'South Korea' : manga.countryOfOrigin}</span>}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {(manga.genres || []).map((g) => <span key={g} className="rounded-full bg-white/[0.07] px-3 py-1 text-xs font-bold">{g}</span>)}
            </div>
            <p className="mt-4 max-w-3xl leading-relaxed text-muted">{stripHtml(manga.description || '')}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <button type="button" onClick={() => toggle(manga)}
                className="bg-brand-gradient rounded-full px-5 py-2.5 text-sm font-black text-white">
                <i className={`fa-solid fa-bookmark mr-2`} aria-hidden="true" />{saved ? 'Saved to My List' : 'Add to My List'}
              </button>
              {manga.trailer?.site === 'youtube' && manga.trailer?.id && (
                <button type="button" onClick={() => openTrailer(manga)} className="glass rounded-full px-5 py-2.5 text-sm font-bold">
                  <i className="fa-solid fa-play mr-2" aria-hidden="true" />Watch trailer
                </button>
              )}
              <button type="button" onClick={share} className="glass rounded-full px-5 py-2.5 text-sm font-bold">
                <i className="fa-solid fa-share-nodes mr-2" aria-hidden="true" />Share
              </button>
              <Link to="/manga" className="glass rounded-full px-5 py-2.5 text-sm font-bold">Back to Manga</Link>
            </div>
          </div>
        </div>
      </section>
      <section className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-10">
        <h2 className="font-display text-xl font-black">Where to read legally</h2>
        {reading.length ? (
          <div className="mt-4 flex flex-wrap gap-2.5">
            {reading.map((link) => {
              let domain = '';
              try { domain = new URL(link.url).hostname; } catch { domain = ''; }
              return (
                <a key={link.url} href={link.url} target="_blank" rel="noopener noreferrer" title={link.site} aria-label={`Read on ${link.site}`}
                  className="glass inline-flex items-center justify-center rounded-full p-1.5 transition hover:border-brand-blue/60">
                  <img src={`https://www.google.com/s2/favicons?domain=${domain}&sz=128`} alt={link.site} loading="lazy" onError={(event) => { event.currentTarget.closest('a')?.remove(); }} className="h-11 w-11 shrink-0 rounded-full object-cover" />
                </a>
              );
            })}
          </div>
        ) : <p className="mt-3 text-muted">AniList lists no official reading platform for this title yet.</p>}
        {manga.characters?.edges?.length > 0 && (
          <>
            <h2 className="mt-10 font-display text-xl font-black">Characters</h2>
            <div className="mt-4 grid grid-cols-3 gap-4 sm:grid-cols-4 lg:grid-cols-6">
              {manga.characters.edges.map(({ node }) => (
                <div key={node.id} className="text-center">
                  <img src={node.image?.large} alt="" loading="lazy" className="aspect-[3/4] w-full rounded-2xl object-cover" />
                  <p className="mt-2 truncate text-sm font-bold">{node.name?.full}</p>
                </div>
              ))}
            </div>
          </>
        )}
      </section>
      <StaffRow people={(manga.staff?.edges || []).map((e) => ({ id: e.node?.id, name: e.node?.name?.full, role: e.role, image: e.node?.image?.large }))} />
      <AnimeRow title={`Similar to ${title}`} description="Recommended by AniList fans of this title" items={(manga.recommendations?.nodes || []).map((n) => n.mediaRecommendation).filter(Boolean)} />
      <AnimeRow title="Related" description="Related manga, manhwa and novels" items={(manga.relations?.edges || []).filter((e) => e.node?.type === 'MANGA').map((e) => e.node)} />
    </main>
  );
}
