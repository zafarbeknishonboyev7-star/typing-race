import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Calendar, CheckCircle2, Play, Trophy, Users, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { generateTypingText } from '../data/datasets';
import {
  calculateAccuracy,
  calculateRawWPM,
  calculateWPM,
  isCharMatch,
} from '../engine/typingMath';
import { soundEngine } from '../engine/sound';
import type { Tournament } from '../types/typeverse';

export const TournamentsView: React.FC = () => {
  const {
    profile,
    settings,
    tournaments,
    joinTournament,
    submitTournamentScore,
    recordTypingTest,
    tr,
  } = useApp();

  const [selectedId, setSelectedId] = useState<string>(tournaments[0]?.id ?? '');
  const [activeTourney, setActiveTourney] = useState<Tournament | null>(null);
  const [passage, setPassage] = useState('');
  const [typed, setTyped] = useState('');
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [mistakes, setMistakes] = useState(0);
  const [totalKeys, setTotalKeys] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const selected = useMemo(
    () => tournaments.find((item) => item.id === selectedId) ?? tournaments[0] ?? null,
    [tournaments, selectedId],
  );

  const startOfficialRun = (tourney: Tournament) => {
    const text = generateTypingText({
      language: tourney.language,
      mode: 'words',
      wordCount: 30,
      difficulty: tourney.difficulty,
      punctuation: tourney.difficulty !== 'easy',
      capitals: tourney.difficulty === 'hard',
    });
    setActiveTourney(tourney);
    setPassage(text);
    setTyped('');
    setStartedAt(null);
    setMistakes(0);
    setTotalKeys(0);
  };

  useEffect(() => {
    if (activeTourney) {
      setTimeout(() => inputRef.current?.focus(), 60);
    }
  }, [activeTourney]);

  const handleRunInput = async (nextVal: string) => {
    if (!activeTourney) return;
    if (startedAt === null && nextVal.length > 0) {
      setStartedAt(Date.now());
    }
    if (nextVal.length > typed.length) {
      const idx = nextVal.length - 1;
      const char = nextVal[idx];
      const expected = passage[idx];
      setTotalKeys((k) => k + 1);
      const ok = Boolean(expected && isCharMatch(expected, char, activeTourney.language));
      soundEngine.playKey(settings.soundEnabled, settings.soundVolume, !ok);
      if (!ok) setMistakes((m) => m + 1);
    }
    setTyped(nextVal);

    if (nextVal.length >= passage.length) {
      const elapsedMs = Math.max(1000, Date.now() - (startedAt ?? Date.now()));
      let correct = 0;
      for (let i = 0; i < passage.length; i++) {
        if (isCharMatch(passage[i], nextVal[i] ?? '', activeTourney.language)) correct++;
      }
      const wpm = calculateWPM(correct, elapsedMs);
      const rawWpm = calculateRawWPM(nextVal.length, elapsedMs);
      const accuracy = calculateAccuracy(Math.max(1, totalKeys - mistakes), Math.max(1, totalKeys));
      await submitTournamentScore(activeTourney.id, wpm, accuracy);
      await recordTypingTest({
        mode: 'words',
        subMode: `tournament:${activeTourney.id}`,
        language: activeTourney.language,
        difficulty: activeTourney.difficulty,
        wpm,
        rawWpm,
        accuracy,
        consistency: 92,
        correctChars: correct,
        incorrectChars: mistakes,
        extraChars: 0,
        missedChars: 0,
        durationSeconds: Math.round(elapsedMs / 1000),
      });
      setActiveTourney(null);
    }
  };

  const sortedStandings = useMemo(() => {
    if (!selected?.participants) return [];
    return [...selected.participants].sort((a, b) => b.score - a.score || b.bestWpm - a.bestWpm);
  }, [selected]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl lg:text-3xl font-display font-bold tracking-tight">{tr('tourney_title')}</h1>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">{tr('tourney_subtitle')}</p>
      </div>

      {/* Tournament Cards */}
      <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
        {tournaments.map((tourney) => {
          const isJoined = Boolean(tourney.participants?.some((p) => p.uid === profile.uid));
          const isSelected = selected?.id === tourney.id;
          return (
            <div
              key={tourney.id}
              onClick={() => setSelectedId(tourney.id)}
              className={`cursor-pointer rounded-2xl border p-5 transition-colors ${
                isSelected
                  ? 'border-[var(--accent-color)] bg-white dark:bg-[#16181D]'
                  : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#16181D] hover:border-zinc-300 dark:hover:border-zinc-700'
              }`}
            >
              <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400 mb-2">
                <span className="uppercase tracking-wider font-semibold">
                  {tourney.language.toUpperCase()} · {tourney.difficulty} · {tourney.status}
                </span>
                <span className="tabular-nums flex items-center gap-1">
                  <Users className="w-3.5 h-3.5" />
                  {tourney.participantCount}/{tourney.maxParticipants}
                </span>
              </div>
              <h2 className="font-display font-bold text-lg">{tourney.title}</h2>
              <p className="mt-1.5 text-sm text-zinc-600 dark:text-zinc-400 line-clamp-2">{tourney.description}</p>
              <div className="mt-4 flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                <Calendar className="w-3.5 h-3.5" />
                <span className="tabular-nums">{tourney.startTime}</span>
              </div>

              <div className="mt-4 pt-4 border-t border-zinc-200 dark:border-zinc-800 flex items-center gap-2">
                {!isJoined ? (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      joinTournament(tourney.id);
                    }}
                    className="flex-1 px-4 py-2 rounded-lg text-xs font-semibold transition-opacity hover:opacity-90"
                    style={{ backgroundColor: 'var(--accent-color)', color: '#111215' }}
                  >
                    {tr('tourney_register')}
                  </button>
                ) : (
                  <>
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-500 px-2">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {tr('tourney_registered')}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        startOfficialRun(tourney);
                      }}
                      className="ml-auto inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold"
                      style={{ backgroundColor: 'var(--accent-color)', color: '#111215' }}
                    >
                      <Play className="w-3.5 h-3.5" />
                      {tr('tourney_play_round')}
                    </button>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Inline Official Qualifier Run Modal */}
      {activeTourney && (
        <div className="rounded-2xl border border-[var(--accent-color)] bg-white dark:bg-[#16181D] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                {activeTourney.language.toUpperCase()} · {activeTourney.difficulty}
              </p>
              <h3 className="font-display font-bold text-lg">{activeTourney.title}</h3>
            </div>
            <button
              type="button"
              onClick={() => setActiveTourney(null)}
              className="p-2 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div
            onClick={() => inputRef.current?.focus()}
            className="p-5 rounded-xl bg-zinc-50 dark:bg-[#111215] border border-zinc-200 dark:border-zinc-800 font-mono text-lg leading-relaxed select-none cursor-text"
          >
            {passage.split('').map((ch, idx) => {
              const isDone = idx < typed.length;
              const isCurrent = idx === typed.length;
              const isCorrect = isDone && isCharMatch(ch, typed[idx], activeTourney.language);
              return (
                <span
                  key={idx}
                  className={
                    isCurrent
                      ? 'underline decoration-2 decoration-[var(--accent-color)] text-zinc-900 dark:text-white'
                      : isDone
                        ? isCorrect
                          ? 'text-emerald-500'
                          : 'text-rose-500 bg-rose-500/15 rounded-xs'
                        : 'text-zinc-400 dark:text-zinc-500'
                  }
                >
                  {ch}
                </span>
              );
            })}
          </div>

          <input
            ref={inputRef}
            type="text"
            value={typed}
            onChange={(e) => handleRunInput(e.target.value)}
            className="w-full px-4 py-2.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent text-sm font-mono focus:outline-none focus:border-[var(--accent-color)]"
            placeholder={tr('test_click_focus')}
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
          />
        </div>
      )}

      {/* Standings Table */}
      {selected && (
        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#16181D] overflow-hidden">
          <div className="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Trophy className="w-4 h-4 text-amber-400" />
              <h3 className="font-display font-semibold">{selected.title} — {tr('tourney_standings')}</h3>
            </div>
            <span className="text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
              {sortedStandings.length} {tr('tourney_participants')}
            </span>
          </div>
          {sortedStandings.length === 0 ? (
            <div className="p-8 text-center text-sm text-zinc-500 dark:text-zinc-400">
              No scores submitted yet. Register and complete a qualifier run.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-xs uppercase text-zinc-500 dark:text-zinc-400 border-b border-zinc-200 dark:border-zinc-800">
                  <tr>
                    <th className="px-6 py-3">{tr('lb_rank')}</th>
                    <th className="px-6 py-3">{tr('lb_player')}</th>
                    <th className="px-6 py-3 text-right">Best WPM</th>
                    <th className="px-6 py-3 text-right">{tr('test_accuracy')}</th>
                    <th className="px-6 py-3 text-right">{tr('game_score')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800/80 tabular-nums">
                  {sortedStandings.map((row, idx) => (
                    <tr
                      key={row.uid}
                      className={row.uid === profile.uid ? 'bg-[var(--accent-color)]/10 font-medium' : ''}
                    >
                      <td className="px-6 py-3.5">#{idx + 1}</td>
                      <td className="px-6 py-3.5">{row.username}</td>
                      <td className="px-6 py-3.5 text-right">{row.bestWpm}</td>
                      <td className="px-6 py-3.5 text-right">{row.bestAccuracy}%</td>
                      <td className="px-6 py-3.5 text-right font-semibold">{row.score}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
