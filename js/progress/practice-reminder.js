// When to show the one reminder. Pure: no browser, no storage.
// The 10-minute review stays inside the mission, so it never becomes a notification.
// Any other future practice does, even when it is only a few minutes away.
// A due time in the night waits until morning, so the reminder does not arrive while the learner is asleep.

import { dueAt } from './spaced-repetition.js';

const QUIET_START_HOUR = 22;
const QUIET_END_HOUR = 8;

/** The same-day step that comes back after 10 minutes. It is practised inside the mission. */
function isShortReview(entry) {
  return entry?.phase === 'learning' && entry.step === 1;
}

/** True when a local hour is in the quiet night (22:00 up to 08:00). */
function isQuietHour(hour) {
  return hour >= QUIET_START_HOUR || hour < QUIET_END_HOUR;
}

/**
 * Moves a timestamp out of the quiet night, to 08:00 local time.
 * A time that is already in the day is unchanged.
 */
export function shiftQuietHours(time) {
  const date = new Date(time);
  const hour = date.getHours();
  if (!isQuietHour(hour)) return time;
  const morning = new Date(date);
  if (hour >= QUIET_START_HOUR) morning.setDate(morning.getDate() + 1);
  morning.setHours(QUIET_END_HOUR, 0, 0, 0);
  return morning.getTime();
}

/**
 * The one moment to remind the learner, or null when nothing is waiting later.
 * Enabled questions only. Already-due questions are waiting now, so they are not a future alarm.
 * The 10-minute step is skipped. The earliest other future due time wins,
 * then quiet hours move a night reminder to the morning.
 */
export function reminderAt(questions, schedule, now = Date.now()) {
  let soonest = null;
  for (const question of questions) {
    if (question?.enabled === false) continue;
    const entry = schedule.get(question.id);
    if (isShortReview(entry)) continue;
    const time = dueAt(entry);
    if (!Number.isFinite(time) || !(time > now)) continue;
    if (soonest === null || time < soonest) soonest = time;
  }
  if (soonest === null) return null;
  return shiftQuietHours(soonest);
}
