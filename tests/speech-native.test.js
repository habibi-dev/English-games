import { test } from 'node:test';
import assert from 'node:assert/strict';

test('the Android shell can speak, so the word play bar is shown', async () => {
  const spoken = [];
  globalThis.window = {
    EGQ_ANDROID: true,
    EnglishQuestNative: {
      speak(text, pace, id) {
        spoken.push({ text, pace, id });
        queueMicrotask(() => globalThis.window.__egqNativeSpeak?.end(Number(id), 'done'));
      },
      stop() {},
    },
  };
  try {
    const { canSpeak, usesDeviceSpeech, speak } = await import('../js/ui/speech-out.js');
    assert.equal(usesDeviceSpeech(), true);
    assert.equal(canSpeak(), true);
    let ended = false;
    assert.equal(speak('chair', { onEnd: () => { ended = true; } }), true);
    assert.equal(spoken[0].text, 'chair');
    assert.equal(spoken[0].pace, 'normal');
    await new Promise((resolve) => setTimeout(resolve, 0));
    assert.equal(ended, true);
  } finally {
    delete globalThis.window;
  }
});
