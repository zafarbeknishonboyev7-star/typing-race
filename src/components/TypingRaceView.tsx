import React, { useEffect, useRef, useState } from 'react';
import {
  Bot,
  Check,
  Copy,
  Crown,
  Flag,
  Lock,
  Play,
  RotateCcw,
  Send,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useRaceSocket } from '../hooks/useRaceSocket';
import { isCharMatch } from '../engine/typingMath';
import { soundEngine } from '../engine/sound';
import type { Difficulty, Language } from '../types/typeverse';

export const TypingRaceView: React.FC = () => {
  const {
    language,
    settings,
    profile,
    friends,
    sendRaceInvite,
    activeRoomCodeToJoin,
    setActiveRoomCodeToJoin,
    setActiveSection,
    pushToast,
    tr,
  } = useApp();

  const {
    connected,
    room,
    publicRooms,
    mySocketUid,
    createRoom,
    quickMatch,
    joinRoom,
    leaveRoom,
    toggleReady,
    kickParticipant,
    startRace,
    sendKeystroke,
    sendChat,
    requestRematch,
  } = useRaceSocket();

  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [raceLang, setRaceLang] = useState<Language>(language);
  const [raceDiff, setRaceDiff] = useState<Difficulty>('medium');
  const [botCount, setBotCount] = useState(3);
  const [botWpm, setBotWpm] = useState(58);
  const [roomNameInput, setRoomNameInput] = useState('');
  const [chatInput, setChatInput] = useState('');
  const [inviteFriendUid, setInviteFriendUid] = useState('');

  const raceInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setRaceLang(language);
  }, [language]);

  useEffect(() => {
    if (activeRoomCodeToJoin && connected && !room) {
      joinRoom(activeRoomCodeToJoin);
      setActiveRoomCodeToJoin(null);
    }
  }, [activeRoomCodeToJoin, connected, room, joinRoom, setActiveRoomCodeToJoin]);

  useEffect(() => {
    if (room?.status === 'racing') {
      raceInputRef.current?.focus();
    }
  }, [room?.status]);

  const myParticipant = room?.participants.find(
    (p) => p.uid === mySocketUid || p.uid === profile.uid,
  );
  const isHost = room ? room.hostUid === mySocketUid || room.hostUid === profile.uid : false;

  const leaderUid = room
    ? [...room.participants].sort((a, b) => {
        if (a.placement && b.placement) return a.placement - b.placement;
        if (a.placement) return -1;
        if (b.placement) return 1;
        return b.typedLength - a.typedLength;
      })[0]?.uid
    : null;

  const handleRaceKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!room || room.status !== 'racing' || myParticipant?.finished) return;
    if (e.key === 'Backspace') {
      e.preventDefault();
      sendKeystroke(undefined, true);
      soundEngine.playKey(settings.soundEnabled, settings.soundVolume, false);
      return;
    }
    if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      const cursor = myParticipant?.typedLength ?? 0;
      const expected = room.text[cursor] ?? '';
      const matched = expected !== '' && isCharMatch(expected, e.key, room.language);
      soundEngine.playKey(settings.soundEnabled, settings.soundVolume, !matched);
      sendKeystroke(e.key, false);
    }
  };

  const copyInviteLink = () => {
    if (!room) return;
    const url = `${window.location.origin}/?room=${room.code}`;
    navigator.clipboard?.writeText(url).then(() => {
      pushToast('success', `Copied invite link (${room.code})`);
    });
  };

  // 1. Mode Launcher View when not inside an active room
  if (!room) {
    return (
      <div className="space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl lg:text-3xl font-display font-bold">{tr('race_title')}</h1>
            <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">{tr('race_subtitle')}</p>
          </div>
          <div className="flex items-center gap-2 text-xs font-medium text-zinc-500 dark:text-zinc-400">
            <span className={`w-2 h-2 rounded-full ${connected ? 'bg-emerald-500' : 'bg-amber-500'}`} />
            <span>{connected ? 'Live Grid Connected' : 'Connecting...'}</span>
          </div>
        </div>

        {/* Race Configuration Bar */}
        <div className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#16181D] flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-zinc-500">{tr('settings_language')}:</span>
            {(['en', 'ru', 'uz'] as Language[]).map((lng) => (
              <button
                key={lng}
                type="button"
                onClick={() => setRaceLang(lng)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold ${
                  raceLang === lng
                    ? 'bg-zinc-900 text-white dark:bg-[var(--accent-color)] dark:text-[#111215]'
                    : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400'
                }`}
              >
                {lng.toUpperCase()}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-zinc-500">{tr('test_difficulty')}:</span>
            {(['easy', 'medium', 'hard'] as Difficulty[]).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setRaceDiff(d)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold ${
                  raceDiff === d
                    ? 'bg-zinc-900 text-white dark:bg-[var(--accent-color)] dark:text-[#111215]'
                    : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400'
                }`}
              >
                {tr(`diff_${d}`)}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <input
              type="text"
              value={joinCodeInput}
              onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
              placeholder={tr('race_room_code')}
              maxLength={8}
              className="w-32 px-3 py-1.5 rounded-lg bg-zinc-50 dark:bg-[#111215] border border-zinc-200 dark:border-zinc-700 text-xs font-mono uppercase focus:outline-none focus:border-[var(--accent-color)]"
            />
            <button
              type="button"
              onClick={() => joinCodeInput.trim() && joinRoom(joinCodeInput)}
              className="px-3.5 py-1.5 rounded-lg text-xs font-semibold border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 whitespace-nowrap"
            >
              {tr('race_join_code')}
            </button>
          </div>
        </div>

        {/* 5 Race Modes */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {/* Quick Match */}
          <div className="p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#16181D] flex flex-col justify-between gap-5">
            <div>
              <Flag className="w-6 h-6 mb-3" style={{ color: 'var(--accent-color)' }} />
              <h2 className="text-lg font-display font-semibold">{tr('race_quick_match')}</h2>
              <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
                Match automatically with live opponents in {raceLang.toUpperCase()} ({raceDiff}).
              </p>
            </div>
            <button
              type="button"
              onClick={() => quickMatch(raceLang, raceDiff)}
              className="w-full py-2.5 rounded-lg text-sm font-semibold"
              style={{ backgroundColor: 'var(--accent-color)', color: '#111215' }}
            >
              {tr('race_quick_match')}
            </button>
          </div>

          {/* Bot Race */}
          <div className="p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#16181D] flex flex-col justify-between gap-4">
            <div>
              <Bot className="w-6 h-6 mb-3 text-cyan-400" />
              <h2 className="text-lg font-display font-semibold">{tr('race_bot_race')}</h2>
              <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
                Practice live race pacing against configurable server-driven AI opponents.
              </p>
              <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                <label className="block">
                  <span className="text-zinc-500">Bots ({botCount})</span>
                  <input
                    type="range"
                    min={1}
                    max={4}
                    value={botCount}
                    onChange={(e) => setBotCount(Number(e.target.value))}
                    className="w-full mt-1"
                  />
                </label>
                <label className="block">
                  <span className="text-zinc-500">Pace ({botWpm} WPM)</span>
                  <input
                    type="range"
                    min={30}
                    max={115}
                    value={botWpm}
                    onChange={(e) => setBotWpm(Number(e.target.value))}
                    className="w-full mt-1"
                  />
                </label>
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                createRoom({
                  mode: 'bot',
                  isPublic: false,
                  language: raceLang,
                  difficulty: raceDiff,
                  maxPlayers: 5,
                  botCount,
                  botWpm,
                })
              }
              className="w-full py-2.5 rounded-lg text-sm font-semibold border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800"
            >
              {tr('race_bot_race')}
            </button>
          </div>

          {/* Private / Friends Room */}
          <div className="p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#16181D] flex flex-col justify-between gap-4">
            <div>
              <Lock className="w-6 h-6 mb-3 text-amber-400" />
              <h2 className="text-lg font-display font-semibold">{tr('race_private_room')}</h2>
              <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
                Create an invite-only circuit with a unique room code for friends.
              </p>
              <input
                type="text"
                value={roomNameInput}
                onChange={(e) => setRoomNameInput(e.target.value)}
                placeholder={tr('lobby_room_name')}
                className="mt-3 w-full px-3 py-2 rounded-lg bg-zinc-50 dark:bg-[#111215] border border-zinc-200 dark:border-zinc-800 text-xs"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() =>
                  createRoom({
                    name: roomNameInput || undefined,
                    mode: 'private',
                    isPublic: false,
                    language: raceLang,
                    difficulty: raceDiff,
                    maxPlayers: 8,
                  })
                }
                className="py-2.5 rounded-lg text-xs font-semibold border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              >
                {tr('race_private_room')}
              </button>
              <button
                type="button"
                onClick={() =>
                  createRoom({
                    name: roomNameInput || undefined,
                    mode: 'public',
                    isPublic: true,
                    language: raceLang,
                    difficulty: raceDiff,
                    maxPlayers: 8,
                  })
                }
                className="py-2.5 rounded-lg text-xs font-semibold border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              >
                {tr('lobby_public')}
              </button>
            </div>
          </div>
        </div>

        {/* Live Public Rooms Preview */}
        <div className="p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#16181D]">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-display font-semibold">{tr('lobby_active_rooms')}</h2>
            <button
              type="button"
              onClick={() => setActiveSection('lobby')}
              className="text-xs font-semibold hover:underline"
              style={{ color: 'var(--accent-color)' }}
            >
              {tr('nav_lobby')}
            </button>
          </div>
          {publicRooms.length === 0 ? (
            <p className="text-sm text-zinc-500 py-4">{tr('lobby_no_rooms')}</p>
          ) : (
            <div className="divide-y divide-zinc-200 dark:divide-zinc-800">
              {publicRooms.map((r) => (
                <div key={r.id} className="py-3 flex items-center justify-between gap-4">
                  <div>
                    <div className="font-semibold text-sm">{r.name}</div>
                    <div className="text-xs text-zinc-500 tabular-nums">
                      {r.code} · {r.language.toUpperCase()} · {r.difficulty} · {r.participants.length}/{r.maxPlayers}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => joinRoom(r.id)}
                    className="px-3.5 py-1.5 rounded-lg text-xs font-semibold"
                    style={{ backgroundColor: 'var(--accent-color)', color: '#111215' }}
                  >
                    {tr('lobby_join')}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // 2. Active Race Room (Waiting / Countdown / Racing / Finished)
  return (
    <div className="space-y-6">
      {/* Room Header */}
      <div className="p-4 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#16181D] flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-xl font-display font-bold">{room.name}</h1>
            <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800">
              {room.code}
            </span>
          </div>
          <div className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 tabular-nums">
            {room.language.toUpperCase()} · {tr(`diff_${room.difficulty}`)} · {room.participants.length}/{room.maxPlayers} {tr('lobby_players')}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={copyInviteLink}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>{tr('race_copy_invite')}</span>
          </button>

          {room.status === 'waiting' && myParticipant && (
            <button
              type="button"
              onClick={() => toggleReady(!myParticipant.ready)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold border ${
                myParticipant.ready
                  ? 'border-emerald-500 text-emerald-500 bg-emerald-500/10'
                  : 'border-zinc-300 dark:border-zinc-700'
              }`}
            >
              <Check className="w-3.5 h-3.5" />
              <span>{myParticipant.ready ? tr('race_ready') : tr('race_not_ready')}</span>
            </button>
          )}

          {room.status === 'waiting' && isHost && (
            <button
              type="button"
              onClick={startRace}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold"
              style={{ backgroundColor: 'var(--accent-color)', color: '#111215' }}
            >
              <Play className="w-3.5 h-3.5" />
              <span>{tr('race_start_now')}</span>
            </button>
          )}

          <button
            type="button"
            onClick={leaveRoom}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-red-500 border border-red-500/30 hover:bg-red-500/10"
          >
            <X className="w-3.5 h-3.5" />
            <span>{tr('race_leave')}</span>
          </button>
        </div>
      </div>

      {/* Synchronized Countdown Banner */}
      {room.status === 'countdown' && (
        <div className="p-8 rounded-2xl border border-[var(--accent-color)] bg-zinc-900 text-center">
          <div className="text-xs uppercase tracking-widest text-zinc-400">{tr('race_countdown')}</div>
          <div className="mt-2 text-6xl font-display font-bold tabular-nums" style={{ color: 'var(--accent-color)' }}>
            {room.countdownValue > 0 ? room.countdownValue : tr('race_go')}
          </div>
        </div>
      )}

      {/* Live Race Track Lanes */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-5">
          <div className="p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#16181D] space-y-4">
            <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
              <span className="flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5" />
                {room.participants.filter((p) => !p.finished).length} active
              </span>
              <span>{room.status.toUpperCase()}</span>
            </div>

            <div className="space-y-3.5">
              {room.participants.map((p) => {
                const isMe = p.uid === mySocketUid || p.uid === profile.uid;
                const isLeader = p.uid === leaderUid && (p.typedLength > 0 || p.finished);
                return (
                  <div key={p.uid} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        {p.isBot ? (
                          <div className="w-6 h-6 rounded bg-zinc-800 flex items-center justify-center text-cyan-400 shrink-0">
                            <Bot className="w-3.5 h-3.5" />
                          </div>
                        ) : (
                          <img
                            src={p.avatarUrl || '/src/assets/images/avatar_cyber_racer_1796901536858.jpg'}
                            alt={p.username}
                            referrerPolicy="no-referrer"
                            className="w-6 h-6 rounded object-cover shrink-0"
                          />
                        )}
                        <span className={`font-semibold truncate ${isMe ? 'text-zinc-900 dark:text-[var(--accent-color)]' : ''}`}>
                          {p.username} {isMe ? '(You)' : ''}
                        </span>
                        {p.isBot && (
                          <span className="text-[10px] font-mono text-cyan-400">{tr('race_bot_badge')}</span>
                        )}
                        {isLeader && <Crown className="w-3.5 h-3.5 text-amber-400 shrink-0" />}
                        {!p.connected && !p.isBot && (
                          <span className="text-[10px] text-amber-500">Disconnected</span>
                        )}
                      </div>

                      <div className="flex items-center gap-3 font-mono tabular-nums shrink-0">
                        <span>{p.wpm} WPM</span>
                        <span className="text-zinc-500">{p.accuracy}%</span>
                        {p.placement && (
                          <span className="font-bold text-emerald-500">#{p.placement}</span>
                        )}
                        {room.status === 'waiting' && (
                          <span className={p.ready ? 'text-emerald-500' : 'text-zinc-500'}>
                            {p.ready ? tr('race_ready') : tr('race_not_ready')}
                          </span>
                        )}
                        {room.status === 'waiting' && isHost && !isMe && (
                          <button
                            type="button"
                            onClick={() => kickParticipant(p.uid)}
                            className="text-red-500 hover:underline"
                          >
                            {tr('race_kick')}
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="h-3 rounded-full bg-zinc-100 dark:bg-[#111215] border border-zinc-200 dark:border-zinc-800 overflow-hidden relative">
                      <div
                        className="h-full rounded-full transition-all duration-150"
                        style={{
                          width: `${Math.max(2, p.progress)}%`,
                          backgroundColor: isMe
                            ? 'var(--accent-color)'
                            : p.isBot
                              ? '#22D3EE'
                              : '#A1A1AA',
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Authoritative Typing Stage */}
          {room.status !== 'finished' ? (
            <div
              data-testid="race-stage"
              onClick={() => raceInputRef.current?.focus()}
              className="relative p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#16181D] cursor-text select-none"
            >
              <input
                ref={raceInputRef}
                type="text"
                value=""
                onChange={() => {}}
                onKeyDown={handleRaceKeyDown}
                aria-label="Typing race input"
                disabled={room.status !== 'racing' || Boolean(myParticipant?.finished)}
                className="opacity-0 absolute top-4 left-4 w-4 h-4 pointer-events-none"
              />
              <div className="text-xs text-zinc-500 mb-3">
                {room.status === 'waiting'
                  ? tr('race_waiting_players')
                  : myParticipant?.finished
                    ? `Finished #${myParticipant.placement} · ${myParticipant.wpm} WPM`
                    : 'Type the exact text below as fast and accurately as possible:'}
              </div>
              <div
                data-testid="race-prompt"
                className="text-xl leading-9 break-words"
                style={{ fontFamily: settings.fontFamily }}
              >
                {room.text.split('').map((ch, idx) => {
                  const cursor = myParticipant?.typedLength ?? 0;
                  const done = idx < cursor;
                  const current = idx === cursor && room.status === 'racing';
                  return (
                    <span
                      key={idx}
                      className={`${
                        done
                          ? 'text-zinc-900 dark:text-zinc-100'
                          : 'text-zinc-400 dark:text-zinc-500'
                      } ${current ? 'border-l-2 border-[#C8F542] text-zinc-900 dark:text-white' : ''}`}
                    >
                      {ch}
                    </span>
                  );
                })}
              </div>
            </div>
          ) : (
            /* Final Race Standings */
            <div className="p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#16181D] space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <h2 className="text-xl font-display font-bold">{tr('race_results')}</h2>
                <div className="flex items-center gap-2">
                  {isHost && (
                    <button
                      type="button"
                      onClick={requestRematch}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold"
                      style={{ backgroundColor: 'var(--accent-color)', color: '#111215' }}
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>{tr('race_rematch')}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={leaveRoom}
                    className="px-4 py-2 rounded-lg text-xs font-medium border border-zinc-300 dark:border-zinc-700"
                  >
                    {tr('race_return_lobby')}
                  </button>
                </div>
              </div>

              <div className="divide-y divide-zinc-200 dark:divide-zinc-800">
                {[...room.participants]
                  .sort((a, b) => (a.placement ?? 99) - (b.placement ?? 99))
                  .map((p) => (
                    <div key={p.uid} className="py-3 flex items-center justify-between text-sm tabular-nums">
                      <div className="flex items-center gap-3">
                        <span className="font-mono font-bold w-6">#{p.placement ?? '-'}</span>
                        <span className="font-semibold">{p.username}</span>
                        {p.placement === 1 && (
                          <span className="text-xs font-semibold text-amber-400">{tr('race_winner')}</span>
                        )}
                      </div>
                      <div className="font-mono text-xs sm:text-sm">
                        {p.wpm} WPM · {p.accuracy}% · {p.finishTimeMs ? `${(p.finishTimeMs / 1000).toFixed(1)}s` : '-'}
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Sidebar: Invite Friends & Race Chat */}
        <div className="lg:col-span-4 space-y-4">
          {friends.length > 0 && room.status === 'waiting' && (
            <div className="p-4 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#16181D] space-y-2">
              <div className="text-xs font-semibold flex items-center gap-1.5">
                <UserPlus className="w-3.5 h-3.5" />
                <span>{tr('race_friends_race')}</span>
              </div>
              <div className="flex gap-2">
                <select
                  value={inviteFriendUid}
                  onChange={(e) => setInviteFriendUid(e.target.value)}
                  className="flex-1 px-2.5 py-1.5 rounded-lg bg-zinc-50 dark:bg-[#111215] border border-zinc-200 dark:border-zinc-800 text-xs"
                >
                  <option value="">Select friend...</option>
                  {friends.map((f) => (
                    <option key={f.uid} value={f.uid}>
                      {f.username}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => inviteFriendUid && sendRaceInvite(inviteFriendUid, room.code)}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold"
                  style={{ backgroundColor: 'var(--accent-color)', color: '#111215' }}
                >
                  Invite
                </button>
              </div>
            </div>
          )}

          {/* Race Chat */}
          <div className="p-4 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#16181D] flex flex-col h-80">
            <h3 className="text-xs font-semibold pb-2 mb-2 border-b border-zinc-200 dark:border-zinc-800">
              {tr('race_chat')}
            </h3>
            <div className="flex-1 overflow-y-auto space-y-2 text-xs pr-1">
              {room.chat.map((msg) => (
                <div key={msg.id} className={msg.isSystem ? 'text-zinc-500 italic' : ''}>
                  {!msg.isSystem && <span className="font-semibold mr-1.5">{msg.senderName}:</span>}
                  <span>{msg.text}</span>
                </div>
              ))}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (chatInput.trim()) {
                  sendChat(chatInput);
                  setChatInput('');
                }
              }}
              className="mt-2 pt-2 border-t border-zinc-200 dark:border-zinc-800 flex gap-2"
            >
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Message..."
                maxLength={200}
                className="flex-1 px-3 py-1.5 rounded-lg bg-zinc-50 dark:bg-[#111215] border border-zinc-200 dark:border-zinc-800 text-xs focus:outline-none"
              />
              <button
                type="submit"
                aria-label={tr('race_send')}
                className="p-2 rounded-lg"
                style={{ backgroundColor: 'var(--accent-color)', color: '#111215' }}
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
