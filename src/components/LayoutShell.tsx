import React, { useState } from 'react';
import {
  Activity,
  Award,
  BarChart3,
  Bell,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Flag,
  Gamepad2,
  Globe,
  Home,
  Keyboard,
  LogIn,
  LogOut,
  Menu,
  ShieldAlert,
  Settings,
  Swords,
  Trophy,
  User,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { Language, SectionId } from '../types/typeverse';

interface NavItem {
  id: SectionId;
  labelKey: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', labelKey: 'nav_dashboard', icon: Home },
  { id: 'test', labelKey: 'nav_test', icon: Keyboard },
  { id: 'race', labelKey: 'nav_race', icon: Flag },
  { id: 'lobby', labelKey: 'nav_lobby', icon: Swords },
  { id: 'learning', labelKey: 'nav_learning', icon: BookOpen },
  { id: 'games', labelKey: 'nav_games', icon: Gamepad2 },
  { id: 'tournaments', labelKey: 'nav_tournaments', icon: Trophy },
  { id: 'leaderboard', labelKey: 'nav_leaderboard', icon: BarChart3 },
  { id: 'friends', labelKey: 'nav_friends', icon: Users },
  { id: 'achievements', labelKey: 'nav_achievements', icon: Award },
  { id: 'statistics', labelKey: 'nav_statistics', icon: Activity },
  { id: 'profile', labelKey: 'nav_profile', icon: User },
  { id: 'settings', labelKey: 'nav_settings', icon: Settings },
];

export const LayoutShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    profile,
    language,
    setLanguage,
    activeSection,
    setActiveSection,
    firebaseUser,
    signIn,
    signOut,
    isAdmin,
    notifications,
    markNotificationsRead,
    navigateToRaceWithCode,
    toasts,
    dismissToast,
    tr,
  } = useApp();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleNav = (id: SectionId) => {
    setActiveSection(id);
    setMobileOpen(false);
  };

  return (
    <div className="min-h-screen flex overflow-x-hidden bg-[#F4F5F7] dark:bg-[#111215] text-zinc-900 dark:text-zinc-100 transition-colors">
      {/* Mobile Sidebar Overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 lg:hidden"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen flex flex-col border-r border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#16181D] transition-all duration-200 ${
          collapsed ? 'w-[72px]' : 'w-64'
        } ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        <div className="h-16 px-4 flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800/90 shrink-0">
          <button
            type="button"
            onClick={() => handleNav('dashboard')}
            className="flex items-center gap-2.5 text-left focus-visible:outline-2 focus-visible:outline-[var(--accent-color)] rounded-md"
          >
            <div
              className="w-8 h-8 rounded-md flex items-center justify-center font-display font-bold text-sm shrink-0"
              style={{ backgroundColor: 'var(--accent-color)', color: '#111215' }}
            >
              TV
            </div>
            {!collapsed && (
              <span className="font-display font-bold text-lg tracking-tight whitespace-nowrap">
                TYPEVERSE
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="hidden lg:inline-flex p-1.5 rounded-md text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800"
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation menu"
            className="lg:hidden p-1.5 rounded-md text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-1" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                title={collapsed ? tr(item.labelKey) : undefined}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-zinc-900 text-white dark:bg-[#23262F] dark:text-[var(--accent-color)]'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800/60'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {!collapsed && <span className="truncate">{tr(item.labelKey)}</span>}
              </button>
            );
          })}

          {isAdmin && (
            <div className="pt-2 mt-2 border-t border-zinc-200 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => handleNav('admin')}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  activeSection === 'admin'
                    ? 'bg-zinc-900 text-white dark:bg-[#23262F] dark:text-[var(--accent-color)]'
                    : 'text-amber-600 dark:text-amber-400 hover:bg-zinc-100 dark:hover:bg-zinc-800/60'
                }`}
              >
                <ShieldAlert className="w-4 h-4 shrink-0" />
                {!collapsed && <span className="truncate">{tr('nav_admin')}</span>}
              </button>
            </div>
          )}
        </nav>

        {!collapsed && (
          <div className="p-3 border-t border-zinc-200 dark:border-zinc-800/90 text-xs text-zinc-500 dark:text-zinc-400">
            <div className="flex items-center justify-between tabular-nums">
              <span>{tr('dash_level')} {profile.level}</span>
              <span>{profile.xp} XP</span>
            </div>
          </div>
        )}
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar Contract: 3 clean zones */}
        <header className="sticky top-0 z-30 h-16 px-3 sm:px-6 lg:px-8 flex items-center justify-between gap-2 sm:gap-4 border-b border-zinc-200 dark:border-zinc-800/90 bg-white/95 dark:bg-[#111215]/95">
          {/* Zone 1: Mobile trigger + Active View Title */}
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-lg border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="hidden sm:block text-sm font-medium text-zinc-500 dark:text-zinc-400 truncate">
              <span>TYPEVERSE</span>
              <span className="mx-2" aria-hidden="true">/</span>
              <span className="text-zinc-900 dark:text-zinc-100 font-semibold">
                {tr(
                  activeSection === 'admin'
                    ? 'nav_admin'
                    : NAV_ITEMS.find((n) => n.id === activeSection)?.labelKey ?? 'nav_dashboard',
                )}
              </span>
            </div>
          </div>

          {/* Zone 2: Language Switcher */}
          <div className="flex items-center gap-0.5 sm:gap-1 p-1 rounded-lg bg-zinc-100 dark:bg-[#191B20] border border-zinc-200 dark:border-zinc-800 shrink-0" role="group" aria-label="Language selector">
            <Globe className="w-3.5 h-3.5 mx-1.5 text-zinc-500 hidden sm:block" />
            {(['en', 'ru', 'uz'] as Language[]).map((lng) => (
              <button
                key={lng}
                type="button"
                onClick={() => setLanguage(lng)}
                className={`px-2 sm:px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  language === lng
                    ? 'bg-zinc-900 text-white dark:bg-[var(--accent-color)] dark:text-[#111215]'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
                }`}
              >
                {lng.toUpperCase()}
              </button>
            ))}
          </div>

          {/* Zone 3: Notifications + Profile / Auth */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0 relative">
            <button
              type="button"
              onClick={() => {
                setNotifOpen((o) => !o);
                setProfileMenuOpen(false);
              }}
              aria-label={tr('notifications')}
              className="relative p-2 rounded-lg border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-[#191B20] text-zinc-700 dark:text-zinc-300"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span
                  className="absolute -top-1 -right-1 w-4 h-4 rounded-full text-[10px] font-bold flex items-center justify-center tabular-nums"
                  style={{ backgroundColor: 'var(--accent-color)', color: '#111215' }}
                >
                  {unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 top-12 w-80 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#191B20] shadow-xl p-3 z-50">
                <div className="flex items-center justify-between pb-2 mb-2 border-b border-zinc-200 dark:border-zinc-800">
                  <span className="text-xs font-semibold">{tr('notifications')}</span>
                  {notifications.length > 0 && (
                    <button
                      type="button"
                      onClick={() => markNotificationsRead()}
                      className="text-xs text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
                    >
                      {tr('mark_all_read')}
                    </button>
                  )}
                </div>
                {notifications.length === 0 ? (
                  <p className="text-xs text-zinc-500 py-4 text-center">{tr('no_notifications')}</p>
                ) : (
                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {notifications.map((n) => (
                      <div
                        key={n.id}
                        className={`p-2 rounded-lg border text-xs ${
                          n.read
                            ? 'border-zinc-200 dark:border-zinc-800 opacity-75'
                            : 'border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-[#202329]'
                        }`}
                      >
                        <div className="font-semibold">{n.title}</div>
                        <div className="text-zinc-500 dark:text-zinc-400 mt-0.5">{n.message}</div>
                        {n.roomCode && (
                          <button
                            type="button"
                            onClick={() => {
                              setNotifOpen(false);
                              navigateToRaceWithCode(n.roomCode!);
                            }}
                            className="mt-1.5 text-xs font-semibold underline"
                            style={{ color: 'var(--accent-color)' }}
                          >
                            {tr('lobby_join')} ({n.roomCode})
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {firebaseUser ? (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setProfileMenuOpen((o) => !o);
                    setNotifOpen(false);
                  }}
                  className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-[#191B20]"
                >
                  <img
                    src={profile.avatarUrl}
                    alt={profile.username}
                    referrerPolicy="no-referrer"
                    className="w-7 h-7 rounded-md object-cover bg-zinc-800"
                  />
                  <span className="hidden sm:inline text-sm font-medium max-w-[120px] truncate">
                    {profile.username}
                  </span>
                </button>
                {profileMenuOpen && (
                  <div className="absolute right-0 top-12 w-52 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#191B20] shadow-xl p-1.5 z-50">
                    <button
                      type="button"
                      onClick={() => {
                        setProfileMenuOpen(false);
                        handleNav('profile');
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 text-sm rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 text-left"
                    >
                      <User className="w-4 h-4" />
                      <span>{tr('nav_profile')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setProfileMenuOpen(false);
                        handleNav('settings');
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 text-sm rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 text-left"
                    >
                      <Settings className="w-4 h-4" />
                      <span>{tr('nav_settings')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setProfileMenuOpen(false);
                        signOut();
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 text-sm rounded-lg text-red-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-left"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>{tr('sign_out')}</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={signIn}
                className="flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-opacity hover:opacity-90"
                style={{ backgroundColor: 'var(--accent-color)', color: '#111215' }}
              >
                <LogIn className="w-3.5 h-3.5" />
                <span className="sm:hidden">Sign in</span>
                <span className="hidden sm:inline">{tr('sign_in_google')}</span>
              </button>
            )}
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 p-4 lg:p-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>

        {/* Toast Notifications */}
        <div className="fixed bottom-4 right-4 z-50 space-y-2 max-w-sm" aria-live="polite">
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#1E2026] shadow-lg text-sm"
            >
              <span>{toast.message}</span>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                aria-label="Dismiss notification"
                className="text-zinc-400 hover:text-zinc-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
