'use client';

import React, { useMemo, useState } from 'react';
import {
  LayoutDashboard,
  CalendarCheck,
  Award,
  CreditCard,
  UserCircle2,
  Bell,
  Sun,
  Sparkles,
  Moon,
  LogOut,
  ChevronDown,
  ChevronUp,
  Printer,
  ShieldCheck,
  CheckCircle2,
  Clock,
  BookOpen,
  Receipt,
  GraduationCap,
} from 'lucide-react';
import { Student } from '@/types';
import { useAcademic } from '@/lib/academic-context';
import { useAuth } from '@/lib/auth-context';
import { useTheme } from '@/lib/theme-context';
import { AuroraBackground } from '@/components/layout/AuroraBackground';
import { AuroraAnnexView } from '@/components/profile/AuroraAnnexView';

type ScholarTab = 'home' | 'attendance' | 'results' | 'fees' | 'annex';

function computeScholarGpa(
  subjects: { percentage?: number; obtainedMarks?: number; maxMarks: number }[]
): { gpa: string; letter: string } {
  if (!subjects || subjects.length === 0) return { gpa: '0.00', letter: 'N/A' };
  const pts: number[] = subjects.map((s): number => {
    const pct =
      typeof s.percentage === 'number'
        ? s.percentage
        : typeof s.obtainedMarks === 'number' && s.maxMarks > 0
        ? (s.obtainedMarks / s.maxMarks) * 100
        : 0;
    if (pct >= 80) return 5.0;
    if (pct >= 70) return 4.0;
    if (pct >= 60) return 3.5;
    if (pct >= 50) return 3.0;
    if (pct >= 40) return 2.0;
    if (pct >= 33) return 1.0;
    return 0.0;
  });
  const avg = pts.reduce((a, b) => a + b, 0) / pts.length;
  const letter =
    avg >= 5.0
      ? 'A+'
      : avg >= 4.0
      ? 'A'
      : avg >= 3.5
      ? 'A-'
      : avg >= 3.0
      ? 'B'
      : avg >= 2.0
      ? 'C'
      : avg >= 1.0
      ? 'D'
      : 'F';
  return { gpa: avg.toFixed(2), letter };
}

const ScholarRing: React.FC<{ percent: number; color: string; label: string }> = ({
  percent,
  color,
  label,
}) => {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  const r = 24;
  const c = 2 * Math.PI * r;
  const offset = c - (clamped / 100) * c;
  return (
    <div className="relative w-14 h-14 flex items-center justify-center flex-shrink-0">
      <svg className="w-14 h-14 -rotate-90" viewBox="0 0 60 60" aria-hidden="true">
        <circle
          cx="30"
          cy="30"
          r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth="5"
          className="text-black/10 dark:text-white/10"
        />
        <circle
          cx="30"
          cy="30"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
        />
      </svg>
      <span className="absolute text-[10.5px] font-black text-[var(--text-main)]">{label}</span>
    </div>
  );
};

export const AuroraScholarWorkspace: React.FC = () => {
  const {
    students,
    notices,
    markNoticeRead,
    schoolSettings,
    currentSession,
    currentUser,
  } = useAcademic();
  const { activeSchool, syncStatus, signOut } = useAuth();
  const { theme, setTheme } = useTheme();

  const [activeTab, setActiveTab] = useState<ScholarTab>('home');
  const [annexSubTab, setAnnexSubTab] = useState<'notices' | 'profile'>('profile');
  const [hudOpen, setHudOpen] = useState<boolean>(true);

  // Strictly resolve ONLY the logged-in student's own record (zero cross-student leakage!)
  const scholar = useMemo<Student>(() => {
    const linkedAdm = activeSchool?.linkedAdmissionNo?.trim().toUpperCase();
    if (linkedAdm) {
      const exact = students.find((s) => s.admissionNo.trim().toUpperCase() === linkedAdm);
      if (exact) return exact;
    }
    // Fallback strictly synthesized for this logged-in scholar (never leaks another student's data)
    return {
      id: currentUser.id || 'scholar-self',
      admissionNo: linkedAdm || 'SCHOLAR',
      name: currentUser.name || 'Student Scholar',
      photoUrl:
        currentUser.avatarUrl ||
        'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=400&q=80',
      fatherName: 'Registered Guardian',
      motherName: 'Registered Guardian',
      guardianName: 'Registered Guardian',
      contact: 'Listed at School Office',
      email: currentUser.email,
      dateOfBirth: 'On File',
      gender: 'Other',
      bloodGroup: 'On File',
      address: schoolSettings.address || 'Campus Records',
      status: 'Active',
      academicSession: currentSession,
      medium: 'Standard',
      shift: 'Morning',
      class: '—',
      section: '—',
      roll: '—',
      admissionDate: new Date().toISOString().split('T')[0],
      fees: {
        totalFee: 0,
        paidAmount: 0,
        balance: 0,
        admissionFee: 0,
        tuitionFee: 0,
        others: 0,
        currency: '৳',
      },
      assignedSubjects: [],
      feeTransactions: [],
      attendanceMonthly: [],
    };
  }, [activeSchool?.linkedAdmissionNo, students, currentUser, schoolSettings.address, currentSession]);

  // Strictly filter notices to student/parent/all audience (hide internal Staff/Teachers-only circulars)
  const scholarNotices = useMemo(
    () =>
      notices.filter((n) => {
        if (n.isArchived) return false;
        const role = (n.targetRole || 'All').toLowerCase();
        return (
          role === 'all' ||
          role.includes('student') ||
          role.includes('parent') ||
          role.includes('guardian')
        );
      }),
    [notices]
  );

  const unreadScholarNotices = useMemo(
    () => scholarNotices.filter((n) => !n.isRead).length,
    [scholarNotices]
  );

  const avgAttendance = useMemo(() => {
    const arr = scholar.attendanceMonthly || [];
    if (arr.length === 0) return 0;
    return Math.round(arr.reduce((sum, item) => sum + item.percentage, 0) / arr.length);
  }, [scholar.attendanceMonthly]);

  const { gpa, letter } = useMemo(
    () => computeScholarGpa(scholar.assignedSubjects || []),
    [scholar.assignedSubjects]
  );

  const feePaidPct =
    scholar.fees.totalFee > 0
      ? Math.round((scholar.fees.paidAmount / scholar.fees.totalFee) * 100)
      : 100;

  const navItems: {
    id: ScholarTab;
    label: string;
    short: string;
    icon: React.ElementType;
    accent: string;
    badge?: number;
  }[] = [
    {
      id: 'home',
      label: 'Aurora Annex',
      short: 'Home',
      icon: LayoutDashboard,
      accent: 'from-sky-500 to-cyan-400',
    },
    {
      id: 'attendance',
      label: 'My Attendance',
      short: 'Attend',
      icon: CalendarCheck,
      accent: 'from-emerald-500 to-teal-400',
    },
    {
      id: 'results',
      label: 'Exams & Results',
      short: 'Results',
      icon: Award,
      accent: 'from-violet-500 to-indigo-400',
    },
    {
      id: 'fees',
      label: 'My Fees & Receipts',
      short: 'Fees',
      icon: CreditCard,
      accent: 'from-amber-500 to-orange-400',
    },
    {
      id: 'annex',
      label: 'Notices & Profile',
      short: 'Profile',
      icon: UserCircle2,
      accent: 'from-cyan-500 to-emerald-400',
      badge: unreadScholarNotices,
    },
  ];

  const activeNavObj = navItems.find((n) => n.id === activeTab) || navItems[0];
  const ActiveIcon = activeNavObj.icon;

  const handleCycleTheme = () => {
    if (theme === 'white') setTheme('aurora');
    else if (theme === 'aurora') setTheme('ocean');
    else setTheme('white');
  };

  return (
    <div className="min-h-screen relative flex overflow-x-clip">
      <AuroraBackground />

      {/* ================================================================= */}
      {/* DESKTOP FLOATING iOS SCHOLAR SIDEBAR (ZERO ADMIN MODULES)         */}
      {/* ================================================================= */}
      <aside
        className="hidden lg:flex fixed top-3 left-3 bottom-3 w-[256px] z-40 flex-col justify-between select-none rounded-[32px] overflow-hidden no-print"
        style={{
          backgroundColor: 'var(--bg-sidebar)',
          backdropFilter: 'blur(14px) saturate(150%)',
          WebkitBackdropFilter: 'blur(14px) saturate(150%)',
          border: '1px solid var(--sidebar-border)',
          boxShadow:
            '0 18px 42px -10px rgba(0, 0, 0, 0.45), inset 0 1px 1px 0 rgba(255, 255, 255, 0.22)',
        }}
      >
        {/* Top Crest + Scholar Identity Pod */}
        <div className="p-4 border-b border-[var(--sidebar-border)] space-y-3">
          <div className="flex items-center justify-center py-1">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logos/aurora_pathshala_brand.png"
              alt="Aurora Pathshala"
              className="h-14 w-auto object-contain filter drop-shadow-[0_4px_14px_rgba(245,158,11,0.35)]"
            />
          </div>

          <div className="p-2.5 rounded-2xl bg-black/30 border border-white/10 flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl overflow-hidden border border-cyan-300/50 flex-shrink-0 bg-slate-900">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={scholar.photoUrl}
                alt={scholar.name}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-black text-white truncate leading-tight">
                {scholar.name}
              </p>
              <p className="text-[10px] font-mono text-cyan-300/90 truncate mt-0.5">
                {scholar.admissionNo} • Cls {scholar.class} ({scholar.section})
              </p>
            </div>
          </div>
        </div>

        {/* 5 Exclusive Scholar Navigation Pods */}
        <nav className="flex-1 overflow-y-auto ios-scroll p-3 space-y-1.5">
          <p className="px-3 pb-1 text-[9.5px] font-black uppercase tracking-widest text-[var(--sidebar-muted)] flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-sky-400" />
            <span>AURORA ANNEX</span>
          </p>
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-2xl text-xs font-bold transition-all ${
                  isActive
                    ? `bg-gradient-to-r ${item.accent} text-white shadow-lg ring-1 ring-white/25`
                    : 'text-[var(--sidebar-text)] hover:bg-white/10'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`w-7 h-7 rounded-xl flex items-center justify-center flex-shrink-0 ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : 'bg-white/5 border border-white/10 text-[var(--sidebar-muted)]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                  </span>
                  <span className="truncate">{item.label}</span>
                </span>
                {item.badge && item.badge > 0 ? (
                  <span className="px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[9px] font-black">
                    {item.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>

        {/* Bottom School Info + Sign Out */}
        <div className="p-3 border-t border-[var(--sidebar-border)] bg-black/15 space-y-2">
          <div className="px-3 py-2 rounded-2xl bg-black/30 border border-white/10">
            <p className="text-[11px] font-black text-white truncate">
              {activeSchool?.schoolName || schoolSettings.schoolName}
            </p>
            <p className="text-[9.5px] font-mono text-emerald-300 flex items-center gap-1.5 mt-0.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              <span>
                {syncStatus === 'synced' ? 'Cloud Live' : 'Aurora Annex'} • {currentSession}
              </span>
            </p>
          </div>

          <button
            type="button"
            onClick={() => void signOut()}
            className="w-full py-2 px-3 rounded-xl text-xs font-bold text-rose-300 hover:bg-rose-500/20 border border-rose-400/25 flex items-center justify-center gap-1.5 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* ================================================================= */}
      {/* MAIN CONTENT AREA WITH COLLAPSIBLE DYNAMIC ISLAND TOP HUD         */}
      {/* ================================================================= */}
      <div className="flex-1 flex flex-col min-h-screen lg:pl-[272px] relative z-10 w-full min-w-0 max-w-full">
        {/* Top Collapsible Scholar HUD */}
        {!hudOpen ? (
          <div className="sticky top-0 z-30 pt-2 pb-1 px-3 flex justify-center pointer-events-none w-full no-print">
            <button
              type="button"
              onClick={() => setHudOpen(true)}
              className="pointer-events-auto glass-island-header rounded-full pl-2 pr-3 py-1.5 flex items-center gap-2 shadow-xl hover:border-[var(--primary)] active:scale-95 transition-all animate-hud-in"
            >
              <span className="w-5 h-5 rounded-full bg-gradient-to-tr from-sky-500 to-emerald-400 text-white flex items-center justify-center">
                <ActiveIcon className="w-3 h-3" />
              </span>
              <span className="text-[11px] font-black text-[var(--text-main)]">
                {activeNavObj.label}
              </span>
              {unreadScholarNotices > 0 && (
                <span className="min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[9px] font-black flex items-center justify-center">
                  {unreadScholarNotices}
                </span>
              )}
              <span className="h-3.5 w-[1px] bg-[var(--border-subtle)]" />
              <span className="inline-flex items-center gap-0.5 text-[10px] font-black uppercase text-[var(--primary)]">
                <span>HUD</span>
                <ChevronDown className="w-3.5 h-3.5" />
              </span>
            </button>
          </div>
        ) : (
          <div className="sticky top-0 z-30 px-2.5 sm:px-6 pt-2.5 sm:pt-3 pb-2 w-full no-print">
            <header className="glass-island-header rounded-full sm:rounded-3xl flex items-center justify-between gap-2 px-3 sm:px-5 py-2 shadow-xl animate-hud-in">
              <div className="flex items-center gap-2 min-w-0">
                <div className="flex lg:hidden w-8 h-8 rounded-full overflow-hidden ring-1 ring-cyan-400/50 bg-[#000317] flex-shrink-0">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/icon.png"
                    alt="Aurora Pathshala"
                    className="w-full h-full object-cover scale-110"
                  />
                </div>
                <div className="glass-pill pl-1.5 pr-3 py-1 rounded-full flex items-center gap-2 min-w-0">
                  <span className="w-6 h-6 rounded-full bg-gradient-to-tr from-sky-500 to-emerald-400 text-white flex items-center justify-center flex-shrink-0">
                    <ActiveIcon className="w-3.5 h-3.5" />
                  </span>
                  <span className="text-xs font-black text-[var(--text-main)] truncate">
                    {activeNavObj.label}
                  </span>
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 flex-shrink-0" />
                </div>
              </div>

              <div className="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">
                {/* Mobile 1-Tap Theme Cycle */}
                <button
                  type="button"
                  onClick={handleCycleTheme}
                  className="sm:hidden w-8 h-8 rounded-full glass-pill flex items-center justify-center text-[var(--primary)]"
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

                {/* Desktop 3-Theme Switcher */}
                <div className="hidden sm:flex items-center glass-pill p-1 rounded-2xl">
                  <button
                    type="button"
                    onClick={() => setTheme('white')}
                    className={`p-1.5 rounded-xl transition-all ${
                      theme === 'white'
                        ? 'bg-amber-100 text-amber-600 shadow-sm'
                        : 'text-[var(--text-muted)]'
                    }`}
                    title="White Theme"
                  >
                    <Sun className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setTheme('aurora')}
                    className={`p-1.5 rounded-xl transition-all ${
                      theme === 'aurora'
                        ? 'bg-gradient-to-r from-teal-500 to-emerald-400 text-white shadow-sm'
                        : 'text-[var(--text-muted)]'
                    }`}
                    title="Hybrid Aurora Theme"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setTheme('ocean')}
                    className={`p-1.5 rounded-xl transition-all ${
                      theme === 'ocean'
                        ? 'bg-gradient-to-r from-sky-500 to-blue-500 text-white shadow-sm'
                        : 'text-[var(--text-muted)]'
                    }`}
                    title="Ocean Blue Theme"
                  >
                    <Moon className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Notices Shortcut */}
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('annex');
                    setAnnexSubTab('notices');
                  }}
                  className="glass-pill relative w-8 h-8 rounded-full flex items-center justify-center text-[var(--text-main)]"
                  title="Campus Notices"
                >
                  <Bell className="w-3.5 h-3.5" />
                  {unreadScholarNotices > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 bg-rose-500 text-white text-[9px] font-black rounded-full flex items-center justify-center">
                      {unreadScholarNotices}
                    </span>
                  )}
                </button>

                {/* Mobile Sign Out Pill */}
                <button
                  type="button"
                  onClick={() => void signOut()}
                  className="lg:hidden glass-pill w-8 h-8 rounded-full flex items-center justify-center text-rose-500"
                  title="Sign Out"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>

                {/* HUD Collapse */}
                <button
                  type="button"
                  onClick={() => setHudOpen(false)}
                  className="glass-pill h-8 px-2 sm:px-2.5 rounded-full flex items-center gap-1 text-[10px] font-black uppercase text-[var(--text-muted)] hover:text-[var(--primary)]"
                  title="Collapse Top HUD"
                >
                  <span className="hidden md:inline">HUD</span>
                  <ChevronUp className="w-3.5 h-3.5" />
                </button>
              </div>
            </header>
          </div>
        )}

        {/* MAIN SCHOLAR MODULE VIEWPORT */}
        <main className="flex-1 px-3 pt-2 pb-28 sm:p-6 sm:pb-28 lg:p-8 max-w-[1380px] w-full mx-auto min-w-0 space-y-5">
          {/* ==================== TAB 1: SCHOLAR HOME ==================== */}
          {activeTab === 'home' && (
            <div className="space-y-5 animate-fade-in">
              {/* Futuristic Scholar Hero Card */}
              <div className="rounded-[30px] overflow-hidden border border-sky-400/35 bg-gradient-to-br from-[#051d2e] via-[#08324a] to-[#0a455a] text-white shadow-xl relative">
                <div className="h-1.5 w-full bg-gradient-to-r from-sky-400 via-emerald-400 to-amber-400" />
                <div className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl overflow-hidden border-2 border-cyan-300/60 bg-slate-900 flex-shrink-0 shadow-lg">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={scholar.photoUrl}
                        alt={scholar.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-sky-400/20 text-sky-200 border border-sky-300/40">
                          {activeSchool?.schoolName || schoolSettings.schoolName}
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-400/20 text-emerald-300 border border-emerald-400/35">
                          Session {currentSession}
                        </span>
                      </div>
                      <h1 className="text-xl sm:text-2xl font-black tracking-tight truncate">
                        Welcome, {scholar.name}
                      </h1>
                      <p className="text-xs font-mono text-sky-100/85 flex flex-wrap items-center gap-x-2">
                        <span>Class {scholar.class} ({scholar.section})</span>
                        <span>•</span>
                        <span>Roll #{scholar.roll}</span>
                        <span>•</span>
                        <span>ID: {scholar.admissionNo}</span>
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('annex');
                      setAnnexSubTab('profile');
                    }}
                    className="px-4 py-2.5 rounded-full bg-white/15 hover:bg-white/25 border border-white/25 text-xs font-black flex items-center justify-center gap-1.5 transition-colors flex-shrink-0"
                  >
                    <ShieldCheck className="w-4 h-4 text-cyan-300" />
                    <span>Open Smart ID Card</span>
                  </button>
                </div>
              </div>

              {/* 4 Futuristic iOS Glass KPI Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="glass-panel rounded-3xl p-4 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-bold text-[var(--text-muted)]">My Attendance</p>
                    <p className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-0.5">
                      {avgAttendance > 0 ? `${avgAttendance}%` : '—'}
                    </p>
                    <p className="text-[10.5px] text-[var(--text-muted)] mt-0.5">
                      {avgAttendance >= 90 ? 'Excellent standing' : 'Session average'}
                    </p>
                  </div>
                  <ScholarRing
                    percent={avgAttendance}
                    color="#10b981"
                    label={avgAttendance > 0 ? `${avgAttendance}%` : '—'}
                  />
                </div>

                <div className="glass-panel rounded-3xl p-4 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-bold text-[var(--text-muted)]">Latest GPA</p>
                    <p className="text-2xl font-black text-sky-600 dark:text-sky-400 mt-0.5">
                      {gpa}
                    </p>
                    <p className="text-[10.5px] text-[var(--text-muted)] mt-0.5">
                      Grade {letter} • NCTB 5.00
                    </p>
                  </div>
                  <ScholarRing
                    percent={(Number(gpa) / 5) * 100}
                    color="#0ea5e9"
                    label={letter}
                  />
                </div>

                <div className="glass-panel rounded-3xl p-4 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-bold text-[var(--text-muted)]">Fees Paid</p>
                    <p className="text-2xl font-black text-[var(--primary)] mt-0.5">
                      ৳{scholar.fees.paidAmount.toLocaleString()}
                    </p>
                    <p className="text-[10.5px] text-[var(--text-muted)] mt-0.5">
                      of ৳{scholar.fees.totalFee.toLocaleString()} total
                    </p>
                  </div>
                  <ScholarRing percent={feePaidPct} color="#14b8a6" label={`${feePaidPct}%`} />
                </div>

                <div className="glass-panel rounded-3xl p-4 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-bold text-[var(--text-muted)]">Fee Balance</p>
                    <p
                      className={`text-2xl font-black mt-0.5 ${
                        scholar.fees.balance > 0
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-emerald-600 dark:text-emerald-400'
                      }`}
                    >
                      {scholar.fees.balance > 0
                        ? `৳${scholar.fees.balance.toLocaleString()}`
                        : 'Paid'}
                    </p>
                    <p className="text-[10.5px] text-[var(--text-muted)] mt-0.5">
                      {scholar.fees.balance > 0 ? 'Payable at school desk' : 'All dues cleared'}
                    </p>
                  </div>
                  <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-400/35 text-amber-500 flex items-center justify-center flex-shrink-0">
                    <Receipt className="w-5 h-5" />
                  </div>
                </div>
              </div>

              {/* Quick Actions + Filtered Campus Notices */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {/* Quick Links */}
                <div className="glass-panel rounded-3xl p-5 space-y-3.5">
                  <h2 className="text-sm font-black text-[var(--text-main)] flex items-center gap-2">
                    <GraduationCap className="w-4 h-4 text-[var(--primary)]" />
                    <span>Aurora Annex Quick Dock</span>
                  </h2>
                  <div className="grid grid-cols-2 gap-2.5 text-xs">
                    {[
                      {
                        label: 'Attendance Report',
                        sub: `${avgAttendance}% average`,
                        tab: 'attendance' as ScholarTab,
                        cls: 'from-emerald-500/15 to-teal-500/5 border-emerald-400/35 text-emerald-700 dark:text-emerald-300',
                      },
                      {
                        label: 'Exam Results',
                        sub: `GPA ${gpa} (${letter})`,
                        tab: 'results' as ScholarTab,
                        cls: 'from-violet-500/15 to-indigo-500/5 border-violet-400/35 text-violet-700 dark:text-violet-300',
                      },
                      {
                        label: 'Fee Receipts',
                        sub: `${scholar.feeTransactions.length} records`,
                        tab: 'fees' as ScholarTab,
                        cls: 'from-amber-500/15 to-orange-500/5 border-amber-400/35 text-amber-700 dark:text-amber-300',
                      },
                      {
                        label: 'Smart ID & PIN',
                        sub: 'Aurora Annex',
                        tab: 'annex' as ScholarTab,
                        cls: 'from-sky-500/15 to-cyan-500/5 border-sky-400/35 text-sky-700 dark:text-sky-300',
                      },
                    ].map((card) => (
                      <button
                        key={card.label}
                        type="button"
                        onClick={() => setActiveTab(card.tab)}
                        className={`p-3.5 rounded-2xl border bg-gradient-to-br text-left hover:scale-[1.02] active:scale-[0.98] transition-transform ${card.cls}`}
                      >
                        <p className="font-black text-[var(--text-main)]">{card.label}</p>
                        <p className="text-[10.5px] opacity-85 mt-0.5">{card.sub}</p>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Filtered Student & Parent Notices */}
                <div className="glass-panel rounded-3xl p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-black text-[var(--text-main)] flex items-center gap-2">
                      <Bell className="w-4 h-4 text-sky-500" />
                      <span>Campus Circulars</span>
                    </h2>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('annex');
                        setAnnexSubTab('notices');
                      }}
                      className="text-[11px] font-bold text-[var(--primary)] hover:underline"
                    >
                      View all →
                    </button>
                  </div>
                  <div className="space-y-2 text-xs">
                    {scholarNotices.length === 0 ? (
                      <p className="text-[var(--text-muted)] text-xs py-4 text-center">
                        No active notices for students right now.
                      </p>
                    ) : (
                      scholarNotices.slice(0, 3).map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => {
                            markNoticeRead(n.id);
                            setActiveTab('annex');
                            setAnnexSubTab('notices');
                          }}
                          className="w-full text-left p-3 rounded-2xl bg-black/[0.03] dark:bg-white/[0.04] border border-[var(--border-subtle)] hover:border-[var(--primary)] transition-colors"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <p className="font-bold text-[var(--text-main)] truncate">{n.title}</p>
                            <span className="text-[10px] font-mono text-[var(--text-muted)] flex-shrink-0">
                              {n.date}
                            </span>
                          </div>
                          <p className="text-[11px] text-[var(--text-muted)] line-clamp-1 mt-0.5">
                            {n.content}
                          </p>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ==================== TAB 2: MY ATTENDANCE ==================== */}
          {activeTab === 'attendance' && (
            <div className="space-y-5 animate-fade-in">
              <div className="glass-panel rounded-3xl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-black text-[var(--text-main)] flex items-center gap-2">
                    <CalendarCheck className="w-5 h-5 text-emerald-500" />
                    <span>My Attendance Record — {scholar.name}</span>
                  </h2>
                  <p className="text-xs text-[var(--text-muted)] mt-0.5">
                    Personal monthly attendance analytics for Class {scholar.class} ({scholar.section})
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <ScholarRing
                    percent={avgAttendance}
                    color="#10b981"
                    label={avgAttendance > 0 ? `${avgAttendance}%` : '—'}
                  />
                  <div>
                    <p className="text-xs font-black text-[var(--text-main)]">
                      {avgAttendance >= 90 ? 'Excellent Attendance' : 'Session Average'}
                    </p>
                    <p className="text-[11px] text-[var(--text-muted)]">Session {currentSession}</p>
                  </div>
                </div>
              </div>

              <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-3.5">
                <h3 className="text-sm font-black text-[var(--text-main)]">Monthly Breakdown</h3>
                {(scholar.attendanceMonthly || []).length === 0 ? (
                  <p className="text-xs text-[var(--text-muted)] py-6 text-center">
                    Monthly attendance data will appear here as classes are recorded.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {scholar.attendanceMonthly.map((m) => (
                      <div
                        key={m.month}
                        className="p-4 rounded-2xl bg-black/[0.03] dark:bg-white/[0.04] border border-[var(--border-subtle)] space-y-2"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold text-[var(--text-main)]">{m.month}</span>
                          <span className="font-mono font-black text-emerald-600 dark:text-emerald-400">
                            {m.percentage}%
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-cyan-400"
                            style={{ width: `${Math.min(100, m.percentage)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ==================== TAB 3: EXAMS & RESULTS ==================== */}
          {activeTab === 'results' && (
            <div className="space-y-5 animate-fade-in">
              <div className="glass-panel rounded-3xl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-black text-[var(--text-main)] flex items-center gap-2">
                    <Award className="w-5 h-5 text-violet-500" />
                    <span>My Academic Results &amp; Transcript</span>
                  </h2>
                  <p className="text-xs text-[var(--text-muted)] mt-0.5">
                    {scholar.name} • Roll #{scholar.roll} • Class {scholar.class} ({scholar.section})
                  </p>
                </div>
                <div className="flex items-center gap-2.5">
                  <span className="px-3.5 py-1.5 rounded-full text-xs font-black bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-400/35">
                    GPA {gpa} / 5.00 ({letter})
                  </span>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="px-4 py-1.5 rounded-full text-xs font-bold bg-[var(--primary)] text-white flex items-center gap-1.5 shadow-sm no-print"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Print Result</span>
                  </button>
                </div>
              </div>

              <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-3">
                <h3 className="text-sm font-black text-[var(--text-main)] flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-[var(--primary)]" />
                  <span>Subject-Wise Marks</span>
                </h3>
                {(scholar.assignedSubjects || []).length === 0 ? (
                  <p className="text-xs text-[var(--text-muted)] py-6 text-center">
                    Published subject marks will appear here after exam grading.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {scholar.assignedSubjects.map((sub) => {
                      const pct =
                        typeof sub.percentage === 'number'
                          ? sub.percentage
                          : typeof sub.obtainedMarks === 'number' && sub.maxMarks > 0
                          ? Math.round((sub.obtainedMarks / sub.maxMarks) * 100)
                          : 0;
                      return (
                        <div
                          key={sub.id}
                          className="p-3.5 rounded-2xl bg-black/[0.03] dark:bg-white/[0.04] border border-[var(--border-subtle)] space-y-2"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                            <div>
                              <p className="font-black text-[var(--text-main)]">{sub.name}</p>
                              <p className="text-[10.5px] text-[var(--text-muted)]">
                                {sub.code} • Instructor: {sub.teacher}
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="font-mono font-black text-[var(--text-main)]">
                                {sub.obtainedMarks ?? '—'} / {sub.maxMarks}
                              </span>
                              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-400/35">
                                {sub.grade || 'A+'}
                              </span>
                            </div>
                          </div>
                          <div className="h-1.5 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-sky-500 to-violet-500"
                              style={{ width: `${Math.min(100, pct)}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ==================== TAB 4: MY FEES & RECEIPTS ==================== */}
          {activeTab === 'fees' && (
            <div className="space-y-5 animate-fade-in">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="glass-panel rounded-3xl p-5">
                  <p className="text-[11px] font-bold text-[var(--text-muted)] uppercase">
                    Total Session Fee
                  </p>
                  <p className="text-2xl font-black text-[var(--text-main)] mt-1">
                    ৳{scholar.fees.totalFee.toLocaleString()}
                  </p>
                </div>
                <div className="glass-panel rounded-3xl p-5 border-emerald-400/30">
                  <p className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 uppercase">
                    Paid Amount
                  </p>
                  <p className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1">
                    ৳{scholar.fees.paidAmount.toLocaleString()}
                  </p>
                </div>
                <div className="glass-panel rounded-3xl p-5 border-rose-400/30">
                  <p className="text-[11px] font-bold text-rose-600 dark:text-rose-400 uppercase">
                    Remaining Balance
                  </p>
                  <p className="text-2xl font-black text-rose-600 dark:text-rose-400 mt-1">
                    ৳{scholar.fees.balance.toLocaleString()}
                  </p>
                </div>
              </div>

              <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-3.5">
                <h3 className="text-sm font-black text-[var(--text-main)] flex items-center gap-2">
                  <Receipt className="w-4 h-4 text-[var(--primary)]" />
                  <span>My Payment Receipts</span>
                </h3>
                {(scholar.feeTransactions || []).length === 0 ? (
                  <p className="text-xs text-[var(--text-muted)] py-6 text-center">
                    No fee payment receipts recorded yet for this session.
                  </p>
                ) : (
                  <div className="space-y-2.5 text-xs">
                    {scholar.feeTransactions.map((tx) => (
                      <div
                        key={tx.id}
                        className="p-3.5 rounded-2xl bg-black/[0.03] dark:bg-white/[0.04] border border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-3"
                      >
                        <div>
                          <p className="font-black text-[var(--text-main)]">{tx.feeType}</p>
                          <p className="text-[10.5px] font-mono text-[var(--text-muted)] mt-0.5">
                            Receipt: {tx.receiptNo} • {tx.date} • {tx.mode}
                          </p>
                        </div>
                        <div className="flex items-center gap-2.5">
                          <span className="text-sm font-black text-emerald-600 dark:text-emerald-400">
                            ৳{tx.paid.toLocaleString()}
                          </span>
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-400/35">
                            {tx.status}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ==================== TAB 5: NOTICES & AURORA ANNEX ==================== */}
          {activeTab === 'annex' && (
            <div className="space-y-5 animate-fade-in">
              <div className="glass-panel rounded-2xl p-1.5 flex items-center gap-1.5 max-w-md no-print">
                <button
                  type="button"
                  onClick={() => setAnnexSubTab('profile')}
                  className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                    annexSubTab === 'profile'
                      ? 'bg-[var(--primary)] text-white shadow-sm'
                      : 'text-[var(--text-muted)]'
                  }`}
                >
                  <UserCircle2 className="w-3.5 h-3.5" />
                  <span>Aurora Annex &amp; ID</span>
                </button>
                <button
                  type="button"
                  onClick={() => setAnnexSubTab('notices')}
                  className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                    annexSubTab === 'notices'
                      ? 'bg-sky-500 text-white shadow-sm'
                      : 'text-[var(--text-muted)]'
                  }`}
                >
                  <Bell className="w-3.5 h-3.5" />
                  <span>Campus Notices ({scholarNotices.length})</span>
                </button>
              </div>

              {annexSubTab === 'profile' ? (
                <AuroraAnnexView initialTab="profile" />
              ) : (
                <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-3">
                  <h2 className="text-sm font-black text-[var(--text-main)] flex items-center gap-2">
                    <Bell className="w-4 h-4 text-sky-500" />
                    <span>Official Notices for Students &amp; Parents</span>
                  </h2>
                  {scholarNotices.length === 0 ? (
                    <p className="text-xs text-[var(--text-muted)] py-6 text-center">
                      No active campus notices right now.
                    </p>
                  ) : (
                    <div className="space-y-2.5 text-xs">
                      {scholarNotices.map((n) => (
                        <div
                          key={n.id}
                          onClick={() => markNoticeRead(n.id)}
                          className={`p-4 rounded-2xl border cursor-pointer transition-colors ${
                            !n.isRead
                              ? 'bg-sky-500/[0.08] border-sky-400/35'
                              : 'bg-black/[0.03] dark:bg-white/[0.04] border-[var(--border-subtle)]'
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="font-black text-[var(--text-main)] flex items-center gap-1.5">
                              {!n.isRead ? (
                                <Clock className="w-3.5 h-3.5 text-sky-500" />
                              ) : (
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                              )}
                              <span>{n.title}</span>
                            </p>
                            <span className="text-[10px] font-mono text-[var(--text-muted)]">
                              {n.date} • {n.targetRole}
                            </span>
                          </div>
                          <p className="text-[11.5px] text-[var(--text-muted)] mt-1.5 leading-relaxed">
                            {n.content}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </main>
      </div>

      {/* ================================================================= */}
      {/* MOBILE-ONLY FLOATING COLORFUL iOS GLASS BOTTOM DOCK               */}
      {/* ================================================================= */}
      <nav
        aria-label="Scholar mobile navigation"
        className="fixed bottom-3 left-3 right-3 z-50 lg:hidden no-print"
        style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
      >
        <div className="mobile-glass-dock rounded-[28px] px-2 py-1.5 flex items-center justify-between gap-1 relative overflow-hidden">
          <div className="absolute top-0 left-5 right-5 h-[1.5px] bg-gradient-to-r from-sky-400/60 via-emerald-400/65 to-amber-400/60 pointer-events-none" />
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`relative flex-1 py-1.5 px-1 rounded-[22px] flex flex-col items-center justify-center gap-0.5 border transition-all active:scale-95 ${
                  isActive
                    ? 'bg-sky-500/20 text-sky-600 dark:text-sky-300 border-sky-400/50 shadow-sm'
                    : 'border-transparent text-[var(--text-muted)]'
                }`}
              >
                <div className="relative">
                  <Icon className="w-[18px] h-[18px]" />
                  {item.badge && item.badge > 0 ? (
                    <span className="absolute -top-1 -right-2 min-w-[14px] h-3.5 px-1 rounded-full bg-rose-500 text-white text-[8px] font-black flex items-center justify-center">
                      {item.badge}
                    </span>
                  ) : null}
                </div>
                <span className="text-[9.5px] font-extrabold tracking-tight leading-none">
                  {item.short}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};
