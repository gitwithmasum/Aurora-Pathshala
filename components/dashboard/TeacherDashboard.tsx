'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Users,
  CalendarCheck,
  Award,
  BookOpen,
  Bell,
  Clock,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  GraduationCap,
  Sparkles,
  Calendar,
  MapPin,
  FileSpreadsheet,
} from 'lucide-react';
import { useAcademic } from '@/lib/academic-context';
import {
  AcademicsBundle,
  calculateOverallResult,
  getDefaultAcademicsBundle,
  getTodayRoutineDay,
  loadAcademicsBundle,
  matchesTeacherRoutineSlot,
} from '@/components/academics/academics-store';
import { onCloudModuleSync } from '@/lib/supabase/cloud-sync';

function getGreeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Good Morning';
  if (h < 17) return 'Good Afternoon';
  return 'Good Evening';
}

export const TeacherDashboard: React.FC = () => {
  const {
    students,
    notices,
    schoolSettings,
    currentSession,
    currentUser,
    setActiveView,
    setSelectedStudent,
  } = useAcademic();

  const [academics, setAcademics] = useState<AcademicsBundle>(getDefaultAcademicsBundle);

  useEffect(() => {
    setAcademics(loadAcademicsBundle());
    return onCloudModuleSync(['academics', 'students', 'notices'], () => {
      setAcademics(loadAcademicsBundle());
    });
  }, []);

  const todayIso = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const todayFormatted = useMemo(
    () =>
      new Date().toLocaleDateString('en-GB', {
        weekday: 'long',
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }),
    []
  );

  const todayRoutineDay = useMemo(() => getTodayRoutineDay(), []);
  const todayTeachingSlots = useMemo(
    () =>
      (academics.weeklyRoutines || [])
        .filter(
          (slot) =>
            slot.day === todayRoutineDay &&
            matchesTeacherRoutineSlot(slot, currentUser.name, currentUser.email)
        )
        .sort((a, b) => a.periodLabel.localeCompare(b.periodLabel, undefined, { numeric: true })),
    [academics.weeklyRoutines, todayRoutineDay, currentUser.name, currentUser.email]
  );

  const activeStudents = useMemo(
    () => students.filter((s) => s.status === 'Active'),
    [students]
  );

  // Today's Attendance Pulse across all active students (zero financial data!)
  const attendanceStats = useMemo(() => {
    let marked = 0;
    let present = 0;
    let absent = 0;
    const classBuckets = new Map<string, { total: number; marked: number; present: number }>();

    activeStudents.forEach((st) => {
      const cls = st.class || 'General';
      const bucket = classBuckets.get(cls) || { total: 0, marked: 0, present: 0 };
      bucket.total += 1;
      const key = `${todayIso}::student::${st.id}`;
      const status = academics.attendance?.[key];
      if (status) {
        marked += 1;
        bucket.marked += 1;
        if (status === 'Present' || status === 'Late') {
          present += 1;
          bucket.present += 1;
        } else if (status === 'Absent') {
          absent += 1;
        }
      }
      classBuckets.set(cls, bucket);
    });

    const pct = marked > 0 ? Math.round((present / marked) * 100) : 0;
    const classList = Array.from(classBuckets.entries())
      .map(([className, data]) => ({ className, ...data }))
      .sort((a, b) => a.className.localeCompare(b.className, undefined, { numeric: true }));

    return { marked, present, absent, pct, classList };
  }, [activeStudents, academics.attendance, todayIso]);

  // Low-attendance (<75%) student follow-up list (strictly academic — zero fee info!)
  const lowAttendanceStudents = useMemo(() => {
    return activeStudents
      .map((st) => {
        const suffix = `::student::${st.id}`;
        const daily = Object.entries(academics.attendance || {}).filter(([k]) =>
          k.endsWith(suffix)
        );
        let pct = 100;
        if (daily.length > 0) {
          const ok = daily.filter(([, v]) => v === 'Present' || v === 'Late' || v === 'Excused').length;
          pct = Math.round((ok / daily.length) * 100);
        } else if (st.attendanceMonthly.length > 0) {
          pct = Math.round(
            st.attendanceMonthly.reduce((s, m) => s + m.percentage, 0) /
              st.attendanceMonthly.length
          );
        } else {
          return null;
        }
        return pct < 75 ? { student: st, pct } : null;
      })
      .filter((x): x is { student: (typeof activeStudents)[number]; pct: number } => x !== null)
      .sort((a, b) => a.pct - b.pct);
  }, [activeStudents, academics.attendance]);

  // Weak-student Academic Support Alerts (<50% or Failed latest exam — strictly academic!)
  const weakPerformanceStudents = useMemo(() => {
    const latestExam = (academics.exams || [])[0];
    const subjectFullById = new Map((academics.subjects || []).map((s) => [s.id, s.fullMarks || 100]));

    return activeStudents
      .map((st) => {
        let pairs: { marks: number; fullMarks: number }[] = [];
        if (latestExam && academics.marks?.[`${latestExam.id}::${st.id}`]) {
          const ledger = academics.marks[`${latestExam.id}::${st.id}`];
          pairs = Object.entries(ledger).map(([sid, score]) => ({
            marks: Number(score) || 0,
            fullMarks: subjectFullById.get(sid) || 100,
          }));
        } else if (st.assignedSubjects && st.assignedSubjects.length > 0) {
          pairs = st.assignedSubjects
            .filter((sub) => typeof sub.obtainedMarks === 'number')
            .map((sub) => ({
              marks: sub.obtainedMarks ?? 0,
              fullMarks: sub.maxMarks || 100,
            }));
        }
        if (pairs.length === 0) return null;
        const res = calculateOverallResult(pairs);
        if (!res.passed || res.percentage < 50) {
          return {
            student: st,
            percentage: res.percentage,
            grade: res.grade,
            passed: res.passed,
          };
        }
        return null;
      })
      .filter(
        (
          x
        ): x is {
          student: (typeof activeStudents)[number];
          percentage: number;
          grade: string;
          passed: boolean;
        } => x !== null
      )
      .sort((a, b) => a.percentage - b.percentage);
  }, [activeStudents, academics.exams, academics.marks, academics.subjects]);

  // Upcoming exam routine papers
  const upcomingPapers = useMemo(() => {
    const examNameById = new Map((academics.exams || []).map((e) => [e.id, e.name]));
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    return (academics.examRoutines || [])
      .map((slot) => {
        const d = new Date(`${slot.date}T00:00:00`);
        const diff = Number.isNaN(d.getTime())
          ? -1
          : Math.ceil((d.getTime() - todayStart.getTime()) / (1000 * 60 * 60 * 24));
        return {
          ...slot,
          examName: examNameById.get(slot.examId) || 'Scheduled Exam',
          daysUntil: diff,
        };
      })
      .filter((x) => x.daysUntil >= 0)
      .sort((a, b) => a.daysUntil - b.daysUntil)
      .slice(0, 4);
  }, [academics.exams, academics.examRoutines]);

  const activeNotices = useMemo(
    () => notices.filter((n) => !n.isArchived).slice(0, 4),
    [notices]
  );

  return (
    <div className="space-y-6 animate-fade-in">
      {/* 1. ROYAL EMERALD FACULTY HERO BANNER (ZERO FINANCE) */}
      <div className="dark-card-preserve rounded-[30px] overflow-hidden border border-emerald-400/35 bg-gradient-to-br from-[#063D3A] via-[#07333D] to-[#05232E] text-white shadow-xl">
        <div className="h-1.5 w-full bg-gradient-to-r from-emerald-400 via-sky-400 to-amber-400" />
        <div className="p-5 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-400/20 text-emerald-200 border border-emerald-300/40">
                Faculty Workspace • Session {currentSession}
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-white/10 text-sky-200 border border-white/15">
                {todayFormatted}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
              {getGreeting()}, {currentUser.name}
            </h1>
            <p className="text-xs sm:text-sm text-emerald-100/85">
              {schoolSettings.schoolName} — Academic Attendance, Examinations &amp; Classroom Command
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 flex-shrink-0">
            <button
              type="button"
              onClick={() => setActiveView('attendance')}
              className="px-4 py-2.5 rounded-full bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black flex items-center gap-1.5 shadow-md transition-colors"
            >
              <CalendarCheck className="w-4 h-4" />
              <span>Take Attendance</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveView('attendance-report')}
              className="px-4 py-2.5 rounded-full bg-emerald-400/20 hover:bg-emerald-400/30 border border-emerald-300/40 text-emerald-100 text-xs font-black flex items-center gap-1.5 transition-colors"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-300" />
              <span>Attendance Report</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveView('marks-entry')}
              className="px-4 py-2.5 rounded-full bg-white/15 hover:bg-white/25 border border-white/25 text-white text-xs font-black flex items-center gap-1.5 transition-colors"
            >
              <Award className="w-4 h-4 text-sky-300" />
              <span>Enter Exam Marks</span>
            </button>
          </div>
        </div>
      </div>

      {/* 2. 4 ACADEMIC-ONLY KPI CARDS (ZERO FINANCIAL / REVENUE / PAYROLL DATA) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => setActiveView('all-students')}
          className="glass-panel rounded-3xl p-5 text-left hover:border-sky-400/60 transition-colors"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[var(--text-muted)]">Active Students</span>
            <span className="w-9 h-9 rounded-2xl bg-sky-500/15 text-sky-500 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </span>
          </div>
          <p className="text-3xl font-black text-[var(--text-main)] mt-2">
            {activeStudents.length}
          </p>
          <p className="text-[11px] text-[var(--text-muted)] mt-1">
            Across {attendanceStats.classList.length} class group(s)
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveView('attendance')}
          className="glass-panel rounded-3xl p-5 text-left hover:border-emerald-400/60 transition-colors"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[var(--text-muted)]">Today&apos;s Attendance</span>
            <span className="w-9 h-9 rounded-2xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center">
              <CalendarCheck className="w-4 h-4" />
            </span>
          </div>
          <p className="text-3xl font-black text-emerald-600 dark:text-emerald-400 mt-2">
            {attendanceStats.marked > 0 ? `${attendanceStats.pct}%` : '—'}
          </p>
          <p className="text-[11px] text-[var(--text-muted)] mt-1">
            {attendanceStats.marked} of {activeStudents.length} marked today
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveView('exams')}
          className="glass-panel rounded-3xl p-5 text-left hover:border-violet-400/60 transition-colors"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[var(--text-muted)]">Scheduled Exams</span>
            <span className="w-9 h-9 rounded-2xl bg-violet-500/15 text-violet-500 flex items-center justify-center">
              <Award className="w-4 h-4" />
            </span>
          </div>
          <p className="text-3xl font-black text-[var(--text-main)] mt-2">
            {(academics.exams || []).length}
          </p>
          <p className="text-[11px] text-[var(--text-muted)] mt-1">
            {upcomingPapers.length} upcoming paper(s)
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveView('subjects')}
          className="glass-panel rounded-3xl p-5 text-left hover:border-amber-400/60 transition-colors"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[var(--text-muted)]">Curriculum Subjects</span>
            <span className="w-9 h-9 rounded-2xl bg-amber-500/15 text-amber-500 flex items-center justify-center">
              <BookOpen className="w-4 h-4" />
            </span>
          </div>
          <p className="text-3xl font-black text-[var(--text-main)] mt-2">
            {(academics.subjects || []).length}
          </p>
          <p className="text-[11px] text-[var(--text-muted)] mt-1">NCTB 5.00 grading scale</p>
        </button>
      </div>

      {/* 3. QUICK ACADEMIC ACTIONS LAUNCHER */}
      <div className="glass-panel rounded-3xl p-5 space-y-3.5">
        <h2 className="text-sm font-black text-[var(--text-main)] flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-[var(--primary)]" />
          <span>Classroom Quick Actions</span>
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 text-xs">
          {[
            {
              title: 'Daily Attendance',
              sub: 'Mark present / absent',
              view: 'attendance',
              grad: 'from-emerald-500 to-teal-600',
              icon: CalendarCheck,
            },
            {
              title: 'Attendance Report',
              sub: 'Matrix, Charts & Excel',
              view: 'attendance-report',
              grad: 'from-teal-500 to-cyan-600',
              icon: FileSpreadsheet,
            },
            {
              title: 'Marks Entry',
              sub: 'Grade exam papers',
              view: 'marks-entry',
              grad: 'from-violet-500 to-indigo-600',
              icon: Award,
            },
            {
              title: 'Class Result',
              sub: 'GPA & Report Cards',
              view: 'class-result',
              grad: 'from-sky-500 to-blue-600',
              icon: GraduationCap,
            },
            {
              title: 'Campus Notices',
              sub: 'Post class updates',
              view: 'notices',
              grad: 'from-amber-500 to-orange-500',
              icon: Bell,
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.view}
                type="button"
                onClick={() => setActiveView(item.view)}
                className="p-4 rounded-2xl bg-black/[0.025] dark:bg-white/[0.04] border border-[var(--border-subtle)] hover:border-[var(--primary)] hover:-translate-y-0.5 transition-all text-left flex items-center gap-3"
              >
                <span
                  className={`w-10 h-10 rounded-2xl bg-gradient-to-br ${item.grad} text-white flex items-center justify-center flex-shrink-0 shadow-sm`}
                >
                  <Icon className="w-5 h-5" />
                </span>
                <div className="min-w-0">
                  <p className="font-black text-[var(--text-main)] truncate">{item.title}</p>
                  <p className="text-[10.5px] text-[var(--text-muted)] truncate">{item.sub}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 4. CLASS ATTENDANCE COMPLETION + AT-RISK (<75%) STUDENT FOLLOW-UP */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Today's Class Attendance Tracker */}
        <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-black text-[var(--text-main)] flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
              <span>Today&apos;s Class Attendance Progress</span>
            </h2>
            <button
              type="button"
              onClick={() => setActiveView('attendance')}
              className="text-[11px] font-bold text-[var(--primary)] hover:underline flex items-center gap-1"
            >
              <span>Open Roll Call</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>

          {attendanceStats.classList.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)] py-6 text-center">
              No active classes enrolled yet.
            </p>
          ) : (
            <div className="space-y-2.5 text-xs">
              {attendanceStats.classList.map((cls) => {
                const done = cls.marked >= cls.total && cls.total > 0;
                const pct = cls.total > 0 ? Math.round((cls.marked / cls.total) * 100) : 0;
                return (
                  <div
                    key={cls.className}
                    className="p-3.5 rounded-2xl bg-black/[0.025] dark:bg-white/[0.04] border border-[var(--border-subtle)] space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-black text-[var(--text-main)]">
                        Class {cls.className}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-black ${
                          done
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                            : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                        }`}
                      >
                        {done
                          ? `Completed (${cls.present}/${cls.total} Present)`
                          : `${cls.marked}/${cls.total} Marked`}
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          done
                            ? 'bg-gradient-to-r from-emerald-500 to-teal-400'
                            : 'bg-gradient-to-r from-amber-500 to-orange-400'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Low Attendance (<75%) Academic Follow-Up */}
        <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-black text-[var(--text-main)] flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-500" />
              <span>Attendance Follow-Up (&lt;75%)</span>
            </h2>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-rose-500/15 text-rose-600 dark:text-rose-300">
              {lowAttendanceStudents.length} Student(s)
            </span>
          </div>

          {lowAttendanceStudents.length === 0 ? (
            <div className="p-6 rounded-2xl bg-emerald-500/[0.06] border border-emerald-400/30 text-center space-y-1">
              <CheckCircle2 className="w-7 h-7 text-emerald-500 mx-auto" />
              <p className="text-xs font-black text-[var(--text-main)]">
                All Tracked Students Above 75%!
              </p>
              <p className="text-[11px] text-[var(--text-muted)]">
                No low-attendance academic alerts at the moment.
              </p>
            </div>
          ) : (
            <div className="space-y-2 text-xs max-h-60 overflow-y-auto ios-scroll pr-1">
              {lowAttendanceStudents.slice(0, 6).map(({ student, pct }) => (
                <button
                  key={student.id}
                  type="button"
                  onClick={() => {
                    setSelectedStudent(student);
                    setActiveView('student-profile');
                  }}
                  className="w-full p-3 rounded-2xl bg-rose-500/[0.06] border border-rose-400/30 hover:border-rose-400 flex items-center justify-between gap-3 text-left transition-colors"
                >
                  <div className="min-w-0">
                    <p className="font-black text-[var(--text-main)] truncate">{student.name}</p>
                    <p className="text-[10.5px] font-mono text-[var(--text-muted)]">
                      Class {student.class} ({student.section}) • Roll #{student.roll}
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-rose-600 text-white text-[10.5px] font-mono font-black flex-shrink-0">
                    {pct}%
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* 4B. TODAY'S TEACHING SCHEDULE (Synced with Admin Master + Teacher Manual Routine) */}
      <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-black text-[var(--text-main)] flex items-center gap-2">
              <Clock className="w-4 h-4 text-sky-500" />
              <span>Today&apos;s Class Routine ({todayRoutineDay})</span>
            </h2>
            <p className="text-[11px] text-[var(--text-muted)]">
              Synced from Official Campus Routine &amp; your Aurora Annex personal timetable
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActiveView('my-profile')}
            className="text-[11px] font-bold text-[var(--primary)] hover:underline"
          >
            Add / Manage Routine →
          </button>
        </div>

        {todayTeachingSlots.length === 0 ? (
          <div className="p-5 rounded-2xl border border-dashed border-[var(--border-strong)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold text-[var(--text-main)]">
                No periods scheduled for {todayRoutineDay} yet
              </p>
              <p className="text-[11px] text-[var(--text-muted)]">
                Open Aurora Annex → Campus &amp; Lesson Diary to add your day-by-day class periods.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveView('my-profile')}
              className="px-4 py-2 rounded-full bg-sky-600 hover:bg-sky-500 text-white text-xs font-black flex-shrink-0 transition-colors"
            >
              Set My Routine
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
            {todayTeachingSlots.map((slot) => (
              <div
                key={slot.id}
                className="p-3.5 rounded-2xl bg-black/[0.025] dark:bg-white/[0.04] border border-[var(--border-subtle)] space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-black text-[var(--primary)]">{slot.periodLabel}</span>
                  <span className="px-2 py-0.5 rounded-full text-[9.5px] font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-400/35">
                    {slot.source === 'admin' ? 'Official' : 'My Routine'}
                  </span>
                </div>
                <p className="font-black text-[var(--text-main)] text-[13px]">
                  {slot.className} • {slot.subject}
                </p>
                <p className="text-[10.5px] text-[var(--text-muted)] flex items-center gap-2">
                  <span className="font-mono">
                    {slot.startTime} – {slot.endTime}
                  </span>
                  {slot.room && <span>• {slot.room}</span>}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 4C. WEAK-STUDENT ACADEMIC SUPPORT FOLLOW-UP (<50% / F-GRADE) */}
      <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-black text-[var(--text-main)] flex items-center gap-2">
              <Award className="w-4 h-4 text-amber-500" />
              <span>Academic Support Needed (&lt;50% or Failed Subject)</span>
            </h2>
            <p className="text-[11px] text-[var(--text-muted)]">
              Students who need extra academic mentoring based on latest exam marks
            </p>
          </div>
          <span className="px-2.5 py-1 rounded-full text-[10.5px] font-black bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-400/35">
            {weakPerformanceStudents.length} Students
          </span>
        </div>

        {weakPerformanceStudents.length === 0 ? (
          <div className="p-5 rounded-2xl border border-dashed border-emerald-400/35 bg-emerald-500/[0.04] flex items-center gap-3">
            <CheckCircle2 className="w-6 h-6 text-emerald-500 flex-shrink-0" />
            <div>
              <p className="text-xs font-black text-[var(--text-main)]">
                Strong Academic Standing Across All Tracked Students!
              </p>
              <p className="text-[11px] text-[var(--text-muted)]">
                No students currently below 50% or failing in the latest recorded exam.
              </p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
            {weakPerformanceStudents.slice(0, 6).map(({ student, percentage, grade, passed }) => (
              <button
                key={student.id}
                type="button"
                onClick={() => {
                  setSelectedStudent(student);
                  setActiveView('student-profile');
                }}
                className="p-3.5 rounded-2xl bg-amber-500/[0.06] border border-amber-400/30 hover:border-amber-400 flex items-center justify-between gap-3 text-left transition-colors"
              >
                <div className="min-w-0">
                  <p className="font-black text-[var(--text-main)] truncate">{student.name}</p>
                  <p className="text-[10.5px] font-mono text-[var(--text-muted)]">
                    Class {student.class} ({student.section}) • Roll #{student.roll}
                  </p>
                </div>
                <span
                  className={`px-2.5 py-1 rounded-full text-[10.5px] font-mono font-black flex-shrink-0 ${
                    !passed
                      ? 'bg-rose-600 text-white'
                      : 'bg-amber-500 text-slate-950'
                  }`}
                >
                  {grade} • {percentage}%
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* 5. UPCOMING EXAM SCHEDULE + CAMPUS NOTICES */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-3.5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-black text-[var(--text-main)] flex items-center gap-2">
              <Calendar className="w-4 h-4 text-indigo-500" />
              <span>Upcoming Exam Duty &amp; Papers</span>
            </h2>
            <button
              type="button"
              onClick={() => setActiveView('exam-schedule')}
              className="text-[11px] font-bold text-[var(--primary)] hover:underline"
            >
              View Schedule →
            </button>
          </div>
          {upcomingPapers.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)] py-5 text-center">
              No upcoming exam routine papers scheduled yet.
            </p>
          ) : (
            <div className="space-y-2 text-xs">
              {upcomingPapers.map((p) => (
                <div
                  key={p.id}
                  className="p-3 rounded-2xl bg-black/[0.025] dark:bg-white/[0.04] border border-[var(--border-subtle)] flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="font-black text-[var(--text-main)] truncate">
                      {p.subjectName} ({p.subjectCode})
                    </p>
                    <p className="text-[10.5px] text-[var(--text-muted)] flex items-center gap-2 mt-0.5">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3 h-3 text-amber-500" />
                        {p.date} • {p.timeSlot}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-sky-500" />
                        Room {p.room}
                      </span>
                    </p>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 text-[10px] font-black flex-shrink-0">
                    {p.daysUntil === 0 ? 'TODAY' : `${p.daysUntil}d`}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-3.5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-black text-[var(--text-main)] flex items-center gap-2">
              <Bell className="w-4 h-4 text-sky-500" />
              <span>Campus Circulars</span>
            </h2>
            <button
              type="button"
              onClick={() => setActiveView('notices')}
              className="text-[11px] font-bold text-[var(--primary)] hover:underline"
            >
              All Notices →
            </button>
          </div>
          {activeNotices.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)] py-5 text-center">
              No active notices published.
            </p>
          ) : (
            <div className="space-y-2 text-xs">
              {activeNotices.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => setActiveView('notices')}
                  className="w-full text-left p-3 rounded-2xl bg-black/[0.025] dark:bg-white/[0.04] border border-[var(--border-subtle)] hover:border-[var(--primary)] transition-colors"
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
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
