import React, { useState } from 'react';
import { Award, Edit3, Flame, Trophy } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { calculateLevelFromXP } from '../engine/typingMath';

const AVATAR_PRESETS = [
  '/src/assets/images/avatar_cyber_racer_1796901536858.jpg',
  '/src/assets/images/avatar_code_architect_1796901537973.jpg',
];

export const ProfileView: React.FC = () => {
  const {
    profile,
    firebaseUser,
    signIn,
    updateProfile,
    unlockedAchievements,
    typingResults,
    raceHistory,
    tr,
  } = useApp();

  const [editing, setEditing] = useState(false);
  const [username, setUsername] = useState(profile.username);
  const [bio, setBio] = useState(profile.bio);
  const [avatarUrl, setAvatarUrl] = useState(profile.avatarUrl);

  const levelInfo = calculateLevelFromXP(profile.xp);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateProfile({
      username: username.trim().slice(0, 28) || profile.username,
      bio: bio.trim().slice(0, 200),
      avatarUrl: avatarUrl.trim() || profile.avatarUrl,
    });
    setEditing(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl lg:text-3xl font-display font-bold tracking-tight">{tr('profile_title')}</h1>
        {!editing && (
          <button
            type="button"
            onClick={() => {
              setUsername(profile.username);
              setBio(profile.bio);
              setAvatarUrl(profile.avatarUrl);
              setEditing(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800"
          >
            <Edit3 className="w-3.5 h-3.5" />
            {tr('profile_edit')}
          </button>
        )}
      </div>

      {/* Profile Header Card */}
      <section className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#16181D] p-6">
        {editing ? (
          <form onSubmit={handleSave} className="space-y-4 max-w-xl">
            <div>
              <label className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1.5">Avatar</label>
              <div className="flex items-center gap-3">
                {AVATAR_PRESETS.map((src) => (
                  <button
                    key={src}
                    type="button"
                    onClick={() => setAvatarUrl(src)}
                    className={`rounded-full p-0.5 border-2 ${
                      avatarUrl === src ? 'border-[var(--accent-color)]' : 'border-transparent'
                    }`}
                  >
                    <img src={src} alt="Avatar preset" className="w-12 h-12 rounded-full object-cover" />
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1">
                {tr('profile_username')}
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                className="w-full px-3.5 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1">
                {tr('profile_bio')}
              </label>
              <textarea
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent text-sm"
              />
            </div>

            <div className="flex items-center gap-2">
              <button
                type="submit"
                className="px-4 py-2 rounded-lg text-xs font-semibold"
                style={{ backgroundColor: 'var(--accent-color)', color: '#111215' }}
              >
                {tr('profile_save')}
              </button>
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="px-4 py-2 rounded-lg text-xs border border-zinc-300 dark:border-zinc-700"
              >
                {tr('cancel')}
              </button>
            </div>
          </form>
        ) : (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="flex items-center gap-4">
              <img
                src={profile.avatarUrl}
                alt={profile.username}
                className="w-20 h-20 rounded-2xl object-cover border border-zinc-300 dark:border-zinc-700"
              />
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-xl font-display font-bold">{profile.username}</h2>
                  <span className="text-xs text-zinc-500 dark:text-zinc-400">
                    Lv {levelInfo.level} · {profile.language.toUpperCase()}
                  </span>
                </div>
                <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400 max-w-lg">{profile.bio}</p>
                {!firebaseUser && (
                  <button
                    type="button"
                    onClick={signIn}
                    className="mt-3 text-xs font-semibold underline decoration-[var(--accent-color)]"
                  >
                    {tr('sign_in_google')} to sync profile across devices
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4 text-center tabular-nums">
              <div className="p-3 rounded-xl bg-zinc-50 dark:bg-[#111215] border border-zinc-200 dark:border-zinc-800">
                <p className="text-xs text-zinc-500">Best WPM</p>
                <p className="text-xl font-display font-bold mt-0.5">{profile.bestWpm}</p>
              </div>
              <div className="p-3 rounded-xl bg-zinc-50 dark:bg-[#111215] border border-zinc-200 dark:border-zinc-800">
                <p className="text-xs text-zinc-500">Accuracy</p>
                <p className="text-xl font-display font-bold mt-0.5">{profile.bestAccuracy}%</p>
              </div>
              <div className="p-3 rounded-xl bg-zinc-50 dark:bg-[#111215] border border-zinc-200 dark:border-zinc-800">
                <p className="text-xs text-zinc-500">Race Wins</p>
                <p className="text-xl font-display font-bold mt-0.5">{profile.raceWins}</p>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Summary & Recent Records */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#16181D] p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Award className="w-4 h-4 text-amber-400" />
            <h3 className="font-display font-semibold">Milestones & Streaks</h3>
          </div>
          <div className="grid grid-cols-2 gap-3 text-sm tabular-nums">
            <div className="p-3.5 rounded-xl bg-zinc-50 dark:bg-[#111215] border border-zinc-200 dark:border-zinc-800">
              <p className="text-xs text-zinc-500">Total XP</p>
              <p className="font-bold text-lg mt-0.5">{profile.xp.toLocaleString()}</p>
            </div>
            <div className="p-3.5 rounded-xl bg-zinc-50 dark:bg-[#111215] border border-zinc-200 dark:border-zinc-800">
              <p className="text-xs text-zinc-500">Current / Best Streak</p>
              <p className="font-bold text-lg mt-0.5 flex items-center gap-1">
                <Flame className="w-4 h-4 text-amber-400" />
                {profile.currentStreak} / {profile.longestStreak} {tr('days')}
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-zinc-50 dark:bg-[#111215] border border-zinc-200 dark:border-zinc-800">
              <p className="text-xs text-zinc-500">{tr('nav_achievements')}</p>
              <p className="font-bold text-lg mt-0.5">{unlockedAchievements.length} / 15</p>
            </div>
            <div className="p-3.5 rounded-xl bg-zinc-50 dark:bg-[#111215] border border-zinc-200 dark:border-zinc-800">
              <p className="text-xs text-zinc-500">Tests · Races</p>
              <p className="font-bold text-lg mt-0.5">{profile.totalTests} · {profile.totalRaces}</p>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#16181D] p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Trophy className="w-4 h-4 text-emerald-500" />
            <h3 className="font-display font-semibold">Recent Activity</h3>
          </div>
          {typingResults.length === 0 && raceHistory.length === 0 ? (
            <p className="text-sm text-zinc-500 dark:text-zinc-400">No completed sessions yet.</p>
          ) : (
            <div className="divide-y divide-zinc-200 dark:divide-zinc-800 text-sm tabular-nums">
              {typingResults.slice(0, 5).map((r) => (
                <div key={r.id} className="py-2.5 flex items-center justify-between">
                  <span className="text-zinc-600 dark:text-zinc-300">
                    {r.mode.toUpperCase()} · {r.language.toUpperCase()} · {r.difficulty}
                  </span>
                  <span className="font-semibold">{r.wpm} WPM · {r.accuracy}%</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
