import React, { useMemo, useState } from 'react';
import { Check, Flag, Search, Trash2, UserPlus, Users, X } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const FriendsView: React.FC = () => {
  const {
    profile,
    leaderboardUsers,
    friends,
    friendRequests,
    sendFriendRequest,
    respondFriendRequest,
    removeFriend,
    sendRaceInvite,
    navigateToRaceWithCode,
    tr,
  } = useApp();

  const [queryText, setQueryText] = useState('');

  const incomingRequests = useMemo(
    () => friendRequests.filter((r) => r.status === 'pending' && r.toUid === profile.uid),
    [friendRequests, profile.uid],
  );

  const outgoingUids = useMemo(
    () => new Set(friendRequests.filter((r) => r.status === 'pending').map((r) => r.toUid)),
    [friendRequests],
  );

  const searchResults = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    return leaderboardUsers
      .filter((u) => u.uid !== profile.uid && !friends.some((f) => f.uid === u.uid))
      .filter((u) => !q || u.username.toLowerCase().includes(q))
      .slice(0, 8);
  }, [leaderboardUsers, profile.uid, friends, queryText]);

  const handleChallengeFriend = async (friendUid: string) => {
    const code = Math.random().toString(36).slice(2, 8).toUpperCase();
    await sendRaceInvite(friendUid, code);
    navigateToRaceWithCode(code);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl lg:text-3xl font-display font-bold tracking-tight">{tr('friends_title')}</h1>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">{tr('friends_subtitle')}</p>
      </div>

      {/* Pending Friend Requests */}
      {incomingRequests.length > 0 && (
        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#16181D] p-5 space-y-3">
          <h2 className="font-display font-semibold text-base">{tr('friends_pending')}</h2>
          <div className="divide-y divide-zinc-200 dark:divide-zinc-800">
            {incomingRequests.map((req) => (
              <div key={req.id} className="py-3 flex items-center justify-between gap-4">
                <div>
                  <p className="font-medium text-sm">{req.fromUsername}</p>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">Wants to connect as friends</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => respondFriendRequest(req.id, true)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold"
                    style={{ backgroundColor: 'var(--accent-color)', color: '#111215' }}
                  >
                    <Check className="w-3.5 h-3.5" />
                    {tr('friends_accept')}
                  </button>
                  <button
                    type="button"
                    onClick={() => respondFriendRequest(req.id, false)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs border border-zinc-300 dark:border-zinc-700"
                  >
                    <X className="w-3.5 h-3.5" />
                    {tr('friends_decline')}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Connected Friends */}
      <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#16181D] p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-zinc-500" />
            <h2 className="font-display font-semibold text-base">Connected Friends ({friends.length})</h2>
          </div>
        </div>

        {friends.length === 0 ? (
          <p className="text-sm text-zinc-500 dark:text-zinc-400 py-4">{tr('friends_empty')}</p>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {friends.map((f) => (
              <div
                key={f.uid}
                className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={f.avatarUrl}
                    alt={f.username}
                    className="w-10 h-10 rounded-full object-cover border border-zinc-300 dark:border-zinc-700 shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="font-semibold text-sm truncate">{f.username}</p>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
                      Best {f.bestWpm} WPM · {f.bestAccuracy}% · Lv {f.level}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleChallengeFriend(f.uid)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold"
                    style={{ backgroundColor: 'var(--accent-color)', color: '#111215' }}
                  >
                    <Flag className="w-3.5 h-3.5" />
                    {tr('friends_challenge')}
                  </button>
                  <button
                    type="button"
                    onClick={() => removeFriend(f.uid)}
                    className="p-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 hover:text-rose-500"
                    title={tr('friends_remove')}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Find Typists */}
      <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#16181D] p-5 space-y-4">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={queryText}
            onChange={(e) => setQueryText(e.target.value)}
            placeholder={tr('friends_search')}
            className="w-full pl-9 pr-4 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-transparent text-sm focus:outline-none focus:border-[var(--accent-color)]"
          />
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {searchResults.map((u) => {
            const pending = outgoingUids.has(u.uid);
            return (
              <div
                key={u.uid}
                className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 flex flex-col justify-between gap-3"
              >
                <div className="flex items-center gap-3">
                  <img
                    src={u.avatarUrl}
                    alt={u.username}
                    className="w-9 h-9 rounded-full object-cover border border-zinc-300 dark:border-zinc-700"
                  />
                  <div className="min-w-0">
                    <p className="font-semibold text-sm truncate">{u.username}</p>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
                      {u.bestWpm} WPM · {u.language.toUpperCase()}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => sendFriendRequest(u)}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-50"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  {pending ? 'Requested' : tr('friends_add')}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
