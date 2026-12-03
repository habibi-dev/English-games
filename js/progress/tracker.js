// Progress Tracker: stores one attempt per answered question, on this device (IndexedDB).
// Each attempt keeps a snapshot of the question's metadata, so reports still make sense
// after a question is edited or deleted from the bank.

import * as db from '../storage/db.js';
import { clearActivity } from './activity.js';
import { newAttempts } from './backup.js';
import { clearUnlockedLessons } from '../storage/lesson-unlocks.js';
import { invalidateReportDataCache, markReportsStale, pushAttemptCache } from './report-data.js';

export async function recordOutcome(outcome) {
  const q = outcome.question;
  const row = {
    questionId: q.id,
    topic: q.topic,
    category: q.category,
    difficulty: q.difficulty,
    question: q.question,
    expected_answer: q.expected_answer,
    // The sentence the learner had to correct (grammar questions); null for the other types.
    incorrect_sentence: q.incorrect_sentence ?? null,
    answer: outcome.answer,
    correct: outcome.correct,
    timedOut: outcome.timedOut,
    points: outcome.points,
    elapsedMs: outcome.elapsedMs,
    at: Date.now(),
  };
  const id = await db.addAttempt(row);
  const attempt = { ...row, id };
  pushAttemptCache(attempt);
  return attempt;
}

export const loadAttempts = () => db.getAllAttempts();

/** Adds the answers of an imported backup that this device does not have yet. Nothing is replaced. */
export async function importAttempts(incoming) {
  const fresh = newAttempts(await loadAttempts(), incoming);
  if (fresh.length) await db.addAttempts(fresh);
  if (fresh.length) {
    invalidateReportDataCache({ questions: false, attempts: true });
    markReportsStale();
  }
  return { added: fresh.length, skipped: incoming.length - fresh.length };
}
// Clears every answer and the activity time, so the reports start again from nothing.
export async function resetProgress() {
  clearActivity();
  clearUnlockedLessons();
  invalidateReportDataCache({ questions: false, attempts: true });
  markReportsStale();
  return db.clearAttempts();
}
