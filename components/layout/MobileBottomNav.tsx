'use client';

import React, { useState } from 'react';
import {
  LayoutDashboard,
  Users,
  UserCheck,
  UserPlus,
  ArrowUpRight,
  FileSpreadsheet,
  CreditCard,
  MessageSquare,
  Receipt,
  Trash2,
  CalendarCheck,
  ClipboardList,
  CalendarDays,
  Award,
  BookOpen,
  DollarSign,
  TrendingUp,
  Briefcase,
  Bell,
  ShieldCheck,
  LayoutGrid,
  X,
  Sparkles,
  UserCircle2,
} from 'lucide-react';
import { useAcademic } from '@/lib/academic-context';
import { canAccessView } from '@/lib/rbac';

type PrimaryTab = 'home' | 'students' | 'fees' | 'academics' | 'more';

function getActivePrimaryTab(activeView: string): PrimaryTab {
  if (activeView === 'dashboard') return 'home';
  if (
    [
      'all-students',
      'new-admission',
      'student-profile',
      'admission-enquiry',
      'passed-out',
      'promotion',
      'session-report',
    ].includes(activeView)
  ) {
    return 'students';
  }
  if (
    [
      'fee-collection',
      'quick-fee-collect',
      'fee-structure',
      'whatsapp-reminder',
      'fee-deletion-log',
    ].includes(activeView)
  ) {
    return 'fees';
  }
  if (
    [
      'attendance',
      'attendance-report',
      'exams',
      'exam-schedule',
      'marks-entry',
      'class-result',
      'subjects',
      'class-subject-map',
    ].includes(activeView)
  ) {
    return 'academics';
  }
  return 'more';
}

interface ModuleGroup {
  title: string;
  accentText: string;
  dotColor: string;
  cardIdle: string;
  cardActive: string;
  iconGrad: string;
  items: { id: string; label: string; icon: React.ElementType; badge?: number }[];
}

export const MobileBottomNav: React.FC = React.memo(() => {
  const { activeView, setActiveView, unreadNoticeCount, schoolSettings, currentSession, currentUser } =
    useAcademic();
  const [sheetOpen, setSheetOpen] = useState(false);

  const activePrimary = getActivePrimaryTab(activeView);

  const navigate = (viewId: string) => {
    setSheetOpen(false);
    setActiveView(viewId);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0 });
    }
  };

  const quickSecondaryApps = [
    {
      id: 'expenses',
      label: 'Finance',
      icon: DollarSign,
      cardClass: 'bg-gradient-to-br from-rose-500/20 via-orange-500/15 to-rose-500/5 border-rose-400/40',
      iconBg: 'bg-gradient-to-tr from-rose-500 to-orange-400 text-white shadow-md shadow-rose-500/30',
    },
    {
      id: 'staff-management',
      label: 'Staff',
      icon: Briefcase,
      cardClass: 'bg-gradient-to-br from-amber-500/20 via-yellow-500/15 to-amber-500/5 border-amber-400/40',
      iconBg: 'bg-gradient-to-tr from-amber-500 to-yellow-400 text-slate-950 shadow-md shadow-amber-500/30',
    },
    {
      id: 'notices',
      label: 'Notices',
      icon: Bell,
      cardClass: 'bg-gradient-to-br from-sky-500/20 via-indigo-500/15 to-sky-500/5 border-sky-400/40',
      iconBg: 'bg-gradient-to-tr from-sky-500 to-indigo-400 text-white shadow-md shadow-sky-500/30',
      badge: unreadNoticeCount,
    },
    {
      id: 'admin-settings',
      label: 'Settings',
      icon: ShieldCheck,
      cardClass: 'bg-gradient-to-br from-emerald-500/20 via-teal-500/15 to-cyan-500/5 border-emerald-400/40',
      iconBg: 'bg-gradient-to-tr from-emerald-500 to-cyan-400 text-white shadow-md shadow-emerald-500/30',
    },
  ];

  const allModuleGroups: ModuleGroup[] = [
    {
      title: 'Students & Admissions',
      accentText: 'text-sky-400',
      dotColor: 'bg-sky-400',
      cardIdle:
        'bg-gradient-to-r from-sky-500/[0.11] via-cyan-500/[0.06] to-transparent border-sky-400/25 hover:border-sky-400/55',
      cardActive:
        'bg-gradient-to-r from-sky-500/30 via-cyan-500/20 to-sky-500/10 border-sky-300/75 shadow-[0_0_16px_rgba(56,189,248,0.28)]',
      iconGrad: 'bg-gradient-to-tr from-sky-500 to-cyan-400 text-white shadow-sm shadow-sky-500/30',
      items: [
        { id: 'all-students', label: 'All Students', icon: Users },
        { id: 'student-profile', label: 'Student 360°', icon: UserCheck },
        { id: 'admission-enquiry', label: 'Enquiry CRM', icon: UserPlus },
        { id: 'promotion', label: 'Promotion & Archive', icon: ArrowUpRight },
        { id: 'session-report', label: 'Session Report', icon: FileSpreadsheet },
      ],
    },
    {
      title: 'Fee Management',
      accentText: 'text-emerald-400',
      dotColor: 'bg-emerald-400',
      cardIdle:
        'bg-gradient-to-r from-emerald-500/[0.11] via-teal-500/[0.06] to-transparent border-emerald-400/25 hover:border-emerald-400/55',
      cardActive:
        'bg-gradient-to-r from-emerald-500/30 via-teal-500/20 to-emerald-500/10 border-emerald-300/75 shadow-[0_0_16px_rgba(16,185,129,0.28)]',
      iconGrad: 'bg-gradient-to-tr from-emerald-500 to-teal-400 text-white shadow-sm shadow-emerald-500/30',
      items: [
        { id: 'fee-collection', label: 'Fee Collection', icon: CreditCard },
        { id: 'whatsapp-reminder', label: 'Defaulters', icon: MessageSquare },
        { id: 'fee-structure', label: 'Fee Structure', icon: Receipt },
        { id: 'fee-deletion-log', label: 'Reversal Logs', icon: Trash2 },
      ],
    },
    {
      title: 'Academics & Exams',
      accentText: 'text-violet-400',
      dotColor: 'bg-violet-400',
      cardIdle:
        'bg-gradient-to-r from-violet-500/[0.12] via-fuchsia-500/[0.06] to-transparent border-violet-400/25 hover:border-violet-400/55',
      cardActive:
        'bg-gradient-to-r from-violet-500/30 via-fuchsia-500/20 to-violet-500/10 border-violet-300/75 shadow-[0_0_16px_rgba(167,139,250,0.3)]',
      iconGrad: 'bg-gradient-to-tr from-violet-500 to-fuchsia-400 text-white shadow-sm shadow-violet-500/30',
      items: [
        { id: 'attendance', label: 'Daily Attendance', icon: CalendarCheck },
        { id: 'attendance-report', label: 'Attendance Report', icon: ClipboardList },
        { id: 'exams', label: 'Exams & Routine', icon: CalendarDays },
        { id: 'marks-entry', label: 'Marks Entry', icon: Award },
        { id: 'class-result', label: 'Class Result', icon: FileSpreadsheet },
        { id: 'subjects', label: 'Subjects & Map', icon: BookOpen },
      ],
    },
    {
      title: 'Finance & Payroll',
      accentText: 'text-amber-400',
      dotColor: 'bg-amber-400',
      cardIdle:
        'bg-gradient-to-r from-amber-500/[0.11] via-orange-500/[0.06] to-transparent border-amber-400/25 hover:border-amber-400/55',
      cardActive:
        'bg-gradient-to-r from-amber-500/30 via-orange-500/20 to-amber-500/10 border-amber-300/75 shadow-[0_0_16px_rgba(251,191,36,0.28)]',
      iconGrad: 'bg-gradient-to-tr from-amber-500 to-orange-400 text-white shadow-sm shadow-amber-500/30',
      items: [
        { id: 'expenses', label: 'Expenses', icon: DollarSign },
        { id: 'financial-reports', label: 'Finance Reports', icon: FileSpreadsheet },
        { id: 'income-vs-expense', label: 'Income vs Expense', icon: TrendingUp },
        { id: 'staff-management', label: 'Staff Directory', icon: Briefcase },
        { id: 'salary-management', label: 'Salary & Payroll', icon: CreditCard },
        { id: 'salary-report', label: 'Salary Report', icon: FileSpreadsheet },
      ],
    },
    {
      title: 'Communication & Admin',
      accentText: 'text-rose-400',
      dotColor: 'bg-rose-400',
      cardIdle:
        'bg-gradient-to-r from-rose-500/[0.11] via-pink-500/[0.06] to-transparent border-rose-400/25 hover:border-rose-400/55',
      cardActive:
        'bg-gradient-to-r from-rose-500/30 via-pink-500/20 to-rose-500/10 border-rose-300/75 shadow-[0_0_16px_rgba(244,63,94,0.28)]',
      iconGrad: 'bg-gradient-to-tr from-rose-500 to-pink-400 text-white shadow-sm shadow-rose-500/30',
      items: [
        { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { id: 'notices', label: 'Notice Board', icon: Bell, badge: unreadNoticeCount },
        { id: 'admin-settings', label: 'Admin Settings', icon: ShieldCheck },
      ],
    },
    {
      title: 'Account & Profile',
      accentText: 'text-cyan-400',
      dotColor: 'bg-cyan-400',
      cardIdle:
        'bg-gradient-to-r from-cyan-500/[0.11] via-teal-500/[0.06] to-transparent border-cyan-400/25 hover:border-cyan-400/55',
      cardActive:
        'bg-gradient-to-r from-cyan-500/30 via-teal-500/20 to-cyan-500/10 border-cyan-300/75 shadow-[0_0_16px_rgba(34,211,238,0.28)]',
      iconGrad: 'bg-gradient-to-tr from-cyan-500 to-emerald-400 text-white shadow-sm shadow-cyan-500/30',
      items: [
        { id: 'my-profile', label: 'Aurora Annex', icon: UserCircle2 },
      ],
    },
  ];

  const dockItems: {
    key: PrimaryTab;
    label: string;
    icon: React.ElementType;
    onClick: () => void;
    activeGlow: string;
    idleIcon: string;
    badge?: number;
  }[] = [
    {
      key: 'home',
      label: 'Home',
      icon: LayoutDashboard,
      onClick: () => navigate('dashboard'),
      activeGlow:
        'bg-gradient-to-tr from-emerald-500/30 to-teal-400/20 text-emerald-300 border-emerald-400/55 shadow-[0_0_14px_rgba(16,185,129,0.3)]',
      idleIcon: 'text-emerald-400/75',
    },
    {
      key: 'students',
      label: 'Students',
      icon: Users,
      onClick: () => navigate('all-students'),
      activeGlow:
        'bg-gradient-to-tr from-sky-500/30 to-cyan-400/20 text-sky-300 border-sky-400/55 shadow-[0_0_14px_rgba(56,189,248,0.3)]',
      idleIcon: 'text-sky-400/75',
    },
    {
      key: 'fees',
      label: 'Fees',
      icon: CreditCard,
      onClick: () => navigate('fee-collection'),
      activeGlow:
        'bg-gradient-to-tr from-cyan-500/30 to-teal-400/20 text-cyan-300 border-cyan-400/55 shadow-[0_0_14px_rgba(34,211,238,0.3)]',
      idleIcon: 'text-cyan-400/75',
    },
    {
      key: 'academics',
      label: 'Academics',
      icon: BookOpen,
      onClick: () => navigate('attendance'),
      activeGlow:
        'bg-gradient-to-tr from-violet-500/30 to-fuchsia-400/20 text-violet-300 border-violet-400/55 shadow-[0_0_14px_rgba(167,139,250,0.3)]',
      idleIcon: 'text-violet-400/75',
    },
    {
      key: 'more',
      label: 'Modules',
      icon: LayoutGrid,
      onClick: () => setSheetOpen((prev) => !prev),
      activeGlow:
        'bg-gradient-to-tr from-amber-500/30 to-orange-400/20 text-amber-300 border-amber-400/55 shadow-[0_0_14px_rgba(251,191,36,0.3)]',
      idleIcon: 'text-amber-400/75',
      badge: unreadNoticeCount,
    },
  ];

  const visibleQuickApps = quickSecondaryApps.filter((app) =>
    canAccessView(currentUser.role, app.id)
  );

  const visibleModuleGroups = allModuleGroups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => canAccessView(currentUser.role, item.id)),
    }))
    .filter((group) => group.items.length > 0);

  const visibleDockItems = dockItems.filter((item) => {
    if (item.key === 'home' || item.key === 'more') return true;
    if (item.key === 'students') return canAccessView(currentUser.role, 'all-students');
    if (item.key === 'fees') return canAccessView(currentUser.role, 'fee-collection');
    if (item.key === 'academics') return canAccessView(currentUser.role, 'attendance');
    return true;
  });

  return (
    <>
      {/* VIBRANT COLORFUL FUTURISTIC ALL-MODULES SHEET (60fps, ZERO FULLSCREEN BLUR LAG) */}
      {sheetOpen && (
        <div
          className="fixed inset-0 z-40 lg:hidden flex flex-col justify-end bg-black/65 animate-fade-in"
          onClick={() => setSheetOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="mobile-glass-dock mx-2.5 mb-[88px] max-h-[76vh] rounded-[30px] overflow-hidden flex flex-col animate-sheet-up relative"
          >
            {/* Colorful Aurora Top Hairline */}
            <div className="h-[2px] w-full bg-gradient-to-r from-sky-400 via-emerald-400 via-violet-400 to-amber-400 flex-shrink-0" />

            {/* iOS Drag Handle + Sheet Header */}
            <div className="pt-2.5 pb-3 px-4 border-b border-[var(--border-subtle)] flex-shrink-0">
              <div className="w-10 h-1 rounded-full bg-white/30 mx-auto mb-2.5" />
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-full overflow-hidden ring-1 ring-cyan-400/50 bg-[#000317] flex-shrink-0 shadow-md">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/icon.png"
                      alt="Aurora Pathshala"
                      className="w-full h-full rounded-full object-cover scale-110"
                    />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-black text-[var(--text-main)] flex items-center gap-1.5">
                      <span>Campus Command Apps</span>
                      <Sparkles className="w-3.5 h-3.5 text-cyan-400 flex-shrink-0" />
                    </h3>
                    <p className="text-[10.5px] text-[var(--text-muted)] truncate">
                      {schoolSettings.schoolName} • Session {currentSession}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSheetOpen(false)}
                  className="w-8 h-8 rounded-full bg-white/10 border border-[var(--border-subtle)] flex items-center justify-center text-[var(--text-main)] active:scale-90 transition-transform"
                  aria-label="Close modules drawer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Scrollable Colorful Modules Content */}
            <div className="p-4 overflow-y-auto ios-scroll space-y-5">
              {/* Top Vibrant Quick App Pods (RBAC-filtered) */}
              {visibleQuickApps.length > 0 && (
                <div
                  className={`grid gap-2.5 ${
                    visibleQuickApps.length <= 2
                      ? 'grid-cols-2'
                      : visibleQuickApps.length === 3
                      ? 'grid-cols-3'
                      : 'grid-cols-4'
                  }`}
                >
                  {visibleQuickApps.map((app) => {
                  const Icon = app.icon;
                  return (
                    <button
                      key={app.id}
                      type="button"
                      onClick={() => navigate(app.id)}
                      className={`relative p-2.5 rounded-2xl border flex flex-col items-center justify-center gap-1.5 active:scale-95 transition-transform ${app.cardClass}`}
                    >
                      <div className={`w-9 h-9 rounded-full flex items-center justify-center ${app.iconBg}`}>
                        <Icon className="w-4 h-4" />
                      </div>
                      <span className="text-[10px] font-black text-[var(--text-main)] tracking-tight">
                        {app.label}
                      </span>
                      {app.badge && app.badge > 0 ? (
                        <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[9px] font-black flex items-center justify-center shadow">
                          {app.badge}
                        </span>
                      ) : null}
                    </button>
                  );
                })}
                </div>
              )}

              {/* Every RBAC-Authorized Sidebar Module with Vibrant Neon Group Colors */}
              {visibleModuleGroups.map((group) => (
                <div key={group.title} className="space-y-2">
                  <p
                    className={`text-[10px] font-black uppercase tracking-widest px-1 flex items-center gap-1.5 ${group.accentText}`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${group.dotColor}`} />
                    <span>{group.title}</span>
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      const isCurrent = activeView === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => navigate(item.id)}
                          className={`px-3 py-2.5 rounded-2xl border text-left flex items-center gap-2.5 active:scale-[0.97] transition-transform ${
                            isCurrent ? group.cardActive : group.cardIdle
                          }`}
                        >
                          <div
                            className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 ${group.iconGrad}`}
                          >
                            <Icon className="w-3.5 h-3.5" />
                          </div>
                          <span className="text-[11px] font-bold text-[var(--text-main)] truncate flex-1">
                            {item.label}
                          </span>
                          {item.badge && item.badge > 0 ? (
                            <span className="px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[9px] font-black">
                              {item.badge}
                            </span>
                          ) : isCurrent ? (
                            <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${group.dotColor}`} />
                          ) : null}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* FLOATING COLORFUL iOS GLASSMORPHIC BOTTOM DOCK (MOBILE ONLY — lg:hidden) */}
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-3 left-3 right-3 z-50 lg:hidden no-print"
        style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
      >
        <div className="mobile-glass-dock rounded-[28px] px-2 py-1.5 flex items-center justify-between gap-1 relative overflow-hidden">
          {/* Colorful Aurora Specular Top Edge */}
          <div className="absolute top-0 left-5 right-5 h-[1.5px] bg-gradient-to-r from-emerald-400/55 via-cyan-400/65 via-violet-400/65 to-amber-400/55 pointer-events-none" />

          {visibleDockItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              item.key === 'more'
                ? sheetOpen || activePrimary === 'more'
                : !sheetOpen && activePrimary === item.key;

            return (
              <button
                key={item.key}
                type="button"
                onClick={item.onClick}
                className={`relative flex-1 py-1.5 px-1 rounded-[22px] flex flex-col items-center justify-center gap-0.5 border transition-[background-color,border-color,color,transform] duration-150 active:scale-95 ${
                  isActive
                    ? item.activeGlow
                    : 'border-transparent text-[var(--text-muted)]'
                }`}
              >
                <div className="relative">
                  <Icon
                    className={`w-[18px] h-[18px] ${isActive ? 'text-current' : item.idleIcon}`}
                  />
                  {item.badge && item.badge > 0 ? (
                    <span className="absolute -top-1 -right-2 min-w-[14px] h-3.5 px-1 rounded-full bg-rose-500 text-white text-[8px] font-black flex items-center justify-center shadow">
                      {item.badge}
                    </span>
                  ) : null}
                </div>
                <span className="text-[9.5px] font-extrabold tracking-tight leading-none">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
});

MobileBottomNav.displayName = 'MobileBottomNav';
