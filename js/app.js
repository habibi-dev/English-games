// App entry point: loads the course content (content/index.json), routes between screens, registers the service worker.

import { syncContent } from './bank/repository.js';
import { renderPlay, isGameInProgress, setTabMode, startFromNav, confirmLeaveGame, endGame } from './ui/play.js';
// handleAppBack is registered on window by play.js for the Android back key.
import { renderReports } from './ui/reports.js';
import { renderAdmin } from './ui/admin.js';
import { h, toast, fa, scrollToTop } from './ui/dom.js';
import { keepAppFeel } from './ui/native-feel.js';
import './ui/app-update.js';
import { unlockSounds } from './ui/sounds.js';

// Behaves like an app: no zoom, no browser menus on long press (see native-feel.js).
keepAppFeel();
import { endMission } from './progress/activity.js';
import { refreshPracticeReminder } from './ui/reminders.js';

// Browsers only allow sound after a tap: the first tap anywhere prepares the sound effects.
document.addEventListener('pointerdown', unlockSounds, { once: true });

// The app puts every screen at the top itself (see scrollToTop). The browser must not restore an old scroll position
// when the back button moves between history entries, or the results would open part-way down.
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

// Closing or reloading the page ends a running mission, so its time up to now is kept.
window.addEventListener('pagehide', () => endMission());

// The Android reminder opens the app on Play, with the due list read at this moment.
// A mission that is already on screen stays as it is. A tap during startup waits until the lessons are loaded.
let appReady = false;

function openPracticeFromReminder() {
  if (!appReady) {
    window.__egqOpenPracticePending = true;
    return;
  }
  window.__egqOpenPracticePending = false;
  if (isGameInProgress()) return;
  goTab('#/play');
}

window.__egqOpenPractice = openPracticeFromReminder;
window.addEventListener('egq-practice-due', openPracticeFromReminder);

const views = {
  play: renderPlay,
  reports: renderReports,
  admin: renderAdmin,
};

const root = document.getElementById('app');
let cleanup = null;
let routeToken = 0;
// Keep the last Play and Reports trees in memory so switching tabs can show them right away (listeners stay live).
let currentView = 'play';
const keptDom = { play: null, reports: null };

async function route() {
  const token = ++routeToken;
  cleanup?.();
  cleanup = null;

  const detached = root.firstElementChild;
  if (detached && (currentView === 'play' || currentView === 'reports')) {
    keptDom[currentView] = detached;
  }
  root.replaceChildren();

  const [name = 'play', ...rest] = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  const viewName = views[name] ? name : 'play';

  if (keptDom[viewName]) {
    root.replaceChildren(keptDom[viewName]);
    keptDom[viewName] = null;
    scrollToTop();
  }

  currentView = viewName;

  document.querySelectorAll('[data-nav]').forEach((link) => {
    link.classList.toggle('active', link.dataset.nav === viewName);
  });
  // The setup screens switch the bar to its Play mode themselves (see setTabMode in play.js).
  setTabMode('home');

  try {
    const result = await views[viewName](root, rest);
    if (token !== routeToken) {
      if (typeof result === 'function') result();
      return;
    }
    cleanup = typeof result === 'function' ? result : null;
    // Every screen opens at the top of the page, whatever the scroll was on the screen before.
    scrollToTop();
  } catch (error) {
    console.error(error);
    root.replaceChildren(
      h('div', { class: 'card error-box' }, h('strong', {}, 'Error displaying this page.'), h('p', {}, error.message)),
    );
  }
}

/** Switch the main tab without stacking it on the back path (Back should climb parents, not old tabs). */
function goTab(hash) {
  const target = hash.startsWith('#') ? hash : `#/${hash}`;
  if (location.hash === target || (target === '#/play' && (location.hash === '' || location.hash === '#'))) {
    route();
    return;
  }
  history.replaceState(history.state, '', target);
  route();
}

// Bottom Play tab. On the Difficulty step it reads "Play" and starts the mission (see setTabMode in play.js).
// Everywhere else it reads "Home" and goes to the first screen; during a mission it asks first.
document.querySelectorAll('[data-nav="play"]').forEach((link) => {
  link.addEventListener('click', async (event) => {
    event.preventDefault();
    if (startFromNav()) return;
    if (isGameInProgress()) {
      if (await confirmLeaveGame()) endGame();
      return;
    }
    goTab('#/play');
  });
});

// Logo and title: always back to the main (play) screen, from any screen.
// During a mission it asks first (see confirmLeaveGame in play.js) and then ends the mission on the spot.
// Otherwise the click is handled here for every case: if the hash is already #/play (for example on the results
// screen), the browser would not fire hashchange, so the view is re-rendered directly.
document.querySelector('.brand-home')?.addEventListener('click', async (event) => {
  event.preventDefault();
  if (isGameInProgress()) {
    if (await confirmLeaveGame()) endGame();
    return;
  }
  goTab('#/play');
});

// Top-right Settings: leave a running game after asking, otherwise open Settings (replace, not stack).
document.querySelector('.topbar-admin')?.addEventListener('click', async (event) => {
  event.preventDefault();
  if (isGameInProgress()) {
    if (await confirmLeaveGame()) endGame();
    return;
  }
  const href = event.currentTarget.getAttribute('href') ?? '#/admin';
  goTab(href);
});

// Reports and the other tabs: leaving a running game asks first, like the logo does.
// Tab changes replace the history entry so Back does not replay Play → Reports → Settings.
document.querySelectorAll('[data-nav]:not([data-nav="play"]):not(.topbar-admin)').forEach((link) => {
  link.addEventListener('click', async (event) => {
    event.preventDefault();
    if (isGameInProgress()) {
      if (!(await confirmLeaveGame())) return;
    }
    const target = link.getAttribute('href') ?? `#/${link.dataset.nav}`;
    goTab(target);
  });
});

async function applyContentSync() {
  try {
    const { loaded, errors, offline } = await syncContent();
    if (loaded.length) {
      const total = loaded.reduce((sum, lesson) => sum + lesson.count, 0);
      toast(`${fa(total)} questions loaded from new lessons.`);
    }
    if (!offline) {
      errors.forEach((e) => toast(`Lesson ${e.lesson}: ${e.message}`, 'error'));
    }
  } catch (error) {
    console.error(error);
    toast(`Failed to load lesson content: ${error.message}`, 'error');
  }
}

async function boot() {
  root.replaceChildren(h('p', { class: 'loading' }, 'Preparing lessons…'));

  await applyContentSync();
  window.addEventListener('online', () => {
    applyContentSync();
  });

  window.addEventListener('hashchange', route);
  window.addEventListener('egq-route', route);
  await route();

  // Ask the browser to keep stored progress (best effort; ignored where unsupported).
  navigator.storage?.persist?.()?.catch?.(() => {});
  // One reminder for the next real practice. Opening the app, or coming back to it, lines the alarm up again.
  const keepReminder = () => refreshPracticeReminder().catch(() => {});
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return;
    keepReminder();
  });
  // The Android app ships its own files and stores lessons itself, so it does not use the site worker.
  if (window.EGQ_ANDROID) keepReminder();
  if (!window.EGQ_ANDROID && 'serviceWorker' in navigator) {
    // An app that was already open runs the old code until it reloads. When a new version takes over, the page
    // reloads once onto it (not during a game, so the learner does not lose the question on screen).
    const hadOldVersion = Boolean(navigator.serviceWorker.controller);
    let reloadingForUpdate = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadOldVersion || reloadingForUpdate) return;
      if (isGameInProgress()) return;
      reloadingForUpdate = true;
      window.location.reload();
    });
    navigator.serviceWorker
      .register('./sw.js')
      .then((registration) => {
        // Keep the one Chrome reminder lined up with the next practice, when permission is already on.
        keepReminder();
        // Check for a new version each time the app comes back to the front (a phone may have been closed for days).
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState !== 'visible') return;
          registration.update().catch(() => {});
          if (navigator.onLine) applyContentSync();
        });
      })
      .catch((error) => console.warn('Service worker:', error));
  }

  appReady = true;
  // Cold start from the reminder already opens Play. A restored page on another screen is sent there.
  if (window.__egqOpenPracticePending && location.hash && location.hash !== '#/play') openPracticeFromReminder();
}

boot();
