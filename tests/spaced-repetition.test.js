import { test } from 'node:test';
import assert from 'node:assert/strict';
import { scheduleOf, isDue, nextDueAt, missionQuestions, INTERVAL_DAYS, MAX_BOX } from '../js/progress/spaced-repetition.js';

const MIN = 60 * 1000;
const DAY = 24 * 60 * 60 * 1000;
const q = (id, category = 'quick_translation') => ({ id, enabled: true, category });
const ok = (questionId, at) => ({ questionId, correct: true, at });
const bad = (questionId, at) => ({ questionId, correct: false, at });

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
