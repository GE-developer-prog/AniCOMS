import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { PosterArt } from '../components/AnimeCard.jsx';
import { EmptyState, ErrorState, SectionHeading } from '../components/States.jsx';
import { fetchRecommendationPool } from '../services/anilist.js';
import { fetchWesternSections } from '../services/tvmaze.js';
import WesternCard from '../components/WesternCard.jsx';
import { fallbackAnime } from '../data/fallbackAnime.js';
import { QUIZ_QUESTIONS, scoreRecommendations } from '../utils/recommendation.js';
import { useOnline, useToast, useWatchlist } from '../context/AppProviders.jsx';
import { animeTitle, classNames, scoreLabel } from '../utils/format.js';

function CompatibilityRing({ value }) {
  const radius = 26;
  const circumference = 2 * Math.PI * radius;
  return (
    <span className="relative grid h-16 w-16 shrink-0 place-items-center" aria-label={`${value}% compatibility`}>
      <svg viewBox="0 0 64 64" className="h-16 w-16 -rotate-90">
        <circle cx="32" cy="32" r={radius} fill="none" stroke="rgb(255 255 255 / 0.1)" strokeWidth="5" />
        <circle
          cx="32" cy="32" r={radius} fill="none" stroke="url(#compat-gradient)" strokeWidth="5"
          strokeLinecap="round" strokeDasharray={circumference}
          strokeDashoffset={circumference - (value / 100) * circumference}
          className="transition-all duration-1000"
        />
        <defs>
          <linearGradient id="compat-gradient" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#00ABF0" />
            <stop offset="1" stopColor="#8B5CF6" />
          </linearGradient>
        </defs>
      </svg>
      <span className="absolute font-display text-sm font-extrabold">{value}%</span>
    </span>
  );
}

export default function Recommendations() {
  const { quizPreferences, setQuizPreferences, isSaved, toggle } = useWatchlist();
  const { isOnline } = useOnline();
  const toast = useToast();

  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState(() => quizPreferences || {});
  const [phase, setPhase] = useState('quiz'); // quiz | scoring | results | error
  const [results, setResults] = useState([]);
  const [westernPicks, setWesternPicks] = useState([]);
  const [offlinePool, setOfflinePool] = useState(false);

  const question = QUIZ_QUESTIONS[step];
  const selected = answers[question.id];
  const canContinue =
    question.type === 'multi' ? (selected?.length || 0) > 0 : Boolean(selected);
  const progress = ((step + (canContinue ? 1 : 0)) / QUIZ_QUESTIONS.length) * 100;

  useEffect(() => {
    if (phase !== 'quiz') return;
    const tween = gsap.fromTo(
      '.quiz-panel',
      { x: 34, opacity: 0 },
      { x: 0, opacity: 1, duration: 0.5, ease: 'power3.out' },
    );
    return () => tween.kill();
  }, [step, phase]);

  const choose = (value) => {
    setAnswers((current) => {
      if (question.type === 'single') return { ...current, [question.id]: value };
      const list = current[question.id] || [];
      if (list.includes(value)) {
        return { ...current, [question.id]: list.filter((item) => item !== value) };
      }
      if (list.length >= question.max) {
        toast.info('That is the limit', `Pick up to ${question.max} for this question.`);
        return current;
      }
      return { ...current, [question.id]: [...list, value] };
    });
  };

  const finish = async (finalAnswers) => {
    setPhase('scoring');
    setQuizPreferences(finalAnswers);
    try {
      const pool = await fetchRecommendationPool();
      setResults(scoreRecommendations(pool, finalAnswers).slice(0, 12));
      setOfflinePool(false);
      setPhase('results');
      toast.success('Your matches are ready', 'Scored against live AniList data.');
    } catch (error) {
      // Offline: score the built-in catalogue instead of failing the quiz.
      setResults(scoreRecommendations(fallbackAnime, finalAnswers).slice(0, 12));
      setOfflinePool(true);
      setPhase('results');
      toast.warning(
        error.offline ? 'You are offline' : 'Live data unavailable',
        'Matches were scored from the offline preview catalogue.',
      );
    }
    try {
      const western = await fetchWesternSections();
      const wanted = (finalAnswers.genres || []).map((g) => g.toLowerCase());
      const pool = [...(western.trending || []), ...(western.topRated || []), ...(western.movies || [])];
      const seen = new Set();
      const scored = pool
        .filter((show) => !seen.has(show.id) && seen.add(show.id))
        .map((show) => ({
          show,
          score:
            (show.genres || []).filter((g) => wanted.includes(g.toLowerCase())).length * 10 +
            (show.rating || 0) +
            (finalAnswers.experience === 'newbie' ? (show.weight || 0) / 10 : 0) +
            ((finalAnswers.experience === 'veteran' || finalAnswers.experience === 'otaku') &&
            (show.rating || 0) >= 8 && (show.weight || 0) < 70 ? 8 : 0),
        }))
        .sort((a, b) => b.score - a.score)
        .slice(0, 10)
        .map((entry) => entry.show);
      setWesternPicks(scored);
    } catch {
      setWesternPicks([]);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const next = () => {
    if (!canContinue) return;
    if (step < QUIZ_QUESTIONS.length - 1) setStep(step + 1);
    else finish(answers);
  };

  const copyRecommendations = async () => {
    const lines = ['AniCOMS recommendation:', '', 'Anime:'];
    results.forEach(({ anime, compatibility }, index) => {
      lines.push(
        `${index + 1}. ${animeTitle(anime)}${anime.seasonYear ? ` (${anime.seasonYear})` : ''} — ${compatibility}% match`,
      );
    });
    if (westernPicks.length) {
      lines.push('', 'Western animation (DC, Marvel & more):');
      westernPicks.forEach((show, index) => {
        lines.push(`${index + 1}. ${show.title}${show.year ? ` (${show.year})` : ''}`);
      });
    }
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      toast.success('Recommendation copied', 'Paste it anywhere to share your AniCOMS picks.');
    } catch {
      toast.error('Copy failed', 'Your browser blocked clipboard access.');
    }
  };

  const retake = () => {
    setAnswers({});
    setStep(0);
    setResults([]);
    setPhase('quiz');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const answerSummary = useMemo(() => {
    const parts = [];
    if (answers.genres?.length) parts.push(answers.genres.join(', '));
    if (answers.themes?.length) parts.push(answers.themes.join(', '));
    return parts.join(' · ');
  }, [answers]);

  return (
    <main className="bg-grid-glow mx-auto w-full max-w-[1440px] px-4 pb-16 pt-28 sm:px-6 lg:px-10">
      <SectionHeading
        eyebrow="Personalised"
        title="Recommendations"
        description="Five questions, then a JavaScript scoring algorithm matches real anime to your taste — genres, themes, length, mood and what matters most to you."
      />

      {phase === 'quiz' && (
        <section className="mx-auto max-w-3xl" aria-label="Recommendation quiz">
          <div className="glass rounded-[28px] p-5 sm:p-8">
            <div className="flex items-center justify-between text-xs font-bold uppercase tracking-[0.2em] text-muted">
              <span>
                Question {step + 1} of {QUIZ_QUESTIONS.length}
              </span>
              <span className="text-brand-blue">{Math.round(progress)}%</span>
            </div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10" role="progressbar" aria-valuenow={Math.round(progress)} aria-valuemin="0" aria-valuemax="100">
              <div
                className="bg-brand-gradient btn-shine h-full rounded-full shadow-glow-blue transition-all duration-500"
                style={{ width: `${progress}%` }}
              />
            </div>

            <div className="quiz-panel" key={question.id}>
              <h2 className="mt-7 font-display text-2xl font-bold sm:text-[28px]">{question.title}</h2>
              <p className="mt-1.5 text-sm text-muted">{question.subtitle}</p>

              <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {question.options.map((option) => {
                  const active =
                    question.type === 'multi'
                      ? (selected || []).includes(option.value)
                      : selected === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      aria-pressed={active}
                      onClick={() => choose(option.value)}
                      className={classNames(
                        'group rounded-2xl p-4 text-left ring-1 transition duration-300 hover:-translate-y-0.5',
                        active
                          ? 'bg-brand-gradient btn-shine text-white shadow-glow-purple ring-transparent'
                          : 'bg-white/[0.04] ring-white/[0.08] hover:bg-white/[0.08] hover:ring-brand-blue/50',
                      )}
                    >
                      <span className="flex items-center justify-between">
                        <i className={classNames(option.icon, 'text-lg', active ? 'text-white' : 'text-brand-blue')} aria-hidden="true" />
                        {active && <i className="fa-solid fa-circle-check" aria-hidden="true" />}
                      </span>
                      <span className="mt-3 block font-display text-[15px] font-bold leading-snug">
                        {option.label}
                      </span>
                      {option.hint && (
                        <span className={classNames('mt-0.5 block text-xs', active ? 'text-white/85' : 'text-muted')}>
                          {option.hint}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-8 flex items-center justify-between gap-3">
              <button
                type="button"
                disabled={step === 0}
                onClick={() => setStep(step - 1)}
                className="rounded-full border border-white/15 px-5 py-3 text-sm font-bold transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-35"
              >
                <i className="fa-solid fa-arrow-left mr-2 text-[11px]" aria-hidden="true" />
                Previous
              </button>
              <button
                type="button"
                disabled={!canContinue}
                onClick={next}
                className="bg-brand-gradient btn-shine rounded-full px-7 py-3 text-sm font-bold text-white shadow-glow-blue transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {step === QUIZ_QUESTIONS.length - 1 ? (
                  <>
                    <i className="fa-solid fa-wand-magic-sparkles mr-2" aria-hidden="true" />
                    Show my matches
                  </>
                ) : (
                  <>
                    Next
                    <i className="fa-solid fa-arrow-right ml-2 text-[11px]" aria-hidden="true" />
                  </>
                )}
              </button>
            </div>
          </div>

          <p className="mt-5 text-center text-xs leading-relaxed text-muted">
            <i className="fa-solid fa-lock mr-1.5 text-brand-blue" aria-hidden="true" />
            Your answers are saved only in this browser so Home can personalise your rows.
            {quizPreferences && ' We pre-filled your last answers — change anything and run it again.'}
          </p>
        </section>
      )}

      {phase === 'scoring' && (
        <section className="mx-auto max-w-md py-16 text-center" aria-label="Scoring your matches">
          <img
            src="/images/illustrations/no-recommendations.svg"
            alt=""
            className="mx-auto h-44 animate-float-slow"
          />
          <h2 className="mt-6 font-display text-2xl font-bold">
            Scoring anime against your taste<span className="text-gradient">…</span>
          </h2>
          <p className="mt-2 text-sm text-muted">
            Comparing genres, themes, length, mood and priorities across the catalogue.
          </p>
          <div className="mx-auto mt-7 h-1.5 w-64 overflow-hidden rounded-full bg-white/10">
            <div className="skeleton-surface h-full w-full rounded-full" />
          </div>
        </section>
      )}

      {phase === 'results' && (
        <section aria-label="Your recommendations">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-bold sm:text-3xl">
                Your top matches <span className="text-gradient">are ready</span>
              </h2>
              <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-muted">
                {answerSummary && <>Based on: {answerSummary}. </>}
                Percentages are an algorithmic compatibility score from your answers — not an AI
                prediction.
                {offlinePool && ' Scored from the offline preview catalogue.'}
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              {results.length > 0 && (
                <button
                  type="button"
                  onClick={copyRecommendations}
                  className="glass rounded-full px-5 py-3 text-sm font-bold transition hover:border-brand-blue/60 hover:text-brand-blue"
                >
                  <i className="fa-solid fa-copy mr-2" aria-hidden="true" />
                  Copy recommendation
                </button>
              )}
              <button
                type="button"
                onClick={retake}
                className="glass rounded-full px-5 py-3 text-sm font-bold transition hover:border-brand-purple/60 hover:text-brand-purple"
              >
                <i className="fa-solid fa-rotate-right mr-2" aria-hidden="true" />
                Retake quiz
              </button>
            </div>
          </div>

          {!results.length ? (
            <EmptyState
              illustration="/images/illustrations/no-recommendations.svg"
              title="No matches this time"
              message="The catalogue could not be scored right now. Retake the quiz or explore manually."
              actionLabel="Retake quiz"
              onAction={retake}
            />
          ) : (
            <>
              {/* Top match spotlight */}
              <article className="ring-gradient relative mt-8 overflow-hidden rounded-[28px]">
                {results[0].anime.bannerImage && (
                  <img
                    src={results[0].anime.bannerImage}
                    alt=""
                    loading="lazy"
                    className="absolute inset-0 h-full w-full object-cover object-[center_20%] opacity-45"
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-r from-ink via-ink/80 to-ink/30" />
                <div className="relative flex flex-col gap-6 p-6 sm:flex-row sm:items-center sm:p-8">
                  <Link
                    to={`/anime/${results[0].anime.id}`}
                    className="w-32 shrink-0 overflow-hidden rounded-2xl shadow-card ring-1 ring-white/20 sm:w-40"
                  >
                    <span className="block aspect-[2/3]">
                      <PosterArt anime={results[0].anime} />
                    </span>
                  </Link>
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-brand-blue">
                      <i className="fa-solid fa-crown mr-1.5 text-amber-300" aria-hidden="true" />
                      Your #1 match
                    </p>
                    <h3 className="mt-2 font-display text-2xl font-bold leading-tight sm:text-3xl">
                      {animeTitle(results[0].anime)}
                    </h3>
                    <ul className="mt-3 grid gap-1.5 text-sm text-zinc-200">
                      {results[0].reasons.map((reason) => (
                        <li key={reason}>
                          <i className="fa-solid fa-check mr-2 text-emerald-400" aria-hidden="true" />
                          {reason}
                        </li>
                      ))}
                    </ul>
                    <div className="mt-5 flex flex-wrap gap-3">
                      <Link
                        to={`/anime/${results[0].anime.id}`}
                        className="bg-brand-gradient btn-shine rounded-full px-5 py-2.5 text-sm font-bold text-white shadow-glow-blue transition hover:brightness-110"
                      >
                        View details
                      </Link>
                      <button
                        type="button"
                        onClick={() => toggle(results[0].anime)}
                        className="glass rounded-full px-5 py-2.5 text-sm font-bold transition hover:bg-white/15"
                      >
                        <i className={isSaved(results[0].anime.id) ? 'fa-solid fa-bookmark mr-2 text-brand-blue' : 'fa-regular fa-bookmark mr-2'} aria-hidden="true" />
                        {isSaved(results[0].anime.id) ? 'Saved to My List' : 'Save to My List'}
                      </button>
                    </div>
                  </div>
                  <CompatibilityRing value={results[0].compatibility} />
                </div>
              </article>

              {/* Remaining matches */}
              <div className="mt-10 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                {results.slice(1).map(({ anime, compatibility, reasons }) => (
                  <article
                    key={anime.id}
                    className="flex gap-4 rounded-3xl bg-card p-4 ring-1 ring-white/[0.06] transition duration-500 hover:-translate-y-1 hover:shadow-glow-purple hover:ring-brand-purple/50"
                  >
                    <Link to={`/anime/${anime.id}`} className="w-24 shrink-0 overflow-hidden rounded-2xl">
                      <span className="block aspect-[2/3]">
                        <PosterArt anime={anime} />
                      </span>
                    </Link>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <Link to={`/anime/${anime.id}`} className="min-w-0">
                          <h3 className="line-clamp-2 font-display text-[15px] font-bold leading-snug hover:text-brand-blue">
                            {animeTitle(anime)}
                          </h3>
                        </Link>
                        <span className="bg-brand-gradient btn-shine shrink-0 rounded-full px-2.5 py-1 text-[11px] font-extrabold text-white">
                          {compatibility}%
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-muted">
                        {[anime.seasonYear, scoreLabel(anime.averageScore) && `★ ${scoreLabel(anime.averageScore)}`, anime.genres?.slice(0, 2).join(' · ')]
                          .filter(Boolean)
                          .join(' · ')}
                      </p>
                      <ul className="mt-2.5 grid gap-1 text-[12.5px] leading-snug text-zinc-300">
                        {reasons.slice(0, 2).map((reason) => (
                          <li key={reason}>
                            <i className="fa-solid fa-check mr-1.5 text-[10px] text-emerald-400" aria-hidden="true" />
                            {reason}
                          </li>
                        ))}
                      </ul>
                      <button
                        type="button"
                        onClick={() => toggle(anime)}
                        className="mt-3 text-xs font-bold text-brand-blue transition hover:text-white"
                      >
                        <i className={isSaved(anime.id) ? 'fa-solid fa-bookmark mr-1.5' : 'fa-regular fa-bookmark mr-1.5'} aria-hidden="true" />
                        {isSaved(anime.id) ? 'Saved — tap to remove' : 'Save to My List'}
                      </button>
                    </div>
                  </article>
                ))}
              </div>

              {westernPicks.length > 0 && (
                <section className="mt-14" aria-label="Western animation picks for you">
                  <h3 className="font-display text-2xl font-bold">
                    Western animation <span className="text-gradient">picks for you</span>
                  </h3>
                  <p className="mt-1.5 text-sm text-muted">
                    DC, Marvel and western hits matched to your quiz genres and TVmaze ratings.
                  </p>
                  <div className="scrollbar-none -mx-4 mt-6 flex gap-4 overflow-x-auto px-4 pb-2 sm:-mx-6 sm:px-6 lg:-mx-10 lg:px-10">
                    {westernPicks.map((show, index) => (
                      <div key={show.id} className="w-[168px] shrink-0 sm:w-[184px]">
                        <WesternCard show={show} rank={index + 1} />
                      </div>
                    ))}
                  </div>
                </section>
              )}

              <p className="mt-10 text-center text-sm text-muted">
                Want more?{' '}
                <Link to="/explore" className="font-bold text-brand-blue hover:text-white">
                  Explore the full catalogue
                </Link>{' '}
                or{' '}
                <button type="button" onClick={retake} className="font-bold text-brand-blue hover:text-white">
                  retake the quiz
                </button>
                .
              </p>
            </>
          )}
        </section>
      )}

      {phase === 'error' && (
        <ErrorState
          title="Recommendations unavailable"
          message={isOnline ? 'Something went wrong while scoring.' : 'You are offline.'}
          onRetry={retake}
        />
      )}
    </main>
  );
}
