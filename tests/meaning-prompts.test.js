import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { flattenLesson } from '../js/bank/content.js';
import { normalizeAnswer } from '../js/engine/validator.js';
import { instructionFor } from '../js/ui/answer-widgets.js';

function dictationItems() {
  const dir = new URL('../content/evolve-1/', import.meta.url);
  const items = [];
  for (const file of readdirSync(dir).filter((name) => name.endsWith('.json'))) {
    const data = JSON.parse(readFileSync(new URL(file, dir), 'utf8'));
    const { questions } = flattenLesson(data, { book: data.book, lesson: data.lesson });
    for (const question of questions) {
      if (question.category === 'dictation' && question.hint) items.push(question);
    }
  }
  return items;
}

test('a meaning prompt belongs to one English answer', () => {
  const byHint = new Map();
  for (const question of dictationItems()) {
    const hint = question.hint.trim();
    if (!byHint.has(hint)) byHint.set(hint, new Set());
    byHint.get(hint).add(normalizeAnswer(question.expected_answer));
  }
  for (const [hint, answers] of byHint) {
    assert.equal(
      answers.size,
      1,
      `Meaning "${hint}" is shared by ${[...answers].join(', ')}`,
    );
  }
});

test('a meaning prompt does not talk about a blank on the screen', () => {
  for (const question of dictationItems()) {
    assert.equal(
      question.hint.includes('جای خالی'),
      false,
      `${question.expected_answer} hint looks like a fill-in instruction: ${question.hint}`,
    );
  }
});

test('meaning mode tells the learner to write the word for the meaning', () => {
  assert.equal(
    instructionFor({ category: 'dictation', presentation: 'meaning' }),
    'Write the English word for the meaning below.',
  );
});
