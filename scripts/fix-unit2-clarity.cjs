/**
 * Fix Unit 2 practice: gender-clear Persian prompts + full short/long answer variants.
 * Run: node scripts/fix-unit2-clarity.cjs
 */
const fs = require('fs');
const path = require('path');

const dir = path.join(__dirname, '..', 'content', 'evolve-1');
const indexPath = path.join(__dirname, '..', 'content', 'index.json');

const FAMILY_CLARIFY =
  /پسر|دختر|برادر|خواهر|پدر|مادر|پدربزرگ|مادربزرگ|شوهر|همسر|\(مرد\)|\(زن\)/;

/** Contraction sites: longer negatives first so "He's not" wins over "He's". */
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
  { re: /\bisn't\b/, forms: ["isn't", 'is not'] },
  { re: /\bis not\b/, forms: ["isn't", 'is not'] },
  { re: /\baren't\b/, forms: ["aren't", 'are not'] },
  { re: /\bare not\b/, forms: ["aren't", 'are not'] },
];

function isForbiddenShort(form) {
  return /^(Yes|No),\s+(I'm|you're|we're|they're|he's|she's|it's)\.?$/i.test(form.trim());
}

function expandAll(seed) {
  let set = new Set([seed]);
  let changed = true;
  let guard = 0;
  while (changed && guard++ < 30) {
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

function genderOf(exp) {
  if (/\b(She|She's|she)\b/.test(exp)) return 'زن';
  if (/\b(He|He's|he|him)\b/.test(exp)) return 'مرد';
  return null;
}

function markOu(text, gender) {
  if (!text || !gender) return text;
  if (FAMILY_CLARIFY.test(text)) return text;
  if (!text.includes('او')) return text;
  // Only mark bare او (not already marked)
  return text.replace(/او(?!\s*\()/g, `او (${gender})`);
}

function markWordBank(bank, gender) {
  if (!Array.isArray(bank) || !gender) return bank;
  return bank.map((w) => {
    if (w === 'او') return `او (${gender})`;
    return w;
  });
}

/** Explicit prompt clarity overrides (id → patches). */
const PROMPT_FIXES = {
  'evolve-1-l02-01-tr-11': {
    question: 'بله، آن‌ها هستند.',
    translation: 'بله، آن‌ها هستند.',
  },
  'evolve-1-l02-01-tr-12': {
    question: 'نه، او (مرد) نیست.',
    translation: 'نه، او (مرد) نیست.',
  },
  'evolve-1-l02-01-neg-01': {
    translation: 'نه، او (مرد) نیست.',
  },
  'evolve-1-l02-01-neg-02': {
    translation: 'نه، آن‌ها نیستند.',
  },
};

const SKIP_TYPES = new Set(['sentence_builder', 'multiple_choice', 'dictation', 'vocabulary']);

function fixItem(it, exerciseType) {
  const changes = { gender: false, variants: false, prompt: false };

  // Explicit prompt fixes
  if (PROMPT_FIXES[it.id]) {
    Object.assign(it, PROMPT_FIXES[it.id]);
    changes.prompt = true;
  }

  const exp = it.expected_answer || '';
  const gender = genderOf(exp);

  // Gender marks on Persian sentence practice (not vocab / dictation / MC)
  const skipGender =
    exerciseType === 'dictation' ||
    exerciseType === 'vocabulary' ||
    exerciseType === 'multiple_choice';

  if (gender && !skipGender) {
    const q0 = it.question;
    const t0 = it.translation;
    // Skip when English in question already shows He/She (pn/gc style) — still mark translation
    const qHasEnGender = /\b(He|She|he|she)\b/.test(it.question || '');

    if (!qHasEnGender && it.question) {
      const nq = markOu(it.question, gender);
      if (nq !== it.question) {
        it.question = nq;
        changes.gender = true;
      }
    }
    if (it.translation) {
      const nt = markOu(it.translation, gender);
      if (nt !== it.translation) {
        it.translation = nt;
        changes.gender = true;
      }
    }
    if (it.word_bank) {
      const nb = markWordBank(it.word_bank, gender);
      if (JSON.stringify(nb) !== JSON.stringify(it.word_bank)) {
        it.word_bank = nb;
        changes.gender = true;
      }
    }
    // If question was empty but we only had translation (wt), done via translation
    void q0;
    void t0;
  }

  // Expand accepted_answers (skip SB / MC — one form only)
  if (!SKIP_TYPES.has(exerciseType) && exp) {
    const have = new Set([exp, ...(it.accepted_answers || [])]);
    const needed = new Set();
    for (const h of have) {
      for (const f of expandAll(h)) needed.add(f);
    }
    const extras = [...needed].filter((x) => x !== exp && !have.has(x));
    if (extras.length) {
      const rest = [...have].filter((x) => x !== exp);
      it.accepted_answers = [...new Set([...rest, ...extras])];
      changes.variants = true;
    }
  }

  return changes;
}

const files = [
  'lesson-02-01.json',
  'lesson-02-02.json',
  'lesson-02-03.json',
  'lesson-02-04.json',
  'lesson-02-05.json',
];

const summary = { gender: 0, variants: 0, prompt: 0, items: 0 };

for (const file of files) {
  const full = path.join(dir, file);
  const data = JSON.parse(fs.readFileSync(full, 'utf8'));
  for (const ex of data.exercises || []) {
    for (const it of ex.items || []) {
      const c = fixItem(it, ex.type || '');
      if (c.gender || c.variants || c.prompt) {
        summary.items += 1;
        if (c.gender) summary.gender += 1;
        if (c.variants) summary.variants += 1;
        if (c.prompt) summary.prompt += 1;
      }
    }
  }
  fs.writeFileSync(full, JSON.stringify(data, null, 2) + '\n', 'utf8');
  console.log('Updated', file);
}

// Bump versions in index.json
const index = JSON.parse(fs.readFileSync(indexPath, 'utf8'));
function bump(node) {
  if (!node || typeof node !== 'object') return;
  if (Array.isArray(node)) {
    node.forEach(bump);
    return;
  }
  if (typeof node.id === 'string' && /^lesson-02-0[1-5]$/.test(node.id) && node.version != null) {
    const n = parseInt(String(node.version), 10);
    node.version = String(Number.isFinite(n) ? n + 1 : 1);
    console.log('Bumped', node.id, '→', node.version);
  }
  for (const v of Object.values(node)) bump(v);
}
bump(index);
fs.writeFileSync(indexPath, JSON.stringify(index, null, 2) + '\n', 'utf8');

console.log('Summary:', summary);
