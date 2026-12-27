// Recommendation quiz + weighted similarity scoring.
// Pure JavaScript — no paid AI API. The percentage shown to visitors is an
// algorithmic compatibility score, and the UI labels it exactly that way.

export const QUIZ_QUESTIONS = [
  {
    id: 'experience',
    title: 'How far are you in anime?',
    subtitle: 'So we recommend the right level — not too basic, not too deep.',
    type: 'single',
    options: [
      { value: 'newbie', label: 'Just starting', icon: 'fa-solid fa-seedling', hint: 'Newbie — show me the essentials' },
      { value: 'mid', label: 'I have watched some', icon: 'fa-solid fa-fire', hint: 'Mid — I know the big names' },
      { value: 'veteran', label: 'I have gone far', icon: 'fa-solid fa-crown', hint: 'Veteran — surprise me with hidden gems' },
      { value: 'otaku', label: 'Otaku', icon: 'fa-solid fa-dragon', hint: 'Otaku — deep cuts only, I have seen everything' },
    ],
  },
  {
    id: 'watched',
    title: 'Which of these have you watched?',
    subtitle: 'Pick any — we will not recommend what you already watched. Pick none? Choose "None of these".',
    type: 'multi',
    max: 8,
    options: [
      { value: 'Naruto', label: 'Naruto', icon: 'fa-solid fa-wind' },
      { value: 'One Piece', label: 'One Piece', icon: 'fa-solid fa-ship' },
      { value: 'Attack on Titan', label: 'Attack on Titan', icon: 'fa-solid fa-shield-halved' },
      { value: 'Demon Slayer', label: 'Demon Slayer', icon: 'fa-solid fa-khanda' },
      { value: 'Jujutsu Kaisen', label: 'Jujutsu Kaisen', icon: 'fa-solid fa-hand' },
      { value: 'Death Note', label: 'Death Note', icon: 'fa-solid fa-book' },
      { value: 'Dragon Ball', label: 'Dragon Ball', icon: 'fa-solid fa-dragon' },
      { value: 'Fullmetal Alchemist', label: 'Fullmetal Alchemist', icon: 'fa-solid fa-flask' },
      { value: 'Spy x Family', label: 'Spy x Family', icon: 'fa-solid fa-user-secret' },
      { value: 'Chainsaw Man', label: 'Chainsaw Man', icon: 'fa-solid fa-gear' },
      { value: 'None', label: 'None of these', icon: 'fa-solid fa-ban' },
    ],
  },
  {
    id: 'genres',
    title: 'Which genres pull you in?',
    subtitle: 'Pick up to three favourites.',
    type: 'multi',
    max: 3,
    options: [
      { value: 'Action', label: 'Action', icon: 'fa-solid fa-bolt' },
      { value: 'Adventure', label: 'Adventure', icon: 'fa-solid fa-compass' },
      { value: 'Romance', label: 'Romance', icon: 'fa-solid fa-heart' },
      { value: 'Comedy', label: 'Comedy', icon: 'fa-solid fa-face-laugh' },
      { value: 'Fantasy', label: 'Fantasy', icon: 'fa-solid fa-dragon' },
      { value: 'Sci-Fi', label: 'Sci-Fi', icon: 'fa-solid fa-rocket' },
      { value: 'Psychological', label: 'Psychological', icon: 'fa-solid fa-brain' },
      { value: 'Mystery', label: 'Mystery', icon: 'fa-solid fa-magnifying-glass' },
      { value: 'Drama', label: 'Drama', icon: 'fa-solid fa-masks-theater' },
      { value: 'Slice of Life', label: 'Slice of Life', icon: 'fa-solid fa-mug-hot' },
      { value: 'Supernatural', label: 'Supernatural', icon: 'fa-solid fa-ghost' },
      { value: 'Sports', label: 'Sports', icon: 'fa-solid fa-trophy' },
    ],
  },
  {
    id: 'themes',
    title: 'What kind of story are you craving?',
    subtitle: 'Pick up to three themes.',
    type: 'multi',
    max: 3,
    options: [
      { value: 'Shounen', label: 'Shounen energy', icon: 'fa-solid fa-fire' },
      { value: 'Coming of Age', label: 'Coming of age', icon: 'fa-solid fa-seedling' },
      { value: 'Time Travel', label: 'Time travel', icon: 'fa-solid fa-clock-rotate-left' },
      { value: 'Space', label: 'Space & mecha', icon: 'fa-solid fa-satellite' },
      { value: 'School', label: 'School life', icon: 'fa-solid fa-graduation-cap' },
      { value: 'Magic', label: 'Magic systems', icon: 'fa-solid fa-wand-magic-sparkles' },
      { value: 'Revenge', label: 'Revenge arcs', icon: 'fa-solid fa-khanda' },
      { value: 'Found Family', label: 'Found family', icon: 'fa-solid fa-people-group' },
      { value: 'Post-Apocalyptic', label: 'Post-apocalyptic', icon: 'fa-solid fa-radiation' },
      { value: 'Crime', label: 'Crime & detectives', icon: 'fa-solid fa-user-secret' },
    ],
  },
  {
    id: 'length',
    title: 'How long should it be?',
    subtitle: 'Your ideal commitment level.',
    type: 'single',
    options: [
      { value: 'movie', label: 'A movie night', icon: 'fa-solid fa-clapperboard', hint: 'One sitting' },
      { value: 'short', label: 'Short & sweet', icon: 'fa-solid fa-hourglass-half', hint: '12 episodes or less' },
      { value: 'season', label: 'A full season', icon: 'fa-solid fa-tv', hint: '13–26 episodes' },
      { value: 'long', label: 'A long journey', icon: 'fa-solid fa-route', hint: '50+ episodes' },
      { value: 'any', label: 'Surprise me', icon: 'fa-solid fa-shuffle', hint: 'Any length' },
    ],
  },
  {
    id: 'mood',
    title: 'What mood are you in?',
    subtitle: 'We will match the vibe.',
    type: 'single',
    options: [
      { value: 'hype', label: 'Hype me up', icon: 'fa-solid fa-bolt' },
      { value: 'feelgood', label: 'Feel-good & cosy', icon: 'fa-solid fa-sun' },
      { value: 'emotional', label: 'Make me feel', icon: 'fa-solid fa-heart-crack' },
      { value: 'mindbending', label: 'Bend my mind', icon: 'fa-solid fa-brain' },
      { value: 'dark', label: 'Dark & intense', icon: 'fa-solid fa-moon' },
      { value: 'laugh', label: 'Make me laugh', icon: 'fa-solid fa-face-laugh-beam' },
    ],
  },
  {
    id: 'priority',
    title: 'What matters most to you?',
    subtitle: 'The thing that makes an anime great.',
    type: 'single',
    options: [
      { value: 'story', label: 'Story', icon: 'fa-solid fa-book-open' },
      { value: 'action', label: 'Action', icon: 'fa-solid fa-burst' },
      { value: 'characters', label: 'Characters', icon: 'fa-solid fa-users' },
      { value: 'animation', label: 'Animation', icon: 'fa-solid fa-palette' },
      { value: 'world', label: 'World-building', icon: 'fa-solid fa-earth-africa' },
      { value: 'aura', label: 'Aura farmer', icon: 'fa-solid fa-fire' },
      { value: 'main-character', label: 'Main character energy', icon: 'fa-solid fa-crown' },
    ],
  },
];

const MOOD_GENRES = {
  hype: ['Action', 'Adventure', 'Sports'],
  feelgood: ['Slice of Life', 'Comedy', 'Romance'],
  emotional: ['Drama', 'Romance', 'Slice of Life'],
  mindbending: ['Psychological', 'Mystery', 'Sci-Fi'],
  dark: ['Psychological', 'Horror', 'Thriller', 'Drama'],
  laugh: ['Comedy', 'Slice of Life'],
};

const PRIORITY_TAGS = {
  story: ['Plot Twist', 'Tragedy', 'Coming of Age', 'Philosophy'],
  action: ['Battle', 'Martial Arts', 'Super Power', 'War'],
  characters: ['Ensemble Cast', 'Found Family', 'Anti-Hero', 'Coming of Age'],
  animation: ['Surreal Comedy', 'Space', 'Magic', 'Cyberpunk'],
  world: ['Post-Apocalyptic', 'Space', 'Magic', 'Alternate Universe', 'Dystopian'],
  // Aura farmer / main-character energy: overpowered lead who farms aura
  // (Solo Leveling, Eminence in Shadow, Tensura, Ragna Crimson type) —
  // scored from real AniList tags, never forced titles.
  aura: ['Overpowered Main Character', 'Anti-Hero', 'Battle', 'Super Power', 'Magic', 'Isekai', 'Demons', 'Reincarnation'],
  'main-character': ['Overpowered Main Character', 'Anti-Hero', 'Coming of Age', 'Battle', 'Super Power', 'Found Family'],
};

function lengthScore(anime, preference) {
  if (!preference || preference === 'any') return { points: 6, reason: null };
  const episodes = anime.episodes || 0;
  if (preference === 'movie') {
    return anime.format === 'MOVIE'
      ? { points: 14, reason: 'A complete movie-night experience' }
      : { points: 0, reason: null };
  }
  if (anime.format === 'MOVIE') return { points: 2, reason: null };
  if (preference === 'short' && episodes > 0 && episodes <= 13)
    return { points: 14, reason: `Short and bingeable at ${episodes} episodes` };
  if (preference === 'season' && episodes >= 13 && episodes <= 30)
    return { points: 14, reason: `A satisfying ${episodes}-episode season` };
  if (preference === 'long' && episodes >= 40)
    return { points: 14, reason: `A long journey with ${episodes} episodes` };
  return { points: 3, reason: null };
}

/**
 * Score every candidate against the quiz answers.
 * Weights: genres 38, themes/tags 24, mood 14, length 14, priority 10,
 * plus a small quality nudge from the AniList average score.
 */
export function scoreRecommendations(pool, answers) {
  const genres = answers.genres || [];
  const themes = answers.themes || [];
  const moodGenres = MOOD_GENRES[answers.mood] || [];
  const priorityTags = PRIORITY_TAGS[answers.priority] || [];

  const watched = (answers.watched || []).filter((w) => w !== 'None').map((w) => w.toLowerCase());
  const titleOf = (anime) => [anime.title?.english, anime.title?.romaji].filter(Boolean).join(' ').toLowerCase();
  return pool
    .filter((anime) => !watched.some((w) => titleOf(anime).includes(w)))
    .map((anime) => {
      const reasons = [];
      let points = 0;
      const maxPoints = 100;

      const genreHits = (anime.genres || []).filter((g) => genres.includes(g));
      // Precision: a title matching none of the picked genres should not
      // outrank true matches on mood/length alone.
      if (genres.length && genreHits.length === 0) points -= 12;
      if (genres.length) {
        points += (genreHits.length / genres.length) * 38;
        if (genreHits.length) reasons.push(`Matches your love of ${genreHits.join(' & ')}`);
      }

      const tagList = (anime.tags || []).filter((tag) => !tag.isGeneralSpoiler);
      const tagNames = tagList.map((tag) => tag.name);
      // AniList tag rank (0-100) says how central a tag is: a title
      // where Overpowered Main Character ranks 90 is a truer aura pick
      // than one where it ranks 20. Weight hits by rank for precision.
      const tagRank = (name) =>
        tagList.find((tag) => tag.name.toLowerCase() === name.toLowerCase())?.rank || 50;
      const themeHits = themes.filter((theme) =>
        tagNames.some((name) => name.toLowerCase() === theme.toLowerCase()),
      );
      if (themes.length) {
        points += themeHits.reduce((sum, theme) => sum + (tagRank(theme) / 100), 0) / themes.length * 24;
        if (themeHits.length) reasons.push(`Features ${themeHits.join(' & ').toLowerCase()} themes`);
      }

      const moodHits = (anime.genres || []).filter((g) => moodGenres.includes(g));
      if (moodGenres.length && moodHits.length) {
        points += Math.min(14, moodHits.length * 7);
        reasons.push('Fits the mood you picked');
      }

      const length = lengthScore(anime, answers.length);
      points += length.points;
      if (length.reason) reasons.push(length.reason);

      const priorityHits = priorityTags.filter((tag) =>
        tagNames.some((name) => name.toLowerCase() === tag.toLowerCase()),
      );
      if (priorityHits.length) {
        points += Math.min(14, priorityHits.reduce((sum, tag) => sum + (tagRank(tag) / 100) * 6, 0));
        reasons.push(`Strong on ${answers.priority === 'world' ? 'world-building' : answers.priority}`);
      }

      // Experience level: newbies get popular essentials, veterans get
      // high-rated titles they may have missed, mid gets balanced picks.
      // Level focus: the same genre answer must recommend differently
      // per level — newbie essentials, mid balanced, veteran hidden
      // gems, otaku deep cuts. Popularity bands + score gates + a
      // penalty for the wrong band, so level truly steers results.
      const pop = anime.popularity || 0;
      if (answers.experience === 'newbie') {
        if (pop > 100000) { points += 12; reasons.push('A perfect starter essential'); }
        else if (pop < 30000) points -= 8;
      }
      if (answers.experience === 'mid') {
        if (anime.averageScore >= 75 && pop >= 30000) { points += 8; reasons.push('Balanced pick for your level'); }
      }
      if (answers.experience === 'veteran') {
        if (anime.averageScore >= 78 && pop < 120000) { points += 12; reasons.push('A hidden gem for a veteran'); }
        else if (pop > 250000) points -= 6;
      }
      if (answers.experience === 'otaku') {
        if (anime.averageScore >= 80 && pop < 80000) { points += 14; reasons.push('A deep cut for a true otaku'); }
        else if (pop > 200000) points -= 10;
      }

      // Small quality nudge so great anime surface among equal matches.
      if (anime.averageScore) points += Math.max(0, (anime.averageScore - 70) / 30) * 6;

      const compatibility = Math.max(12, Math.min(99, Math.round((points / maxPoints) * 100)));
      return { anime, compatibility, reasons: reasons.slice(0, 3) };
    })
    .sort((a, b) => b.compatibility - a.compatibility);
}
