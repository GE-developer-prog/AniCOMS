import { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import Lenis from 'lenis';
import gsap from 'gsap';
import Navbar from './components/Navbar.jsx';
import BottomNav from './components/BottomNav.jsx';
import Footer from './components/Footer.jsx';
import FloatingAI from './components/FloatingAI.jsx';
import CommandPalette from './components/CommandPalette.jsx';
import LoadingScreen from './components/LoadingScreen.jsx';
import { TrailerProvider } from './components/TrailerModal.jsx';
import { useOnline } from './context/AppProviders.jsx';

// Route-level code splitting keeps the first load fast.
const Home = lazy(() => import('./pages/Home.jsx'));
const Explore = lazy(() => import('./pages/Explore.jsx'));
const AnimeMovies = lazy(() => import('./pages/AnimeMovies.jsx'));
const Manga = lazy(() => import('./pages/Manga.jsx'));
const MangaDetails = lazy(() => import('./pages/MangaDetails.jsx'));
const AnimeDetails = lazy(() => import('./pages/AnimeDetails.jsx'));
const Recommendations = lazy(() => import('./pages/Recommendations.jsx'));
const Trailers = lazy(() => import('./pages/Trailers.jsx'));
const MyList = lazy(() => import('./pages/MyList.jsx'));
const Platforms = lazy(() => import('./pages/Platforms.jsx'));
const News = lazy(() => import('./pages/News.jsx'));
const Western = lazy(() => import('./pages/Western.jsx'));
const Cast = lazy(() => import('./pages/Cast.jsx'));
const TopRated = lazy(() => import('./pages/TopRated.jsx'));
const WesternDetails = lazy(() => import('./pages/WesternDetails.jsx'));
const WesternMovieDetails = lazy(() => import('./pages/WesternMovieDetails.jsx'));
const NotFound = lazy(() => import('./pages/NotFound.jsx'));

function PageFallback() {
  return (
    <main className="mx-auto w-full max-w-[1440px] px-4 pb-20 pt-32 sm:px-6 lg:px-10" aria-label="Loading page">
      <div className="skeleton-surface h-9 w-64 rounded-full" />
      <div className="skeleton-surface mt-4 h-4 w-96 max-w-full rounded-full" />
      <div className="mt-10 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6">
        {Array.from({ length: 12 }).map((_, i) => (
          <div key={i}>
            <div className="skeleton-surface aspect-[2/3] rounded-2xl" />
            <div className="skeleton-surface mt-3 h-3.5 w-4/5 rounded-full" />
          </div>
        ))}
      </div>
    </main>
  );
}

function OfflineBanner() {
  const { isOnline } = useOnline();
  if (isOnline) return null;
  return (
    <div
      role="alert"
      className="fixed inset-x-0 top-[68px] z-[95] animate-fade-in bg-rose-600/95 px-4 py-2 text-center text-[13px] font-semibold text-white backdrop-blur"
    >
      <i className="fa-solid fa-wifi mr-2" aria-hidden="true" />
      You are offline — AniCOMS is running on your saved list and cached pages. Live data returns
      automatically when you reconnect.
    </div>
  );
}

export default function App() {
  const location = useLocation();
  const [showIntro, setShowIntro] = useState(
    () => !sessionStorage.getItem('anicoms-intro-seen'),
  );
  // Downloaded app (PWA standalone) = no website footer, app feel only.
  const [standalone, setStandalone] = useState(
    () =>
      window.matchMedia?.('(display-mode: standalone)').matches ||
      window.navigator.standalone === true,
  );

  useEffect(() => {
    const query = window.matchMedia('(display-mode: standalone)');
    const onChange = (event) => setStandalone(event.matches || window.navigator.standalone === true);
    query.addEventListener?.('change', onChange);
    return () => query.removeEventListener?.('change', onChange);
  }, []);

  const finishIntro = useCallback(() => {
    sessionStorage.setItem('anicoms-intro-seen', '1');
    setShowIntro(false);
  }, []);

  // Lenis smooth scrolling only — no scroll-triggered animation.
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const lenis = new Lenis({ duration: 1.15, smoothWheel: true });
    const tick = (time) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
    };
  }, []);

  // New page = top of page + a light transition.
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    const tween = gsap.fromTo(
      '#page-root',
      { opacity: 0, y: 14 },
      { opacity: 1, y: 0, duration: 0.45, ease: 'power2.out', clearProps: 'transform' },
    );
    return () => tween.kill();
  }, [location.pathname]);

  return (
    <TrailerProvider>
      {showIntro && <LoadingScreen onDone={finishIntro} />}
      <Navbar />
      <OfflineBanner />
      <div id="page-root">
        <Suspense fallback={<PageFallback />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/explore" element={<Explore />} />
            <Route path="/movies" element={<AnimeMovies />} />
            <Route path="/manga" element={<Manga />} />
            <Route path="/manga/:id" element={<MangaDetails />} />
            <Route path="/anime/:id" element={<AnimeDetails />} />
            <Route path="/recommendations" element={<Recommendations />} />
            <Route path="/trailers" element={<Trailers />} />
            <Route path="/my-list" element={<MyList />} />
            <Route path="/platforms" element={<Platforms />} />
            <Route path="/news" element={<News />} />
            <Route path="/western" element={<Western />} />
            <Route path="/western/movie/:movieId" element={<WesternMovieDetails />} />
            <Route path="/western/:id" element={<WesternDetails />} />
            <Route path="/cast" element={<Cast />} />
            <Route path="/top-rated" element={<TopRated />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </div>
      {!standalone && <Footer />}
      <FloatingAI />
      <CommandPalette />
    </TrailerProvider>
  );
}
