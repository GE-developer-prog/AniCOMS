import { useEffect, useState } from 'react';

function partsUntil(ms) {
  const diff = ms - Date.now();
  if (diff <= 0) return null;
  const totalMinutes = Math.floor(diff / 60000);
  return {
    days: Math.floor(totalMinutes / 1440),
    hours: Math.floor((totalMinutes % 1440) / 60),
    minutes: totalMinutes % 60,
    seconds: Math.floor((diff % 60000) / 1000),
  };
}

/**
 * Live next-episode countdown, responsive on every device.
 * Anime: AniList nextAiringEpisode { episode, airingAt } + total episodes.
 * Western/DC/Marvel: TVmaze next episode { season, number, name, airstamp }
 * + dropped/total counts when the API lists them. Nothing invented:
 * unknown totals are simply not shown.
 */
export default function EpisodeCountdown({ anime, westernNext, dropped, total }) {
  const next = anime?.nextAiringEpisode;
  const targetMs = next?.airingAt
    ? next.airingAt * 1000
    : westernNext?.airstamp
      ? new Date(westernNext.airstamp).getTime()
      : westernNext?.airdate
        ? new Date(`${westernNext.airdate}T00:00:00`).getTime()
        : null;
  const [, setTick] = useState(0);

  useEffect(() => {
    if (!targetMs) return undefined;
    const timer = setInterval(() => setTick((v) => v + 1), 1000);
    return () => clearInterval(timer);
  }, [targetMs]);

  if (!targetMs) return null;
  const parts = partsUntil(targetMs);
  const date = new Date(targetMs);
  const label = next
    ? `Episode ${next.episode}`
    : `Season ${westernNext.season} Episode ${westernNext.number}${westernNext.name ? ` “${westernNext.name}”` : ''}`;
  const totalEpisodes = total || anime?.episodes || null;
  const droppedEpisodes = dropped ?? (next ? next.episode - 1 : null);

  return (
    <section
      aria-label="Next episode countdown"
      className="ring-gradient mb-8 rounded-[24px] px-5 py-5 sm:px-6"
      data-reveal
    >
      <div className="flex items-start gap-4">
        <span className="bg-brand-gradient btn-shine grid h-12 w-12 shrink-0 place-items-center rounded-2xl text-lg text-white shadow-glow-purple">
          <i className="fa-solid fa-bell" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-display text-base font-bold sm:text-lg">
            {label} drops {parts ? 'in' : 'now'}
          </p>
          <p className="mt-1 text-sm text-muted">
            {date.toLocaleString(undefined, {
              weekday: 'short', day: 'numeric', month: 'short',
              hour: 'numeric', minute: '2-digit',
            })} · {Intl.DateTimeFormat().resolvedOptions().timeZone} (your local time, e.g. WAT/CAT converted automatically)
          </p>
          {(droppedEpisodes != null || totalEpisodes) && (
            <p className="mt-1 text-sm font-bold text-brand-blue">
              {droppedEpisodes != null ? `${droppedEpisodes} episode${droppedEpisodes === 1 ? '' : 's'} dropped` : ''}
              {droppedEpisodes != null && totalEpisodes ? ' · ' : ''}
              {totalEpisodes ? `${totalEpisodes} total episodes` : ''}
            </p>
          )}
        </div>
      </div>
      {parts && (
        <div className="mt-4 grid grid-cols-4 gap-2 sm:gap-3" role="timer" aria-label="Time until next episode">
          {[[parts.days, 'days'], [parts.hours, 'hrs'], [parts.minutes, 'min'], [parts.seconds, 'sec']].map(([value, unit]) => (
            <span key={unit} className="glass rounded-2xl px-2 py-3 text-center">
              <span className="block font-display text-xl font-bold leading-none tabular-nums sm:text-2xl">
                {String(value).padStart(2, '0')}
              </span>
              <span className="mt-1 block text-[10px] font-bold uppercase tracking-widest text-muted">{unit}</span>
            </span>
          ))}
        </div>
      )}
    </section>
  );
}
