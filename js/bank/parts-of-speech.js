// Dictionary-style part-of-speech labels for vocabulary words.
// Stored on each vocabulary entry as `pos` (for example "n.", "v.", "adj.").

/** @type {ReadonlyArray<{ code: string, label: string }>} */
export const POS_ENTRIES = Object.freeze([
  { code: 'n.', label: 'Noun' },
  { code: 'v.', label: 'Verb' },
  { code: 'adj.', label: 'Adjective' },
  { code: 'adv.', label: 'Adverb' },
  { code: 'prep.', label: 'Preposition' },
  { code: 'conj.', label: 'Conjunction' },
  { code: 'pron.', label: 'Pronoun' },
  { code: 'det.', label: 'Determiner' },
  { code: 'interj.', label: 'Interjection' },
  { code: 'num.', label: 'Number' },
  { code: 'phr.', label: 'Phrase' },
]);

const byCode = new Map(POS_ENTRIES.map((entry) => [entry.code, entry]));

/** Allowed `pos` values on vocabulary entries. */
export const POS_CODES = Object.freeze(POS_ENTRIES.map((entry) => entry.code));

/**
 * Normalizes a stored or typed POS value to a known code, or '' when unknown/empty.
 * Accepts both "n." and "n" / "noun".
 */
export function normalizePos(value) {
  const raw = String(value ?? '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '');
  if (!raw) return '';
  if (byCode.has(raw)) return raw;
  if (byCode.has(`${raw}.`)) return `${raw}.`;
  const aliases = {
    noun: 'n.',
    verb: 'v.',
    adjective: 'adj.',
    adverb: 'adv.',
    preposition: 'prep.',
    conjunction: 'conj.',
    pronoun: 'pron.',
    determiner: 'det.',
    article: 'det.',
    interjection: 'interj.',
    number: 'num.',
    numeral: 'num.',
    phrase: 'phr.',
    expression: 'phr.',
  };
  return aliases[raw] ?? '';
}

/** Full English name for a POS code (for tooltips / aria). */
export function posLabel(code) {
  return byCode.get(normalizePos(code))?.label ?? '';
}

/** Short badge text shown next to a word (the dictionary abbreviation). */
export function posBadge(code) {
  return normalizePos(code);
}

/** CSS modifier key without the trailing dot (n, v, adj, …). */
export function posClassKey(code) {
  const normalized = normalizePos(code);
  return normalized ? normalized.replace(/\.$/, '') : '';
}
