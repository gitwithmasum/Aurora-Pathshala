'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Flame,
  Sun,
  Sunset,
  Moon,
  ShieldCheck,
  FileBadge2,
  Award,
  Receipt,
  CreditCard,
  CheckCircle2,
  AlertCircle,
  Clock,
  BarChart3,
  TrendingUp,
  Target,
  Plus,
  Trash2,
  BookOpen,
  ListTodo,
  Sparkles,
  MapPin,
  Calendar,
} from 'lucide-react';
import { FeeTransaction, Student } from '@/types';
import { ClassHomeworkEntry } from '@/components/academics/academics-store';
import {
  normalizeAdmissionKey,
  ScholarAttendanceSummary,
  ScholarExamResultSheet,
  ScholarFeeSummary,
  ScholarSubjectItem,
  ScholarUpcomingExam,
} from './scholar-data';

interface ScholarTodoItem {
  id: string;
  title: string;
  subject: string;
  dueDate: string;
  done: boolean;
}

interface ScholarGoalConfig {
  targetGpa: number;
  targetAttendance: number;
}

interface ScholarDashboardWidgetsProps {
  scholar: Student;
  schoolCode: string;
  attendance: ScholarAttendanceSummary;
  latestResult: ScholarExamResultSheet | null;
  feeSummary: ScholarFeeSummary;
  nextExam: ScholarUpcomingExam | null;
  subjects: ScholarSubjectItem[];
  classHomework?: ClassHomeworkEntry[];
  onOpenSmartId: () => void;
  onOpenAdmitCard: () => void;
  onOpenReportCard: () => void;
  onOpenFees: () => void;
  onOpenLibrary: () => void;
  onOpenReceipt: (tx: FeeTransaction) => void;
  onOpenReceiptsTab: () => void;
}

function getTimeGreeting(): { text: string; icon: React.ElementType; color: string } {
  const hour = new Date().getHours();
  if (hour < 12) return { text: 'Good Morning', icon: Sun, color: 'text-amber-500' };
  if (hour < 17) return { text: 'Good Afternoon', icon: Sun, color: 'text-sky-500' };
  if (hour < 21) return { text: 'Good Evening', icon: Sunset, color: 'text-orange-500' };
  return { text: 'Good Night', icon: Moon, color: 'text-indigo-400' };
}

export const ScholarDashboardWidgets: React.FC<ScholarDashboardWidgetsProps> = ({
  scholar,
  schoolCode,
  attendance,
  latestResult,
  feeSummary,
  nextExam,
  subjects,
  classHomework = [],
  onOpenSmartId,
  onOpenAdmitCard,
  onOpenReportCard,
  onOpenFees,
  onOpenLibrary,
  onOpenReceipt,
  onOpenReceiptsTab,
}) => {
  const ownClassHomework = useMemo(() => {
    const normClass = (scholar.class || '').trim().toLowerCase();
    if (!normClass) return [];
    return classHomework
      .filter((hw) => {
        const sc = String(hw.className || '').trim().toLowerCase();
        return (
          sc === normClass ||
          sc === `class ${normClass}` ||
          sc.startsWith(`class ${normClass} `) ||
          sc.startsWith(`class ${normClass}(`) ||
          sc.startsWith(`${normClass} `) ||
          sc.startsWith(`${normClass}(`)
        );
      })
      .slice(0, 6);
  }, [classHomework, scholar.class]);

  const scopeId = `${(schoolCode || 'SCHOOL').trim().toUpperCase()}::${
    normalizeAdmissionKey(scholar.admissionNo) || 'SELF'
  }`;
  const todoKey = `aurora-scholar-todos-v1::${scopeId}`;
  const goalKey = `aurora-scholar-goals-v1::${scopeId}`;
  const studyKey = `aurora-scholar-study-progress::${schoolCode}::${scholar.admissionNo}`;

  // 1. Live Greeting & Today's Attendance Status
  const greeting = useMemo(() => getTimeGreeting(), []);
  const GreetingIcon = greeting.icon;
  const todayIso = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const todayFormatted = useMemo(
    () =>
      new Date().toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }),
    []
  );
  const todayStatus = attendance.dailyMap[todayIso];

  // 2. Performance Chart Mode
  const [chartTab, setChartTab] = useState<'subjects' | 'attendance'>('subjects');

  // 3. Revision readiness count from Library shelf
  const [revisedCount, setRevisedCount] = useState<number>(0);
  useEffect(() => {
    try {
      const raw = localStorage.getItem(studyKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setRevisedCount(parsed.length);
      } else {
        setRevisedCount(0);
      }
    } catch {
      setRevisedCount(0);
    }
  }, [studyKey]);

  const revisionPct =
    subjects.length > 0 ? Math.min(100, Math.round((revisedCount / subjects.length) * 100)) : 0;

  // 4. Personal Homework & Study To-Do (strictly per-student localStorage)
  const [todos, setTodos] = useState<ScholarTodoItem[]>([]);
  const [todoTitle, setTodoTitle] = useState('');
  const [todoSubject, setTodoSubject] = useState('');
  const [todoDue, setTodoDue] = useState(() => new Date().toISOString().slice(0, 10));

  useEffect(() => {
    try {
      const raw = localStorage.getItem(todoKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setTodos(parsed as ScholarTodoItem[]);
          return;
        }
      }
      setTodos([]);
    } catch {
      setTodos([]);
    }
  }, [todoKey]);

  const persistTodos = (next: ScholarTodoItem[]) => {
    setTodos(next);
    try {
      localStorage.setItem(todoKey, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const handleAddTodo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!todoTitle.trim()) return;
    const item: ScholarTodoItem = {
      id: `td-${Date.now()}`,
      title: todoTitle.trim(),
      subject: todoSubject || subjects[0]?.name || 'General',
      dueDate: todoDue,
      done: false,
    };
    persistTodos([item, ...todos]);
    setTodoTitle('');
  };

  const toggleTodo = (id: string) => {
    persistTodos(todos.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
  };

  const deleteTodo = (id: string) => {
    persistTodos(todos.filter((t) => t.id !== id));
  };

  // 5. Personal Target GPA & Attendance Goals (strictly per-student localStorage)
  const [goals, setGoals] = useState<ScholarGoalConfig>({
    targetGpa: 5.0,
    targetAttendance: 95,
  });

  useEffect(() => {
    try {
      const raw = localStorage.getItem(goalKey);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<ScholarGoalConfig>;
        setGoals({
          targetGpa:
            typeof parsed.targetGpa === 'number'
              ? Math.min(5, Math.max(2, parsed.targetGpa))
              : 5.0,
          targetAttendance:
            typeof parsed.targetAttendance === 'number'
              ? Math.min(100, Math.max(60, parsed.targetAttendance))
              : 95,
        });
      }
    } catch {
      // ignore
    }
  }, [goalKey]);

  const updateGoal = (patch: Partial<ScholarGoalConfig>) => {
    setGoals((prev) => {
      const next = { ...prev, ...patch };
      try {
        localStorage.setItem(goalKey, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  // Subject strongest / focus insights
  const subjectInsights = useMemo(() => {
    const rows = latestResult?.rows || [];
    if (rows.length === 0) return null;
    const sorted = [...rows].sort((a, b) => b.percentage - a.percentage);
    return {
      strongest: sorted[0],
      focus: sorted[sorted.length - 1],
    };
  }, [latestResult]);

  const actualGpa = latestResult ? Number(latestResult.gpa) : 0;
  const gpaGoalPct =
    goals.targetGpa > 0 ? Math.min(100, Math.round((actualGpa / goals.targetGpa) * 100)) : 0;
  const attendGoalPct =
    goals.targetAttendance > 0
      ? Math.min(100, Math.round((attendance.averagePercent / goals.targetAttendance) * 100))
      : 0;

  const latestReceipt = feeSummary.transactions[0] || null;
  const completedTodos = todos.filter((t) => t.done).length;

  return (
    <div className="space-y-5">
      {/* ================================================================= */}
      {/* 1. TODAY'S LIVE PULSE STRIP (GREETING + TODAY ATTENDANCE + STREAK) */}
      {/* ================================================================= */}
      <div className="glass-panel rounded-3xl px-4 sm:px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-9 h-9 rounded-2xl bg-black/[0.04] dark:bg-white/[0.06] border border-[var(--border-subtle)] flex items-center justify-center flex-shrink-0">
            <GreetingIcon className={`w-4 h-4 ${greeting.color}`} />
          </span>
          <div className="min-w-0">
            <p className="text-xs sm:text-sm font-black text-[var(--text-main)] truncate">
              {greeting.text}, {scholar.name.split(' ')[0]}!
            </p>
            <p className="text-[10.5px] font-mono text-[var(--text-muted)]">{todayFormatted}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`px-3 py-1 rounded-full text-[10.5px] font-black border inline-flex items-center gap-1.5 ${
              todayStatus === 'Present'
                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-400/40'
                : todayStatus === 'Absent'
                ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-400/40'
                : todayStatus === 'Late'
                ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-400/40'
                : todayStatus === 'Excused'
                ? 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-400/40'
                : 'bg-black/[0.04] dark:bg-white/[0.06] text-[var(--text-muted)] border-[var(--border-subtle)]'
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                todayStatus === 'Present'
                  ? 'bg-emerald-500'
                  : todayStatus === 'Absent'
                  ? 'bg-rose-500'
                  : todayStatus === 'Late'
                  ? 'bg-amber-500'
                  : todayStatus === 'Excused'
                  ? 'bg-sky-500'
                  : 'bg-slate-400'
              }`}
            />
            <span>{todayStatus ? `Today: ${todayStatus}` : 'Today: Attendance Pending'}</span>
          </span>

          <span className="px-3 py-1 rounded-full text-[10.5px] font-black bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-400/35 inline-flex items-center gap-1">
            <Flame className="w-3.5 h-3.5 text-amber-500" />
            <span>{attendance.currentStreak}-Day Streak</span>
          </span>
        </div>
      </div>

      {/* ================================================================= */}
      {/* 2. 1-CLICK OFFICIAL DOCUMENT VAULT + SMART FEE STATUS STRIP       */}
      {/* ================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.25fr_1fr] gap-5">
        {/* Official Document Vault */}
        <div className="glass-panel rounded-3xl p-5 space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-black text-[var(--text-main)] flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-500" />
              <span>1-Click Official Document Vault</span>
            </h2>
            <span className="text-[10px] font-mono text-[var(--text-muted)]">QR Verified PDFs</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {[
              {
                label: 'Smart ID Card',
                sub: 'Front + Back',
                icon: ShieldCheck,
                grad: 'from-rose-600 to-amber-500',
                onClick: onOpenSmartId,
              },
              {
                label: 'Admit Card',
                sub: 'Exam Hall Pass',
                icon: FileBadge2,
                grad: 'from-emerald-600 to-teal-500',
                onClick: onOpenAdmitCard,
              },
              {
                label: 'Report Card',
                sub: 'NCTB 5.00',
                icon: Award,
                grad: 'from-violet-600 to-indigo-500',
                onClick: onOpenReportCard,
              },
              {
                label: 'Last Receipt',
                sub: latestReceipt ? latestReceipt.receiptNo : 'View All',
                icon: Receipt,
                grad: 'from-sky-600 to-cyan-500',
                onClick: () =>
                  latestReceipt ? onOpenReceipt(latestReceipt) : onOpenReceiptsTab(),
              },
            ].map((doc) => {
              const Icon = doc.icon;
              return (
                <button
                  key={doc.label}
                  type="button"
                  onClick={doc.onClick}
                  className="p-3 rounded-2xl bg-black/[0.025] dark:bg-white/[0.04] border border-[var(--border-subtle)] hover:border-[var(--primary)] hover:-translate-y-0.5 active:scale-[0.98] transition-all text-left flex flex-col gap-2"
                >
                  <span
                    className={`w-8 h-8 rounded-xl bg-gradient-to-br ${doc.grad} text-white flex items-center justify-center shadow-sm`}
                  >
                    <Icon className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[11.5px] font-black text-[var(--text-main)] truncate">
                      {doc.label}
                    </p>
                    <p className="text-[9.5px] text-[var(--text-muted)] truncate">{doc.sub}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Smart Fee Status & Last Receipt Card */}
        <div className="glass-panel rounded-3xl p-5 flex flex-col justify-between gap-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[10.5px] font-black uppercase tracking-wider text-[var(--text-muted)] flex items-center gap-1.5">
                <CreditCard className="w-3.5 h-3.5 text-amber-500" />
                <span>Smart Fee Status</span>
              </p>
              <h3 className="text-base font-black text-[var(--text-main)] mt-1">
                {!feeSummary.hasBilledFees
                  ? 'No Fee Dues Billed'
                  : feeSummary.balance > 0
                  ? `৳${feeSummary.balance.toLocaleString()} Due Balance`
                  : 'All Session Fees Cleared'}
              </h3>
              <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
                {latestReceipt
                  ? `Last paid: ৳${latestReceipt.paid.toLocaleString()} on ${latestReceipt.date} (${latestReceipt.mode})`
                  : 'Official payment receipts will appear here automatically.'}
              </p>
            </div>
            <span
              className={`w-10 h-10 rounded-2xl flex items-center justify-center flex-shrink-0 ${
                !feeSummary.hasBilledFees
                  ? 'bg-slate-500/15 text-slate-500'
                  : feeSummary.balance > 0
                  ? 'bg-rose-500/15 text-rose-500'
                  : 'bg-emerald-500/15 text-emerald-500'
              }`}
            >
              {feeSummary.balance > 0 ? (
                <AlertCircle className="w-5 h-5" />
              ) : (
                <CheckCircle2 className="w-5 h-5" />
              )}
            </span>
          </div>

          {feeSummary.hasBilledFees && (
            <div className="space-y-1">
              <div className="flex justify-between text-[10.5px] font-bold text-[var(--text-muted)]">
                <span>Paid: ৳{feeSummary.paidAmount.toLocaleString()}</span>
                <span>{feeSummary.paidPercent}%</span>
              </div>
              <div className="h-2 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                <div
                  className={`h-full rounded-full ${
                    feeSummary.balance > 0
                      ? 'bg-gradient-to-r from-amber-500 to-orange-500'
                      : 'bg-gradient-to-r from-emerald-500 to-teal-400'
                  }`}
                  style={{ width: `${feeSummary.paidPercent}%` }}
                />
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={onOpenFees}
              className="px-3.5 py-1.5 rounded-full text-[11px] font-bold bg-[var(--primary)] text-white hover:brightness-110 transition-all"
            >
              Fee Breakdown
            </button>
            {latestReceipt && (
              <button
                type="button"
                onClick={() => onOpenReceipt(latestReceipt)}
                className="px-3.5 py-1.5 rounded-full text-[11px] font-bold glass-pill text-[var(--text-main)] hover:border-[var(--primary)] transition-colors"
              >
                Print Latest QR Receipt
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ================================================================= */}
      {/* 3. PERFORMANCE & ATTENDANCE MINI-CHART + LIVE EXAM COUNTDOWN      */}
      {/* ================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.3fr_1fr] gap-5">
        {/* Visual Performance & Attendance Analytics */}
        <div className="glass-panel rounded-3xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-black text-[var(--text-main)] flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-violet-500" />
              <span>My Performance Analytics</span>
            </h2>
            <div className="glass-pill p-0.5 rounded-xl flex items-center gap-0.5 text-[10.5px]">
              <button
                type="button"
                onClick={() => setChartTab('subjects')}
                className={`px-2.5 py-1 rounded-lg font-bold transition-all ${
                  chartTab === 'subjects'
                    ? 'bg-violet-600 text-white shadow-sm'
                    : 'text-[var(--text-muted)]'
                }`}
              >
                Subjects
              </button>
              <button
                type="button"
                onClick={() => setChartTab('attendance')}
                className={`px-2.5 py-1 rounded-lg font-bold transition-all ${
                  chartTab === 'attendance'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-[var(--text-muted)]'
                }`}
              >
                Attendance
              </button>
            </div>
          </div>

          {chartTab === 'subjects' ? (
            latestResult && latestResult.rows.length > 0 ? (
              <div className="space-y-3.5">
                {subjectInsights && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[11px]">
                    <div className="p-2.5 rounded-2xl bg-emerald-500/10 border border-emerald-400/30 flex items-center justify-between">
                      <span className="font-bold text-emerald-700 dark:text-emerald-300">
                        Strongest: {subjectInsights.strongest.name}
                      </span>
                      <span className="font-mono font-black text-emerald-700 dark:text-emerald-300">
                        {subjectInsights.strongest.percentage}%
                      </span>
                    </div>
                    <div className="p-2.5 rounded-2xl bg-amber-500/10 border border-amber-400/30 flex items-center justify-between">
                      <span className="font-bold text-amber-700 dark:text-amber-300">
                        Focus Area: {subjectInsights.focus.name}
                      </span>
                      <span className="font-mono font-black text-amber-700 dark:text-amber-300">
                        {subjectInsights.focus.percentage}%
                      </span>
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  {latestResult.rows.slice(0, 6).map((r) => (
                    <div key={r.subjectId} className="space-y-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-bold text-[var(--text-main)] truncate">
                          {r.name}
                        </span>
                        <span className="font-mono font-black text-[var(--text-main)]">
                          {r.obtainedMarks}/{r.fullMarks}{' '}
                          <span className="text-violet-600 dark:text-violet-300">({r.grade})</span>
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            r.percentage >= 80
                              ? 'bg-gradient-to-r from-emerald-500 to-teal-400'
                              : r.percentage >= 50
                              ? 'bg-gradient-to-r from-sky-500 to-violet-500'
                              : 'bg-gradient-to-r from-rose-500 to-amber-500'
                          }`}
                          style={{ width: `${Math.min(100, r.percentage)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="py-8 text-center space-y-1.5">
                <TrendingUp className="w-7 h-7 text-violet-400 mx-auto opacity-60" />
                <p className="text-xs font-bold text-[var(--text-main)]">
                  Subject Analytics Ready
                </p>
                <p className="text-[11px] text-[var(--text-muted)]">
                  Visual subject bars and strongest/focus insights will populate automatically once
                  exam marks are published.
                </p>
              </div>
            )
          ) : attendance.monthlyBreakdown.length > 0 ? (
            <div className="pt-2">
              <div className="flex items-end justify-between gap-2 h-36 px-1">
                {attendance.monthlyBreakdown.slice(-6).map((m) => (
                  <div
                    key={m.month}
                    className="flex-1 flex flex-col items-center justify-end gap-1.5 h-full"
                  >
                    <span className="text-[10px] font-mono font-black text-emerald-600 dark:text-emerald-400">
                      {m.percentage}%
                    </span>
                    <div className="w-full max-w-[38px] bg-black/10 dark:bg-white/10 rounded-t-xl h-24 flex items-end overflow-hidden">
                      <div
                        className="w-full rounded-t-xl bg-gradient-to-t from-emerald-600 to-teal-400 transition-all"
                        style={{ height: `${Math.max(8, Math.min(100, m.percentage))}%` }}
                      />
                    </div>
                    <span className="text-[9.5px] font-bold text-[var(--text-muted)] truncate max-w-full">
                      {m.month.slice(0, 3)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="py-8 text-center text-xs text-[var(--text-muted)]">
              Monthly attendance bars will appear as daily classes are recorded.
            </div>
          )}
        </div>

        {/* Live Exam Countdown & Revision Readiness Card */}
        <div className="glass-panel rounded-3xl p-5 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-black text-[var(--text-main)] flex items-center gap-2">
                <Clock className="w-4 h-4 text-indigo-500" />
                <span>Exam Countdown &amp; Readiness</span>
              </h2>
              {nextExam && (
                <span className="px-2.5 py-0.5 rounded-full bg-amber-500 text-slate-950 text-[10px] font-black">
                  {nextExam.daysUntil === 0 ? 'TODAY' : `${nextExam.daysUntil}d LEFT`}
                </span>
              )}
            </div>

            {nextExam ? (
              <div className="p-3.5 rounded-2xl bg-indigo-500/10 border border-indigo-400/30 space-y-1.5 text-xs">
                <p className="text-[10px] font-black uppercase tracking-wider text-indigo-600 dark:text-indigo-300">
                  {nextExam.examName}
                </p>
                <p className="text-sm font-black text-[var(--text-main)]">
                  {nextExam.subjectName}{' '}
                  <span className="font-mono text-[11px] text-[var(--text-muted)]">
                    ({nextExam.subjectCode})
                  </span>
                </p>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[var(--text-muted)]">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="w-3 h-3 text-indigo-500" />
                    {nextExam.date}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3 h-3 text-amber-500" />
                    {nextExam.timeSlot}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-sky-500" />
                    Room {nextExam.room}
                  </span>
                </div>
              </div>
            ) : (
              <div className="p-3.5 rounded-2xl bg-black/[0.025] dark:bg-white/[0.04] border border-[var(--border-subtle)] text-xs text-[var(--text-muted)]">
                No upcoming exam slot scheduled right now. Stay ahead by tracking your revision
                progress below.
              </div>
            )}

            {/* Revision Readiness Progress synced from Library Shelf */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-bold text-[var(--text-main)] flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5 text-teal-500" />
                  <span>
                    Syllabus Revision ({revisedCount}/{subjects.length} subjects)
                  </span>
                </span>
                <span className="font-mono font-black text-teal-600 dark:text-teal-400">
                  {revisionPct}%
                </span>
              </div>
              <div className="h-2 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-teal-500 to-emerald-400 transition-all"
                  style={{ width: `${revisionPct}%` }}
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenAdmitCard}
              className="flex-1 py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black flex items-center justify-center gap-1.5 transition-colors"
            >
              <FileBadge2 className="w-3.5 h-3.5" />
              <span>Open Admit Card</span>
            </button>
            <button
              type="button"
              onClick={onOpenLibrary}
              className="py-2 px-3.5 rounded-xl glass-pill text-xs font-bold text-[var(--text-main)] hover:border-[var(--primary)] transition-colors"
            >
              Study Shelf
            </button>
          </div>
        </div>
      </div>

      {/* ================================================================= */}
      {/* 4. PERSONAL HOMEWORK CHECKLIST + PERSONAL TARGET & GOAL TRACKER   */}
      {/* ================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Personal Homework & Study To-Do */}
        <div className="glass-panel rounded-3xl p-5 space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-black text-[var(--text-main)] flex items-center gap-2">
              <ListTodo className="w-4 h-4 text-sky-500" />
              <span>My Homework &amp; Study Planner</span>
            </h2>
            <span className="text-[10.5px] font-mono font-bold text-[var(--text-muted)]">
              {completedTodos}/{todos.length} done
            </span>
          </div>

          <form onSubmit={handleAddTodo} className="grid grid-cols-1 sm:grid-cols-[1fr_auto_auto] gap-2">
            <input
              type="text"
              value={todoTitle}
              onChange={(e) => setTodoTitle(e.target.value)}
              placeholder="Add homework or revision task..."
              className="px-3.5 py-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-xs text-[var(--text-main)] focus:outline-none focus:ring-1 focus:ring-[var(--primary)]"
            />
            <select
              value={todoSubject}
              onChange={(e) => setTodoSubject(e.target.value)}
              aria-label="Subject"
              className="px-3 py-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-xs text-[var(--text-main)]"
            >
              <option value="">General</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.name}>
                  {s.name}
                </option>
              ))}
            </select>
            <div className="flex items-center gap-1.5">
              <input
                type="date"
                value={todoDue}
                onChange={(e) => setTodoDue(e.target.value)}
                aria-label="Due date"
                className="px-2.5 py-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[11px] text-[var(--text-main)] w-full sm:w-auto"
              />
              <button
                type="submit"
                className="w-9 h-9 rounded-2xl bg-[var(--primary)] text-white flex items-center justify-center flex-shrink-0 hover:brightness-110 transition-all"
                title="Add Task"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </form>

          {/* Live Teacher-Assigned Homework & Class Diary Feed */}
          {ownClassHomework.length > 0 && (
            <div className="space-y-2 pb-1">
              <p className="text-[10.5px] font-black uppercase tracking-wider text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                <Sparkles className="w-3 h-3" />
                <span>Live Teacher Homework ({ownClassHomework.length})</span>
              </p>
              <div className="space-y-1.5 max-h-40 overflow-y-auto ios-scroll pr-1">
                {ownClassHomework.map((hw) => (
                  <div
                    key={hw.id}
                    className="p-2.5 rounded-2xl bg-emerald-500/[0.07] border border-emerald-400/30 text-xs space-y-0.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-black text-[var(--text-main)] truncate">
                        {hw.subject} • {hw.topic}
                      </span>
                      <span className="font-mono text-[10px] text-emerald-700 dark:text-emerald-300 flex-shrink-0">
                        {hw.date}
                      </span>
                    </div>
                    {hw.homework && (
                      <p className="text-[11px] text-[var(--text-main)]">
                        <strong className="text-emerald-600 dark:text-emerald-400">HW:</strong>{' '}
                        {hw.homework}
                      </p>
                    )}
                    <p className="text-[10px] text-[var(--text-muted)]">
                      Assigned by {hw.teacherName}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {todos.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)] py-5 text-center">
              No personal study tasks yet — add your homework or exam checklist above!
            </p>
          ) : (
            <div className="space-y-2 max-h-52 overflow-y-auto ios-scroll pr-1">
              {todos.map((item) => (
                <div
                  key={item.id}
                  className={`p-3 rounded-2xl border flex items-center justify-between gap-2.5 text-xs transition-colors ${
                    item.done
                      ? 'bg-emerald-500/[0.06] border-emerald-400/30 opacity-75'
                      : 'bg-black/[0.025] dark:bg-white/[0.04] border-[var(--border-subtle)]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => toggleTodo(item.id)}
                    className="flex items-center gap-2.5 min-w-0 flex-1 text-left"
                  >
                    <span
                      className={`w-5 h-5 rounded-lg border flex items-center justify-center flex-shrink-0 ${
                        item.done
                          ? 'bg-emerald-500 border-emerald-500 text-white'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-card)]'
                      }`}
                    >
                      {item.done && <CheckCircle2 className="w-3.5 h-3.5" />}
                    </span>
                    <div className="min-w-0">
                      <p
                        className={`font-bold truncate ${
                          item.done
                            ? 'line-through text-[var(--text-muted)]'
                            : 'text-[var(--text-main)]'
                        }`}
                      >
                        {item.title}
                      </p>
                      <p className="text-[10px] text-[var(--text-muted)]">
                        {item.subject} • Due {item.dueDate}
                      </p>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteTodo(item.id)}
                    className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/10 flex-shrink-0"
                    title="Delete task"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Personal Target GPA & Attendance Goals */}
        <div className="glass-panel rounded-3xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-black text-[var(--text-main)] flex items-center gap-2">
              <Target className="w-4 h-4 text-amber-500" />
              <span>My Academic Goals</span>
            </h2>
            <span className="text-[10px] font-bold text-[var(--text-muted)]">
              Personal Milestones
            </span>
          </div>

          {/* Target GPA */}
          <div className="p-3.5 rounded-2xl bg-black/[0.025] dark:bg-white/[0.04] border border-[var(--border-subtle)] space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-[var(--text-main)]">
                Target GPA:{' '}
                <strong className="font-mono text-violet-600 dark:text-violet-300">
                  {goals.targetGpa.toFixed(2)} / 5.00
                </strong>
              </span>
              {actualGpa >= goals.targetGpa && actualGpa > 0 ? (
                <span className="px-2 py-0.5 rounded-full bg-emerald-500 text-white text-[9.5px] font-black inline-flex items-center gap-1">
                  <Sparkles className="w-3 h-3" /> Achieved!
                </span>
              ) : (
                <span className="text-[11px] font-mono text-[var(--text-muted)]">
                  Current: {latestResult ? latestResult.gpa : '—'}
                </span>
              )}
            </div>
            <input
              type="range"
              min={2.5}
              max={5.0}
              step={0.1}
              value={goals.targetGpa}
              onChange={(e) => updateGoal({ targetGpa: Number(e.target.value) })}
              aria-label="Target GPA"
              className="w-full accent-violet-500"
            />
            <div className="h-2 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-violet-500 to-sky-400 transition-all"
                style={{ width: `${gpaGoalPct}%` }}
              />
            </div>
          </div>

          {/* Target Attendance */}
          <div className="p-3.5 rounded-2xl bg-black/[0.025] dark:bg-white/[0.04] border border-[var(--border-subtle)] space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-[var(--text-main)]">
                Target Attendance:{' '}
                <strong className="font-mono text-emerald-600 dark:text-emerald-400">
                  {goals.targetAttendance}%
                </strong>
              </span>
              {attendance.hasRecords && attendance.averagePercent >= goals.targetAttendance ? (
                <span className="px-2 py-0.5 rounded-full bg-emerald-500 text-white text-[9.5px] font-black inline-flex items-center gap-1">
                  <Sparkles className="w-3 h-3" /> On Track!
                </span>
              ) : (
                <span className="text-[11px] font-mono text-[var(--text-muted)]">
                  Current: {attendance.hasRecords ? `${attendance.averagePercent}%` : '—'}
                </span>
              )}
            </div>
            <input
              type="range"
              min={70}
              max={100}
              step={1}
              value={goals.targetAttendance}
              onChange={(e) => updateGoal({ targetAttendance: Number(e.target.value) })}
              aria-label="Target Attendance"
              className="w-full accent-emerald-500"
            />
            <div className="h-2 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all"
                style={{ width: `${attendGoalPct}%` }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
