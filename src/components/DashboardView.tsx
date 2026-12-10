import React, { useMemo } from 'react';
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
import { ArrowRight, BookOpen, CheckCircle2, Flag, Flame, Keyboard, Target, Timer, Trophy } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { LESSONS, getDailyChallengeForToday } from '../data/datasets';
import { calculateLevelFromXP } from '../engine/typingMath';

export const DashboardView: React.FC = () => {
  const {
    profile,
    settings,
    language,
    typingResults,
    raceHistory,
    lessonProgress,
    dailyCompletedToday,
    setActiveSection,
    setActiveCustomChallengeText,
    tr,
  } = useApp();

  const levelInfo = calculateLevelFromXP(profile.xp);
  const dailyChallenge = useMemo(() => getDailyChallengeForToday(language), [language]);

  const todayStr = new Date().toISOString().slice(0, 10);
  const todaySeconds = typingResults
    .filter((r) => r.createdAt.slice(0, 10) === todayStr)
    .reduce((sum, r) => sum + r.durationSeconds, 0);
  const goalPct = Math.min(
    100,
    Math.round((todaySeconds / Math.max(1, settings.dailyGoalMinutes * 60)) * 100),
  );

  // Build real weekly & monthly data series from stored results
  const weeklyData = useMemo(() => {
    const days: Array<{ day: string; wpm: number; accuracy: number }> = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400000);
      const iso = d.toISOString().slice(0, 10);
      const dayMatches = typingResults.filter((r) => r.createdAt.slice(0, 10) === iso);
      const avgW = dayMatches.length
        ? Math.round(dayMatches.reduce((s, r) => s + r.wpm, 0) / dayMatches.length)
        : 0;
      const avgA = dayMatches.length
        ? Math.round(dayMatches.reduce((s, r) => s + r.accuracy, 0) / dayMatches.length)
        : 0;
      days.push({
        day: d.toLocaleDateString(undefined, { weekday: 'short' }),
        wpm: avgW,
        accuracy: avgA,
      });
    }
    return days;
  }, [typingResults]);

  const monthlyData = useMemo(() => {
    const weeks = [0, 1, 2, 3].map((idx) => ({
      label: `W${4 - idx}`,
      tests: 0,
      avgWpm: 0,
    }));
    const now = Date.now();
    typingResults.forEach((r) => {
      const ageDays = Math.floor((now - new Date(r.createdAt).getTime()) / 86400000);
      const bucket = Math.min(3, Math.max(0, Math.floor(ageDays / 7)));
      const target = weeks[3 - bucket];
      target.tests += 1;
      target.avgWpm += r.wpm;
    });
    return weeks.map((w) => ({
      label: w.label,
      tests: w.tests,
      avgWpm: w.tests ? Math.round(w.avgWpm / w.tests) : 0,
    }));
  }, [typingResults]);

  const recommendedLessons = useMemo(() => {
    return LESSONS.filter((l) => l.language === language)
      .filter((l) => !lessonProgress[l.id]?.completed)
      .slice(0, 3);
  }, [language, lessonProgress]);

  const totalHours = Math.floor(profile.totalTypingSeconds / 3600);
  const totalMins = Math.floor((profile.totalTypingSeconds % 3600) / 60);

  return (
    <div className="space-y-8">
      {/* Hero Banner with Single Dominant Focal Anchor */}
      <section className="relative overflow-hidden rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#16181D]">
        <div className="grid lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 p-6 lg:p-10 flex flex-col justify-between gap-6">
            <div>
              <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400 tabular-nums">
                {tr('dash_level')} {levelInfo.level} · {profile.xp} XP · {profile.language.toUpperCase()}
              </p>
              <h1 className="mt-2 text-3xl lg:text-4xl font-display font-bold tracking-tight text-balance">
                {tr('dash_welcome')}, {profile.username}
              </h1>
              <p className="mt-2 text-sm lg:text-base text-zinc-600 dark:text-zinc-400 max-w-xl">
                {tr('dash_subtitle')}
              </p>
            </div>

            {/* XP & Daily Goal Progress */}
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <div className="flex justify-between text-xs font-medium mb-1.5 tabular-nums">
                  <span className="text-zinc-500 dark:text-zinc-400">{tr('dash_xp_progress')}</span>
                  <span>{levelInfo.currentLevelXp} / {levelInfo.nextLevelXp} XP</span>
                </div>
                <div className="h-2 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{ width: `${levelInfo.progressPct}%`, backgroundColor: 'var(--accent-color)' }}
                  />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-xs font-medium mb-1.5 tabular-nums">
                  <span className="text-zinc-500 dark:text-zinc-400">{tr('dash_daily_goal')}</span>
                  <span>{Math.round(todaySeconds / 60)} / {settings.dailyGoalMinutes} {tr('mins')}</span>
                </div>
                <div className="h-2 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-emerald-500 transition-all"
                    style={{ width: `${goalPct}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setActiveSection('race')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold whitespace-nowrap shrink-0 transition-opacity hover:opacity-90"
                style={{ backgroundColor: 'var(--accent-color)', color: '#111215' }}
              >
                <Flag className="w-4 h-4" />
                <span>{tr('dash_quick_race')}</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveSection('test')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 whitespace-nowrap shrink-0"
              >
                <Keyboard className="w-4 h-4" />
                <span>{tr('dash_quick_test')}</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 relative min-h-[220px] bg-zinc-900">
            <img
              src="/src/assets/images/hero_typeverse_arena_1796901536057.jpg"
              alt="Custom dark mechanical keyboard"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent lg:bg-gradient-to-r lg:from-[#16181D] lg:via-transparent" />
          </div>
        </div>
      </section>

      {/* Primary KPI Strip */}
      <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        {[
          { label: tr('dash_best_wpm'), value: `${profile.bestWpm}`, icon: Trophy },
          { label: tr('dash_avg_wpm'), value: `${profile.avgWpm}`, icon: Keyboard },
          { label: tr('dash_best_acc'), value: `${profile.bestAccuracy}%`, icon: Target },
          { label: tr('dash_total_tests'), value: `${profile.totalTests}`, icon: CheckCircle2 },
          { label: tr('dash_typing_time'), value: `${totalHours}h ${totalMins}m`, icon: Timer },
          {
            label: tr('dash_streak'),
            value: `${profile.currentStreak} ${profile.currentStreak === 1 && language === 'en' ? 'day' : tr('days')}`,
            icon: Flame,
          },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#16181D]"
            >
              <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
                <span className="truncate">{kpi.label}</span>
                <Icon className="w-3.5 h-3.5 shrink-0" />
              </div>
              <div className="mt-2 text-2xl font-display font-bold tabular-nums">{kpi.value}</div>
            </div>
          );
        })}
      </section>

      {/* Weekly & Monthly Performance Charts */}
      <section className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#16181D]">
          <h2 className="text-base font-display font-semibold mb-4">{tr('dash_weekly_perf')}</h2>
          <div className="h-64 w-full">
            {typingResults.length === 0 ? (
              <div className="h-full flex items-center justify-center rounded-xl border border-dashed border-zinc-200 dark:border-zinc-800 text-sm text-zinc-500 dark:text-zinc-400">
                Complete a typing test to chart your 7-day WPM trend.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={weeklyData}>
                  <defs>
                    <linearGradient id="wpmGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#C8F542" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#C8F542" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#27272a" opacity={0.35} />
                  <XAxis dataKey="day" stroke="#71717a" fontSize={12} />
                  <YAxis stroke="#71717a" fontSize={12} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#191B20',
                      border: '1px solid #27272a',
                      borderRadius: '8px',
                      color: '#f4f4f5',
                    }}
                  />
                  <Area type="monotone" dataKey="wpm" stroke="#C8F542" strokeWidth={2} fill="url(#wpmGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="lg:col-span-5 p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#16181D]">
          <h2 className="text-base font-display font-semibold mb-4">{tr('dash_monthly_perf')}</h2>
          <div className="h-64 w-full">
            {typingResults.length === 0 ? (
              <div className="h-full flex items-center justify-center rounded-xl border border-dashed border-zinc-200 dark:border-zinc-800 text-sm text-zinc-500 dark:text-zinc-400">
                Your 4-week average WPM appears after your first session.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#27272a" opacity={0.35} />
                  <XAxis dataKey="label" stroke="#71717a" fontSize={12} />
                  <YAxis stroke="#71717a" fontSize={12} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#191B20',
                      border: '1px solid #27272a',
                      borderRadius: '8px',
                      color: '#f4f4f5',
                    }}
                  />
                  <Bar dataKey="avgWpm" fill="#C8F542" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </section>

      {/* Daily Challenge & Recommended Lessons */}
      <section className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#16181D] flex flex-col justify-between gap-4">
          <div>
            <div className="text-xs font-medium text-zinc-500 dark:text-zinc-400 tabular-nums">
              {dailyChallenge.date} · {dailyChallenge.language.toUpperCase()} · +{dailyChallenge.xpReward} XP
            </div>
            <h2 className="mt-1 text-lg font-display font-semibold">{tr('dash_daily_challenge')}</h2>
            <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400 tabular-nums">
              Target: {dailyChallenge.targetWpm} WPM · {dailyChallenge.targetAccuracy}% Accuracy
            </p>
            <p className="mt-3 p-3 rounded-lg bg-zinc-50 dark:bg-[#111215] border border-zinc-200 dark:border-zinc-800 text-xs font-mono leading-relaxed text-zinc-700 dark:text-zinc-300">
              "{dailyChallenge.text}"
            </p>
          </div>
          <button
            type="button"
            disabled={dailyCompletedToday}
            onClick={() => {
              setActiveCustomChallengeText(dailyChallenge.text);
              setActiveSection('test');
            }}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold disabled:opacity-50"
            style={{ backgroundColor: 'var(--accent-color)', color: '#111215' }}
          >
            <span>{dailyCompletedToday ? tr('dash_challenge_done') : tr('dash_start_challenge')}</span>
            {!dailyCompletedToday && <ArrowRight className="w-4 h-4" />}
          </button>
        </div>

        <div className="lg:col-span-7 p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#16181D]">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-display font-semibold">{tr('dash_rec_lessons')}</h2>
            <button
              type="button"
              onClick={() => setActiveSection('learning')}
              className="text-xs font-semibold hover:underline"
              style={{ color: 'var(--accent-color)' }}
            >
              {tr('learn_back_list')}
            </button>
          </div>
          <div className="space-y-3">
            {recommendedLessons.length === 0 ? (
              <p className="text-sm text-zinc-500 py-6 text-center">
                All lessons in {language.toUpperCase()} completed!
              </p>
            ) : (
              recommendedLessons.map((lesson) => (
                <div
                  key={lesson.id}
                  className="flex items-center justify-between gap-4 p-3.5 rounded-xl border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-[#1E2026] transition-colors"
                >
                  <div className="min-w-0">
                    <div className="text-xs text-zinc-500 dark:text-zinc-400">
                      #{lesson.order} · {tr(`learn_${lesson.level}`)} · {lesson.minWpm} WPM
                    </div>
                    <div className="font-medium text-sm truncate mt-0.5">{lesson.title}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveSection('learning')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 whitespace-nowrap shrink-0"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>{tr('learn_start_lesson')}</span>
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      {/* Recent Activity & Recent Races */}
      <section className="grid lg:grid-cols-2 gap-6">
        <div className="p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#16181D]">
          <h2 className="text-base font-display font-semibold mb-4">{tr('dash_recent_activity')}</h2>
          {typingResults.length === 0 ? (
            <p className="text-sm text-zinc-500 py-6 text-center">
              No typing tests recorded yet. Start a Typing Test to log your first benchmark.
            </p>
          ) : (
            <div className="divide-y divide-zinc-200 dark:divide-zinc-800">
              {typingResults.slice(0, 5).map((r) => (
                <div key={r.id} className="py-2.5 flex items-center justify-between text-sm tabular-nums">
                  <div>
                    <span className="font-medium uppercase">{r.language}</span>
                    <span className="mx-2 text-zinc-400">·</span>
                    <span className="text-zinc-500 dark:text-zinc-400">{r.mode} ({r.subMode})</span>
                  </div>
                  <div className="font-mono font-semibold">
                    {r.wpm} WPM · {r.accuracy}%
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#16181D]">
          <h2 className="text-base font-display font-semibold mb-4">{tr('dash_recent_races')}</h2>
          {raceHistory.length === 0 ? (
            <p className="text-sm text-zinc-500 py-6 text-center">
              No races completed yet. Jump into Typing Race to compete!
            </p>
          ) : (
            <div className="divide-y divide-zinc-200 dark:divide-zinc-800">
              {raceHistory.slice(0, 5).map((r) => (
                <div key={r.id} className="py-2.5 flex items-center justify-between text-sm tabular-nums">
                  <div>
                    <span className="font-semibold">#{r.placement}/{r.totalParticipants}</span>
                    <span className="mx-2 text-zinc-400">·</span>
                    <span className="text-zinc-500 dark:text-zinc-400 uppercase">{r.language} · {r.mode}</span>
                  </div>
                  <div className="font-mono font-semibold">
                    {r.wpm} WPM · {r.accuracy}%
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
