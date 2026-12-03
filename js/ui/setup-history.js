// History entries for the screen the app opens on.
// Book series is the first entry, so the phone's back button can walk up to it.
// The next back leaves the app.

/** Identifies a setup screen. The lesson list and the depth do not change which screen it is. */
export function setupStepKey(step) {
  return step ? [step.name, step.series ?? '', step.book ?? '', step.unit ?? ''].join('|') : '';
}

/**
 * A picker screen the app can open on (series, book, unit list, or one unit's lessons).
 * Pages inside a lesson (words, practice, …) are not an opening screen.
 */
export function openingScreen(step) {
  if (!step?.name) return null;
  if (step.name === 'series') return { name: 'series' };
  if (step.name === 'book') return step.series ? { name: 'book', series: step.series } : null;
  if (step.name === 'unit') return step.book ? { name: 'unit', book: step.book } : null;
  if (step.name === 'lesson') {
    return step.book && step.unit ? { name: 'lesson', book: step.book, unit: step.unit } : null;
  }
  return null;
}

/**
 * The screen above `step` in the book picker (parent, not the previous visit).
 * `seriesId` is used when a unit/lesson step does not carry its series.
 * Lesson study pages (words, …) go to the hub; the hub goes to the lesson list or the unit list.
 */
export function parentSetupStep(step, seriesId = '') {
  if (!step?.name) return null;
  const series = step.series || seriesId || '';
  if (step.name === 'series') return null;
  if (step.name === 'book') return { name: 'series' };
  if (step.name === 'unit') return series ? { name: 'book', series } : null;
  if (step.name === 'lesson') return step.book ? { name: 'unit', book: step.book } : null;
  if (step.name === 'hub') {
    if (step.book && step.unit) return { name: 'lesson', book: step.book, unit: step.unit };
    // "All lessons" hub opens from the unit list, so that list is the parent.
    if (step.book) return { name: 'unit', book: step.book };
    return null;
  }
  if (step.name === 'words' || step.name === 'sentences' || step.name === 'grammar' || step.name === 'stories' || step.name === 'settings') {
    if (!step.book) return null;
    return {
      name: 'hub',
      book: step.book,
      unit: step.unit ?? null,
      lessons: Array.isArray(step.lessons) ? [...step.lessons] : [],
    };
  }
  return null;
}

/**
 * One history state per screen, from book series down to `step`.
 * `seriesId` is the series that owns the book. A first visit (no book yet) is only the series screen.
 * `from` is the screen above, in the same form the header back button compares.
 */
export function setupHistoryStates(step, seriesId = '') {
  const trail = [{ name: 'series' }];
  const series = step?.series || seriesId || '';
  if (step && step.name !== 'series' && (step.book || step.name === 'book')) {
    trail.push({ name: 'book', series });
    if (step.book && step.name !== 'book') {
      trail.push({ name: 'unit', book: step.book });
      if (step.name === 'lesson' && step.unit) {
        trail.push({ name: 'lesson', book: step.book, unit: step.unit });
      }
    }
  }
  return trail.map((entry, depth) => ({
    setup: {
      ...entry,
      depth,
      from: depth === 0 ? null : setupStepKey(trail[depth - 1]),
    },
  }));
}
