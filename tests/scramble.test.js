import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readingOrder, scrambleTokens } from '../js/engine/game-engine.js';
import { builderShowsMeaning } from '../js/bank/schema.js';

const sentence = ['This', 'couch', 'and', 'table', 'are', 'good', 'for', 'a', 'small', 'space.'];

/** Pairs that still sit next to each other in the same left-to-right order as the sentence. */
function keptPairs(tiles) {
  const at = new Map(sentence.map((tile, index) => [tile, index]));
  let pairs = 0;
  for (let i = 0; i < tiles.length - 1; i++) {
    if (at.get(tiles[i + 1]) === at.get(tiles[i]) + 1) pairs += 1;
  }
  return pairs;
}

test('tiles are mixed once away from the sentence, and neighbors do not stay neighbors', () => {
  // A random source that always picks the first slot. The shuffle must still not give the sentence back.
  const tiles = scrambleTokens(sentence, () => 0);
  assert.deepEqual([...tiles].sort(), [...sentence].sort());
  assert.notDeepEqual(tiles, sentence);
  assert.equal(keptPairs(tiles), 0);
});

test('each showing can mix the tiles differently', () => {
  const orders = new Set();
  for (let i = 0; i < 20; i++) orders.add(scrambleTokens(sentence).join('|'));
  assert.ok(orders.size > 1);
});

test('a stored bank is put back into sentence order before it is mixed', () => {
  const bank = ['name', 'Ali.', 'My', 'first', 'is'];
  assert.deepEqual(readingOrder(bank, 'My first name is Ali.'), ['My', 'first', 'name', 'is', 'Ali.']);
});

test('a bank that is not the sentence is left as stored', () => {
  const bank = ['One', 'extra'];
  assert.deepEqual(readingOrder(bank, 'One tile only'), bank);
});

test('a sentence builder of five or more words shows its Persian meaning', () => {
  const item = (answer, translation = 'معنی') => ({
    category: 'sentence_builder',
    expected_answer: answer,
    translation,
  });
  assert.equal(builderShowsMeaning(item('This is my teacher.')), false);
  assert.equal(builderShowsMeaning(item('My first name is Ali.')), true);
  assert.equal(builderShowsMeaning(item('My first name is Ali.', '  ')), false);
  assert.equal(
    builderShowsMeaning({ category: 'quick_translation', expected_answer: 'My first name is Ali.', translation: 'معنی' }),
    false,
  );
});
