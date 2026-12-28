import { useCallback, useEffect, useState } from 'react';
import AnimeRow from '../components/AnimeRow.jsx';
import HeroSection from '../components/HeroSection.jsx';
import { fetchMangaSections, fetchNovelSections } from '../services/anilist.js';
import useAutoRefresh from '../hooks/useAutoRefresh.js';
import { useReveal } from '../hooks/useReveal.js';

const ROWS = [
  ['trending', 'Trending Manga', 'On fire right now on AniList', true],
  ['popular', 'Popular Manga', 'Most read of all time', true],
  ['popularWithFans', 'Popular with Fans', 'Most favourited by fans on AniList', true],
  ['airingNow', 'Airing Now — Manga', 'Currently releasing chapters this season'],
  ['recent', 'Recently Released Manga', 'Released this year, exactly as AniList lists them'],
  ['comingSoon', 'Coming Soon Manga', 'Announced manga on the way — not yet released'],
];

export default function Manga() {
  const [sections, setSections] = useState(null);
  const [novels, setNovels] = useState(null);
  useReveal([sections]);
  const load = useCallback(() => {
    fetchMangaSections().then(setSections).catch(() => setSections((prev) => prev || {}));
    fetchNovelSections().then(setNovels).catch(() => {});
  }, []);
  useEffect(load, [load]);
  useAutoRefresh(load);
  return (
    <main>
      <HeroSection items={sections?.trending} />
      <div className="mx-auto w-full max-w-[1440px] px-4 pt-10 sm:px-6 lg:px-10">
        <h1 className="font-display text-3xl font-black sm:text-4xl">Manga, Comics & Novels</h1>
        <p className="mt-2 max-w-2xl text-muted">
          Trending, popular, coming soon and currently releasing manga from AniList.
          Western comics have no free no-key API AniCOMS can consume accurately yet, so comics
          are not faked here — manga data updates itself from AniList.
        </p>
      </div>
      {ROWS.map(([key, title, description, ranked]) => (
        <AnimeRow key={key} title={title} description={description} items={sections?.[key]} ranked={ranked} />
      ))}
      {novels?.trending?.length > 0 && <HeroSection items={novels.trending} />}
      {novels && [['trending','Trending Novels',true],['popular','Popular Novels',true],['popularWithFans','Popular with Fans — Novels',true],['airingNow','Airing Now — Novels'],['recent','Recently Released Novels'],['comingSoon','Coming Soon Novels']].map(([key,title,ranked]) => (
        <AnimeRow key={key} title={title} description="Light novels live from AniList" items={novels[key]} ranked={ranked} />
      ))}
    </main>
  );
}
