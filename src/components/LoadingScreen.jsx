import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { LogoMark } from './Logo.jsx';

/** Branded intro: large animated logo centred on dark background.
 * No progress bar. Never waits on APIs, so slow network cannot trap visitor. */
export default function LoadingScreen({ onDone }) {
  const [leaving, setLeaving] = useState(false);
  const rootRef = useRef(null);

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let cancelled = false;
    const finish = () => {
      if (cancelled) return;
      setLeaving(true);
      setTimeout(() => !cancelled && onDone(), reduced ? 60 : 520);
    };
    const timer = setTimeout(finish, reduced ? 300 : 1600);
    let ctx;
    if (!reduced && rootRef.current) {
      ctx = gsap.context(() => {
        gsap.fromTo('.loader-orb', { scale: 0.7, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.9, ease: 'back.out(1.6)' });
        gsap.fromTo('.loader-word span', { y: 26, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, stagger: 0.055, delay: 0.35, ease: 'power3.out' });
        gsap.fromTo('.loader-ring', { scale: 0.75, opacity: 0.7 }, { scale: 1.3, opacity: 0, duration: 1.8, repeat: -1, ease: 'power1.out' });
        gsap.to('.loader-orb', { y: -10, duration: 1.6, repeat: -1, yoyo: true, ease: 'sine.inOut' });
      }, rootRef);
    }
    return () => { cancelled = true; clearTimeout(timer); ctx?.revert(); };
  }, [onDone]);

  return (
    <div ref={rootRef} role="status" aria-label="Loading AniCOMS"
      className={`fixed inset-0 z-[200] grid place-items-center bg-[#09090F] transition-opacity duration-500 ${leaving ? 'pointer-events-none opacity-0' : 'opacity-100'}`}>
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(560px_340px_at_50%_42%,rgb(109_40_217/0.32),transparent_68%),radial-gradient(420px_260px_at_38%_30%,rgb(0_171_240/0.22),transparent_65%)]" />
      <div className="relative flex flex-col items-center px-6 text-center">
        <div className="relative grid place-items-center">
          <span className="loader-ring absolute h-[46vmin] w-[46vmin] max-h-72 max-w-72 rounded-full border border-brand-blue/50" />
          <span className="absolute h-[46vmin] w-[46vmin] max-h-72 max-w-72 animate-spin-slow rounded-full border border-dashed border-brand-purple/40" />
          <span className="loader-orb relative grid place-items-center">
            <LogoMark className="h-[44vmin] w-[44vmin] max-h-72 max-w-72" />
          </span>
        </div>
        <h1 className="loader-word mt-8 flex font-logo text-[11vmin] font-extrabold tracking-[0.14em] text-white sm:text-6xl" aria-label="AniCOMS">
          {'ANI'.split('').map((letter, i) => <span key={i} className="inline-block">{letter}</span>)}
          {'COMS'.split('').map((letter, i) => <span key={i} className="text-gradient inline-block">{letter}</span>)}
        </h1>
      </div>
    </div>
  );
}
