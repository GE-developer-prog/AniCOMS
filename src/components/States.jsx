import { Link } from 'react-router-dom';
import { classNames } from '../utils/format.js';

/* Skeleton + empty + error building blocks, shared by every page. */

export function SkeletonCard({ className }) {
  return (
    <div className={classNames('w-[162px] shrink-0 sm:w-[186px] lg:w-[204px]', className)} aria-hidden="true">
      <div className="skeleton-surface aspect-[2/3] rounded-2xl" />
      <div className="skeleton-surface mt-3 h-3.5 w-4/5 rounded-full" />
      <div className="skeleton-surface mt-2 h-3 w-2/5 rounded-full" />
    </div>
  );
}

export function SkeletonRow({ title = true }) {
  return (
    <section className="mx-auto w-full max-w-[1440px] px-4 py-5 sm:px-6 lg:px-10" aria-label="Loading anime">
      {title && <div className="skeleton-surface mb-4 h-6 w-52 rounded-full" />}
      <div className="flex gap-3.5 overflow-hidden sm:gap-4">
        {Array.from({ length: 8 }).map((_, index) => (
          <SkeletonCard key={index} />
        ))}
      </div>
    </section>
  );
}

export function SkeletonGrid({ count = 12 }) {
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6" aria-label="Loading results">
      {Array.from({ length: count }).map((_, index) => (
        <SkeletonCard key={index} className="w-full sm:w-full lg:w-full" />
      ))}
    </div>
  );
}

export function HeroSkeleton() {
  return (
    <div className="relative min-h-[540px] w-full overflow-hidden sm:min-h-[600px]" aria-label="Loading featured anime">
      <div className="skeleton-surface absolute inset-0" />
      <div className="relative mx-auto flex min-h-[540px] max-w-[1440px] flex-col justify-end px-4 pb-16 sm:min-h-[600px] sm:px-6 lg:px-10">
        <div className="skeleton-surface h-4 w-36 rounded-full" />
        <div className="skeleton-surface mt-4 h-12 w-3/4 max-w-xl rounded-2xl" />
        <div className="skeleton-surface mt-4 h-4 w-2/3 max-w-lg rounded-full" />
        <div className="skeleton-surface mt-2 h-4 w-1/2 max-w-md rounded-full" />
        <div className="mt-7 flex gap-3">
          <div className="skeleton-surface h-12 w-40 rounded-full" />
          <div className="skeleton-surface h-12 w-36 rounded-full" />
        </div>
      </div>
    </div>
  );
}

export function DetailSkeleton() {
  return (
    <div className="mx-auto w-full max-w-[1440px] px-4 pb-20 pt-28 sm:px-6 lg:px-10" aria-label="Loading anime details">
      <div className="skeleton-surface h-[320px] rounded-3xl sm:h-[420px]" />
      <div className="mt-8 flex gap-6">
        <div className="skeleton-surface hidden aspect-[2/3] w-52 shrink-0 rounded-2xl sm:block" />
        <div className="flex-1">
          <div className="skeleton-surface h-10 w-2/3 rounded-xl" />
          <div className="skeleton-surface mt-4 h-4 w-full rounded-full" />
          <div className="skeleton-surface mt-2 h-4 w-5/6 rounded-full" />
          <div className="skeleton-surface mt-2 h-4 w-4/6 rounded-full" />
          <div className="mt-6 flex gap-3">
            <div className="skeleton-surface h-11 w-36 rounded-full" />
            <div className="skeleton-surface h-11 w-36 rounded-full" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function EmptyState({
  illustration = '/images/illustrations/empty-search.svg',
  title,
  message,
  actionLabel,
  actionTo,
  onAction,
}) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center px-4 py-14 text-center" data-reveal>
      <img src={illustration} alt="" className="h-40 w-auto animate-float-slow" loading="lazy" />
      <h3 className="mt-5 font-display text-xl font-bold">{title}</h3>
      {message && <p className="mt-2 text-sm leading-relaxed text-muted">{message}</p>}
      {actionLabel && actionTo && (
        <Link
          to={actionTo}
          className="bg-brand-gradient btn-shine mt-6 rounded-full px-6 py-3 text-sm font-semibold text-white shadow-glow-blue transition hover:brightness-110"
        >
          {actionLabel}
        </Link>
      )}
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="bg-brand-gradient btn-shine mt-6 rounded-full px-6 py-3 text-sm font-semibold text-white shadow-glow-blue transition hover:brightness-110"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

export function ErrorState({ title = 'Something went wrong', message, onRetry }) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center px-4 py-14 text-center">
      <img src="/images/illustrations/api-error.svg" alt="" className="h-40 w-auto" loading="lazy" />
      <h3 className="mt-5 font-display text-xl font-bold">{title}</h3>
      <p className="mt-2 text-sm leading-relaxed text-muted">
        {message || 'AniList could not be reached right now. Your saved list is safe on this device.'}
      </p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="bg-brand-gradient btn-shine mt-6 rounded-full px-6 py-3 text-sm font-semibold text-white shadow-glow-blue transition hover:brightness-110"
        >
          <i className="fa-solid fa-rotate-right mr-2" aria-hidden="true" />
          Try again
        </button>
      )}
    </div>
  );
}

export function SectionHeading({ eyebrow, title, description, action }) {
  return (
    <div className="mb-4 flex items-end justify-between gap-4" data-reveal>
      <div className="flex gap-3.5">
        <span className="bg-brand-gradient btn-shine mt-1 w-1.5 shrink-0 self-stretch rounded-full" aria-hidden="true" />
        <div>
          {eyebrow && (
            <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-brand-blue">{eyebrow}</p>
          )}
          <h2 className="mt-1 font-display text-[22px] font-bold leading-tight sm:text-[26px]">{title}</h2>
          {description && <p className="mt-1 max-w-xl text-sm text-muted">{description}</p>}
        </div>
      </div>
      {action}
    </div>
  );
}
