import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Line, LineChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Award, RotateCcw, Sparkles } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ACHIEVEMENTS, generateTypingText, getDailyChallengeForToday } from '../data/datasets';
import {
  calculateAccuracy,
  calculateConsistency,
  calculateRawWPM,
  calculateWPM,
  isCharMatch,
} from '../engine/typingMath';
import { soundEngine } from '../engine/sound';
import type { Difficulty, Language, TypingMode, TypingResult } from '../types/typeverse';

const TIME_OPTIONS = [15, 30, 60, 120];
const WORD_OPTIONS = [10, 25, 50, 100, 200];

export const TypingTestView: React.FC = () => {
  const {
    language,
    setLanguage,
    settings,
    updateSettings,
    recordTypingTest,
    completeDailyChallenge,
    activeCustomChallengeText,
    setActiveCustomChallengeText,
    tr,
  } = useApp();

  const [mode, setMode] = useState<TypingMode>(activeCustomChallengeText ? 'custom' : 'time');
  const [timeLimit, setTimeLimit] = useState<number>(30);
  const [wordLimit, setWordLimit] = useState<number>(25);
  const [difficulty, setDifficulty] = useState<Difficulty>('medium');
  const [customDraft, setCustomDraft] = useState<string>(
    activeCustomChallengeText || 'Type or paste any custom text here to practice your accuracy and rhythm.',
  );
  const [isDailyAttempt, setIsDailyAttempt] = useState<boolean>(Boolean(activeCustomChallengeText));

  const [targetText, setTargetText] = useState<string>(() =>
    activeCustomChallengeText
      ? activeCustomChallengeText
      : generateTypingText({
          language,
          mode: 'time',
          wordCount: 65,
          difficulty: 'medium',
          punctuation: settings.punctuation,
          numbers: settings.numbers,
          capitals: settings.capitals,
        }),
  );

  // Typing session state
  const [typed, setTyped] = useState<string>('');
  const [status, setStatus] = useState<'idle' | 'active' | 'finished'>('idle');
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [nowMs, setNowMs] = useState<number>(Date.now());
  const [correctKeystrokes, setCorrectKeystrokes] = useState(0);
  const [totalKeystrokes, setTotalKeystrokes] = useState(0);
  const [mistypedKeys, setMistypedKeys] = useState<Record<string, number>>({});
  const [wpmTimeline, setWpmTimeline] = useState<number[]>([]);
  const [completedData, setCompletedData] = useState<{
    result: TypingResult;
    newAchievements: string[];
    isNewRecord: boolean;
  } | null>(null);

  const hiddenInputRef = useRef<HTMLInputElement | null>(null);
  const finishingRef = useRef<boolean>(false);

  const resetSession = useCallback(
    (
      overrideText?: string,
      overrideOpts?: {
        mode?: TypingMode;
        wordLimit?: number;
        difficulty?: Difficulty;
        language?: Language;
        punctuation?: boolean;
        numbers?: boolean;
        capitals?: boolean;
      },
    ) => {
      const activeMode = overrideOpts?.mode ?? mode;
      const activeWords = overrideOpts?.wordLimit ?? wordLimit;
      const activeDiff = overrideOpts?.difficulty ?? difficulty;
      const activeLang = overrideOpts?.language ?? language;
      const nextText =
        overrideText ??
        generateTypingText({
          language: activeLang,
          mode: activeMode,
          wordCount: activeMode === 'words' ? activeWords : activeMode === 'endless' ? 80 : 65,
          difficulty: activeDiff,
          punctuation: overrideOpts?.punctuation ?? settings.punctuation,
          numbers: overrideOpts?.numbers ?? settings.numbers,
          capitals: overrideOpts?.capitals ?? settings.capitals,
          customText: customDraft,
        });
      setTargetText(nextText);
      setTyped('');
      setStatus('idle');
      setStartedAt(null);
      setNowMs(Date.now());
      setCorrectKeystrokes(0);
      setTotalKeystrokes(0);
      setMistypedKeys({});
      setWpmTimeline([]);
      setCompletedData(null);
      finishingRef.current = false;
      setTimeout(() => hiddenInputRef.current?.focus(), 20);
    },
    [mode, language, wordLimit, difficulty, settings.punctuation, settings.numbers, settings.capitals, customDraft],
  );

  // Consume incoming Daily Challenge text once
  useEffect(() => {
    if (activeCustomChallengeText) {
      setMode('custom');
      setCustomDraft(activeCustomChallengeText);
      setIsDailyAttempt(true);
      resetSession(activeCustomChallengeText, { mode: 'custom' });
      setActiveCustomChallengeText(null);
    }
  }, [activeCustomChallengeText]);

  // Live timer & WPM sampling interval
  const finalizeTest = useCallback(
    async (finalTyped: string, finalCorrectKeys: number, finalTotalKeys: number, finalMistyped: Record<string, number>) => {
      if (finishingRef.current) return;
      finishingRef.current = true;
      setStatus('finished');

      const endMs = Date.now();
      const elapsedMs = Math.max(1000, startedAt ? endMs - startedAt : 1000);
      const durationSeconds =
        mode === 'time' ? Math.min(timeLimit, Math.max(1, Math.round(elapsedMs / 1000))) : Math.max(1, Math.round(elapsedMs / 1000));

      let correctChars = 0;
      let incorrectChars = 0;
      for (let i = 0; i < finalTyped.length; i++) {
        if (i < targetText.length && isCharMatch(targetText[i], finalTyped[i], language)) {
          correctChars += 1;
        } else {
          incorrectChars += 1;
        }
      }
      const extraChars = Math.max(0, finalTyped.length - targetText.length);
      const missedChars = mode === 'time' ? 0 : Math.max(0, targetText.length - finalTyped.length);

      const wpm = calculateWPM(correctChars, elapsedMs);
      const rawWpm = calculateRawWPM(finalTyped.length, elapsedMs);
      const accuracy = calculateAccuracy(finalCorrectKeys, finalTotalKeys);
      const consistency = calculateConsistency(wpmTimeline);

      soundEngine.playSuccess(settings.soundEnabled, settings.soundVolume);

      const saved = await recordTypingTest({
        mode,
        subMode: mode === 'time' ? `${timeLimit}s` : mode === 'words' ? `${wordLimit}w` : mode,
        language,
        difficulty,
        wpm,
        rawWpm,
        accuracy,
        consistency,
        correctChars,
        incorrectChars,
        extraChars,
        missedChars,
        durationSeconds,
        mistypedKeys: finalMistyped,
        wpmTimeline,
      });

      if (isDailyAttempt) {
        const dc = getDailyChallengeForToday(language);
        if (wpm >= dc.targetWpm && accuracy >= dc.targetAccuracy) {
          await completeDailyChallenge(wpm, accuracy);
        }
        setIsDailyAttempt(false);
      }

      setCompletedData(saved);
    },
    [startedAt, mode, timeLimit, wordLimit, targetText, language, difficulty, wpmTimeline, settings.soundEnabled, settings.soundVolume, recordTypingTest, isDailyAttempt, completeDailyChallenge],
  );

  useEffect(() => {
    if (status !== 'active' || !startedAt) return;
    const timer = setInterval(() => {
      const now = Date.now();
      setNowMs(now);
      const elapsedSec = Math.floor((now - startedAt) / 1000);

      let correct = 0;
      for (let i = 0; i < typed.length; i++) {
        if (i < targetText.length && isCharMatch(targetText[i], typed[i], language)) correct++;
      }
      const sampleWpm = calculateWPM(correct, now - startedAt);
      setWpmTimeline((prev) => (prev.length < elapsedSec ? [...prev, sampleWpm] : prev));

      if (mode === 'time' && now - startedAt >= timeLimit * 1000) {
        finalizeTest(typed, correctKeystrokes, totalKeystrokes, mistypedKeys);
      }
    }, 200);
    return () => clearInterval(timer);
  }, [status, startedAt, mode, timeLimit, typed, targetText, language, correctKeystrokes, totalKeystrokes, mistypedKeys, finalizeTest]);

  // Endless mode text append
  useEffect(() => {
    if (mode === 'endless' && status === 'active' && targetText.length - typed.length < 120) {
      const extra = generateTypingText({
        language,
        mode: 'words',
        wordCount: 40,
        difficulty,
        punctuation: settings.punctuation,
        numbers: settings.numbers,
        capitals: settings.capitals,
      });
      setTargetText((prev) => `${prev} ${extra}`);
    }
  }, [mode, status, targetText, typed.length, language, difficulty, settings.punctuation, settings.numbers, settings.capitals]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (status === 'finished') return;
    const val = e.target.value;

    if (status === 'idle' && val.length > 0) {
      const start = Date.now();
      setStartedAt(start);
      setNowMs(start);
      setStatus('active');
    }

    if (val.length > typed.length) {
      const addedChar = val[val.length - 1];
      const expectedChar = targetText[val.length - 1] ?? '';
      const matched = expectedChar !== '' && isCharMatch(expectedChar, addedChar, language);

      const nextTotal = totalKeystrokes + 1;
      const nextCorrect = correctKeystrokes + (matched ? 1 : 0);
      setTotalKeystrokes(nextTotal);
      setCorrectKeystrokes(nextCorrect);

      let nextMistyped = mistypedKeys;
      if (!matched && expectedChar) {
        const keyLabel = expectedChar.toLowerCase();
        nextMistyped = { ...mistypedKeys, [keyLabel]: (mistypedKeys[keyLabel] || 0) + 1 };
        setMistypedKeys(nextMistyped);
      }

      soundEngine.playKey(settings.soundEnabled, settings.soundVolume, !matched);
      setTyped(val);

      if (mode !== 'time' && mode !== 'endless' && val.length >= targetText.length) {
        finalizeTest(val, nextCorrect, nextTotal, nextMistyped);
      }
    } else {
      soundEngine.playKey(settings.soundEnabled, settings.soundVolume, false);
      setTyped(val);
    }
  };

  // Live metric computations
  const liveStats = useMemo(() => {
    const elapsedMs = startedAt ? Math.max(300, nowMs - startedAt) : 0;
    let correct = 0;
    let incorrect = 0;
    for (let i = 0; i < typed.length; i++) {
      if (i < targetText.length && isCharMatch(targetText[i], typed[i], language)) correct++;
      else incorrect++;
    }
    const wpm = status === 'idle' ? 0 : calculateWPM(correct, elapsedMs);
    const rawWpm = status === 'idle' ? 0 : calculateRawWPM(typed.length, elapsedMs);
    const accuracy = calculateAccuracy(correctKeystrokes, totalKeystrokes);
    const consistency = calculateConsistency(wpmTimeline);
    const remainingSec =
      mode === 'time' ? Math.max(0, Math.ceil(timeLimit - elapsedMs / 1000)) : Math.round(elapsedMs / 1000);
    const progressPct = Math.min(100, Math.round((typed.length / Math.max(1, targetText.length)) * 100));
    return { wpm, rawWpm, accuracy, consistency, correct, incorrect, remainingSec, progressPct };
  }, [startedAt, nowMs, typed, targetText, language, status, correctKeystrokes, totalKeystrokes, wpmTimeline, mode, timeLimit]);

  const fontSizeClass =
    settings.fontSize === 'sm'
      ? 'text-lg leading-8'
      : settings.fontSize === 'lg'
        ? 'text-2xl leading-10'
        : settings.fontSize === 'xl'
          ? 'text-3xl leading-[3rem]'
          : 'text-xl leading-9';

  return (
    <div className="space-y-6">
      {/* Mode & Option Toolbar */}
      <div className="p-4 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#16181D] flex flex-wrap items-center justify-between gap-4">
        {/* Modes */}
        <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-zinc-100 dark:bg-[#111215]">
          {(['time', 'words', 'quote', 'custom', 'practice', 'endless'] as TypingMode[]).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => {
                setMode(m);
                setIsDailyAttempt(false);
                resetSession(undefined, { mode: m });
              }}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap transition-colors ${
                mode === m
                  ? 'bg-zinc-900 text-white dark:bg-[var(--accent-color)] dark:text-[#111215]'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
              }`}
            >
              {tr(`test_mode_${m}`)}
            </button>
          ))}
        </div>

        {/* Sub-options */}
        <div className="flex flex-wrap items-center gap-2">
          {mode === 'time' &&
            TIME_OPTIONS.map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => {
                  setTimeLimit(sec);
                  resetSession(undefined, { mode: 'time' });
                }}
                className={`px-2.5 py-1.5 rounded-md text-xs font-mono font-semibold ${
                  timeLimit === sec
                    ? 'bg-zinc-900 text-white dark:bg-zinc-800 dark:text-[var(--accent-color)]'
                    : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100'
                }`}
              >
                {sec}s
              </button>
            ))}

          {mode === 'words' &&
            WORD_OPTIONS.map((cnt) => (
              <button
                key={cnt}
                type="button"
                onClick={() => {
                  setWordLimit(cnt);
                  resetSession(undefined, { mode: 'words', wordLimit: cnt });
                }}
                className={`px-2.5 py-1.5 rounded-md text-xs font-mono font-semibold ${
                  wordLimit === cnt
                    ? 'bg-zinc-900 text-white dark:bg-zinc-800 dark:text-[var(--accent-color)]'
                    : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100'
                }`}
              >
                {cnt}
              </button>
            ))}

          <span className="h-4 w-px bg-zinc-200 dark:bg-zinc-800 mx-1" aria-hidden="true" />

          {(['en', 'ru', 'uz'] as Language[]).map((lng) => (
            <button
              key={lng}
              type="button"
              onClick={() => {
                setLanguage(lng);
                resetSession(undefined, { language: lng });
              }}
              className={`px-2.5 py-1.5 rounded-md text-xs font-semibold ${
                language === lng
                  ? 'bg-zinc-900 text-white dark:bg-zinc-800 dark:text-[var(--accent-color)]'
                  : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100'
              }`}
            >
              {lng.toUpperCase()}
            </button>
          ))}

          <span className="h-4 w-px bg-zinc-200 dark:bg-zinc-800 mx-1" aria-hidden="true" />

          {(['easy', 'medium', 'hard'] as Difficulty[]).map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => {
                setDifficulty(d);
                resetSession(undefined, { difficulty: d });
              }}
              className={`px-2.5 py-1.5 rounded-md text-xs font-medium ${
                difficulty === d
                  ? 'bg-zinc-900 text-white dark:bg-zinc-800 dark:text-[var(--accent-color)]'
                  : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100'
              }`}
            >
              {tr(`diff_${d}`)}
            </button>
          ))}
        </div>

        {/* Modifiers */}
        <div className="flex items-center gap-2">
          {(
            [
              ['punctuation', tr('test_punctuation')],
              ['numbers', tr('test_numbers')],
              ['capitals', tr('test_capitals')],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => {
                const nextVal = !settings[key];
                updateSettings({ [key]: nextVal });
                resetSession(undefined, { [key]: nextVal });
              }}
              className={`px-2.5 py-1.5 rounded-md text-xs font-medium border transition-colors ${
                settings[key]
                  ? 'border-[var(--accent-color)] text-zinc-900 dark:text-[var(--accent-color)] bg-zinc-100 dark:bg-[#202329]'
                  : 'border-zinc-200 dark:border-zinc-800 text-zinc-500'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Custom Text Editor when mode === 'custom' and idle */}
      {mode === 'custom' && status === 'idle' && (
        <div className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#16181D] space-y-3">
          <textarea
            value={customDraft}
            onChange={(e) => setCustomDraft(e.target.value)}
            placeholder={tr('test_custom_placeholder')}
            rows={3}
            className="w-full p-3 rounded-lg bg-zinc-50 dark:bg-[#111215] border border-zinc-200 dark:border-zinc-800 text-sm focus:outline-none focus:border-[var(--accent-color)]"
          />
          <button
            type="button"
            onClick={() => resetSession(customDraft.trim() || targetText, { mode: 'custom' })}
            className="px-4 py-2 rounded-lg text-xs font-semibold"
            style={{ backgroundColor: 'var(--accent-color)', color: '#111215' }}
          >
            {tr('test_apply_custom')}
          </button>
        </div>
      )}

      {/* Live Metrics Strip */}
      <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
        {[
          { label: tr('test_wpm'), value: `${liveStats.wpm}` },
          { label: tr('test_raw_wpm'), value: `${liveStats.rawWpm}` },
          { label: tr('test_accuracy'), value: `${liveStats.accuracy}%` },
          { label: tr('test_consistency'), value: `${liveStats.consistency}%` },
          { label: tr('test_time_left'), value: `${liveStats.remainingSec}s` },
          { label: tr('test_progress'), value: `${liveStats.progressPct}%` },
        ].map((m) => (
          <div
            key={m.label}
            className="p-3.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#16181D]"
          >
            <div className="text-xs text-zinc-500 dark:text-zinc-400">{m.label}</div>
            <div className="mt-1 text-2xl font-mono font-bold tabular-nums">{m.value}</div>
          </div>
        ))}
      </div>

      {/* Main Typing Stage OR Results Screen */}
      {status !== 'finished' ? (
        <div
          data-testid="typing-stage"
          onClick={() => hiddenInputRef.current?.focus()}
          className="relative p-6 lg:p-10 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#16181D] cursor-text select-none"
        >
          <input
            ref={hiddenInputRef}
            type="text"
            value={typed}
            onChange={handleInputChange}
            aria-label="Typing test input"
            autoFocus
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            className="opacity-0 absolute top-4 left-4 w-4 h-4 pointer-events-none"
          />

          <div className="mb-4 flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
            <span>{status === 'idle' ? tr('test_click_focus') : `${liveStats.correct} / ${liveStats.incorrect}`}</span>
            <div className="flex items-center gap-2">
              {mode === 'endless' && status === 'active' && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    finalizeTest(typed, correctKeystrokes, totalKeystrokes, mistypedKeys);
                  }}
                  className="px-3 py-1 rounded-md text-xs font-semibold"
                  style={{ backgroundColor: 'var(--accent-color)', color: '#111215' }}
                >
                  Finish Run
                </button>
              )}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  resetSession();
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{tr('test_restart')}</span>
              </button>
            </div>
          </div>

          <div
            data-testid="typing-prompt"
            className={`${fontSizeClass} break-words tracking-normal`}
            style={{ fontFamily: settings.fontFamily }}
          >
            {targetText.split('').map((ch, idx) => {
              const isTyped = idx < typed.length;
              const isCurrent = idx === typed.length;
              const isCorrect = isTyped && isCharMatch(ch, typed[idx], language);

              let cls = 'text-zinc-400 dark:text-zinc-500';
              if (isTyped) {
                cls = isCorrect
                  ? 'text-zinc-900 dark:text-zinc-100'
                  : 'text-red-500 bg-red-500/15 rounded-xs';
              }

              const caretClass = isCurrent
                ? settings.caretStyle === 'block'
                  ? 'bg-[#C8F542] text-[#111215] rounded-xs'
                  : settings.caretStyle === 'underline'
                    ? 'border-b-2 border-[#C8F542] text-zinc-900 dark:text-zinc-100'
                    : 'border-l-2 border-[#C8F542] text-zinc-900 dark:text-zinc-100'
                : '';

              return (
                <span key={idx} className={`${cls} ${caretClass}`}>
                  {ch}
                </span>
              );
            })}
          </div>
        </div>
      ) : (
        completedData && (
          <div className="p-6 lg:p-8 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#16181D] space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-display font-bold flex items-center gap-2">
                  <span>{tr('test_results_title')}</span>
                  {completedData.isNewRecord && (
                    <span className="inline-flex items-center gap-1 text-sm font-semibold" style={{ color: 'var(--accent-color)' }}>
                      <Sparkles className="w-4 h-4" />
                      {tr('test_new_record')}
                    </span>
                  )}
                </h2>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 tabular-nums">
                  {completedData.result.language.toUpperCase()} · {completedData.result.mode} · +{completedData.result.xpEarned} XP
                </p>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => resetSession(targetText)}
                  className="px-4 py-2 rounded-lg text-sm font-medium border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                >
                  {tr('test_restart')}
                </button>
                <button
                  type="button"
                  onClick={() => resetSession()}
                  className="px-4 py-2 rounded-lg text-sm font-semibold"
                  style={{ backgroundColor: 'var(--accent-color)', color: '#111215' }}
                >
                  {tr('test_new_text')}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="p-4 rounded-xl bg-zinc-50 dark:bg-[#111215] border border-zinc-200 dark:border-zinc-800">
                <div className="text-xs text-zinc-500">{tr('test_wpm')}</div>
                <div className="mt-1 text-3xl font-mono font-bold tabular-nums" style={{ color: 'var(--accent-color)' }}>
                  {completedData.result.wpm}
                </div>
              </div>
              <div className="p-4 rounded-xl bg-zinc-50 dark:bg-[#111215] border border-zinc-200 dark:border-zinc-800">
                <div className="text-xs text-zinc-500">{tr('test_accuracy')}</div>
                <div className="mt-1 text-3xl font-mono font-bold tabular-nums">{completedData.result.accuracy}%</div>
              </div>
              <div className="p-4 rounded-xl bg-zinc-50 dark:bg-[#111215] border border-zinc-200 dark:border-zinc-800">
                <div className="text-xs text-zinc-500">{tr('test_raw_wpm')}</div>
                <div className="mt-1 text-3xl font-mono font-bold tabular-nums">{completedData.result.rawWpm}</div>
              </div>
              <div className="p-4 rounded-xl bg-zinc-50 dark:bg-[#111215] border border-zinc-200 dark:border-zinc-800">
                <div className="text-xs text-zinc-500">{tr('test_consistency')}</div>
                <div className="mt-1 text-3xl font-mono font-bold tabular-nums">{completedData.result.consistency}%</div>
              </div>
            </div>

            <div className="text-xs text-zinc-500 dark:text-zinc-400 flex flex-wrap gap-6 tabular-nums">
              <span>{tr('test_correct')}: <strong className="text-zinc-900 dark:text-zinc-100">{completedData.result.correctChars}</strong></span>
              <span>{tr('test_incorrect')}: <strong className="text-red-500">{completedData.result.incorrectChars}</strong></span>
              <span>{tr('test_extra')}: <strong>{completedData.result.extraChars}</strong></span>
              <span>{tr('test_missed')}: <strong>{completedData.result.missedChars}</strong></span>
            </div>

            {wpmTimeline.length > 1 && (
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={wpmTimeline.map((val, i) => ({ sec: `${i + 1}s`, wpm: val }))}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#27272a" opacity={0.35} />
                    <XAxis dataKey="sec" stroke="#71717a" fontSize={12} />
                    <YAxis stroke="#71717a" fontSize={12} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#191B20',
                        border: '1px solid #27272a',
                        borderRadius: '8px',
                        color: '#f4f4f5',
                      }}
                    />
                    <Line type="monotone" dataKey="wpm" stroke="#C8F542" strokeWidth={2.5} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}

            {completedData.newAchievements.length > 0 && (
              <div className="p-4 rounded-xl border border-emerald-500/40 bg-emerald-500/10 flex items-center gap-3 text-sm">
                <Award className="w-5 h-5 text-emerald-400 shrink-0" />
                <span>
                  {tr('ach_unlocked')}:{' '}
                  {completedData.newAchievements
                    .map((id) => {
                      const def = ACHIEVEMENTS.find((a) => a.id === id);
                      return def ? tr(def.titleKey) : id;
                    })
                    .join(' · ')}
                </span>
              </div>
            )}
          </div>
        )
      )}
    </div>
  );
};
