/**
 * Fix Unit 3 practice: loadable prompts, gender-clear Persian, contraction variants.
 * Run: node scripts/fix-unit3-clarity.cjs
 */
const fs = require('fs');
const path = require('path');

const dir = path.join(__dirname, '..', 'content', 'evolve-1');
const indexPath = path.join(__dirname, '..', 'content', 'index.json');
const file = 'lesson-03-01.json';

const FAMILY_CLARIFY =
  /پسر|دختر|برادر|خواهر|پدر|مادر|پدربزرگ|مادربزرگ|شوهر|همسر|\(مرد\)|\(زن\)/;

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
  return text.replace(/او(?!\s*\()/g, `او (${gender})`);
}

function markWordBank(bank, gender) {
  if (!Array.isArray(bank) || !gender) return bank;
  return bank.map((w) => (w === 'او' ? `او (${gender})` : w));
}

const SKIP_TYPES = new Set(['sentence_builder', 'multiple_choice', 'dictation', 'vocabulary']);

const summary = {
  voicePresentation: 0,
  sentenceQuestion: 0,
  gender: 0,
  variants: 0,
  items: 0,
};

const full = path.join(dir, file);
const data = JSON.parse(fs.readFileSync(full, 'utf8'));

for (const ex of data.exercises || []) {
  // Voice translation must show Persian text (speak English), not audio of English.
  if (ex.type === 'voice_translation' && ex.presentation === 'audio') {
    ex.presentation = 'text';
    summary.voicePresentation += 1;
  }

  for (const it of ex.items || []) {
    let touched = false;

    if (ex.type === 'sentence_builder' && !it.question) {
      it.question = 'کلمات را مرتب کن و جمله بساز.';
      summary.sentenceQuestion += 1;
      touched = true;
    }

    const exp = it.expected_answer || '';
    const gender = genderOf(exp);
    const skipGender =
      ex.type === 'dictation' || ex.type === 'vocabulary' || ex.type === 'multiple_choice';

    if (gender && !skipGender) {
      const qHasEnGender = /\b(He|She|he|she)\b/.test(it.question || '');
      if (!qHasEnGender && it.question) {
        const nq = markOu(it.question, gender);
        if (nq !== it.question) {
          it.question = nq;
          summary.gender += 1;
          touched = true;
        }
      }
      if (it.translation) {
        const nt = markOu(it.translation, gender);
        if (nt !== it.translation) {
          it.translation = nt;
          summary.gender += 1;
          touched = true;
        }
      }
      if (it.word_bank) {
        const nb = markWordBank(it.word_bank, gender);
        if (JSON.stringify(nb) !== JSON.stringify(it.word_bank)) {
          it.word_bank = nb;
          summary.gender += 1;
          touched = true;
        }
      }
    }

    if (!SKIP_TYPES.has(ex.type) && exp) {
      const have = new Set([exp, ...(it.accepted_answers || [])]);
      const needed = new Set();
      for (const h of have) {
        for (const f of expandAll(h)) needed.add(f);
      }
      const extras = [...needed].filter((x) => x !== exp && !have.has(x));
      if (extras.length) {
        const rest = [...have].filter((x) => x !== exp);
        it.accepted_answers = [...new Set([...rest, ...extras])];
        summary.variants += 1;
        touched = true;
      }
    }

    if (touched) summary.items += 1;
  }
}

fs.writeFileSync(full, JSON.stringify(data, null, 2) + '\n', 'utf8');
console.log('Updated', file);

const index = JSON.parse(fs.readFileSync(indexPath, 'utf8'));
function bump(node) {
  if (!node || typeof node !== 'object') return;
  if (Array.isArray(node)) {
    node.forEach(bump);
    return;
  }
  if (node.id === 'lesson-03-01' && node.version != null) {
    const n = parseInt(String(node.version), 10);
    node.version = String(Number.isFinite(n) ? n + 1 : 1);
    console.log('Bumped', node.id, '→', node.version);
  }
  for (const v of Object.values(node)) bump(v);
}
bump(index);
fs.writeFileSync(indexPath, JSON.stringify(index, null, 2) + '\n', 'utf8');

console.log('Summary:', summary);
