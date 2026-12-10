export type Language = 'en' | 'ru' | 'uz';

export type SectionId =
  | 'dashboard'
  | 'test'
  | 'race'
  | 'lobby'
  | 'learning'
  | 'games'
  | 'tournaments'
  | 'leaderboard'
  | 'friends'
  | 'achievements'
  | 'statistics'
  | 'profile'
  | 'settings'
  | 'admin';

export type TypingMode = 'time' | 'words' | 'custom' | 'quote' | 'practice' | 'endless';
export type Difficulty = 'easy' | 'medium' | 'hard';
export type LessonLevel = 'beginner' | 'elementary' | 'intermediate' | 'advanced' | 'professional';
export type GameId = 'space_shooter' | 'typing_race' | 'word_attack' | 'balloon_pop' | 'survival';
export type RaceMode = 'quick' | 'private' | 'public' | 'friends' | 'bot';
export type ThemeMode = 'dark' | 'light';
export type AccentTheme = 'lime' | 'amber' | 'cyan' | 'rose';
export type CaretStyle = 'line' | 'block' | 'underline';

export interface UserProfile {
  uid: string;
  username: string;
  avatarUrl: string;
  bio: string;
  language: Language;
  level: number;
  xp: number;
  bestWpm: number;
  avgWpm: number;
  bestAccuracy: number;
  totalTests: number;
  totalRaces: number;
  raceWins: number;
  gamesCompleted: number;
  totalTypingSeconds: number;
  currentStreak: number;
  longestStreak: number;
  lastActiveDate: string;
  isPublic: boolean;
  allowInvites: boolean;
  isSuspended: boolean;
  role: 'user' | 'moderator' | 'admin';
  isGuest?: boolean;
}

export interface UserSettings {
  themeMode: ThemeMode;
  accentTheme: AccentTheme;
  fontFamily: 'JetBrains Mono' | 'Outfit' | 'Plus Jakarta Sans';
  fontSize: 'sm' | 'md' | 'lg' | 'xl';
  caretStyle: CaretStyle;
  soundEnabled: boolean;
  soundVolume: number;
  dailyGoalMinutes: number;
  notificationsEnabled: boolean;
  punctuation: boolean;
  numbers: boolean;
  capitals: boolean;
}

export interface TypingResult {
  id: string;
  uid: string;
  mode: TypingMode;
  subMode: string;
  language: Language;
  difficulty: Difficulty;
  wpm: number;
  rawWpm: number;
  accuracy: number;
  consistency: number;
  correctChars: number;
  incorrectChars: number;
  extraChars: number;
  missedChars: number;
  durationSeconds: number;
  xpEarned: number;
  mistypedKeys?: Record<string, number>;
  wpmTimeline?: number[];
  createdAt: string;
}

export interface LessonDef {
  id: string;
  order: number;
  language: Language;
  level: LessonLevel;
  title: string;
  description: string;
  fingerGuide: string;
  targetKeys: string[];
  text: string;
  minWpm: number;
  minAccuracy: number;
}

export interface LessonProgress {
  lessonId: string;
  language: Language;
  level: LessonLevel;
  completed: boolean;
  bestWpm: number;
  bestAccuracy: number;
  stars: number;
  attempts: number;
  updatedAt: string;
}

export interface GameResult {
  id: string;
  uid: string;
  username?: string;
  gameId: GameId;
  difficulty: Difficulty;
  language: Language;
  score: number;
  wpm: number;
  accuracy: number;
  levelReached: number;
  comboMax: number;
  durationSeconds: number;
  createdAt: string;
}

export interface RaceParticipant {
  id: string;
  uid: string;
  username: string;
  avatarUrl: string;
  isBot: boolean;
  botTargetWpm?: number;
  ready: boolean;
  progress: number; // 0..100
  typedLength: number;
  wpm: number;
  accuracy: number;
  mistakes: number;
  finished: boolean;
  finishTimeMs: number | null;
  placement: number | null;
  connected: boolean;
}

export interface RaceChatMessage {
  id: string;
  senderUid: string;
  senderName: string;
  text: string;
  timestamp: string;
  isSystem?: boolean;
}

export interface RaceRoom {
  id: string;
  code: string;
  name: string;
  mode: RaceMode;
  isPublic: boolean;
  hostUid: string;
  language: Language;
  difficulty: Difficulty;
  maxPlayers: number;
  status: 'waiting' | 'countdown' | 'racing' | 'finished';
  countdownValue: number;
  text: string;
  startedAt: number | null;
  participants: RaceParticipant[];
  chat: RaceChatMessage[];
}

export interface RaceHistoryItem {
  id: string;
  raceId: string;
  uid: string;
  mode: RaceMode;
  language: Language;
  placement: number;
  totalParticipants: number;
  wpm: number;
  accuracy: number;
  durationSeconds: number;
  xpEarned: number;
  createdAt: string;
}

export interface AchievementDef {
  id: string;
  titleKey: string;
  descKey: string;
  xpReward: number;
  category: 'speed' | 'accuracy' | 'race' | 'streak' | 'mastery';
}

export interface Tournament {
  id: string;
  title: string;
  description: string;
  language: Language;
  difficulty: Difficulty;
  status: 'upcoming' | 'active' | 'completed';
  maxParticipants: number;
  participantCount: number;
  startTime: string;
  creatorUid: string;
  winnerUid: string;
  createdAt: string;
  participants?: TournamentParticipant[];
}

export interface TournamentParticipant {
  uid: string;
  username: string;
  bestWpm: number;
  bestAccuracy: number;
  score: number;
  joinedAt: string;
}

export interface FriendRequest {
  id: string;
  fromUid: string;
  fromUsername: string;
  toUid: string;
  toUsername: string;
  status: 'pending' | 'accepted' | 'rejected';
  createdAt: string;
}

export interface NotificationItem {
  id: string;
  uid: string;
  type: 'race_invite' | 'friend_request' | 'achievement' | 'tournament' | 'system';
  title: string;
  message: string;
  roomCode?: string;
  read: boolean;
  createdAt: string;
}

export interface ReportItem {
  id: string;
  reporterUid: string;
  targetUid: string;
  reason: string;
  details: string;
  status: 'open' | 'reviewed' | 'resolved';
  createdAt: string;
}

export interface AdminAuditLog {
  id: string;
  adminUid: string;
  action: string;
  targetId: string;
  details: string;
  createdAt: string;
}

export interface AdminContentItem {
  id: string;
  kind: 'lesson' | 'text' | 'config';
  language: Language;
  title: string;
  content: string;
  updatedBy: string;
  updatedAt: string;
}
