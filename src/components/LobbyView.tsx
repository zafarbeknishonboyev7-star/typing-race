import React, { useState } from 'react';
import { Plus, Swords, Users } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useRaceSocket } from '../hooks/useRaceSocket';
import type { Difficulty, Language } from '../types/typeverse';

export const LobbyView: React.FC = () => {
  const { language, navigateToRaceWithCode, setActiveSection, tr } = useApp();
  const { publicRooms, createRoom, room } = useRaceSocket();

  const [name, setName] = useState('');
  const [lang, setLang] = useState<Language>(language);
  const [diff, setDiff] = useState<Difficulty>('medium');
  const [maxPlayers, setMaxPlayers] = useState(6);
  const [isPublic, setIsPublic] = useState(true);

  if (room) {
    setActiveSection('race');
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl lg:text-3xl font-display font-bold">{tr('lobby_title')}</h1>
        <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">{tr('lobby_subtitle')}</p>
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Create Room Form */}
        <div className="lg:col-span-4 p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#16181D] space-y-4">
          <h2 className="text-base font-display font-semibold flex items-center gap-2">
            <Plus className="w-4 h-4" />
            <span>{tr('race_create_room')}</span>
          </h2>

          <label className="block text-xs space-y-1">
            <span className="text-zinc-500">{tr('lobby_room_name')}</span>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Grand Prix Circuit"
              className="w-full px-3 py-2 rounded-lg bg-zinc-50 dark:bg-[#111215] border border-zinc-200 dark:border-zinc-800 text-sm"
            />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="block text-xs space-y-1">
              <span className="text-zinc-500">{tr('settings_language')}</span>
              <select
                value={lang}
                onChange={(e) => setLang(e.target.value as Language)}
                className="w-full px-3 py-2 rounded-lg bg-zinc-50 dark:bg-[#111215] border border-zinc-200 dark:border-zinc-800 text-sm"
              >
                <option value="en">English</option>
                <option value="ru">Русский</option>
                <option value="uz">O‘zbekcha</option>
              </select>
            </label>

            <label className="block text-xs space-y-1">
              <span className="text-zinc-500">{tr('test_difficulty')}</span>
              <select
                value={diff}
                onChange={(e) => setDiff(e.target.value as Difficulty)}
                className="w-full px-3 py-2 rounded-lg bg-zinc-50 dark:bg-[#111215] border border-zinc-200 dark:border-zinc-800 text-sm"
              >
                <option value="easy">{tr('diff_easy')}</option>
                <option value="medium">{tr('diff_medium')}</option>
                <option value="hard">{tr('diff_hard')}</option>
              </select>
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="block text-xs space-y-1">
              <span className="text-zinc-500">{tr('lobby_capacity')}</span>
              <input
                type="number"
                min={2}
                max={10}
                value={maxPlayers}
                onChange={(e) => setMaxPlayers(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg bg-zinc-50 dark:bg-[#111215] border border-zinc-200 dark:border-zinc-800 text-sm tabular-nums"
              />
            </label>
            <label className="block text-xs space-y-1">
              <span className="text-zinc-500">{tr('lobby_visibility')}</span>
              <select
                value={isPublic ? 'public' : 'private'}
                onChange={(e) => setIsPublic(e.target.value === 'public')}
                className="w-full px-3 py-2 rounded-lg bg-zinc-50 dark:bg-[#111215] border border-zinc-200 dark:border-zinc-800 text-sm"
              >
                <option value="public">{tr('lobby_public')}</option>
                <option value="private">{tr('lobby_private')}</option>
              </select>
            </label>
          </div>

          <button
            type="button"
            onClick={() => {
              createRoom({
                name: name || undefined,
                mode: isPublic ? 'public' : 'private',
                isPublic,
                language: lang,
                difficulty: diff,
                maxPlayers,
              });
              setActiveSection('race');
            }}
            className="w-full py-2.5 rounded-lg text-sm font-semibold"
            style={{ backgroundColor: 'var(--accent-color)', color: '#111215' }}
          >
            {tr('race_create_room')}
          </button>
        </div>

        {/* Active Public Rooms Table */}
        <div className="lg:col-span-8 p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#16181D]">
          <h2 className="text-base font-display font-semibold flex items-center gap-2 mb-4">
            <Swords className="w-4 h-4" />
            <span>{tr('lobby_active_rooms')}</span>
          </h2>

          {publicRooms.length === 0 ? (
            <div className="py-12 text-center text-sm text-zinc-500 dark:text-zinc-400">
              {tr('lobby_no_rooms')}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-xs text-zinc-500 border-b border-zinc-200 dark:border-zinc-800">
                  <tr>
                    <th className="py-2.5 pr-4">{tr('lobby_room_name')}</th>
                    <th className="py-2.5 px-3">{tr('race_room_code')}</th>
                    <th className="py-2.5 px-3">{tr('settings_language')}</th>
                    <th className="py-2.5 px-3 text-right">{tr('lobby_players')}</th>
                    <th className="py-2.5 pl-3 text-right"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800 tabular-nums">
                  {publicRooms.map((r) => (
                    <tr key={r.id}>
                      <td className="py-3 pr-4 font-medium">{r.name}</td>
                      <td className="py-3 px-3 font-mono text-xs">{r.code}</td>
                      <td className="py-3 px-3 uppercase text-xs">{r.language} · {r.difficulty}</td>
                      <td className="py-3 px-3 text-right">
                        <span className="inline-flex items-center gap-1">
                          <Users className="w-3.5 h-3.5" />
                          {r.participants.length}/{r.maxPlayers}
                        </span>
                      </td>
                      <td className="py-3 pl-3 text-right">
                        <button
                          type="button"
                          onClick={() => navigateToRaceWithCode(r.code)}
                          className="px-3 py-1.5 rounded-lg text-xs font-semibold"
                          style={{ backgroundColor: 'var(--accent-color)', color: '#111215' }}
                        >
                          {tr('lobby_join')}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
