// When to show the one Chrome reminder. Pure: no browser, no storage.
// The 10-minute review stays inside the mission, so it never becomes a notification.
// A due time in the night waits until morning, so the reminder does not arrive while the learner is asleep.

import { dueAt } from './spaced-repetition.js';

const MINUTE_MS = 60 * 1000;

/** Due times closer than this are the short in-mission review, not a notification. */
export const REMINDER_MIN_GAP_MS = 30 * MINUTE_MS;

const QUIET_START_HOUR = 22;
const QUIET_END_HOUR = 8;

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
 * The one moment to remind the learner, or null when nothing is far enough away.
 * Enabled questions only. The earliest due time that is at least 30 minutes away wins,
 * then quiet hours move a night reminder to the morning.
 */
export function reminderAt(questions, schedule, now = Date.now()) {
  let soonest = null;
  for (const question of questions) {
    if (question?.enabled === false) continue;
    const time = dueAt(schedule.get(question.id));
    if (!(time >= now + REMINDER_MIN_GAP_MS)) continue;
    if (soonest === null || time < soonest) soonest = time;
  }
  if (soonest === null) return null;
  return shiftQuietHours(soonest);
}
