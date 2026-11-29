'use client';

import React, { useState } from 'react';
import {
  Menu,
  Search,
  Calendar,
  ChevronDown,
  ArrowLeft,
  Sun,
  Moon,
  Sparkles,
  Bell,
  CheckCircle2,
} from 'lucide-react';
import { useTheme } from '@/lib/theme-context';
import { useAcademic } from '@/lib/academic-context';
import { sampleNotices } from '@/lib/data/initial-data';

interface HeaderProps {
  pageTitle?: string;
  pageSubtitle?: string;
}

export const Header: React.FC<HeaderProps> = ({
  pageTitle = 'Student Profile',
  pageSubtitle = 'Complete student information and academic details',
}) => {
  const { theme, setTheme } = useTheme();
  const {
    currentSession,
    setCurrentSession,
    sessions,
    globalSearch,
    setGlobalSearch,
    currentUser,
    sidebarCollapsed,
    setSidebarCollapsed,
    setActiveView,
  } = useAcademic();

  const [showSessionMenu, setShowSessionMenu] = useState(false);
  const [showNotificationMenu, setShowNotificationMenu] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);

  return (
    <div className="sticky top-0 z-30 px-4 sm:px-6 pt-3 pb-2 transition-all duration-300">
      <header className="glass-island-header rounded-3xl flex items-center justify-between px-4 sm:px-6 py-2.5 transition-all duration-300 shadow-xl">
        {/* Left: Sidebar Toggle & Page Info */}
        <div className="flex items-center space-x-3 sm:space-x-4">
          <button
            onClick={() => setSidebarCollapsed((prev) => !prev)}
            className="p-2 rounded-2xl glass-pill hover:scale-105 active:scale-95 transition-all text-[var(--text-main)]"
            title={sidebarCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
            aria-label="Toggle navigation sidebar"
          >
            <Menu className="w-5 h-5" />
          </button>

          <div className="min-w-0">
            <h1 className="text-sm sm:text-base lg:text-lg font-black tracking-tight text-[var(--text-main)] truncate max-w-[140px] sm:max-w-xs md:max-w-none">
              {pageTitle}
            </h1>
            <p className="hidden md:block text-[11px] text-[var(--text-muted)] font-medium truncate">
              {pageSubtitle}
            </p>
          </div>
        </div>

        {/* Center: Apple-style Floating Search Bar (As seen in Screenshot 2) */}
        <div className="hidden lg:flex items-center flex-1 max-w-md mx-6">
          <div className="relative w-full group">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-muted)] group-focus-within:text-[var(--primary)] transition-colors" />
            <input
              type="text"
              placeholder="Search students, fees, or reports..."
              value={globalSearch}
              onChange={(e) => setGlobalSearch(e.target.value)}
              className="w-full pl-10 pr-16 py-2 text-xs rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)] focus:border-transparent transition-all shadow-inner"
            />
            <kbd className="absolute right-3 top-1/2 -translate-y-1/2 px-1.5 py-0.5 text-[9px] font-mono rounded-md bg-black/5 dark:bg-white/10 text-[var(--text-muted)] border border-[var(--border-subtle)]">
              ⌘K
            </kbd>
          </div>
        </div>

        {/* Right: Actions, Sessions, Themes, Notifications, User */}
        <div className="flex items-center space-x-2 sm:space-x-3">
          {/* Session Selector Pill */}
          <div className="relative">
            <button
              onClick={() => setShowSessionMenu(!showSessionMenu)}
              className="glass-pill flex items-center space-x-1 sm:space-x-1.5 px-2 sm:px-3 py-1.5 rounded-2xl text-xs font-bold text-[var(--text-main)] hover:border-[var(--primary)]"
            >
              <Calendar className="w-3.5 h-3.5 text-[var(--primary)]" />
              <span className="hidden sm:inline">{currentSession}</span>
              <span className="sm:hidden">{currentSession.slice(-5)}</span>
              <ChevronDown className="w-3 h-3 text-[var(--text-muted)]" />
            </button>

            {showSessionMenu && (
              <div className="absolute right-0 mt-2 w-36 rounded-2xl glass-floating py-1.5 z-50 shadow-2xl border border-[var(--border-subtle)] animate-fade-in">
                {sessions.map((s) => (
                  <button
                    key={s}
                    onClick={() => {
                      setCurrentSession(s);
                      setShowSessionMenu(false);
                    }}
                    className={`w-full px-3 py-1.5 text-left text-xs font-medium flex items-center justify-between hover:bg-black/5 dark:hover:bg-white/10 transition-colors ${
                      s === currentSession ? 'text-[var(--primary)] font-bold' : 'text-[var(--text-main)]'
                    }`}
                  >
                    <span>{s}</span>
                    {s === currentSession && <CheckCircle2 className="w-3.5 h-3.5" />}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Back Button Pill */}
          <button
            onClick={() => setActiveView('dashboard')}
            className="hidden md:flex glass-pill items-center space-x-1 px-3 py-1.5 rounded-2xl text-xs font-bold text-[var(--text-main)]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back</span>
          </button>

          {/* Floating Theme Switcher Pill (White -> Hybrid Aurora -> Ocean) */}
          <div className="flex items-center glass-pill p-1 rounded-2xl shadow-inner">
            <button
              onClick={() => setTheme('white')}
              className={`p-1.5 rounded-xl transition-all ${
                theme === 'white'
                  ? 'bg-amber-100 text-amber-600 shadow-md scale-105'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
              }`}
              title="Premium White Theme"
              aria-label="Switch to Premium White theme"
            >
              <Sun className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setTheme('aurora')}
              className={`p-1.5 rounded-xl transition-all ${
                theme === 'aurora'
                  ? 'bg-gradient-to-r from-teal-500 to-emerald-400 text-white shadow-lg shadow-teal-500/30 scale-105'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
              }`}
              title="Hybrid Aurora Theme (Green + Blue)"
              aria-label="Switch to Hybrid Aurora theme"
            >
              <Sparkles className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setTheme('ocean')}
              className={`p-1.5 rounded-xl transition-all ${
                theme === 'ocean'
                  ? 'bg-gradient-to-r from-sky-500 to-blue-500 text-white shadow-lg shadow-sky-500/30 scale-105'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
              }`}
              title="Ocean Theme (Blue)"
              aria-label="Switch to Ocean Blue theme"
            >
              <Moon className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Notifications Dropdown Pill */}
          <div className="relative">
            <button
              onClick={() => setShowNotificationMenu(!showNotificationMenu)}
              className="glass-pill relative p-2 rounded-2xl text-[var(--text-main)] hover:scale-105 active:scale-95 transition-all"
              aria-label="View notifications"
            >
              <Bell className="w-4 h-4" />
              <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-gradient-to-tr from-rose-500 to-red-400 text-white text-[9px] font-black rounded-full flex items-center justify-center shadow-lg shadow-rose-500/50 animate-pulse">
                3
              </span>
            </button>

            {showNotificationMenu && (
              <div className="absolute right-0 mt-2 w-80 rounded-3xl glass-floating p-4 z-50 shadow-2xl border border-[var(--border-subtle)] animate-fade-in">
                <div className="flex items-center justify-between pb-2 mb-2 border-b border-[var(--border-subtle)]">
                  <span className="font-extrabold text-xs text-[var(--text-main)]">Notifications & Notices</span>
                  <span className="text-[10px] text-[var(--primary)] font-bold cursor-pointer hover:underline">Mark all read</span>
                </div>
                <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                  {sampleNotices.map((n) => (
                    <div
                      key={n.id}
                      className="p-2.5 rounded-2xl bg-black/5 dark:bg-white/5 hover:bg-black/10 dark:hover:bg-white/10 transition-colors cursor-pointer border border-[var(--border-subtle)]"
                    >
                      <div className="flex items-center justify-between text-[11px] font-bold text-[var(--text-main)]">
                        <span className="truncate pr-2">{n.title}</span>
                        <span className="text-[9px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 font-black">
                          {n.targetRole}
                        </span>
                      </div>
                      <p className="text-[10px] text-[var(--text-muted)] mt-1 line-clamp-2">
                        {n.content}
                      </p>
                      <span className="text-[9px] text-[var(--text-muted)] block mt-1 font-mono">{n.date}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* User Profile Pill */}
          <div className="relative">
            <button
              onClick={() => setShowUserMenu(!showUserMenu)}
              className="glass-pill flex items-center space-x-2 pl-1.5 pr-2.5 py-1 rounded-2xl text-[var(--text-main)] hover:border-[var(--primary)] transition-all"
            >
              <div className="w-7 h-7 rounded-xl bg-gradient-to-tr from-[var(--primary)] to-[var(--secondary)] text-white font-black text-xs flex items-center justify-center shadow-md">
                MS
              </div>
              <div className="hidden xl:block text-left">
                <p className="text-xs font-bold leading-tight text-[var(--text-main)]">{currentUser.name}</p>
                <p className="text-[10px] text-emerald-400 font-bold leading-tight">Super Admin</p>
              </div>
              <ChevronDown className="w-3 h-3 text-[var(--text-muted)] hidden xl:block" />
            </button>

            {showUserMenu && (
              <div className="absolute right-0 mt-2 w-48 rounded-2xl glass-floating py-2 z-50 shadow-2xl border border-[var(--border-subtle)] text-xs text-[var(--text-main)] animate-fade-in">
                <div className="px-3.5 py-2 border-b border-[var(--border-subtle)]">
                  <p className="font-bold">{currentUser.name}</p>
                  <p className="text-[10px] text-[var(--text-muted)] truncate">{currentUser.email}</p>
                </div>
                <button
                  onClick={() => {
                    setActiveView('admin-settings');
                    setShowUserMenu(false);
                  }}
                  className="w-full px-3.5 py-2 text-left hover:bg-black/5 dark:hover:bg-white/10 transition-colors font-medium flex items-center gap-2"
                >
                  School Settings
                </button>
                <button
                  onClick={() => {
                    setActiveView('my-profile');
                    setShowUserMenu(false);
                  }}
                  className="w-full px-3.5 py-2 text-left hover:bg-black/5 dark:hover:bg-white/10 transition-colors font-medium flex items-center gap-2"
                >
                  My Profile
                </button>
                <button
                  onClick={() => {
                    alert('Session logged out safely (Demo mode)');
                    setShowUserMenu(false);
                  }}
                  className="w-full px-3.5 py-2 text-left text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 font-bold flex items-center gap-2 transition-colors"
                >
                  Logout
                </button>
              </div>
            )}
          </div>
        </div>
      </header>
    </div>
  );
};
