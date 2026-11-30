/**
 * Generates Evolve 1 Unit 2 lessons 2.1–2.5 from the Full Notes plan.
 * Run: node scripts/generate-unit2.js
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'content', 'evolve-1');
const prior = new Set(
  JSON.parse(fs.readFileSync(path.join(ROOT, 'agent-tools-prior-words.json'), 'utf8')).map((w) =>
    w.toLowerCase(),
  ),
);

function assertNew(word) {
  if (prior.has(word.toLowerCase())) {
    throw new Error(`Word already taught: ${word}`);
  }
}

function markTaught(words) {
  for (const w of words) prior.add(w.toLowerCase());
}

function item(id, fields) {
  return { id, time_limit: 60, ...fields };
}

function contractions(expected, alts) {
  const accepted = alts ?? [];
  return accepted.length ? { expected_answer: expected, accepted_answers: accepted } : { expected_answer: expected };
}

function wordBankFrom(sentence) {
  return sentence
    .replace(/[?!.,]/g, '')
    .split(/\s+/)
    .filter(Boolean);
}

function writeLesson(file, data) {
  fs.writeFileSync(path.join(OUT, file), JSON.stringify(data, null, 2) + '\n', 'utf8');
  console.log('wrote', file, 'vocab', data.lesson_content.vocabulary.length, 'sentences', data.lesson_content.sentences.length);
}

// ───────────────────────────── Lesson 2.1 ─────────────────────────────
function build21() {
  const family = [
    { word: 'family tree', ipa: '/ˈfæməli triː/', meaning: 'شجره‌نامه، درخت خانوادگی', category: 'Family' },
    { word: 'parent', ipa: '/ˈperənt/', meaning: 'پدر یا مادر', category: 'Family' },
    { word: 'parents', ipa: '/ˈperənts/', meaning: 'پدر و مادر، والدین', category: 'Family' },
    { word: 'father', ipa: '/ˈfɑːðər/', meaning: 'پدر', category: 'Family' },
    { word: 'dad', ipa: '/dæd/', meaning: 'بابا، پدر (غیررسمی)', category: 'Family' },
    { word: 'grandfather', ipa: '/ˈɡrænˌfɑːðər/', meaning: 'پدربزرگ', category: 'Family' },
    { word: 'grandpa', ipa: '/ˈɡrænˌpɑː/', meaning: 'پدربزرگ (غیررسمی)', category: 'Family' },
    { word: 'grandmother', ipa: '/ˈɡrænˌmʌðər/', meaning: 'مادربزرگ', category: 'Family' },
    { word: 'grandma', ipa: '/ˈɡrænˌmɑː/', meaning: 'مامان‌بزرگ (غیررسمی)', category: 'Family' },
    { word: 'grandparents', ipa: '/ˈɡrænˌperənts/', meaning: 'پدربزرگ و مادربزرگ', category: 'Family' },
    { word: 'brother', ipa: '/ˈbrʌðər/', meaning: 'برادر', category: 'Family' },
    { word: 'sister', ipa: '/ˈsɪstər/', meaning: 'خواهر', category: 'Family' },
    { word: 'son', ipa: '/sʌn/', meaning: 'پسر؛ فرزند پسر', category: 'Family' },
    { word: 'daughter', ipa: '/ˈdɔːtər/', meaning: 'دختر؛ فرزند دختر', category: 'Family' },
    { word: 'child', ipa: '/tʃaɪld/', meaning: 'کودک، فرزند', category: 'Family' },
    { word: 'children', ipa: '/ˈtʃɪldrən/', meaning: 'کودکان، فرزندان', category: 'Family' },
    { word: 'kid', ipa: '/kɪd/', meaning: 'بچه (غیررسمی)', category: 'Family' },
    { word: 'kids', ipa: '/kɪdz/', meaning: 'بچه‌ها (غیررسمی)', category: 'Family' },
    { word: 'uncle', ipa: '/ˈʌŋkəl/', meaning: 'عمو یا دایی', category: 'Family' },
    { word: 'aunt', ipa: '/ænt/', meaning: 'عمه یا خاله', category: 'Family' },
    { word: 'cousin', ipa: '/ˈkʌzən/', meaning: 'پسرعمو، دخترعمو، پسرخاله، دخترخاله', category: 'Family' },
    { word: 'man', ipa: '/mæn/', meaning: 'مرد', category: 'Family' },
    { word: 'woman', ipa: '/ˈwʊmən/', meaning: 'زن', category: 'Family' },
    { word: 'adult', ipa: '/ˈædʌlt/', meaning: 'بزرگسال', category: 'Family' },
    { word: 'adults', ipa: '/ˈædʌlts/', meaning: 'بزرگسالان', category: 'Family' },
  ];

  const numbers = [
    ['eleven', '/ɪˈlevən/', 'یازده'],
    ['twelve', '/twelv/', 'دوازده'],
    ['thirteen', '/ˌθɝːˈtiːn/', 'سیزده'],
    ['fourteen', '/ˌfɔːrˈtiːn/', 'چهارده'],
    ['fifteen', '/ˌfɪfˈtiːn/', 'پانزده'],
    ['sixteen', '/ˌsɪkˈstiːn/', 'شانزده'],
    ['seventeen', '/ˌsevənˈtiːn/', 'هفده'],
    ['eighteen', '/ˌeɪˈtiːn/', 'هجده'],
    ['nineteen', '/ˌnaɪnˈtiːn/', 'نوزده'],
    ['twenty', '/ˈtwenti/', 'بیست'],
    ['twenty-one', '/ˌtwenti ˈwʌn/', 'بیست‌ویک'],
    ['twenty-two', '/ˌtwenti ˈtuː/', 'بیست‌ودو'],
    ['thirty', '/ˈθɝːti/', 'سی'],
    ['forty', '/ˈfɔːrti/', 'چهل'],
    ['fifty', '/ˈfɪfti/', 'پنجاه'],
    ['sixty', '/ˈsɪksti/', 'شصت'],
    ['seventy', '/ˈsevənti/', 'هفتاد'],
    ['eighty', '/ˈeɪti/', 'هشتاد'],
    ['ninety', '/ˈnaɪnti/', 'نود'],
    ['one hundred', '/wʌn ˈhʌndrəd/', 'صد'],
  ].map(([word, ipa, meaning]) => ({ word, ipa, meaning, category: 'Numbers' }));

  const other = [
    { word: 'both', ipa: '/boʊθ/', meaning: 'هر دو' },
    { word: 'family party', ipa: '/ˈfæməli ˈpɑːrti/', meaning: 'مهمانی خانوادگی' },
    { word: 'Nice to meet you, too.', ipa: '/naɪs tə miːt juː tuː/', meaning: 'من هم از آشنایی با شما خوشوقتم.' },
    { word: 'dog', ipa: '/dɔːɡ/', meaning: 'سگ' },
    { word: 'happy', ipa: '/ˈhæpi/', meaning: 'خوشحال' },
    { word: 'cold', ipa: '/koʊld/', meaning: 'سرد' },
    { word: 'right', ipa: '/raɪt/', meaning: 'درست؛ حق با کسی بودن' },
    { word: 'relatives', ipa: '/ˈrelətɪvz/', meaning: 'خویشاوندان' },
  ];

  for (const w of [...family, ...numbers, ...other]) assertNew(w.word);
  const vocabulary = [...family, ...numbers, ...other];
  markTaught(vocabulary.map((v) => v.word));

  const sentences = [
    { en: 'He is my son.', fa: 'او پسر من است.' },
    { en: "He's my son.", fa: 'او پسر من است.' },
    { en: 'She is my daughter.', fa: 'او دختر من است.' },
    { en: "She's my daughter.", fa: 'او دختر من است.' },
    { en: "He's eight.", fa: 'او هشت ساله است.' },
    { en: "She's ten.", fa: 'او ده ساله است.' },
    { en: 'They are my parents.', fa: 'آن‌ها والدین من هستند.' },
    { en: 'They are here.', fa: 'آن‌ها اینجا هستند.' },
    { en: 'They are both here.', fa: 'هر دوی آن‌ها اینجا هستند.' },
    { en: 'You are my friend.', fa: 'تو دوست من هستی.' },
    { en: 'We are friends.', fa: 'ما دوست هستیم.' },
    { en: 'It is my dog.', fa: 'آن سگ من است.' },
    { en: 'This is my sister.', fa: 'این خواهر من است.' },
    { en: 'This is my father.', fa: 'این پدر من است.' },
    { en: 'This is my mother.', fa: 'این مادر من است.' },
    { en: 'He is my brother.', fa: 'او برادر من است.' },
    { en: 'She is my sister.', fa: 'او خواهر من است.' },
    { en: 'Are your children here?', fa: 'آیا فرزندانت اینجا هستند؟' },
    { en: 'Is he your husband?', fa: 'آیا او شوهر توست؟' },
    { en: 'Are your parents here?', fa: 'آیا والدینت اینجا هستند؟' },
    { en: 'Yes, they are.', fa: 'بله، هستند.' },
    { en: "No, they aren't.", fa: 'نه، نیستند.' },
    { en: 'Yes, he is.', fa: 'بله، هست.' },
    { en: "No, he isn't.", fa: 'نه، نیست.' },
    { en: 'Yes, I am.', fa: 'بله، هستم.' },
    { en: "No, I'm not.", fa: 'نه، نیستم.' },
    { en: 'Nice to meet you.', fa: 'از آشنایی با شما خوشوقتم.' },
    { en: 'Nice to meet you, too.', fa: 'من هم از آشنایی با شما خوشوقتم.' },
    { en: 'I was at home.', fa: 'من خانه بودم.' },
    { en: 'He was happy.', fa: 'او خوشحال بود.' },
    { en: 'She was here.', fa: 'او اینجا بود.' },
    { en: 'It was cold.', fa: 'هوا سرد بود.' },
    { en: 'You were right.', fa: 'حق با تو بود.' },
    { en: 'We were at school.', fa: 'ما مدرسه بودیم.' },
    { en: 'They were friends.', fa: 'آن‌ها دوست بودند.' },
  ];

  const grammar = [
    {
      title: 'جملهٔ خبری با am / is / are',
      explanation: 'بعد از فاعل، از am برای I، از is برای he/she/it و از are برای you/we/they استفاده می‌کنیم تا هویت یا وضعیت را بگوییم.',
      examples: [
        { en: 'He is my son.', fa: 'او پسر من است.' },
        { en: 'She is my daughter.', fa: 'او دختر من است.' },
        { en: 'They are my parents.', fa: 'آن‌ها والدین من هستند.' },
      ],
    },
    {
      title: 'سؤال بله / خیر با am / is / are',
      explanation: 'برای ساخت سؤال، فعل بودن را قبل از فاعل می‌آوریم: Am / Is / Are + فاعل + …؟',
      examples: [
        { en: 'Are your children here?', fa: 'آیا فرزندانت اینجا هستند؟' },
        { en: 'Is he your husband?', fa: 'آیا او شوهر توست؟' },
        { en: 'Are your parents here?', fa: 'آیا والدینت اینجا هستند؟' },
      ],
    },
    {
      title: 'پاسخ کوتاه',
      explanation: 'بعد از Yes یا No معمولاً فاعل و فعل بودن را تکرار می‌کنیم؛ فقط Yes یا No کافی نیست.',
      examples: [
        { en: 'Yes, they are.', fa: 'بله، هستند.' },
        { en: "No, he isn't.", fa: 'نه، نیست.' },
        { en: "No, I'm not.", fa: 'نه، نیستم.' },
      ],
    },
    {
      title: 'This is …',
      explanation: 'با This is + اسم مفرد کسی یا چیزی را معرفی می‌کنیم.',
      examples: [
        { en: 'This is my sister.', fa: 'این خواهر من است.' },
        { en: 'This is my father.', fa: 'این پدر من است.' },
        { en: 'This is my mother.', fa: 'این مادر من است.' },
      ],
    },
    {
      title: 'گذشتهٔ فعل بودن: was / were',
      explanation: 'در گذشته، به‌جای am/is از was و به‌جای are از were استفاده می‌کنیم. I/he/she/it با was می‌آیند و you/we/they با were.',
      examples: [
        { en: 'I was at home.', fa: 'من خانه بودم.' },
        { en: 'He was happy.', fa: 'او خوشحال بود.' },
        { en: 'They were friends.', fa: 'آن‌ها دوست بودند.' },
      ],
    },
  ];

  const stories = [
    {
      title: 'مکالمه: مهمانی خانوادگی',
      lines: [
        { en: 'Are your children here?', fa: 'آیا فرزندانت اینجا هستند؟' },
        { en: 'Yes, they are.', fa: 'بله، هستند.' },
        { en: "He's my son.", fa: 'او پسر من است.' },
        { en: "He's eight.", fa: 'او هشت ساله است.' },
        { en: "She's my daughter.", fa: 'او دختر من است.' },
        { en: "She's ten.", fa: 'او ده ساله است.' },
        { en: 'Is he your husband?', fa: 'آیا او شوهر توست؟' },
        { en: 'He is my brother.', fa: 'او برادر من است.' },
        { en: 'Are your parents here?', fa: 'آیا والدینت اینجا هستند؟' },
        { en: 'This is my grandmother.', fa: 'این مادربزرگ من است.' },
        { en: 'Nice to meet you.', fa: 'از آشنایی با شما خوشوقتم.' },
        { en: 'Nice to meet you, too.', fa: 'من هم از آشنایی با شما خوشوقتم.' },
      ],
    },
  ];
  // "This is my grandmother." uses grandmother - OK. Add to sentences if used in grammar? It's in story. Add to sentences list for consistency.
  sentences.push({ en: 'This is my grandmother.', fa: 'این مادربزرگ من است.' });

  const familyWords = family.map((w) => w.word);
  const numberWords = numbers.map((w) => w.word);

  const translations = [
    item('evolve-1-l02-01-tr-01', {
      ...contractions("He's my son.", ['He is my son.']),
      translation: 'او پسر من است.',
      question: 'او پسر من است.',
      explanation: 'بعد از He از is استفاده کن.',
      hint: 'son = پسر',
      group: 'Family',
    }),
    item('evolve-1-l02-01-tr-02', {
      ...contractions("She's my daughter.", ['She is my daughter.']),
      translation: 'او دختر من است.',
      question: 'او دختر من است.',
      explanation: 'بعد از She از is استفاده کن.',
      hint: 'daughter = دختر',
      group: 'Family',
    }),
    item('evolve-1-l02-01-tr-03', {
      ...contractions("He's eight.", ['He is eight.']),
      translation: 'او هشت ساله است.',
      question: 'او هشت ساله است.',
      explanation: 'برای گفتن سن از is استفاده می‌کنیم، نه has.',
      hint: 'ساختار: فاعل + is + عدد',
    }),
    item('evolve-1-l02-01-tr-04', {
      ...contractions("She's ten.", ['She is ten.']),
      translation: 'او ده ساله است.',
      question: 'او ده ساله است.',
      explanation: 'برای گفتن سن از is استفاده می‌کنیم.',
      hint: 'ساختار: فاعل + is + عدد',
    }),
    item('evolve-1-l02-01-tr-05', {
      expected_answer: 'Are your children here?',
      translation: 'آیا فرزندانت اینجا هستند؟',
      question: 'آیا فرزندانت اینجا هستند؟',
      explanation: 'در سؤال، Are قبل از فاعل می‌آید.',
      hint: 'children = فرزندان؛ سؤال بله/خیر با Are',
      group: 'Family',
    }),
    item('evolve-1-l02-01-tr-06', {
      expected_answer: 'Is he your husband?',
      translation: 'آیا او شوهر توست؟',
      question: 'آیا او شوهر توست؟',
      explanation: 'با he از Is در ابتدای سؤال استفاده کن.',
      hint: 'سؤال بله/خیر با Is',
    }),
    item('evolve-1-l02-01-tr-07', {
      expected_answer: 'Are your parents here?',
      translation: 'آیا والدینت اینجا هستند؟',
      question: 'آیا والدینت اینجا هستند؟',
      explanation: 'parents جمع است؛ با Are سؤال بساز.',
      hint: 'parents = والدین',
      group: 'Family',
    }),
    item('evolve-1-l02-01-tr-08', {
      expected_answer: 'They are my parents.',
      translation: 'آن‌ها والدین من هستند.',
      question: 'آن‌ها والدین من هستند.',
      explanation: 'بعد از They از are استفاده کن.',
      hint: 'parents = والدین',
      group: 'Family',
    }),
    item('evolve-1-l02-01-tr-09', {
      expected_answer: 'This is my sister.',
      translation: 'این خواهر من است.',
      question: 'این خواهر من است.',
      explanation: 'برای معرفی با This is شروع کن.',
      hint: 'sister = خواهر؛ ساختار This is',
      group: 'Family',
    }),
    item('evolve-1-l02-01-tr-10', {
      expected_answer: 'This is my father.',
      translation: 'این پدر من است.',
      question: 'این پدر من است.',
      explanation: 'برای معرفی با This is شروع کن.',
      hint: 'father = پدر',
      group: 'Family',
    }),
    item('evolve-1-l02-01-tr-11', {
      expected_answer: 'Yes, they are.',
      translation: 'بله، هستند.',
      question: 'بله، هستند.',
      explanation: 'در پاسخ کوتاه، فاعل و فعل بودن را بیاور.',
      hint: 'پاسخ کوتاه مثبت با they are',
    }),
    item('evolve-1-l02-01-tr-12', {
      ...contractions("No, he isn't.", ['No, he is not.']),
      translation: 'نه، نیست.',
      question: 'نه، نیست.',
      explanation: "در پاسخ کوتاه منفی، isn't یا is not می‌آید.",
      hint: 'پاسخ کوتاه منفی',
    }),
    item('evolve-1-l02-01-tr-13', {
      expected_answer: 'They are both here.',
      translation: 'هر دوی آن‌ها اینجا هستند.',
      question: 'هر دوی آن‌ها اینجا هستند.',
      explanation: 'both برای اشاره به دو نفر با هم است.',
      hint: 'both = هر دو',
    }),
    item('evolve-1-l02-01-tr-14', {
      expected_answer: 'I was at home.',
      translation: 'من خانه بودم.',
      question: 'من خانه بودم.',
      explanation: 'در گذشته با I از was استفاده می‌کنیم.',
      hint: 'گذشتهٔ be: was',
    }),
    item('evolve-1-l02-01-tr-15', {
      expected_answer: 'They were friends.',
      translation: 'آن‌ها دوست بودند.',
      question: 'آن‌ها دوست بودند.',
      explanation: 'در گذشته با they از were استفاده می‌کنیم.',
      hint: 'گذشتهٔ be: were',
    }),
  ];

  const wordTranslation = [
    item('evolve-1-l02-01-wt-01', {
      ...contractions("She's my daughter.", ['She is my daughter.']),
      translation: 'او دختر من است.',
      hint: 'daughter = دختر',
      word_bank: ['او', 'دختر', 'من', 'است'],
      group: 'Family',
    }),
    item('evolve-1-l02-01-wt-02', {
      expected_answer: 'This is my brother.',
      // wait - "This is my brother" - notes have "He is my brother" and "This is my sister". 
      // Don't invent. Use He is my brother.
      translation: 'او برادر من است.',
      hint: 'brother = برادر',
      word_bank: ['او', 'برادر', 'من', 'است'],
      group: 'Family',
      expected_answer: 'He is my brother.',
    }),
  ];
  // fix duplicate key - rewrite cleanly
  wordTranslation.length = 0;
  wordTranslation.push(
    item('evolve-1-l02-01-wt-01', {
      ...contractions("She's my daughter.", ['She is my daughter.']),
      translation: 'او دختر من است.',
      hint: 'daughter = دختر',
      word_bank: ['او', 'دختر', 'من', 'است'],
      group: 'Family',
    }),
    item('evolve-1-l02-01-wt-02', {
      expected_answer: 'He is my brother.',
      translation: 'او برادر من است.',
      hint: 'brother = برادر',
      word_bank: ['او', 'برادر', 'من', 'است'],
      group: 'Family',
    }),
    item('evolve-1-l02-01-wt-03', {
      expected_answer: 'They are my parents.',
      translation: 'آن‌ها والدین من هستند.',
      hint: 'parents = والدین',
      word_bank: ['آن‌ها', 'والدین', 'من', 'هستند'],
      group: 'Family',
    }),
  );

  const voice = [
    item('evolve-1-l02-01-vt-01', {
      ...contractions("He's my son.", ['He is my son.']),
      translation: 'او پسر من است.',
      question: 'او پسر من است.',
      explanation: 'بعد از He از is استفاده کن.',
      hint: 'son = پسر',
      group: 'Family',
    }),
    item('evolve-1-l02-01-vt-02', {
      expected_answer: 'Are your children here?',
      translation: 'آیا فرزندانت اینجا هستند؟',
      question: 'آیا فرزندانت اینجا هستند؟',
      explanation: 'سؤال بله/خیر با Are.',
      hint: 'children = فرزندان',
      group: 'Family',
    }),
    item('evolve-1-l02-01-vt-03', {
      expected_answer: 'Nice to meet you, too.',
      translation: 'من هم از آشنایی با شما خوشوقتم.',
      question: 'من هم از آشنایی با شما خوشوقتم.',
      explanation: 'پاسخ رایج به Nice to meet you.',
      hint: 'عبارت آشنایی؛ too در پایان',
    }),
  ];

  const builders = [
    item('evolve-1-l02-01-sb-01', {
      expected_answer: 'This is my sister.',
      translation: 'این خواهر من است.',
      question: 'کلمات را مرتب کن و جمله بساز.',
      explanation: 'ترتیب: This is + my + اسم.',
      hint: 'sister = خواهر؛ ساختار This is',
      word_bank: wordBankFrom('This is my sister.'),
      group: 'Family',
    }),
    item('evolve-1-l02-01-sb-02', {
      expected_answer: 'They are my parents.',
      translation: 'آن‌ها والدین من هستند.',
      question: 'کلمات را مرتب کن و جمله بساز.',
      explanation: 'بعد از They از are استفاده کن.',
      hint: 'parents = والدین',
      word_bank: wordBankFrom('They are my parents.'),
      group: 'Family',
    }),
    item('evolve-1-l02-01-sb-03', {
      expected_answer: 'Are your children here?',
      translation: 'آیا فرزندانت اینجا هستند؟',
      question: 'کلمات را مرتب کن و جمله بساز.',
      explanation: 'Are را اول بگذار.',
      hint: 'سؤال بله/خیر',
      word_bank: ['Are', 'your', 'children', 'here?'],
      group: 'Family',
    }),
    item('evolve-1-l02-01-sb-04', {
      expected_answer: 'I was at home.',
      translation: 'من خانه بودم.',
      question: 'کلمات را مرتب کن و جمله بساز.',
      explanation: 'با I در گذشته was می‌آید.',
      hint: 'گذشتهٔ be',
      word_bank: wordBankFrom('I was at home.'),
    }),
  ];

  const corrections = [
    item('evolve-1-l02-01-gc-01', {
      expected_answer: 'He is my son.',
      translation: 'او پسر من است.',
      question: 'جملهٔ اشتباه را اصلاح کن.',
      explanation: 'بعد از He از is استفاده می‌شود، نه are.',
      hint: 'فعل بعد از He',
      incorrect_sentence: 'He are my son.',
    }),
    item('evolve-1-l02-01-gc-02', {
      expected_answer: 'Are your parents here?',
      translation: 'آیا والدینت اینجا هستند؟',
      question: 'جملهٔ اشتباه را اصلاح کن.',
      explanation: 'parents جمع است؛ سؤال با Are می‌آید.',
      hint: 'parents جمع است',
      incorrect_sentence: 'Is your parents here?',
      group: 'Family',
    }),
    item('evolve-1-l02-01-gc-03', {
      expected_answer: 'They were friends.',
      translation: 'آن‌ها دوست بودند.',
      question: 'جملهٔ اشتباه را اصلاح کن.',
      explanation: 'با they در گذشته were می‌آید، نه was.',
      hint: 'گذشتهٔ be با they',
      incorrect_sentence: 'They was friends.',
    }),
  ];

  const negatives = [
    item('evolve-1-l02-01-neg-01', {
      operation: 'negative',
      ...contractions("No, he isn't.", ['No, he is not.']),
      prompt_sentence: 'Is he your husband?',
      translation: 'نه، نیست.',
      question: 'به این سؤال پاسخ کوتاه منفی بده.',
      explanation: 'پاسخ کوتاه منفی با he: No, he isn’t.',
      hint: 'پاسخ کوتاه منفی',
    }),
    item('evolve-1-l02-01-neg-02', {
      operation: 'negative',
      ...contractions("No, they aren't.", ['No, they are not.']),
      prompt_sentence: 'Are they here?',
      translation: 'نه، نیستند.',
      question: 'به این سؤال پاسخ کوتاه منفی بده.',
      explanation: 'پاسخ کوتاه منفی با they.',
      hint: 'پاسخ کوتاه منفی با they',
    }),
    item('evolve-1-l02-01-q-01', {
      operation: 'question',
      expected_answer: 'Is he your husband?',
      prompt_sentence: 'He is your husband.',
      translation: 'آیا او شوهر توست؟',
      question: 'این جمله را به سؤال بله/خیر تبدیل کن.',
      explanation: 'Is را قبل از he بیاور.',
      hint: 'فعل بودن را اول بگذار',
    }),
    item('evolve-1-l02-01-q-02', {
      operation: 'question',
      expected_answer: 'Are your children here?',
      prompt_sentence: 'Your children are here.',
      translation: 'آیا فرزندانت اینجا هستند؟',
      question: 'این جمله را به سؤال بله/خیر تبدیل کن.',
      explanation: 'Are را اول بیاور.',
      hint: 'سؤال بله/خیر با Are',
      group: 'Family',
    }),
  ];

  const mc = [
    item('evolve-1-l02-01-mc-01', {
      expected_answer: 'children',
      question: 'جمع child کدام است؟',
      translation: 'فرزندان',
      explanation: 'جمع child بی‌قاعده است: children.',
      hint: 'جمع بی‌قاعده',
      options: ['childs', 'children', 'childes', 'childen'],
      group: 'Family',
    }),
    item('evolve-1-l02-01-mc-02', {
      expected_answer: 'are',
      question: 'They ___ my parents.',
      translation: 'آن‌ها والدین من هستند.',
      explanation: 'بعد از They از are استفاده می‌کنیم.',
      hint: 'فاعل They',
      options: ['am', 'is', 'are', 'was'],
      group: 'Family',
    }),
    item('evolve-1-l02-01-mc-03', {
      expected_answer: 'was',
      question: 'I ___ at home.',
      translation: 'من خانه بودم.',
      explanation: 'در گذشته با I از was می‌آید.',
      hint: 'گذشتهٔ be',
      options: ['am', 'is', 'are', 'was'],
    }),
    item('evolve-1-l02-01-mc-04', {
      expected_answer: 'were',
      question: 'They ___ friends.',
      translation: 'آن‌ها دوست بودند.',
      explanation: 'در گذشته با they از were می‌آید.',
      hint: 'گذشتهٔ be با they',
      options: ['was', 'were', 'is', 'am'],
    }),
    item('evolve-1-l02-01-mc-05', {
      expected_answer: 'dad',
      question: 'شکل غیررسمی father کدام است؟',
      translation: 'بابا',
      explanation: 'dad شکل خودمانی father است.',
      hint: 'رسمی و غیررسمی خانواده',
      options: ['mom', 'dad', 'son', 'uncle'],
      group: 'Family',
    }),
  ];

  const synPairs = [
    { q: 'Synonym: father', a: 'dad', meaning: 'پدر', group: 'Family' },
    { q: 'Synonym: dad', a: 'father', meaning: 'بابا', group: 'Family' },
    { q: 'Synonym: grandfather', a: 'grandpa', meaning: 'پدربزرگ', group: 'Family' },
    { q: 'Synonym: grandmother', a: 'grandma', meaning: 'مادربزرگ', group: 'Family' },
    { q: 'Synonym: child', a: 'kid', meaning: 'کودک', group: 'Family' },
    { q: 'Synonym: children', a: 'kids', meaning: 'فرزندان', group: 'Family' },
    { q: 'Opposite: brother', a: 'sister', meaning: 'برادر', group: 'Family' },
    { q: 'Opposite: son', a: 'daughter', meaning: 'پسر', group: 'Family' },
    { q: 'Opposite: man', a: 'woman', meaning: 'مرد', group: 'Family' },
    { q: 'Opposite: child', a: 'adult', meaning: 'کودک', group: 'Family' },
    { q: 'Opposite: children', a: 'adults', meaning: 'فرزندان', group: 'Family' },
    { q: 'Synonym: parents', a: 'mom and dad', meaning: 'والدین', group: 'Family', accepted: ['mother and father'] },
    { q: 'Synonym: relatives', a: 'family', meaning: 'خویشاوندان' },
  ];

  const vocabularyEx = synPairs.map((p, i) =>
    item(`evolve-1-l02-01-voc-${String(i + 1).padStart(2, '0')}`, {
      question: p.q,
      expected_answer: p.a,
      accepted_answers: p.accepted,
      translation: p.meaning,
      explanation: 'معنی نزدیک یا متضاد را بنویس.',
      hint: `${p.q.split(': ')[1]} = ${p.meaning}`,
      group: p.group,
    }),
  );

  const dictation = [
    ...familyWords.map((word, i) => {
      const entry = family.find((f) => f.word === word);
      return item(`evolve-1-l02-01-dic-f-${String(i + 1).padStart(2, '0')}`, {
        expected_answer: word,
        translation: entry.meaning,
        question: word,
        explanation: 'واژه را با املای درست بنویس.',
        hint: entry.meaning,
        presentation: 'audio',
        group: 'Family',
      });
    }),
    ...numberWords.map((word, i) => {
      const entry = numbers.find((f) => f.word === word);
      return item(`evolve-1-l02-01-dic-n-${String(i + 1).padStart(2, '0')}`, {
        expected_answer: word,
        translation: entry.meaning,
        question: word,
        explanation: 'عدد را با املای درست بنویس.',
        hint: entry.meaning,
        presentation: 'audio',
        group: 'Numbers',
      });
    }),
    ...other.map((entry, i) =>
      item(`evolve-1-l02-01-dic-o-${String(i + 1).padStart(2, '0')}`, {
        expected_answer: entry.word,
        translation: entry.meaning,
        question: entry.word,
        explanation: 'واژه را با املای درست بنویس.',
        hint: entry.meaning,
        presentation: 'audio',
      }),
    ),
  ];

  return {
    schema_version: '2.0',
    book: 'evolve-1',
    lesson: 'lesson-02-01',
    title: 'Lesson 2.1 – A Family Party',
    exercises: [
      { id: 'evolve-1-l02-01-translation', type: 'quick_translation', title: 'ترجمه جمله‌ها و عبارت‌ها', presentation: 'text', difficulty: 'easy', items: translations },
      { id: 'evolve-1-l02-01-word-translation', type: 'word_translation', title: 'ترجمه با کلمات فارسی', presentation: 'text', difficulty: 'easy', items: wordTranslation },
      { id: 'evolve-1-l02-01-voice', type: 'voice_translation', title: 'ترجمه با صدا', presentation: 'text', difficulty: 'easy', items: voice },
      { id: 'evolve-1-l02-01-builder', type: 'sentence_builder', title: 'جمله‌سازی', presentation: 'text', difficulty: 'easy', items: builders },
      { id: 'evolve-1-l02-01-correction', type: 'grammar_correction', title: 'اصلاح جمله', presentation: 'text', difficulty: 'easy', items: corrections },
      { id: 'evolve-1-l02-01-negative', type: 'positive_negative_question', title: 'منفی و سؤال', presentation: 'text', difficulty: 'easy', items: negatives },
      { id: 'evolve-1-l02-01-mc', type: 'multiple_choice', title: 'چندگزینه‌ای', presentation: 'text', difficulty: 'easy', items: mc },
      { id: 'evolve-1-l02-01-vocabulary', type: 'vocabulary', title: 'مترادف و متضاد', presentation: 'text', difficulty: 'easy', items: vocabularyEx },
      { id: 'evolve-1-l02-01-dictation', type: 'dictation', title: 'دیکته', presentation: 'audio', difficulty: 'easy', items: dictation },
    ],
    lesson_content: { vocabulary, sentences, grammar, stories },
  };
}

writeLesson('lesson-02-01.json', build21());
console.log('2.1 done. prior size', prior.size);
fs.writeFileSync(path.join(ROOT, 'agent-tools-prior-after-21.json'), JSON.stringify([...prior].sort(), null, 2));
