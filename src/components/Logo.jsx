import { Link } from 'react-router-dom';
import { classNames } from '../utils/format.js';

/**
 * AniCOMS "AC" logo — animated.
 * A = brand blue #00ABF0 (sharp blade with a play-button core)
 * C = brand purple #8B5CF6 (orbit arc wrapping the A)
 * The orbit ring slowly rotates and the mark gently floats/glows;
 * hovering the logo speeds the ring up. Reduced-motion is respected
 * by the global CSS rule.
 */
export function LogoMark({ className = 'h-10 w-10' }) {
  return (
    <svg
      viewBox="0 0 64 64"
      className={classNames('logo-mark', className)}
      role="img"
      aria-label="AniCOMS AC logo"
    >
      <defs>
        <linearGradient id="anicoms-orbit" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#00ABF0" />
          <stop offset="1" stopColor="#8B5CF6" />
        </linearGradient>
      </defs>

      {/* Rotating orbit ring */}
      <g className="logo-orbit">
        <ellipse
          cx="32"
          cy="32"
          rx="29.5"
          ry="11.5"
          fill="none"
          stroke="url(#anicoms-orbit)"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeDasharray="118 64"
          transform="rotate(-18 32 32)"
          opacity="0.85"
        />
        <circle cx="59" cy="23" r="2.6" fill="#00ABF0" />
      </g>

      {/* A — blue */}
      <path
        d="M25 7 L41.5 57 L32.8 57 L29.6 45.5 L19.4 45.5 L16.2 57 L7.5 57 Z"
        fill="#00ABF0"
      />
      <path d="M24.5 24 L28 37.5 L21 37.5 Z" fill="#09090F" />
      <path d="M23.2 28.6 L27 31.8 L23.2 35 Z" fill="#FFFFFF" />

      {/* C — purple arc wrapping the A */}
      <path
        d="M55.5 19.5 A18.5 18.5 0 1 0 55.5 44.5"
        fill="none"
        stroke="#8B5CF6"
        strokeWidth="8.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export default function Logo({ compact = false, className }) {
  return (
    <Link
      to="/"
      className={classNames('group flex shrink-0 items-center gap-2.5', className)}
      aria-label="AniCOMS home"
    >
      <span className="relative grid place-items-center">
        <LogoMark className="logo-float h-8 w-8 shrink-0 transition min-[400px]:h-10 min-[400px]:w-10 duration-500 group-hover:scale-110" />
        <span className="absolute inset-0 -z-10 animate-pulse rounded-full bg-brand-purple/30 blur-xl transition group-hover:bg-brand-blue/45" />
      </span>
      {!compact && (
        <span className="leading-none">
          <span className="font-logo text-base font-extrabold tracking-[0.1em] text-white min-[400px]:text-lg min-[400px]:tracking-[0.14em]">
            <span className="text-brand-blue">A</span>NI
            <span className="text-brand-purple">C</span>OMS
          </span>
          <span className="mt-1 hidden text-[9px] font-semibold tracking-[0.32em] text-muted min-[400px]:block">
            DISCOVER YOUR ANIME
          </span>
        </span>
      )}
    </Link>
  );
}
