import { useEffect, useState } from 'react';

function partsUntil(airingAt) {
  const diff = airingAt * 1000 - Date.now();
  if (diff <= 0) return null;
  const totalMinutes = Math.floor(diff / 60000);
  return {
    days: Math.floor(totalMinutes / 1440),
    hours: Math.floor((totalMinutes % 1440) / 60),
    minutes: totalMinutes % 60,
    seconds: Math.floor((diff % 60000) / 1000),
  };
}

/** Live countdown to the next episode (AniList nextAiringEpisode). */
export default function EpisodeCountdown({ anime }) {
  const next = anime?.nextAiringEpisode;
  const [, setTick] = useState(0);

  useEffect(() => {
    if (!next?.airingAt) return undefined;
    const timer = setInterval(() => setTick((value) => value + 1), 1000);
    return () => clearInterval(timer);
  }, [next?.airingAt]);

  if (!next?.airingAt) return null;
  const parts = partsUntil(next.airingAt);
  const date = new Date(next.airingAt * 1000);

  return (
    <section
      aria-label="Next episode countdown"
      className="ring-gradient mb-8 flex flex-wrap items-center gap-4 rounded-[24px] px-5 py-4 sm:px-6"
      data-reveal
    >
      <span className="bg-brand-gradient btn-shine grid h-12 w-12 shrink-0 place-items-center rounded-2xl text-lg text-white shadow-glow-purple">
        <i className="fa-solid fa-bell" aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-display text-base font-bold">
          Episode {next.episode} drops {parts ? 'in' : 'now'}
        </p>
        <p className="text-sm text-muted">
          {date.toLocaleString(undefined, {
            weekday: 'short',
            day: 'numeric',
            month: 'short',
            hour: 'numeric',
            minute: '2-digit',
          })}{' '}
          · your local time
        </p>
      </div>
      {parts && (
        <div className="flex gap-2" role="timer" aria-label="Time until next episode">
          {[
            [parts.days, 'days'],
            [parts.hours, 'hrs'],
            [parts.minutes, 'min'],
            [parts.seconds, 'sec'],
          ].map(([value, label]) => (
            <span
              key={label}
              className="glass min-w-[52px] rounded-2xl px-2 py-2 text-center"
            >
              <span className="block font-display text-lg font-bold leading-none tabular-nums">
                {String(value).padStart(2, '0')}
              </span>
              <span className="mt-1 block text-[10px] font-bold uppercase tracking-widest text-muted">
                {label}
              </span>
            </span>
          ))}
        </div>
      )}
    </section>
  );
}
