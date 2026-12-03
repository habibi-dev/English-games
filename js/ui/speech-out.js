// Text-to-speech for the spoken English with the browser's voices. The voices are tried in the order of the list in
// Settings. A voice that does not start in time, or fails, hands over to the next voice in the list.
//
// Pronunciation depends on context: "live" is /lɪv/ in "They live here" but /laɪv/ alone.
// So words are spoken inside their sentence whenever possible, and never cut into single words.

import { h, keepFocus } from './dom.js';
import { splitPrompt } from './prompt.js';
import { getHiddenVoices, getVoicePriority } from '../storage/settings.js';

// Controls that read something aloud. Pressing one of them shows the loading cursor until the sound starts.
const SPEAK_TRIGGER = '.speak, .q-speak, .gloss-word, .gloss-chip';
const LOADING_LIMIT_MS = 6000;
let pendingTrigger = null;

if (typeof document !== 'undefined') {
  // Runs before the button's own click handler, which calls speak() synchronously.
  // The mark is cleared right after the click, so a speak call from anywhere else never uses it.
  document.addEventListener(
    'click',
    (event) => {
      const trigger = event.target instanceof Element ? event.target.closest(SPEAK_TRIGGER) : null;
      pendingTrigger = trigger;
      setTimeout(() => {
        if (pendingTrigger === trigger) pendingTrigger = null;
      }, 0);
    },
    true,
  );
}

const NORMAL_RATE = 0.9;
const SLOW_RATE = 0.55;
// A voice that fails is left out for this long before it is tried again.
const BLOCK_MS = 5 * 60 * 1000;
// An online voice that has not started by this time is treated as unreachable (for example, no internet).
const ONLINE_START_LIMIT_MS = 3000;

function hostWindow() {
  if (typeof window !== 'undefined') return window;
  return typeof globalThis !== 'undefined' ? globalThis.window ?? null : null;
}

function browserCanSpeak() {
  const host = hostWindow();
  return Boolean(host && 'speechSynthesis' in host && typeof SpeechSynthesisUtterance === 'function');
}

/** The Android app speaks with the phone's own voice. The page still draws the same play bar. */
export function usesDeviceSpeech() {
  const host = hostWindow();
  return host?.EGQ_ANDROID === true && typeof host.EnglishQuestNative?.speak === 'function';
}

export function canSpeak() {
  return usesDeviceSpeech() || browserCanSpeak();
}

// True when the voice has exactly this locale (en-US), so a British en-GB voice is not an en-US voice.
// Some phones report the locale with an underscore (en_US), so both forms are accepted.
function sameLang(voice, lang) {
  return (voice.lang ?? '').replace('_', '-').toLowerCase() === lang.toLowerCase();
}

function browserVoices() {
  return typeof window !== 'undefined' && window.speechSynthesis ? window.speechSynthesis.getVoices() : [];
}

/** The voices of this browser for exactly `lang` (for example 'en-US'). Empty until the browser has loaded them. */
export function installedVoices(lang = 'en-US') {
  return browserVoices().filter((v) => sameLang(v, lang));
}

/** Every browser voice the learner can use for `lang`. `online` voices need internet. */
export function voiceCandidates(lang = 'en-US') {
  return installedVoices(lang).map((voice) => ({
    name: voice.name,
    online: !voice.localService,
    voice,
  }));
}

/** True when the candidate is the entry `entry` of the priority list (names are matched without case). */
export function matchesEntry(candidate, entry) {
  return candidate.name.toLowerCase().includes(entry.toLowerCase());
}

// Voices that failed recently: name -> the time until they may be tried again.
const blockedUntil = new Map();

function isUsable(candidate) {
  if (!candidate.online) return true;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return false;
  return Date.now() >= (blockedUntil.get(candidate.name) ?? 0);
}

/**
 * The voices to try for `lang`, in order: the entries of the list in Settings first, then the other voices
 * (online before local). Voices that failed recently, and online voices while offline, are left out.
 */
export function voiceChain(lang = 'en-US') {
  const hidden = getHiddenVoices();
  const candidates = voiceCandidates(lang).filter((c) => !hidden.some((entry) => matchesEntry(c, entry)));
  const listed = [];
  for (const entry of getVoicePriority()) {
    const found = candidates.find((c) => !listed.includes(c) && matchesEntry(c, entry));
    if (found) listed.push(found);
  }
  const rest = candidates.filter((c) => !listed.includes(c));
  const ordered = [...listed, ...rest.filter((c) => c.online), ...rest.filter((c) => !c.online)];
  const usable = ordered.filter(isUsable);
  // Nothing usable: the browser's own default voice.
  return usable.length > 0 ? usable : [{ name: 'browser default', online: false, voice: null }];
}

/** True when the device can speak `lang`. Persian voices are not installed everywhere. */
export function hasSpeechVoice(lang) {
  if (usesDeviceSpeech()) return String(lang).toLowerCase().startsWith('en');
  return canSpeak() && voiceCandidates(lang).length > 0;
}

// The attempt that is running now. Stop ends it quietly (no onEnd), so the next line does not start.
let stopCurrent = null;
let nativeSeq = 0;
let nativeJob = null;

function stopPlayback() {
  const stop = stopCurrent;
  stopCurrent = null;
  stop?.();
  if (usesDeviceSpeech()) hostWindow().EnglishQuestNative.stop();
  else if (browserCanSpeak()) window.speechSynthesis.cancel();
}

/**
 * The Android app has no browser voice, so the phone's own voice reads the line.
 * onEnd runs when the line finishes, which is what moves the play bar to the next word.
 */
function speakNative(text, { slow = false, onStart, onEnd, lang = 'en-US' } = {}) {
  stopPlayback();
  const id = ++nativeSeq;
  const trigger = pendingTrigger;
  pendingTrigger = null;
  let settled = false;
  let loadingTimer = null;
  const stopLoading = () => {
    clearTimeout(loadingTimer);
    trigger?.classList.remove('loading');
  };
  trigger?.classList.add('loading');
  loadingTimer = setTimeout(stopLoading, LOADING_LIMIT_MS);

  const finish = (callEnd) => {
    if (settled) return;
    settled = true;
    stopLoading();
    stopCurrent = null;
    if (nativeJob?.id === id) nativeJob = null;
    if (callEnd) onEnd?.();
  };

  const host = hostWindow();
  nativeJob = { id, text: String(text), slow: Boolean(slow), lang, paused: false };
  host.__egqNativeSpeak = {
    start(got) {
      if (Number(got) !== id || settled) return;
      stopLoading();
      onStart?.();
    },
    end(got, reason) {
      if (Number(got) !== id || settled) return;
      if (reason === 'stopped') return;
      finish(true);
    },
  };
  stopCurrent = () => finish(false);
  host.EnglishQuestNative.speak(String(text), slow ? 'slow' : 'normal', String(id), lang);
  return true;
}

/**
 * Reads `text` aloud as one utterance. The voices are tried in the order of the list (see voiceChain).
 * `slow` lowers the speed but keeps the words together. `candidate` plays one given voice only (the Settings preview).
 * `onStart` / `onEnd` let the caller show a "speaking" state on its button.
 */
export function speak(text, { slow = false, onStart, onEnd, lang = 'en-US', candidate = null } = {}) {
  if (!text) return false;
  if (usesDeviceSpeech()) return speakNative(text, { slow, onStart, onEnd, lang });
  if (!browserCanSpeak()) return false;

  stopPlayback(); // do not queue several readings when the learner taps quickly

  // The control the learner just pressed (if any). It shows a loading cursor until the sound starts.
  const trigger = pendingTrigger;
  pendingTrigger = null;
  let loadingTimer = null;
  const stopLoading = () => {
    clearTimeout(loadingTimer);
    trigger?.classList.remove('loading');
  };
  trigger?.classList.add('loading');
  // Safety net: if nothing starts, the cursor must not stay in loading state.
  loadingTimer = setTimeout(stopLoading, LOADING_LIMIT_MS);

  const chain = candidate ? [candidate] : voiceChain(lang);

  // Tries chain[index]. When every voice has failed, the caller still gets onEnd, and the error is logged.
  const attempt = (index, lastError = null) => {
    if (index >= chain.length) {
      stopLoading();
      onEnd?.();
      if (lastError) console.warn('Speech synthesis error:', lastError);
      return;
    }
    const current = chain[index];
    let started = false;
    let settled = false;
    let startTimer = null;

    const begin = () => {
      if (settled) return;
      started = true;
      clearTimeout(startTimer);
      stopLoading();
      onStart?.();
    };
    const finish = () => {
      if (settled) return;
      settled = true;
      clearTimeout(startTimer);
      stopCurrent = null;
      stopLoading();
      onEnd?.();
    };
    // Stopped from outside (cancel, skip, leaving the screen): end quietly, so the next line does not run.
    const cancelled = () => {
      if (settled) return;
      settled = true;
      clearTimeout(startTimer);
      stopCurrent = null;
      stopLoading();
    };
    // The voice failed before it started: block it (if it is online) and try the next voice.
    const handOver = (error) => {
      if (settled) return;
      settled = true;
      clearTimeout(startTimer);
      stopCurrent = null;
      if (current.online) blockedUntil.set(current.name, Date.now() + BLOCK_MS);
      window.speechSynthesis.cancel(); // the failed utterance may still be queued
      attempt(index + 1, error);
    };
    // The voice failed after it had started: end as before (onEnd and a warning).
    const failedAfterStart = (error) => {
      if (settled) return;
      settled = true;
      clearTimeout(startTimer);
      stopCurrent = null;
      stopLoading();
      onEnd?.();
      console.warn('Speech synthesis error:', error);
    };

    stopCurrent = cancelled;

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang;
    utterance.rate = slow ? SLOW_RATE : NORMAL_RATE;
    if (current.voice) utterance.voice = current.voice;
    utterance.onstart = begin;
    utterance.onend = finish;
    utterance.onerror = (event) => {
      // cancel() / skip must not run the next line — only real playback completion should call onEnd.
      if (event.error === 'interrupted' || event.error === 'canceled') {
        cancelled();
        return;
      }
      if (started) failedAfterStart(event.error);
      else handOver(event.error);
    };
    if (current.online) startTimer = setTimeout(() => handOver('timeout'), ONLINE_START_LIMIT_MS);
    window.speechSynthesis.speak(utterance);
  };

  attempt(0);
  return true;
}

/** Stops any reading in progress, for example when the learner leaves the result window. */
export function stopSpeaking() {
  stopPlayback();
}

export function pauseSpeaking() {
  if (usesDeviceSpeech()) {
    if (nativeJob && !nativeJob.paused) {
      nativeJob.paused = true;
      hostWindow().EnglishQuestNative.stop();
      return true;
    }
    return false;
  }
  if (browserCanSpeak() && window.speechSynthesis.speaking && !window.speechSynthesis.paused) {
    window.speechSynthesis.pause();
    return true;
  }
  return false;
}

export function resumeSpeaking() {
  if (usesDeviceSpeech()) {
    if (!nativeJob?.paused) return false;
    nativeJob.paused = false;
    const job = nativeJob;
    hostWindow().EnglishQuestNative.speak(job.text, job.slow ? 'slow' : 'normal', String(job.id), job.lang);
    return true;
  }
  if (browserCanSpeak() && window.speechSynthesis.paused) {
    window.speechSynthesis.resume();
    return true;
  }
  return false;
}

// Static SVG markup (no user input), so setting it as innerHTML is safe.
const SPEAKER_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>`;
const SLOW_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M6 2h12"/><path d="M6 22h12"/><path d="M7 2v4a5 5 0 0 0 2.5 4.33L12 12l2.5-1.67A5 5 0 0 0 17 6V2"/><path d="M7 22v-4a5 5 0 0 1 2.5-4.33L12 12l2.5 1.67A5 5 0 0 1 17 18v4"/></svg>`;

function speakIconButton(label, icon, onclick, variant) {
  const glyph = h('span', { class: 'speak-glyph' });
  glyph.innerHTML = icon;
  return keepFocus(
    h(
      'button',
      {
        type: 'button',
        class: `btn ghost small speak speak-icon ${variant}`,
        title: label,
        'aria-label': label,
        onclick,
      },
      glyph,
    ),
  );
}

// Filled play triangle, for listening questions.
// The viewBox is shifted so the triangle's own box (x 8 to 20.4) is centred in the icon.
const PLAY_ICON = `<svg viewBox="2.2 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M8 5.14v13.72a1 1 0 0 0 1.52.85l10.9-6.86a1 1 0 0 0 0-1.7L9.52 4.29A1 1 0 0 0 8 5.14z"/></svg>`;

/**
 * Speak button for the question sentence. Returns null when the browser cannot speak.
 * It reads the sentence in its context (never the blank, see contextSentence).
 * `big` is the play button of a listening question (the only thing the learner sees).
 */
export function questionSpeakButton(text, { big = false, lang = 'en-US', label } = {}) {
  if (!canSpeak() || !text) return null;
  // A non-English sentence needs an installed voice of its own; otherwise the button is not offered.
  if (lang !== 'en-US' && !hasSpeechVoice(lang)) return null;
  const glyph = h('span', { class: 'speak-glyph' });
  glyph.innerHTML = big ? PLAY_ICON : SPEAKER_ICON;
  const button = keepFocus(
    h(
      'button',
      {
        type: 'button',
        class: big ? 'q-speak q-speak-big' : 'q-speak',
        title: label ?? (big ? 'Play' : 'Read aloud'),
        'aria-label': label ?? (big ? 'Play sentence' : 'Read the sentence aloud'),
        onclick: () =>
          speak(text, {
            lang,
            onStart: () => button.classList.add('speaking'),
            onEnd: () => button.classList.remove('speaking'),
          }),
      },
      glyph,
    ),
  );
  return button;
}

/**
 * Small play button that only speaks `text`. It never submits anything, so the learner can listen to
 * every option and then choose. Returns null when the browser cannot speak.
 */
export function playButton(text, label = 'Play') {
  if (!canSpeak() || !text) return null;
  // Same look as the sentence's read-aloud button, so every audio control in a question matches.
  const glyph = h('span', { class: 'speak-glyph' });
  glyph.innerHTML = SPEAKER_ICON;
  const button = keepFocus(
    h(
      'button',
      {
        type: 'button',
        class: 'q-speak',
        title: label,
        'aria-label': label,
        onclick: () =>
          speak(text, {
            onStart: () => button.classList.add('speaking'),
            onEnd: () => button.classList.remove('speaking'),
          }),
      },
      glyph,
    ),
  );
  return button;
}

// Speech bubble: "say it inside the sentence".
const SENTENCE_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>`;
const KIND_ICON = { normal: SPEAKER_ICON, slow: SLOW_ICON, sentence: SENTENCE_ICON };

/**
 * A control bar of icon buttons with a "Play audio" label, used under a word tip.
 * Each action: { kind: 'normal' | 'slow' | 'sentence', label, onclick }. Null actions are skipped.
 * Returns null when the browser cannot speak.
 */
export function speakBar(actions) {
  if (!canSpeak()) return null;
  return h(
    'span',
    { class: 'speak-buttons speak-bar' },
    ...actions.filter(Boolean).map(({ kind, label, onclick }) => speakIconButton(label, KIND_ICON[kind], onclick, kind)),
  );
}

/** Normal and slow read-aloud buttons (icon only, with tooltips). Returns null when the browser cannot speak. */
export function speakButtons(text, { label = 'Read aloud' } = {}) {
  if (!canSpeak() || !text) return null;
  return h(
    'span',
    { class: 'speak-buttons' },
    speakIconButton(label, SPEAKER_ICON, () => speak(text), 'normal'),
    speakIconButton('Read slowly', SLOW_ICON, () => speak(text, { slow: true }), 'slow'),
  );
}

// Filled square, the Stop control while something is being read aloud.
const STOP_ICON = `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>`;

/**
 * One speak-style icon button with its own action, looking like the read-aloud buttons of the lesson.
 * kind: 'normal' (speaker), 'slow' (slow speaker) or 'stop' (square). Null when the browser cannot speak.
 */
export function speakActionButton(kind, label, onclick) {
  if (!canSpeak()) return null;
  const icon = kind === 'stop' ? STOP_ICON : kind === 'slow' ? SLOW_ICON : SPEAKER_ICON;
  return speakIconButton(label, icon, onclick, kind === 'slow' ? 'slow' : 'normal');
}

/**
 * The English sentence a glossary word sits in, as the learner sees it on screen.
 * Returns null when there is no English on screen, or when a blank ("___") is still in it,
 * because speaking that would give the answer away.
 */
export function contextSentence(question) {
  const text = String(question.question ?? '');
  if (text.includes('___')) return null;
  // Only the English part: the Persian words around it are not spoken as English.
  return splitPrompt(text).sentence || null;
}

/**
 * The complete English sentence of a question, once it is answered.
 * For a fill-in-the-blank item ("I ___ a student."), the blank is filled with the expected answer.
 * Only the English part is used: the Persian instruction ("جای خالی را کامل کن: ") is not part of the sentence.
 * Otherwise the expected answer is already the full sentence.
 */
export function completeSentence(question) {
  const expected = String(question.expected_answer ?? '').trim();
  const english = splitPrompt(String(question.question ?? '')).sentence;
  if (!english.includes('___')) return expected;
  // "It ___ ." becomes "It eats." (no space before the final punctuation).
  return english.replace('___', expected).replace(/\s+([.!?,;:])/g, '$1').trim();
}
