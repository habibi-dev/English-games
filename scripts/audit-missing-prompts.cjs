/**
 * Find practice items whose instruction needs a source sentence but none is shown.
 *
 * Shown sources:
 * - English (Latin) inside `question` (split by prompt.js)
 * - `incorrect_sentence` for grammar_correction (answer widget)
 *
 * Not shown: prompt_sentence or any other custom field.
 */
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..', 'content');

function walkJson(dir, out = []) {
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name);
    const st = fs.statSync(full);
    if (st.isDirectory()) walkJson(full, out);
    else if (name.endsWith('.json') && name !== 'index.json') out.push(full);
  }
  return out;
}

const HAS_LATIN = /\p{Script=Latin}/u;

/** Instructions that need a source English sentence on screen. */
const NEEDS_SOURCE = [
  /تبدیل کن/,
  /منفی کن/,
  /سؤالی کن/,
  /سوالی کن/,
  /پاسخ کوتاه/,
  /اصلاح کن/,
  /درست کن/,
  /غلط را/,
  /اشتباه را/,
  /به سؤال/,
  /به سوال/,
  /جمله را منفی/,
  /جمله را سؤالی/,
  /جمله را سوالی/,
  /این جمله/,
  /این سؤال/,
  /این سوال/,
  /به این/,
  /Change the sentence/i,
  /Make .+ negative/i,
  /Turn .+ into/i,
  /Correct the/i,
];

function needsSource(question, type) {
  if (type === 'grammar_correction') return true;
  if (type === 'positive_negative_question') return true;
  const q = question || '';
  return NEEDS_SOURCE.some((re) => re.test(q));
}

function hasShownSource(it, type) {
  const q = it.question || '';
  if (HAS_LATIN.test(q)) return true;
  if (type === 'grammar_correction' && it.incorrect_sentence && HAS_LATIN.test(it.incorrect_sentence)) {
    return true;
  }
  return false;
}

const issues = [];
const unknownFields = [];
const files = walkJson(root);

for (const file of files) {
  let data;
  try {
    data = JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    continue;
  }
  if (!Array.isArray(data.exercises)) continue;
  const rel = path.relative(path.join(__dirname, '..'), file);

  for (const ex of data.exercises) {
    const type = ex.type || '';
    for (const it of ex.items || []) {
      // Flag unsupported prompt fields that look like source sentences
      for (const key of Object.keys(it)) {
        if (
          /prompt|source|base_sentence|original_sentence|stimulus/i.test(key) &&
          key !== 'question' &&
          key !== 'incorrect_sentence' &&
          typeof it[key] === 'string' &&
          HAS_LATIN.test(it[key])
        ) {
          unknownFields.push({
            file: rel,
            id: it.id,
            type,
            field: key,
            value: it[key],
            question: it.question,
          });
        }
      }

      if (!needsSource(it.question, type)) continue;
      if (hasShownSource(it, type)) continue;

      issues.push({
        file: rel,
        id: it.id,
        type,
        question: it.question,
        has_incorrect: !!it.incorrect_sentence,
        extra_keys: Object.keys(it).filter((k) =>
          /prompt|sentence|source|base|original/i.test(k)
        ),
      });
    }
  }
}

console.log('=== MISSING ON-SCREEN SOURCE', issues.length);
for (const x of issues) {
  console.log(`${x.file} | ${x.id} [${x.type}]`);
  console.log(`  Q: ${x.question}`);
  if (x.extra_keys.length) console.log(`  keys: ${x.extra_keys.join(', ')}`);
}

console.log('\n=== UNSUPPORTED SOURCE-LIKE FIELDS', unknownFields.length);
for (const x of unknownFields) {
  console.log(`${x.file} | ${x.id} field=${x.field} => ${x.value}`);
  console.log(`  Q: ${x.question}`);
}

fs.writeFileSync(
  path.join(__dirname, 'audit-missing-prompts-report.json'),
  JSON.stringify({ issues, unknownFields }, null, 2),
  'utf8'
);
