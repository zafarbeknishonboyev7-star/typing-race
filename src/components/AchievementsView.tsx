import React from 'react';
import { Award, CheckCircle2, Lock } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ACHIEVEMENTS } from '../data/datasets';

export const AchievementsView: React.FC = () => {
  const { unlockedAchievements, tr } = useApp();

  const unlockedSet = new Set(unlockedAchievements);
  const unlockedCount = unlockedSet.size;
  const totalXpBonus = ACHIEVEMENTS.filter((a) => unlockedSet.has(a.id)).reduce(
    (s, a) => s + a.xpReward,
    0,
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-display font-bold tracking-tight">{tr('ach_title')}</h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">{tr('ach_subtitle')}</p>
        </div>
        <div className="text-sm font-medium tabular-nums">
          <span className="text-zinc-500 dark:text-zinc-400">{tr('ach_unlocked')}: </span>
          <span className="font-bold">{unlockedCount} / {ACHIEVEMENTS.length}</span>
          <span className="mx-2 text-zinc-400">·</span>
          <span className="text-emerald-500 font-semibold">+{totalXpBonus} XP</span>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {ACHIEVEMENTS.map((ach) => {
          const isUnlocked = unlockedSet.has(ach.id);
          return (
            <div
              key={ach.id}
              className={`rounded-2xl border p-5 transition-colors ${
                isUnlocked
                  ? 'border-[var(--accent-color)]/60 bg-white dark:bg-[#16181D]'
                  : 'border-zinc-200 dark:border-zinc-800/80 bg-white/60 dark:bg-[#16181D]/60 opacity-75'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                  style={
                    isUnlocked
                      ? { backgroundColor: 'var(--accent-color)', color: '#111215' }
                      : { backgroundColor: 'rgba(113, 113, 122, 0.15)' }
                  }
                >
                  {isUnlocked ? <Award className="w-5 h-5" /> : <Lock className="w-4 h-4 text-zinc-400" />}
                </div>
                <span className="text-xs font-medium tabular-nums text-zinc-500 dark:text-zinc-400">
                  +{ach.xpReward} XP · {ach.category}
                </span>
              </div>

              <h2 className="mt-4 font-display font-bold text-base">{tr(ach.titleKey)}</h2>
              <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">{tr(ach.descKey)}</p>

              <div className="mt-4 pt-3 border-t border-zinc-200 dark:border-zinc-800 flex items-center gap-1.5 text-xs font-medium">
                {isUnlocked ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                    <span className="text-emerald-500">{tr('ach_unlocked')}</span>
                  </>
                ) : (
                  <span className="text-zinc-400">{tr('ach_locked')}</span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
