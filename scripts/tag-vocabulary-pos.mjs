/**
 * Adds a dictionary-style `pos` field to every vocabulary entry in content/evolve-1.
 * Run: node scripts/tag-vocabulary-pos.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dir = path.join(root, 'content', 'evolve-1');

const POS = {
  n: 'n.',
  v: 'v.',
  adj: 'adj.',
  adv: 'adv.',
  prep: 'prep.',
  conj: 'conj.',
  pron: 'pron.',
  det: 'det.',
  interj: 'interj.',
  num: 'num.',
  phr: 'phr.',
};

/** Exact English word → POS (covers function words and lesson-specific senses). */
const OVERRIDE = new Map(
  Object.entries({
    a: POS.det,
    an: POS.det,
    the: POS.det,
    this: POS.det,
    that: POS.det,
    these: POS.det,
    those: POS.det,
    my: POS.det,
    your: POS.det,
    his: POS.det,
    her: POS.det,
    its: POS.det,
    our: POS.det,
    their: POS.det,
    some: POS.det,
    any: POS.det,
    every: POS.det,
    each: POS.det,
    all: POS.det,

    I: POS.pron,
    you: POS.pron,
    he: POS.pron,
    she: POS.pron,
    it: POS.pron,
    we: POS.pron,
    they: POS.pron,
    me: POS.pron,
    him: POS.pron,
    us: POS.pron,
    them: POS.pron,
    myself: POS.pron,
    yourself: POS.pron,
    who: POS.pron,
    what: POS.pron,
    which: POS.pron,
    where: POS.adv,
    when: POS.adv,
    why: POS.adv,
    how: POS.adv,

    am: POS.v,
    is: POS.v,
    are: POS.v,
    was: POS.v,
    were: POS.v,
    be: POS.v,
    been: POS.v,
    being: POS.v,
    do: POS.v,
    does: POS.v,
    did: POS.v,
    have: POS.v,
    has: POS.v,
    had: POS.v,
    can: POS.v,
    could: POS.v,
    will: POS.v,
    would: POS.v,
    should: POS.v,
    may: POS.v,
    might: POS.v,
    must: POS.v,

    and: POS.conj,
    or: POS.conj,
    but: POS.conj,
    because: POS.conj,
    if: POS.conj,
    so: POS.adv,
    than: POS.conj,

    not: POS.adv,
    yes: POS.interj,
    no: POS.interj,
    hi: POS.interj,
    hello: POS.interj,
    please: POS.interj,
    thanks: POS.interj,
    OK: POS.interj,
    okay: POS.interj,
    bye: POS.interj,
    goodbye: POS.interj,

    from: POS.prep,
    to: POS.prep,
    in: POS.prep,
    on: POS.prep,
    at: POS.prep,
    of: POS.prep,
    for: POS.prep,
    with: POS.prep,
    about: POS.prep,
    by: POS.prep,
    as: POS.prep,
    into: POS.prep,
    over: POS.prep,
    under: POS.prep,
    between: POS.prep,
    before: POS.prep,
    after: POS.prep,
    near: POS.prep,
    above: POS.prep,
    below: POS.prep,
    during: POS.prep,
    without: POS.prep,
    through: POS.prep,
    across: POS.prep,
    around: POS.prep,
    behind: POS.prep,
    beside: POS.prep,
    until: POS.prep,
    till: POS.prep,
    since: POS.prep,
    against: POS.prep,
    among: POS.prep,
    along: POS.prep,
    toward: POS.prep,
    towards: POS.prep,
    onto: POS.prep,
    upon: POS.prep,
    off: POS.prep,
    up: POS.adv,
    down: POS.adv,
    out: POS.adv,
    away: POS.adv,

    then: POS.adv,
    now: POS.adv,
    later: POS.adv,
    here: POS.adv,
    there: POS.adv,
    always: POS.adv,
    never: POS.adv,
    sometimes: POS.adv,
    often: POS.adv,
    usually: POS.adv,
    really: POS.adv,
    very: POS.adv,
    too: POS.adv,
    also: POS.adv,
    just: POS.adv,
    only: POS.adv,
    even: POS.adv,
    still: POS.adv,
    already: POS.adv,
    yet: POS.adv,
    well: POS.adv,
    again: POS.adv,
    together: POS.adv,
    maybe: POS.adv,
    perhaps: POS.adv,
    today: POS.adv,
    tomorrow: POS.adv,
    yesterday: POS.adv,
    tonight: POS.adv,
    soon: POS.adv,
    early: POS.adv,
    late: POS.adj,
    slowly: POS.adv,
    quickly: POS.adv,
    carefully: POS.adv,

    complete: POS.v,
    examine: POS.v,
    circle: POS.v,
    correct: POS.adj,
    affirmative: POS.adj,
    negative: POS.adj,
    universal: POS.adj,
    personal: POS.adj,
    international: POS.adj,
    functional: POS.adj,
    true: POS.adj,
    false: POS.adj,
    same: POS.adj,
    different: POS.adj,
    new: POS.adj,
    old: POS.adj,
    young: POS.adj,
    big: POS.adj,
    small: POS.adj,
    good: POS.adj,
    bad: POS.adj,
    nice: POS.adj,
    great: POS.adj,
    right: POS.adj,
    left: POS.adj,
    first: POS.adj,
    last: POS.adj,
    next: POS.adj,
    ready: POS.adj,
    busy: POS.adj,
    free: POS.adj,
    open: POS.adj,
    closed: POS.adj,
    hot: POS.adj,
    cold: POS.adj,
    warm: POS.adj,
    cool: POS.adj,
    sunny: POS.adj,
    cloudy: POS.adj,
    rainy: POS.adj,
    windy: POS.adj,
    snowy: POS.adj,
    stormy: POS.adj,
    friendly: POS.adj,
    funny: POS.adj,
    quiet: POS.adj,
    shy: POS.adj,
    kind: POS.adj,
    smart: POS.adj,
    tall: POS.adj,
    short: POS.adj,
    long: POS.adj,
    heavy: POS.adj,
    light: POS.adj,
    hard: POS.adj,
    easy: POS.adj,
    important: POS.adj,
    interesting: POS.adj,
    boring: POS.adj,
    beautiful: POS.adj,
    happy: POS.adj,
    sad: POS.adj,
    tired: POS.adj,
    hungry: POS.adj,
    thirsty: POS.adj,
    married: POS.adj,
    single: POS.adj,
    online: POS.adj,
    local: POS.adj,
    national: POS.adj,
    favorite: POS.adj,
    favourite: POS.adj,
    special: POS.adj,
    available: POS.adj,
    full: POS.adj,
    empty: POS.adj,
    wrong: POS.adj,
    sure: POS.adj,
    clear: POS.adj,
    possible: POS.adj,
    impossible: POS.adj,

    'thank you': POS.interj,
    "you're welcome": POS.interj,
    'good evening': POS.interj,
    'see you later': POS.interj,
    'my bad': POS.interj,
    'hold on': POS.v,
    'fill in': POS.v,
    'look at': POS.v,
    'live in': POS.v,
    'check in': POS.v,
    'check into': POS.v,
    'check out': POS.v,
    'put on': POS.v,
    'say again': POS.v,
    'take a picture': POS.v,
    'snap a picture': POS.v,
    'give me a hand': POS.phr,
    'nice to meet you': POS.phr,
    'Nice to meet you, too.': POS.phr,
    'for example': POS.phr,
    'for instance': POS.phr,
    'a little bit': POS.phr,
    'a moment': POS.phr,
    'one moment': POS.phr,
    'there is': POS.phr,
    'there are': POS.phr,
    'years old': POS.phr,
    'the past': POS.n,
    'the same': POS.phr,
    'true for me': POS.phr,
    'not true for me': POS.phr,
    'on the left': POS.phr,
    'on the right': POS.phr,
    'next to': POS.prep,
    'in front of': POS.prep,
    'across from': POS.prep,

    May: POS.n, // month name in this book
  }).map(([word, pos]) => [word.toLowerCase(), pos]),
);

const CATEGORY_DEFAULT = {
  Prepositions: POS.prep,
  Numbers: POS.num,
  Ordinals: POS.num,
  Jobs: POS.n,
  Family: POS.n,
  Months: POS.n,
  Age: POS.adj,
  Appearance: POS.adj,
  Personality: POS.adj,
  'Personal Information': POS.n,
  'Email Vocabulary': POS.n,
};

const COUNTRY_GENERAL = new Set(['country', 'countries', 'capital city', 'nationality', 'nationalities']);

function guessFromMeaning(meaning) {
  const m = String(meaning ?? '');
  if (/کردن|شدن|دادن|گرفتن|گفتن|دیدن|رفتن|آمدن|داشتن|بودن|پوشیدن|نوشتن|خواندن|شنیدن|خوردن|خریدن|فروختن|یاد گرفتن|کمک کردن|صبر کن|ثبت/.test(m)) {
    return POS.v;
  }
  if (/حرف تعریف/.test(m)) return POS.det;
  if (/ضمیر/.test(m)) return POS.pron;
  if (/حرف اضافه/.test(m)) return POS.prep;
  if (/قید|همیشه|گاهی|اغلب|معمولاً|خیلی|واقعاً|اکنون|سپس|بعداً|اینجا|آنجا/.test(m) && !/کردن/.test(m)) {
    // weak signal; only used as last resort below
  }
  return '';
}

function guessPos(entry, countriesIndex = -1) {
  const word = String(entry.word ?? '').trim();
  const key = word.toLowerCase();
  if (OVERRIDE.has(key)) return OVERRIDE.get(key);

  const category = String(entry.category ?? '').trim();
  if (category === 'Countries') {
    if (COUNTRY_GENERAL.has(key)) return POS.n;
    // Book order after the four general words: capital, country, nationality (repeat).
    // The nationality slot is always an adjective (Brazilian, French, South Korean, …).
    if (countriesIndex >= 4 && (countriesIndex - 4) % 3 === 2) return POS.adj;
    return POS.n;
  }
  if (CATEGORY_DEFAULT[category]) return CATEGORY_DEFAULT[category];

  if (word.includes(' ')) {
    const fromMeaning = guessFromMeaning(entry.meaning);
    if (fromMeaning === POS.v) return POS.v;
    if (fromMeaning === POS.prep) return POS.prep;
    if (fromMeaning === POS.interj) return POS.interj;
    // Multi-word noun phrases are common in this book.
    if (/(شهر|نام|آدرس|شماره|اطلاعات|مهمانی|جشن|پروژه|محیط|کلاس|کار|پذیرش|هتل|وعده|تاریخ|حرف|نقطه|جدول|درخت|دوست|پروفایل|اتاق|شب)/.test(entry.meaning ?? '')) {
      return POS.n;
    }
    return POS.phr;
  }

  const fromMeaning = guessFromMeaning(entry.meaning);
  if (fromMeaning) return fromMeaning;

  // Adjective-looking endings when meaning is descriptive (no verb marker).
  if (/(ful|ous|ive|able|ible|al|ic|ish|less|ly)$/i.test(word) && !/ly$/.test(word)) {
    if (!/کردن|شدن/.test(entry.meaning ?? '')) return POS.adj;
  }
  if (/ly$/i.test(word) && !/family|july|italy|supply|reply|apply|daily|really/i.test(word)) return POS.adv;

  // Default content word in learner lists is a noun.
  return POS.n;
}

function reorderEntry(entry, pos) {
  const next = { word: entry.word, ipa: entry.ipa, meaning: entry.meaning, pos };
  if (entry.category) next.category = entry.category;
  // Keep any other fields after the known ones.
  for (const [key, value] of Object.entries(entry)) {
    if (key === 'word' || key === 'ipa' || key === 'meaning' || key === 'pos' || key === 'category') continue;
    next[key] = value;
  }
  return next;
}

const counts = Object.fromEntries(Object.values(POS).map((code) => [code, 0]));
let filesTouched = 0;

for (const name of fs.readdirSync(dir).filter((f) => f.endsWith('.json')).sort()) {
  const file = path.join(dir, name);
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  const vocab = data.lesson_content?.vocabulary;
  if (!Array.isArray(vocab) || !vocab.length) continue;

  let countriesIndex = 0;
  data.lesson_content.vocabulary = vocab.map((entry) => {
    const isCountry = String(entry.category ?? '') === 'Countries';
    const pos = guessPos(entry, isCountry ? countriesIndex : -1);
    if (isCountry) countriesIndex += 1;
    counts[pos] = (counts[pos] ?? 0) + 1;
    return reorderEntry(entry, pos);
  });

  fs.writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
  filesTouched += 1;
  console.log(`${name}: ${vocab.length} words`);
}

console.log('\nPOS counts:', counts);
console.log(`Updated ${filesTouched} lesson files.`);
