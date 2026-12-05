'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Users,
  Wallet,
  Calendar,
  ArrowRight,
  TrendingUp,
  AlertCircle,
  Sliders,
  MapPin,
  UserPlus,
  Zap,
  CalendarCheck,
  CalendarDays,
  Bell,
  Briefcase,
  Clock,
  Sparkles,
  Pin,
  CheckCircle2,
  Smartphone,
  ShieldAlert,
  GraduationCap,
} from 'lucide-react';
import { useAcademic } from '@/lib/academic-context';
import {
  AdminConfigBundle,
  getDefaultAdminConfig,
  loadAdminConfig,
} from '@/components/settings/admin-store';
import {
  DEFAULT_TRANSACTIONS,
  FinanceTransaction,
  loadFinanceTransactions,
} from '@/components/finance/finance-store';
import {
  PAYROLL_MONTHS,
  PayrollLedgerMap,
  computeNetPayable,
  getPayrollRecordForStaff,
  loadPayrollLedger,
  loadStaffList,
} from '@/components/staff/staff-store';
import {
  AcademicsBundle,
  getDefaultAcademicsBundle,
  loadAcademicsBundle,
} from '@/components/academics/academics-store';
import {
  StudentsMetaBundle,
  computeStudentAcademicStats,
  getDefaultStudentsMeta,
  loadStudentsMeta,
} from '@/components/students/students-store';
import { sampleStaffList } from '@/lib/data/initial-data';
import { StaffMember } from '@/types';
import { onCloudModuleSync } from '@/lib/supabase/cloud-sync';
import {
  CashflowDataPoint,
  DashboardAnalyticsChart,
  RadialRing,
} from './DashboardAnalyticsChart';

function daysUntilDate(isoDate: string): number | null {
  if (!isoDate) return null;
  const target = new Date(isoDate);
  if (Number.isNaN(target.getTime())) return null;
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  target.setHours(0, 0, 0, 0);
  return Math.round((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
}

/**
 * Isolated 1-second live clock component so ticking NEVER re-renders
 * the parent Dashboard or Recharts AreaChart.
 */
const LiveCampusClock: React.FC = React.memo(() => {
  const [clockText, setClockText] = useState<{ time: string; date: string } | null>(null);

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      setClockText({
        time: now.toLocaleTimeString('en-US', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: true,
        }),
        date: now.toLocaleDateString('en-GB', {
          weekday: 'short',
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        }),
      });
    };
    updateClock();
    const timer = setInterval(updateClock, 1000);
    return () => clearInterval(timer);
  }, []);

  if (!clockText) return null;

  return (
    <div className="hidden md:flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-slate-950/60 border border-cyan-400/25 text-white shadow-lg">
      <Clock className="w-3.5 h-3.5 text-cyan-300" />
      <span className="font-mono font-black text-xs text-cyan-200">{clockText.time}</span>
      <span className="text-[10px] text-slate-300 border-l border-white/20 pl-2">
        {clockText.date}
      </span>
    </div>
  );
});
LiveCampusClock.displayName = 'LiveCampusClock';

export const AdministrativeDashboard: React.FC = () => {
  const {
    setActiveView,
    setSelectedStudent,
    students,
    notices,
    unreadNoticeCount,
    schoolSettings,
    currentSession,
  } = useAcademic();

  // Live cross-module stores (hydrated cleanly on client)
  const [adminConfig, setAdminConfig] = useState<AdminConfigBundle>(getDefaultAdminConfig);
  const [financeTxs, setFinanceTxs] = useState<FinanceTransaction[]>(DEFAULT_TRANSACTIONS);
  const [staffList, setStaffList] = useState<StaffMember[]>(sampleStaffList);
  const [payrollLedger, setPayrollLedger] = useState<PayrollLedgerMap>({});
  const [academics, setAcademics] = useState<AcademicsBundle>(getDefaultAcademicsBundle);
  const [studentsMeta, setStudentsMeta] = useState<StudentsMetaBundle>(getDefaultStudentsMeta);

  useEffect(() => {
    const hydrateDashboardStores = () => {
      setAdminConfig(loadAdminConfig());
      setFinanceTxs(loadFinanceTransactions());
      setStaffList(loadStaffList());
      setPayrollLedger(loadPayrollLedger());
      setAcademics(loadAcademicsBundle());
      setStudentsMeta(loadStudentsMeta());
    };
    hydrateDashboardStores();
    return onCloudModuleSync(
      ['admin_config', 'finance', 'budgets', 'staff', 'payroll', 'academics', 'students_meta'],
      hydrateDashboardStores
    );
  }, []);

  // 1. Live Core Telemetry Metrics
  const telemetry = useMemo(() => {
    const activeStudents = students.filter((s) => s.status === 'Active');
    const totalSeats = adminConfig.classes.reduce(
      (sum, c) => sum + c.sections.reduce((s2, sec) => s2 + sec.capacity, 0),
      0
    );
    const occupancyPct =
      totalSeats > 0 ? Math.min(100, Math.round((activeStudents.length / totalSeats) * 100)) : 0;

    let totalFeeBilled = 0;
    let totalFeePaid = 0;
    let totalFeeDue = 0;
    let defaultersCount = 0;
    let attSum = 0;

    const channelTotals: Record<string, number> = {
      Cash: 0,
      bKash: 0,
      Nagad: 0,
      Bank: 0,
      Digital: 0,
    };

    for (const s of students) {
      totalFeeBilled += s.fees.totalFee;
      totalFeePaid += s.fees.paidAmount;
      totalFeeDue += s.fees.balance;
      if (s.fees.balance > 0) defaultersCount += 1;
      attSum += computeStudentAcademicStats(s).avgAttendance;

      for (const tx of s.feeTransactions) {
        if (tx.mode === 'Cash') channelTotals.Cash += tx.paid;
        else if (tx.mode === 'bKash') channelTotals.bKash += tx.paid;
        else if (tx.mode === 'Nagad') channelTotals.Nagad += tx.paid;
        else if (tx.mode === 'Bank') channelTotals.Bank += tx.paid;
        else channelTotals.Digital += tx.paid;
      }
    }

    const feeRatePct =
      totalFeeBilled > 0 ? Math.round((totalFeePaid / totalFeeBilled) * 100) : 100;
    const avgAttendancePct =
      students.length > 0 ? Math.round(attSum / students.length) : 95;

    // Finance Cashbook live totals
    const finIncome = financeTxs
      .filter((t) => t.type === 'income' && t.status !== 'Rejected')
      .reduce((acc, t) => acc + t.amount, 0);
    const finExpense = financeTxs
      .filter((t) => t.type === 'expense' && t.status !== 'Rejected')
      .reduce((acc, t) => acc + t.amount, 0);
    const netSurplus = finIncome - finExpense;
    const surplusMarginPct =
      finIncome > 0 ? Math.max(0, Math.min(100, Math.round((netSurplus / finIncome) * 100))) : 0;

    // Staff Payroll pending count for current month
    const now = new Date();
    const currentMonthLabel = `${PAYROLL_MONTHS[now.getMonth()] || 'April'} ${now.getFullYear()}`;
    let pendingPayrollCount = 0;
    let pendingPayrollAmount = 0;
    staffList.forEach((st) => {
      const rec = getPayrollRecordForStaff(payrollLedger, currentMonthLabel, st);
      if (rec.status !== 'Paid') {
        pendingPayrollCount += 1;
        pendingPayrollAmount += computeNetPayable(st, rec);
      }
    });

    // Open Admission Enquiries
    const openEnquiries = studentsMeta.enquiries.filter(
      (e) => e.status === 'New' || e.status === 'Follow-Up' || e.status === 'Interview'
    ).length;

    return {
      activeStudentsCount: activeStudents.length,
      totalSeats,
      occupancyPct,
      totalFeeBilled,
      totalFeePaid,
      totalFeeDue,
      defaultersCount,
      feeRatePct,
      avgAttendancePct,
      finIncome,
      finExpense,
      netSurplus,
      surplusMarginPct,
      staffCount: staffList.length,
      pendingPayrollCount,
      pendingPayrollAmount,
      openEnquiries,
      channelTotals,
    };
  }, [students, adminConfig.classes, financeTxs, staffList, payrollLedger, studentsMeta.enquiries]);

  // 2. Interactive 6-Month Cashflow & Fee Inflow Series (seeded smoothly + synced with live ledger)
  const chartData: CashflowDataPoint[] = useMemo(() => {
    const base: CashflowDataPoint[] = [
      { month: 'Jan', income: 420000, expense: 295000, fees: 365000 },
      { month: 'Feb', income: 465000, expense: 310000, fees: 410000 },
      { month: 'Mar', income: 448000, expense: 302000, fees: 392000 },
      { month: 'Apr', income: 512000, expense: 325000, fees: 455000 },
      { month: 'May', income: 538000, expense: 334000, fees: 478000 },
      {
        month: 'Jun',
        income: Math.max(485000, telemetry.finIncome),
        expense: Math.max(315000, telemetry.finExpense),
        fees: Math.max(420000, telemetry.totalFeePaid + 410000),
      },
    ];
    return base;
  }, [telemetry.finIncome, telemetry.finExpense, telemetry.totalFeePaid]);

  // 3. Live Class Seat Occupancy Breakdown
  const classOccupancy = useMemo(() => {
    const palette = [
      'from-emerald-400 to-teal-400',
      'from-cyan-400 to-sky-400',
      'from-violet-400 to-indigo-400',
      'from-amber-400 to-orange-400',
      'from-rose-400 to-pink-400',
    ];
    const map = new Map<string, { label: string; count: number; capacity: number }>();

    adminConfig.classes.slice(0, 6).forEach((cls) => {
      const m = cls.name.match(/\d+/);
      const key = m ? m[0] : cls.name;
      const cap = cls.sections.reduce((s, sec) => s + sec.capacity, 0) || 40;
      map.set(key, { label: cls.name, count: 0, capacity: cap });
    });

    students
      .filter((s) => s.status === 'Active')
      .forEach((s) => {
        const cur = map.get(s.class) || {
          label: `Class ${s.class}`,
          count: 0,
          capacity: 40,
        };
        cur.count += 1;
        map.set(s.class, cur);
      });

    return Array.from(map.values())
      .slice(0, 5)
      .map((item, idx) => ({
        ...item,
        pct: item.capacity > 0 ? Math.min(100, Math.round((item.count / item.capacity) * 100)) : 0,
        grad: palette[idx % palette.length],
      }));
  }, [adminConfig.classes, students]);

  // 4. Payment Channel Mix Percentages
  const channelMix = useMemo(() => {
    const entries = [
      { label: 'Cash', val: telemetry.channelTotals.Cash, color: 'bg-emerald-400', text: 'text-emerald-400' },
      { label: 'Bank', val: telemetry.channelTotals.Bank, color: 'bg-sky-400', text: 'text-sky-400' },
      { label: 'bKash', val: telemetry.channelTotals.bKash, color: 'bg-pink-400', text: 'text-pink-400' },
      { label: 'Nagad', val: telemetry.channelTotals.Nagad, color: 'bg-orange-400', text: 'text-orange-400' },
      { label: 'Online', val: telemetry.channelTotals.Digital, color: 'bg-violet-400', text: 'text-violet-400' },
    ];
    const sum = entries.reduce((acc, e) => acc + e.val, 0) || 1;
    return entries.map((e) => ({
      ...e,
      pct: Math.round((e.val / sum) * 100),
    }));
  }, [telemetry.channelTotals]);

  // 5. Live Notices Feed (pinned first, non-archived)
  const liveNotices = useMemo(() => {
    return [...notices]
      .filter((n) => !n.isArchived)
      .sort((a, b) => Number(Boolean(b.isPinned)) - Number(Boolean(a.isPinned)))
      .slice(0, 4);
  }, [notices]);

  // 6. Live Exams with Paper Count & Countdown
  const liveExams = useMemo(() => {
    return academics.exams.slice(0, 3).map((ex) => {
      const papers = academics.examRoutines.filter((r) => r.examId === ex.id).length;
      const daysLeft = daysUntilDate(ex.startDate);
      return { ...ex, papers, daysLeft };
    });
  }, [academics.exams, academics.examRoutines]);

  const showBanner = schoolSettings.showDashboardBanner !== false;

  // Quick Command Dock Shortcuts
  const quickCommands = [
    {
      label: 'New Admission',
      icon: UserPlus,
      view: 'new-admission',
      style: 'bg-emerald-500/15 border-emerald-400/35 text-emerald-400 hover:bg-emerald-500 hover:text-white',
    },
    {
      label: 'Collect Fee',
      icon: Zap,
      view: 'quick-fee-collect',
      style: 'bg-cyan-500/15 border-cyan-400/35 text-cyan-400 hover:bg-cyan-500 hover:text-white',
    },
    {
      label: 'Daily Attendance',
      icon: CalendarCheck,
      view: 'attendance',
      style: 'bg-sky-500/15 border-sky-400/35 text-sky-400 hover:bg-sky-500 hover:text-white',
    },
    {
      label: 'Exams & Routine',
      icon: CalendarDays,
      view: 'exams',
      style: 'bg-amber-500/15 border-amber-400/35 text-amber-400 hover:bg-amber-500 hover:text-white',
    },
    {
      label: 'Publish Notice',
      icon: Bell,
      view: 'notices',
      style: 'bg-violet-500/15 border-violet-400/35 text-violet-400 hover:bg-violet-500 hover:text-white',
    },
    {
      label: 'Staff Payroll',
      icon: Briefcase,
      view: 'salary-management',
      style: 'bg-rose-500/15 border-rose-400/35 text-rose-400 hover:bg-rose-500 hover:text-white',
    },
  ];

  return (
    <div className="w-full space-y-6 animate-fade-in">
      {/* 1. FUTURISTIC LIVE CAMPUS TELEMETRY HERO BANNER */}
      {showBanner && (
        <section className="relative w-full rounded-[32px] overflow-hidden border border-cyan-400/25 shadow-2xl min-h-[185px] sm:min-h-[215px] flex items-center group">
          {schoolSettings.bannerUrl ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={schoolSettings.bannerUrl}
                alt={`${schoolSettings.schoolName} Banner`}
                className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.02]"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-950/65 to-slate-950/40 backdrop-blur-[1px]" />
            </>
          ) : (
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  'radial-gradient(circle 280px at 88% 12%, rgba(34,211,238,0.28), transparent 70%), radial-gradient(circle 260px at 34% 98%, rgba(16,185,129,0.24), transparent 70%), radial-gradient(circle 220px at 8% 52%, rgba(139,92,246,0.20), transparent 70%), linear-gradient(135deg, #041320 0%, #083847 52%, #04101c 100%)',
              }}
            />
          )}

          {/* Subtle Cyber Micro-Grid Overlay */}
          <div
            className="absolute inset-0 pointer-events-none opacity-45"
            style={{
              backgroundImage:
                'linear-gradient(rgba(255,255,255,0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.035) 1px, transparent 1px)',
              backgroundSize: '22px 22px',
            }}
          />
          <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-cyan-300/50 to-transparent pointer-events-none" />

          {/* Top-Right Telemetry Clock + Customize Pill */}
          <div className="absolute top-3.5 right-3.5 sm:top-4 sm:right-4 z-20 flex items-center gap-2">
            <LiveCampusClock />

            <button
              type="button"
              onClick={() => setActiveView('admin-settings')}
              className="px-3 py-1.5 rounded-full bg-black/45 hover:bg-black/65 border border-white/20 text-[10.5px] font-bold text-white/90 hover:text-white flex items-center gap-1.5 transition-colors shadow-lg"
              title="Edit School Name, Logo & Hero Banner in Settings"
            >
              <Sliders className="w-3 h-3 text-emerald-300" />
              <span className="hidden sm:inline">Customize</span>
            </button>
          </div>

          {/* Hero Content */}
          <div className="relative z-10 w-full px-5 sm:px-8 py-6 flex flex-col sm:flex-row items-start sm:items-center gap-5 sm:gap-6">
            {/* Circular School Logo Pod */}
            <div className="relative flex-shrink-0">
              <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full p-1.5 bg-white/15 backdrop-blur-sm ring-2 ring-cyan-300/45 shadow-[0_14px_38px_rgba(0,0,0,0.5)] flex items-center justify-center overflow-hidden transition-transform duration-200 group-hover:scale-105">
                {schoolSettings.schoolLogoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={schoolSettings.schoolLogoUrl}
                    alt={`${schoolSettings.schoolName} Logo`}
                    className="w-full h-full rounded-full object-cover bg-white/95"
                  />
                ) : (
                  <div className="w-full h-full rounded-full bg-gradient-to-tr from-emerald-500 via-teal-500 to-cyan-400 flex items-center justify-center text-white font-black text-2xl sm:text-3xl tracking-tight shadow-inner">
                    {schoolSettings.schoolName
                      .split(' ')
                      .filter(Boolean)
                      .slice(0, 2)
                      .map((w) => w[0])
                      .join('')
                      .toUpperCase() || 'AP'}
                  </div>
                )}
              </div>
              <span
                className="absolute bottom-1 right-1 w-4 h-4 rounded-full bg-emerald-400 ring-2 ring-slate-950 shadow-[0_0_12px_#34d399]"
                title="Campus Systems Online"
              />
            </div>

            {/* Institutional Text & Live Telemetry Strip */}
            <div className="min-w-0 flex-1 text-white space-y-2 sm:pr-44">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-400/20 border border-emerald-300/35 text-[10px] font-bold text-emerald-200">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-300 shadow-[0_0_6px_#6ee7b7]" />
                  <span>CAMPUS OS LIVE</span>
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-cyan-400/15 border border-cyan-300/30 text-[10px] font-bold text-cyan-200">
                  <Calendar className="w-3 h-3" />
                  <span>Session {currentSession}</span>
                </span>
                {schoolSettings.eiin && (
                  <span className="px-2.5 py-0.5 rounded-full bg-white/10 border border-white/20 text-[10px] font-mono font-bold text-white/90">
                    EIIN: {schoolSettings.eiin}
                  </span>
                )}
                {schoolSettings.board && (
                  <span className="px-2.5 py-0.5 rounded-full bg-white/10 border border-white/20 text-[10px] font-semibold text-white/85">
                    {schoolSettings.board}
                  </span>
                )}
              </div>

              <h2 className="text-xl sm:text-2xl lg:text-3xl font-black tracking-tight leading-tight drop-shadow-sm truncate">
                {schoolSettings.schoolName}
              </h2>

              <p className="text-xs sm:text-sm text-white/80 font-medium line-clamp-1">
                {schoolSettings.tagline}
              </p>

              {/* Live Telemetry Mini-Strip */}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-[11px] text-slate-200">
                {schoolSettings.address && (
                  <span className="inline-flex items-center gap-1 text-white/75 truncate max-w-xs">
                    <MapPin className="w-3 h-3 text-cyan-300 flex-shrink-0" />
                    <span className="truncate">{schoolSettings.address}</span>
                  </span>
                )}
                <span className="text-emerald-300 font-mono font-bold">
                  ● {telemetry.activeStudentsCount} Students
                </span>
                <span className="text-sky-300 font-mono font-bold">
                  ● {telemetry.staffCount} Faculty
                </span>
                {unreadNoticeCount > 0 && (
                  <button
                    type="button"
                    onClick={() => setActiveView('notices')}
                    className="text-amber-300 font-bold hover:underline"
                  >
                    ● {unreadNoticeCount} Unread Notice{unreadNoticeCount > 1 ? 's' : ''}
                  </button>
                )}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 2. iOS QUICK COMMAND DOCK (6 ONE-TAP LAUNCH CAPSULES) */}
      <div className="glass-panel rounded-3xl p-3.5 sm:p-4 flex items-center gap-2 overflow-x-auto ios-scroll">
        <span className="px-3 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest text-[var(--text-muted)] flex items-center gap-1.5 flex-shrink-0">
          <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
          <span>Quick Actions</span>
        </span>
        {quickCommands.map((cmd) => {
          const Icon = cmd.icon;
          return (
            <button
              key={cmd.label}
              type="button"
              onClick={() => setActiveView(cmd.view)}
              className={`px-3.5 py-2 rounded-full border text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap transition-all flex-shrink-0 ${cmd.style}`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{cmd.label}</span>
            </button>
          );
        })}
      </div>

      {/* 3. 4 LIVE-SYNCED FUTURISTIC KPI CARDS WITH SVG RADIAL RINGS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        {/* KPI 1: Students & Seat Occupancy */}
        <button
          type="button"
          onClick={() => setActiveView('all-students')}
          className="glass-panel rounded-3xl p-5 border border-emerald-500/25 bg-emerald-500/[0.04] hover:border-emerald-400/50 transition-all text-left flex items-center justify-between gap-3 group"
        >
          <div className="space-y-1 min-w-0">
            <span className="text-xs font-bold text-emerald-400 flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5" />
              <span>Active Students</span>
            </span>
            <p className="text-2xl sm:text-3xl font-black font-mono text-emerald-400">
              {telemetry.activeStudentsCount}
            </p>
            <p className="text-[11px] text-[var(--text-muted)] truncate">
              {telemetry.totalSeats} total seats • {telemetry.openEnquiries} enquiries
            </p>
          </div>
          <RadialRing percent={telemetry.occupancyPct} color="#34d399" />
        </button>

        {/* KPI 2: Fee Collection Health */}
        <button
          type="button"
          onClick={() => setActiveView('fee-collection')}
          className="glass-panel rounded-3xl p-5 border border-cyan-500/25 bg-cyan-500/[0.04] hover:border-cyan-400/50 transition-all text-left flex items-center justify-between gap-3 group"
        >
          <div className="space-y-1 min-w-0">
            <span className="text-xs font-bold text-cyan-400 flex items-center gap-1.5">
              <Wallet className="w-3.5 h-3.5" />
              <span>Fee Collected</span>
            </span>
            <p className="text-2xl sm:text-3xl font-black font-mono text-cyan-400">
              ৳{telemetry.totalFeePaid.toLocaleString()}
            </p>
            <p className="text-[11px] text-[var(--text-muted)] truncate">
              Due: ৳{telemetry.totalFeeDue.toLocaleString()} ({telemetry.defaultersCount})
            </p>
          </div>
          <RadialRing percent={telemetry.feeRatePct} color="#22d3ee" />
        </button>

        {/* KPI 3: Campus Finance Net Surplus */}
        <button
          type="button"
          onClick={() => setActiveView('income-vs-expense')}
          className="glass-panel rounded-3xl p-5 border border-sky-500/25 bg-sky-500/[0.04] hover:border-sky-400/50 transition-all text-left flex items-center justify-between gap-3 group"
        >
          <div className="space-y-1 min-w-0">
            <span className="text-xs font-bold text-sky-400 flex items-center gap-1.5">
              <TrendingUp className="w-3.5 h-3.5" />
              <span>Net Cash Surplus</span>
            </span>
            <p className="text-2xl sm:text-3xl font-black font-mono text-sky-400">
              {telemetry.netSurplus >= 0 ? '' : '-'}৳{Math.abs(telemetry.netSurplus).toLocaleString()}
            </p>
            <p className="text-[11px] text-[var(--text-muted)] truncate">
              Rev ৳{telemetry.finIncome.toLocaleString()} • Exp ৳{telemetry.finExpense.toLocaleString()}
            </p>
          </div>
          <RadialRing percent={telemetry.surplusMarginPct} color="#38bdf8" />
        </button>

        {/* KPI 4: Attendance & Faculty Pulse */}
        <button
          type="button"
          onClick={() => setActiveView('attendance')}
          className="glass-panel rounded-3xl p-5 border border-violet-500/25 bg-violet-500/[0.04] hover:border-violet-400/50 transition-all text-left flex items-center justify-between gap-3 group"
        >
          <div className="space-y-1 min-w-0">
            <span className="text-xs font-bold text-violet-400 flex items-center gap-1.5">
              <GraduationCap className="w-3.5 h-3.5" />
              <span>Attendance Pulse</span>
            </span>
            <p className="text-2xl sm:text-3xl font-black font-mono text-violet-400">
              {telemetry.avgAttendancePct}%
            </p>
            <p className="text-[11px] text-[var(--text-muted)] truncate">
              {telemetry.staffCount} faculty • {academics.exams.length} exams active
            </p>
          </div>
          <RadialRing percent={telemetry.avgAttendancePct} color="#a78bfa" />
        </button>
      </div>

      {/* 4. INTERACTIVE GRADIENT AREA CHART + LIVE CLASS OCCUPANCY & PAYMENT CHANNELS */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8">
          <DashboardAnalyticsChart
            data={chartData}
            sessionLabel={currentSession}
            totalIncome={telemetry.finIncome}
            totalFeesCollected={telemetry.totalFeePaid}
          />
        </div>

        {/* Live Class Seat Occupancy + Payment Channels */}
        <div className="lg:col-span-4 glass-panel rounded-3xl p-5 sm:p-6 flex flex-col justify-between gap-5 relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/25 to-transparent pointer-events-none" />

          {/* Class Occupancy */}
          <div className="space-y-3.5">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--border-subtle)]">
              <h3 className="font-black text-sm sm:text-base text-[var(--text-main)]">
                Live Class Occupancy
              </h3>
              <button
                type="button"
                onClick={() => setActiveView('session-report')}
                className="text-[11px] font-bold text-[var(--primary)] hover:underline"
              >
                Full Report
              </button>
            </div>

            <div className="space-y-3 text-xs">
              {classOccupancy.map((cls) => (
                <div key={cls.label} className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[var(--text-main)]">{cls.label}</span>
                    <span className="font-mono text-[11px] text-[var(--text-muted)]">
                      {cls.count}/{cls.capacity} ({cls.pct}%)
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                    <div
                      className={`h-full rounded-full bg-gradient-to-r ${cls.grad}`}
                      style={{ width: `${Math.max(4, cls.pct)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Payment Channel Mix */}
          <div className="pt-3 border-t border-[var(--border-subtle)] space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-[var(--text-main)] flex items-center gap-1.5">
                <Smartphone className="w-3.5 h-3.5 text-cyan-400" />
                <span>Payment Channel Mix</span>
              </span>
              <span className="text-[10.5px] text-[var(--text-muted)]">BDT ৳</span>
            </div>

            <div className="h-2 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden flex">
              {channelMix.map((ch) =>
                ch.pct > 0 ? (
                  <div
                    key={ch.label}
                    className={`h-full ${ch.color}`}
                    style={{ width: `${ch.pct}%` }}
                    title={`${ch.label}: ${ch.pct}%`}
                  />
                ) : null
              )}
            </div>

            <div className="flex flex-wrap gap-2 text-[10px]">
              {channelMix
                .filter((ch) => ch.val > 0 || ch.label === 'Cash' || ch.label === 'bKash')
                .map((ch) => (
                  <span
                    key={ch.label}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--bg-card)] border border-[var(--border-subtle)] font-bold"
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${ch.color}`} />
                    <span className="text-[var(--text-muted)]">{ch.label}</span>
                    <span className={`font-mono ${ch.text}`}>{ch.pct}%</span>
                  </span>
                ))}
            </div>
          </div>
        </div>
      </div>

      {/* 5. SMART LIVE BENTO BOTTOM GRID (3 REAL-TIME ACTION WIDGETS) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* WIDGET A: Smart Priority Alerts & Action Queue */}
        <div className="lg:col-span-4 glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[var(--border-subtle)]">
            <h3 className="font-black text-sm sm:text-base text-[var(--text-main)] flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-amber-400" />
              <span>Smart Priority Alerts</span>
            </h3>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-400">
              Live
            </span>
          </div>

          <div className="space-y-3 text-xs">
            <button
              type="button"
              onClick={() => setActiveView('whatsapp-reminder')}
              className="w-full p-3.5 rounded-2xl bg-rose-500/[0.06] border border-rose-400/25 hover:border-rose-400/55 text-left transition-all flex items-center justify-between gap-3"
            >
              <div>
                <p className="font-black text-rose-400 flex items-center gap-1.5">
                  <AlertCircle className="w-3.5 h-3.5" />
                  <span>{telemetry.defaultersCount} Pending Fee Defaulters</span>
                </p>
                <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
                  ৳{telemetry.totalFeeDue.toLocaleString()} due • Send WhatsApp reminders
                </p>
              </div>
              <ArrowRight className="w-4 h-4 text-rose-400 flex-shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => setActiveView('admission-enquiry')}
              className="w-full p-3.5 rounded-2xl bg-violet-500/[0.06] border border-violet-400/25 hover:border-violet-400/55 text-left transition-all flex items-center justify-between gap-3"
            >
              <div>
                <p className="font-black text-violet-400 flex items-center gap-1.5">
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>{telemetry.openEnquiries} Open Admission Leads</span>
                </p>
                <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
                  Follow up &amp; convert into enrolled students
                </p>
              </div>
              <ArrowRight className="w-4 h-4 text-violet-400 flex-shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => setActiveView('salary-management')}
              className="w-full p-3.5 rounded-2xl bg-amber-500/[0.06] border border-amber-400/25 hover:border-amber-400/55 text-left transition-all flex items-center justify-between gap-3"
            >
              <div>
                <p className="font-black text-amber-400 flex items-center gap-1.5">
                  <Briefcase className="w-3.5 h-3.5" />
                  <span>{telemetry.pendingPayrollCount} Pending Staff Salaries</span>
                </p>
                <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
                  ৳{telemetry.pendingPayrollAmount.toLocaleString()} queued for disbursement
                </p>
              </div>
              <ArrowRight className="w-4 h-4 text-amber-400 flex-shrink-0" />
            </button>
          </div>
        </div>

        {/* WIDGET B: Live Notice Board Feed */}
        <div className="lg:col-span-4 glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[var(--border-subtle)]">
            <h3 className="font-black text-sm sm:text-base text-[var(--text-main)] flex items-center gap-2">
              <Bell className="w-4 h-4 text-sky-400" />
              <span>Live Notice Board</span>
            </h3>
            <button
              type="button"
              onClick={() => setActiveView('notices')}
              className="text-[11px] font-bold text-[var(--primary)] hover:underline flex items-center gap-1"
            >
              <span>All Circulars</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>

          <div className="space-y-2.5 text-xs">
            {liveNotices.length === 0 ? (
              <div className="py-8 text-center text-[var(--text-muted)]">
                <CheckCircle2 className="w-7 h-7 text-emerald-400 mx-auto mb-1" />
                No active circulars right now.
              </div>
            ) : (
              liveNotices.map((notice) => (
                <button
                  key={notice.id}
                  type="button"
                  onClick={() => setActiveView('notices')}
                  className="w-full p-3 rounded-2xl bg-[var(--bg-card)]/60 border border-[var(--border-subtle)] hover:border-sky-400/40 text-left transition-all space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[var(--text-main)] truncate flex items-center gap-1.5">
                      {notice.isPinned && <Pin className="w-3 h-3 text-amber-400 flex-shrink-0" />}
                      <span className="truncate">{notice.title}</span>
                    </span>
                    <span className="text-[10px] font-mono text-[var(--text-muted)] flex-shrink-0">
                      {notice.date}
                    </span>
                  </div>
                  <p className="text-[11px] text-[var(--text-muted)] line-clamp-1">
                    {notice.content}
                  </p>
                </button>
              ))
            )}
          </div>
        </div>

        {/* WIDGET C: Live Exam Countdown & Quick 360° Student Access */}
        <div className="lg:col-span-4 glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[var(--border-subtle)]">
            <h3 className="font-black text-sm sm:text-base text-[var(--text-main)] flex items-center gap-2">
              <CalendarDays className="w-4 h-4 text-emerald-400" />
              <span>Exams &amp; Recent Students</span>
            </h3>
            <button
              type="button"
              onClick={() => setActiveView('exams')}
              className="text-[11px] font-bold text-[var(--primary)] hover:underline"
            >
              Schedules
            </button>
          </div>

          {/* Live Exam Countdown Chips */}
          <div className="space-y-2 text-xs">
            {liveExams.slice(0, 2).map((ex) => (
              <button
                key={ex.id}
                type="button"
                onClick={() => setActiveView('exams')}
                className="w-full p-3 rounded-2xl bg-[var(--bg-card)]/60 border border-[var(--border-subtle)] hover:border-amber-400/40 text-left flex items-center justify-between gap-2 transition-all"
              >
                <div className="min-w-0">
                  <p className="font-bold text-[var(--text-main)] truncate">{ex.name}</p>
                  <p className="text-[10.5px] text-[var(--text-muted)] font-mono">
                    {ex.className} • {ex.papers} paper{ex.papers === 1 ? '' : 's'} • {ex.startDate}
                  </p>
                </div>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold flex-shrink-0 border ${
                    ex.status === 'Completed'
                      ? 'bg-emerald-500/15 text-emerald-400 border-emerald-400/30'
                      : 'bg-amber-500/15 text-amber-400 border-amber-400/30'
                  }`}
                >
                  {ex.status === 'Completed'
                    ? 'Done'
                    : ex.daysLeft !== null && ex.daysLeft > 0
                    ? `T-${ex.daysLeft}d`
                    : ex.status}
                </span>
              </button>
            ))}
          </div>

          {/* Quick Jump to Student 360° Profiles */}
          <div className="pt-2 border-t border-[var(--border-subtle)] space-y-2">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-bold text-[var(--text-muted)] uppercase tracking-wider">
                Quick Student 360°
              </span>
              <button
                type="button"
                onClick={() => setActiveView('all-students')}
                className="font-bold text-[var(--primary)] hover:underline"
              >
                Directory
              </button>
            </div>
            <div className="space-y-2">
              {students.slice(0, 2).map((std) => (
                <button
                  key={std.id}
                  type="button"
                  onClick={() => {
                    setSelectedStudent(std);
                    setActiveView('student-profile');
                  }}
                  className="w-full p-2.5 rounded-2xl bg-[var(--bg-card)]/60 border border-[var(--border-subtle)] hover:border-emerald-400/40 flex items-center justify-between gap-2.5 text-left transition-all"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={std.photoUrl}
                      alt={std.name}
                      className="w-8 h-8 rounded-full object-cover ring-2 ring-emerald-400/30 flex-shrink-0 bg-slate-800"
                    />
                    <div className="min-w-0">
                      <p className="font-bold text-xs text-[var(--text-main)] truncate">{std.name}</p>
                      <p className="text-[10px] font-mono text-[var(--text-muted)]">
                        {std.admissionNo} • Class {std.class} ({std.section})
                      </p>
                    </div>
                  </div>
                  <span
                    className={`font-mono font-bold text-[10.5px] flex-shrink-0 ${
                      std.fees.balance > 0 ? 'text-rose-400' : 'text-emerald-400'
                    }`}
                  >
                    {std.fees.balance > 0 ? `Due ৳${std.fees.balance.toLocaleString()}` : 'Paid ✓'}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
