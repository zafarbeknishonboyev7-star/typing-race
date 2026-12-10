import React, { useEffect, useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Brain, RefreshCw } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { KEYBOARD_ROWS } from '../data/datasets';
import { generateRuleBasedCoachAdvice, type CoachAnalysis } from '../engine/typingMath';
import type { Difficulty, Language } from '../types/typeverse';

export const StatisticsView: React.FC = () => {
  const { language, typingResults, raceHistory, tr } = useApp();

  const [coachSource, setCoachSource] = useState<'gemini' | 'rule-engine'>('rule-engine');
  const [coachAnalysis, setCoachAnalysis] = useState<CoachAnalysis>(() =>
    generateRuleBasedCoachAdvice(typingResults, raceHistory, language),
  );
  const [loadingCoach, setLoadingCoach] = useState(false);

  const fetchCoachAdvice = async () => {
    setLoadingCoach(true);
    try {
      const res = await fetch('/api/coach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          language,
          results: typingResults.slice(0, 25),
          races: raceHistory.slice(0, 20),
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { source: 'gemini' | 'rule-engine'; analysis: CoachAnalysis };
        setCoachSource(data.source);
        setCoachAnalysis(data.analysis);
      } else {
        setCoachAnalysis(generateRuleBasedCoachAdvice(typingResults, raceHistory, language));
      }
    } catch {
      setCoachAnalysis(generateRuleBasedCoachAdvice(typingResults, raceHistory, language));
    } finally {
      setLoadingCoach(false);
    }
  };

  useEffect(() => {
    setCoachAnalysis(generateRuleBasedCoachAdvice(typingResults, raceHistory, language));
  }, [typingResults, raceHistory, language]);

  const historySeries = useMemo(() => {
    return [...typingResults]
      .slice(0, 20)
      .reverse()
      .map((r, i) => ({
        idx: `#${i + 1}`,
        wpm: r.wpm,
        rawWpm: r.rawWpm,
        accuracy: r.accuracy,
      }));
  }, [typingResults]);

  const languageBreakdown = useMemo(() => {
    const langs: Language[] = ['en', 'ru', 'uz'];
    return langs.map((lang) => {
      const list = typingResults.filter((r) => r.language === lang);
      const avgWpm = list.length ? Math.round(list.reduce((s, r) => s + r.wpm, 0) / list.length) : 0;
      const avgAcc = list.length
        ? Math.round((list.reduce((s, r) => s + r.accuracy, 0) / list.length) * 10) / 10
        : 0;
      return { lang: lang.toUpperCase(), tests: list.length, avgWpm, avgAcc };
    });
  }, [typingResults]);

  const difficultyBreakdown = useMemo(() => {
    const diffs: Difficulty[] = ['easy', 'medium', 'hard'];
    return diffs.map((diff) => {
      const list = typingResults.filter((r) => r.difficulty === diff);
      return {
        difficulty: tr(`diff_${diff}`),
        tests: list.length,
        avgWpm: list.length ? Math.round(list.reduce((s, r) => s + r.wpm, 0) / list.length) : 0,
      };
    });
  }, [typingResults, tr]);

  const keyErrorMap = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const r of typingResults) {
      if (r.mistypedKeys) {
        for (const [k, v] of Object.entries(r.mistypedKeys)) {
          const norm = k.toLowerCase();
          counts[norm] = (counts[norm] || 0) + v;
        }
      }
    }
    return counts;
  }, [typingResults]);

  const maxKeyErrors = useMemo(() => {
    const vals = Object.values(keyErrorMap);
    return vals.length ? Math.max(...vals) : 1;
  }, [keyErrorMap]);

  const topWeakKeys = useMemo(
    () =>
      Object.entries(keyErrorMap)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 8),
    [keyErrorMap],
  );

  const rows = KEYBOARD_ROWS[language];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl lg:text-3xl font-display font-bold tracking-tight">{tr('stats_title')}</h1>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">{tr('stats_subtitle')}</p>
      </div>

      {/* AI Typing Coach Card */}
      <section className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#16181D] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div
              className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0"
              style={{ backgroundColor: 'var(--accent-color)', color: '#111215' }}
            >
              <Brain className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display font-bold text-lg">{tr('stats_ai_coach')}</h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                {coachSource === 'gemini' ? 'Gemini Coaching Engine' : 'Diagnostic Typing Engine'} · {language.toUpperCase()}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={loadingCoach}
            onClick={fetchCoachAdvice}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingCoach ? 'animate-spin' : ''}`} />
            {tr('stats_ask_coach')}
          </button>
        </div>

        <p className="text-sm leading-relaxed text-zinc-700 dark:text-zinc-200 font-medium">
          {coachAnalysis.summary}
        </p>

        <div className="grid md:grid-cols-3 gap-4 pt-2">
          <div className="p-4 rounded-xl bg-zinc-50 dark:bg-[#111215] border border-zinc-200 dark:border-zinc-800">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-emerald-500 mb-2">Strengths</h3>
            <ul className="space-y-1.5 text-xs text-zinc-600 dark:text-zinc-300">
              {coachAnalysis.strengths.length > 0 ? (
                coachAnalysis.strengths.map((item, i) => <li key={i}>• {item}</li>)
              ) : (
                <li>• Steady baseline forming across sessions.</li>
              )}
            </ul>
          </div>
          <div className="p-4 rounded-xl bg-zinc-50 dark:bg-[#111215] border border-zinc-200 dark:border-zinc-800">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-amber-500 mb-2">Focus Areas</h3>
            <ul className="space-y-1.5 text-xs text-zinc-600 dark:text-zinc-300">
              {coachAnalysis.weaknesses.length > 0 ? (
                coachAnalysis.weaknesses.map((item, i) => <li key={i}>• {item}</li>)
              ) : (
                <li>• No major bottleneck detected yet.</li>
              )}
            </ul>
          </div>
          <div className="p-4 rounded-xl bg-zinc-50 dark:bg-[#111215] border border-zinc-200 dark:border-zinc-800">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-sky-400 mb-2">Recommended Drills</h3>
            <ul className="space-y-1.5 text-xs text-zinc-600 dark:text-zinc-300">
              {coachAnalysis.recommendations.map((item, i) => (
                <li key={i}>• {item}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* WPM & Accuracy History Chart */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#16181D] p-6">
          <h2 className="font-display font-semibold text-base mb-4">WPM & Accuracy Trend</h2>
          <div className="h-64 w-full">
            {historySeries.length === 0 ? (
              <div className="h-full flex items-center justify-center text-sm text-zinc-500 dark:text-zinc-400">
                Complete typing tests to plot your velocity curve.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={historySeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(113,113,122,0.2)" />
                  <XAxis dataKey="idx" stroke="#71717A" fontSize={12} />
                  <YAxis stroke="#71717A" fontSize={12} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#18181B',
                      borderColor: '#27272A',
                      borderRadius: '8px',
                      color: '#F4F4F5',
                    }}
                  />
                  <Area type="monotone" dataKey="wpm" stroke="#C8F542" fill="#C8F542" fillOpacity={0.2} name="WPM" />
                  <Area type="monotone" dataKey="accuracy" stroke="#38BDF8" fill="#38BDF8" fillOpacity={0.12} name="Accuracy %" />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Language & Difficulty Breakdown */}
        <div className="lg:col-span-4 space-y-4">
          <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#16181D] p-5">
            <h2 className="font-display font-semibold text-sm mb-3">{tr('stats_lang_breakdown')}</h2>
            <div className="space-y-2.5 text-sm tabular-nums">
              {languageBreakdown.map((item) => (
                <div key={item.lang} className="flex items-center justify-between">
                  <span className="font-semibold">{item.lang}</span>
                  <span className="text-zinc-500 dark:text-zinc-400 text-xs">{item.tests} tests</span>
                  <span className="font-semibold">{item.avgWpm} WPM · {item.avgAcc}%</span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#16181D] p-5">
            <h2 className="font-display font-semibold text-sm mb-3">{tr('stats_diff_breakdown')}</h2>
            <div className="h-36 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={difficultyBreakdown}>
                  <XAxis dataKey="difficulty" stroke="#71717A" fontSize={11} />
                  <YAxis stroke="#71717A" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#18181B',
                      borderColor: '#27272A',
                      borderRadius: '8px',
                      color: '#F4F4F5',
                    }}
                  />
                  <Bar dataKey="avgWpm" fill="#C8F542" radius={[4, 4, 0, 0]} name="Avg WPM" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>

      {/* Visual Keyboard Error Heatmap */}
      <section className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#16181D] p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display font-semibold text-base">
            {tr('stats_heatmap')} ({language.toUpperCase()})
          </h2>
          <span className="text-xs text-zinc-500 dark:text-zinc-400">
            Green: clean accuracy · Amber/Rose: frequent mistypes
          </span>
        </div>

        <div className="space-y-2 max-w-3xl mx-auto">
          {rows.map((row, rIdx) => (
            <div key={rIdx} className="flex justify-center gap-1.5" style={{ paddingLeft: `${rIdx * 14}px` }}>
              {row.map((keyLabel) => {
                const errs = keyErrorMap[keyLabel.toLowerCase()] ?? 0;
                const intensity = errs / maxKeyErrors;
                const bgClass =
                  errs === 0
                    ? 'bg-zinc-100 dark:bg-zinc-800/80 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-700'
                    : intensity > 0.6
                      ? 'bg-rose-500/30 text-rose-300 border-rose-500/60'
                      : intensity > 0.25
                        ? 'bg-amber-500/25 text-amber-300 border-amber-500/50'
                        : 'bg-emerald-500/15 text-emerald-400 border-emerald-500/40';
                return (
                  <div
                    key={keyLabel}
                    title={`${keyLabel}: ${errs} errors`}
                    className={`w-10 h-10 sm:w-12 sm:h-11 rounded-lg border flex flex-col items-center justify-center font-mono text-xs tabular-nums ${bgClass}`}
                  >
                    <span className="font-semibold uppercase">{keyLabel}</span>
                    {errs > 0 && <span className="text-[10px] opacity-80">{errs}</span>}
                  </div>
                );
              })}
            </div>
          ))}
        </div>

        {topWeakKeys.length > 0 && (
          <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800">
            <p className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-2">{tr('stats_weak_keys')}</p>
            <div className="flex flex-wrap gap-3 text-xs font-mono tabular-nums">
              {topWeakKeys.map(([k, count]) => (
                <span key={k} className="px-2.5 py-1 rounded-md bg-rose-500/10 text-rose-400">
                  {k === ' ' ? 'Space' : k.toUpperCase()} · {count} errors
                </span>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
