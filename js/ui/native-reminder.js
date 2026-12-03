// The Android app owns the reminder. The page only tells it the next time.

export const ANDROID_PACKAGE = 'com.englishquest.app';
const SHELL_KEY = 'egq.twa';

/** Intent that ReminderActivity handles. at=0 cancels the reminder. */
export function reminderIntentUrl(at, packageName = ANDROID_PACKAGE) {
  const value = Number.isFinite(at) ? Math.floor(at) : 0;
  return `intent://reminder?at=${value}#Intent;scheme=englishquest;package=${packageName};end`;
}

/** True after the site was opened by the Android app (?source=twa or its referrer). */
export function isAndroidShell() {
  if (typeof window === 'undefined') return false;
  if (window.EGQ_ANDROID) return true;
  try {
    if (sessionStorage.getItem(SHELL_KEY) === '1') return true;
    const fromQuery = new URLSearchParams(window.location.search).get('source') === 'twa';
    const fromApp = String(document.referrer || '').startsWith(`android-app://${ANDROID_PACKAGE}`);
    if (fromQuery || fromApp) {
      sessionStorage.setItem(SHELL_KEY, '1');
      return true;
    }
  } catch {
    return false;
  }
  return false;
}

/** Hands the next reminder time to the phone. Null or 0 clears it. */
export function scheduleNativeReminder(when) {
  if (!isAndroidShell()) return false;
  const at = when == null ? 0 : when;
  if (window.EnglishQuestNative?.scheduleReminder) {
    window.EnglishQuestNative.scheduleReminder(String(Math.floor(Number(at) || 0)));
    return true;
  }
  const link = document.createElement('a');
  link.href = reminderIntentUrl(at);
  link.style.display = 'none';
  document.body.append(link);
  link.click();
  link.remove();
  return true;
}
