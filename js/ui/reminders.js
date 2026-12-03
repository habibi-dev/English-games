// One Chrome reminder for the next practice that is not the short in-mission review.
// Scheduled with TimestampTrigger, so it can fire after the app is closed. No server.

import { h, toast } from './dom.js';
import { listQuestions } from '../bank/repository.js';
import { loadAttempts } from '../progress/tracker.js';
import { scheduleOf } from '../progress/spaced-repetition.js';
import { practiceBatchOf } from '../storage/settings.js';
import { reminderAt } from '../progress/practice-reminder.js';
import { isAndroidShell, scheduleNativeReminder } from './native-reminder.js';

const TAG = 'practice-due';
const DISMISS_KEY = 'egq.reminder-dismissed';
const TITLE = 'Practice is ready';
const BODY = 'A few questions are waiting.';

let toldInstall = false;

/** The page can ask for a notification. Scheduling it for later is a separate Chrome feature. */
export function notificationsSupported() {
  return typeof window !== 'undefined' && 'Notification' in window && 'serviceWorker' in navigator;
}

/** Chrome can schedule a notification for a later time. The constructor may live on the page or only in the worker. */
export function canScheduleReminders() {
  return notificationsSupported() && typeof window.TimestampTrigger === 'function';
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

/** Reads progress and sets the single reminder. The Android app does not need browser permission. */
export async function refreshPracticeReminder() {
  const [questions, attempts] = await Promise.all([listQuestions(), loadAttempts()]);
  if (!questions.length) return false;
  const now = Date.now();
  const when = reminderAt(questions, scheduleOf(attempts, now, practiceBatchOf()), now);
  if (isAndroidShell()) {
    scheduleNativeReminder(when);
    return true;
  }
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return false;
  if (!notificationsSupported()) return false;
  if (when == null) {
    await clearScheduled();
    return false;
  }
  if (canScheduleReminders()) return applyReminder(when);
  return askWorker({ type: 'schedule-practice', at: when });
}

/** Shows a notification immediately, so Settings can prove that Chrome is allowed to notify. */
export async function sendTestNotification() {
  if (isAndroidShell()) {
    scheduleNativeReminder(Date.now());
    return true;
  }
  const permission = await ensurePermission();
  if (permission !== 'granted') return false;
  const reg = await registration();
  if (!reg) throw new Error('no-worker');
  const icon = new URL('./icons/icon-192.png', reg.scope).href;
  await reg.showNotification('Test reminder', {
    body: 'Notifications are working.',
    tag: 'practice-test',
    lang: 'en',
    icon,
  });
  return true;
}

/** Schedules a throwaway reminder a few seconds ahead, to check the later alarm. */
export async function sendTestReminderSoon(delayMs = 15000) {
  if (isAndroidShell()) {
    scheduleNativeReminder(Date.now() + delayMs);
    return true;
  }
  const permission = await ensurePermission();
  if (permission !== 'granted') return false;
  const when = Date.now() + delayMs;
  if (canScheduleReminders()) {
    const reg = await registration();
    const icon = new URL('./icons/icon-192.png', reg.scope).href;
    await reg.showNotification('Test reminder', {
      body: 'A scheduled reminder is working.',
      tag: 'practice-test-soon',
      lang: 'en',
      icon,
      showTrigger: new window.TimestampTrigger(when),
    });
    return true;
  }
  return askWorker({ type: 'schedule-practice', at: when, tag: 'practice-test-soon', title: 'Test reminder', body: 'A scheduled reminder is working.' });
}

function askWorker(message) {
  return new Promise((resolve, reject) => {
    registration()
      .then((reg) => {
        const worker = reg?.active;
        if (!worker) {
          reject(new Error('no-worker'));
          return;
        }
        const channel = new MessageChannel();
        const timer = setTimeout(() => reject(new Error('timeout')), 4000);
        channel.port1.onmessage = (event) => {
          clearTimeout(timer);
          if (event.data?.ok) resolve(true);
          else reject(new Error(event.data?.error || 'failed'));
        };
        worker.postMessage(message, [channel.port2]);
      })
      .catch(reject);
  });
}

/** Asks for permission from a button press. Returns the permission string. */
export async function ensurePermission() {
  if (typeof Notification === 'undefined') return 'denied';
  if (Notification.permission === 'granted') return 'granted';
  if (Notification.permission === 'denied') return 'denied';
  try {
    return await Notification.requestPermission();
  } catch {
    return 'denied';
  }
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
  if (isAndroidShell()) {
    refreshPracticeReminder().catch(() => {});
    return;
  }
  if (!notificationsSupported()) return;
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
