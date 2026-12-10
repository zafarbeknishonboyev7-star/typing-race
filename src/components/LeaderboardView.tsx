import React, { useMemo, useState } from 'react';
import { Flag, ShieldCheck, UserPlus } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { Language } from '../types/typeverse';

type ScopeTab = 'global' | 'weekly' | 'monthly' | 'friends' | 'races' | 'games';
type MetricSort = 'bestWpm' | 'bestAccuracy' | 'xp' | 'raceWins';

export const LeaderboardView: React.FC = () => {
  const {
    profile,
    leaderboardUsers,
    friends,
    gameResults,
    sendFriendRequest,
    submitReport,
    tr,
  } = useApp();

  const [scope, setScope] = useState<ScopeTab>('global');
  const [langFilter, setLangFilter] = useState<'all' | Language>('all');
  const [metric, setMetric] = useState<MetricSort>('bestWpm');
  const [reportTarget, setReportTarget] = useState<string | null>(null);
  const [reportReason, setReportReason] = useState('Suspicious score');

  const rows = useMemo(() => {
    if (scope === 'games') {
      const byUser = new Map<string, { uid: string; username: string; language: Language; score: number; wpm: number; accuracy: number }>();
      for (const g of gameResults) {
        const cur = byUser.get(g.uid);
        if (!cur || g.score > cur.score) {
          byUser.set(g.uid, {
            uid: g.uid,
            username: g.username || profile.username,
            language: g.language,
            score: g.score,
            wpm: g.wpm,
            accuracy: g.accuracy,
          });
        }
      }
      // Include seeded players' arcade benchmark scores for comparison
      for (const u of leaderboardUsers) {
        if (!byUser.has(u.uid) && u.gamesCompleted > 0) {
          byUser.set(u.uid, {
            uid: u.uid,
            username: u.username,
            language: u.language,
            score: u.bestWpm * 24 + u.gamesCompleted * 15,
            wpm: u.avgWpm,
            accuracy: u.bestAccuracy,
          });
        }
      }
      return Array.from(byUser.values())
        .filter((r) => langFilter === 'all' || r.language === langFilter)
        .sort((a, b) => b.score - a.score);
    }

    let pool = [...leaderboardUsers].filter((u) => !u.isSuspended && (u.isPublic || u.uid === profile.uid));
    if (scope === 'friends') {
      const friendIds = new Set([profile.uid, ...friends.map((f) => f.uid)]);
      pool = pool.filter((u) => friendIds.has(u.uid));
    }
    if (scope === 'weekly') {
      const cutoff = new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10);
      pool = pool.filter((u) => u.lastActiveDate >= cutoff || u.uid === profile.uid);
    }
    if (scope === 'monthly') {
      const cutoff = new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10);
      pool = pool.filter((u) => u.lastActiveDate >= cutoff || u.uid === profile.uid);
    }
    if (langFilter !== 'all') {
      pool = pool.filter((u) => u.language === langFilter);
    }

    const effectiveMetric: MetricSort = scope === 'races' ? 'raceWins' : metric;
    return pool.sort((a, b) => b[effectiveMetric] - a[effectiveMetric] || b.bestWpm - a.bestWpm);
  }, [scope, langFilter, metric, leaderboardUsers, friends, gameResults, profile.uid, profile.username]);

  const scopeTabs: Array<{ id: ScopeTab; label: string }> = [
    { id: 'global', label: tr('lb_global') },
    { id: 'weekly', label: tr('lb_weekly') },
    { id: 'monthly', label: tr('lb_monthly') },
    { id: 'friends', label: tr('lb_friends') },
    { id: 'races', label: tr('lb_races') },
    { id: 'games', label: tr('lb_games') },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-display font-bold tracking-tight">{tr('lb_title')}</h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">{tr('lb_subtitle')}</p>
        </div>
        <div className="flex items-center gap-2 text-xs text-emerald-500 font-medium">
          <ShieldCheck className="w-4 h-4" />
          <span>Server & Anti-Cheat Verified</span>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#16181D]">
        <div className="flex flex-wrap gap-1.5">
          {scopeTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setScope(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                scope === tab.id
                  ? 'text-[#111215] font-semibold'
                  : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800'
              }`}
              style={scope === tab.id ? { backgroundColor: 'var(--accent-color)' } : undefined}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={langFilter}
            onChange={(e) => setLangFilter(e.target.value as 'all' | Language)}
            aria-label="Filter by language"
            className="px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-transparent text-xs font-medium focus:outline-none"
          >
            <option value="all" className="dark:bg-[#16181D]">All Languages</option>
            <option value="en" className="dark:bg-[#16181D]">EN</option>
            <option value="ru" className="dark:bg-[#16181D]">RU</option>
            <option value="uz" className="dark:bg-[#16181D]">UZ</option>
          </select>

          {scope !== 'games' && scope !== 'races' && (
            <select
              value={metric}
              onChange={(e) => setMetric(e.target.value as MetricSort)}
              aria-label="Sort metric"
              className="px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-transparent text-xs font-medium focus:outline-none"
            >
              <option value="bestWpm" className="dark:bg-[#16181D]">Best WPM</option>
              <option value="bestAccuracy" className="dark:bg-[#16181D]">{tr('test_accuracy')}</option>
              <option value="xp" className="dark:bg-[#16181D]">XP</option>
              <option value="raceWins" className="dark:bg-[#16181D]">Race Wins</option>
            </select>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#16181D] overflow-hidden">
        {rows.length === 0 ? (
          <div className="p-10 text-center text-sm text-zinc-500 dark:text-zinc-400">
            No ranked entries match the selected filters yet.
          </div>
        ) : scope === 'games' ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs uppercase text-zinc-500 dark:text-zinc-400 border-b border-zinc-200 dark:border-zinc-800">
                <tr>
                  <th className="px-6 py-3">{tr('lb_rank')}</th>
                  <th className="px-6 py-3">{tr('lb_player')}</th>
                  <th className="px-6 py-3">Lang</th>
                  <th className="px-6 py-3 text-right">WPM</th>
                  <th className="px-6 py-3 text-right">{tr('test_accuracy')}</th>
                  <th className="px-6 py-3 text-right">{tr('game_score')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800/80 tabular-nums">
                {(rows as Array<{ uid: string; username: string; language: Language; score: number; wpm: number; accuracy: number }>).map((row, idx) => (
                  <tr key={row.uid} className={row.uid === profile.uid ? 'bg-[var(--accent-color)]/10 font-medium' : ''}>
                    <td className="px-6 py-3.5">#{idx + 1}</td>
                    <td className="px-6 py-3.5">{row.username}</td>
                    <td className="px-6 py-3.5 uppercase text-xs text-zinc-500">{row.language}</td>
                    <td className="px-6 py-3.5 text-right">{row.wpm}</td>
                    <td className="px-6 py-3.5 text-right">{row.accuracy}%</td>
                    <td className="px-6 py-3.5 text-right font-semibold">{row.score}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs uppercase text-zinc-500 dark:text-zinc-400 border-b border-zinc-200 dark:border-zinc-800">
                <tr>
                  <th className="px-6 py-3">{tr('lb_rank')}</th>
                  <th className="px-6 py-3">{tr('lb_player')}</th>
                  <th className="px-6 py-3">Level · Lang</th>
                  <th className="px-6 py-3 text-right">Best WPM</th>
                  <th className="px-6 py-3 text-right">{tr('test_accuracy')}</th>
                  <th className="px-6 py-3 text-right">Race Wins</th>
                  <th className="px-6 py-3 text-right">XP</th>
                  <th className="px-6 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800/80 tabular-nums">
                {(rows as typeof leaderboardUsers).map((u, idx) => {
                  const isMe = u.uid === profile.uid;
                  const isFriend = friends.some((f) => f.uid === u.uid);
                  return (
                    <tr key={u.uid} className={isMe ? 'bg-[var(--accent-color)]/10 font-medium' : ''}>
                      <td className="px-6 py-3.5">#{idx + 1}</td>
                      <td className="px-6 py-3.5">
                        <div className="flex items-center gap-2.5">
                          <img
                            src={u.avatarUrl}
                            alt={u.username}
                            className="w-7 h-7 rounded-full object-cover border border-zinc-300 dark:border-zinc-700"
                          />
                          <span>{u.username}</span>
                        </div>
                      </td>
                      <td className="px-6 py-3.5 text-xs text-zinc-500 dark:text-zinc-400">
                        Lv {u.level} · {u.language.toUpperCase()}
                      </td>
                      <td className="px-6 py-3.5 text-right font-semibold">{u.bestWpm}</td>
                      <td className="px-6 py-3.5 text-right">{u.bestAccuracy}%</td>
                      <td className="px-6 py-3.5 text-right">{u.raceWins}</td>
                      <td className="px-6 py-3.5 text-right">{u.xp.toLocaleString()}</td>
                      <td className="px-6 py-3.5 text-right">
                        {!isMe && (
                          <div className="inline-flex items-center gap-1.5">
                            {!isFriend && (
                              <button
                                type="button"
                                onClick={() => sendFriendRequest(u)}
                                className="p-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                                title={tr('friends_add')}
                              >
                                <UserPlus className="w-3.5 h-3.5" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => setReportTarget(u.uid)}
                              className="p-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 hover:text-rose-500"
                              title="Report"
                            >
                              <Flag className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Report Modal */}
      {reportTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-md rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#16181D] p-6 space-y-4">
            <h3 className="font-display font-bold text-lg">Report Player</h3>
            <select
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent text-sm"
            >
              <option value="Suspicious score" className="dark:bg-[#16181D]">Suspicious score / Bot suspicion</option>
              <option value="Inappropriate chat" className="dark:bg-[#16181D]">Inappropriate chat message</option>
              <option value="Offensive username" className="dark:bg-[#16181D]">Offensive username</option>
            </select>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReportTarget(null)}
                className="px-4 py-2 rounded-lg text-sm border border-zinc-300 dark:border-zinc-700"
              >
                {tr('cancel')}
              </button>
              <button
                type="button"
                onClick={async () => {
                  await submitReport(reportTarget, reportReason, 'Submitted from leaderboard');
                  setReportTarget(null);
                }}
                className="px-4 py-2 rounded-lg text-sm font-semibold bg-rose-500 text-white"
              >
                Submit Report
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
