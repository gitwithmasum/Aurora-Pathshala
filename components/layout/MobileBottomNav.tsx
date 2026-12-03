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
} from 'lucide-react';
import { useAcademic } from '@/lib/academic-context';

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
  accent: string;
  items: { id: string; label: string; icon: React.ElementType; badge?: number }[];
}

export const MobileBottomNav: React.FC = () => {
  const { activeView, setActiveView, unreadNoticeCount, schoolSettings, currentSession } =
    useAcademic();
  const [sheetOpen, setSheetOpen] = useState(false);

  const activePrimary = getActivePrimaryTab(activeView);

  const navigate = (viewId: string) => {
    setActiveView(viewId);
    setSheetOpen(false);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const quickSecondaryApps = [
    {
      id: 'expenses',
      label: 'Finance',
      icon: DollarSign,
      color: 'from-rose-500/25 to-orange-500/20 border-rose-400/35 text-rose-400',
    },
    {
      id: 'staff-management',
      label: 'Staff',
      icon: Briefcase,
      color: 'from-amber-500/25 to-yellow-500/20 border-amber-400/35 text-amber-400',
    },
    {
      id: 'notices',
      label: 'Notices',
      icon: Bell,
      color: 'from-sky-500/25 to-indigo-500/20 border-sky-400/35 text-sky-400',
      badge: unreadNoticeCount,
    },
    {
      id: 'admin-settings',
      label: 'Settings',
      icon: ShieldCheck,
      color: 'from-teal-500/25 to-emerald-500/20 border-teal-400/35 text-teal-400',
    },
  ];

  const allModuleGroups: ModuleGroup[] = [
    {
      title: 'Students',
      accent: 'text-sky-400',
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
      accent: 'text-emerald-400',
      items: [
        { id: 'fee-collection', label: 'Fee Collection', icon: CreditCard },
        { id: 'whatsapp-reminder', label: 'Defaulters', icon: MessageSquare },
        { id: 'fee-structure', label: 'Fee Structure', icon: Receipt },
        { id: 'fee-deletion-log', label: 'Reversal Logs', icon: Trash2 },
      ],
    },
    {
      title: 'Academics & Exams',
      accent: 'text-violet-400',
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
      accent: 'text-amber-400',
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
      accent: 'text-cyan-400',
      items: [
        { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { id: 'notices', label: 'Notice Board', icon: Bell, badge: unreadNoticeCount },
        { id: 'admin-settings', label: 'Admin Settings', icon: ShieldCheck },
      ],
    },
  ];

  const dockItems: {
    key: PrimaryTab;
    label: string;
    icon: React.ElementType;
    onClick: () => void;
    activeGlow: string;
    badge?: number;
  }[] = [
    {
      key: 'home',
      label: 'Home',
      icon: LayoutDashboard,
      onClick: () => navigate('dashboard'),
      activeGlow: 'bg-emerald-500/20 text-emerald-400 border-emerald-400/40',
    },
    {
      key: 'students',
      label: 'Students',
      icon: Users,
      onClick: () => navigate('all-students'),
      activeGlow: 'bg-sky-500/20 text-sky-400 border-sky-400/40',
    },
    {
      key: 'fees',
      label: 'Fees',
      icon: CreditCard,
      onClick: () => navigate('fee-collection'),
      activeGlow: 'bg-cyan-500/20 text-cyan-400 border-cyan-400/40',
    },
    {
      key: 'academics',
      label: 'Academics',
      icon: BookOpen,
      onClick: () => navigate('attendance'),
      activeGlow: 'bg-violet-500/20 text-violet-400 border-violet-400/40',
    },
    {
      key: 'more',
      label: 'Modules',
      icon: LayoutGrid,
      onClick: () => setSheetOpen((prev) => !prev),
      activeGlow: 'bg-amber-500/20 text-amber-400 border-amber-400/40',
      badge: unreadNoticeCount,
    },
  ];

  return (
    <>
      {/* iOS GLASSMORPHIC ALL-MODULES BOTTOM SHEET (MOBILE ONLY) */}
      {sheetOpen && (
        <div
          className="fixed inset-0 z-40 lg:hidden flex flex-col justify-end bg-black/60 backdrop-blur-md animate-fade-in"
          onClick={() => setSheetOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="mobile-glass-dock mx-2.5 mb-24 max-h-[76vh] rounded-[32px] overflow-hidden flex flex-col animate-sheet-up relative"
          >
            <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-cyan-300/50 to-transparent pointer-events-none" />

            {/* iOS Drag Handle + Sheet Header */}
            <div className="pt-2.5 pb-3 px-5 border-b border-[var(--border-subtle)] flex-shrink-0">
              <div className="w-10 h-1 rounded-full bg-white/25 mx-auto mb-2.5" />
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-[var(--primary)] to-cyan-400 text-white font-black text-xs flex items-center justify-center flex-shrink-0 shadow-md">
                    {schoolSettings.schoolName.charAt(0)}
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-black text-[var(--text-main)] truncate">
                      All Campus Modules
                    </h3>
                    <p className="text-[10.5px] text-[var(--text-muted)] truncate">
                      {schoolSettings.schoolName} • Session {currentSession}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSheetOpen(false)}
                  className="w-8 h-8 rounded-full glass-pill flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-main)]"
                  aria-label="Close modules drawer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Scrollable All-Modules Content */}
            <div className="p-4 overflow-y-auto ios-scroll space-y-5">
              {/* Top 4 Quick Secondary Module Pods */}
              <div className="grid grid-cols-4 gap-2.5">
                {quickSecondaryApps.map((app) => {
                  const Icon = app.icon;
                  return (
                    <button
                      key={app.id}
                      type="button"
                      onClick={() => navigate(app.id)}
                      className={`relative p-3 rounded-2xl bg-gradient-to-br border flex flex-col items-center justify-center gap-1.5 active:scale-95 transition-all ${app.color}`}
                    >
                      <Icon className="w-5 h-5" />
                      <span className="text-[10px] font-extrabold text-[var(--text-main)]">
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

              {/* Every Sidebar Module Grouped Cleanly */}
              {allModuleGroups.map((group) => (
                <div key={group.title} className="space-y-2">
                  <p
                    className={`text-[10px] font-black uppercase tracking-widest px-1 ${group.accent}`}
                  >
                    {group.title}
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
                          className={`px-3 py-2.5 rounded-2xl border text-left flex items-center gap-2.5 active:scale-[0.98] transition-all ${
                            isCurrent
                              ? 'bg-[var(--primary)]/20 border-[var(--primary)]/50 text-[var(--text-main)] shadow-sm'
                              : 'bg-black/5 dark:bg-white/[0.04] border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-main)]'
                          }`}
                        >
                          <div
                            className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 ${
                              isCurrent
                                ? 'bg-[var(--primary)] text-white'
                                : 'bg-black/10 dark:bg-white/10 text-[var(--text-main)]'
                            }`}
                          >
                            <Icon className="w-3.5 h-3.5" />
                          </div>
                          <span className="text-[11px] font-bold truncate flex-1">
                            {item.label}
                          </span>
                          {item.badge && item.badge > 0 ? (
                            <span className="px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[9px] font-black">
                              {item.badge}
                            </span>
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

      {/* FLOATING iOS LIQUID GLASS BOTTOM NAVBAR (MOBILE ONLY — lg:hidden) */}
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-3 left-3 right-3 z-50 lg:hidden no-print"
        style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
      >
        <div className="mobile-glass-dock rounded-[28px] px-2 py-1.5 flex items-center justify-between gap-1 relative overflow-hidden">
          {/* Specular Top Glass Hairline */}
          <div className="absolute top-0 left-6 right-6 h-[1px] bg-gradient-to-r from-transparent via-white/35 to-transparent pointer-events-none" />

          {dockItems.map((item) => {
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
                className={`relative flex-1 py-1.5 px-1 rounded-[22px] flex flex-col items-center justify-center gap-0.5 border transition-all duration-200 active:scale-95 ${
                  isActive
                    ? `${item.activeGlow} shadow-sm`
                    : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-main)]'
                }`}
              >
                <div className="relative">
                  <Icon className={`w-[18px] h-[18px] transition-transform ${isActive ? 'scale-110' : ''}`} />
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
};
