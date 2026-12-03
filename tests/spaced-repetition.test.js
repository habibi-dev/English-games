import { test } from 'node:test';
import assert from 'node:assert/strict';
import { scheduleOf, isDue, nextDueAt, missionQuestions, dueAt, INTERVAL_DAYS, MAX_BOX } from '../js/progress/spaced-repetition.js';
import { practiceBatchFrom } from '../js/storage/settings.js';

const MIN = 60 * 1000;
const DAY = 24 * 60 * 60 * 1000;
const q = (id, category = 'quick_translation') => ({ id, enabled: true, category });
const ok = (questionId, at) => ({ questionId, correct: true, at });
const bad = (questionId, at) => ({ questionId, correct: false, at });

test('a practice round uses 50 questions and a 3 hour break unless Settings say otherwise', () => {
  assert.deepEqual(practiceBatchFrom({}), { batchSize: 50, gapHours: 3, gapMs: 3 * 60 * 60 * 1000 });
  assert.equal(practiceBatchFrom({ practiceBatch: 20, practiceGapHours: 1 }).batchSize, 20);
  assert.equal(practiceBatchFrom({ practiceBatch: 20, practiceGapHours: 1 }).gapHours, 1);
  assert.equal(practiceBatchFrom({ practiceBatch: 15, practiceGapHours: 5 }).batchSize, 50);
  assert.equal(practiceBatchFrom({ practiceBatch: 15, practiceGapHours: 5 }).gapHours, 3);
});

test('a new question is due at once', () => {
  assert.equal(isDue(scheduleOf([]), 'a', 0), true);
});

test('the first correct answers stay on the same day, then the day ladder starts', () => {
  const once = scheduleOf([ok('a', 0)]);
  assert.equal(once.get('a').phase, 'learning');
  assert.equal(isDue(once, 'a', 10 * MIN - 1), false);
  assert.equal(isDue(once, 'a', 10 * MIN), true);

  const twice = scheduleOf([ok('a', 0), ok('a', 10 * MIN)]);
  assert.equal(twice.get('a').step, 2);
  assert.equal(isDue(twice, 'a', 10 * MIN + 4 * 60 * MIN - 1), false);
  assert.equal(isDue(twice, 'a', 10 * MIN + 4 * 60 * MIN), true);

  const graduated = scheduleOf([ok('a', 0), ok('a', 10 * MIN), ok('a', 10 * MIN + 4 * 60 * MIN)]);
  assert.equal(graduated.get('a').phase, 'review');
  assert.equal(graduated.get('a').box, 1);
  const graduatedAt = 10 * MIN + 4 * 60 * MIN;
  assert.equal(isDue(graduated, 'a', graduatedAt + DAY - 1), false);
  assert.equal(isDue(graduated, 'a', graduatedAt + DAY), true);
});

test('the waits grow with every correct answer and stop at the last box', () => {
  const attempts = Array.from({ length: MAX_BOX + 3 }, (_, i) => ok('a', i));
  assert.equal(scheduleOf(attempts).get('a').box, MAX_BOX);
  assert.equal(INTERVAL_DAYS[MAX_BOX], 120);
});

test('a miss while learning brings the question back at once', () => {
  const schedule = scheduleOf([ok('a', 0), bad('a', 5 * MIN)]);
  assert.equal(schedule.get('a').phase, 'learning');
  assert.equal(schedule.get('a').step, 0);
  assert.equal(isDue(schedule, 'a', 5 * MIN), true);
});

test('a miss on the day ladder steps back one box and returns in 10 minutes', () => {
  const graduatedAt = 10 * MIN + 4 * 60 * MIN;
  const again = graduatedAt + DAY;
  const schedule = scheduleOf([
    ok('a', 0),
    ok('a', 10 * MIN),
    ok('a', graduatedAt),
    ok('a', again),
    bad('a', again + 1000),
  ]);
  assert.equal(schedule.get('a').phase, 'learning');
  assert.equal(schedule.get('a').lapsed, true);
  assert.equal(schedule.get('a').box, 1);
  assert.equal(isDue(schedule, 'a', again + 1000 + 10 * MIN - 1), false);
  assert.equal(isDue(schedule, 'a', again + 1000 + 10 * MIN), true);

  const recovered = scheduleOf([
    ok('a', 0),
    ok('a', 10 * MIN),
    ok('a', graduatedAt),
    ok('a', again),
    bad('a', again + 1000),
    ok('a', again + 1000 + 10 * MIN),
  ]);
  assert.equal(recovered.get('a').phase, 'review');
  assert.equal(recovered.get('a').box, 1);
});

test('attempts are replayed in time order, whatever their order in the list', () => {
  const schedule = scheduleOf([ok('a', 10 * MIN), ok('a', 0)]);
  assert.equal(schedule.get('a').step, 2);
  assert.equal(schedule.get('a').at, 10 * MIN);
});

test('nextDueAt is the earliest time a waiting question comes back', () => {
  const questions = [q('a'), q('b'), q('c')];
  const schedule = scheduleOf([ok('a', 0), ok('b', 0)]);
  assert.equal(nextDueAt(questions, schedule, 10), 10 * MIN);
  assert.equal(nextDueAt(questions, schedule, 10 * MIN), null);
});

test('a mission takes due questions only, reviews before new ones, and never more than count', () => {
  const questions = [q('new1'), q('new2'), q('waiting'), q('old')];
  const graduatedAt = 10 * MIN + 4 * 60 * MIN;
  const schedule = scheduleOf([
    ok('waiting', 0),
    ok('waiting', 10 * MIN),
    ok('waiting', graduatedAt),
    ok('old', -10 * DAY),
    ok('old', -10 * DAY + 10 * MIN),
    ok('old', -10 * DAY + graduatedAt),
  ]);
  const now = DAY / 2;
  const picked = missionQuestions(questions, schedule, now, { count: 2, random: () => 0.5 }).map((x) => x.id);
  assert.equal(picked.length, 2);
  assert.equal(picked[0], 'old');
  assert.ok(!picked.includes('waiting'), 'questions that are not due are never picked');
});

test('new questions are ordered words first, then sentences', () => {
  const questions = [
    q('sentence', 'quick_translation'),
    q('word', 'dictation'),
    q('choice', 'multiple_choice'),
  ];
  const picked = missionQuestions(questions, scheduleOf([]), 0).map((item) => item.id);
  assert.deepEqual(picked, ['word', 'sentence', 'choice']);
});

test('a mission with count=Infinity takes every due question', () => {
  const questions = [q('a'), q('b'), q('c')];
  const schedule = scheduleOf([ok('a', 0)]);
  const picked = missionQuestions(questions, schedule, 0).map((x) => x.id).sort();
  assert.deepEqual(picked, ['b', 'c']);
});

const HOUR = 60 * MIN;
const ROUND = { batchSize: 5, gapMs: 3 * HOUR };

/** Three correct answers, the last one at `at`, so the question is on the 1-day step. */
function graduated(id, at) {
  return [ok(id, at - 4 * HOUR - 10 * MIN), ok(id, at - 4 * HOUR), ok(id, at)];
}

function idsOf(count) {
  return Array.from({ length: count }, (_, i) => `q${String(i).padStart(3, '0')}`);
}

test('one question keeps its day-ladder time when practice rounds are on', () => {
  const graduatedAt = new Date(2026, 5, 1, 15, 0, 0, 0).getTime();
  const now = new Date(2026, 5, 3, 15, 0, 0, 0).getTime();
  const schedule = scheduleOf(graduated('a', graduatedAt), now, ROUND);
  assert.equal(dueAt(schedule.get('a')), graduatedAt + DAY);
  assert.equal(isDue(schedule, 'a', now), true);
});

test('a large review comes back one round at a time, not the whole pile', () => {
  const graduatedAt = new Date(2026, 5, 1, 15, 0, 0, 0).getTime();
  const now = new Date(2026, 5, 20, 9, 0, 0, 0).getTime();
  const ids = idsOf(ROUND.batchSize + 4);
  const schedule = scheduleOf(ids.flatMap((id) => graduated(id, graduatedAt)), now, ROUND);
  assert.equal(ids.filter((id) => isDue(schedule, id, now)).length, ROUND.batchSize);
  const held = ids.filter((id) => !isDue(schedule, id, now));
  assert.equal(held.length, 4);
  assert.equal(nextDueAt(held.map((id) => ({ id })), schedule, now), null);
});

test('a pile smaller than the round comes all at once', () => {
  const graduatedAt = new Date(2026, 5, 1, 15, 0, 0, 0).getTime();
  const now = new Date(2026, 5, 3, 15, 0, 0, 0).getTime();
  const ids = idsOf(ROUND.batchSize - 2);
  const schedule = scheduleOf(ids.flatMap((id) => graduated(id, graduatedAt)), now, ROUND);
  assert.equal(ids.filter((id) => isDue(schedule, id, now)).length, ids.length);
});

test('finishing a round holds the next one until the break is over', () => {
  const graduatedAt = new Date(2026, 5, 1, 15, 0, 0, 0).getTime();
  const now = new Date(2026, 5, 3, 15, 0, 0, 0).getTime();
  const ids = idsOf(ROUND.batchSize + 4);
  const attempts = ids.flatMap((id) => graduated(id, graduatedAt));
  const before = scheduleOf(attempts, now, ROUND);
  const first = ids.filter((id) => isDue(before, id, now));
  assert.equal(first.length, ROUND.batchSize);
  const finishedAt = now - 1000;
  const answered = [...attempts, ...first.map((id) => ok(id, finishedAt))];
  const during = scheduleOf(answered, now, ROUND);
  assert.equal(ids.filter((id) => isDue(during, id, now)).length, 0);
  const opens = finishedAt + ROUND.gapMs;
  assert.equal(ids.filter((id) => isDue(scheduleOf(answered, opens - 1, ROUND), id, opens - 1)).length, 0);
  const next = scheduleOf(answered, opens, ROUND);
  const dueNext = ids.filter((id) => isDue(next, id, opens));
  assert.deepEqual(dueNext, ids.filter((id) => !first.includes(id)));
});

test('a half-finished round can be finished, and it expires after the break', () => {
  const graduatedAt = new Date(2026, 5, 1, 15, 0, 0, 0).getTime();
  const now = new Date(2026, 5, 3, 15, 0, 0, 0).getTime();
  const ids = idsOf(ROUND.batchSize + 5);
  const attempts = ids.flatMap((id) => graduated(id, graduatedAt));
  const started = scheduleOf(attempts, now, ROUND);
  const some = ids.filter((id) => isDue(started, id, now)).slice(0, 3);
  const answered = [...attempts, ...some.map((id) => ok(id, now - 1000))];
  const soon = scheduleOf(answered, now, ROUND);
  assert.equal(ids.filter((id) => isDue(soon, id, now)).length, ROUND.batchSize - some.length);
  const later = now - 1000 + ROUND.gapMs;
  const fresh = scheduleOf(answered, later, ROUND);
  assert.equal(ids.filter((id) => isDue(fresh, id, later)).length, ROUND.batchSize);
});

test('the 10-minute step is not limited by the practice round', () => {
  const at = new Date(2026, 5, 2, 10, 0, 0, 0).getTime();
  const ids = idsOf(ROUND.batchSize + 4);
  const schedule = scheduleOf(ids.map((id) => ok(id, at)), at + 10 * MIN, ROUND);
  assert.equal(ids.filter((id) => isDue(schedule, id, at + 10 * MIN)).length, ids.length);
});

test('the 4-hour step is one round when a sitting was long', () => {
  const first = new Date(2026, 5, 2, 10, 0, 0, 0).getTime();
  const second = first + 10 * MIN;
  const due = second + 4 * HOUR;
  const ids = idsOf(ROUND.batchSize + 3);
  const attempts = ids.flatMap((id) => [ok(id, first), ok(id, second)]);
  const early = scheduleOf(attempts, due - 1, ROUND);
  assert.equal(ids.filter((id) => isDue(early, id, due - 1)).length, 0);
  const ready = scheduleOf(attempts, due, ROUND);
  assert.equal(ids.filter((id) => isDue(ready, id, due)).length, ROUND.batchSize);
});
