// One Chrome reminder for the next practice that is not the short in-mission review.
// Scheduled with TimestampTrigger, so it can fire after the app is closed. No server.

import { h, toast } from './dom.js';
import { listQuestions } from '../bank/repository.js';
import { loadAttempts } from '../progress/tracker.js';
import { scheduleOf } from '../progress/spaced-repetition.js';
import { reminderAt } from '../progress/practice-reminder.js';

const TAG = 'practice-due';
const DISMISS_KEY = 'egq.reminder-dismissed';
const TITLE = 'Practice is ready';
const BODY = 'A few questions are waiting.';

let toldInstall = false;

/** Chrome can schedule a notification for a later time. Other browsers cannot. */
export function canScheduleReminders() {
  return (
    typeof window !== 'undefined' &&
    'Notification' in window &&
    'serviceWorker' in navigator &&
    typeof window.TimestampTrigger === 'function'
  );
}

async function registration() {
  if (!('serviceWorker' in navigator)) return null;
  return navigator.serviceWorker.ready;
}

async function clearScheduled() {
  const reg = await registration();
  if (!reg?.getNotifications) return;
  let notes = [];
  try {
    notes = await reg.getNotifications({ tag: TAG, includeTriggered: true });
  } catch {
    notes = await reg.getNotifications({ tag: TAG });
  }
  for (const note of notes) note.close();
}

/** Replaces any waiting reminder with one for `when`, or clears it when there is nothing to wait for. */
export async function applyReminder(when) {
  const reg = await registration();
  if (!reg) return false;
  await clearScheduled();
  if (when == null || when <= Date.now()) return false;
  if (typeof window.TimestampTrigger !== 'function') return false;
  const icon = new URL('./icons/icon-192.png', reg.scope).href;
  await reg.showNotification(TITLE, {
    body: BODY,
    tag: TAG,
    lang: 'en',
    icon,
    data: { url: './' },
    showTrigger: new window.TimestampTrigger(when),
  });
  return true;
}

/** Reads progress and sets the single reminder. Does nothing until notification permission is granted. */
export async function refreshPracticeReminder() {
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
  if (!canScheduleReminders()) return;
  const [questions, attempts] = await Promise.all([listQuestions(), loadAttempts()]);
  if (!questions.length) return;
  const when = reminderAt(questions, scheduleOf(attempts), Date.now());
  return applyReminder(when);
}

function dismissed() {
  try {
    return localStorage.getItem(DISMISS_KEY) === '1';
  } catch {
    return false;
  }
}

function dismiss() {
  try {
    localStorage.setItem(DISMISS_KEY, '1');
  } catch {
    // Private mode: the ask simply will not be remembered.
  }
}

/**
 * After a mission: schedule the next reminder, or ask once for permission.
 * The ask is a button press, which is what Chrome requires before it shows the permission card.
 */
export function offerPracticeReminder() {
  if (!canScheduleReminders()) return;
  if (Notification.permission === 'granted') {
    refreshPracticeReminder().catch(() => {});
    return;
  }
  if (Notification.permission === 'denied' || dismissed()) return;

  const overlay = h(
    'div',
    { class: 'dialog-overlay' },
    h(
      'div',
      { class: 'dialog-card', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'reminder-title' },
      h('h3', { id: 'reminder-title', class: 'dialog-title' }, 'Remind you to practice?'),
      h(
        'p',
        { class: 'dialog-message' },
        'Chrome can send one reminder when practice is ready. The short review inside a mission stays quiet.',
      ),
      h(
        'div',
        { class: 'dialog-actions' },
        h('button', { type: 'button', class: 'btn ghost', id: 'reminder-not-now' }, 'Not now'),
        h('button', { type: 'button', class: 'btn primary', id: 'reminder-yes' }, 'Remind me'),
      ),
    ),
  );
  const close = () => overlay.remove();
  overlay.addEventListener('click', (event) => {
    if (event.target === overlay) {
      dismiss();
      close();
    }
  });
  overlay.querySelector('#reminder-not-now').addEventListener('click', () => {
    dismiss();
    close();
  });
  overlay.querySelector('#reminder-yes').addEventListener('click', async () => {
    let permission = 'denied';
    try {
      permission = await Notification.requestPermission();
    } catch {
      permission = 'denied';
    }
    close();
    if (permission !== 'granted') {
      dismiss();
      return;
    }
    try {
      await refreshPracticeReminder();
      toast('Reminders are on.');
    } catch {
      if (!toldInstall) {
        toldInstall = true;
        toast('Install the app from Chrome to get reminders while it is closed.', 'warn');
      }
    }
  });
  document.body.append(overlay);
  overlay.querySelector('#reminder-not-now').focus();
}
