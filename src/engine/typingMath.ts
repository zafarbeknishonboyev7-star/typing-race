import type { Language, TypingResult, RaceHistoryItem } from '../types/typeverse';

/**
 * Standard net WPM: (correctChars / 5) / elapsedMinutes
 */
export function calculateWPM(correctChars: number, elapsedMs: number): number {
  if (correctChars <= 0 || elapsedMs <= 250) return 0;
  const minutes = elapsedMs / 60000;
  const raw = correctChars / 5 / minutes;
  return Math.min(350, Math.max(0, Math.round(raw)));
}

/**
 * Raw WPM including errors: (totalTypedChars / 5) / elapsedMinutes
 */
export function calculateRawWPM(totalTypedChars: number, elapsedMs: number): number {
  if (totalTypedChars <= 0 || elapsedMs <= 250) return 0;
  const minutes = elapsedMs / 60000;
  const raw = totalTypedChars / 5 / minutes;
  return Math.min(400, Math.max(0, Math.round(raw)));
}

/**
 * Accuracy percentage (0..100, 1 decimal place)
 */
export function calculateAccuracy(correctKeystrokes: number, totalKeystrokes: number): number {
  if (totalKeystrokes <= 0) return 100;
  const pct = (correctKeystrokes / totalKeystrokes) * 100;
  return Math.min(100, Math.max(0, Math.round(pct * 10) / 10));
}

/**
 * Consistency score (0..100) from WPM samples across intervals
 */
export function calculateConsistency(wpmSamples: number[]): number {
  const valid = wpmSamples.filter((n) => Number.isFinite(n) && n >= 0);
  if (valid.length <= 1) return 100;
  const mean = valid.reduce((a, b) => a + b, 0) / valid.length;
  if (mean <= 0) return 100;
  const variance = valid.reduce((sum, val) => sum + (val - mean) ** 2, 0) / valid.length;
  const sd = Math.sqrt(variance);
  const cv = (sd / mean) * 100;
  return Math.min(100, Math.max(0, Math.round((100 - cv) * 10) / 10));
}

/**
 * Compare expected character with typed character, handling Uzbek curly/straight apostrophe variants
 */
export function isCharMatch(expected: string, typed: string, language: Language): boolean {
  if (expected === typed) return true;
  if (language === 'uz') {
    const apostrophes = new Set(["'", '‘', '’', '`', 'ʻ', 'ʼ']);
    if (apostrophes.has(expected) && apostrophes.has(typed)) {
      return true;
    }
  }
  return false;
}

export function calculateXP(params: {
  wpm: number;
  accuracy: number;
  durationSeconds: number;
  source: 'test' | 'lesson' | 'race' | 'game' | 'challenge';
  isWin?: boolean;
}): number {
  const baseTimeXP = Math.min(120, Math.max(10, Math.round(params.durationSeconds * 0.8)));
  const speedBonus = Math.min(150, Math.round(params.wpm * 0.9));
  const accMultiplier = params.accuracy >= 98 ? 1.25 : params.accuracy >= 92 ? 1.0 : 0.75;
  let sourceBonus = 0;
  if (params.source === 'race') sourceBonus = params.isWin ? 120 : 45;
  else if (params.source === 'lesson') sourceBonus = 60;
  else if (params.source === 'challenge') sourceBonus = 150;
  else if (params.source === 'game') sourceBonus = 50;

  return Math.min(2000, Math.max(15, Math.round((baseTimeXP + speedBonus) * accMultiplier + sourceBonus)));
}

export function xpRequiredForLevel(level: number): number {
  if (level <= 1) return 0;
  return Math.round(150 * (level - 1) + 45 * Math.pow(level - 1, 1.5));
}

export function calculateLevelFromXP(totalXp: number): {
  level: number;
  currentLevelXp: number;
  nextLevelXp: number;
  progressPct: number;
} {
  let level = 1;
  while (level < 200 && totalXp >= xpRequiredForLevel(level + 1)) {
    level++;
  }
  const currentFloor = xpRequiredForLevel(level);
  const nextFloor = xpRequiredForLevel(level + 1);
  const span = Math.max(1, nextFloor - currentFloor);
  const progressPct = Math.min(100, Math.max(0, Math.round(((totalXp - currentFloor) / span) * 100)));
  return {
    level,
    currentLevelXp: totalXp - currentFloor,
    nextLevelXp: nextFloor - currentFloor,
    progressPct,
  };
}

export function evaluateUnlockedAchievements(params: {
  bestWpm: number;
  bestAccuracy: number;
  totalTests: number;
  totalRaces: number;
  raceWins: number;
  currentStreak: number;
  languagesUsed: Set<Language>;
  lessonsCompleted: number;
  gamesCompleted: number;
  challengesCompleted: number;
}): string[] {
  const unlocked: string[] = [];
  if (params.totalTests >= 1) unlocked.push('first_test');
  if (params.bestWpm >= 40) unlocked.push('wpm_40');
  if (params.bestWpm >= 60) unlocked.push('wpm_60');
  if (params.bestWpm >= 80) unlocked.push('wpm_80');
  if (params.bestWpm >= 100) unlocked.push('wpm_100');
  if (params.bestAccuracy >= 100 && params.totalTests >= 1) unlocked.push('perfect_accuracy');
  if (params.totalRaces >= 1) unlocked.push('first_race');
  if (params.raceWins >= 1) unlocked.push('race_champion');
  if (params.raceWins >= 10) unlocked.push('race_10_wins');
  if (params.currentStreak >= 7) unlocked.push('streak_7');
  if (params.currentStreak >= 30) unlocked.push('streak_30');
  if (params.languagesUsed.size >= 3) unlocked.push('multilingual_typist');
  if (params.lessonsCompleted >= 5) unlocked.push('lesson_graduate');
  if (params.gamesCompleted >= 3) unlocked.push('arcade_master');
  if (params.challengesCompleted >= 1) unlocked.push('daily_challenger');
  return unlocked;
}

export interface CoachAnalysis {
  summary: string;
  strengths: string[];
  weaknesses: string[];
  weakKeys: Array<{ key: string; errors: number }>;
  recommendations: string[];
  trendDeltaWpm: number;
}

export function generateRuleBasedCoachAdvice(
  results: TypingResult[],
  races: RaceHistoryItem[],
  language: Language,
): CoachAnalysis {
  const recent = results.slice(0, 5);
  const older = results.slice(5, 10);

  const avgRecentWpm = recent.length
    ? Math.round(recent.reduce((s, r) => s + r.wpm, 0) / recent.length)
    : 0;
  const avgOlderWpm = older.length
    ? Math.round(older.reduce((s, r) => s + r.wpm, 0) / older.length)
    : avgRecentWpm;
  const trendDeltaWpm = avgRecentWpm - avgOlderWpm;

  const avgAcc = recent.length
    ? Math.round((recent.reduce((s, r) => s + r.accuracy, 0) / recent.length) * 10) / 10
    : 100;
  const avgCons = recent.length
    ? Math.round((recent.reduce((s, r) => s + r.consistency, 0) / recent.length) * 10) / 10
    : 100;

  const keyErrors: Record<string, number> = {};
  for (const r of results.slice(0, 20)) {
    if (r.mistypedKeys) {
      for (const [k, count] of Object.entries(r.mistypedKeys)) {
        keyErrors[k] = (keyErrors[k] || 0) + count;
      }
    }
  }
  const weakKeys = Object.entries(keyErrors)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([key, errors]) => ({ key, errors }));

  const strengths: string[] = [];
  const weaknesses: string[] = [];
  const recommendations: string[] = [];

  if (avgAcc >= 96) {
    strengths.push(
      language === 'ru'
        ? `Высокая точность: ${avgAcc}% за последние тесты.`
        : language === 'uz'
          ? `Yuqori aniqlik: so‘nggi testlarda ${avgAcc}%.`
          : `Strong precision: ${avgAcc}% average accuracy across recent sessions.`,
    );
  } else {
    weaknesses.push(
      language === 'ru'
        ? `Точность (${avgAcc}%) ниже целевых 96% — замедлите темп на сложных переходах.`
        : language === 'uz'
          ? `Aniqlik (${avgAcc}%) 96% maqsaddan past — murakkab harflarda biroz sekinroq bosing.`
          : `Accuracy (${avgAcc}%) is below the 96% optimal threshold, slowing net WPM.`,
    );
    recommendations.push(
      language === 'ru'
        ? 'Пройдите режим «Практика» на 15–20 слов с фокусом на 98%+ точности.'
        : language === 'uz'
          ? '98%+ aniqlik uchun «Mashq» rejimida sekin va ravon yozishni mashq qiling.'
          : 'Run 3 controlled Practice sessions aiming for 98%+ accuracy before pushing speed.',
    );
  }

  if (avgCons >= 80) {
    strengths.push(
      language === 'ru'
        ? `Стабильный ритм набора: ${avgCons}% консистентности.`
        : language === 'uz'
          ? `Barqaror yozish ritmi: ${avgCons}% izchillik.`
          : `Steady cadence with ${avgCons}% rhythm consistency.`,
    );
  } else {
    weaknesses.push(
      language === 'ru'
        ? `Неравномерный темп (${avgCons}%) — возможны паузы на редких буквах.`
        : language === 'uz'
          ? `Ritm notekis (${avgCons}%) — kam uchraydigan harflarda to‘xtalishlar bor.`
          : `Pacing fluctuates (${avgCons}% consistency), indicating hesitation bursts.`,
    );
    recommendations.push(
      language === 'ru'
        ? 'Используйте уроки среднего уровня для выработки ровного ритма.'
        : language === 'uz'
          ? 'Bir tekis ritm uchun O‘rta daraja darslarini takrorlang.'
          : 'Practice Intermediate rhythm drills in the Learning Center to smooth bursts.',
    );
  }

  if (weakKeys.length > 0) {
    const keyList = weakKeys.map((k) => `"${k.key === ' ' ? 'Space' : k.key}"`).join(', ');
    weaknesses.push(
      language === 'ru'
        ? `Частые ошибки на клавишах: ${keyList}.`
        : language === 'uz'
          ? `Ko‘p xato qilingan tugmalar: ${keyList}.`
          : `Frequent mistypes detected on keys: ${keyList}.`,
    );
    recommendations.push(
      language === 'ru'
        ? `Создайте пользовательский текст с акцентом на клавиши ${keyList}.`
        : language === 'uz'
          ? `${keyList} tugmalari qatnashgan maxsus matn bilan mashq qiling.`
          : `Use Custom Text mode targeting ${keyList} combinations for 5 minutes.`,
    );
  }

  if (races.length === 0) {
    recommendations.push(
      language === 'ru'
        ? 'Попробуйте гонку с ботами или игроками в «Typing Race» для тренировки стрессоустойчивости.'
        : language === 'uz'
          ? 'Tezlikni bosim ostida oshirish uchun «Typing Race» poygasida qatnashing.'
          : 'Enter a Bot or Quick Match Typing Race to sharpen speed under live pressure.',
    );
  } else if (strengths.length === 0) {
    strengths.push(
      language === 'ru'
        ? `Активный соревновательный опыт: ${races.length} завершённых гонок.`
        : language === 'uz'
          ? `Faol poyga tajribasi: ${races.length} ta yakunlangan poyga.`
          : `Competitive consistency across ${races.length} completed races.`,
    );
  }

  const summary =
    results.length === 0
      ? language === 'ru'
        ? 'Завершите хотя бы один тест набора, чтобы тренер собрал персональную статистику.'
        : language === 'uz'
          ? 'Shaxsiy tahlil olish uchun kamida bitta yozish testini yakunlang.'
          : 'Complete your first typing test or race so the coach can calibrate your baseline metrics.'
      : language === 'ru'
        ? `Средняя скорость за последние тесты: ${avgRecentWpm} WPM (${trendDeltaWpm >= 0 ? '+' : ''}${trendDeltaWpm} WPM к прошлому окну), точность ${avgAcc}%.`
        : language === 'uz'
          ? `So‘nggi testlarda o‘rtacha tezlik: ${avgRecentWpm} WPM (${trendDeltaWpm >= 0 ? '+' : ''}${trendDeltaWpm} WPM), aniqlik ${avgAcc}%.`
          : `Recent average is ${avgRecentWpm} WPM (${trendDeltaWpm >= 0 ? '+' : ''}${trendDeltaWpm} WPM vs prior window) at ${avgAcc}% accuracy.`;

  return {
    summary,
    strengths,
    weaknesses,
    weakKeys,
    recommendations,
    trendDeltaWpm,
  };
}
