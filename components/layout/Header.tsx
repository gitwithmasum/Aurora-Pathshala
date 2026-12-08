'use client';

import React, { useState, useRef, useEffect } from 'react';
import {
  Menu,
  Search,
  Calendar,
  ChevronDown,
  ChevronUp,
  Sun,
  Moon,
  Sparkles,
  Bell,
  CheckCircle2,
  LayoutDashboard,
  Users,
  Receipt,
  BookOpen,
  Briefcase,
  TrendingUp,
  ShieldCheck,
  Star,
  SlidersHorizontal,
  LogIn,
  LogOut,
  Check,
  UserCircle2,
} from 'lucide-react';
import { useTheme } from '@/lib/theme-context';
import { useAcademic, useSidebarState } from '@/lib/academic-context';
import { useAuth } from '@/lib/auth-context';
import { canAccessView, getRoleBadgeLabel } from '@/lib/rbac';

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
    pinnedSessions,
    notices,
    unreadNoticeCount,
    markNoticeRead,
    markAllNoticesRead,
    globalSearch,
    setGlobalSearch,
    currentUser,
    schoolSettings,
    setActiveView,
    activeView,
  } = useAcademic();
  const { sidebarCollapsed, setSidebarCollapsed } = useSidebarState();
  const {
    activeSchool,
    memberships,
    switchSchool,
    syncStatus,
    isDemoMode,
    openLoginPortal,
    signOut,
  } = useAuth();

  const [hudOpen, setHudOpen] = useState(true);
  const [showSessionMenu, setShowSessionMenu] = useState(false);
  const [showNotificationMenu, setShowNotificationMenu] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const sessionMenuRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const savedHud = localStorage.getItem('aurora-pathshala-top-hud-open');
      if (savedHud === 'false') setHudOpen(false);
    } catch {
      // ignore
    }
  }, []);

  const toggleHud = () => {
    setShowSessionMenu(false);
    setShowNotificationMenu(false);
    setShowUserMenu(false);
    setHudOpen((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('aurora-pathshala-top-hud-open', String(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.altKey && e.key.toLowerCase() === 'h') {
        e.preventDefault();
        setShowSessionMenu(false);
        setShowNotificationMenu(false);
        setShowUserMenu(false);
        setHudOpen((prev) => {
          const next = !prev;
          try {
            localStorage.setItem('aurora-pathshala-top-hud-open', String(next));
          } catch {
            // ignore
          }
          return next;
        });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (sessionMenuRef.current && !sessionMenuRef.current.contains(event.target as Node)) {
        setShowSessionMenu(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setShowUserMenu(false);
      }
    };
    if (showSessionMenu || showUserMenu) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showSessionMenu, showUserMenu]);

  const activeSchoolsList = memberships.filter((m) => m.status === 'active');

  const userInitials = (currentUser.name || 'AP')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('') || 'AP';

  const displayRole = getRoleBadgeLabel(currentUser.role);
  const canOpenSettings = canAccessView(currentUser.role, 'admin-settings');

  // Dynamic module icon based on active view
  const getPageIcon = () => {
    switch (activeView) {
      case 'dashboard':
        return LayoutDashboard;
      case 'student-profile':
      case 'all-students':
      case 'new-admission':
      case 'admission-enquiry':
      case 'passed-out':
      case 'promotion':
      case 'session-report':
        return Users;
      case 'fee-structure':
      case 'fee-collection':
      case 'quick-fee-collect':
      case 'whatsapp-reminder':
      case 'fee-deletion-log':
        return Receipt;
      case 'attendance':
      case 'attendance-report':
      case 'exams':
      case 'marks-entry':
      case 'class-result':
      case 'subjects':
      case 'class-subject-map':
      case 'exam-schedule':
        return BookOpen;
      case 'staff-management':
      case 'salary-management':
      case 'salary-report':
        return Briefcase;
      case 'expenses':
      case 'financial-reports':
      case 'income-vs-expense':
        return TrendingUp;
      case 'notices':
        return Bell;
      case 'admin-settings':
      case 'system-settings':
        return ShieldCheck;
      case 'my-profile':
      case 'password-change':
        return UserCircle2;
      default:
        return Sparkles;
    }
  };

  const PageIcon = getPageIcon();

  const handleCycleTheme = () => {
    if (theme === 'white') setTheme('aurora');
    else if (theme === 'aurora') setTheme('ocean');
    else setTheme('white');
  };

  if (!hudOpen) {
    return (
      <div className="sticky top-0 z-30 pt-2 pb-1 px-3 flex justify-center pointer-events-none w-full no-print">
        <button
          type="button"
          onClick={toggleHud}
          className="pointer-events-auto glass-island-header rounded-full pl-2 pr-3 py-1.5 flex items-center gap-2 shadow-xl hover:border-[var(--primary)] active:scale-95 transition-all animate-hud-in group"
          title="Expand Top HUD Bar (Alt + H)"
          aria-label="Expand Top HUD Bar"
          aria-expanded={false}
        >
          <span className="w-5 h-5 rounded-full bg-gradient-to-tr from-[var(--primary)] to-[var(--secondary)] text-white flex items-center justify-center shadow-sm flex-shrink-0">
            <PageIcon className="w-3 h-3" />
          </span>
          <span className="text-[11px] font-black tracking-tight text-[var(--text-main)] max-w-[140px] truncate">
            {pageTitle}
          </span>
          <span
            className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${
              syncStatus === 'synced'
                ? 'bg-emerald-400 shadow-[0_0_6px_#34d399]'
                : 'bg-amber-400'
            }`}
          />
          {unreadNoticeCount > 0 && (
            <span className="min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[9px] font-black flex items-center justify-center">
              {unreadNoticeCount}
            </span>
          )}
          <span className="h-3.5 w-[1px] bg-[var(--border-subtle)]" />
          <span className="inline-flex items-center gap-0.5 text-[10px] font-black tracking-wider uppercase text-[var(--primary)]">
            <span>HUD</span>
            <ChevronDown className="w-3.5 h-3.5 group-hover:translate-y-0.5 transition-transform" />
          </span>
        </button>
      </div>
    );
  }

  return (
    <div className="sticky top-0 z-30 px-2.5 sm:px-6 pt-2.5 sm:pt-3 pb-2 transition-all duration-300 w-full max-w-full no-print">
      <header className="glass-island-header rounded-full sm:rounded-3xl flex items-center justify-between gap-1.5 sm:gap-3 px-2.5 sm:px-5 py-2 sm:py-2.5 transition-all duration-300 shadow-xl w-full min-w-0 animate-hud-in">
        {/* Left: iOS-inspired Circular Sidebar Toggle & Minimalist Page Pod */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0 flex-1 sm:flex-initial">
          {/* Mobile Only (< lg): Aurora Pathshala Brand Logo Pod (replaces hamburger menu since Bottom Navbar is active) */}
          <button
            type="button"
            onClick={() => setActiveView('dashboard')}
            className="flex lg:hidden w-8 h-8 rounded-full overflow-hidden ring-1 ring-cyan-400/50 bg-[#000317] items-center justify-center shadow-md active:scale-95 transition-all flex-shrink-0"
            title="Aurora Pathshala — Go to Dashboard"
            aria-label="Aurora Pathshala Home"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/icon.png"
              alt="Aurora Pathshala"
              className="w-full h-full rounded-full object-cover scale-110"
            />
          </button>

          {/* Desktop / Laptop Only (lg+): Circular iOS Sidebar Toggle Button */}
          <button
            type="button"
            onClick={() => setSidebarCollapsed((prev) => !prev)}
            className="hidden lg:flex w-8 h-8 rounded-full glass-pill items-center justify-center hover:scale-105 active:scale-95 transition-all text-[var(--text-main)] shadow-sm flex-shrink-0"
            title={sidebarCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
            aria-label="Toggle navigation sidebar"
          >
            <Menu className="w-4 h-4" />
          </button>

          {/* iOS-Inspired Minimalist Circular Pod & Title Capsule */}
          <div className="glass-pill pl-1.5 pr-2.5 sm:pr-3 py-1 rounded-full flex items-center gap-1.5 sm:gap-2 border border-[var(--border-subtle)] shadow-sm animate-fade-in group min-w-0 max-w-full">
            {/* iOS Gradient Circle Badge with Module Icon */}
            <div className="w-6 h-6 rounded-full bg-gradient-to-tr from-[var(--primary)] to-[var(--secondary)] flex items-center justify-center text-white shadow-sm flex-shrink-0 group-hover:scale-105 transition-transform">
              <PageIcon className="w-3.5 h-3.5" />
            </div>

            {/* Clean Minimalist Page Title (truncates cleanly on narrow Android phones) */}
            <h1 className="text-[11px] sm:text-xs font-black tracking-tight text-[var(--text-main)] truncate">
              {pageTitle}
            </h1>

            {/* Active Status Dot (Static crisp glow — zero idle GPU wakeups) */}
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_6px_#34d399] flex-shrink-0" />
          </div>
        </div>

        {/* Center: Compact Apple-style Floating Search Bar */}
        <div className="hidden lg:flex items-center mx-4">
          <div className="relative w-52 xl:w-60 focus-within:w-72 transition-all duration-300 group">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3 h-3 text-[var(--text-muted)] group-focus-within:text-[var(--primary)] transition-colors" />
            <input
              type="text"
              placeholder="Search..."
              value={globalSearch}
              onChange={(e) => setGlobalSearch(e.target.value)}
              className="w-full pl-7 pr-10 py-1 text-[11px] rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-1.5 focus:ring-[var(--primary)] focus:border-transparent transition-all shadow-inner"
            />
            <kbd className="absolute right-2 top-1/2 -translate-y-1/2 px-1 py-0.5 text-[8.5px] font-mono rounded bg-black/5 dark:bg-white/10 text-[var(--text-muted)] border border-[var(--border-subtle)] leading-none">
              ⌘K
            </kbd>
          </div>
        </div>

        {/* Right: Actions, Sessions, Themes, Notifications, User */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 flex-shrink-0">
          {/* Minimalist Session Selector Pill */}
          <div className="relative" ref={sessionMenuRef}>
            <button
              onClick={() => setShowSessionMenu(!showSessionMenu)}
              className="glass-pill flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1.5 rounded-full text-[11px] sm:text-xs font-bold text-[var(--text-main)] hover:border-[var(--primary)] transition-all"
              title="Switch Academic Session"
            >
              <Calendar className="w-3.5 h-3.5 text-[var(--primary)] flex-shrink-0" />
              <span className="hidden sm:inline">{currentSession}</span>
              <span className="sm:hidden font-mono">{currentSession.slice(0, 4)}</span>
              <ChevronDown className={`w-3 h-3 text-[var(--text-muted)] transition-transform ${showSessionMenu ? 'rotate-180' : ''}`} />
            </button>

            {showSessionMenu && (
              <div className="absolute right-0 mt-2 w-40 rounded-2xl glass-floating py-1.5 z-50 shadow-2xl border border-[var(--border-subtle)] animate-fade-in">
                <div className="max-h-52 overflow-y-auto ios-scroll pr-0.5">
                  {sessions.map((s) => {
                    const isPinned = pinnedSessions.includes(s);
                    return (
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
                        <span className="flex items-center gap-1.5">
                          <span>{s}</span>
                          {isPinned && <Star className="w-2.5 h-2.5 fill-amber-400 text-amber-400" />}
                        </span>
                        {s === currentSession && <CheckCircle2 className="w-3.5 h-3.5 flex-shrink-0" />}
                      </button>
                    );
                  })}
                </div>
                {canOpenSettings && (
                  <div className="mt-1 pt-1 border-t border-[var(--border-subtle)] px-1.5">
                    <button
                      onClick={() => {
                        setActiveView('admin-settings');
                        setShowSessionMenu(false);
                      }}
                      className="w-full px-2 py-1 rounded-xl text-[10px] font-bold text-[var(--text-muted)] hover:text-[var(--primary)] hover:bg-black/5 dark:hover:bg-white/10 flex items-center justify-center gap-1 transition-colors"
                    >
                      <SlidersHorizontal className="w-3 h-3" />
                      <span>Manage in Settings</span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Mobile 1-Tap Theme Cycle Pill (Saves horizontal space on Android/iOS) */}
          <button
            type="button"
            onClick={handleCycleTheme}
            className="sm:hidden w-8 h-8 rounded-full glass-pill flex items-center justify-center text-[var(--primary)] active:scale-95 transition-all"
            title="Switch Theme (White / Aurora / Ocean)"
            aria-label="Cycle theme"
          >
            {theme === 'white' ? (
              <Sun className="w-3.5 h-3.5 text-amber-500" />
            ) : theme === 'aurora' ? (
              <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <Moon className="w-3.5 h-3.5 text-sky-400" />
            )}
          </button>

          {/* Desktop/Tablet Floating Theme Switcher Pill (White -> Hybrid Aurora -> Ocean) */}
          <div className="hidden sm:flex items-center glass-pill p-1 rounded-2xl shadow-inner">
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
              className="glass-pill relative w-8 h-8 sm:w-auto sm:h-auto sm:p-2 rounded-full sm:rounded-2xl flex items-center justify-center text-[var(--text-main)] hover:scale-105 active:scale-95 transition-all"
              aria-label="View notifications"
            >
              <Bell className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              {unreadNoticeCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 bg-gradient-to-tr from-rose-500 to-red-400 text-white text-[9px] font-black rounded-full flex items-center justify-center shadow-lg shadow-rose-500/50">
                  {unreadNoticeCount}
                </span>
              )}
            </button>

            {showNotificationMenu && (
              <div className="fixed sm:absolute right-3 sm:right-0 left-3 sm:left-auto top-16 sm:top-auto sm:mt-2 sm:w-80 rounded-3xl glass-floating p-4 z-50 shadow-2xl border border-[var(--border-subtle)] animate-fade-in">
                <div className="flex items-center justify-between pb-2.5 mb-2.5 border-b border-[var(--border-subtle)]">
                  <span className="font-extrabold text-xs text-[var(--text-main)]">
                    Notifications & Notices
                  </span>
                  {unreadNoticeCount > 0 && (
                    <button
                      type="button"
                      onClick={markAllNoticesRead}
                      className="text-[10px] text-[var(--primary)] font-bold hover:underline"
                    >
                      Mark all read
                    </button>
                  )}
                </div>
                <div className="space-y-2 max-h-64 overflow-y-auto ios-scroll pr-1">
                  {notices
                    .filter((n) => !n.isArchived)
                    .slice(0, 6)
                    .map((n) => (
                      <button
                        type="button"
                        key={n.id}
                        onClick={() => {
                          markNoticeRead(n.id);
                          setActiveView('notices');
                          setShowNotificationMenu(false);
                        }}
                        className={`w-full text-left p-2.5 rounded-2xl transition-colors border ${
                          !n.isRead
                            ? 'bg-[var(--primary)]/10 border-[var(--primary)]/30 hover:bg-[var(--primary)]/15'
                            : 'bg-black/5 dark:bg-white/5 hover:bg-black/10 dark:hover:bg-white/10 border-[var(--border-subtle)]'
                        }`}
                      >
                        <div className="flex items-center justify-between text-[11px] font-bold text-[var(--text-main)] gap-2">
                          <span className="truncate flex items-center gap-1.5">
                            {!n.isRead && (
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 flex-shrink-0" />
                            )}
                            <span className="truncate">{n.title}</span>
                          </span>
                          <span className="text-[9px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-500 font-black flex-shrink-0">
                            {n.targetRole}
                          </span>
                        </div>
                        <p className="text-[10px] text-[var(--text-muted)] mt-1 line-clamp-2">
                          {n.content}
                        </p>
                        <span className="text-[9px] text-[var(--text-muted)] block mt-1 font-mono">
                          {n.date}
                        </span>
                      </button>
                    ))}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setActiveView('notices');
                    setShowNotificationMenu(false);
                  }}
                  className="w-full mt-2.5 pt-2 border-t border-[var(--border-subtle)] text-center text-[11px] font-bold text-[var(--primary)] hover:underline"
                >
                  Open Full Notice Board →
                </button>
              </div>
            )}
          </div>

          {/* User Profile & Multi-School Cloud Pill */}
          <div className="relative" ref={userMenuRef}>
            <button
              onClick={() => setShowUserMenu(!showUserMenu)}
              className="glass-pill flex items-center gap-1.5 sm:gap-2 p-0.5 sm:pl-1.5 sm:pr-2.5 sm:py-1 rounded-full sm:rounded-2xl text-[var(--text-main)] hover:border-[var(--primary)] transition-all"
              aria-label="User profile menu"
            >
              <div className="relative w-7 h-7 rounded-full sm:rounded-xl bg-gradient-to-tr from-[var(--primary)] to-[var(--secondary)] text-white font-black text-[11px] sm:text-xs flex items-center justify-center shadow-md overflow-hidden flex-shrink-0">
                {currentUser.avatarUrl && !isDemoMode ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={currentUser.avatarUrl}
                    alt={currentUser.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  userInitials
                )}
              </div>
              <div className="hidden xl:block text-left">
                <p className="text-xs font-bold leading-tight text-[var(--text-main)] max-w-[110px] truncate">
                  {currentUser.name}
                </p>
                <p className="text-[10px] text-emerald-400 font-bold leading-tight flex items-center gap-1">
                  <span>{displayRole}</span>
                  <span className="opacity-60">•</span>
                  <span
                    className={
                      syncStatus === 'synced'
                        ? 'text-emerald-400'
                        : syncStatus === 'syncing' || syncStatus === 'connecting'
                        ? 'text-cyan-400'
                        : 'text-amber-400'
                    }
                  >
                    {syncStatus === 'synced'
                      ? 'Cloud'
                      : syncStatus === 'syncing' || syncStatus === 'connecting'
                      ? 'Sync'
                      : 'Demo'}
                  </span>
                </p>
              </div>
              <ChevronDown className="w-3 h-3 text-[var(--text-muted)] hidden xl:block" />
            </button>

            {showUserMenu && (
              <div className="absolute right-0 mt-2 w-56 rounded-2xl bg-[var(--bg-card-solid)] z-50 shadow-2xl border border-[var(--border-subtle)] text-xs text-[var(--text-main)] animate-fade-in overflow-hidden">
                {/* Ultra-Minimal Identity Header */}
                <div className="px-3.5 py-2.5 border-b border-[var(--border-subtle)]">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-bold text-xs truncate">{currentUser.name}</p>
                    <span
                      className={`w-2 h-2 rounded-full flex-shrink-0 ${
                        syncStatus === 'synced'
                          ? 'bg-emerald-400 shadow-[0_0_6px_#34d399]'
                          : syncStatus === 'syncing' || syncStatus === 'connecting'
                          ? 'bg-cyan-400 shadow-[0_0_6px_#22d3ee]'
                          : 'bg-amber-400'
                      }`}
                      title={
                        syncStatus === 'synced'
                          ? 'Cloud Live • Instant Sync'
                          : syncStatus === 'demo'
                          ? 'Interactive Demo Mode'
                          : 'Syncing'
                      }
                    />
                  </div>
                  <p className="text-[10px] text-[var(--text-muted)] truncate mt-0.5">
                    {currentUser.email}
                  </p>
                  {activeSchool && (
                    <p className="text-[10px] text-[var(--primary)] font-semibold truncate mt-1">
                      {schoolSettings.schoolName || activeSchool.schoolName} • {displayRole}
                    </p>
                  )}
                </div>

                {/* Show Multi-School Switcher ONLY when user belongs to 2+ schools */}
                {activeSchoolsList.length > 1 && (
                  <div className="p-1.5 border-b border-[var(--border-subtle)] space-y-0.5 max-h-32 overflow-y-auto ios-scroll">
                    {activeSchoolsList.map((school) => {
                      const isSelected = activeSchool?.schoolId === school.schoolId;
                      return (
                        <button
                          key={school.membershipId}
                          type="button"
                          onClick={() => {
                            switchSchool(school.schoolId);
                            setShowUserMenu(false);
                          }}
                          className={`w-full px-2.5 py-1.5 rounded-xl text-left flex items-center justify-between gap-2 transition-colors text-[11px] ${
                            isSelected
                              ? 'bg-[var(--primary)]/15 text-[var(--primary)] font-bold'
                              : 'hover:bg-black/5 dark:hover:bg-white/10 text-[var(--text-main)]'
                          }`}
                        >
                          <span className="truncate">{school.schoolName}</span>
                          {isSelected && <Check className="w-3 h-3 flex-shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Minimalist Action Stack */}
                <div className="p-1.5 space-y-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveView('my-profile');
                      setShowUserMenu(false);
                    }}
                    className="w-full px-2.5 py-1.5 rounded-xl text-left hover:bg-black/5 dark:hover:bg-white/10 transition-colors font-semibold flex items-center gap-2"
                  >
                    <UserCircle2 className="w-3.5 h-3.5 text-[var(--primary)]" />
                    <span>Aurora Annex</span>
                  </button>
                  {canOpenSettings && (
                    <button
                      type="button"
                      onClick={() => {
                        setActiveView('admin-settings');
                        setShowUserMenu(false);
                      }}
                      className="w-full px-2.5 py-1.5 rounded-xl text-left hover:bg-black/5 dark:hover:bg-white/10 transition-colors font-medium flex items-center gap-2"
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                      <span>Settings</span>
                    </button>
                  )}
                  {isDemoMode && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowUserMenu(false);
                        openLoginPortal();
                      }}
                      className="w-full px-2.5 py-1.5 rounded-xl text-left text-[var(--primary)] hover:bg-[var(--primary)]/10 transition-colors font-semibold flex items-center gap-2"
                    >
                      <LogIn className="w-3.5 h-3.5" />
                      <span>Cloud Sign In</span>
                    </button>
                  )}
                  <div className="my-1 border-t border-[var(--border-subtle)]" />
                  <button
                    type="button"
                    onClick={() => {
                      setShowUserMenu(false);
                      void signOut();
                    }}
                    className="w-full px-2.5 py-1.5 rounded-xl text-left text-rose-500 hover:bg-rose-500/10 font-semibold flex items-center gap-2 transition-colors"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* HUD Collapse Button */}
          <button
            type="button"
            onClick={toggleHud}
            className="glass-pill h-8 px-2 sm:px-2.5 rounded-full flex items-center gap-1 text-[10px] font-black tracking-wider uppercase text-[var(--text-muted)] hover:text-[var(--primary)] hover:border-[var(--primary)] active:scale-95 transition-all flex-shrink-0"
            title="Collapse Top HUD (Alt + H)"
            aria-label="Collapse Top HUD"
            aria-expanded={true}
          >
            <span className="hidden md:inline">HUD</span>
            <ChevronUp className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>
    </div>
  );
};
