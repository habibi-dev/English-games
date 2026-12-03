// Last-used play settings (book, lessons, exercise types, presentation, count). Kept in localStorage on this device.
// Only small preferences go here; progress and the course content live in IndexedDB.

const KEY = 'grammar-quest.settings.v2';

export function getSettings() {
  try {
    const data = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    return data && typeof data === 'object' ? data : {};
  } catch {
    return {}; // unreadable value: fall back to defaults
  }
}

export function saveSettings(settings) {
  try {
    localStorage.setItem(KEY, JSON.stringify(settings));
  } catch {
    // Storage full or disabled (e.g. private mode): settings are a convenience, so ignore.
  }
}

// Practice rounds: how many questions come back at once, and the break after that round is finished.
// A smaller waiting list comes all at once. 50 is the most one round may ask for.
export const PRACTICE_BATCH_CHOICES = Object.freeze([10, 20, 30, 50]);
export const PRACTICE_GAP_CHOICES = Object.freeze([1, 2, 3, 4, 6]);
export const DEFAULT_PRACTICE_BATCH = 50;
export const DEFAULT_PRACTICE_GAP_HOURS = 3;

/** The saved round size and break, or the defaults when nothing valid is stored. */
export function practiceBatchFrom(settings = {}) {
  const size = Number(settings?.practiceBatch);
  const gap = Number(settings?.practiceGapHours);
  const batchSize = PRACTICE_BATCH_CHOICES.includes(size) ? size : DEFAULT_PRACTICE_BATCH;
  const gapHours = PRACTICE_GAP_CHOICES.includes(gap) ? gap : DEFAULT_PRACTICE_GAP_HOURS;
  return { batchSize, gapHours, gapMs: gapHours * 60 * 60 * 1000 };
}

export function practiceBatchOf(settings = getSettings()) {
  return practiceBatchFrom(settings);
}

// Sound effects (win and lose sounds) and the spoken English after an answer. Small preferences, so they live in
// localStorage like the play settings. Missing values fall back to the defaults: sounds are on, at a moderate volume.
const SOUNDS_KEY = 'grammar-quest.sounds.v1';
export const SOUND_DEFAULTS = Object.freeze({
  enabled: true,
  win: true,
  lose: true,
  timeout: true,
  vibrate: true,
  // After a right or wrong answer, the English sentence in the result window is read aloud slowly.
  autoSpeak: true,
  volume: 0.6,
});

export function getSoundSettings() {
  try {
    const data = JSON.parse(localStorage.getItem(SOUNDS_KEY) ?? 'null');
    const stored = data && typeof data === 'object' ? data : {};
    const volume = Number(stored.volume);
    return {
      enabled: typeof stored.enabled === 'boolean' ? stored.enabled : SOUND_DEFAULTS.enabled,
      win: typeof stored.win === 'boolean' ? stored.win : SOUND_DEFAULTS.win,
      lose: typeof stored.lose === 'boolean' ? stored.lose : SOUND_DEFAULTS.lose,
      timeout: typeof stored.timeout === 'boolean' ? stored.timeout : SOUND_DEFAULTS.timeout,
      vibrate: typeof stored.vibrate === 'boolean' ? stored.vibrate : SOUND_DEFAULTS.vibrate,
      autoSpeak: typeof stored.autoSpeak === 'boolean' ? stored.autoSpeak : SOUND_DEFAULTS.autoSpeak,
      volume: Number.isFinite(volume) ? Math.min(1, Math.max(0, volume)) : SOUND_DEFAULTS.volume,
    };
  } catch {
    return { ...SOUND_DEFAULTS };
  }
}

// Preferred voices for the spoken English, in priority order. Each entry is part of a voice name
// (matched without case), so "Microsoft Aria Online (Natural)" also matches the full name in Edge.
const VOICES_KEY = 'grammar-quest.voices.v1';
// Chrome is the reference browser: Google US English first. Then the Microsoft Natural voices (only Edge has them),
// then the Windows voices on the device. A browser only shows the entries it has.
export const DEFAULT_VOICE_PRIORITY = Object.freeze([
  'Google US English',
  'Microsoft Aria Online (Natural)',
  'Microsoft Jenny Online (Natural)',
  'Microsoft Guy Online (Natural)',
  'Microsoft Zira',
  'Microsoft David',
  'Microsoft Mark',
]);

export function getVoicePriority() {
  try {
    const data = JSON.parse(localStorage.getItem(VOICES_KEY) ?? 'null');
    if (!Array.isArray(data)) return [...DEFAULT_VOICE_PRIORITY];
    return data.filter((name) => typeof name === 'string' && name.trim() !== '').map((name) => name.trim());
  } catch {
    return [...DEFAULT_VOICE_PRIORITY]; // unreadable value or no storage: use the default order
  }
}

export function saveVoicePriority(names) {
  try {
    localStorage.setItem(VOICES_KEY, JSON.stringify(names));
  } catch {
    // Storage full or disabled: the order then lasts only for this visit.
  }
}

// Voices the learner removed from the list in Settings. They are not used, and they can be added back.
const HIDDEN_VOICES_KEY = 'grammar-quest.voices-hidden.v1';

export function getHiddenVoices() {
  try {
    const data = JSON.parse(localStorage.getItem(HIDDEN_VOICES_KEY) ?? 'null');
    if (!Array.isArray(data)) return [];
    return data.filter((name) => typeof name === 'string' && name.trim() !== '').map((name) => name.trim());
  } catch {
    return []; // unreadable value or no storage: nothing is hidden
  }
}

export function saveHiddenVoices(names) {
  try {
    localStorage.setItem(HIDDEN_VOICES_KEY, JSON.stringify(names));
  } catch {
    // Storage full or disabled: the removal then lasts only for this visit.
  }
}

/** Saves some of the sound settings; the others keep their stored values. */
export function saveSoundSettings(changes) {
  const next = { ...getSoundSettings(), ...changes };
  try {
    localStorage.setItem(SOUNDS_KEY, JSON.stringify(next));
  } catch {
    // Storage full or disabled: the choice then lasts only for this visit.
  }
  return next;
}
