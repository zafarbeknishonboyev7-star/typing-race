import React from 'react';
import { Moon, Sun, Volume2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { AccentTheme, CaretStyle, Language, UserSettings } from '../types/typeverse';

const ACCENT_OPTIONS: Array<{ id: AccentTheme; label: string; hex: string }> = [
  { id: 'lime', label: 'Volt Lime', hex: '#C8F542' },
  { id: 'amber', label: 'Solar Amber', hex: '#F59E0B' },
  { id: 'cyan', label: 'Cyber Cyan', hex: '#22D3EE' },
  { id: 'rose', label: 'Crimson Rose', hex: '#FB7185' },
];

export const SettingsView: React.FC = () => {
  const {
    profile,
    settings,
    language,
    setLanguage,
    updateSettings,
    updateProfile,
    tr,
  } = useApp();

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl lg:text-3xl font-display font-bold tracking-tight">{tr('settings_title')}</h1>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">{tr('settings_subtitle')}</p>
      </div>

      {/* Appearance & Accent */}
      <section className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#16181D] p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display font-semibold text-base">{tr('settings_theme')}</h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">Switch between dark graphite and crisp light canvas.</p>
          </div>
          <div className="inline-flex rounded-xl border border-zinc-200 dark:border-zinc-700 p-1">
            <button
              type="button"
              onClick={() => updateSettings({ themeMode: 'dark' })}
              className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold ${
                settings.themeMode === 'dark' ? 'bg-zinc-800 text-white' : 'text-zinc-500'
              }`}
            >
              <Moon className="w-3.5 h-3.5" />
              {tr('settings_dark')}
            </button>
            <button
              type="button"
              onClick={() => updateSettings({ themeMode: 'light' })}
              className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold ${
                settings.themeMode === 'light' ? 'bg-zinc-200 text-zinc-900' : 'text-zinc-400'
              }`}
            >
              <Sun className="w-3.5 h-3.5" />
              {tr('settings_light')}
            </button>
          </div>
        </div>

        <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display font-semibold text-base">{tr('settings_accent')}</h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">Primary focus color across buttons, race tracks, and carets.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {ACCENT_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => updateSettings({ accentTheme: opt.id })}
                className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium border ${
                  settings.accentTheme === opt.id
                    ? 'border-zinc-900 dark:border-white font-semibold'
                    : 'border-zinc-200 dark:border-zinc-700'
                }`}
              >
                <span className="w-3 h-3 rounded-full" style={{ backgroundColor: opt.hex }} />
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Typography, Caret & Audio */}
      <section className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#16181D] p-6 space-y-5">
        <div className="grid sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1.5">
              {tr('settings_font')}
            </label>
            <select
              value={settings.fontFamily}
              onChange={(e) => updateSettings({ fontFamily: e.target.value as UserSettings['fontFamily'] })}
              className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent text-sm"
            >
              <option value="JetBrains Mono" className="dark:bg-[#16181D]">JetBrains Mono</option>
              <option value="Outfit" className="dark:bg-[#16181D]">Outfit</option>
              <option value="Plus Jakarta Sans" className="dark:bg-[#16181D]">Plus Jakarta Sans</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1.5">
              {tr('settings_font_size')}
            </label>
            <select
              value={settings.fontSize}
              onChange={(e) => updateSettings({ fontSize: e.target.value as UserSettings['fontSize'] })}
              className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent text-sm"
            >
              <option value="sm" className="dark:bg-[#16181D]">Small</option>
              <option value="md" className="dark:bg-[#16181D]">Medium</option>
              <option value="lg" className="dark:bg-[#16181D]">Large</option>
              <option value="xl" className="dark:bg-[#16181D]">Extra Large</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1.5">
              {tr('settings_caret')}
            </label>
            <select
              value={settings.caretStyle}
              onChange={(e) => updateSettings({ caretStyle: e.target.value as CaretStyle })}
              className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent text-sm"
            >
              <option value="line" className="dark:bg-[#16181D]">Line (|)</option>
              <option value="block" className="dark:bg-[#16181D]">Block</option>
              <option value="underline" className="dark:bg-[#16181D]">Underline (_)</option>
            </select>
          </div>
        </div>

        <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800 grid sm:grid-cols-2 gap-6 items-center">
          <label className="flex items-center justify-between gap-3 cursor-pointer">
            <span className="flex items-center gap-2 text-sm font-medium">
              <Volume2 className="w-4 h-4 text-zinc-500" />
              {tr('settings_sound')}
            </span>
            <input
              type="checkbox"
              checked={settings.soundEnabled}
              onChange={(e) => updateSettings({ soundEnabled: e.target.checked })}
              className="w-4 h-4 accent-[var(--accent-color)]"
            />
          </label>

          <div>
            <div className="flex justify-between text-xs text-zinc-500 dark:text-zinc-400 mb-1 tabular-nums">
              <span>{tr('settings_volume')}</span>
              <span>{Math.round(settings.soundVolume * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={settings.soundVolume}
              onChange={(e) => updateSettings({ soundVolume: Number(e.target.value) })}
              className="w-full accent-[var(--accent-color)]"
            />
          </div>
        </div>
      </section>

      {/* Language, Daily Goal & Privacy */}
      <section className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#16181D] p-6 space-y-5">
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1.5">
              {tr('settings_language')}
            </label>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value as Language)}
              className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent text-sm"
            >
              <option value="en" className="dark:bg-[#16181D]">English (EN)</option>
              <option value="ru" className="dark:bg-[#16181D]">Русский (RU)</option>
              <option value="uz" className="dark:bg-[#16181D]">O‘zbekcha (UZ)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1.5">
              {tr('settings_goal')}
            </label>
            <input
              type="number"
              min={5}
              max={180}
              value={settings.dailyGoalMinutes}
              onChange={(e) =>
                updateSettings({ dailyGoalMinutes: Math.max(5, Math.min(180, Number(e.target.value) || 15)) })
              }
              className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent text-sm tabular-nums"
            />
          </div>
        </div>

        <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800 space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            {tr('settings_privacy')}
          </h3>
          <label className="flex items-center justify-between text-sm cursor-pointer">
            <span>{tr('settings_public_profile')}</span>
            <input
              type="checkbox"
              checked={profile.isPublic}
              onChange={(e) => updateProfile({ isPublic: e.target.checked })}
              className="w-4 h-4 accent-[var(--accent-color)]"
            />
          </label>
          <label className="flex items-center justify-between text-sm cursor-pointer">
            <span>{tr('settings_allow_invites')}</span>
            <input
              type="checkbox"
              checked={profile.allowInvites}
              onChange={(e) => updateProfile({ allowInvites: e.target.checked })}
              className="w-4 h-4 accent-[var(--accent-color)]"
            />
          </label>
        </div>
      </section>
    </div>
  );
};
