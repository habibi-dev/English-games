import fs from 'fs';
import path from 'path';

const lessons = [
  'lesson-01', 'lesson-01-01', 'lesson-01-02', 'lesson-01-03', 'lesson-01-04', 'lesson-01-05',
  'lesson-02-01', 'lesson-02-02', 'lesson-02-03', 'lesson-02-04', 'lesson-02-05',
];
const base = path.resolve('content/evolve-1');

function norm(w) {
  return String(w).trim().toLowerCase();
}

function sentenceEn(s) {
  if (typeof s === 'string') return s;
  return s.en || s.english || s.text || '';
}

function collectFromExercises(exercises, words, synOppNew) {
  if (!Array.isArray(exercises)) return;
  for (const ex of exercises) {
  const items = ex.items || [];
    if (ex.type === 'dictation') {
      for (const it of items) {
        const w = it.expected_answer || it.question;
        if (w) words.add(norm(w));
      }
    }
    if (ex.type === 'vocabulary') {
      for (const it of items) {
        const q = it.question || '';
        const mSyn = q.match(/^Synonym:\s*(.+)$/i);
        const mOpp = q.match(/^Opposite:\s*(.+)$/i);
        if (mSyn || mOpp) {
          if (it.expected_answer) {
            const ans = norm(it.expected_answer);
            words.add(ans);
            synOppNew.push(ans);
          }
          if (Array.isArray(it.accepted_answers)) {
            for (const a of it.accepted_answers) {
              const na = norm(a);
              words.add(na);
              synOppNew.push(na);
            }
          }
        }
      }
    }
  }
}

const cum = new Set();
const report = { lessons: {}, consolidated: [], consolidatedCount: 0 };

for (const id of lessons) {
  const file = path.join(base, `${id}.json`);
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  const lc = data.lesson_content || {};
  const words = new Set();
  const synOppNew = [];
  const vocabOnly = new Set();
  const dictationOnly = new Set();

  for (const v of lc.vocabulary || []) {
    if (v.word) {
      const w = norm(v.word);
      words.add(w);
      vocabOnly.add(w);
    }
  }

  const vocabBeforeDict = new Set(words);
  collectFromExercises(data.exercises, words, synOppNew);
  for (const w of words) {
    if (!vocabBeforeDict.has(w)) dictationOnly.add(w);
  }

  const newWords = [...words].filter((w) => !cum.has(w)).sort();
  const categories = [...new Set((lc.vocabulary || []).filter((v) => v.category).map((v) => v.category))].sort();

  const openings = {};
  for (const s of lc.sentences || []) {
    const text = sentenceEn(s).trim();
    const parts = text.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      const opening = `${parts[0]} ${parts[1]}`.toLowerCase();
      openings[opening] = (openings[opening] || 0) + 1;
    } else if (parts.length === 1) {
      const opening = parts[0].toLowerCase();
      openings[opening] = (openings[opening] || 0) + 1;
    }
  }

  const grammarBrief = (lc.grammar || []).map((g, i) => ({
    index: i + 1,
    title: g.title || g.id || '(untitled)',
    id: g.id || null,
  }));

  report.lessons[id] = {
    file: `content/evolve-1/${id}.json`,
    totalUniqueInLesson: words.size,
    vocabEntries: vocabOnly.size,
    dictationOrSynOppExtras: [...dictationOnly, ...synOppNew.map(norm)].filter((w, i, a) => a.indexOf(w) === i).length,
    newWordCount: newWords.length,
    newWords,
    categoryGroups: categories,
    sentenceOpenings: openings,
    grammarRules: grammarBrief,
    synonymOppositeNewTargets: [...new Set(synOppNew.map(norm))].sort(),
  };

  for (const w of words) cum.add(w);
}

report.consolidated = [...cum].sort();
report.consolidatedCount = report.consolidated.length;

const unit31 = [
  'home', 'house', 'apartment', 'room', 'bedroom', 'bathroom', 'living room', 'dining area', 'kitchen',
  'wall', 'window', 'door', 'picture', 'floor', 'bed', 'camera', 'video', 'tour', 'video tour',
  'favorite', 'new', 'old', 'second', 'through', 'here', 'there', 'now', 'hi', 'welcome', 'live',
  'family', 'parents', 'mom', 'friend', 'brother', 'cat', 'dog', 'my', 'your', 'his', 'her', 'its',
  'our', 'their', 'sitting room', 'flat', 'residence', 'washroom',
  'hello', 'thank you', 'yes', 'no', 'am', 'are', 'is', 'from', 'name', 'teacher', 'student',
];

const synonymCandidates = [
  'residence', 'flat', 'chamber', 'washroom', 'sitting room', 'image', 'photo', 'ground', 'ceiling',
  'recording', 'visit', 'preferred', 'recent', 'aged', 'another', 'first', 'via', 'hello', 'goodbye',
  'mother', 'companion', 'buddy', 'enemy', 'sister', 'dinner', 'supper', 'separate', 'together',
  'restroom', 'loo', 'entry', 'entrance', 'exit', 'oven', 'cooker', 'stove', 'dough', 'color', 'while',
  'object', 'thing',
];

function partition(checkList) {
  const taught = [];
  const notTaught = [];
  for (const w of checkList) {
    if (cum.has(norm(w))) taught.push(w);
    else notTaught.push(w);
  }
  return { taught, notTaught };
}

report.unit31SourceWords = partition(unit31);
report.notebookSynonymCandidates = partition(synonymCandidates);

const outPath = path.resolve('scripts/extract-taught-words-output.json');
fs.writeFileSync(outPath, JSON.stringify(report, null, 2));
console.log('Written', outPath);
console.log('Consolidated count:', report.consolidatedCount);
for (const id of lessons) {
  const L = report.lessons[id];
  console.log(`${id}: new=${L.newWordCount} total=${L.totalUniqueInLesson} groups=${L.categoryGroups.join('|') || '(none)'}`);
}