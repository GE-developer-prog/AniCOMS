import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { LogoMark } from './Logo.jsx';

const MESSAGES = [
  'INITIALIZING ANICOMS',
  'DISCOVERING YOUR NEXT ANIME',
  'PREPARING YOUR EXPERIENCE',
  'LOADING ANIME COLLECTION',
];

/**
 * Branded intro shown once per session. Progress reflects real readiness
 * checkpoints (app mounted, fonts ready, first frame painted) — it never
 * waits on the AniList API, so a slow network cannot trap the visitor here.
 */
export default function LoadingScreen({ onDone }) {
  const [progress, setProgress] = useState(8);
  const [leaving, setLeaving] = useState(false);
  const rootRef = useRef(null);
  const message = MESSAGES[Math.min(MESSAGES.length - 1, Math.floor(progress / 28))];

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let cancelled = false;
    const checkpoints = { mounted: true, fonts: false, painted: false };

    const update = () => {
      if (cancelled) return;
      const done = Object.values(checkpoints).filter(Boolean).length;
      setProgress(Math.round(8 + (done / 3) * 92));
      if (done === 3) {
        setTimeout(() => {
          if (cancelled) return;
          setLeaving(true);
          setTimeout(() => !cancelled && onDone(), reduced ? 60 : 520);
        }, reduced ? 60 : 380);
      }
    };

    document.fonts?.ready.then(() => {
      checkpoints.fonts = true;
      update();
    }).catch(() => {
      checkpoints.fonts = true;
      update();
    });
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        checkpoints.painted = true;
        update();
      }),
    );
    // Safety net: the intro must never block the app.
    const failsafe = setTimeout(() => {
      checkpoints.fonts = true;
      checkpoints.painted = true;
      update();
    }, 2600);
    update();

    let ctx;
    if (!reduced && rootRef.current) {
      ctx = gsap.context(() => {
        gsap.fromTo('.loader-orb', { scale: 0.6, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.9, ease: 'back.out(1.6)' });
        gsap.fromTo('.loader-word span', { y: 22, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, stagger: 0.055, delay: 0.35, ease: 'power3.out' });
        gsap.fromTo('.loader-ring', { scale: 0.7, opacity: 0 }, { scale: 1.25, opacity: 0, duration: 1.8, repeat: -1, ease: 'power1.out' });
        gsap.to('.loader-particle', {
          y: -26, opacity: 0, duration: 2.2, repeat: -1, stagger: { each: 0.16, from: 'random' }, ease: 'power1.out',
        });
      }, rootRef);
    }
    return () => {
      cancelled = true;
      clearTimeout(failsafe);
      ctx?.revert();
    };
  }, [onDone]);

  return (
    <div
      ref={rootRef}
      role="status"
      aria-label="Loading AniCOMS"
      className={`fixed inset-0 z-[200] grid place-items-center bg-ink transition-opacity duration-500 ${
        leaving ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
    >
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(560px_340px_at_50%_42%,rgb(109_40_217/0.32),transparent_68%),radial-gradient(420px_260px_at_38%_30%,rgb(0_171_240/0.22),transparent_65%)]" />
      {Array.from({ length: 14 }).map((_, i) => (
        <span
          key={i}
          className="loader-particle absolute h-1 w-1 rounded-full bg-brand-blue/80"
          style={{
            left: `${18 + ((i * 53) % 64)}%`,
            top: `${58 + ((i * 29) % 22)}%`,
            boxShadow: '0 0 10px rgb(0 171 240 / 0.9)',
          }}
        />
      ))}

      <div className="relative flex flex-col items-center px-6 text-center">
        <div className="relative grid place-items-center">
          <span className="loader-ring absolute h-36 w-36 rounded-full border border-brand-blue/50" />
          <span className="absolute h-36 w-36 animate-spin-slow rounded-full border border-dashed border-brand-purple/40" />
          <span className="loader-orb relative grid h-28 w-28 place-items-center rounded-[28px] bg-ink-2/80 shadow-glow-purple ring-1 ring-white/10 backdrop-blur">
            <LogoMark className="h-[74px] w-[74px]" />
          </span>
        </div>

        <h1 className="loader-word mt-7 flex font-logo text-[30px] font-extrabold tracking-[0.18em] sm:text-4xl" aria-label="AniCOMS">
          {'ANI'.split('').map((letter, i) => (
            <span key={i} className="inline-block">{letter}</span>
          ))}
          {'COMS'.split('').map((letter, i) => (
            <span key={i} className="text-gradient inline-block">{letter}</span>
          ))}
        </h1>
        <p className="mt-2 text-[10px] font-bold tracking-[0.42em] text-muted">DISCOVER YOUR ANIME</p>

        <div className="mt-9 w-64 max-w-[78vw]">
          <div className="h-1 overflow-hidden rounded-full bg-white/10">
            <div
              className="bg-brand-gradient btn-shine h-full rounded-full shadow-glow-blue transition-[width] duration-500 ease-out"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="mt-3 flex items-center justify-between text-[11px] font-semibold tracking-[0.18em] text-muted">
            <span>{message}</span>
            <span className="text-brand-blue">{progress}%</span>
          </div>
        </div>
      </div>
    </div>
  );
}
