// Spaced repetition. Pure functions over attempts, so they are easy to test.
//
// A new question is practised a few times on the same day before it may wait until tomorrow:
//   1st correct → 10 minutes, 2nd correct → 4 hours, 3rd correct → the day ladder.
// The day ladder then waits 1, 3, 7, 14, 30, 60 and 120 days.
// A miss during the same-day steps brings the question back at once.
// A miss after that only steps the day ladder back by one, and shows the question again in 10 minutes,
// so one slip does not wipe a question the learner already knows.
//
// The 4-hour step and the day ladder come back in rounds (see practice rounds in Settings).
// A round asks for at most one batch. When that batch is finished, the next batch waits
// for the break (a few hours), then the reminder brings it. A pile is not spread over many days,
// and it does not all arrive at once. A round left unfinished expires after the same break,
// so yesterday's half-round does not shrink today's batch.
// The 10-minute step stays inside the study session and is not part of a round.
//
// The schedule is not stored. It is worked out from the attempts (oldest first).

const MINUTE_MS = 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

/** Minutes a question waits while it is still being learned today. Step 0 is due at once. */
export const LEARNING_MINUTES = Object.freeze([0, 10, 4 * 60]);

/** Days a question waits after it has passed the same-day steps. Box 0 is unused. */
export const INTERVAL_DAYS = Object.freeze([0, 1, 3, 7, 14, 30, 60, 120]);
export const MAX_BOX = INTERVAL_DAYS.length - 1;

/** The most questions one practice round may bring. Settings offers this as its top choice. */
export const MAX_PRACTICE_BATCH = 50;

const DEFAULT_BATCH_SIZE = 50;
const DEFAULT_GAP_MS = 3 * 60 * 60 * 1000;

// New questions are introduced in this order: words first, then short sentences, then longer tasks.
const LEARN_ORDER = {
  dictation: 0,
  vocabulary: 1,
  quick_translation: 2,
  voice_translation: 3,
  word_translation: 4,
  sentence_builder: 5,
  grammar_correction: 6,
  multiple_choice: 7,
  positive_negative_question: 8,
};

/**
 * Schedule of every answered question: questionId -> entry.
 * A missing question was never answered. It is new, and due.
 * `phase` is "learning" (same day) or "review" (day ladder).
 * `lapsed` means a known question was missed and is taking one short step back.
 * Pass `now` to apply practice rounds at that moment. `options.batchSize` and `options.gapMs`
 * are the Settings choices. Without `now`, each question keeps its own interval only.
 */
export function scheduleOf(attempts, now = null, options = null) {
  const ordered = [...attempts].sort((a, b) => (a.at ?? 0) - (b.at ?? 0) || (a.id ?? 0) - (b.id ?? 0));
  const schedule = new Map();
  const cappedTimes = [];
  for (const attempt of ordered) {
    const previous = schedule.get(attempt.questionId) ?? { phase: 'learning', step: 0, box: 1, lapsed: false, at: 0 };
    const at = attempt.at ?? 0;
    if (Number.isFinite(now) && usesPracticeRound(previous) && at <= now) cappedTimes.push(at);
    const next = advance(previous, attempt);
    next.due = nominalDue(next);
    schedule.set(attempt.questionId, next);
  }
  if (Number.isFinite(now)) {
    const { batchSize, gapMs } = resolveBatch(options);
    balancePracticeRounds(schedule, cappedTimes, now, batchSize, gapMs);
  }
  return schedule;
}

function advance(entry, attempt) {
  const at = attempt.at ?? 0;
  if (!attempt.correct) {
    if (entry.phase === 'review') {
      return { phase: 'learning', step: 1, box: Math.max(1, entry.box - 1), lapsed: true, at };
    }
    return { phase: 'learning', step: 0, box: entry.box, lapsed: entry.lapsed, at };
  }
  if (entry.phase === 'learning') {
    if (entry.step <= 0) return { phase: 'learning', step: 1, box: entry.box, lapsed: entry.lapsed, at };
    if (entry.step === 1) {
      if (entry.lapsed) return { phase: 'review', step: 0, box: entry.box, lapsed: false, at };
      return { phase: 'learning', step: 2, box: 1, lapsed: false, at };
    }
    return { phase: 'review', step: 0, box: 1, lapsed: false, at };
  }
  return { phase: 'review', step: 0, box: Math.min(entry.box + 1, MAX_BOX), lapsed: false, at };
}

/** The time a question is due again, before a practice round holds a crowded pile back. */
function nominalDue(entry) {
  if (!entry) return -Infinity;
  if (entry.phase === 'learning') return entry.at + LEARNING_MINUTES[entry.step] * MINUTE_MS;
  return entry.at + INTERVAL_DAYS[entry.box] * DAY_MS;
}

/** The 4-hour step and the day ladder. The 10-minute step is practised inside the session. */
function usesPracticeRound(entry) {
  if (!entry) return false;
  if (entry.phase === 'review') return true;
  return entry.phase === 'learning' && entry.step === 2;
}

function resolveBatch(options) {
  const size = Number(options?.batchSize);
  const gapMs = Number(options?.gapMs);
  return {
    batchSize: Number.isInteger(size) && size >= 1 ? Math.min(size, MAX_PRACTICE_BATCH) : DEFAULT_BATCH_SIZE,
    gapMs: Number.isFinite(gapMs) && gapMs > 0 ? gapMs : DEFAULT_GAP_MS,
  };
}

/**
 * How full the current round is, and when a finished round opens the next one.
 * Answers inside a break do not start the next round early.
 * An unfinished round expires one break after its last answer.
 */
function openRound(times, now, batchSize, gapMs) {
  let count = 0;
  let blockedUntil = -Infinity;
  let waveLast = -Infinity;
  for (const at of times) {
    if (at < blockedUntil) continue;
    if (count > 0 && at >= waveLast + gapMs) count = 0;
    count += 1;
    waveLast = at;
    if (count >= batchSize) {
      blockedUntil = at + gapMs;
      count = 0;
    }
  }
  if (count > 0 && now >= waveLast + gapMs) count = 0;
  return { openCount: count, blockedUntil };
}

/**
 * A crowded due list becomes one round now, and the rest wait.
 * During the break after a finished round, nothing from that pile is due.
 * A question never moves earlier than its own interval.
 */
function balancePracticeRounds(schedule, times, now, batchSize, gapMs) {
  const { openCount, blockedUntil } = openRound(times, now, batchSize, gapMs);
  const waiting = [...schedule.entries()].filter(([, entry]) => usesPracticeRound(entry));
  waiting.sort((a, b) => nominalDue(a[1]) - nominalDue(b[1]) || String(a[0]).localeCompare(String(b[0])));
  if (now < blockedUntil) {
    for (const [id, entry] of waiting) {
      const nominal = nominalDue(entry);
      schedule.set(id, { ...entry, due: nominal > blockedUntil ? nominal : blockedUntil });
    }
    return;
  }
  let slots = batchSize - openCount;
  for (const [id, entry] of waiting) {
    const nominal = nominalDue(entry);
    if (nominal > now) {
      schedule.set(id, { ...entry, due: nominal });
      continue;
    }
    if (slots > 0) {
      slots -= 1;
      schedule.set(id, { ...entry, due: nominal });
    } else {
      // Held until this round is finished. Not a reminder yet.
      schedule.set(id, { ...entry, due: Number.POSITIVE_INFINITY });
    }
  }
}

/** True when some questions are held for the next round or for the break after this one. */
export function morePracticeLater(questions, schedule, now = Date.now()) {
  for (const question of questions) {
    const entry = schedule.get(question.id);
    if (!usesPracticeRound(entry)) continue;
    const time = dueAt(entry);
    if (time === Number.POSITIVE_INFINITY) return true;
    if (Number.isFinite(time) && time > now && time > nominalDue(entry)) return true;
  }
  return false;
}

/** The time a question is due again. New questions are due from the start of time. */
export function dueAt(entry) {
  if (!entry) return -Infinity;
  if (Object.hasOwn(entry, 'due')) return entry.due;
  return nominalDue(entry);
}

/** True when the question is due now (or was never answered). */
export function isDue(schedule, questionId, now = Date.now()) {
  return now >= dueAt(schedule.get(questionId));
}

/** The earliest time a question that is not due yet comes back, or null when none is waiting. */
export function nextDueAt(questions, schedule, now = Date.now()) {
  let next = null;
  for (const question of questions) {
    const time = dueAt(schedule.get(question.id));
    if (Number.isFinite(time) && time > now && (next === null || time < next)) next = time;
  }
  return next;
}

function byLearnOrder(a, b) {
  const order = (LEARN_ORDER[a.category] ?? 99) - (LEARN_ORDER[b.category] ?? 99);
  if (order !== 0) return order;
  return String(a.id).localeCompare(String(b.id));
}

/**
 * The questions for one mission: at most `count` of the due ones.
 * Questions that came back are picked first, the most overdue first.
 * Questions never seen before fill the rest, words before sentences.
 */
export function missionQuestions(questions, schedule, now = Date.now(), { count = Infinity } = {}) {
  const due = questions.filter((q) => isDue(schedule, q.id, now));
  const reviews = due
    .filter((q) => schedule.has(q.id))
    .sort((a, b) => dueAt(schedule.get(a.id)) - dueAt(schedule.get(b.id)));
  const fresh = due.filter((q) => !schedule.has(q.id)).sort(byLearnOrder);
  return [...reviews, ...fresh].slice(0, count);
}
