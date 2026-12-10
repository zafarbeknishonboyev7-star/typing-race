import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateWPM,
  calculateRawWPM,
  calculateAccuracy,
  calculateConsistency,
  isCharMatch,
  calculateXP,
  calculateLevelFromXP,
  evaluateUnlockedAchievements,
  generateRuleBasedCoachAdvice,
} from './typingMath';

test('calculateWPM computes standard 5-char WPM accurately', () => {
  // 250 chars in 60 seconds = 50 words / 1 min = 50 WPM
  assert.equal(calculateWPM(250, 60000), 50);
  // 150 chars in 30 seconds = 30 words / 0.5 min = 60 WPM
  assert.equal(calculateWPM(150, 30000), 60);
  // Ignores sub-250ms noise
  assert.equal(calculateWPM(10, 100), 0);
});

test('calculateRawWPM and calculateAccuracy handle edge cases', () => {
  assert.equal(calculateRawWPM(300, 60000), 60);
  assert.equal(calculateAccuracy(95, 100), 95);
  assert.equal(calculateAccuracy(0, 0), 100);
  assert.equal(calculateAccuracy(99, 101), 98);
});

test('calculateConsistency measures cadence steadiness', () => {
  assert.equal(calculateConsistency([60, 60, 60, 60]), 100);
  const varied = calculateConsistency([40, 80, 40, 80]);
  assert.ok(varied < 80 && varied > 50);
});

test('isCharMatch supports English, Russian Cyrillic, and Uzbek Latin apostrophes', () => {
  assert.equal(isCharMatch('a', 'a', 'en'), true);
  assert.equal(isCharMatch('Ж', 'Ж', 'ru'), true);
  assert.equal(isCharMatch('Ж', 'ж', 'ru'), false);
  assert.equal(isCharMatch('‘', "'", 'uz'), true);
  assert.equal(isCharMatch('‘', '’', 'uz'), true);
  assert.equal(isCharMatch('‘', 'a', 'uz'), false);
});

test('calculateXP and calculateLevelFromXP progress monotonically', () => {
  const testXp = calculateXP({ wpm: 70, accuracy: 98, durationSeconds: 30, source: 'test' });
  const winRaceXp = calculateXP({ wpm: 70, accuracy: 98, durationSeconds: 30, source: 'race', isWin: true });
  assert.ok(winRaceXp > testXp);

  const lvl1 = calculateLevelFromXP(0);
  assert.equal(lvl1.level, 1);
  const lvlHigher = calculateLevelFromXP(1200);
  assert.ok(lvlHigher.level >= 4);
  assert.ok(lvlHigher.progressPct >= 0 && lvlHigher.progressPct <= 100);
});

test('evaluateUnlockedAchievements awards expected milestones', () => {
  const unlocked = evaluateUnlockedAchievements({
    bestWpm: 85,
    bestAccuracy: 100,
    totalTests: 5,
    totalRaces: 2,
    raceWins: 1,
    currentStreak: 7,
    languagesUsed: new Set(['en', 'ru', 'uz']),
    lessonsCompleted: 5,
    gamesCompleted: 3,
    challengesCompleted: 1,
  });
  assert.ok(unlocked.includes('first_test'));
  assert.ok(unlocked.includes('wpm_80'));
  assert.ok(!unlocked.includes('wpm_100'));
  assert.ok(unlocked.includes('perfect_accuracy'));
  assert.ok(unlocked.includes('multilingual_typist'));
  assert.ok(unlocked.includes('race_champion'));
});

test('generateRuleBasedCoachAdvice identifies weak keys and trend', () => {
  const advice = generateRuleBasedCoachAdvice(
    [
      {
        id: '1',
        uid: 'u1',
        mode: 'time',
        subMode: '30',
        language: 'en',
        difficulty: 'medium',
        wpm: 72,
        rawWpm: 76,
        accuracy: 93.5,
        consistency: 84,
        correctChars: 180,
        incorrectChars: 12,
        extraChars: 0,
        missedChars: 0,
        durationSeconds: 30,
        xpEarned: 110,
        mistypedKeys: { p: 5, q: 3 },
        createdAt: new Date().toISOString(),
      },
    ],
    [],
    'en',
  );
  assert.equal(advice.weakKeys[0].key, 'p');
  assert.ok(advice.recommendations.length >= 1);
});
