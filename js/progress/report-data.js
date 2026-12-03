// Shared in-memory cache for questions and attempts. Setup and Reports both read the bank;
// keeping one copy avoids a second IndexedDB pass when switching Home ↔ Reports.

import { listQuestions } from '../bank/repository.js';
import { loadAttempts } from './tracker.js';

let questionsCache = null;
let attemptsCache = null;
let loadPromise = null;
let reportsStale = false;

export function markReportsStale() {
  reportsStale = true;
}

export function consumeReportsStale() {
  const stale = reportsStale;
  reportsStale = false;
  return stale;
}

export function setReportDataCache(questions, attempts) {
  questionsCache = questions;
  attemptsCache = attempts;
  loadPromise = null;
}

/** Clears cached rows. Pass which side changed (for example after sync or reset). */
export function invalidateReportDataCache({ questions = true, attempts = true } = {}) {
  if (questions) questionsCache = null;
  if (attempts) attemptsCache = null;
  if (!questionsCache || !attemptsCache) loadPromise = null;
}

export function pushAttemptCache(attempt) {
  if (!attemptsCache) return;
  attemptsCache = [...attemptsCache, attempt];
  markReportsStale();
}

export function loadReportData() {
  if (questionsCache && attemptsCache) {
    return Promise.resolve([questionsCache, attemptsCache]);
  }
  if (!loadPromise) {
    loadPromise = Promise.all([listQuestions(), loadAttempts()]).then(([questions, attempts]) => {
      questionsCache = questions;
      attemptsCache = attempts;
      return [questions, attempts];
    });
  }
  return loadPromise;
}