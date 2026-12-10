import React, { useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, CheckCircle2, Lock, RotateCcw, Star } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { FINGER_MAP, KEYBOARD_ROWS, LESSONS, LESSON_LEVEL_ORDER } from '../data/datasets';
import { calculateAccuracy, calculateWPM, isCharMatch } from '../engine/typingMath';
import { soundEngine } from '../engine/sound';
import type { Language, LessonDef, LessonLevel } from '../types/typeverse';

export const LearningCenterView: React.FC = () => {
  const { language, setLanguage, lessonProgress, recordLessonAttempt, settings, isAdmin, tr } = useApp();

  const [selectedLevel, setSelectedLevel] = useState<LessonLevel>('beginner');
  const [activeLesson, setActiveLesson] = useState<LessonDef | null>(null);
  const [typed, setTyped] = useState('');
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [correctKeys, setCorrectKeys] = useState(0);
  const [totalKeys, setTotalKeys] = useState(0);
  const [lastMistakeKey, setLastMistakeKey] = useState<string | null>(null);
  const [lessonResult, setLessonResult] = useState<{
    wpm: number;
    accuracy: number;
    passed: boolean;
    stars: number;
  } | null>(null);

  const inputRef = useRef<HTMLInputElement | null>(null);

  const langLessons = useMemo(
    () => LESSONS.filter((l) => l.language === language).sort((a, b) => a.order - b.order),
    [language],
  );

  const isUnlocked = (lesson: LessonDef): boolean => {
    if (isAdmin || lesson.order === 1) return true;
    const prev = langLessons.find((l) => l.order === lesson.order - 1);
    return prev ? Boolean(lessonProgress[prev.id]?.completed) : true;
  };

  const startLesson = (lesson: LessonDef) => {
    setActiveLesson(lesson);
    setTyped('');
    setStartedAt(null);
    setCorrectKeys(0);
    setTotalKeys(0);
    setLastMistakeKey(null);
    setLessonResult(null);
    setTimeout(() => inputRef.current?.focus(), 20);
  };

  const handleLessonInput = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!activeLesson || lessonResult) return;
    const val = e.target.value;
    const start = startedAt ?? Date.now();
    if (!startedAt && val.length > 0) setStartedAt(start);

    if (val.length > typed.length) {
      const added = val[val.length - 1];
      const expected = activeLesson.text[val.length - 1] ?? '';
      const matched = expected !== '' && isCharMatch(expected, added, activeLesson.language);
      const nextCorrect = correctKeys + (matched ? 1 : 0);
      const nextTotal = totalKeys + 1;
      setCorrectKeys(nextCorrect);
      setTotalKeys(nextTotal);

      if (!matched) {
        setLastMistakeKey(expected.toLowerCase());
        setTimeout(() => setLastMistakeKey(null), 260);
      }
      soundEngine.playKey(settings.soundEnabled, settings.soundVolume, !matched);
      setTyped(val);

      if (val.length >= activeLesson.text.length) {
        const elapsedMs = Math.max(1000, Date.now() - start);
        let matchCount = 0;
        for (let i = 0; i < activeLesson.text.length; i++) {
          if (isCharMatch(activeLesson.text[i], val[i] ?? '', activeLesson.language)) matchCount++;
        }
        const wpm = calculateWPM(matchCount, elapsedMs);
        const accuracy = calculateAccuracy(nextCorrect, nextTotal);
        const passed = wpm >= activeLesson.minWpm && accuracy >= activeLesson.minAccuracy;
        const stars = !passed ? 0 : accuracy >= 98 && wpm >= activeLesson.minWpm + 15 ? 3 : accuracy >= 95 ? 2 : 1;

        if (passed) soundEngine.playSuccess(settings.soundEnabled, settings.soundVolume);

        await recordLessonAttempt({
          lessonId: activeLesson.id,
          language: activeLesson.language,
          level: activeLesson.level,
          wpm,
          accuracy,
          passed,
          stars,
          durationSeconds: Math.max(1, Math.round(elapsedMs / 1000)),
        });
        setLessonResult({ wpm, accuracy, passed, stars });
      }
    } else {
      setTyped(val);
    }
  };

  if (activeLesson) {
    const nextChar = activeLesson.text[typed.length] ?? '';
    const nextKeyNorm = nextChar.toLowerCase();
    const fingerHint = FINGER_MAP[nextKeyNorm] || (nextChar === ' ' ? 'Thumb' : 'Shift + Finger');
    const completionPct = Math.round((typed.length / activeLesson.text.length) * 100);
    const nextLesson = langLessons.find((l) => l.order === activeLesson.order + 1);

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => setActiveLesson(null)}
            className="inline-flex items-center gap-2 text-sm text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{tr('learn_back_list')}</span>
          </button>
          <div className="text-xs font-mono text-zinc-500 tabular-nums">
            Target: {activeLesson.minWpm} WPM · {activeLesson.minAccuracy}% Acc · {completionPct}%
          </div>
        </div>

        <div className="p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#16181D] space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="text-xs text-zinc-500 dark:text-zinc-400">
                #{activeLesson.order} · {tr(`learn_${activeLesson.level}`)} · {activeLesson.language.toUpperCase()}
              </div>
              <h1 className="text-xl font-display font-bold mt-1">{activeLesson.title}</h1>
              <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-1">{activeLesson.description}</p>
            </div>
            <div className="p-3 rounded-xl bg-zinc-50 dark:bg-[#111215] border border-zinc-200 dark:border-zinc-800 text-xs max-w-xs">
              <div className="font-semibold mb-1">{tr('learn_finger_guide')}</div>
              <div className="text-zinc-500 dark:text-zinc-400">{activeLesson.fingerGuide}</div>
            </div>
          </div>

          <div className="h-2 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
            <div
              className="h-full transition-all"
              style={{ width: `${completionPct}%`, backgroundColor: 'var(--accent-color)' }}
            />
          </div>

          {!lessonResult ? (
            <div
              onClick={() => inputRef.current?.focus()}
              className="p-6 rounded-xl bg-zinc-50 dark:bg-[#111215] border border-zinc-200 dark:border-zinc-800 cursor-text select-none"
            >
              <input
                ref={inputRef}
                type="text"
                value={typed}
                onChange={handleLessonInput}
                aria-label="Lesson typing input"
                autoFocus
                className="sr-only"
              />
              <div className="text-xl leading-9 font-mono break-words">
                {activeLesson.text.split('').map((ch, idx) => {
                  const isTyped = idx < typed.length;
                  const isCurrent = idx === typed.length;
                  const ok = isTyped && isCharMatch(ch, typed[idx], activeLesson.language);
                  return (
                    <span
                      key={idx}
                      className={`${
                        isTyped
                          ? ok
                            ? 'text-zinc-900 dark:text-zinc-100'
                            : 'text-red-500 bg-red-500/15'
                          : 'text-zinc-400 dark:text-zinc-500'
                      } ${isCurrent ? 'border-b-2 border-[#C8F542] text-zinc-900 dark:text-white' : ''}`}
                    >
                      {ch}
                    </span>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="p-6 rounded-xl bg-zinc-50 dark:bg-[#111215] border border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="text-lg font-display font-bold">
                  {lessonResult.passed ? tr('learn_complete') : tr('learn_try_again')}
                </div>
                <div className="text-sm text-zinc-500 mt-1 tabular-nums">
                  {lessonResult.wpm} WPM · {lessonResult.accuracy}% Accuracy · {lessonResult.stars} / 3 Stars
                </div>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => startLesson(activeLesson)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium border border-zinc-300 dark:border-zinc-700"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{tr('test_restart')}</span>
                </button>
                {lessonResult.passed && nextLesson && (
                  <button
                    type="button"
                    onClick={() => startLesson(nextLesson)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold"
                    style={{ backgroundColor: 'var(--accent-color)', color: '#111215' }}
                  >
                    <span>{tr('learn_next_lesson')}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Animated Visual Keyboard with Finger Guidance */}
          <div className="pt-2">
            <div className="flex items-center justify-between text-xs text-zinc-500 mb-3">
              <span>Next key: <strong className="font-mono text-zinc-900 dark:text-zinc-100">{nextChar === ' ' ? 'SPACE' : nextChar || '-'}</strong></span>
              <span>Finger: <strong style={{ color: 'var(--accent-color)' }}>{fingerHint}</strong></span>
            </div>
            <div className="space-y-1.5 select-none overflow-x-auto pb-1">
              {KEYBOARD_ROWS[activeLesson.language].map((row, rIdx) => (
                <div key={rIdx} className="flex justify-center gap-1.5 min-w-[540px]">
                  {row.map((keyLabel) => {
                    const isTarget = nextKeyNorm === keyLabel;
                    const isMistake = lastMistakeKey === keyLabel;
                    return (
                      <div
                        key={keyLabel}
                        className={`h-10 min-w-[38px] px-2 rounded-md border flex items-center justify-center font-mono text-xs font-semibold transition-transform ${
                          isMistake
                            ? 'bg-red-500/25 border-red-500 text-red-400 scale-95'
                            : isTarget
                              ? 'border-transparent scale-105 shadow-sm'
                              : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#111215] text-zinc-600 dark:text-zinc-400'
                        }`}
                        style={
                          isTarget && !isMistake
                            ? { backgroundColor: 'var(--accent-color)', color: '#111215' }
                            : undefined
                        }
                      >
                        {keyLabel.toUpperCase()}
                      </div>
                    );
                  })}
                </div>
              ))}
              <div className="flex justify-center mt-1.5 min-w-[540px]">
                <div
                  className={`h-9 w-64 rounded-md border flex items-center justify-center font-mono text-xs font-semibold ${
                    nextChar === ' '
                      ? 'border-transparent'
                      : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#111215] text-zinc-500'
                  }`}
                  style={
                    nextChar === ' '
                      ? { backgroundColor: 'var(--accent-color)', color: '#111215' }
                      : undefined
                  }
                >
                  SPACE (Thumb)
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Curriculum Overview
  const filteredLessons = langLessons.filter((l) => l.level === selectedLevel);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-display font-bold">{tr('learn_title')}</h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">{tr('learn_subtitle')}</p>
        </div>
        <div className="flex items-center gap-1 p-1 rounded-lg bg-zinc-100 dark:bg-[#191B20] border border-zinc-200 dark:border-zinc-800">
          {(['en', 'ru', 'uz'] as Language[]).map((lng) => (
            <button
              key={lng}
              type="button"
              onClick={() => setLanguage(lng)}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold ${
                language === lng
                  ? 'bg-zinc-900 text-white dark:bg-[var(--accent-color)] dark:text-[#111215]'
                  : 'text-zinc-500'
              }`}
            >
              {lng.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      {/* Level Tabs */}
      <div className="flex flex-wrap gap-2">
        {LESSON_LEVEL_ORDER.map((lvl) => (
          <button
            key={lvl}
            type="button"
            onClick={() => setSelectedLevel(lvl)}
            className={`px-4 py-2 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap ${
              selectedLevel === lvl
                ? 'border-transparent bg-zinc-900 text-white dark:bg-[var(--accent-color)] dark:text-[#111215]'
                : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#16181D] text-zinc-600 dark:text-zinc-400'
            }`}
          >
            {tr(`learn_${lvl}`)}
          </button>
        ))}
      </div>

      {/* Lesson Cards */}
      <div className="grid md:grid-cols-3 gap-5">
        {filteredLessons.map((lesson) => {
          const prog = lessonProgress[lesson.id];
          const unlocked = isUnlocked(lesson);
          return (
            <div
              key={lesson.id}
              className={`p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#16181D] flex flex-col justify-between gap-4 ${
                !unlocked ? 'opacity-65' : ''
              }`}
            >
              <div>
                <div className="flex items-center justify-between text-xs text-zinc-500">
                  <span className="tabular-nums">Lesson #{lesson.order} · {lesson.minWpm} WPM</span>
                  {prog?.completed ? (
                    <span className="inline-flex items-center gap-1 text-emerald-500 font-semibold">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {prog.bestWpm} WPM
                    </span>
                  ) : !unlocked ? (
                    <Lock className="w-3.5 h-3.5" />
                  ) : null}
                </div>
                <h3 className="text-lg font-display font-semibold mt-2">{lesson.title}</h3>
                <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">{lesson.description}</p>
                <div className="mt-3 text-xs text-zinc-500 font-mono">
                  {tr('learn_target_keys')}: {lesson.targetKeys.join(' ')}
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-zinc-200 dark:border-zinc-800">
                <div className="flex items-center gap-1">
                  {[1, 2, 3].map((s) => (
                    <Star
                      key={s}
                      className={`w-4 h-4 ${
                        (prog?.stars ?? 0) >= s ? 'text-amber-400 fill-amber-400' : 'text-zinc-400 dark:text-zinc-700'
                      }`}
                    />
                  ))}
                </div>
                <button
                  type="button"
                  disabled={!unlocked}
                  onClick={() => startLesson(lesson)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold disabled:opacity-50"
                  style={
                    unlocked
                      ? { backgroundColor: 'var(--accent-color)', color: '#111215' }
                      : { backgroundColor: '#27272a', color: '#a1a1aa' }
                  }
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>{unlocked ? tr('learn_start_lesson') : tr('learn_locked')}</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
