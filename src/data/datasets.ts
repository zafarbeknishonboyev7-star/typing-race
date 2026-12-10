import type {
  AchievementDef,
  Difficulty,
  Language,
  LessonDef,
  LessonLevel,
  Tournament,
  TypingMode,
} from '../types/typeverse';

export const WORD_BANKS: Record<Language, Record<Difficulty, string[]>> = {
  en: {
    easy: [
      'time', 'year', 'work', 'word', 'home', 'hand', 'line', 'code', 'play', 'fast',
      'race', 'type', 'keys', 'note', 'plan', 'read', 'open', 'make', 'find', 'true',
      'mind', 'core', 'flow', 'pace', 'goal', 'star', 'team', 'win', 'path', 'next',
      'step', 'form', 'data', 'list', 'view', 'zone', 'link', 'page', 'text', 'good',
      'best', 'high', 'deep', 'wide', 'dark', 'soft', 'hard', 'blue', 'lime', 'gold',
    ],
    medium: [
      'keyboard', 'velocity', 'accuracy', 'precision', 'rhythm', 'momentum', 'progress',
      'practice', 'strategy', 'platform', 'terminal', 'language', 'champion', 'compete',
      'challenge', 'measure', 'standard', 'sentence', 'sequence', 'pattern', 'balance',
      'focus', 'reaction', 'interval', 'sprint', 'record', 'network', 'session', 'profile',
      'trophy', 'insight', 'dynamic', 'horizon', 'digital', 'circuit', 'engine', 'control',
      'instant', 'victory', 'command', 'memory', 'signal', 'crafted', 'clarity', 'kinetic',
    ],
    hard: [
      'synchronization', 'architecture', 'jurisdiction', 'choreography', 'extraordinary',
      'cryptography', 'infrastructure', 'kaleidoscope', 'philosophical', 'equilibrium',
      'responsibility', 'simultaneously', 'transformation', 'characteristics', 'determination',
      'acceleration', 'acknowledgment', 'biodiversity', 'compatibility', 'comprehensive',
      'configuration', 'controversial', 'demonstration', 'efficiency', 'entrepreneurship',
      'environmental', 'functionality', 'implementation', 'interpretation', 'manufacturing',
    ],
  },
  ru: {
    easy: [
      'мир', 'дом', 'лес', 'код', 'час', 'год', 'день', 'ночь', 'свет', 'путь',
      'шаг', 'ритм', 'знак', 'слово', 'дело', 'рука', 'глаз', 'окно', 'море', 'гора',
      'река', 'небо', 'звезда', 'старт', 'финиш', 'гонка', 'игра', 'темп', 'сила', 'цель',
      'план', 'лист', 'текст', 'звук', 'ключ', 'поле', 'круг', 'линия', 'форма', 'урок',
    ],
    medium: [
      'скорость', 'точность', 'клавиатура', 'программа', 'результат', 'тренировка',
      'алгоритм', 'вдохновение', 'равновесие', 'соревнование', 'чемпион', 'платформа',
      'развитие', 'терминал', 'интерфейс', 'прогресс', 'внимание', 'реакция', 'навык',
      'система', 'стратегия', 'динамика', 'энергия', 'таблица', 'турнир', 'команда',
      'перевод', 'практика', 'стандарт', 'успех', 'мастерство', 'качество', 'движение',
      'горизонт', 'механика', 'контроль', 'задача', 'спринт', 'победа', 'профиль',
    ],
    hard: [
      'синхронизация', 'архитектура', 'производительность', 'ответственность',
      'конфигурация', 'трансформация', 'последовательность', 'квалификация',
      'независимость', 'эффективность', 'программирование', 'инфраструктура',
      'характеристика', 'взаимодействие', 'сосредоточенность', 'усовершенствование',
      'профессионализм', 'закономерность', 'интеллектуальный', 'экспериментальный',
    ],
  },
  uz: {
    easy: [
      'uy', 'kun', 'tun', 'yo‘l', 'qo‘l', 'so‘z', 'kitob', 'maktab', 'dars', 'ish',
      'vaqt', 'tez', 'o‘yin', 'poyga', 'kuch', 'nur', 'tosh', 'suv', 'havo', 'olam',
      'shahar', 'bosh', 'rang', 'do‘st', 'bilim', 'ilm', 'g‘oya', 'xat', 'joy', 'bog‘',
      'tog‘', 'gul', 'yoz', 'qish', 'kuz', 'bahor', 'oy', 'yil', 'nom', 'baxt',
    ],
    medium: [
      'klaviatura', 'tezlik', 'aniqlik', 'natija', 'mashq', 'dastur', 'tizim',
      'musobaqa', 'chempion', 'g‘alaba', 'o‘zbekiston', 'shoshilish', 'chiroyli',
      'tonggi', 'tushuncha', 'rivojlanish', 'texnologiya', 'harakat', 'maqsad',
      'diqqat', 'muvozanat', 'tayyorgarlik', 'qo‘llanma', 'samaradorlik', 'boshqaruv',
      'jarayon', 'imkoniyat', 'tahlil', 'reyting', 'yutuq', 'tajriba', 'bilimdon',
      'sifat', 'reja', 'yordam', 'chiziq', 'belgi', 'tartib', 'ishonch', 'mardlik',
    ],
    hard: [
      'sinxronizatsiya', 'arxitektura', 'mas’uliyatlilik', 'raqobatbardoshlik',
      'konfiguratsiya', 'takomillashtirish', 'barqarorlashtirish', 'dasturlashtirish',
      'qonuniyatlar', 'samaradorligini', 'tashkilotchilik', 'muvofiqlashtirish',
      'umumlashtirilgan', 'avtomatlashtirish', 'shaxsiylashtirilgan', 'mustahkamlanish',
      'o‘zlashtirish', 'g‘ayratlilik', 'chuqurlashtirilgan', 'ch chiroqchilar',
    ].map((w) => w.replace('ch chiroqchilar', 'chiroqchilar')),
  },
};

export const QUOTES: Record<Language, Array<{ text: string; author: string }>> = {
  en: [
    {
      text: 'Precision beats raw speed when your fingers learn to move with calm, rhythmic intent across every row of the keyboard.',
      author: 'Typeverse Editorial',
    },
    {
      text: 'Discipline is choosing between what you want right now and what you want most over a thousand focused repetitions.',
      author: 'Practice Axiom',
    },
    {
      text: 'True velocity arrives naturally once your hands stop searching for keys and start translating thoughts directly into motion.',
      author: 'Keyboard Craft',
    },
    {
      text: 'Small improvements compounded daily transform hesitant keystrokes into effortless fluency and lasting competitive confidence.',
      author: 'Typeverse Coach',
    },
  ],
  ru: [
    {
      text: 'Точность всегда опережает случайную скорость, когда пальцы уверенно находят каждую клавишу без лишнего взгляда на клавиатуру.',
      author: 'Редакция Typeverse',
    },
    {
      text: 'Настоящее мастерство печати рождается из спокойного ритма, регулярных тренировок и внимания к каждому символу.',
      author: 'Школа ритма',
    },
    {
      text: 'Когда руки перестают искать буквы, мысль превращается в текст с лёгкостью и высокой скоростью без единой ошибки.',
      author: 'Практика печати',
    },
  ],
  uz: [
    {
      text: 'Aniqlik har doim shoshqaloq tezlikdan ustun turadi, chunki barmoqlar o‘z joyini xotirjam va ravon topganda tezlik o‘z-o‘zidan keladi.',
      author: 'Typeverse Tahririyati',
    },
    {
      text: 'Har kunlik qisqa va diqqatli mashqlar oddiy yozishni ishonchli va yuqori natijali mahoratga aylantiradi.',
      author: 'Mashq Qoidasi',
    },
    {
      text: 'Klaviaturaga qaramasdan yozishni o‘rganganingizda fikrlaringiz to‘g‘ridan-to‘g‘ri matnga aylanib, vaqtingizni tejaydi.',
      author: 'Typeverse Murabbiyi',
    },
  ],
};

export function generateTypingText(params: {
  language: Language;
  mode: TypingMode;
  wordCount?: number;
  difficulty?: Difficulty;
  punctuation?: boolean;
  numbers?: boolean;
  capitals?: boolean;
  customText?: string;
}): string {
  if (params.mode === 'custom' && params.customText?.trim()) {
    return params.customText.trim().replace(/\s+/g, ' ');
  }
  if (params.mode === 'quote') {
    const list = QUOTES[params.language];
    return list[Math.floor(Math.random() * list.length)].text;
  }

  const diff = params.difficulty ?? 'medium';
  const pool = WORD_BANKS[params.language][diff];
  const count = params.wordCount ?? (params.mode === 'time' ? 65 : params.mode === 'endless' ? 80 : 25);
  const punctMarks = [',', '.', ';', '!', '?'];
  const words: string[] = [];

  for (let i = 0; i < count; i++) {
    let w = pool[Math.floor(Math.random() * pool.length)];
    if (params.capitals && (i === 0 || Math.random() < 0.22)) {
      w = w.charAt(0).toUpperCase() + w.slice(1);
    }
    if (params.numbers && i > 0 && i % 7 === 0) {
      w = String(Math.floor(10 + Math.random() * 890));
    } else if (params.punctuation && i > 0 && i % 5 === 0) {
      w += punctMarks[Math.floor(Math.random() * punctMarks.length)];
    }
    words.push(w);
  }
  return words.join(' ');
}

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'first_test', titleKey: 'ach_first_test_title', descKey: 'ach_first_test_desc', xpReward: 50, category: 'speed' },
  { id: 'wpm_40', titleKey: 'ach_wpm_40_title', descKey: 'ach_wpm_40_desc', xpReward: 100, category: 'speed' },
  { id: 'wpm_60', titleKey: 'ach_wpm_60_title', descKey: 'ach_wpm_60_desc', xpReward: 175, category: 'speed' },
  { id: 'wpm_80', titleKey: 'ach_wpm_80_title', descKey: 'ach_wpm_80_desc', xpReward: 250, category: 'speed' },
  { id: 'wpm_100', titleKey: 'ach_wpm_100_title', descKey: 'ach_wpm_100_desc', xpReward: 400, category: 'speed' },
  { id: 'perfect_accuracy', titleKey: 'ach_perfect_acc_title', descKey: 'ach_perfect_acc_desc', xpReward: 200, category: 'accuracy' },
  { id: 'first_race', titleKey: 'ach_first_race_title', descKey: 'ach_first_race_desc', xpReward: 100, category: 'race' },
  { id: 'race_champion', titleKey: 'ach_race_champ_title', descKey: 'ach_race_champ_desc', xpReward: 200, category: 'race' },
  { id: 'race_10_wins', titleKey: 'ach_race_10_title', descKey: 'ach_race_10_desc', xpReward: 500, category: 'race' },
  { id: 'streak_7', titleKey: 'ach_streak_7_title', descKey: 'ach_streak_7_desc', xpReward: 300, category: 'streak' },
  { id: 'streak_30', titleKey: 'ach_streak_30_title', descKey: 'ach_streak_30_desc', xpReward: 800, category: 'streak' },
  { id: 'multilingual_typist', titleKey: 'ach_multi_title', descKey: 'ach_multi_desc', xpReward: 350, category: 'mastery' },
  { id: 'lesson_graduate', titleKey: 'ach_lesson_title', descKey: 'ach_lesson_desc', xpReward: 250, category: 'mastery' },
  { id: 'arcade_master', titleKey: 'ach_arcade_title', descKey: 'ach_arcade_desc', xpReward: 220, category: 'mastery' },
  { id: 'daily_challenger', titleKey: 'ach_daily_title', descKey: 'ach_daily_desc', xpReward: 150, category: 'streak' },
];

export const KEYBOARD_ROWS: Record<Language, string[][]> = {
  en: [
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '='],
    ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p', '[', ']'],
    ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', ';', "'"],
    ['z', 'x', 'c', 'v', 'b', 'n', 'm', ',', '.', '/'],
  ],
  ru: [
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '='],
    ['й', 'ц', 'у', 'к', 'е', 'н', 'г', 'ш', 'щ', 'з', 'х', 'ъ'],
    ['ф', 'ы', 'в', 'а', 'п', 'р', 'о', 'л', 'д', 'ж', 'э'],
    ['я', 'ч', 'с', 'м', 'и', 'т', 'ь', 'б', 'ю', '.'],
  ],
  uz: [
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '='],
    ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p', 'o‘', 'g‘'],
    ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', ';', "'"],
    ['z', 'x', 'c', 'v', 'b', 'n', 'm', ',', '.', '/'],
  ],
};

export const FINGER_MAP: Record<string, string> = {
  '1': 'L-Pinky', q: 'L-Pinky', a: 'L-Pinky', z: 'L-Pinky', 'й': 'L-Pinky', 'ф': 'L-Pinky', 'я': 'L-Pinky',
  '2': 'L-Ring', w: 'L-Ring', s: 'L-Ring', x: 'L-Ring', 'ц': 'L-Ring', 'ы': 'L-Ring', 'ч': 'L-Ring',
  '3': 'L-Middle', e: 'L-Middle', d: 'L-Middle', c: 'L-Middle', 'у': 'L-Middle', 'в': 'L-Middle', 'с': 'L-Middle',
  '4': 'L-Index', '5': 'L-Index', r: 'L-Index', t: 'L-Index', f: 'L-Index', g: 'L-Index', v: 'L-Index', b: 'L-Index',
  'к': 'L-Index', 'е': 'L-Index', 'а': 'L-Index', 'п': 'L-Index', 'м': 'L-Index', 'и': 'L-Index',
  '6': 'R-Index', '7': 'R-Index', y: 'R-Index', u: 'R-Index', h: 'R-Index', j: 'R-Index', n: 'R-Index', m: 'R-Index',
  'н': 'R-Index', 'г': 'R-Index', 'р': 'R-Index', 'о': 'R-Index', 'т': 'R-Index', 'ь': 'R-Index',
  '8': 'R-Middle', i: 'R-Middle', k: 'R-Middle', ',': 'R-Middle', 'ш': 'R-Middle', 'л': 'R-Middle', 'б': 'R-Middle',
  '9': 'R-Ring', o: 'R-Ring', l: 'R-Ring', '.': 'R-Ring', 'щ': 'R-Ring', 'д': 'R-Ring', 'ю': 'R-Ring',
  '0': 'R-Pinky', p: 'R-Pinky', ';': 'R-Pinky', '/': 'R-Pinky', "'": 'R-Pinky', 'o‘': 'R-Pinky', 'g‘': 'R-Pinky',
  'з': 'R-Pinky', 'х': 'R-Pinky', 'ъ': 'R-Pinky', 'ж': 'R-Pinky', 'э': 'R-Pinky', '-': 'R-Pinky', '=': 'R-Pinky',
  ' ': 'Thumb',
};

const LEVELS: LessonLevel[] = ['beginner', 'elementary', 'intermediate', 'advanced', 'professional'];

function buildLessons(): LessonDef[] {
  const enSpecs: Array<{ level: LessonLevel; title: string; desc: string; guide: string; keys: string[]; text: string; minWpm: number; minAcc: number }> = [
    { level: 'beginner', title: 'Home Row Foundation', desc: 'Anchor left and right index fingers on F and J tactile bumps.', guide: 'Keep wrists neutral. Left hand rests on A S D F; right hand rests on J K L ;.', keys: ['a', 's', 'd', 'f', 'j', 'k', 'l', ';'], text: 'asdf jkl; fjdk slaj dfjk lsa; fall flask sad lad ask dad', minWpm: 15, minAcc: 90 },
    { level: 'beginner', title: 'Home Row Reach G & H', desc: 'Extend index fingers inward to strike G and H cleanly.', guide: 'Left index reaches right to G; right index reaches left to H and returns home.', keys: ['g', 'h', 'f', 'j', 'a', 's', 'd', 'k', 'l'], text: 'gash half flag glad hall dash flash shall glass half gash', minWpm: 18, minAcc: 90 },
    { level: 'beginner', title: 'Spacebar Cadence', desc: 'Build clean thumb-to-home-row rhythm across short words.', guide: 'Use your dominant thumb for spacebar while fingers hover lightly.', keys: ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', ' '], text: 'a sad lad had a glass; dad shall ask a glad lass', minWpm: 20, minAcc: 92 },
    { level: 'elementary', title: 'Top Row Index & Middle', desc: 'Unlock E, R, T, Y, U, I for everyday word flow.', guide: 'Lift from home row straight upward without shifting your wrist.', keys: ['e', 'r', 't', 'y', 'u', 'i'], text: 'tree fire true rest user tire rate star first try fruit', minWpm: 25, minAcc: 92 },
    { level: 'elementary', title: 'Top Row Outer Keys', desc: 'Control Q, W, O, P with ring and pinky fingers.', guide: 'Rotate gently at the knuckle for Q and P; keep elbows relaxed.', keys: ['q', 'w', 'o', 'p'], text: 'power work quit hope word loop port slow quite low', minWpm: 28, minAcc: 92 },
    { level: 'elementary', title: 'Two-Row Fluency', desc: 'Combine home and top rows into fluid multi-word phrases.', guide: 'Look strictly at the screen prompt, never down at the keycaps.', keys: ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'], text: 'write quiet words with great poise and swift flow today', minWpm: 32, minAcc: 93 },
    { level: 'intermediate', title: 'Bottom Row Anchors', desc: 'Master Z, X, C, V, B, N, M transitions cleanly.', guide: 'Curl fingers slightly downward; avoid collapsing palm onto desk.', keys: ['z', 'x', 'c', 'v', 'b', 'n', 'm'], text: 'zenith mix calm voice brave next move basic zone complex', minWpm: 38, minAcc: 94 },
    { level: 'intermediate', title: 'Full Alphabet Rhythm', desc: 'All 26 English letters balanced across high-frequency patterns.', guide: 'Maintain steady metronome pacing; avoid rushing easy trigrams.', keys: ['a', 'e', 'i', 'o', 'u', 't', 'n', 's', 'r'], text: 'strong rhythm builds speed when every keystroke stays relaxed and deliberate', minWpm: 45, minAcc: 94 },
    { level: 'intermediate', title: 'Shift & Capitalization', desc: 'Use opposite-hand Shift keys for crisp capital letters.', guide: 'Hold Right Shift for left-hand capitals and Left Shift for right-hand capitals.', keys: ['A', 'S', 'T', 'M', 'P', 'R'], text: 'Typeverse Masters Race Every Monday In Precision Sprint Leagues', minWpm: 45, minAcc: 94 },
    { level: 'advanced', title: 'Punctuation & Clause Flow', desc: 'Integrate commas, periods, semicolons, and apostrophes naturally.', guide: 'Right pinky handles punctuation; snap straight back to L and ;.', keys: [',', '.', ';', "'", '!', '?'], text: "Wait, don't rush! Keep steady pace; clarity, control, and rhythm win.", minWpm: 52, minAcc: 95 },
    { level: 'advanced', title: 'Number Row Precision', desc: 'Reach 1–0 accurately without losing home-row orientation.', guide: 'Anchor pinky on home row while index/middle reach the top number row.', keys: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'], text: 'lap 14 finished in 38 seconds at 92 wpm with 100 percent accuracy', minWpm: 55, minAcc: 95 },
    { level: 'advanced', title: 'Technical & Code Syntax', desc: 'Navigate brackets, hyphens, and mixed alphanumeric strings.', guide: 'Keep wrists elevated for rapid pinky reaches to brackets and symbols.', keys: ['-', '=', '[', ']', '/'], text: 'const speed = [84, 92, 105]; // check index-0 and run-time flow', minWpm: 58, minAcc: 95 },
    { level: 'professional', title: 'High-Velocity Bigrams', desc: 'Eliminate finger-travel friction on rapid two-letter pairs.', guide: 'Anticipate two words ahead so fingers overlap smoothly.', keys: ['t', 'h', 'e', 'r', 'i', 'n', 'o', 'n'], text: 'the theory of kinetic momentum transforms ordinary motion into pure velocity', minWpm: 70, minAcc: 96 },
    { level: 'professional', title: 'Long-Form Endurance', desc: 'Sustain 75+ WPM accuracy across dense multi-clause prose.', guide: 'Breathe evenly and keep shoulders loose during extended sprints.', keys: ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'], text: 'champions separate themselves during the final third of every race through unwavering composure and precision', minWpm: 75, minAcc: 96 },
    { level: 'professional', title: 'Grandmaster Gauntlet', desc: 'Capitals, numbers, symbols, and complex vocabulary at race pace.', guide: 'Commit completely to rhythm over panic corrections.', keys: ['!', '?', ';', '9', '0', 'Q', 'Z'], text: 'Round #12: 108 WPM verified! Can you sustain 98% accuracy across intricate, high-speed telemetry?', minWpm: 80, minAcc: 97 },
  ];

  const ruSpecs: Array<{ level: LessonLevel; title: string; desc: string; guide: string; keys: string[]; text: string; minWpm: number; minAcc: number }> = [
    { level: 'beginner', title: 'Основной ряд ФЫВА ОЛДЖ', desc: 'Постановка рук на базовые клавиши русской раскладки ЙЦУКЕН.', guide: 'Указательные пальцы на А и О. Остальные свободно лежат на Ф Ы В и Л Д Ж.', keys: ['ф', 'ы', 'в', 'а', 'о', 'л', 'д', 'ж'], text: 'фыва олдж ао фав ол да ода жалоба вода лодка вол', minWpm: 15, minAcc: 90 },
    { level: 'beginner', title: 'Центр основного ряда П и Р', desc: 'Освоение клавиш П, Р и Э без смещения кисти.', guide: 'Левый указательный тянется к П, правый — к Р и возвращается на О.', keys: ['п', 'р', 'а', 'о', 'э'], text: 'пора пара роза флот плод проба опора лапа право', minWpm: 18, minAcc: 90 },
    { level: 'beginner', title: 'Ритм с пробелом', desc: 'Плавные паузы большим пальцем между короткими словами.', guide: 'Нажимайте пробел большим пальцем, сохраняя лёгкость в запястьях.', keys: ['ф', 'ы', 'в', 'а', 'п', 'р', 'о', 'л', 'д'], text: 'вода и поле дарят прохладу, а ровный ритм ведёт вперёд', minWpm: 20, minAcc: 92 },
    { level: 'elementary', title: 'Верхний ряд К Е Н Г', desc: 'Выход на верхний ряд указательными и средними пальцами.', guide: 'Поднимайте только нужный палец, остальные остаются над основным рядом.', keys: ['к', 'е', 'н', 'г', 'у', 'ш'], text: 'река небо книга урок гений успех круг снег тень', minWpm: 25, minAcc: 92 },
    { level: 'elementary', title: 'Края верхнего ряда Й Ц Щ З Х', desc: 'Точная работа безымянными пальцами и мизинцами.', guide: 'Мягко дотягивайтесь мизинцами до Й и З/Х без напряжения.', keys: ['й', 'ц', 'щ', 'з', 'х'], text: 'цель щит знак хвойный цикл вещь залп тихий путь', minWpm: 28, minAcc: 92 },
    { level: 'elementary', title: 'Связка двух рядов', desc: 'Уверенная печать фраз из верхнего и основного рядов.', guide: 'Смотрите только на экран, доверяя мышечной памяти.', keys: ['й', 'ц', 'у', 'к', 'е', 'н', 'г', 'ш', 'щ', 'з'], text: 'хороший старт даёт уверенность в каждом новом слове и предложении', minWpm: 32, minAcc: 93 },
    { level: 'intermediate', title: 'Нижний ряд Я Ч С М И Т Ь Б Ю', desc: 'Отработка движений вниз без завала ладони.', guide: 'Слегка округляйте пальцы при движении к нижнему ряду.', keys: ['я', 'ч', 'с', 'м', 'и', 'т', 'ь', 'б', 'ю'], text: 'мяч час мир стиль путь семья юг битва мысль чистота', minWpm: 38, minAcc: 94 },
    { level: 'intermediate', title: 'Полный русский алфавит', desc: 'Сбалансированная нагрузка на все зоны кириллической клавиатуры.', guide: 'Сохраняйте единый темп на простых и сложных сочетаниях.', keys: ['а', 'о', 'е', 'и', 'т', 'н', 'с', 'р'], text: 'стабильный темп рождает высокую скорость без лишнего напряжения рук', minWpm: 45, minAcc: 94 },
    { level: 'intermediate', title: 'Заглавные буквы и Shift', desc: 'Использование противоположного Shift для чистых заглавных букв.', guide: 'Правый Shift для левой руки, левый Shift для правой.', keys: ['А', 'С', 'М', 'П', 'Р'], text: 'Турнир Typeverse Собирает Быстрых Игроков Каждую Неделю', minWpm: 45, minAcc: 94 },
    { level: 'advanced', title: 'Знаки препинания в русском', desc: 'Запятые, точки, тире и восклицательные знаки на скорости.', guide: 'Держите мизинцы готовыми к пунктуации в конце фраз.', keys: [',', '.', '-', '!', '?'], text: 'Внимание! Точность — основа скорости; ритм, фокус и терпение побеждают.', minWpm: 52, minAcc: 95 },
    { level: 'advanced', title: 'Цифровой ряд и статистика', desc: 'Печать чисел без потери ориентации на основной строке.', guide: 'Возвращайте пальцы на А и О сразу после нажатия цифры.', keys: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'], text: 'круг 15 пройден за 42 секунды со скоростью 88 слов и точностью 99', minWpm: 55, minAcc: 95 },
    { level: 'advanced', title: 'Сложные сочетания Щ, Ъ, Э, Ю', desc: 'Укрепление слабых клавиш правого мизинца и безымянного пальца.', guide: 'Не торопитесь на редких буквах — чистота удара важнее.', keys: ['щ', 'ъ', 'э', 'ю', 'ж'], text: 'объявление эхо южный щёлочь жизнь съезд экран жюри эффект', minWpm: 56, minAcc: 95 },
    { level: 'professional', title: 'Скоростные биграммы', desc: 'Минимизация задержек на частых русских буквосочетаниях.', guide: 'Читаете на два слова вперёд, пока пальцы допечатывают текущее.', keys: ['п', 'р', 'о', 'с', 'т', 'а', 'н'], text: 'профессиональное владение клавиатурой превращает набор текста в непрерывный поток мысли', minWpm: 68, minAcc: 96 },
    { level: 'professional', title: 'Длинная дистанция', desc: 'Удержание высокого WPM на длинных и насыщенных текстах.', guide: 'Дышите ровно и не сжимайте плечи на финишной прямой.', keys: ['в', 'и', 'д', 'к', 'м', 'л'], text: 'чемпионы выигрывают финальные секунды заезда за счёт спокойствия и безупречной точности каждого символа', minWpm: 72, minAcc: 96 },
    { level: 'professional', title: 'Грандмастер кириллицы', desc: 'Комплексный экзамен: цифры, знаки, заглавные и редкие слова.', guide: 'Ровный ритм, чистые переходы, минимум исправлений.', keys: ['!', '?', '9', '0', 'Ъ', 'Э'], text: 'Раунд №14: 102 WPM подтверждены! Сможете ли вы удержать 98% точности в сложном заезде?', minWpm: 78, minAcc: 97 },
  ];

  const uzSpecs: Array<{ level: LessonLevel; title: string; desc: string; guide: string; keys: string[]; text: string; minWpm: number; minAcc: number }> = [
    { level: 'beginner', title: 'Asosiy qator ASDF JKL;', desc: 'Chap va o‘ng ko‘rsatkich barmoqlarni F va J tugmalariga joylash.', guide: 'Chap qo‘l A S D F da, o‘ng qo‘l J K L ; da yengil tursin.', keys: ['a', 's', 'd', 'f', 'j', 'k', 'l', ';'], text: 'asdf jkl; dars salom lola fasl dala jala aka uka', minWpm: 15, minAcc: 90 },
    { level: 'beginner', title: 'Markaziy G va H tugmalari', desc: 'Ko‘rsatkich barmoqlar bilan G va H harflariga aniq yetib borish.', guide: 'G va H ni bosib, darhol F va J asosiy joyiga qayting.', keys: ['g', 'h', 'f', 'j', 'a', 's', 'd'], text: 'shahar gul bahor halol sahar hadya goh shoh dahshat', minWpm: 18, minAcc: 90 },
    { level: 'beginner', title: 'Bo‘shliq va qisqa so‘zlar', desc: 'Bosh barmoq yordamida so‘zlar orasida tekis ritm yaratish.', guide: 'Bo‘shliq tugmasini bosh barmoq bilan yengil bosing.', keys: ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', ' '], text: 'dala gulga to‘la, bahor hamma joyda salom beradi', minWpm: 20, minAcc: 92 },
    { level: 'elementary', title: 'Yuqori qator E R T Y U I', desc: 'Eng ko‘p ishlatiladigan unli va undoshlarni tez bosish.', guide: 'Bilakni siljitmasdan faqat barmoqlarni yuqoriga ko‘taring.', keys: ['e', 'r', 't', 'y', 'u', 'i'], text: 'yurt erkin tarix nur uyqu terim turish ruxsat', minWpm: 25, minAcc: 92 },
    { level: 'elementary', title: 'O‘zbekcha O‘ va G‘ harflari', desc: 'O‘zbek lotin alifbosidagi O‘, G‘ va tutuq belgisini to‘g‘ri terish.', guide: 'O va G dan keyin apostrof tugmasini o‘ng jimjiloq bilan bosing.', keys: ['o', 'g', "'", 'o‘', 'g‘'], text: 'o‘zbekiston g‘alaba qo‘l yo‘l to‘g‘ri o‘yin g‘oya bog‘', minWpm: 28, minAcc: 92 },
    { level: 'elementary', title: 'Sh, Ch va Ng birikmalari', desc: 'O‘zbek tiliga xos qo‘sh harflarni uzluksiz ritmda yozish.', guide: 'Sh va Ch birikmalarini bitta yaxlit harakatdek his qiling.', keys: ['s', 'h', 'c', 'n', 'g'], text: 'shahar chiroyli tonggi ko‘ngil shoshilish chashma ming', minWpm: 32, minAcc: 93 },
    { level: 'intermediate', title: 'Pastki qator Z X C V B N M', desc: 'Pastki qator tugmalarini barmoqlarni bukmasdan aniq bosish.', guide: 'Kaftni stolga tiramang, barmoqlar erkin harakatlansin.', keys: ['z', 'x', 'c', 'v', 'b', 'n', 'm'], text: 'zamon xabar vazn baxt nomus maktab ilm bilim', minWpm: 38, minAcc: 94 },
    { level: 'intermediate', title: 'To‘liq o‘zbek alifbosi', desc: 'Barcha harflar bilan ravon va xatosiz gaplar tuzish.', guide: 'Klaviaturaga qaramang — faqat ekrandagi matnga e’tibor bering.', keys: ['a', 'e', 'i', 'o', 'u', 't', 'n', 'r'], text: 'aniq harakat va sabr har qanday murakkab matnni tez yozishga yordam beradi', minWpm: 45, minAcc: 94 },
    { level: 'intermediate', title: 'Bosh harflar va Shift', desc: 'Qarama-qarshi Shift tugmasi bilan toza bosh harflar yozish.', guide: 'Chap qo‘l harflari uchun o‘ng Shift, o‘ng qo‘l uchun chap Shift.', keys: ['O', 'G', 'T', 'S', 'M'], text: 'Typeverse Musobaqasi Har Hafta Eng Tez Yozuvchilarni Birlashtiradi', minWpm: 45, minAcc: 94 },
    { level: 'advanced', title: 'Tinish belgilari bilan ishlash', desc: 'Vergul, nuqta, undov va so‘roq belgilarini tez kiritish.', guide: 'O‘ng jimjiloq belgilarni bosgach darhol joyiga qaytsin.', keys: [',', '.', ';', '!', '?'], text: 'Diqqat! Aniqlik, sabr va tekis ritm — g‘alabaning eng ishonchli kaliti.', minWpm: 52, minAcc: 95 },
    { level: 'advanced', title: 'Raqamlar va natijalar', desc: 'Yuqori raqam qatorini asosiy qatorni yo‘qotmasdan terish.', guide: 'Raqam bosilgandan so‘ng barmoq darhol uy qatoriga qaytsin.', keys: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'], text: '12-bosqich 35 soniyada 90 WPM va 99 foiz aniqlik bilan yakunlandi', minWpm: 55, minAcc: 95 },
    { level: 'advanced', title: 'Texnik va dasturlash matni', desc: 'Qavslar, tire va murakkab atamalarni tezkor kiritish.', guide: 'Simvollar orasida ritmni yo‘qotmaslikka harakat qiling.', keys: ['-', '=', '[', ']', '/'], text: 'tezlik = [85, 94, 102]; // yangi natija tizimga saqlandi', minWpm: 58, minAcc: 95 },
    { level: 'professional', title: 'Tezkor bo‘g‘inlar oqimi', desc: 'Ko‘p uchraydigan o‘zbekcha qo‘shimchalar va bo‘g‘inlarni tez terish.', guide: 'Hozirgi so‘zni yozayotganda keyingi ikki so‘zni ko‘z bilan o‘qing.', keys: ['l', 'a', 'r', 'd', 'i', 'n', 'g'], text: 'dasturlashtirish va texnologiya sohasida tezkor yozish mahorati katta ustunlik beradi', minWpm: 68, minAcc: 96 },
    { level: 'professional', title: 'Uzoq masofa chidamliligi', desc: 'Katta matnlarda ham 75+ WPM tezlik va yuqori aniqlikni saqlash.', guide: 'Yelkangizni bo‘sh tuting va bir tekis nafas oling.', keys: ['o‘', 'g‘', 'q', 'k', 's', 'h'], text: 'poyga finalida g‘oliblar xotirjamlik va har bir harfga nisbatan yuksak aniqlik tufayli ajralib turadi', minWpm: 72, minAcc: 96 },
    { level: 'professional', title: 'Grossmeyster sinovi', desc: 'O‘, G‘, Sh, Ch, raqamlar va tinish belgilari bilan oliy daraja poyga.', guide: 'Shoshmasdan, lekin uzluksiz yuqori ritmda yozing.', keys: ['O‘', 'G‘', '!', '?', '9', '0'], text: '15-raund: 105 WPM tasdiqlandi! Murakkab O‘zbekiston texnologiya matnida 98% aniqlikni saqlay olasizmi?', minWpm: 78, minAcc: 97 },
  ];

  const all: LessonDef[] = [];
  const pushLang = (lang: Language, specs: typeof enSpecs) => {
    specs.forEach((s, idx) => {
      all.push({
        id: `${lang}_${s.level}_${idx + 1}`,
        order: idx + 1,
        language: lang,
        level: s.level,
        title: s.title,
        description: s.desc,
        fingerGuide: s.guide,
        targetKeys: s.keys,
        text: s.text,
        minWpm: s.minWpm,
        minAccuracy: s.minAcc,
      });
    });
  };
  pushLang('en', enSpecs);
  pushLang('ru', ruSpecs);
  pushLang('uz', uzSpecs);
  return all;
}

export const LESSONS: LessonDef[] = buildLessons();
export const LESSON_LEVEL_ORDER = LEVELS;

export function getDailyChallengeForToday(language: Language) {
  const dateStr = new Date().toISOString().slice(0, 10);
  const seed = dateStr.split('-').reduce((acc, part) => acc + Number(part), 0);
  const targetWpm = 50 + (seed % 30);
  const targetAccuracy = 95 + (seed % 4);
  const text = QUOTES[language][seed % QUOTES[language].length].text;
  return {
    id: `daily_${dateStr}_${language}`,
    date: dateStr,
    language,
    targetWpm,
    targetAccuracy,
    xpReward: 180,
    text,
  };
}

export const SEED_TOURNAMENTS: Tournament[] = [
  {
    id: 'tourney_global_sprint_1',
    title: 'Typeverse Weekly Grand Prix',
    description: 'High-tempo English sprint across medium & technical passages. Top 3 earn championship XP.',
    language: 'en',
    difficulty: 'medium',
    status: 'active',
    maxParticipants: 64,
    participantCount: 18,
    startTime: '2026-12-12 18:00 UTC',
    creatorUid: 'system',
    winnerUid: '',
    createdAt: '2026-12-08T10:00:00Z',
    participants: [
      { uid: 'seed_1', username: 'KeystrokeKai', bestWpm: 118, bestAccuracy: 98.4, score: 1161, joinedAt: '2026-12-08T11:00:00Z' },
      { uid: 'seed_2', username: 'VelocityVera', bestWpm: 109, bestAccuracy: 97.9, score: 1067, joinedAt: '2026-12-08T12:15:00Z' },
      { uid: 'seed_3', username: 'TactileTimur', bestWpm: 96, bestAccuracy: 98.8, score: 948, joinedAt: '2026-12-09T08:30:00Z' },
    ],
  },
  {
    id: 'tourney_uzbek_open_1',
    title: 'O‘zbekiston Tez Yozish Kubogi',
    description: 'O‘zbek lotin alifbosida (O‘, G‘, Sh, Ch) aniqlik va tezlik musobaqasi.',
    language: 'uz',
    difficulty: 'medium',
    status: 'upcoming',
    maxParticipants: 32,
    participantCount: 9,
    startTime: '2026-12-15 15:00 UTC',
    creatorUid: 'system',
    winnerUid: '',
    createdAt: '2026-12-09T09:00:00Z',
    participants: [
      { uid: 'seed_3', username: 'TactileTimur', bestWpm: 91, bestAccuracy: 98.2, score: 894, joinedAt: '2026-12-09T10:00:00Z' },
      { uid: 'seed_4', username: 'AzizaSwift', bestWpm: 88, bestAccuracy: 99.1, score: 872, joinedAt: '2026-12-09T14:20:00Z' },
    ],
  },
  {
    id: 'tourney_ru_masters_1',
    title: 'Кубок Кириллицы: Зима',
    description: 'Соревнование по скоростной печати на русском языке с проверкой точности и ритма.',
    language: 'ru',
    difficulty: 'hard',
    status: 'upcoming',
    maxParticipants: 48,
    participantCount: 12,
    startTime: '2026-12-18 17:00 UTC',
    creatorUid: 'system',
    winnerUid: '',
    createdAt: '2026-12-09T12:00:00Z',
    participants: [
      { uid: 'seed_2', username: 'VelocityVera', bestWpm: 104, bestAccuracy: 97.5, score: 1014, joinedAt: '2026-12-09T13:00:00Z' },
    ],
  },
];

export const SEED_LEADERBOARD_USERS = [
  {
    uid: 'seed_1',
    username: 'KeystrokeKai',
    avatarUrl: '/src/assets/images/avatar_cyber_racer_1796901536858.jpg',
    bio: 'Competitive 60% mechanical typist chasing 130 WPM.',
    language: 'en' as Language,
    level: 28,
    xp: 18420,
    bestWpm: 124,
    avgWpm: 112,
    bestAccuracy: 99.4,
    totalTests: 245,
    totalRaces: 88,
    raceWins: 51,
    gamesCompleted: 42,
    totalTypingSeconds: 14200,
    currentStreak: 19,
    longestStreak: 31,
    lastActiveDate: '2026-12-10',
    isPublic: true,
    allowInvites: true,
    isSuspended: false,
    role: 'user' as const,
  },
  {
    uid: 'seed_2',
    username: 'VelocityVera',
    avatarUrl: '/src/assets/images/avatar_code_architect_1796901537973.jpg',
    bio: 'Bilingual EN/RU speed typist and tournament finalist.',
    language: 'ru' as Language,
    level: 24,
    xp: 14850,
    bestWpm: 115,
    avgWpm: 101,
    bestAccuracy: 99.1,
    totalTests: 190,
    totalRaces: 64,
    raceWins: 36,
    gamesCompleted: 29,
    totalTypingSeconds: 11400,
    currentStreak: 14,
    longestStreak: 22,
    lastActiveDate: '2026-12-10',
    isPublic: true,
    allowInvites: true,
    isSuspended: false,
    role: 'user' as const,
  },
  {
    uid: 'seed_3',
    username: 'TactileTimur',
    avatarUrl: '/src/assets/images/avatar_cyber_racer_1796901536858.jpg',
    bio: 'O‘zbek va ingliz tillarida tezkor yozish chempioni.',
    language: 'uz' as Language,
    level: 21,
    xp: 11920,
    bestWpm: 102,
    avgWpm: 92,
    bestAccuracy: 98.9,
    totalTests: 158,
    totalRaces: 52,
    raceWins: 29,
    gamesCompleted: 33,
    totalTypingSeconds: 9800,
    currentStreak: 11,
    longestStreak: 18,
    lastActiveDate: '2026-12-10',
    isPublic: true,
    allowInvites: true,
    isSuspended: false,
    role: 'user' as const,
  },
  {
    uid: 'seed_4',
    username: 'AzizaSwift',
    avatarUrl: '/src/assets/images/avatar_code_architect_1796901537973.jpg',
    bio: 'Accuracy-first touch typist. 99% club.',
    language: 'uz' as Language,
    level: 17,
    xp: 8740,
    bestWpm: 94,
    avgWpm: 86,
    bestAccuracy: 99.7,
    totalTests: 112,
    totalRaces: 39,
    raceWins: 18,
    gamesCompleted: 21,
    totalTypingSeconds: 7400,
    currentStreak: 9,
    longestStreak: 15,
    lastActiveDate: '2026-12-10',
    isPublic: true,
    allowInvites: true,
    isSuspended: false,
    role: 'user' as const,
  },
];
