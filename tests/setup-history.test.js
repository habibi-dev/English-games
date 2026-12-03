import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openingScreen, parentSetupStep, setupHistoryStates, setupStepKey } from '../js/ui/setup-history.js';

test('a remembered unit opens on book series, then the book, the unit, and its lessons', () => {
  const states = setupHistoryStates(
    { name: 'lesson', book: 'evolve-1', unit: 'evolve-1/unit-01' },
    'evolve',
  );
  assert.deepEqual(
    states.map((entry) => entry.setup),
    [
      { name: 'series', depth: 0, from: null },
      { name: 'book', series: 'evolve', depth: 1, from: setupStepKey({ name: 'series' }) },
      { name: 'unit', book: 'evolve-1', depth: 2, from: setupStepKey({ name: 'book', series: 'evolve' }) },
      {
        name: 'lesson',
        book: 'evolve-1',
        unit: 'evolve-1/unit-01',
        depth: 3,
        from: setupStepKey({ name: 'unit', book: 'evolve-1' }),
      },
    ],
  );
});

test('a remembered book with no unit stops at the unit list, with book series behind it', () => {
  const states = setupHistoryStates({ name: 'unit', book: 'evolve-1' }, 'evolve');
  assert.deepEqual(
    states.map((entry) => entry.setup.name),
    ['series', 'book', 'unit'],
  );
  assert.equal(states[0].setup.depth, 0);
  assert.equal(states[0].setup.from, null);
  assert.equal(states[1].setup.from, 'series|||');
  assert.equal(states[2].setup.from, 'book|evolve||');
});

test('the first visit is only the series screen', () => {
  const states = setupHistoryStates({ name: 'series' });
  assert.deepEqual(states.map((entry) => entry.setup), [{ name: 'series', depth: 0, from: null }]);
});

test('openingScreen keeps the picker screens and drops pages inside a lesson', () => {
  assert.deepEqual(openingScreen({ name: 'lesson', book: 'evolve-1', unit: 'evolve-1/unit-01', depth: 0 }), {
    name: 'lesson',
    book: 'evolve-1',
    unit: 'evolve-1/unit-01',
  });
  assert.equal(openingScreen({ name: 'words', book: 'evolve-1', unit: 'evolve-1/unit-01' }), null);
  assert.equal(openingScreen({ name: 'lesson', book: 'evolve-1' }), null);
});

test('parentSetupStep climbs the book hierarchy, not the visit path', () => {
  assert.equal(parentSetupStep({ name: 'series' }), null);
  assert.deepEqual(parentSetupStep({ name: 'book', series: 'evolve' }), { name: 'series' });
  assert.deepEqual(parentSetupStep({ name: 'unit', book: 'evolve-1' }, 'evolve'), {
    name: 'book',
    series: 'evolve',
  });
  assert.deepEqual(parentSetupStep({ name: 'lesson', book: 'evolve-1', unit: 'evolve-1/unit-01' }), {
    name: 'unit',
    book: 'evolve-1',
  });
  assert.deepEqual(
    parentSetupStep({ name: 'hub', book: 'evolve-1', unit: 'evolve-1/unit-01', lessons: ['evolve-1/1'] }),
    { name: 'lesson', book: 'evolve-1', unit: 'evolve-1/unit-01' },
  );
  assert.deepEqual(parentSetupStep({ name: 'hub', book: 'evolve-1', unit: null, lessons: ['a', 'b'] }), {
    name: 'unit',
    book: 'evolve-1',
  });
  assert.deepEqual(
    parentSetupStep({
      name: 'words',
      book: 'evolve-1',
      unit: 'evolve-1/unit-01',
      lessons: ['evolve-1/1'],
    }),
    { name: 'hub', book: 'evolve-1', unit: 'evolve-1/unit-01', lessons: ['evolve-1/1'] },
  );
  assert.deepEqual(
    parentSetupStep({
      name: 'settings',
      book: 'evolve-1',
      unit: 'evolve-1/unit-01',
      lessons: ['evolve-1/1'],
    }),
    { name: 'hub', book: 'evolve-1', unit: 'evolve-1/unit-01', lessons: ['evolve-1/1'] },
  );
});
