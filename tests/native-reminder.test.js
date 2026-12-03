import { test } from 'node:test';
import assert from 'node:assert/strict';
import { reminderIntentUrl, ANDROID_PACKAGE } from '../js/ui/native-reminder.js';

test('the reminder intent names this app and the time', () => {
  assert.equal(
    reminderIntentUrl(1_700_000_000_000),
    `intent://reminder?at=1700000000000#Intent;scheme=englishquest;package=${ANDROID_PACKAGE};end`,
  );
});

test('a missing time cancels the reminder', () => {
  assert.match(reminderIntentUrl(null), /at=0#Intent/);
  assert.match(reminderIntentUrl(Number.NaN), /at=0#Intent/);
});
