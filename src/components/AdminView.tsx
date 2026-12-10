import React, { useEffect, useState } from 'react';
import { ShieldAlert, Trophy, Users } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { Difficulty, Language } from '../types/typeverse';

type AdminTab = 'users' | 'tournaments' | 'content' | 'reports' | 'audit';

export const AdminView: React.FC = () => {
  const {
    isAdmin,
    firebaseUser,
    leaderboardUsers,
    tournaments,
    reports,
    auditLogs,
    adminContent,
    adminToggleSuspend,
    adminCreateTournament,
    adminSaveContent,
    adminResolveReport,
    tr,
  } = useApp();

  const [tab, setTab] = useState<AdminTab>('users');
  const [serverStats, setServerStats] = useState<{ activeRooms: number; uptimeSeconds: number } | null>(null);

  // Tournament creation form
  const [tTitle, setTTitle] = useState('');
  const [tDesc, setTDesc] = useState('');
  const [tLang, setTLang] = useState<Language>('en');
  const [tDiff, setTDiff] = useState<Difficulty>('medium');
  const [tMax, setTMax] = useState(32);
  const [tStart, setTStart] = useState('2026-12-20 18:00 UTC');

  // Content editor form
  const [cKind, setCKind] = useState<'lesson' | 'text' | 'config'>('text');
  const [cLang, setCLang] = useState<Language>('en');
  const [cTitle, setCTitle] = useState('');
  const [cBody, setCBody] = useState('');

  useEffect(() => {
    if (!isAdmin || !firebaseUser) return;
    firebaseUser
      .getIdToken()
      .then((token) =>
        fetch('/api/admin/status', {
          headers: { Authorization: `Bearer ${token}` },
        }),
      )
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.authorized) {
          setServerStats({ activeRooms: data.activeRooms, uptimeSeconds: data.uptimeSeconds });
        }
      })
      .catch(() => {});
  }, [isAdmin, firebaseUser]);

  if (!isAdmin) {
    return (
      <div className="rounded-2xl border border-rose-500/40 bg-white dark:bg-[#16181D] p-10 text-center space-y-3">
        <ShieldAlert className="w-8 h-8 text-rose-500 mx-auto" />
        <h1 className="font-display font-bold text-xl">Administrator Access Required</h1>
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          Sign in with an authorized administrator account to access platform moderation and controls.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-display font-bold tracking-tight">{tr('admin_title')}</h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">{tr('admin_subtitle')}</p>
        </div>
        {serverStats && (
          <div className="text-xs font-mono text-zinc-500 dark:text-zinc-400 tabular-nums">
            Live Rooms: {serverStats.activeRooms} · Uptime: {serverStats.uptimeSeconds}s
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-zinc-200 dark:border-zinc-800 pb-3">
        {(
          [
            { id: 'users', label: tr('admin_users') },
            { id: 'tournaments', label: tr('admin_tournaments') },
            { id: 'content', label: tr('admin_content') },
            { id: 'reports', label: tr('admin_reports') },
            { id: 'audit', label: tr('admin_audit') },
          ] as Array<{ id: AdminTab; label: string }>
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold ${
              tab === item.id
                ? 'text-[#111215]'
                : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800'
            }`}
            style={tab === item.id ? { backgroundColor: 'var(--accent-color)' } : undefined}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Users Management */}
      {tab === 'users' && (
        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#16181D] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs uppercase text-zinc-500 border-b border-zinc-200 dark:border-zinc-800">
                <tr>
                  <th className="px-6 py-3">User</th>
                  <th className="px-6 py-3">Role · Lang</th>
                  <th className="px-6 py-3 text-right">Best WPM</th>
                  <th className="px-6 py-3 text-right">Status</th>
                  <th className="px-6 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800 tabular-nums">
                {leaderboardUsers.map((u) => (
                  <tr key={u.uid}>
                    <td className="px-6 py-3.5 font-medium">{u.username}</td>
                    <td className="px-6 py-3.5 text-xs text-zinc-500">
                      {u.role} · {u.language.toUpperCase()}
                    </td>
                    <td className="px-6 py-3.5 text-right">{u.bestWpm}</td>
                    <td className="px-6 py-3.5 text-right">
                      <span className={u.isSuspended ? 'text-rose-500 font-semibold' : 'text-emerald-500'}>
                        {u.isSuspended ? 'Suspended' : 'Active'}
                      </span>
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      {u.role !== 'admin' && (
                        <button
                          type="button"
                          onClick={() => adminToggleSuspend(u.uid, !u.isSuspended)}
                          className="px-3 py-1 rounded-md text-xs font-medium border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                        >
                          {u.isSuspended ? tr('admin_restore') : tr('admin_suspend')}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tournaments Management */}
      {tab === 'tournaments' && (
        <div className="grid lg:grid-cols-12 gap-6">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!tTitle.trim()) return;
              await adminCreateTournament({
                title: tTitle.trim(),
                description: tDesc.trim() || 'Official Typeverse tournament bracket.',
                language: tLang,
                difficulty: tDiff,
                maxParticipants: tMax,
                startTime: tStart,
              });
              setTTitle('');
              setTDesc('');
            }}
            className="lg:col-span-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#16181D] p-5 space-y-3"
          >
            <h2 className="font-display font-semibold flex items-center gap-2">
              <Trophy className="w-4 h-4 text-amber-400" />
              {tr('admin_create_tourney')}
            </h2>
            <input
              type="text"
              required
              value={tTitle}
              onChange={(e) => setTTitle(e.target.value)}
              placeholder="Tournament title"
              className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent text-sm"
            />
            <textarea
              rows={2}
              value={tDesc}
              onChange={(e) => setTDesc(e.target.value)}
              placeholder="Description"
              className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent text-sm"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={tLang}
                onChange={(e) => setTLang(e.target.value as Language)}
                className="px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent text-sm"
              >
                <option value="en" className="dark:bg-[#16181D]">EN</option>
                <option value="ru" className="dark:bg-[#16181D]">RU</option>
                <option value="uz" className="dark:bg-[#16181D]">UZ</option>
              </select>
              <select
                value={tDiff}
                onChange={(e) => setTDiff(e.target.value as Difficulty)}
                className="px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent text-sm"
              >
                <option value="easy" className="dark:bg-[#16181D]">Easy</option>
                <option value="medium" className="dark:bg-[#16181D]">Medium</option>
                <option value="hard" className="dark:bg-[#16181D]">Hard</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                min={4}
                max={256}
                value={tMax}
                onChange={(e) => setTMax(Number(e.target.value) || 32)}
                className="px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent text-sm"
              />
              <input
                type="text"
                value={tStart}
                onChange={(e) => setTStart(e.target.value)}
                className="px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent text-sm"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-lg text-xs font-semibold"
              style={{ backgroundColor: 'var(--accent-color)', color: '#111215' }}
            >
              {tr('admin_create_tourney')}
            </button>
          </form>

          <div className="lg:col-span-7 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#16181D] p-5 space-y-3">
            <h2 className="font-display font-semibold flex items-center gap-2">
              <Users className="w-4 h-4 text-zinc-500" />
              Active & Scheduled ({tournaments.length})
            </h2>
            <div className="divide-y divide-zinc-200 dark:divide-zinc-800 text-sm">
              {tournaments.map((item) => (
                <div key={item.id} className="py-3 flex items-center justify-between">
                  <div>
                    <p className="font-semibold">{item.title}</p>
                    <p className="text-xs text-zinc-500">
                      {item.language.toUpperCase()} · {item.difficulty} · {item.startTime}
                    </p>
                  </div>
                  <span className="text-xs tabular-nums text-zinc-500">
                    {item.participantCount}/{item.maxParticipants}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Lessons & Texts Editor */}
      {tab === 'content' && (
        <div className="grid lg:grid-cols-12 gap-6">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!cTitle.trim() || !cBody.trim()) return;
              await adminSaveContent({
                kind: cKind,
                language: cLang,
                title: cTitle.trim(),
                content: cBody.trim(),
              });
              setCTitle('');
              setCBody('');
            }}
            className="lg:col-span-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#16181D] p-5 space-y-3"
          >
            <h2 className="font-display font-semibold">Publish Lesson / Typing Text</h2>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={cKind}
                onChange={(e) => setCKind(e.target.value as 'lesson' | 'text' | 'config')}
                className="px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent text-sm"
              >
                <option value="text" className="dark:bg-[#16181D]">Practice Text</option>
                <option value="lesson" className="dark:bg-[#16181D]">Lesson Drill</option>
                <option value="config" className="dark:bg-[#16181D]">Platform Notice</option>
              </select>
              <select
                value={cLang}
                onChange={(e) => setCLang(e.target.value as Language)}
                className="px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent text-sm"
              >
                <option value="en" className="dark:bg-[#16181D]">EN</option>
                <option value="ru" className="dark:bg-[#16181D]">RU</option>
                <option value="uz" className="dark:bg-[#16181D]">UZ</option>
              </select>
            </div>
            <input
              type="text"
              required
              value={cTitle}
              onChange={(e) => setCTitle(e.target.value)}
              placeholder="Title"
              className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent text-sm"
            />
            <textarea
              rows={4}
              required
              value={cBody}
              onChange={(e) => setCBody(e.target.value)}
              placeholder="Passage text or lesson drill..."
              className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent text-sm font-mono"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-lg text-xs font-semibold"
              style={{ backgroundColor: 'var(--accent-color)', color: '#111215' }}
            >
              {tr('admin_save_content')}
            </button>
          </form>

          <div className="lg:col-span-7 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#16181D] p-5 space-y-3">
            <h2 className="font-display font-semibold">Published Content ({adminContent.length})</h2>
            {adminContent.length === 0 ? (
              <p className="text-sm text-zinc-500">No custom admin items published yet.</p>
            ) : (
              <div className="divide-y divide-zinc-200 dark:divide-zinc-800 text-sm">
                {adminContent.map((item) => (
                  <div key={item.id} className="py-3">
                    <p className="font-semibold">
                      [{item.kind.toUpperCase()} · {item.language.toUpperCase()}] {item.title}
                    </p>
                    <p className="text-xs text-zinc-500 mt-1 line-clamp-2 font-mono">{item.content}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Moderation Reports */}
      {tab === 'reports' && (
        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#16181D] p-5 space-y-3">
          {reports.length === 0 ? (
            <p className="text-sm text-zinc-500">No open reports or anti-cheat flags.</p>
          ) : (
            <div className="divide-y divide-zinc-200 dark:divide-zinc-800 text-sm">
              {reports.map((rep) => (
                <div key={rep.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold">{rep.reason} · Target: {rep.targetUid}</p>
                    <p className="text-xs text-zinc-500">{rep.details} · Status: {rep.status}</p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => adminResolveReport(rep.id, 'reviewed')}
                      className="px-3 py-1 rounded-md text-xs border border-zinc-300 dark:border-zinc-700"
                    >
                      Mark Reviewed
                    </button>
                    <button
                      type="button"
                      onClick={() => adminResolveReport(rep.id, 'resolved')}
                      className="px-3 py-1 rounded-md text-xs font-semibold bg-emerald-500 text-white"
                    >
                      Resolve
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Audit Logs */}
      {tab === 'audit' && (
        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#16181D] p-5 space-y-2">
          {auditLogs.length === 0 ? (
            <p className="text-sm text-zinc-500">No administrative actions recorded yet.</p>
          ) : (
            <div className="divide-y divide-zinc-200 dark:divide-zinc-800 text-xs font-mono">
              {auditLogs.map((log) => (
                <div key={log.id} className="py-2.5 flex flex-wrap justify-between gap-2">
                  <span>{log.action} · {log.targetId} — {log.details}</span>
                  <span className="text-zinc-500">{log.createdAt.slice(0, 19).replace('T', ' ')}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
