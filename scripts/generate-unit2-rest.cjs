/**
 * Generates Evolve 1 lessons 2.2–2.5. Run after generate-unit2.cjs (2.1).
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'content', 'evolve-1');
const prior = new Set(
  JSON.parse(fs.readFileSync(path.join(ROOT, 'agent-tools-prior-after-21.json'), 'utf8')).map((w) =>
    w.toLowerCase(),
  ),
);

function assertNew(word) {
  if (prior.has(String(word).toLowerCase())) throw new Error(`Already taught: ${word}`);
}
function markTaught(words) {
  for (const w of words) prior.add(String(w).toLowerCase());
}
function item(id, fields) {
  return { id, time_limit: 60, ...fields };
}
function wordBankFrom(sentence) {
  return sentence.replace(/[?!.,]/g, '').split(/\s+/).filter(Boolean);
}
function writeLesson(file, data) {
  fs.writeFileSync(path.join(OUT, file), JSON.stringify(data, null, 2) + '\n', 'utf8');
  console.log('wrote', file, 'vocab', data.lesson_content.vocabulary.length, 'sent', data.lesson_content.sentences.length);
}

function dictationFor(entries, prefix, group) {
  return entries.map((entry, i) =>
    item(`${prefix}-${String(i + 1).padStart(2, '0')}`, {
      expected_answer: entry.word,
      translation: entry.meaning,
      question: entry.word,
      explanation: 'واژه را با املای درست بنویس.',
      hint: entry.meaning,
      presentation: 'audio',
      ...(group || entry.category ? { group: group || entry.category } : {}),
    }),
  );
}

function synItems(pairs, prefix) {
  return pairs.map((p, i) =>
    item(`${prefix}-${String(i + 1).padStart(2, '0')}`, {
      question: p.q,
      expected_answer: p.a,
      accepted_answers: p.accepted,
      translation: p.meaning,
      explanation: 'مترادف یا متضاد مناسب را بنویس.',
      hint: `${p.q.split(': ')[1]} = ${p.meaning}`,
      ...(p.group ? { group: p.group } : {}),
    }),
  );
}

function exerciseBundle(prefix, parts) {
  const exercises = [];
  const add = (type, title, items, presentation = 'text') => {
    if (!items?.length) return;
    exercises.push({
      id: `${prefix}-${type}`,
      type,
      title,
      presentation,
      difficulty: 'easy',
      items,
    });
  };
  add('quick_translation', 'ترجمه جمله‌ها و عبارت‌ها', parts.tr);
  add('word_translation', 'ترجمه با کلمات فارسی', parts.wt);
  add('voice_translation', 'ترجمه با صدا', parts.vt);
  add('sentence_builder', 'جمله‌سازی', parts.sb);
  add('grammar_correction', 'اصلاح جمله', parts.gc);
  add('positive_negative_question', 'منفی و سؤال', parts.pn);
  add('multiple_choice', 'چندگزینه‌ای', parts.mc);
  add('vocabulary', 'مترادف و متضاد', parts.voc);
  add('dictation', 'دیکته', parts.dic, 'audio');
  return exercises;
}

// ───────────────────────────── 2.2 ─────────────────────────────
function build22() {
  const age = [
    { word: 'elderly', ipa: '/ˈeldərli/', meaning: 'سالمند، سالخورده', category: 'Age' },
    { word: 'youth', ipa: '/juːθ/', meaning: 'جوانی؛ دوران جوانی', category: 'Age' },
  ];
  const appearance = [
    { word: 'short', ipa: '/ʃɔːrt/', meaning: 'کوتاه‌قد؛ کوتاه', category: 'Appearance' },
    { word: 'tall', ipa: '/tɔːl/', meaning: 'قدبلند', category: 'Appearance' },
    { word: 'pretty', ipa: '/ˈprɪti/', meaning: 'زیبا، خوشگل', category: 'Appearance' },
  ];
  const personality = [
    { word: 'boring', ipa: '/ˈbɔːrɪŋ/', meaning: 'خسته‌کننده، حوصله‌سربر', category: 'Personality' },
    { word: 'funny', ipa: '/ˈfʌni/', meaning: 'بامزه، خنده‌دار', category: 'Personality' },
    { word: 'friendly', ipa: '/ˈfrendli/', meaning: 'دوستانه، خوش‌برخورد', category: 'Personality' },
    { word: 'interesting', ipa: '/ˈɪntrəstɪŋ/', meaning: 'جالب، جذاب', category: 'Personality' },
    { word: 'shy', ipa: '/ʃaɪ/', meaning: 'خجالتی، کم‌رو', category: 'Personality' },
    { word: 'smart', ipa: '/smɑːrt/', meaning: 'باهوش، زرنگ', category: 'Personality' },
    { word: 'cool', ipa: '/kuːl/', meaning: 'باحال، جذاب', category: 'Personality' },
    { word: 'humorous', ipa: '/ˈhjuːmərəs/', meaning: 'شوخ‌طبع، بامزه', category: 'Personality' },
    { word: 'clever', ipa: '/ˈklevər/', meaning: 'باهوش، زیرک', category: 'Personality' },
    { word: 'bold', ipa: '/boʊld/', meaning: 'جسور، بی‌باک', category: 'Personality' },
    { word: 'serious', ipa: '/ˈsɪriəs/', meaning: 'جدی', category: 'Personality' },
    { word: 'stupid', ipa: '/ˈstuːpɪd/', meaning: 'کم‌هوش؛ احمقانه', category: 'Personality' },
    { word: 'intimate', ipa: '/ˈɪntəmət/', meaning: 'صمیمی، نزدیک و خصوصی', category: 'Personality' },
  ];
  const other = [
    { word: 'really', ipa: '/ˈrɪəli/', meaning: 'واقعاً؛ خیلی' },
    { word: 'very', ipa: '/ˈveri/', meaning: 'خیلی، بسیار' },
    { word: 'so', ipa: '/soʊ/', meaning: 'خیلی، آن‌قدر' },
    { word: 'best friend', ipa: '/ˌbest ˈfrend/', meaning: 'بهترین دوست' },
    { word: 'buddy', ipa: '/ˈbʌdi/', meaning: 'رفیق، دوست صمیمی' },
    { word: 'a little bit', ipa: '/ə ˈlɪtəl bɪt/', meaning: 'کمی، اندکی' },
    { word: 'slightly', ipa: '/ˈslaɪtli/', meaning: 'اندکی، کمی' },
    { word: 'character', ipa: '/ˈkærəktər/', meaning: 'شخصیت، منش' },
    { word: 'personality', ipa: '/ˌpɝːsəˈnæləti/', meaning: 'شخصیت، خصوصیات رفتاری' },
    { word: 'appearance', ipa: '/əˈpɪrəns/', meaning: 'ظاهر، قیافه' },
    { word: 'far', ipa: '/fɑːr/', meaning: 'دور' },
    { word: 'near', ipa: '/nɪr/', meaning: 'نزدیک' },
    { word: 'chocolate', ipa: '/ˈtʃɔːklət/', meaning: 'شکلات' },
    { word: 'like', ipa: '/laɪk/', meaning: 'دوست داشتن؛ مانندِ' },
    { word: 'love', ipa: '/lʌv/', meaning: 'عاشق بودن؛ خیلی دوست داشتن' },
  ];
  const vocabulary = [...age, ...appearance, ...personality, ...other];
  for (const w of vocabulary) assertNew(w.word);
  markTaught(vocabulary.map((v) => v.word));

  const sentences = [
    { en: "He's not old. He's young.", fa: 'او پیر نیست؛ جوان است.' },
    { en: "She's not from Miami.", fa: 'او اهل میامی نیست.' },
    { en: "We're not in Texas.", fa: 'ما در تگزاس نیستیم.' },
    { en: "They're not boring.", fa: 'آن‌ها خسته‌کننده نیستند.' },
    { en: "My friends aren't boring.", fa: 'دوستانم خسته‌کننده نیستند.' },
    { en: 'He is tall.', fa: 'او قدبلند است.' },
    { en: 'She is short.', fa: 'او کوتاه‌قد است.' },
    { en: "She's really funny.", fa: 'او واقعاً بامزه است.' },
    { en: "She's very smart.", fa: 'او خیلی باهوش است.' },
    { en: "He's really smart.", fa: 'او واقعاً باهوش است.' },
    { en: 'They are so friendly.', fa: 'آن‌ها خیلی خوش‌برخورد هستند.' },
    { en: "She's so funny.", fa: 'او خیلی بامزه است.' },
    { en: 'My friend is shy.', fa: 'دوست من خجالتی است.' },
    { en: 'I really like chocolate.', fa: 'من واقعاً شکلات دوست دارم.' },
    { en: 'My brother is tall and funny.', fa: 'برادر من قدبلند و بامزه است.' },
    { en: 'My sister is smart and friendly.', fa: 'خواهر من باهوش و خوش‌برخورد است.' },
    { en: "My friend is shy, but she's very nice.", fa: 'دوست من خجالتی است، اما خیلی مهربان است.' },
    { en: "My grandfather is old, but he's really interesting.", fa: 'پدربزرگ من پیر است، اما واقعاً جالب است.' },
    { en: 'My best friend is funny.', fa: 'بهترین دوست من بامزه است.' },
    { en: "He's not tall.", fa: 'او قدبلند نیست.' },
    { en: "She's not old.", fa: 'او پیر نیست.' },
    { en: "He isn't shy.", fa: 'او خجالتی نیست.' },
    { en: "They're really interesting.", fa: 'آن‌ها واقعاً جالب هستند.' },
    { en: "She's really funny and friendly.", fa: 'او خیلی بامزه و خوش‌برخورد است.' },
  ];

  const grammar = [
    {
      title: 'منفی کردن فعل be',
      explanation: 'برای منفی کردن، not را بعد از am/is/are می‌آوریم. شکل‌های کوتاه رایج: I’m not، isn’t، aren’t، یا ’s not / ’re not.',
      examples: [
        { en: "He's not old. He's young.", fa: 'او پیر نیست؛ جوان است.' },
        { en: "They're not boring.", fa: 'آن‌ها خسته‌کننده نیستند.' },
        { en: "My friends aren't boring.", fa: 'دوستانم خسته‌کننده نیستند.' },
      ],
    },
    {
      title: 'قید شدت: very / really / so + صفت',
      explanation: 'برای قوی‌تر کردن صفت از very، really یا so قبل از صفت استفاده می‌کنیم. a little bit شدت را کمتر می‌کند.',
      examples: [
        { en: "She's really funny.", fa: 'او واقعاً بامزه است.' },
        { en: "She's very smart.", fa: 'او خیلی باهوش است.' },
        { en: "She's so funny.", fa: 'او خیلی بامزه است.' },
      ],
    },
    {
      title: 'really قبل از فعل',
      explanation: 'really می‌تواند قبل از فعل هم بیاید تا روی فعل تأکید کند.',
      examples: [{ en: 'I really like chocolate.', fa: 'من واقعاً شکلات دوست دارم.' }],
    },
  ];

  const stories = [
    {
      title: 'توصیف دوستان و خانواده',
      lines: [
        { en: 'He is tall.', fa: 'او قدبلند است.' },
        { en: 'She is short.', fa: 'او کوتاه‌قد است.' },
        { en: "She's really funny.", fa: 'او واقعاً بامزه است.' },
        { en: 'My brother is tall and funny.', fa: 'برادر من قدبلند و بامزه است.' },
        { en: 'My sister is smart and friendly.', fa: 'خواهر من باهوش و خوش‌برخورد است.' },
        { en: "My friend is shy, but she's very nice.", fa: 'دوست من خجالتی است، اما خیلی مهربان است.' },
        { en: "My grandfather is old, but he's really interesting.", fa: 'پدربزرگ من پیر است، اما واقعاً جالب است.' },
        { en: "They're not boring.", fa: 'آن‌ها خسته‌کننده نیستند.' },
      ],
    },
  ];

  const tr = [
    item('evolve-1-l02-02-tr-01', { expected_answer: 'He is tall.', translation: 'او قدبلند است.', question: 'او قدبلند است.', explanation: 'صفت بعد از is می‌آید.', hint: 'tall = قدبلند', group: 'Appearance' }),
    item('evolve-1-l02-02-tr-02', { expected_answer: 'She is short.', translation: 'او کوتاه‌قد است.', question: 'او کوتاه‌قد است.', explanation: 'صفت بعد از is می‌آید.', hint: 'short = کوتاه‌قد', group: 'Appearance' }),
    item('evolve-1-l02-02-tr-03', { expected_answer: "She's really funny.", accepted_answers: ['She is really funny.'], translation: 'او واقعاً بامزه است.', question: 'او واقعاً بامزه است.', explanation: 'really قبل از صفت می‌آید.', hint: 'funny = بامزه؛ really برای تأکید', group: 'Personality' }),
    item('evolve-1-l02-02-tr-04', { expected_answer: "She's very smart.", accepted_answers: ['She is very smart.'], translation: 'او خیلی باهوش است.', question: 'او خیلی باهوش است.', explanation: 'very قبل از صفت می‌آید.', hint: 'smart = باهوش', group: 'Personality' }),
    item('evolve-1-l02-02-tr-05', { expected_answer: "He's not tall.", accepted_answers: ['He is not tall.'], translation: 'او قدبلند نیست.', question: 'او قدبلند نیست.', explanation: 'منفی با is not یا isn’t.', hint: 'منفی فعل be', group: 'Appearance' }),
    item('evolve-1-l02-02-tr-06', { expected_answer: "They're not boring.", accepted_answers: ['They are not boring.'], translation: 'آن‌ها خسته‌کننده نیستند.', question: 'آن‌ها خسته‌کننده نیستند.', explanation: 'منفی با are not یا aren’t.', hint: 'boring = خسته‌کننده', group: 'Personality' }),
    item('evolve-1-l02-02-tr-07', { expected_answer: 'My brother is tall and funny.', translation: 'برادر من قدبلند و بامزه است.', question: 'برادر من قدبلند و بامزه است.', explanation: 'دو صفت را با and وصل کن.', hint: 'and دو صفت را وصل می‌کند', group: 'Appearance' }),
    item('evolve-1-l02-02-tr-08', { expected_answer: 'My sister is smart and friendly.', translation: 'خواهر من باهوش و خوش‌برخورد است.', question: 'خواهر من باهوش و خوش‌برخورد است.', explanation: 'دو صفت را با and وصل کن.', hint: 'friendly = خوش‌برخورد', group: 'Personality' }),
    item('evolve-1-l02-02-tr-09', { expected_answer: 'I really like chocolate.', translation: 'من واقعاً شکلات دوست دارم.', question: 'من واقعاً شکلات دوست دارم.', explanation: 'really می‌تواند قبل از فعل بیاید.', hint: 'really قبل از فعل' }),
    item('evolve-1-l02-02-tr-10', { expected_answer: 'My best friend is funny.', translation: 'بهترین دوست من بامزه است.', question: 'بهترین دوست من بامزه است.', explanation: 'best friend یک عبارت است.', hint: 'best friend = بهترین دوست', group: 'Personality' }),
    item('evolve-1-l02-02-tr-11', { expected_answer: "We're not in Texas.", accepted_answers: ['We are not in Texas.'], translation: 'ما در تگزاس نیستیم.', question: 'ما در تگزاس نیستیم.', explanation: 'منفی با are not.', hint: 'منفی فعل be' }),
    item('evolve-1-l02-02-tr-12', { expected_answer: "My friends aren't boring.", accepted_answers: ['My friends are not boring.'], translation: 'دوستانم خسته‌کننده نیستند.', question: 'دوستانم خسته‌کننده نیستند.', explanation: 'با اسم جمع از aren’t استفاده کن.', hint: 'اسم جمع + aren’t', group: 'Personality' }),
  ];

  const wt = [
    item('evolve-1-l02-02-wt-01', { expected_answer: 'He is tall.', translation: 'او قدبلند است.', hint: 'tall = قدبلند', word_bank: ['او', 'قدبلند', 'است'], group: 'Appearance' }),
    item('evolve-1-l02-02-wt-02', { expected_answer: "She's really funny.", accepted_answers: ['She is really funny.'], translation: 'او واقعاً بامزه است.', hint: 'funny = بامزه', word_bank: ['او', 'واقعاً', 'بامزه', 'است'], group: 'Personality' }),
  ];

  const vt = [
    item('evolve-1-l02-02-vt-01', { expected_answer: "She's very smart.", accepted_answers: ['She is very smart.'], translation: 'او خیلی باهوش است.', question: 'او خیلی باهوش است.', explanation: 'very قبل از صفت.', hint: 'smart = باهوش', group: 'Personality' }),
    item('evolve-1-l02-02-vt-02', { expected_answer: "They're not boring.", accepted_answers: ['They are not boring.'], translation: 'آن‌ها خسته‌کننده نیستند.', question: 'آن‌ها خسته‌کننده نیستند.', explanation: 'منفی be.', hint: 'boring = خسته‌کننده', group: 'Personality' }),
  ];

  const sb = [
    item('evolve-1-l02-02-sb-01', { expected_answer: 'He is tall.', translation: 'او قدبلند است.', question: 'کلمات را مرتب کن.', explanation: 'فاعل + is + صفت', hint: 'tall = قدبلند', word_bank: wordBankFrom('He is tall.'), group: 'Appearance' }),
    item('evolve-1-l02-02-sb-02', { expected_answer: "She's really funny.", translation: 'او واقعاً بامزه است.', question: 'کلمات را مرتب کن.', explanation: 'really قبل از صفت', hint: 'really + صفت', word_bank: ["She's", 'really', 'funny.'], group: 'Personality' }),
    item('evolve-1-l02-02-sb-03', { expected_answer: 'I really like chocolate.', translation: 'من واقعاً شکلات دوست دارم.', question: 'کلمات را مرتب کن.', explanation: 'really قبل از فعل', hint: 'really + فعل', word_bank: wordBankFrom('I really like chocolate.') }),
  ];

  const gc = [
    item('evolve-1-l02-02-gc-01', { expected_answer: 'He is tall.', translation: 'او قدبلند است.', question: 'جملهٔ اشتباه را اصلاح کن.', explanation: 'بعد از He از is استفاده کن.', hint: 'فعل بعد از He', incorrect_sentence: 'He are tall.', group: 'Appearance' }),
    item('evolve-1-l02-02-gc-02', { expected_answer: "My friends aren't boring.", accepted_answers: ['My friends are not boring.'], translation: 'دوستانم خسته‌کننده نیستند.', question: 'جملهٔ اشتباه را اصلاح کن.', explanation: 'با اسم جمع aren’t درست است.', hint: 'اسم جمع', incorrect_sentence: "My friends isn't boring.", group: 'Personality' }),
  ];

  const pn = [
    item('evolve-1-l02-02-pn-01', { operation: 'negative', expected_answer: "He's not tall.", accepted_answers: ['He is not tall.', "He isn't tall."], translation: 'او قدبلند نیست.', question: 'جمله را منفی کن: He is tall.', explanation: 'not را بعد از is بگذار.', hint: 'منفی فعل be', group: 'Appearance' }),
    item('evolve-1-l02-02-pn-02', { operation: 'negative', expected_answer: "She's not old.", accepted_answers: ['She is not old.', "She isn't old."], translation: 'او پیر نیست.', question: 'جمله را منفی کن: She is old.', explanation: 'not را بعد از is بگذار.', hint: 'منفی فعل be', group: 'Age' }),
  ];

  const mc = [
    item('evolve-1-l02-02-mc-01', { expected_answer: 'tall', question: 'متضاد short کدام است؟', translation: 'قدبلند', explanation: 'tall متضاد short است.', hint: 'صفت ظاهر', options: ['tall', 'shy', 'old', 'cool'], group: 'Appearance' }),
    item('evolve-1-l02-02-mc-02', { expected_answer: 'boring', question: 'متضاد interesting کدام است؟', translation: 'خسته‌کننده', explanation: 'boring متضاد interesting است.', hint: 'صفت شخصیت', options: ['funny', 'boring', 'smart', 'cool'], group: 'Personality' }),
    item('evolve-1-l02-02-mc-03', { expected_answer: 'really', question: 'I ___ like chocolate.', translation: 'من واقعاً شکلات دوست دارم.', explanation: 'really قبل از فعل برای تأکید.', hint: 'قید شدت قبل از فعل', options: ['very', 'really', 'so', 'short'] }),
  ];

  const voc = synItems(
    [
      { q: 'Opposite: short', a: 'tall', meaning: 'کوتاه‌قد', group: 'Appearance' },
      { q: 'Opposite: tall', a: 'short', meaning: 'قدبلند', group: 'Appearance' },
      { q: 'Synonym: pretty', a: 'beautiful', meaning: 'زیبا', group: 'Appearance' },
      { q: 'Opposite: boring', a: 'interesting', meaning: 'خسته‌کننده', group: 'Personality' },
      { q: 'Synonym: funny', a: 'humorous', meaning: 'بامزه', group: 'Personality' },
      { q: 'Synonym: smart', a: 'clever', meaning: 'باهوش', group: 'Personality' },
      { q: 'Opposite: smart', a: 'stupid', meaning: 'باهوش', group: 'Personality' },
      { q: 'Opposite: shy', a: 'bold', meaning: 'خجالتی', group: 'Personality' },
      { q: 'Opposite: funny', a: 'serious', meaning: 'بامزه', group: 'Personality' },
      { q: 'Synonym: elderly', a: 'old', meaning: 'سالمند', group: 'Age' },
      { q: 'Opposite: elderly', a: 'young', meaning: 'سالمند', group: 'Age' },
      { q: 'Synonym: buddy', a: 'friend', meaning: 'رفیق' },
      { q: 'Opposite: far', a: 'near', meaning: 'دور' },
      { q: 'Synonym: a little bit', a: 'slightly', meaning: 'کمی' },
      { q: 'Synonym: like', a: 'love', meaning: 'دوست داشتن' },
      { q: 'Synonym: character', a: 'personality', meaning: 'شخصیت' },
    ],
    'evolve-1-l02-02-voc',
  );

  const dic = [
    ...dictationFor(age, 'evolve-1-l02-02-dic-age', 'Age'),
    ...dictationFor(appearance, 'evolve-1-l02-02-dic-app', 'Appearance'),
    ...dictationFor(personality, 'evolve-1-l02-02-dic-per', 'Personality'),
    ...dictationFor(other, 'evolve-1-l02-02-dic-o'),
  ];

  return {
    schema_version: '2.0',
    book: 'evolve-1',
    lesson: 'lesson-02-02',
    title: "Lesson 2.2 – They're Really Funny!",
    exercises: exerciseBundle('evolve-1-l02-02', { tr, wt, vt, sb, gc, pn, mc, voc, dic }),
    lesson_content: { vocabulary, sentences, grammar, stories },
  };
}

// ───────────────────────────── 2.3 ─────────────────────────────
function build23() {
  const months = [
    ['January', '/ˈdʒænjuˌeri/', 'ژانویه'],
    ['February', '/ˈfebruˌeri/', 'فوریه'],
    ['March', '/mɑːrtʃ/', 'مارس'],
    ['April', '/ˈeɪprəl/', 'آوریل'],
    ['May', '/meɪ/', 'مه'],
    ['June', '/dʒuːn/', 'ژوئن'],
    ['July', '/dʒuˈlaɪ/', 'ژوئیه'],
    ['August', '/ˈɔːɡəst/', 'اوت'],
    ['September', '/sepˈtembər/', 'سپتامبر'],
    ['October', '/ɑːkˈtoʊbər/', 'اکتبر'],
    ['November', '/noʊˈvembər/', 'نوامبر'],
    ['December', '/dɪˈsembər/', 'دسامبر'],
  ].map(([word, ipa, meaning]) => ({ word, ipa, meaning, category: 'Months' }));

  const ordinals = [
    // first is already taught in Unit 1 (first name); skip repeating it as vocabulary
    ['second', '/ˈsekənd/', 'دوم'],
    ['third', '/θɝːd/', 'سوم'],
    ['fourth', '/fɔːrθ/', 'چهارم'],
    ['fifth', '/fɪfθ/', 'پنجم'],
    ['sixth', '/sɪksθ/', 'ششم'],
    ['seventh', '/ˈsevənθ/', 'هفتم'],
    ['eighth', '/eɪtθ/', 'هشتم'],
    ['ninth', '/naɪnθ/', 'نهم'],
    ['tenth', '/tenθ/', 'دهم'],
    ['eleventh', '/ɪˈlevənθ/', 'یازدهم'],
    ['twelfth', '/twelfθ/', 'دوازدهم'],
    ['thirteenth', '/ˌθɝːˈtiːnθ/', 'سیزدهم'],
    ['fourteenth', '/ˌfɔːrˈtiːnθ/', 'چهاردهم'],
    ['fifteenth', '/ˌfɪfˈtiːnθ/', 'پانزدهم'],
    ['sixteenth', '/ˌsɪkˈstiːnθ/', 'شانزدهم'],
    ['seventeenth', '/ˌsevənˈtiːnθ/', 'هفدهم'],
    ['eighteenth', '/ˌeɪˈtiːnθ/', 'هجدهم'],
    ['nineteenth', '/ˌnaɪnˈtiːnθ/', 'نوزدهم'],
    ['twentieth', '/ˈtwentiəθ/', 'بیستم'],
    ['twenty-first', '/ˌtwenti ˈfɝːst/', 'بیست‌ویکم'],
    ['twenty-second', '/ˌtwenti ˈsekənd/', 'بیست‌ودوم'],
    ['thirtieth', '/ˈθɝːtiəθ/', 'سی‌ام'],
    ['thirty-first', '/ˌθɝːti ˈfɝːst/', 'سی‌ویکم'],
  ].map(([word, ipa, meaning]) => ({ word, ipa, meaning, category: 'Ordinals' }));

  const other = [
    { word: 'birthday', ipa: '/ˈbɝːθˌdeɪ/', meaning: 'روز تولد' },
    { word: 'birthday party', ipa: '/ˈbɝːθˌdeɪ ˈpɑːrti/', meaning: 'جشن تولد' },
    { word: 'age', ipa: '/eɪdʒ/', meaning: 'سن' },
    { word: 'month', ipa: '/mʌnθ/', meaning: 'ماه' },
    { word: 'date', ipa: '/deɪt/', meaning: 'تاریخ؛ روز مشخص از ماه' },
    { word: 'mistake', ipa: '/mɪˈsteɪk/', meaning: 'اشتباه' },
    { word: 'years old', ipa: '/jɪrz oʊld/', meaning: 'ساله' },
  ];
  // happy is already in 2.1
  const vocabulary = [...months, ...ordinals, ...other];
  for (const w of vocabulary) assertNew(w.word);
  markTaught(vocabulary.map((v) => v.word));

  const sentences = [
    { en: 'How old are you?', fa: 'چند سالته؟' },
    { en: 'How old is he?', fa: 'او چند سال دارد؟' },
    { en: 'How old is your grandmother?', fa: 'مادربزرگت چند سال دارد؟' },
    { en: "He's four.", fa: 'او چهار ساله است.' },
    { en: "He's three years old.", fa: 'او سه سال دارد.' },
    { en: "I'm 30.", fa: 'من ۳۰ ساله‌ام.' },
    { en: "I'm 30 years old.", fa: 'من ۳۰ ساله‌ام.' },
    { en: 'When is your birthday?', fa: 'تولدت چه زمانی است؟' },
    { en: "When's his birthday?", fa: 'تولد او (مذکر) چه زمانی است؟' },
    { en: "When's her birthday?", fa: 'تولد او (مونث) چه زمانی است؟' },
    { en: 'My birthday is in February.', fa: 'تولدم در ماه فوریه است.' },
    { en: "It's in March.", fa: 'در ماه مارس است.' },
    { en: "It's on March 2nd.", fa: 'در دوم مارس است.' },
    { en: 'His party is on March 29th.', fa: 'جشن او در ۲۹ مارس است.' },
    { en: 'My birthday is in March.', fa: 'تولد من در ماه مارس است.' },
    { en: 'Happy birthday!', fa: 'تولدت مبارک!' },
    { en: 'No, sorry.', fa: 'نه، ببخشید.' },
    { en: 'No, sorry, twenty-one.', fa: 'نه، ببخشید، بیست‌ویک.' },
  ];

  const grammar = [
    {
      title: 'پرسیدن سن: How old …?',
      explanation: 'برای پرسیدن سن از How old + am/is/are + فاعل؟ استفاده می‌کنیم.',
      examples: [
        { en: 'How old are you?', fa: 'چند سالته؟' },
        { en: 'How old is he?', fa: 'او چند سال دارد؟' },
        { en: 'How old is your grandmother?', fa: 'مادربزرگت چند سال دارد؟' },
      ],
    },
    {
      title: 'گفتن سن',
      explanation: 'سن را با فاعل + am/is/are + عدد (+ years old) می‌گوییم. از has استفاده نمی‌کنیم.',
      examples: [
        { en: "He's four.", fa: 'او چهار ساله است.' },
        { en: "He's three years old.", fa: 'او سه سال دارد.' },
        { en: "I'm 30 years old.", fa: 'من ۳۰ ساله‌ام.' },
      ],
    },
    {
      title: 'پرسیدن و گفتن تاریخ تولد',
      explanation: 'با When is / When’s … birthday؟ تاریخ تولد را می‌پرسیم. When’s شکل کوتاه When is است.',
      examples: [
        { en: 'When is your birthday?', fa: 'تولدت چه زمانی است؟' },
        { en: "When's his birthday?", fa: 'تولد او (مذکر) چه زمانی است؟' },
        { en: 'My birthday is in February.', fa: 'تولدم در ماه فوریه است.' },
      ],
    },
    {
      title: 'حرف اضافهٔ زمان: in و on',
      explanation: 'برای ماه و سال از in و برای تاریخ مشخص از on استفاده می‌کنیم: in March / on March 2nd.',
      examples: [
        { en: "It's in March.", fa: 'در ماه مارس است.' },
        { en: "It's on March 2nd.", fa: 'در دوم مارس است.' },
        { en: 'His party is on March 29th.', fa: 'جشن او در ۲۹ مارس است.' },
      ],
    },
  ];

  const stories = [
    {
      title: 'سن و تولد',
      lines: [
        { en: 'How old are you?', fa: 'چند سالته؟' },
        { en: "I'm 30 years old.", fa: 'من ۳۰ ساله‌ام.' },
        { en: 'When is your birthday?', fa: 'تولدت چه زمانی است؟' },
        { en: 'My birthday is in March.', fa: 'تولد من در ماه مارس است.' },
        { en: "It's on March 2nd.", fa: 'در دوم مارس است.' },
        { en: 'Happy birthday!', fa: 'تولدت مبارک!' },
        { en: 'No, sorry, twenty-one.', fa: 'نه، ببخشید، بیست‌ویک.' },
      ],
    },
  ];

  const tr = [
    item('evolve-1-l02-03-tr-01', { expected_answer: 'How old are you?', translation: 'چند سالته؟', question: 'چند سالته؟', explanation: 'How old + are + you', hint: 'پرسیدن سن' }),
    item('evolve-1-l02-03-tr-02', { expected_answer: 'How old is he?', translation: 'او چند سال دارد؟', question: 'او چند سال دارد؟', explanation: 'با he از is استفاده کن.', hint: 'How old + is + he' }),
    item('evolve-1-l02-03-tr-03', { expected_answer: "I'm 30 years old.", accepted_answers: ['I am 30 years old.'], translation: 'من ۳۰ ساله‌ام.', question: 'من ۳۰ ساله‌ام.', explanation: 'عدد + years old', hint: 'years old = ساله' }),
    item('evolve-1-l02-03-tr-04', { expected_answer: 'When is your birthday?', translation: 'تولدت چه زمانی است؟', question: 'تولدت چه زمانی است؟', explanation: 'When is + your birthday', hint: 'birthday = تولد' }),
    item('evolve-1-l02-03-tr-05', { expected_answer: 'My birthday is in February.', translation: 'تولدم در ماه فوریه است.', question: 'تولدم در ماه فوریه است.', explanation: 'برای ماه از in استفاده کن.', hint: 'in + ماه', group: 'Months' }),
    item('evolve-1-l02-03-tr-06', { expected_answer: "It's in March.", accepted_answers: ['It is in March.'], translation: 'در ماه مارس است.', question: 'در ماه مارس است.', explanation: 'in قبل از نام ماه.', hint: 'in + March', group: 'Months' }),
    item('evolve-1-l02-03-tr-07', { expected_answer: "It's on March 2nd.", accepted_answers: ['It is on March 2nd.'], translation: 'در دوم مارس است.', question: 'در دوم مارس است.', explanation: 'برای تاریخ مشخص از on استفاده کن.', hint: 'on + تاریخ', group: 'Months' }),
    item('evolve-1-l02-03-tr-08', { expected_answer: 'Happy birthday!', translation: 'تولدت مبارک!', question: 'تولدت مبارک!', explanation: 'عبارت تبریک تولد.', hint: 'birthday = تولد' }),
    item('evolve-1-l02-03-tr-09', { expected_answer: "He's three years old.", accepted_answers: ['He is three years old.'], translation: 'او سه سال دارد.', question: 'او سه سال دارد.', explanation: 'is + عدد + years old', hint: 'years old' }),
    item('evolve-1-l02-03-tr-10', { expected_answer: 'No, sorry, twenty-one.', translation: 'نه، ببخشید، بیست‌ویک.', question: 'نه، ببخشید، بیست‌ویک.', explanation: 'برای اصلاح اشتباه در مکالمه.', hint: 'اصلاح عدد', group: 'Ordinals' }),
  ];
  // Fix last hint - twenty-one is a cardinal from 2.1, not ordinal. Remove Ordinals group from that item.
  tr[9].group = undefined;
  tr[9].hint = 'عبارت اصلاح اشتباه';

  const wt = [
    item('evolve-1-l02-03-wt-01', { expected_answer: 'When is your birthday?', translation: 'تولدت چه زمانی است؟', hint: 'birthday = تولد', word_bank: ['تولدت', 'چه', 'زمانی', 'است'] }),
    item('evolve-1-l02-03-wt-02', { expected_answer: 'My birthday is in March.', translation: 'تولد من در ماه مارس است.', hint: 'in + ماه', word_bank: ['تولد', 'من', 'در', 'مارس', 'است'], group: 'Months' }),
  ];

  const vt = [
    item('evolve-1-l02-03-vt-01', { expected_answer: 'How old are you?', translation: 'چند سالته؟', question: 'چند سالته؟', explanation: 'پرسیدن سن.', hint: 'How old' }),
    item('evolve-1-l02-03-vt-02', { expected_answer: "It's on March 2nd.", accepted_answers: ['It is on March 2nd.'], translation: 'در دوم مارس است.', question: 'در دوم مارس است.', explanation: 'on برای تاریخ.', hint: 'on + تاریخ', group: 'Months' }),
  ];

  const sb = [
    item('evolve-1-l02-03-sb-01', { expected_answer: 'How old are you?', translation: 'چند سالته؟', question: 'کلمات را مرتب کن.', explanation: 'How old اول می‌آید.', hint: 'پرسیدن سن', word_bank: ['How', 'old', 'are', 'you?'] }),
    item('evolve-1-l02-03-sb-02', { expected_answer: 'My birthday is in February.', translation: 'تولدم در ماه فوریه است.', question: 'کلمات را مرتب کن.', explanation: 'in قبل از ماه.', hint: 'in + ماه', word_bank: wordBankFrom('My birthday is in February.'), group: 'Months' }),
    item('evolve-1-l02-03-sb-03', { expected_answer: "It's on March 2nd.", translation: 'در دوم مارس است.', question: 'کلمات را مرتب کن.', explanation: 'on قبل از تاریخ.', hint: 'on + تاریخ', word_bank: ["It's", 'on', 'March', '2nd.'], group: 'Months' }),
  ];

  const gc = [
    item('evolve-1-l02-03-gc-01', { expected_answer: "It's in March.", accepted_answers: ['It is in March.'], translation: 'در ماه مارس است.', question: 'جملهٔ اشتباه را اصلاح کن.', explanation: 'برای ماه از in استفاده می‌کنیم، نه on.', hint: 'حرف اضافهٔ ماه', incorrect_sentence: "It's on March.", group: 'Months' }),
    item('evolve-1-l02-03-gc-02', { expected_answer: "It's on March 2nd.", accepted_answers: ['It is on March 2nd.'], translation: 'در دوم مارس است.', question: 'جملهٔ اشتباه را اصلاح کن.', explanation: 'برای تاریخ مشخص از on استفاده می‌کنیم.', hint: 'حرف اضافهٔ تاریخ', incorrect_sentence: "It's in March 2nd.", group: 'Months' }),
  ];

  const pn = [
    item('evolve-1-l02-03-pn-01', { operation: 'question', expected_answer: 'How old is he?', translation: 'او چند سال دارد؟', question: 'جمله را سؤالی کن: He is four.', explanation: 'How old + is + he', hint: 'پرسیدن سن' }),
  ];

  const mc = [
    item('evolve-1-l02-03-mc-01', { expected_answer: 'in', question: 'My birthday is ___ February.', translation: 'تولدم در فوریه است.', explanation: 'برای ماه in می‌آید.', hint: 'حرف اضافهٔ ماه', options: ['in', 'on', 'at', 'to'], group: 'Months' }),
    item('evolve-1-l02-03-mc-02', { expected_answer: 'on', question: "It's ___ March 2nd.", translation: 'در دوم مارس است.', explanation: 'برای تاریخ on می‌آید.', hint: 'حرف اضافهٔ تاریخ', options: ['in', 'on', 'at', 'by'], group: 'Months' }),
    item('evolve-1-l02-03-mc-03', { expected_answer: 'first', question: 'شکل ترتیبی 1 کدام است؟', translation: 'اول', explanation: '1st = first', hint: 'عدد ترتیبی', options: ['one', 'first', 'oneth', 'once'], group: 'Ordinals' }),
    item('evolve-1-l02-03-mc-04', { expected_answer: 'twelfth', question: 'شکل ترتیبی 12 کدام است؟', translation: 'دوازدهم', explanation: '12th = twelfth با th', hint: 'استثنای 12', options: ['twelveth', 'twelfth', 'twelve', 'second'], group: 'Ordinals' }),
  ];

  const voc = synItems(
    [
      { q: 'Synonym: birthday', a: 'date of birth', meaning: 'روز تولد' },
      { q: 'Opposite: second', a: 'first', meaning: 'دوم', group: 'Ordinals' },
    ],
    'evolve-1-l02-03-voc',
  );
  // date of birth is new phrase - add to vocabulary
  vocabulary.push({ word: 'date of birth', ipa: '/deɪt əv bɝːθ/', meaning: 'تاریخ تولد (رسمی‌تر)' });
  assertNew('date of birth');
  markTaught(['date of birth']);

  const dic = [
    ...dictationFor(months, 'evolve-1-l02-03-dic-m', 'Months'),
    ...dictationFor(ordinals, 'evolve-1-l02-03-dic-o', 'Ordinals'),
    ...dictationFor([...other, vocabulary[vocabulary.length - 1]], 'evolve-1-l02-03-dic-x'),
  ];

  return {
    schema_version: '2.0',
    book: 'evolve-1',
    lesson: 'lesson-02-03',
    title: 'Lesson 2.3 – When Is Your Birthday?',
    exercises: exerciseBundle('evolve-1-l02-03', { tr, wt, vt, sb, gc, pn, mc, voc, dic }),
    lesson_content: { vocabulary, sentences, grammar, stories },
  };
}

// ───────────────────────────── 2.4 ─────────────────────────────
function build24() {
  const places = [
    { word: 'under', ipa: '/ˈʌndər/', meaning: 'زیر', category: 'Prepositions' },
    { word: 'above', ipa: '/əˈbʌv/', meaning: 'بالای چیزی، در ارتفاع بالاتر', category: 'Prepositions' },
    { word: 'below', ipa: '/bɪˈloʊ/', meaning: 'پایین‌تر از', category: 'Prepositions' },
    { word: 'next to', ipa: '/ˈnekst tə/', meaning: 'کنارِ، چسبیده به', category: 'Prepositions' },
    // by is already taught in Unit 1; keep as synonym answer only
    { word: 'between', ipa: '/bɪˈtwiːn/', meaning: 'بینِ دو نفر یا دو چیز', category: 'Prepositions' },
    { word: 'in front of', ipa: '/ɪn ˈfrʌnt əv/', meaning: 'جلویِ', category: 'Prepositions' },
    { word: 'behind', ipa: '/bɪˈhaɪnd/', meaning: 'پشتِ، عقبِ', category: 'Prepositions' },
    { word: 'across from', ipa: '/əˈkrɔːs frəm/', meaning: 'روبه‌رویِ', category: 'Prepositions' },
    { word: 'on the left', ipa: '/ɑːn ðə left/', meaning: 'در سمت چپ', category: 'Prepositions' },
    { word: 'on the right', ipa: '/ɑːn ðə raɪt/', meaning: 'در سمت راست', category: 'Prepositions' },
  ];
  // in, at, on taught already as words? in/at/on are taught. Don't re-add as Prepositions category alone - they're used in phrases. next to etc are new.

  const other = [
    { word: 'post', ipa: '/poʊst/', meaning: 'پست در شبکهٔ اجتماعی' },
    { word: 'letter', ipa: '/ˈletər/', meaning: 'حرف الفبا؛ نامه' },
    { word: 'Seattle', ipa: '/siˈætəl/', meaning: 'سیاتل' },
    { word: 'him', ipa: '/hɪm/', meaning: 'او را (مذکر؛ مفعولی)' },
    { word: 'us', ipa: '/ʌs/', meaning: 'ما را (مفعولی)' },
    { word: 'them', ipa: '/ðem/', meaning: 'آن‌ها را (مفعولی)' },
    { word: 'bag', ipa: '/bæɡ/', meaning: 'کیف' },
    { word: 'clock', ipa: '/klɑːk/', meaning: 'ساعت دیواری' },
    { word: 'car', ipa: '/kɑːr/', meaning: 'ماشین' },
    { word: 'bank', ipa: '/bæŋk/', meaning: 'بانک' },
    { word: 'left', ipa: '/left/', meaning: 'چپ' },
    { word: 'right', ipa: '/raɪt/', meaning: 'راست؛ درست' },
  ];
  // right was added in 2.1 as "درست". Conflict! 2.1 has right. Don't add right again.
  // left is new. on the left/right phrases include left/right words - right already taught.
  const otherFixed = other.filter((w) => w.word !== 'right');
  const vocabulary = [...places, ...otherFixed];
  for (const w of vocabulary) assertNew(w.word);
  markTaught(vocabulary.map((v) => v.word));

  const sentences = [
    { en: "Here's my band.", fa: 'این گروه موسیقی من است.' },
    { en: "I'm next to Joshua.", fa: 'من کنار جاشوا هستم.' },
    { en: "I'm next to my friend.", fa: 'من کنار دوستم هستم.' },
    { en: 'Guy is next to me.', fa: 'گای کنار من است.' },
    { en: 'Guy is between Nuwa and me.', fa: 'گای بین نوا و من است.' },
    { en: 'My friend is between my brother and me.', fa: 'دوست من بین برادرم و من است.' },
    { en: 'Nuwa is on the left.', fa: 'نوا سمت چپ است.' },
    { en: 'My brother is on the left.', fa: 'برادر من سمت چپ است.' },
    { en: 'My sister is on the right.', fa: 'خواهر من سمت راست است.' },
    { en: "She's here for school.", fa: 'او برای تحصیل اینجاست.' },
    { en: "He's really funny.", fa: 'او واقعاً بامزه است.' },
    { en: "She's interesting and smart.", fa: 'او جالب و باهوش است.' },
    { en: 'My mom and dad are here.', fa: 'مادر و پدرم اینجا هستند.' },
    { en: "We're four college students in Seattle, and we're in a band.", fa: 'ما چهار دانشجوی کالج در سیاتل هستیم و عضو یک گروه موسیقی هستیم.' },
    { en: "We're in Seattle.", fa: 'ما در سیاتل هستیم.' },
    { en: "We're at college.", fa: 'ما در کالج هستیم.' },
    { en: 'The book is on the table.', fa: 'کتاب روی میز است.' },
    { en: 'The bag is under the chair.', fa: 'کیف زیر صندلی است.' },
    { en: 'The clock is above the door.', fa: 'ساعت بالای در است.' },
    { en: 'The picture is below the clock.', fa: 'تصویر پایین‌تر از ساعت است.' },
    { en: 'The car is in front of the house.', fa: 'ماشین جلوی خانه است.' },
    { en: 'The bag is behind the chair.', fa: 'کیف پشت صندلی است.' },
    { en: 'The bank is across from the school.', fa: 'بانک روبه‌روی مدرسه است.' },
    { en: 'Sit by me.', fa: 'کنار من بنشین.' },
    { en: 'My father is behind me.', fa: 'پدر من پشت من است.' },
  ];

  // Filter practice to avoid name-as-answer: use versions without Joshua/Guy/Nuwa for typed answers; keep names in story only.
  const practiceSafe = sentences.filter(
    (s) => !/\b(Joshua|Guy|Nuwa)\b/.test(s.en) || s.en.includes('and me'),
  );
  // Actually "Guy is next to me" has Guy as subject - learner types the name. Remove those from practice.
  // Keep grammar examples that don't require typing names as the focus - still typing Guy. Remove from practice items.

  const grammar = [
    {
      title: 'حروف اضافهٔ مکان',
      explanation: 'برای گفتن جای افراد و چیزها از حروف اضافهٔ مکان مثل next to، between، in front of، behind، on the left و on the right استفاده می‌کنیم.',
      examples: [
        { en: "I'm next to my friend.", fa: 'من کنار دوستم هستم.' },
        { en: 'My friend is between my brother and me.', fa: 'دوست من بین برادرم و من است.' },
        { en: 'The bag is behind the chair.', fa: 'کیف پشت صندلی است.' },
      ],
    },
    {
      title: 'ضمیر مفعولی بعد از حرف اضافه',
      explanation: 'بعد از حرف اضافه از ضمیر مفعولی استفاده می‌کنیم: me، him، her، us، them — نه I یا he.',
      examples: [
        { en: "I'm next to my friend.", fa: 'من کنار دوستم هستم.' },
        { en: 'My friend is between my brother and me.', fa: 'دوست من بین برادرم و من است.' },
        { en: 'Sit by me.', fa: 'کنار من بنشین.' },
      ],
    },
    {
      title: 'حرف ربط and',
      explanation: 'and واژه‌ها، صفت‌ها یا دو بخش جمله را به هم وصل می‌کند.',
      examples: [
        { en: "She's interesting and smart.", fa: 'او جالب و باهوش است.' },
        { en: 'My mom and dad are here.', fa: 'مادر و پدرم اینجا هستند.' },
        { en: "We're four college students in Seattle, and we're in a band.", fa: 'ما چهار دانشجوی کالج در سیاتل هستیم و عضو یک گروه موسیقی هستیم.' },
      ],
    },
  ];

  const stories = [
    {
      title: 'عکس گروه موسیقی',
      lines: [
        { en: "Here's my band.", fa: 'این گروه موسیقی من است.' },
        { en: "We're four college students in Seattle, and we're in a band.", fa: 'ما چهار دانشجوی کالج در سیاتل هستیم و عضو یک گروه موسیقی هستیم.' },
        { en: "I'm next to Joshua.", fa: 'من کنار جاشوا هستم.' },
        { en: 'Nuwa is on the left.', fa: 'نوا سمت چپ است.' },
        { en: 'Guy is between Nuwa and me.', fa: 'گای بین نوا و من است.' },
        { en: "She's here for school.", fa: 'او برای تحصیل اینجاست.' },
        { en: "He's really funny.", fa: 'او واقعاً بامزه است.' },
        { en: "She's interesting and smart.", fa: 'او جالب و باهوش است.' },
      ],
    },
  ];

  const tr = [
    item('evolve-1-l02-04-tr-01', { expected_answer: "Here's my band.", accepted_answers: ['Here is my band.'], translation: 'این گروه موسیقی من است.', question: 'این گروه موسیقی من است.', explanation: "Here's شکل کوتاه Here is است.", hint: 'band = گروه موسیقی' }),
    item('evolve-1-l02-04-tr-02', { expected_answer: "I'm next to my friend.", accepted_answers: ['I am next to my friend.'], translation: 'من کنار دوستم هستم.', question: 'من کنار دوستم هستم.', explanation: 'next to یعنی کنار.', hint: 'next to = کنار', group: 'Prepositions' }),
    item('evolve-1-l02-04-tr-03', { expected_answer: 'My friend is between my brother and me.', translation: 'دوست من بین برادرم و من است.', question: 'دوست من بین برادرم و من است.', explanation: 'بعد از حرف اضافه me می‌آید، نه I.', hint: 'between A and me', group: 'Prepositions' }),
    item('evolve-1-l02-04-tr-04', { expected_answer: 'My brother is on the left.', translation: 'برادر من سمت چپ است.', question: 'برادر من سمت چپ است.', explanation: 'on the left یعنی سمت چپ.', hint: 'on the left', group: 'Prepositions' }),
    item('evolve-1-l02-04-tr-05', { expected_answer: 'My sister is on the right.', translation: 'خواهر من سمت راست است.', question: 'خواهر من سمت راست است.', explanation: 'on the right یعنی سمت راست.', hint: 'on the right', group: 'Prepositions' }),
    item('evolve-1-l02-04-tr-06', { expected_answer: 'The bag is under the chair.', translation: 'کیف زیر صندلی است.', question: 'کیف زیر صندلی است.', explanation: 'under یعنی زیر.', hint: 'under = زیر', group: 'Prepositions' }),
    item('evolve-1-l02-04-tr-07', { expected_answer: 'The bag is behind the chair.', translation: 'کیف پشت صندلی است.', question: 'کیف پشت صندلی است.', explanation: 'behind یعنی پشت.', hint: 'behind = پشت', group: 'Prepositions' }),
    item('evolve-1-l02-04-tr-08', { expected_answer: 'The car is in front of the house.', translation: 'ماشین جلوی خانه است.', question: 'ماشین جلوی خانه است.', explanation: 'in front of یعنی جلوی.', hint: 'in front of = جلوی', group: 'Prepositions' }),
    item('evolve-1-l02-04-tr-09', { expected_answer: 'The bank is across from the school.', translation: 'بانک روبه‌روی مدرسه است.', question: 'بانک روبه‌روی مدرسه است.', explanation: 'across from یعنی روبه‌رو.', hint: 'across from = روبه‌روی', group: 'Prepositions' }),
    item('evolve-1-l02-04-tr-10', { expected_answer: "She's interesting and smart.", accepted_answers: ['She is interesting and smart.'], translation: 'او جالب و باهوش است.', question: 'او جالب و باهوش است.', explanation: 'and دو صفت را وصل می‌کند.', hint: 'and برای وصل کردن' }),
    item('evolve-1-l02-04-tr-11', { expected_answer: 'Sit by me.', translation: 'کنار من بنشین.', question: 'کنار من بنشین.', explanation: 'by یعنی کنار؛ بعد از آن me.', hint: 'by = کنار', group: 'Prepositions' }),
    item('evolve-1-l02-04-tr-12', { expected_answer: 'My father is behind me.', translation: 'پدر من پشت من است.', question: 'پدر من پشت من است.', explanation: 'behind + ضمیر مفعولی', hint: 'behind = پشت', group: 'Prepositions' }),
  ];

  const wt = [
    item('evolve-1-l02-04-wt-01', { expected_answer: "I'm next to my friend.", accepted_answers: ['I am next to my friend.'], translation: 'من کنار دوستم هستم.', hint: 'next to = کنار', word_bank: ['من', 'کنار', 'دوست', 'هستم'], group: 'Prepositions' }),
    item('evolve-1-l02-04-wt-02', { expected_answer: 'The bag is under the chair.', translation: 'کیف زیر صندلی است.', hint: 'under = زیر', word_bank: ['کیف', 'زیر', 'صندلی', 'است'], group: 'Prepositions' }),
  ];

  const vt = [
    item('evolve-1-l02-04-vt-01', { expected_answer: 'My sister is on the right.', translation: 'خواهر من سمت راست است.', question: 'خواهر من سمت راست است.', explanation: 'on the right', hint: 'on the right', group: 'Prepositions' }),
    item('evolve-1-l02-04-vt-02', { expected_answer: "Here's my band.", accepted_answers: ['Here is my band.'], translation: 'این گروه موسیقی من است.', question: 'این گروه موسیقی من است.', explanation: "Here's = Here is", hint: 'band از درس‌های قبل' }),
  ];

  const sb = [
    item('evolve-1-l02-04-sb-01', { expected_answer: "I'm next to my friend.", translation: 'من کنار دوستم هستم.', question: 'کلمات را مرتب کن.', explanation: 'next to قبل از اسم.', hint: 'next to', word_bank: ["I'm", 'next', 'to', 'my', 'friend.'], group: 'Prepositions' }),
    item('evolve-1-l02-04-sb-02', { expected_answer: 'The bag is behind the chair.', translation: 'کیف پشت صندلی است.', question: 'کلمات را مرتب کن.', explanation: 'behind قبل از the chair.', hint: 'behind', word_bank: wordBankFrom('The bag is behind the chair.'), group: 'Prepositions' }),
    item('evolve-1-l02-04-sb-03', { expected_answer: 'Sit by me.', translation: 'کنار من بنشین.', question: 'کلمات را مرتب کن.', explanation: 'by + me', hint: 'ضمیر مفعولی', word_bank: wordBankFrom('Sit by me.'), group: 'Prepositions' }),
  ];

  const gc = [
    item('evolve-1-l02-04-gc-01', { expected_answer: 'My friend is between my brother and me.', translation: 'دوست من بین برادرم و من است.', question: 'جملهٔ اشتباه را اصلاح کن.', explanation: 'بعد از حرف اضافه me درست است، نه I.', hint: 'ضمیر مفعولی', incorrect_sentence: 'My friend is between my brother and I.', group: 'Prepositions' }),
    item('evolve-1-l02-04-gc-02', { expected_answer: 'The clock is above the door.', translation: 'ساعت بالای در است.', question: 'جملهٔ اشتباه را اصلاح کن.', explanation: 'above یعنی بالای.', hint: 'above', incorrect_sentence: 'The clock is under the door.', group: 'Prepositions' }),
  ];

  const pn = [
    item('evolve-1-l02-04-pn-01', { operation: 'question', expected_answer: "Here's my band.", accepted_answers: ['Here is my band.'], translation: 'این گروه موسیقی من است.', question: 'با Here’s معرفی کن: my band', explanation: "Here's + اسم", hint: "Here's" }),
  ];
  // That question form is awkward. Replace with a better negative/question from available sentences.
  pn.length = 0;
  pn.push(
    item('evolve-1-l02-04-pn-01', {
      operation: 'negative',
      expected_answer: "We're not in Seattle.",
      accepted_answers: ['We are not in Seattle.'],
      translation: 'ما در سیاتل نیستیم.',
      question: 'جمله را منفی کن: We are in Seattle.',
      explanation: 'not بعد از are',
      hint: 'منفی be',
    }),
  );
  // "We're not in Seattle" not in sentences list - add it or use notes. Notes have "We're in Seattle." Add negative to sentences.
  sentences.push({ en: "We're not in Seattle.", fa: 'ما در سیاتل نیستیم.' });

  const mc = [
    item('evolve-1-l02-04-mc-01', { expected_answer: 'me', question: 'Guy is next to ___.', translation: 'کنار من', explanation: 'بعد از حرف اضافه ضمیر مفعولی می‌آید.', hint: 'ضمیر مفعولی', options: ['I', 'me', 'my', 'he'] }),
    item('evolve-1-l02-04-mc-02', { expected_answer: 'behind', question: 'The bag is ___ the chair.', translation: 'کیف پشت صندلی است.', explanation: 'behind یعنی پشت.', hint: 'حرف اضافهٔ مکان', options: ['behind', 'between', 'above', 'across'], group: 'Prepositions' }),
    item('evolve-1-l02-04-mc-03', { expected_answer: 'between', question: 'My friend is ___ my brother and me.', translation: 'بین', explanation: 'between برای بین دو نفر.', hint: 'بین دو نفر', options: ['next to', 'between', 'behind', 'above'], group: 'Prepositions' }),
  ];

  const voc = synItems(
    [
      { q: 'Synonym: next to', a: 'by', meaning: 'کنار', group: 'Prepositions' },
      { q: 'Opposite: in front of', a: 'behind', meaning: 'جلوی', group: 'Prepositions' },
      { q: 'Opposite: above', a: 'below', meaning: 'بالای', group: 'Prepositions' },
      { q: 'Opposite: on the left', a: 'on the right', meaning: 'سمت چپ', group: 'Prepositions' },
    ],
    'evolve-1-l02-04-voc',
  );

  const dic = [...dictationFor(places, 'evolve-1-l02-04-dic-p', 'Prepositions'), ...dictationFor(otherFixed, 'evolve-1-l02-04-dic-x')];

  return {
    schema_version: '2.0',
    book: 'evolve-1',
    lesson: 'lesson-02-04',
    title: "Lesson 2.4 – Here's My Band",
    exercises: exerciseBundle('evolve-1-l02-04', { tr, wt, vt, sb, gc, pn, mc, voc, dic }),
    lesson_content: { vocabulary, sentences, grammar, stories },
  };
}

// ───────────────────────────── 2.5 ─────────────────────────────
function build25() {
  const weather = [
    { word: 'season', ipa: '/ˈsiːzən/', meaning: 'فصل', category: 'Weather' },
    { word: 'weather', ipa: '/ˈweðər/', meaning: 'آب‌وهوا', category: 'Weather' },
    { word: 'sunny', ipa: '/ˈsʌni/', meaning: 'آفتابی', category: 'Weather' },
    { word: 'cloudy', ipa: '/ˈklaʊdi/', meaning: 'ابری', category: 'Weather' },
    { word: 'windy', ipa: '/ˈwɪndi/', meaning: 'بادی', category: 'Weather' },
    { word: 'rainy', ipa: '/ˈreɪni/', meaning: 'بارانی', category: 'Weather' },
    { word: 'snowy', ipa: '/ˈsnoʊi/', meaning: 'برفی', category: 'Weather' },
    { word: 'stormy', ipa: '/ˈstɔːrmi/', meaning: 'طوفانی', category: 'Weather' },
    { word: 'snow', ipa: '/snoʊ/', meaning: 'برف؛ برف باریدن', category: 'Weather' },
    { word: 'rain', ipa: '/reɪn/', meaning: 'باران؛ باریدن', category: 'Weather' },
    { word: 'wind', ipa: '/wɪnd/', meaning: 'باد', category: 'Weather' },
  ];
  // spring/summer/fall/autumn/winter already taught

  const other = [
    { word: 'false', ipa: '/fɔːls/', meaning: 'نادرست، غلط' },
    { word: 'same', ipa: '/seɪm/', meaning: 'یکسان، همان' },
    { word: 'true for me', ipa: '/ˈtruː fər miː/', meaning: 'دربارهٔ من درست است' },
    { word: 'not true for me', ipa: '/nɑːt ˈtruː fər miː/', meaning: 'دربارهٔ من درست نیست' },
    { word: 'for example', ipa: '/fɔːr ɪɡˈzæmpəl/', meaning: 'برای مثال' },
    { word: 'a light meal', ipa: '/ə laɪt miːl/', meaning: 'یک وعدهٔ غذایی سبک' },
    { word: 'beverage', ipa: '/ˈbevərɪdʒ/', meaning: 'نوشیدنی' },
    { word: 'refreshments', ipa: '/rɪˈfreʃmənts/', meaning: 'خوراکی و نوشیدنی سبک برای پذیرایی' },
    { word: 'appliance', ipa: '/əˈplaɪəns/', meaning: 'دستگاه یا وسیلهٔ کاربردی' },
    { word: 'appliances', ipa: '/əˈplaɪənsɪz/', meaning: 'وسایل و لوازم خانگی' },
    { word: 'there is', ipa: '/ðer ɪz/', meaning: 'وجود دارد (مفرد)' },
    { word: 'there are', ipa: '/ðer ɑːr/', meaning: 'وجود دارند (جمع)' },
  ];

  const vocabulary = [...weather, ...other];
  for (const w of vocabulary) assertNew(w.word);
  markTaught(vocabulary.map((v) => v.word));

  const sentences = [
    { en: 'My mom is Brazilian.', fa: 'مادر من برزیلی است.' },
    { en: 'My dad is 50.', fa: 'پدر من ۵۰ ساله است.' },
    { en: 'My grandmother is 86 years old.', fa: 'مادربزرگ من ۸۶ ساله است.' },
    { en: 'My best friend is funny.', fa: 'بهترین دوست من بامزه است.' },
    { en: 'My birthday is in March.', fa: 'تولد من در ماه مارس است.' },
    { en: 'True for me.', fa: 'دربارهٔ من هم درست است.' },
    { en: 'Not true for me.', fa: 'دربارهٔ من درست نیست.' },
    { en: 'Really?', fa: 'واقعاً؟' },
    { en: 'The same.', fa: 'مثل هم / یکسان.' },
    { en: 'Different.', fa: 'متفاوت.' },
    { en: "How's the weather?", fa: 'هوا چطور است؟' },
    { en: "It's sunny.", fa: 'هوا آفتابی است.' },
    { en: "It's cloudy and windy.", fa: 'هوا ابری و بادی است.' },
    { en: "It's rainy.", fa: 'هوا بارانی است.' },
    { en: 'There is a pen on my desk.', fa: 'یک خودکار روی میز من هست.' },
    { en: 'There are two chairs in the class.', fa: 'دو صندلی در کلاس هست.' },
    { en: 'I am happy.', fa: 'من خوشحالم.' },
    { en: 'You are my friend.', fa: 'تو دوست من هستی.' },
    { en: 'He is tall.', fa: 'او قدبلند است.' },
    { en: 'She is smart.', fa: 'او باهوش است.' },
    { en: 'It is beautiful.', fa: 'آن زیبا است.' },
    { en: 'We are here.', fa: 'ما اینجا هستیم.' },
    { en: 'They are funny.', fa: 'آن‌ها بامزه هستند.' },
    { en: 'What is your name?', fa: 'اسم تو چیست؟' },
    { en: 'What is this?', fa: 'این چیست؟' },
    { en: 'What are their names?', fa: 'اسم آن‌ها چیست؟' },
  ];

  const grammar = [
    {
      title: 'مرور: My + اسم و فعل be',
      explanation: 'با My + اسم نسبت یا مالکیت را نشان می‌دهیم و با am/is/are اطلاعات شخصی می‌گوییم.',
      examples: [
        { en: 'My mom is Brazilian.', fa: 'مادر من برزیلی است.' },
        { en: 'My dad is 50.', fa: 'پدر من ۵۰ ساله است.' },
        { en: 'My birthday is in March.', fa: 'تولد من در ماه مارس است.' },
      ],
    },
    {
      title: 'True for me / The same / Different',
      explanation: 'برای مقایسهٔ پاسخ‌ها می‌گوییم True for me، Not true for me، The same یا Different.',
      examples: [
        { en: 'True for me.', fa: 'دربارهٔ من هم درست است.' },
        { en: 'Not true for me.', fa: 'دربارهٔ من درست نیست.' },
        { en: 'The same.', fa: 'مثل هم / یکسان.' },
      ],
    },
    {
      title: 'There is / There are',
      explanation: 'برای گفتن وجود داشتن، There is با اسم مفرد و There are با اسم جمع می‌آید.',
      examples: [
        { en: 'There is a pen on my desk.', fa: 'یک خودکار روی میز من هست.' },
        { en: 'There are two chairs in the class.', fa: 'دو صندلی در کلاس هست.' },
      ],
    },
    {
      title: 'سؤال با What + فعل be',
      explanation: 'الگوی What + am/is/are + فاعل …؟ برای پرسیدن نام یا هویت چیزها و افراد.',
      examples: [
        { en: 'What is your name?', fa: 'اسم تو چیست؟' },
        { en: 'What is this?', fa: 'این چیست؟' },
        { en: 'What are their names?', fa: 'اسم آن‌ها چیست؟' },
      ],
    },
  ];

  const stories = [
    {
      title: 'True for Me',
      lines: [
        { en: 'My mom is Brazilian.', fa: 'مادر من برزیلی است.' },
        { en: 'True for me.', fa: 'دربارهٔ من هم درست است.' },
        { en: 'My birthday is in July.', fa: 'تولد من در ژوئیه است.' },
        { en: 'Not true for me.', fa: 'دربارهٔ من درست نیست.' },
        { en: 'Really?', fa: 'واقعاً؟' },
        { en: 'The same.', fa: 'مثل هم / یکسان.' },
        { en: 'Different.', fa: 'متفاوت.' },
      ],
    },
    {
      title: 'آب‌وهوا',
      lines: [
        { en: "How's the weather?", fa: 'هوا چطور است؟' },
        { en: "It's sunny.", fa: 'هوا آفتابی است.' },
        { en: "It's cloudy and windy.", fa: 'هوا ابری و بادی است.' },
        { en: "It's rainy.", fa: 'هوا بارانی است.' },
        { en: 'There is a pen on my desk.', fa: 'یک خودکار روی میز من هست.' },
        { en: 'There are two chairs in the class.', fa: 'دو صندلی در کلاس هست.' },
      ],
    },
  ];
  sentences.push({ en: 'My birthday is in July.', fa: 'تولد من در ژوئیه است.' });

  // desk is new? check
  if (!prior.has('desk')) {
    vocabulary.push({ word: 'desk', ipa: '/desk/', meaning: 'میز تحریر' });
    assertNew('desk');
    markTaught(['desk']);
  }

  const tr = [
    item('evolve-1-l02-05-tr-01', { expected_answer: 'My mom is Brazilian.', translation: 'مادر من برزیلی است.', question: 'مادر من برزیلی است.', explanation: 'My + اسم + is', hint: 'ملیت با is' }),
    item('evolve-1-l02-05-tr-02', { expected_answer: 'My dad is 50.', translation: 'پدر من ۵۰ ساله است.', question: 'پدر من ۵۰ ساله است.', explanation: 'سن با is + عدد', hint: 'ساختار سن' }),
    item('evolve-1-l02-05-tr-03', { expected_answer: 'True for me.', translation: 'دربارهٔ من هم درست است.', question: 'دربارهٔ من هم درست است.', explanation: 'عبارت مقایسه.', hint: 'true for me' }),
    item('evolve-1-l02-05-tr-04', { expected_answer: 'Not true for me.', translation: 'دربارهٔ من درست نیست.', question: 'دربارهٔ من درست نیست.', explanation: 'شکل منفی عبارت.', hint: 'not true for me' }),
    item('evolve-1-l02-05-tr-05', { expected_answer: "How's the weather?", accepted_answers: ['How is the weather?'], translation: 'هوا چطور است؟', question: 'هوا چطور است؟', explanation: "How's = How is", hint: 'weather = آب‌وهوا', group: 'Weather' }),
    item('evolve-1-l02-05-tr-06', { expected_answer: "It's sunny.", accepted_answers: ['It is sunny.'], translation: 'هوا آفتابی است.', question: 'هوا آفتابی است.', explanation: "It's + صفت هوا", hint: 'sunny = آفتابی', group: 'Weather' }),
    item('evolve-1-l02-05-tr-07', { expected_answer: "It's cloudy and windy.", accepted_answers: ['It is cloudy and windy.'], translation: 'هوا ابری و بادی است.', question: 'هوا ابری و بادی است.', explanation: 'دو صفت هوا با and', hint: 'cloudy / windy', group: 'Weather' }),
    item('evolve-1-l02-05-tr-08', { expected_answer: 'There is a pen on my desk.', translation: 'یک خودکار روی میز من هست.', question: 'یک خودکار روی میز من هست.', explanation: 'There is + اسم مفرد', hint: 'There is برای مفرد' }),
    item('evolve-1-l02-05-tr-09', { expected_answer: 'There are two chairs in the class.', translation: 'دو صندلی در کلاس هست.', question: 'دو صندلی در کلاس هست.', explanation: 'There are + اسم جمع', hint: 'There are برای جمع' }),
    item('evolve-1-l02-05-tr-10', { expected_answer: 'The same.', translation: 'یکسان است.', question: 'یکسان است.', explanation: 'عبارت مقایسه.', hint: 'the same' }),
    item('evolve-1-l02-05-tr-11', { expected_answer: 'Different.', translation: 'متفاوت است.', question: 'متفاوت است.', explanation: 'عبارت مقایسه.', hint: 'different از درس‌های قبل' }),
    item('evolve-1-l02-05-tr-12', { expected_answer: 'Really?', translation: 'واقعاً؟', question: 'واقعاً؟', explanation: 'واکنش تعجبی.', hint: 'واکنش مکالمه' }),
  ];

  const wt = [
    item('evolve-1-l02-05-wt-01', { expected_answer: "It's sunny.", accepted_answers: ['It is sunny.'], translation: 'هوا آفتابی است.', hint: 'sunny = آفتابی', word_bank: ['هوا', 'آفتابی', 'است'], group: 'Weather' }),
    item('evolve-1-l02-05-wt-02', { expected_answer: 'True for me.', translation: 'دربارهٔ من درست است.', hint: 'true for me', word_bank: ['دربارهٔ', 'من', 'درست', 'است'] }),
  ];

  const vt = [
    item('evolve-1-l02-05-vt-01', { expected_answer: "How's the weather?", accepted_answers: ['How is the weather?'], translation: 'هوا چطور است؟', question: 'هوا چطور است؟', explanation: 'پرسیدن هوا', hint: 'weather', group: 'Weather' }),
    item('evolve-1-l02-05-vt-02', { expected_answer: 'There are two chairs in the class.', translation: 'دو صندلی در کلاس هست.', question: 'دو صندلی در کلاس هست.', explanation: 'There are + جمع', hint: 'There are' }),
  ];

  const sb = [
    item('evolve-1-l02-05-sb-01', { expected_answer: "It's rainy.", translation: 'هوا بارانی است.', question: 'کلمات را مرتب کن.', explanation: "It's + صفت هوا", hint: 'rainy', word_bank: ["It's", 'rainy.'], group: 'Weather' }),
    item('evolve-1-l02-05-sb-02', { expected_answer: 'There is a pen on my desk.', translation: 'یک خودکار روی میز من هست.', question: 'کلمات را مرتب کن.', explanation: 'There is + مفرد', hint: 'There is', word_bank: wordBankFrom('There is a pen on my desk.') }),
    item('evolve-1-l02-05-sb-03', { expected_answer: 'Not true for me.', translation: 'دربارهٔ من درست نیست.', question: 'کلمات را مرتب کن.', explanation: 'عبارت کامل', hint: 'not true for me', word_bank: wordBankFrom('Not true for me.') }),
  ];

  const gc = [
    item('evolve-1-l02-05-gc-01', { expected_answer: 'There is a pen on my desk.', translation: 'یک خودکار روی میز من هست.', question: 'جملهٔ اشتباه را اصلاح کن.', explanation: 'با اسم مفرد There is می‌آید.', hint: 'مفرد یا جمع', incorrect_sentence: 'There are a pen on my desk.' }),
    item('evolve-1-l02-05-gc-02', { expected_answer: 'There are two chairs in the class.', translation: 'دو صندلی در کلاس هست.', question: 'جملهٔ اشتباه را اصلاح کن.', explanation: 'با اسم جمع There are می‌آید.', hint: 'مفرد یا جمع', incorrect_sentence: 'There is two chairs in the class.' }),
  ];

  const pn = [
    item('evolve-1-l02-05-pn-01', { operation: 'negative', expected_answer: 'Not true for me.', translation: 'دربارهٔ من درست نیست.', question: 'پاسخ مخالف True for me را بگو.', explanation: 'شکل منفی عبارت', hint: 'not true for me' }),
  ];

  const mc = [
    item('evolve-1-l02-05-mc-01', { expected_answer: 'sunny', question: "It's ___. (آفتابی)", translation: 'آفتابی', explanation: 'sunny یعنی آفتابی.', hint: 'صفت هوا', options: ['sunny', 'rainy', 'snowy', 'windy'], group: 'Weather' }),
    item('evolve-1-l02-05-mc-02', { expected_answer: 'There are', question: '___ two chairs in the class.', translation: 'وجود دارند', explanation: 'با جمع There are.', hint: 'وجود داشتن', options: ['There is', 'There are', 'They are', 'It is'] }),
    item('evolve-1-l02-05-mc-03', { expected_answer: 'false', question: 'متضاد true کدام است؟', translation: 'نادرست', explanation: 'false متضاد true است.', hint: 'متضاد', options: ['false', 'same', 'sunny', 'real'] }),
  ];

  const voc = synItems(
    [
      { q: 'Opposite: true', a: 'false', meaning: 'درست' },
      { q: 'Opposite: same', a: 'different', meaning: 'یکسان' },
      { q: 'Opposite: sunny', a: 'cloudy', meaning: 'آفتابی', group: 'Weather' },
      { q: 'Synonym: beverage', a: 'drink', meaning: 'نوشیدنی' },
      { q: 'Synonym: for example', a: 'for instance', meaning: 'برای مثال' },
    ],
    'evolve-1-l02-05-voc',
  );
  // drink - taught? check. for instance - new
  if (!prior.has('drink')) {
    // drink might not be taught - add as synonym extra
    vocabulary.push({ word: 'drink', ipa: '/drɪŋk/', meaning: 'نوشیدنی؛ نوشیدن' });
    assertNew('drink');
    markTaught(['drink']);
  }
  vocabulary.push({ word: 'for instance', ipa: '/fɔːr ˈɪnstəns/', meaning: 'برای مثال' });
  assertNew('for instance');
  markTaught(['for instance']);

  const dic = [
    ...dictationFor(weather, 'evolve-1-l02-05-dic-w', 'Weather'),
    ...dictationFor(
      vocabulary.filter((v) => !v.category),
      'evolve-1-l02-05-dic-x',
    ),
  ];

  return {
    schema_version: '2.0',
    book: 'evolve-1',
    lesson: 'lesson-02-05',
    title: 'Lesson 2.5 – Time to Speak: True for Me',
    exercises: exerciseBundle('evolve-1-l02-05', { tr, wt, vt, sb, gc, pn, mc, voc, dic }),
    lesson_content: { vocabulary, sentences, grammar, stories },
  };
}

writeLesson('lesson-02-02.json', build22());
writeLesson('lesson-02-03.json', build23());
writeLesson('lesson-02-04.json', build24());
writeLesson('lesson-02-05.json', build25());
console.log('done. prior', prior.size);
