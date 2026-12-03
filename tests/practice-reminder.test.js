import { test } from 'node:test';
import assert from 'node:assert/strict';
import { reminderAt, shiftQuietHours } from '../js/progress/practice-reminder.js';
import { scheduleOf } from '../js/progress/spaced-repetition.js';

const MIN = 60 * 1000;
const q = (id) => ({ id, enabled: true });
const ok = (questionId, at) => ({ questionId, correct: true, at });

test('a due time in the evening waits until the next morning', () => {
  const night = new Date(2026, 5, 2, 23, 30, 0, 0).getTime();
  const morning = new Date(shiftQuietHours(night));
  assert.equal(morning.getFullYear(), 2026);
  assert.equal(morning.getMonth(), 5);
  assert.equal(morning.getDate(), 3);
  assert.equal(morning.getHours(), 8);
  assert.equal(morning.getMinutes(), 0);
});

test('a due time after midnight waits until 8 in the morning', () => {
  const early = new Date(2026, 5, 2, 3, 15, 0, 0).getTime();
  const morning = new Date(shiftQuietHours(early));
  assert.equal(morning.getDate(), 2);
  assert.equal(morning.getHours(), 8);
  assert.equal(morning.getMinutes(), 0);
});

test('a due time in the day stays where it is', () => {
  const afternoon = new Date(2026, 5, 2, 15, 0, 0, 0).getTime();
  assert.equal(shiftQuietHours(afternoon), afternoon);
});

test('the 10-minute review is not a notification, the later practice is', () => {
  const now = new Date(2026, 5, 2, 15, 0, 0, 0).getTime();
  const schedule = new Map([
    ['soon', { phase: 'learning', step: 1, box: 1, lapsed: false, at: now }],
    ['later', { phase: 'learning', step: 2, box: 1, lapsed: false, at: now }],
  ]);
  const when = reminderAt([q('soon'), q('later'), q('fresh')], schedule, now);
  assert.equal(when, now + 4 * 60 * MIN);
});

test('a real practice due in under 30 minutes is still a notification', () => {
  const now = new Date(2026, 5, 2, 15, 0, 0, 0).getTime();
  const due = now + 20 * MIN;
  const schedule = new Map([['a', { phase: 'review', step: 0, box: 1, lapsed: false, at: due - 24 * 60 * MIN }]]);
  assert.equal(reminderAt([q('a')], schedule, now), due);
});

test('the 10-minute step is not a notification even when it is almost due', () => {
  const now = new Date(2026, 5, 2, 15, 0, 0, 0).getTime();
  const schedule = new Map([['a', { phase: 'learning', step: 1, box: 1, lapsed: false, at: now - 5 * MIN }]]);
  assert.equal(reminderAt([q('a')], schedule, now), null);
});

test('a night practice time is reminded in the morning', () => {
  const now = new Date(2026, 5, 2, 20, 0, 0, 0).getTime();
  const due = new Date(2026, 5, 2, 23, 0, 0, 0).getTime();
  const schedule = new Map([['a', { phase: 'review', step: 0, box: 1, lapsed: false, at: due - 24 * 60 * MIN }]]);
  const when = reminderAt([q('a')], schedule, now);
  const morning = new Date(when);
  assert.equal(morning.getDate(), 3);
  assert.equal(morning.getHours(), 8);
});

test('after a round is finished, the reminder is the next round', () => {
  const graduatedAt = new Date(2026, 5, 1, 15, 0, 0, 0).getTime();
  const now = new Date(2026, 5, 3, 15, 0, 0, 0).getTime();
  const gapMs = 3 * 60 * MIN;
  const round = { batchSize: 2, gapMs };
  const questions = [];
  const attempts = [];
  for (let i = 0; i < 4; i++) {
    const id = `q${i}`;
    questions.push(q(id));
    attempts.push(
      ok(id, graduatedAt - 4 * 60 * MIN - 10 * MIN),
      ok(id, graduatedAt - 4 * 60 * MIN),
      ok(id, graduatedAt),
    );
  }
  const before = scheduleOf(attempts, now, round);
  assert.equal(reminderAt(questions, before, now), null);
  const first = questions.filter((item) => before.get(item.id) && now >= before.get(item.id).due).map((item) => item.id);
  const finishedAt = now - 1000;
  const answered = [...attempts, ...first.map((id) => ok(id, finishedAt))];
  const when = reminderAt(questions, scheduleOf(answered, now, round), now);
  assert.equal(when, finishedAt + gapMs);
});

test('a short review and a disabled question do not set a reminder', () => {
  const now = 1_000_000;
  const schedule = scheduleOf([ok('a', now)]);
  assert.equal(reminderAt([q('a'), { id: 'off', enabled: false }], schedule, now), null);
  assert.equal(reminderAt([], schedule, now), null);
});
