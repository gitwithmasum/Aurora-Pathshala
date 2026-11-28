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
    <header className="glass-header sticky top-0 z-30 flex items-center justify-between px-4 sm:px-6 py-3 transition-colors duration-200">
      {/* Left: Sidebar Toggle & Page Info */}
      <div className="flex items-center space-x-3 sm:space-x-4">
        <button
          onClick={() => setSidebarCollapsed((prev) => !prev)}
          className="p-2 rounded-xl hover:bg-black/5 dark:hover:bg-white/10 transition-colors text-[var(--text-main)]"
          title={sidebarCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
          aria-label="Toggle navigation sidebar"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div>
          <h1 className="text-lg sm:text-xl font-bold tracking-tight text-[var(--text-main)] flex items-center gap-2">
            {pageTitle}
          </h1>
          <p className="hidden sm:block text-xs text-[var(--text-muted)] font-medium">
            {pageSubtitle}
          </p>
        </div>
      </div>

      {/* Center: Global Search Bar */}
      <div className="hidden lg:flex items-center flex-1 max-w-md mx-6">
        <div className="relative w-full">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-muted)]" />
          <input
            type="text"
            placeholder="Search students, fees, or reports... (Ctrl+K)"
            value={globalSearch}
            onChange={(e) => setGlobalSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 text-xs sm:text-sm rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)] transition-all shadow-sm"
          />
        </div>
      </div>

      {/* Right: Actions, Sessions, Themes, Notifications, User */}
      <div className="flex items-center space-x-2 sm:space-x-3">
        {/* Session Selector */}
        <div className="relative">
          <button
            onClick={() => setShowSessionMenu(!showSessionMenu)}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--text-main)] hover:border-[var(--primary)] transition-all shadow-sm"
          >
            <Calendar className="w-3.5 h-3.5 text-[var(--primary)]" />
            <span>{currentSession}</span>
            <ChevronDown className="w-3 h-3 text-[var(--text-muted)]" />
          </button>

          {showSessionMenu && (
            <div className="absolute right-0 mt-2 w-36 rounded-xl glass-panel py-1 z-50 shadow-xl border border-[var(--border-subtle)]">
              {sessions.map((s) => (
                <button
                  key={s}
                  onClick={() => {
                    setCurrentSession(s);
                    setShowSessionMenu(false);
                  }}
                  className={`w-full px-3 py-1.5 text-left text-xs font-medium flex items-center justify-between hover:bg-black/5 dark:hover:bg-white/10 ${
                    s === currentSession ? 'text-[var(--primary)] font-bold' : 'text-[var(--text-main)]'
                  }`}
                >
                  <span>{s}</span>
                  {s === currentSession && <CheckCircle2 className="w-3 h-3" />}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Back Button */}
        <button
          onClick={() => setActiveView('dashboard')}
          className="hidden md:flex items-center space-x-1 px-3 py-1.5 rounded-xl text-xs font-medium bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--text-main)] hover:bg-black/5 dark:hover:bg-white/10 transition-colors shadow-sm"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back</span>
        </button>

        {/* Theme Switcher Toggle (White -> Hybrid Aurora -> Ocean) */}
        <div className="flex items-center bg-[var(--bg-card)] p-1 rounded-xl border border-[var(--border-subtle)] shadow-sm">
          <button
            onClick={() => setTheme('white')}
            className={`p-1.5 rounded-lg transition-all ${
              theme === 'white'
                ? 'bg-amber-100 text-amber-600 shadow-sm'
                : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
            }`}
            title="Premium White Theme"
            aria-label="Switch to Premium White theme"
          >
            <Sun className="w-4 h-4" />
          </button>
          <button
            onClick={() => setTheme('aurora')}
            className={`p-1.5 rounded-lg transition-all ${
              theme === 'aurora'
                ? 'bg-emerald-950/80 text-emerald-400 ring-1 ring-emerald-500 shadow-sm'
                : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
            }`}
            title="Hybrid Aurora Theme (Green + Blue)"
            aria-label="Switch to Hybrid Aurora theme"
          >
            <Sparkles className="w-4 h-4" />
          </button>
          <button
            onClick={() => setTheme('ocean')}
            className={`p-1.5 rounded-lg transition-all ${
              theme === 'ocean'
                ? 'bg-sky-950/80 text-sky-400 ring-1 ring-sky-500 shadow-sm'
                : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
            }`}
            title="Ocean Theme (Blue)"
            aria-label="Switch to Ocean Blue theme"
          >
            <Moon className="w-4 h-4" />
          </button>
        </div>

        {/* Notifications Dropdown */}
        <div className="relative">
          <button
            onClick={() => setShowNotificationMenu(!showNotificationMenu)}
            className="relative p-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--text-main)] hover:bg-black/5 dark:hover:bg-white/10 transition-colors shadow-sm"
            aria-label="View notifications"
          >
            <Bell className="w-4 h-4" />
            <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center animate-pulse">
              3
            </span>
          </button>

          {showNotificationMenu && (
            <div className="absolute right-0 mt-2 w-80 rounded-2xl glass-panel p-3 z-50 shadow-2xl border border-[var(--border-subtle)]">
              <div className="flex items-center justify-between pb-2 mb-2 border-b border-[var(--border-subtle)]">
                <span className="font-bold text-xs text-[var(--text-main)]">Notifications & Notices</span>
                <span className="text-[10px] text-[var(--primary)] font-semibold cursor-pointer">Mark all read</span>
              </div>
              <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {sampleNotices.map((n) => (
                  <div
                    key={n.id}
                    className="p-2 rounded-xl bg-black/5 dark:bg-white/5 hover:bg-black/10 dark:hover:bg-white/10 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between text-[11px] font-semibold text-[var(--text-main)]">
                      <span className="truncate pr-2">{n.title}</span>
                      <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 font-bold">
                        {n.targetRole}
                      </span>
                    </div>
                    <p className="text-[10px] text-[var(--text-muted)] mt-1 line-clamp-2">
                      {n.content}
                    </p>
                    <span className="text-[9px] text-[var(--text-muted)] block mt-1">{n.date}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* User Profile Avatar Pill */}
        <div className="relative">
          <button
            onClick={() => setShowUserMenu(!showUserMenu)}
            className="flex items-center space-x-2 pl-2 pr-1 py-1 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--text-main)] hover:border-[var(--primary)] transition-all shadow-sm"
          >
            <div className="w-7 h-7 rounded-lg bg-[var(--primary)] text-white font-bold text-xs flex items-center justify-center shadow-inner">
              MS
            </div>
            <div className="hidden xl:block text-left">
              <p className="text-xs font-bold leading-tight text-[var(--text-main)]">{currentUser.name}</p>
              <p className="text-[10px] text-emerald-500 font-semibold leading-tight">Super Admin</p>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-[var(--text-muted)] hidden xl:block" />
          </button>

          {showUserMenu && (
            <div className="absolute right-0 mt-2 w-48 rounded-xl glass-panel py-1.5 z-50 shadow-xl border border-[var(--border-subtle)] text-xs text-[var(--text-main)]">
              <div className="px-3 py-2 border-b border-[var(--border-subtle)]">
                <p className="font-bold">{currentUser.name}</p>
                <p className="text-[10px] text-[var(--text-muted)] truncate">{currentUser.email}</p>
              </div>
              <button
                onClick={() => {
                  setActiveView('admin-settings');
                  setShowUserMenu(false);
                }}
                className="w-full px-3 py-2 text-left hover:bg-black/5 dark:hover:bg-white/10 flex items-center gap-2"
              >
                School Settings
              </button>
              <button
                onClick={() => {
                  setActiveView('my-profile');
                  setShowUserMenu(false);
                }}
                className="w-full px-3 py-2 text-left hover:bg-black/5 dark:hover:bg-white/10 flex items-center gap-2"
              >
                My Profile
              </button>
              <button
                onClick={() => {
                  alert('Session logged out (Demo mode)');
                  setShowUserMenu(false);
                }}
                className="w-full px-3 py-2 text-left text-red-600 hover:bg-red-50 dark:hover:bg-red-950/20 flex items-center gap-2 font-medium"
              >
                Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
