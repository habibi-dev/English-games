// The Android app asks the page to show the update card, so it matches the rest of the app.
import { h } from './dom.js';

window.egqOfferUpdate = function (versionName, versionCode) {
  if (document.querySelector('.update-offer')) return;
  const finish = (accept) => {
    overlay.remove();
    const bridge = window.EnglishQuestNative;
    if (!bridge) return;
    if (accept) bridge.acceptUpdate();
    else bridge.skipUpdate(String(versionCode));
  };
  const overlay = h(
    'div',
    { class: 'dialog-overlay' },
    h(
      'div',
      {
        class: 'dialog-card update-offer',
        role: 'dialog',
        'aria-modal': 'true',
        'aria-labelledby': 'update-title',
      },
      h('div', { class: 'update-badge', dir: 'ltr' }, String(versionName)),
      h('h3', { id: 'update-title', class: 'dialog-title' }, 'A new version is ready'),
      h(
        'p',
        { class: 'dialog-message' },
        'Download it now, then install it. Skip keeps this version until a newer one is published.',
      ),
      h(
        'div',
        { class: 'dialog-actions' },
        h('button', { type: 'button', class: 'btn primary', onclick: () => finish(true) }, 'Download and install'),
        h('button', { type: 'button', class: 'update-skip', onclick: () => finish(false) }, 'Skip this version'),
      ),
    ),
  );
  document.body.append(overlay);
};
