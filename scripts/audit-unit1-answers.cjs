/**
 * Audit Unit 1 for gender-ambiguous Persian prompts and missing contraction variants.
 */
const fs = require('fs');
const path = require('path');

const dir = path.join(__dirname, '..', 'content', 'evolve-1');
const files = [
  'lesson-01.json',
  'lesson-01-01.json',
  'lesson-01-02.json',
  'lesson-01-03.json',
  'lesson-01-04.json',
  'lesson-01-05.json',
];

const SITES = [
  { re: /\bI'm not\b/, forms: ["I'm not", 'I am not'] },
  { re: /\bI am not\b/, forms: ["I'm not", 'I am not'] },
  { re: /\bHe's not\b/, forms: ["He's not", 'He is not', "He isn't"] },
  { re: /\bHe is not\b/, forms: ["He's not", 'He is not', "He isn't"] },
  { re: /\bHe isn't\b/, forms: ["He's not", 'He is not', "He isn't"] },
  { re: /\bShe's not\b/, forms: ["She's not", 'She is not', "She isn't"] },
  { re: /\bShe is not\b/, forms: ["She's not", 'She is not', "She isn't"] },
  { re: /\bShe isn't\b/, forms: ["She's not", 'She is not', "She isn't"] },
  { re: /\bIt's not\b/, forms: ["It's not", 'It is not', "It isn't"] },
  { re: /\bIt is not\b/, forms: ["It's not", 'It is not', "It isn't"] },
  { re: /\bIt isn't\b/, forms: ["It's not", 'It is not', "It isn't"] },
  { re: /\bWe're not\b/, forms: ["We're not", 'We are not', "We aren't"] },
  { re: /\bWe are not\b/, forms: ["We're not", 'We are not', "We aren't"] },
  { re: /\bWe aren't\b/, forms: ["We're not", 'We are not', "We aren't"] },
  { re: /\bYou're not\b/, forms: ["You're not", 'You are not', "You aren't"] },
  { re: /\bYou are not\b/, forms: ["You're not", 'You are not', "You aren't"] },
  { re: /\bYou aren't\b/, forms: ["You're not", 'You are not', "You aren't"] },
  { re: /\bThey're not\b/, forms: ["They're not", 'They are not', "They aren't"] },
  { re: /\bThey are not\b/, forms: ["They're not", 'They are not', "They aren't"] },
  { re: /\bThey aren't\b/, forms: ["They're not", 'They are not', "They aren't"] },
  { re: /\bI'm\b/, forms: ["I'm", 'I am'] },
  { re: /\bI am\b/, forms: ["I'm", 'I am'] },
  { re: /\bHe's\b/, forms: ["He's", 'He is'] },
  { re: /\bHe is\b/, forms: ["He's", 'He is'] },
  { re: /\bShe's\b/, forms: ["She's", 'She is'] },
  { re: /\bShe is\b/, forms: ["She's", 'She is'] },
  { re: /\bIt's\b/, forms: ["It's", 'It is'] },
  { re: /\bIt is\b/, forms: ["It's", 'It is'] },
  { re: /\bWe're\b/, forms: ["We're", 'We are'] },
  { re: /\bWe are\b/, forms: ["We're", 'We are'] },
  { re: /\bYou're\b/, forms: ["You're", 'You are'] },
  { re: /\bYou are\b/, forms: ["You're", 'You are'] },
  { re: /\bThey're\b/, forms: ["They're", 'They are'] },
  { re: /\bThey are\b/, forms: ["They're", 'They are'] },
  { re: /\bHere's\b/, forms: ["Here's", 'Here is'] },
  { re: /\bHere is\b/, forms: ["Here's", 'Here is'] },
  { re: /\bHow's\b/, forms: ["How's", 'How is'] },
  { re: /\bHow is\b/, forms: ["How's", 'How is'] },
  { re: /\bWhat's\b/, forms: ["What's", 'What is'] },
  { re: /\bWhat is\b/, forms: ["What's", 'What is'] },
  { re: /\bWhere's\b/, forms: ["Where's", 'Where is'] },
  { re: /\bWhere is\b/, forms: ["Where's", 'Where is'] },
  { re: /\bWho's\b/, forms: ["Who's", 'Who is'] },
  { re: /\bWho is\b/, forms: ["Who's", 'Who is'] },
  { re: /\bThat's\b/, forms: ["That's", 'That is'] },
  { re: /\bThat is\b/, forms: ["That's", 'That is'] },
  { re: /\bName's\b/, forms: ["Name's", 'Name is'] },
  { re: /\bname's\b/, forms: ["name's", 'name is'] },
  { re: /\bName is\b/, forms: ["Name's", 'Name is'] },
  { re: /\bname is\b/, forms: ["name's", 'name is'] },
  { re: /\bisn't\b/, forms: ["isn't", 'is not'] },
  { re: /\bis not\b/, forms: ["isn't", 'is not'] },
  { re: /\baren't\b/, forms: ["aren't", 'are not'] },
  { re: /\bare not\b/, forms: ["aren't", 'are not'] },
  { re: /\bdon't\b/, forms: ["don't", 'do not'] },
  { re: /\bdo not\b/, forms: ["don't", 'do not'] },
  { re: /\bdoesn't\b/, forms: ["doesn't", 'does not'] },
  { re: /\bdoes not\b/, forms: ["doesn't", 'does not'] },
  { re: /\bcan't\b/, forms: ["can't", 'cannot'] },
  { re: /\bcannot\b/, forms: ["can't", 'cannot'] },
];

function isForbiddenShort(form) {
  if (/^(Yes|No),\s+(I'm|you're|we're|they're|he's|she's|it's)\.?$/i.test(form.trim())) {
    return true;
  }
  // Yes, I'm. And you? — short be after Yes/No is not allowed
  if (/\b(Yes|No),\s+(I'm|you're|we're|they're|he's|she's|it's)\./i.test(form)) {
    return true;
  }
  return false;
}

function expandAll(seed) {
  let set = new Set([seed]);
  let changed = true;
  let guard = 0;
  while (changed && guard++ < 40) {
    changed = false;
    const next = new Set(set);
    for (const cur of set) {
      for (const site of SITES) {
        const m = site.re.exec(cur);
        site.re.lastIndex = 0;
        if (!m) continue;
        const before = cur.slice(0, m.index);
        const after = cur.slice(m.index + m[0].length);
        for (const f of site.forms) {
          const v = before + f + after;
          if (!next.has(v)) {
            next.add(v);
            changed = true;
          }
        }
        break;
      }
    }
    set = next;
  }
  return [...set].filter((x) => !isForbiddenShort(x));
}

const FAMILY_CLARIFY =
  /پسر|دختر|برادر|خواهر|پدر|مادر|پدربزرگ|مادربزرگ|شوهر|همسر|\(مرد\)|\(زن\)|مذکر|مونث/;

const genderIssues = [];
const unclear = [];
const missingVariants = [];
const sampleMissing = [];

for (const f of files) {
  const data = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
  for (const ex of data.exercises || []) {
    const type = ex.type || '';
    for (const it of ex.items || []) {
      const q = it.question || '';
      const t = it.translation || '';
      const text = `${q} ${t}`;
      const exp = it.expected_answer || '';
      const acc = [...(it.accepted_answers || [])];
      const all = new Set([exp, ...acc].filter(Boolean));

      if (type !== 'dictation' && type !== 'vocabulary' && type !== 'multiple_choice') {
        const hasOu = text.includes('او');
        const hasMark = FAMILY_CLARIFY.test(text);
        const enGender = /\b(He|She|He's|She's|he|she|His|Her|him|her)\b/.test(exp);
        const qHasEn = /\b(He|She|he|she|His|Her)\b/.test(q);
        if (hasOu && enGender && !hasMark && !qHasEn) {
          genderIssues.push({
            file: f,
            id: it.id,
            type,
            q: (q || t).slice(0, 80),
            exp: exp.slice(0, 80),
          });
        }
      }

      if (
        (/نه،\s*نیست(?!\s*[مید])/.test(text) || /^بله، هستند\.?$/.test(q.trim()) || /^بله، هستند\.?$/.test(t.trim())) &&
        !text.includes('(مرد)') &&
        !text.includes('(زن)') &&
        !text.includes('آن‌ها')
      ) {
        if (/\b(he|she|they)\b/i.test(exp)) {
          unclear.push({ file: f, id: it.id, q: q.slice(0, 60), exp, reason: 'short answer clarity' });
        }
      }

      if (type === 'sentence_builder' || type === 'multiple_choice') continue;
      if (!exp) continue;

      const needed = new Set();
      for (const base of all) {
        for (const form of expandAll(base)) needed.add(form);
      }
      const missing = [...needed].filter((x) => !all.has(x));
      if (missing.length) {
        missingVariants.push({ file: f, id: it.id, type, exp, missingCount: missing.length, missing });
        if (sampleMissing.length < 40) {
          sampleMissing.push({
            id: it.id,
            exp,
            miss: missing.slice(0, 6),
          });
        }
      }
    }
  }
}

console.log('=== GENDER ISSUES', genderIssues.length);
for (const x of genderIssues) console.log(`${x.file} ${x.id} [${x.type}] | ${x.q} => ${x.exp}`);

console.log('\n=== UNCLEAR SHORT', unclear.length);
for (const x of unclear) console.log(JSON.stringify(x));

console.log('\n=== MISSING VARIANTS', missingVariants.length);
const byFile = {};
for (const x of missingVariants) {
  byFile[x.file] = (byFile[x.file] || 0) + 1;
}
console.log('By file:', byFile);
console.log('\nSample:');
for (const x of sampleMissing) {
  console.log(`${x.id} | ${x.exp}`);
  console.log('  +', x.miss.join(' || '));
}

fs.writeFileSync(
  path.join(__dirname, 'audit-unit1-report.json'),
  JSON.stringify({ genderIssues, unclear, missingVariants }, null, 2),
  'utf8'
);
console.log('\nWrote scripts/audit-unit1-report.json');
