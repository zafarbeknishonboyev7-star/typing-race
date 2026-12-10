import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';
import { onAuthStateChanged, type User as FirebaseUser } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  deleteDoc,
  where,
  Timestamp,
} from 'firebase/firestore';
import {
  auth,
  db,
  OperationType,
  handleFirestoreError,
  signInWithGoogle,
  signOutUser,
  testFirestoreConnection,
} from '../lib/firebase';
import {
  SEED_LEADERBOARD_USERS,
  SEED_TOURNAMENTS,
  getDailyChallengeForToday,
} from '../data/datasets';
import {
  calculateLevelFromXP,
  calculateXP,
  evaluateUnlockedAchievements,
} from '../engine/typingMath';
import { t } from '../i18n/translations';
import type {
  AdminAuditLog,
  AdminContentItem,
  Difficulty,
  FriendRequest,
  GameId,
  GameResult,
  Language,
  LessonLevel,
  LessonProgress,
  NotificationItem,
  RaceHistoryItem,
  RaceMode,
  ReportItem,
  SectionId,
  Tournament,
  TypingResult,
  UserProfile,
  UserSettings,
} from '../types/typeverse';

const ADMIN_EMAIL = 'zafarbeknishonboyev7@gmail.com';
const STORAGE_PREFIX = 'typeverse_v1_';

const DEFAULT_SETTINGS: UserSettings = {
  themeMode: 'dark',
  accentTheme: 'lime',
  fontFamily: 'JetBrains Mono',
  fontSize: 'md',
  caretStyle: 'line',
  soundEnabled: true,
  soundVolume: 0.5,
  dailyGoalMinutes: 15,
  notificationsEnabled: true,
  punctuation: false,
  numbers: false,
  capitals: false,
};

const createDefaultProfile = (uid: string, username: string, isGuest: boolean): UserProfile => ({
  uid,
  username,
  avatarUrl: '/src/assets/images/avatar_cyber_racer_1796901536858.jpg',
  bio: 'Training speed and accuracy across EN, RU, and UZ.',
  language: 'en',
  level: 1,
  xp: 0,
  bestWpm: 0,
  avgWpm: 0,
  bestAccuracy: 0,
  totalTests: 0,
  totalRaces: 0,
  raceWins: 0,
  gamesCompleted: 0,
  totalTypingSeconds: 0,
  currentStreak: 1,
  longestStreak: 1,
  lastActiveDate: new Date().toISOString().slice(0, 10),
  isPublic: true,
  allowInvites: true,
  isSuspended: false,
  role: 'user',
  isGuest,
});

export interface ToastItem {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}

interface AppContextValue {
  authReady: boolean;
  firebaseUser: FirebaseUser | null;
  profile: UserProfile;
  settings: UserSettings;
  language: Language;
  activeSection: SectionId;
  setActiveSection: (sec: SectionId) => void;
  setLanguage: (lang: Language) => void;
  updateSettings: (patch: Partial<UserSettings>) => Promise<void>;
  updateProfile: (patch: Partial<UserProfile>) => Promise<void>;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  isAdmin: boolean;

  typingResults: TypingResult[];
  lessonProgress: Record<string, LessonProgress>;
  gameResults: GameResult[];
  raceHistory: RaceHistoryItem[];
  unlockedAchievements: string[];
  dailyCompletedToday: boolean;
  tournaments: Tournament[];
  leaderboardUsers: UserProfile[];
  friends: UserProfile[];
  friendRequests: FriendRequest[];
  notifications: NotificationItem[];
  reports: ReportItem[];
  auditLogs: AdminAuditLog[];
  adminContent: AdminContentItem[];

  recordTypingTest: (input: Omit<TypingResult, 'id' | 'uid' | 'xpEarned' | 'createdAt'>) => Promise<{ result: TypingResult; newAchievements: string[]; isNewRecord: boolean }>;
  recordLessonAttempt: (params: {
    lessonId: string;
    language: Language;
    level: LessonLevel;
    wpm: number;
    accuracy: number;
    passed: boolean;
    stars: number;
    durationSeconds: number;
  }) => Promise<void>;
  recordGameResult: (params: {
    gameId: GameId;
    difficulty: Difficulty;
    language: Language;
    score: number;
    wpm: number;
    accuracy: number;
    levelReached: number;
    comboMax: number;
    durationSeconds: number;
  }) => Promise<void>;
  recordRaceOutcome: (params: {
    raceId: string;
    mode: RaceMode;
    language: Language;
    placement: number;
    totalParticipants: number;
    wpm: number;
    accuracy: number;
    durationSeconds: number;
  }) => Promise<void>;
  completeDailyChallenge: (wpm: number, accuracy: number) => Promise<void>;

  sendFriendRequest: (targetUser: UserProfile) => Promise<void>;
  respondFriendRequest: (reqId: string, accept: boolean) => Promise<void>;
  removeFriend: (friendUid: string) => Promise<void>;
  sendRaceInvite: (targetUid: string, roomCode: string) => Promise<void>;
  joinTournament: (tournamentId: string) => Promise<void>;
  submitTournamentScore: (tournamentId: string, wpm: number, accuracy: number) => Promise<void>;
  markNotificationsRead: () => Promise<void>;
  submitReport: (targetUid: string, reason: string, details: string) => Promise<void>;

  // Admin actions
  adminToggleSuspend: (targetUid: string, suspend: boolean) => Promise<void>;
  adminCreateTournament: (input: { title: string; description: string; language: Language; difficulty: Difficulty; maxParticipants: number; startTime: string }) => Promise<void>;
  adminSaveContent: (input: { kind: 'lesson' | 'text' | 'config'; language: Language; title: string; content: string }) => Promise<void>;
  adminResolveReport: (reportId: string, status: 'reviewed' | 'resolved') => Promise<void>;

  activeRoomCodeToJoin: string | null;
  setActiveRoomCodeToJoin: (code: string | null) => void;
  navigateToRaceWithCode: (code: string) => void;
  activeCustomChallengeText: string | null;
  setActiveCustomChallengeText: (text: string | null) => void;

  toasts: ToastItem[];
  pushToast: (type: ToastItem['type'], message: string) => void;
  dismissToast: (id: string) => void;
  tr: (key: string) => string;
}

const AppContext = createContext<AppContextValue | null>(null);

function loadLocal<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(STORAGE_PREFIX + key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function saveLocal<T>(key: string, val: T) {
  try {
    localStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(val));
  } catch {
    // ignore storage quota
  }
}

function toIsoDate(val: unknown): string {
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);

  const [guestId] = useState<string>(() => {
    const existing = loadLocal<string>('guest_uid', '');
    if (existing) return existing;
    const created = `guest_${Math.random().toString(36).slice(2, 10)}`;
    saveLocal('guest_uid', created);
    return created;
  });

  const [profile, setProfile] = useState<UserProfile>(() =>
    loadLocal('profile', createDefaultProfile(guestId, 'Typist', true)),
  );
  const [settings, setSettings] = useState<UserSettings>(() => {
    const saved = loadLocal<UserSettings>('settings', DEFAULT_SETTINGS);
    const savedLang = loadLocal<Language | null>('lang', null);
    if (savedLang && ['en', 'ru', 'uz'].includes(savedLang)) {
      return saved;
    }
    return saved;
  });

  const [activeSection, setActiveSection] = useState<SectionId>(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('room')) return 'race';
    if (params.get('section')) return params.get('section') as SectionId;
    return 'dashboard';
  });

  const [activeRoomCodeToJoin, setActiveRoomCodeToJoin] = useState<string | null>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('room');
  });
  const [activeCustomChallengeText, setActiveCustomChallengeText] = useState<string | null>(null);

  const [typingResults, setTypingResults] = useState<TypingResult[]>(() => loadLocal('typingResults', []));
  const [lessonProgress, setLessonProgress] = useState<Record<string, LessonProgress>>(() =>
    loadLocal('lessonProgress', {}),
  );
  const [gameResults, setGameResults] = useState<GameResult[]>(() => loadLocal('gameResults', []));
  const [raceHistory, setRaceHistory] = useState<RaceHistoryItem[]>(() => loadLocal('raceHistory', []));
  const [unlockedAchievements, setUnlockedAchievements] = useState<string[]>(() =>
    loadLocal('achievements', []),
  );
  const [dailyCompletedToday, setDailyCompletedToday] = useState<boolean>(() => {
    const lastDate = loadLocal('dailyDoneDate', '');
    return lastDate === new Date().toISOString().slice(0, 10);
  });

  const [tournaments, setTournaments] = useState<Tournament[]>(() =>
    loadLocal('tournaments', SEED_TOURNAMENTS),
  );
  const [leaderboardUsers, setLeaderboardUsers] = useState<UserProfile[]>(() => SEED_LEADERBOARD_USERS);
  const [friends, setFriends] = useState<UserProfile[]>(() => loadLocal('friends', []));
  const [friendRequests, setFriendRequests] = useState<FriendRequest[]>(() => loadLocal('friendRequests', []));
  const [notifications, setNotifications] = useState<NotificationItem[]>(() => loadLocal('notifications', []));
  const [reports, setReports] = useState<ReportItem[]>(() => loadLocal('reports', []));
  const [auditLogs, setAuditLogs] = useState<AdminAuditLog[]>(() => loadLocal('auditLogs', []));
  const [adminContent, setAdminContent] = useState<AdminContentItem[]>(() => loadLocal('adminContent', []));
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const pushToast = useCallback((type: ToastItem['type'], message: string) => {
    const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3800);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  // Apply theme & accent CSS variables to document root
  useEffect(() => {
    const root = document.documentElement;
    if (settings.themeMode === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const accentHex: Record<UserSettings['accentTheme'], string> = {
      lime: '#C8F542',
      amber: '#F59E0B',
      cyan: '#22D3EE',
      rose: '#FB7185',
    };
    root.style.setProperty('--accent-color', accentHex[settings.accentTheme]);
  }, [settings.themeMode, settings.accentTheme]);

  // Boot Firestore connectivity check & public leaderboard load
  useEffect(() => {
    testFirestoreConnection().catch(() => {});
  }, []);

  const isAdmin = useMemo(() => {
    if (!firebaseUser) return false;
    return (
      (firebaseUser.email === ADMIN_EMAIL && firebaseUser.emailVerified) ||
      profile.role === 'admin'
    );
  }, [firebaseUser, profile.role]);

  // Sync Firebase Auth & Load Firestore Data
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (!user) {
        setAuthReady(true);
        return;
      }

      try {
        const userRef = doc(db, 'users', user.uid);
        const snap = await getDoc(userRef);
        let activeProfile: UserProfile;

        if (!snap.exists()) {
          const initialName = (user.displayName || user.email?.split('@')[0] || 'Typist').slice(0, 28);
          const createdRole = user.email === ADMIN_EMAIL && user.emailVerified ? 'admin' : 'user';
          activeProfile = {
            ...createDefaultProfile(user.uid, initialName, false),
            avatarUrl: user.photoURL || '/src/assets/images/avatar_cyber_racer_1796901536858.jpg',
            language: profile.language,
            role: createdRole,
          };
          await setDoc(userRef, {
            uid: activeProfile.uid,
            username: activeProfile.username,
            avatarUrl: activeProfile.avatarUrl,
            bio: activeProfile.bio,
            language: activeProfile.language,
            level: activeProfile.level,
            xp: activeProfile.xp,
            bestWpm: activeProfile.bestWpm,
            avgWpm: activeProfile.avgWpm,
            bestAccuracy: activeProfile.bestAccuracy,
            totalTests: activeProfile.totalTests,
            totalRaces: activeProfile.totalRaces,
            raceWins: activeProfile.raceWins,
            gamesCompleted: activeProfile.gamesCompleted,
            totalTypingSeconds: activeProfile.totalTypingSeconds,
            currentStreak: activeProfile.currentStreak,
            longestStreak: activeProfile.longestStreak,
            lastActiveDate: activeProfile.lastActiveDate,
            isPublic: activeProfile.isPublic,
            allowInvites: activeProfile.allowInvites,
            isSuspended: false,
            role: 'user',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          await setDoc(doc(db, 'users', user.uid, 'private', 'info'), {
            uid: user.uid,
            email: user.email || '',
            themeMode: settings.themeMode,
            accentTheme: settings.accentTheme,
            fontFamily: settings.fontFamily,
            fontSize: settings.fontSize,
            caretStyle: settings.caretStyle,
            soundEnabled: settings.soundEnabled,
            soundVolume: settings.soundVolume,
            dailyGoalMinutes: settings.dailyGoalMinutes,
            notificationsEnabled: settings.notificationsEnabled,
            updatedAt: serverTimestamp(),
          });
        } else {
          const d = snap.data();
          activeProfile = {
            uid: d.uid,
            username: d.username,
            avatarUrl: d.avatarUrl,
            bio: d.bio,
            language: d.language,
            level: d.level,
            xp: d.xp,
            bestWpm: d.bestWpm,
            avgWpm: d.avgWpm,
            bestAccuracy: d.bestAccuracy,
            totalTests: d.totalTests,
            totalRaces: d.totalRaces,
            raceWins: d.raceWins,
            gamesCompleted: d.gamesCompleted,
            totalTypingSeconds: d.totalTypingSeconds,
            currentStreak: d.currentStreak,
            longestStreak: d.longestStreak,
            lastActiveDate: d.lastActiveDate,
            isPublic: d.isPublic,
            allowInvites: d.allowInvites,
            isSuspended: d.isSuspended,
            role: user.email === ADMIN_EMAIL && user.emailVerified ? 'admin' : d.role,
            isGuest: false,
          };
          const privSnap = await getDoc(doc(db, 'users', user.uid, 'private', 'info'));
          if (privSnap.exists()) {
            const p = privSnap.data();
            setSettings((prev) => ({
              ...prev,
              themeMode: p.themeMode ?? prev.themeMode,
              accentTheme: p.accentTheme ?? prev.accentTheme,
              fontFamily: p.fontFamily ?? prev.fontFamily,
              fontSize: p.fontSize ?? prev.fontSize,
              caretStyle: p.caretStyle ?? prev.caretStyle,
              soundEnabled: p.soundEnabled ?? prev.soundEnabled,
              soundVolume: p.soundVolume ?? prev.soundVolume,
              dailyGoalMinutes: p.dailyGoalMinutes ?? prev.dailyGoalMinutes,
              notificationsEnabled: p.notificationsEnabled ?? prev.notificationsEnabled,
            }));
          }
        }
        setProfile(activeProfile);

        // Fetch user-owned collections (bounded by limit)
        const [resSnap, lessonSnap, gameSnap, raceSnap, achSnap, notifSnap, lbSnap, tourneySnap] =
          await Promise.all([
            getDocs(query(collection(db, 'typingResults'), where('uid', '==', user.uid), limit(50))),
            getDocs(query(collection(db, 'lessonProgress'), where('uid', '==', user.uid), limit(50))),
            getDocs(query(collection(db, 'gameResults'), where('uid', '==', user.uid), limit(50))),
            getDocs(query(collection(db, 'raceHistory'), where('uid', '==', user.uid), limit(50))),
            getDocs(query(collection(db, 'userAchievements'), where('uid', '==', user.uid), limit(30))),
            getDocs(query(collection(db, 'notifications'), where('uid', '==', user.uid), limit(30))),
            getDocs(query(collection(db, 'users'), where('isPublic', '==', true), limit(50))),
            getDocs(query(collection(db, 'tournaments'), limit(20))),
          ]);

        setTypingResults(
          resSnap.docs
            .map((d) => ({ id: d.id, ...(d.data() as Omit<TypingResult, 'id'>), createdAt: toIsoDate(d.data().createdAt) }))
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
        );

        const lpMap: Record<string, LessonProgress> = {};
        lessonSnap.docs.forEach((d) => {
          const data = d.data() as LessonProgress;
          lpMap[data.lessonId] = { ...data, updatedAt: toIsoDate(data.updatedAt) };
        });
        setLessonProgress(lpMap);

        setGameResults(
          gameSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<GameResult, 'id'>), createdAt: toIsoDate(d.data().createdAt) })),
        );
        setRaceHistory(
          raceSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<RaceHistoryItem, 'id'>), createdAt: toIsoDate(d.data().createdAt) })),
        );
        setUnlockedAchievements(achSnap.docs.map((d) => String(d.data().achievementId)));
        setNotifications(
          notifSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<NotificationItem, 'id'>), createdAt: toIsoDate(d.data().createdAt) })),
        );

        const remoteUsers = lbSnap.docs.map((d) => d.data() as UserProfile);
        const mergedUsers = [...remoteUsers];
        for (const seed of SEED_LEADERBOARD_USERS) {
          if (!mergedUsers.some((u) => u.uid === seed.uid)) mergedUsers.push(seed);
        }
        setLeaderboardUsers(mergedUsers);

        if (tourneySnap.docs.length > 0) {
          const remoteTourneys = tourneySnap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<Tournament, 'id'>),
            createdAt: toIsoDate(d.data().createdAt),
          }));
          setTournaments(remoteTourneys);
        }

        // Load friend requests
        const [reqInSnap, reqOutSnap] = await Promise.all([
          getDocs(query(collection(db, 'friendRequests'), where('toUid', '==', user.uid), limit(30))),
          getDocs(query(collection(db, 'friendRequests'), where('fromUid', '==', user.uid), limit(30))),
        ]);
        const reqs = [...reqInSnap.docs, ...reqOutSnap.docs].map((d) => ({
          id: d.id,
          ...(d.data() as Omit<FriendRequest, 'id'>),
          createdAt: toIsoDate(d.data().createdAt),
        }));
        setFriendRequests(reqs);

        if (user.email === ADMIN_EMAIL && user.emailVerified) {
          const [repSnap, logSnap, contSnap] = await Promise.all([
            getDocs(query(collection(db, 'reports'), limit(30))),
            getDocs(query(collection(db, 'adminAuditLogs'), orderBy('createdAt', 'desc'), limit(30))).catch(() =>
              getDocs(query(collection(db, 'adminAuditLogs'), limit(30))),
            ),
            getDocs(query(collection(db, 'adminContent'), limit(30))),
          ]);
          setReports(repSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ReportItem, 'id'>), createdAt: toIsoDate(d.data().createdAt) })));
          setAuditLogs(logSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AdminAuditLog, 'id'>), createdAt: toIsoDate(d.data().createdAt) })));
          setAdminContent(contSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AdminContentItem, 'id'>), updatedAt: toIsoDate(d.data().updatedAt) })));
        }
      } catch (err) {
        console.error('Auth/data sync notice:', err);
      } finally {
        setAuthReady(true);
      }
    });

    return () => unsub();
  }, []);

  // Persist local cache whenever guest or signed-in state updates
  useEffect(() => {
    saveLocal('profile', profile);
    saveLocal('lang', profile.language);
  }, [profile]);

  useEffect(() => {
    saveLocal('settings', settings);
  }, [settings]);

  useEffect(() => {
    saveLocal('typingResults', typingResults);
  }, [typingResults]);

  useEffect(() => {
    saveLocal('lessonProgress', lessonProgress);
  }, [lessonProgress]);

  useEffect(() => {
    saveLocal('gameResults', gameResults);
  }, [gameResults]);

  useEffect(() => {
    saveLocal('raceHistory', raceHistory);
  }, [raceHistory]);

  useEffect(() => {
    saveLocal('achievements', unlockedAchievements);
  }, [unlockedAchievements]);

  useEffect(() => {
    saveLocal('tournaments', tournaments);
  }, [tournaments]);

  useEffect(() => {
    saveLocal('friends', friends);
    saveLocal('friendRequests', friendRequests);
    saveLocal('notifications', notifications);
  }, [friends, friendRequests, notifications]);

  const signIn = useCallback(async () => {
    try {
      await signInWithGoogle();
      pushToast('success', 'Signed in with Google.');
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Sign-in cancelled.');
    }
  }, [pushToast]);

  const signOut = useCallback(async () => {
    await signOutUser();
    setProfile(createDefaultProfile(guestId, 'Typist', true));
    pushToast('info', 'Signed out.');
  }, [guestId, pushToast]);

  const syncProfilePatch = useCallback(
    async (nextProfile: UserProfile, changedKeys: string[]) => {
      if (!firebaseUser) return;
      try {
        await updateDoc(doc(db, 'users', firebaseUser.uid), {
          ...Object.fromEntries(changedKeys.map((k) => [k, nextProfile[k as keyof UserProfile]])),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${firebaseUser.uid}`);
      }
    },
    [firebaseUser],
  );

  const checkAndPersistAchievements = useCallback(
    async (candidateProfile: UserProfile, nextResults: TypingResult[], nextLessons: Record<string, LessonProgress>, nextGames: GameResult[], challengeDone: boolean) => {
      const langs = new Set<Language>(nextResults.map((r) => r.language));
      const lessonsCompleted = Object.values(nextLessons).filter((l) => l.completed).length;
      const shouldUnlock = evaluateUnlockedAchievements({
        bestWpm: candidateProfile.bestWpm,
        bestAccuracy: candidateProfile.bestAccuracy,
        totalTests: candidateProfile.totalTests,
        totalRaces: candidateProfile.totalRaces,
        raceWins: candidateProfile.raceWins,
        currentStreak: candidateProfile.currentStreak,
        languagesUsed: langs,
        lessonsCompleted,
        gamesCompleted: nextGames.length,
        challengesCompleted: challengeDone ? 1 : 0,
      });

      const newlyUnlocked = shouldUnlock.filter((id) => !unlockedAchievements.includes(id));
      if (newlyUnlocked.length > 0) {
        setUnlockedAchievements((prev) => Array.from(new Set([...prev, ...newlyUnlocked])));
        if (firebaseUser) {
          for (const achId of newlyUnlocked) {
            const docId = `${firebaseUser.uid}_${achId}`;
            setDoc(doc(db, 'userAchievements', docId), {
              uid: firebaseUser.uid,
              achievementId: achId,
              unlockedAt: serverTimestamp(),
            }).catch(() => {});
          }
        }
      }
      return newlyUnlocked;
    },
    [firebaseUser, unlockedAchievements],
  );

  const setLanguage = useCallback(
    (lang: Language) => {
      setProfile((prev) => {
        const next = { ...prev, language: lang };
        syncProfilePatch(next, ['language']).catch(() => {});
        return next;
      });
    },
    [syncProfilePatch],
  );

  const updateSettings = useCallback(
    async (patch: Partial<UserSettings>) => {
      const next = { ...settings, ...patch };
      setSettings(next);
      if (firebaseUser) {
        try {
          await updateDoc(doc(db, 'users', firebaseUser.uid, 'private', 'info'), {
            themeMode: next.themeMode,
            accentTheme: next.accentTheme,
            fontFamily: next.fontFamily,
            fontSize: next.fontSize,
            caretStyle: next.caretStyle,
            soundEnabled: next.soundEnabled,
            soundVolume: next.soundVolume,
            dailyGoalMinutes: next.dailyGoalMinutes,
            notificationsEnabled: next.notificationsEnabled,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          console.error('Failed to persist settings:', err);
        }
      }
    },
    [firebaseUser, settings],
  );

  const updateProfile = useCallback(
    async (patch: Partial<UserProfile>) => {
      const next = { ...profile, ...patch };
      setProfile(next);
      const allowed = Object.keys(patch).filter((k) =>
        ['username', 'bio', 'avatarUrl', 'language', 'isPublic', 'allowInvites'].includes(k),
      );
      if (allowed.length > 0) {
        await syncProfilePatch(next, allowed);
      }
      pushToast('success', t(next.language, 'success_saved'));
    },
    [profile, syncProfilePatch, pushToast],
  );

  const applyStreakAndXP = (prev: UserProfile, gainedXp: number, addedSeconds: number): UserProfile => {
    const today = new Date().toISOString().slice(0, 10);
    const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
    let streak = prev.currentStreak;
    if (prev.lastActiveDate === yesterday) streak = prev.currentStreak + 1;
    else if (prev.lastActiveDate !== today) streak = 1;

    const totalXp = prev.xp + gainedXp;
    const lvlInfo = calculateLevelFromXP(totalXp);

    return {
      ...prev,
      xp: totalXp,
      level: lvlInfo.level,
      totalTypingSeconds: prev.totalTypingSeconds + addedSeconds,
      currentStreak: streak,
      longestStreak: Math.max(prev.longestStreak, streak),
      lastActiveDate: today,
    };
  };

  const recordTypingTest: AppContextValue['recordTypingTest'] = useCallback(
    async (input) => {
      const xpEarned = calculateXP({
        wpm: input.wpm,
        accuracy: input.accuracy,
        durationSeconds: input.durationSeconds,
        source: 'test',
      });
      const id = `tr_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const result: TypingResult = {
        ...input,
        id,
        uid: profile.uid,
        xpEarned,
        createdAt: new Date().toISOString(),
      };
      const isNewRecord = input.wpm > profile.bestWpm;
      const nextResults = [result, ...typingResults].slice(0, 100);
      setTypingResults(nextResults);

      const totalTests = profile.totalTests + 1;
      const avgWpm = Math.round(
        nextResults.slice(0, 20).reduce((s, r) => s + r.wpm, 0) / Math.min(20, nextResults.length),
      );

      const baseUpdated = applyStreakAndXP(profile, xpEarned, input.durationSeconds);
      const nextProfile: UserProfile = {
        ...baseUpdated,
        bestWpm: Math.max(profile.bestWpm, input.wpm),
        avgWpm,
        bestAccuracy: Math.max(profile.bestAccuracy, input.accuracy),
        totalTests,
      };
      setProfile(nextProfile);

      if (firebaseUser) {
        try {
          await setDoc(doc(db, 'typingResults', id), {
            uid: firebaseUser.uid,
            mode: input.mode,
            subMode: input.subMode,
            language: input.language,
            difficulty: input.difficulty,
            wpm: Math.round(input.wpm),
            rawWpm: Math.round(input.rawWpm),
            accuracy: Number(input.accuracy),
            consistency: Number(input.consistency),
            correctChars: Math.round(input.correctChars),
            incorrectChars: Math.round(input.incorrectChars),
            extraChars: Math.round(input.extraChars),
            missedChars: Math.round(input.missedChars),
            durationSeconds: Math.max(1, Math.round(input.durationSeconds)),
            xpEarned,
            createdAt: serverTimestamp(),
          });
          await syncProfilePatch(nextProfile, [
            'xp', 'level', 'bestWpm', 'avgWpm', 'bestAccuracy', 'totalTests',
            'totalTypingSeconds', 'currentStreak', 'longestStreak', 'lastActiveDate',
          ]);
        } catch (err) {
          console.error('Failed saving typing result:', err);
        }
      }

      const newAchievements = await checkAndPersistAchievements(
        nextProfile,
        nextResults,
        lessonProgress,
        gameResults,
        dailyCompletedToday,
      );
      return { result, newAchievements, isNewRecord };
    },
    [profile, typingResults, firebaseUser, syncProfilePatch, checkAndPersistAchievements, lessonProgress, gameResults, dailyCompletedToday],
  );

  const recordLessonAttempt: AppContextValue['recordLessonAttempt'] = useCallback(
    async ({ lessonId, language, level, wpm, accuracy, passed, stars, durationSeconds }) => {
      const prev = lessonProgress[lessonId];
      const nextEntry: LessonProgress = {
        lessonId,
        language,
        level,
        completed: (prev?.completed ?? false) || passed,
        bestWpm: Math.max(prev?.bestWpm ?? 0, wpm),
        bestAccuracy: Math.max(prev?.bestAccuracy ?? 0, accuracy),
        stars: Math.max(prev?.stars ?? 0, stars),
        attempts: (prev?.attempts ?? 0) + 1,
        updatedAt: new Date().toISOString(),
      };
      const nextMap = { ...lessonProgress, [lessonId]: nextEntry };
      setLessonProgress(nextMap);

      const xpEarned = passed
        ? calculateXP({ wpm, accuracy, durationSeconds, source: 'lesson' })
        : 20;
      const nextProfile = applyStreakAndXP(profile, xpEarned, durationSeconds);
      setProfile(nextProfile);

      if (firebaseUser) {
        const docId = `${firebaseUser.uid}_${lessonId}`;
        try {
          await setDoc(doc(db, 'lessonProgress', docId), {
            uid: firebaseUser.uid,
            lessonId,
            language,
            level,
            completed: nextEntry.completed,
            bestWpm: nextEntry.bestWpm,
            bestAccuracy: nextEntry.bestAccuracy,
            stars: nextEntry.stars,
            attempts: nextEntry.attempts,
            updatedAt: serverTimestamp(),
          });
          await syncProfilePatch(nextProfile, ['xp', 'level', 'totalTypingSeconds', 'currentStreak', 'longestStreak', 'lastActiveDate']);
        } catch (err) {
          console.error('Lesson save error:', err);
        }
      }
      await checkAndPersistAchievements(nextProfile, typingResults, nextMap, gameResults, dailyCompletedToday);
    },
    [lessonProgress, profile, firebaseUser, syncProfilePatch, checkAndPersistAchievements, typingResults, gameResults, dailyCompletedToday],
  );

  const recordGameResult: AppContextValue['recordGameResult'] = useCallback(
    async (params) => {
      const id = `gm_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const entry: GameResult = {
        ...params,
        id,
        uid: profile.uid,
        username: profile.username,
        createdAt: new Date().toISOString(),
      };
      const nextGames = [entry, ...gameResults].slice(0, 60);
      setGameResults(nextGames);

      const xpEarned = calculateXP({
        wpm: params.wpm,
        accuracy: params.accuracy,
        durationSeconds: params.durationSeconds,
        source: 'game',
      });
      const base = applyStreakAndXP(profile, xpEarned, params.durationSeconds);
      const nextProfile = { ...base, gamesCompleted: profile.gamesCompleted + 1 };
      setProfile(nextProfile);

      if (firebaseUser) {
        try {
          await setDoc(doc(db, 'gameResults', id), {
            uid: firebaseUser.uid,
            gameId: params.gameId,
            difficulty: params.difficulty,
            language: params.language,
            score: Math.round(params.score),
            wpm: Math.round(params.wpm),
            accuracy: Number(params.accuracy),
            levelReached: Math.max(1, Math.round(params.levelReached)),
            comboMax: Math.round(params.comboMax),
            durationSeconds: Math.max(1, Math.round(params.durationSeconds)),
            createdAt: serverTimestamp(),
          });
          await syncProfilePatch(nextProfile, ['xp', 'level', 'gamesCompleted', 'totalTypingSeconds', 'currentStreak', 'longestStreak', 'lastActiveDate']);
        } catch (err) {
          console.error('Game result save error:', err);
        }
      }
      await checkAndPersistAchievements(nextProfile, typingResults, lessonProgress, nextGames, dailyCompletedToday);
    },
    [profile, gameResults, firebaseUser, syncProfilePatch, checkAndPersistAchievements, typingResults, lessonProgress, dailyCompletedToday],
  );

  const recordRaceOutcome: AppContextValue['recordRaceOutcome'] = useCallback(
    async (params) => {
      const isWin = params.placement === 1;
      const xpEarned = calculateXP({
        wpm: params.wpm,
        accuracy: params.accuracy,
        durationSeconds: params.durationSeconds,
        source: 'race',
        isWin,
      });
      const id = `rh_${params.raceId}_${profile.uid}`.replace(/[^a-zA-Z0-9_-]/g, '_');
      if (raceHistory.some((r) => r.raceId === params.raceId)) return;

      const entry: RaceHistoryItem = {
        id,
        ...params,
        uid: profile.uid,
        xpEarned,
        createdAt: new Date().toISOString(),
      };
      setRaceHistory((prev) => [entry, ...prev].slice(0, 60));

      const base = applyStreakAndXP(profile, xpEarned, params.durationSeconds);
      const nextProfile: UserProfile = {
        ...base,
        totalRaces: profile.totalRaces + 1,
        raceWins: profile.raceWins + (isWin ? 1 : 0),
        bestWpm: Math.max(profile.bestWpm, params.wpm),
        bestAccuracy: Math.max(profile.bestAccuracy, params.accuracy),
      };
      setProfile(nextProfile);

      if (firebaseUser) {
        try {
          await setDoc(doc(db, 'raceHistory', id), {
            raceId: params.raceId.replace(/[^a-zA-Z0-9_-]/g, '_'),
            uid: firebaseUser.uid,
            mode: params.mode,
            language: params.language,
            placement: params.placement,
            totalParticipants: params.totalParticipants,
            wpm: Math.round(params.wpm),
            accuracy: Number(params.accuracy),
            durationSeconds: Math.max(1, Math.round(params.durationSeconds)),
            xpEarned,
            createdAt: serverTimestamp(),
          });
          await syncProfilePatch(nextProfile, ['xp', 'level', 'totalRaces', 'raceWins', 'bestWpm', 'bestAccuracy', 'totalTypingSeconds', 'currentStreak', 'longestStreak', 'lastActiveDate']);
        } catch (err) {
          console.error('Race outcome save error:', err);
        }
      }
      await checkAndPersistAchievements(nextProfile, typingResults, lessonProgress, gameResults, dailyCompletedToday);
    },
    [profile, raceHistory, firebaseUser, syncProfilePatch, checkAndPersistAchievements, typingResults, lessonProgress, gameResults, dailyCompletedToday],
  );

  const completeDailyChallenge = useCallback(
    async (wpm: number, accuracy: number) => {
      const challenge = getDailyChallengeForToday(profile.language);
      setDailyCompletedToday(true);
      saveLocal('dailyDoneDate', challenge.date);
      const nextProfile = applyStreakAndXP(profile, challenge.xpReward, 30);
      setProfile(nextProfile);

      if (firebaseUser) {
        const docId = `${firebaseUser.uid}_${challenge.date}`;
        await setDoc(doc(db, 'challengeProgress', docId), {
          uid: firebaseUser.uid,
          challengeId: challenge.id,
          challengeDate: challenge.date,
          completed: true,
          wpm: Math.round(wpm),
          accuracy: Number(accuracy),
          completedAt: serverTimestamp(),
        }).catch(() => {});
        await syncProfilePatch(nextProfile, ['xp', 'level', 'currentStreak', 'longestStreak', 'lastActiveDate']);
      }
      await checkAndPersistAchievements(nextProfile, typingResults, lessonProgress, gameResults, true);
      pushToast('success', `Daily Challenge completed (+${challenge.xpReward} XP)!`);
    },
    [profile, firebaseUser, syncProfilePatch, checkAndPersistAchievements, typingResults, lessonProgress, gameResults, pushToast],
  );

  const sendFriendRequest = useCallback(
    async (targetUser: UserProfile) => {
      if (targetUser.uid === profile.uid) return;
      const id = `fr_${profile.uid}_${targetUser.uid}`.replace(/[^a-zA-Z0-9_-]/g, '_');
      const newReq: FriendRequest = {
        id,
        fromUid: profile.uid,
        fromUsername: profile.username,
        toUid: targetUser.uid,
        toUsername: targetUser.username,
        status: 'pending',
        createdAt: new Date().toISOString(),
      };
      setFriendRequests((prev) => [newReq, ...prev.filter((r) => r.id !== id)]);
      if (firebaseUser) {
        await setDoc(doc(db, 'friendRequests', id), {
          fromUid: firebaseUser.uid,
          fromUsername: profile.username,
          toUid: targetUser.uid,
          toUsername: targetUser.username,
          status: 'pending',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }).catch(() => {});
      }
      pushToast('success', `Friend request sent to ${targetUser.username}.`);
    },
    [profile, firebaseUser, pushToast],
  );

  const respondFriendRequest = useCallback(
    async (reqId: string, accept: boolean) => {
      const req = friendRequests.find((r) => r.id === reqId);
      setFriendRequests((prev) =>
        prev.map((r) => (r.id === reqId ? { ...r, status: accept ? 'accepted' : 'rejected' } : r)),
      );
      if (accept && req) {
        const otherUid = req.fromUid === profile.uid ? req.toUid : req.fromUid;
        const found = leaderboardUsers.find((u) => u.uid === otherUid) ??
          createDefaultProfile(otherUid, req.fromUsername, false);
        setFriends((prev) => (prev.some((f) => f.uid === found.uid) ? prev : [...prev, found]));
      }
      if (firebaseUser && req) {
        await updateDoc(doc(db, 'friendRequests', reqId), {
          status: accept ? 'accepted' : 'rejected',
          updatedAt: serverTimestamp(),
        }).catch(() => {});
      }
    },
    [friendRequests, profile.uid, leaderboardUsers, firebaseUser],
  );

  const removeFriend = useCallback(async (friendUid: string) => {
    setFriends((prev) => prev.filter((f) => f.uid !== friendUid));
    pushToast('info', 'Friend removed.');
  }, [pushToast]);

  const sendRaceInvite = useCallback(
    async (targetUid: string, roomCode: string) => {
      const id = `notif_${Date.now()}`;
      if (firebaseUser) {
        await setDoc(doc(db, 'notifications', id), {
          uid: targetUid,
          type: 'race_invite',
          title: 'Typing Race Invitation',
          message: `${profile.username} invited you to room ${roomCode}`,
          read: false,
          createdAt: serverTimestamp(),
        }).catch(() => {});
      }
      pushToast('success', `Invitation sent for room ${roomCode}.`);
    },
    [firebaseUser, profile.username, pushToast],
  );

  const joinTournament = useCallback(
    async (tournamentId: string) => {
      setTournaments((prev) =>
        prev.map((trItem) => {
          if (trItem.id !== tournamentId) return trItem;
          const parts = trItem.participants ?? [];
          if (parts.some((p) => p.uid === profile.uid)) return trItem;
          return {
            ...trItem,
            participantCount: trItem.participantCount + 1,
            participants: [
              ...parts,
              {
                uid: profile.uid,
                username: profile.username,
                bestWpm: 0,
                bestAccuracy: 0,
                score: 0,
                joinedAt: new Date().toISOString(),
              },
            ],
          };
        }),
      );
      if (firebaseUser) {
        await setDoc(doc(db, 'tournaments', tournamentId, 'participants', firebaseUser.uid), {
          uid: firebaseUser.uid,
          username: profile.username,
          bestWpm: 0,
          bestAccuracy: 0,
          score: 0,
          joinedAt: serverTimestamp(),
        }).catch(() => {});
      }
      pushToast('success', 'Registered for tournament!');
    },
    [profile.uid, profile.username, firebaseUser, pushToast],
  );

  const submitTournamentScore = useCallback(
    async (tournamentId: string, wpm: number, accuracy: number) => {
      const score = Math.round(wpm * (accuracy / 10));
      setTournaments((prev) =>
        prev.map((trItem) => {
          if (trItem.id !== tournamentId) return trItem;
          const parts = trItem.participants ?? [];
          const updated = parts.map((p) =>
            p.uid === profile.uid
              ? {
                  ...p,
                  bestWpm: Math.max(p.bestWpm, wpm),
                  bestAccuracy: Math.max(p.bestAccuracy, accuracy),
                  score: Math.max(p.score, score),
                }
              : p,
          );
          return { ...trItem, participants: updated };
        }),
      );
      if (firebaseUser) {
        await updateDoc(doc(db, 'tournaments', tournamentId, 'participants', firebaseUser.uid), {
          bestWpm: Math.round(wpm),
          bestAccuracy: Number(accuracy),
          score,
        }).catch(() => {});
      }
      pushToast('success', `Tournament score submitted: ${wpm} WPM (${accuracy}%).`);
    },
    [profile.uid, firebaseUser, pushToast],
  );

  const markNotificationsRead = useCallback(async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    if (firebaseUser) {
      for (const n of notifications.filter((item) => !item.read)) {
        updateDoc(doc(db, 'notifications', n.id), { read: true }).catch(() => {});
      }
    }
  }, [firebaseUser, notifications]);

  const submitReport = useCallback(
    async (targetUid: string, reason: string, details: string) => {
      const id = `rep_${Date.now()}`;
      const report: ReportItem = {
        id,
        reporterUid: profile.uid,
        targetUid,
        reason,
        details,
        status: 'open',
        createdAt: new Date().toISOString(),
      };
      setReports((prev) => [report, ...prev]);
      if (firebaseUser) {
        await setDoc(doc(db, 'reports', id), {
          reporterUid: firebaseUser.uid,
          targetUid,
          reason,
          details,
          status: 'open',
          createdAt: serverTimestamp(),
        }).catch(() => {});
      }
      pushToast('success', 'Report submitted for moderator review.');
    },
    [profile.uid, firebaseUser, pushToast],
  );

  const logAdminAction = useCallback(
    async (action: string, targetId: string, details: string) => {
      const id = `log_${Date.now()}`;
      const entry: AdminAuditLog = {
        id,
        adminUid: profile.uid,
        action,
        targetId,
        details,
        createdAt: new Date().toISOString(),
      };
      setAuditLogs((prev) => [entry, ...prev]);
      if (firebaseUser) {
        await setDoc(doc(db, 'adminAuditLogs', id), {
          adminUid: firebaseUser.uid,
          action,
          targetId,
          details,
          createdAt: serverTimestamp(),
        }).catch(() => {});
      }
    },
    [profile.uid, firebaseUser],
  );

  const adminToggleSuspend = useCallback(
    async (targetUid: string, suspend: boolean) => {
      if (!isAdmin) return;
      setLeaderboardUsers((prev) =>
        prev.map((u) => (u.uid === targetUid ? { ...u, isSuspended: suspend } : u)),
      );
      if (firebaseUser) {
        await updateDoc(doc(db, 'users', targetUid), {
          isSuspended: suspend,
          updatedAt: serverTimestamp(),
        }).catch(() => {});
      }
      await logAdminAction(suspend ? 'SUSPEND_USER' : 'RESTORE_USER', targetUid, `Set isSuspended=${suspend}`);
      pushToast('success', suspend ? 'User suspended.' : 'User restored.');
    },
    [isAdmin, firebaseUser, logAdminAction, pushToast],
  );

  const adminCreateTournament = useCallback(
    async (input: { title: string; description: string; language: Language; difficulty: Difficulty; maxParticipants: number; startTime: string }) => {
      if (!isAdmin) return;
      const id = `tourney_${Date.now()}`;
      const created: Tournament = {
        id,
        ...input,
        status: 'upcoming',
        participantCount: 0,
        creatorUid: profile.uid,
        winnerUid: '',
        createdAt: new Date().toISOString(),
        participants: [],
      };
      setTournaments((prev) => [created, ...prev]);
      if (firebaseUser) {
        await setDoc(doc(db, 'tournaments', id), {
          ...input,
          status: 'upcoming',
          participantCount: 0,
          creatorUid: firebaseUser.uid,
          winnerUid: '',
          createdAt: serverTimestamp(),
        }).catch(() => {});
      }
      await logAdminAction('CREATE_TOURNAMENT', id, input.title);
      pushToast('success', 'Tournament created.');
    },
    [isAdmin, profile.uid, firebaseUser, logAdminAction, pushToast],
  );

  const adminSaveContent = useCallback(
    async (input: { kind: 'lesson' | 'text' | 'config'; language: Language; title: string; content: string }) => {
      if (!isAdmin) return;
      const id = `cnt_${Date.now()}`;
      const item: AdminContentItem = {
        id,
        ...input,
        updatedBy: profile.uid,
        updatedAt: new Date().toISOString(),
      };
      setAdminContent((prev) => [item, ...prev]);
      if (firebaseUser) {
        await setDoc(doc(db, 'adminContent', id), {
          ...input,
          updatedBy: firebaseUser.uid,
          updatedAt: serverTimestamp(),
        }).catch(() => {});
      }
      await logAdminAction('PUBLISH_CONTENT', id, `${input.kind}: ${input.title}`);
      pushToast('success', 'Content published.');
    },
    [isAdmin, profile.uid, firebaseUser, logAdminAction, pushToast],
  );

  const adminResolveReport = useCallback(
    async (reportId: string, status: 'reviewed' | 'resolved') => {
      if (!isAdmin) return;
      setReports((prev) => prev.map((r) => (r.id === reportId ? { ...r, status } : r)));
      if (firebaseUser) {
        await updateDoc(doc(db, 'reports', reportId), { status }).catch(() => {});
      }
      await logAdminAction('RESOLVE_REPORT', reportId, `status=${status}`);
      pushToast('success', `Report marked ${status}.`);
    },
    [isAdmin, firebaseUser, logAdminAction, pushToast],
  );

  const navigateToRaceWithCode = useCallback((code: string) => {
    setActiveRoomCodeToJoin(code);
    setActiveSection('race');
  }, []);

  const tr = useCallback((key: string) => t(profile.language, key), [profile.language]);

  const value: AppContextValue = {
    authReady,
    firebaseUser,
    profile,
    settings,
    language: profile.language,
    activeSection,
    setActiveSection,
    setLanguage,
    updateSettings,
    updateProfile,
    signIn,
    signOut,
    isAdmin,
    typingResults,
    lessonProgress,
    gameResults,
    raceHistory,
    unlockedAchievements,
    dailyCompletedToday,
    tournaments,
    leaderboardUsers: useMemo(() => {
      const list = [...leaderboardUsers];
      if (!list.some((u) => u.uid === profile.uid)) {
        list.push(profile);
      } else {
        return list.map((u) => (u.uid === profile.uid ? profile : u));
      }
      return list;
    }, [leaderboardUsers, profile]),
    friends,
    friendRequests,
    notifications,
    reports,
    auditLogs,
    adminContent,
    recordTypingTest,
    recordLessonAttempt,
    recordGameResult,
    recordRaceOutcome,
    completeDailyChallenge,
    sendFriendRequest,
    respondFriendRequest,
    removeFriend,
    sendRaceInvite,
    joinTournament,
    submitTournamentScore,
    markNotificationsRead,
    submitReport,
    adminToggleSuspend,
    adminCreateTournament,
    adminSaveContent,
    adminResolveReport,
    activeRoomCodeToJoin,
    setActiveRoomCodeToJoin,
    navigateToRaceWithCode,
    activeCustomChallengeText,
    setActiveCustomChallengeText,
    toasts,
    pushToast,
    dismissToast,
    tr,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
