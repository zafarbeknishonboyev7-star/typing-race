/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { LayoutShell } from './components/LayoutShell';
import { DashboardView } from './components/DashboardView';
import { TypingTestView } from './components/TypingTestView';
import { TypingRaceView } from './components/TypingRaceView';
import { LobbyView } from './components/LobbyView';
import { LearningCenterView } from './components/LearningCenterView';
import { GamesView } from './components/GamesView';
import { TournamentsView } from './components/TournamentsView';
import { LeaderboardView } from './components/LeaderboardView';
import { FriendsView } from './components/FriendsView';
import { AchievementsView } from './components/AchievementsView';
import { StatisticsView } from './components/StatisticsView';
import { ProfileView } from './components/ProfileView';
import { SettingsView } from './components/SettingsView';
import { AdminView } from './components/AdminView';

const SectionRouter: React.FC = () => {
  const { activeSection } = useApp();

  switch (activeSection) {
    case 'dashboard':
      return <DashboardView />;
    case 'test':
      return <TypingTestView />;
    case 'race':
      return <TypingRaceView />;
    case 'lobby':
      return <LobbyView />;
    case 'learning':
      return <LearningCenterView />;
    case 'games':
      return <GamesView />;
    case 'tournaments':
      return <TournamentsView />;
    case 'leaderboard':
      return <LeaderboardView />;
    case 'friends':
      return <FriendsView />;
    case 'achievements':
      return <AchievementsView />;
    case 'statistics':
      return <StatisticsView />;
    case 'profile':
      return <ProfileView />;
    case 'settings':
      return <SettingsView />;
    case 'admin':
      return <AdminView />;
    default:
      return <DashboardView />;
  }
};

export default function App() {
  return (
    <AppProvider>
      <LayoutShell>
        <SectionRouter />
      </LayoutShell>
    </AppProvider>
  );
}
