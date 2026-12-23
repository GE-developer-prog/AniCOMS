function FeatureRow({ icon, label, value }) {
  return (
    <li className="flex items-center justify-between gap-3 text-[13px]">
      <span className="text-muted">
        <i className={`${icon} mr-2 w-4 text-center text-brand-blue`} aria-hidden="true" />
        {label}
      </span>
      <span className="max-w-[62%] text-right font-semibold leading-snug">{value}</span>
    </li>
  );
}

export default function PlatformCard({ platform }) {
  const offline =
    platform.offlineViewing === true
      ? 'Yes, in-app'
      : platform.offlineViewing === false
        ? 'No'
        : 'Check platform';

  return (
    <article
      data-reveal
      className="group flex h-full flex-col rounded-3xl bg-card p-5 ring-1 ring-white/[0.06] transition duration-500 hover:-translate-y-1.5 hover:shadow-glow-purple hover:ring-brand-purple/50"
    >
      <div className="flex items-start gap-4">
        <img
          src={platform.logo}
          alt={`${platform.name} mark`}
          loading="lazy"
          className="h-16 w-16 shrink-0 rounded-2xl transition duration-500 group-hover:scale-105"
        />
        <div className="min-w-0">
          <h3 className="font-display text-[17px] font-bold leading-snug">{platform.name}</h3>
          <p className="mt-1 inline-flex rounded-full bg-brand-purple/15 px-2.5 py-1 text-[11px] font-bold text-violet-300">
            {platform.category}
          </p>
        </div>
        {platform.verified && (
          <span
            title="Official website verified by AniCOMS"
            className="ml-auto inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-400/10 px-2 py-1 text-[10px] font-bold text-emerald-300"
          >
            <i className="fa-solid fa-badge-check" aria-hidden="true" /> Verified
          </span>
        )}
      </div>

      <p className="mt-4 flex-1 text-sm leading-relaxed text-muted">{platform.description}</p>

      <ul className="mt-4 grid gap-2 border-t border-white/[0.06] pt-4">
        <FeatureRow icon="fa-solid fa-play" label="Streaming" value={platform.streaming ? 'Yes' : 'No'} />
        <FeatureRow icon="fa-solid fa-download" label="Official offline viewing" value={offline} />
        <FeatureRow icon="fa-solid fa-earth-africa" label="Availability" value={platform.regions} />
      </ul>

      <a
        href={platform.website}
        target="_blank"
        rel="noopener noreferrer"
        className="bg-brand-gradient btn-shine mt-5 inline-flex items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-bold text-white shadow-glow-blue transition hover:brightness-110"
        aria-label={`Visit ${platform.name} official website (opens in a new tab)`}
      >
        Visit platform
        <i className="fa-solid fa-arrow-up-right-from-square text-[11px]" aria-hidden="true" />
      </a>
    </article>
  );
}
