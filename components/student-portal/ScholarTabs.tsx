'use client';

import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Calendar,
  CalendarCheck,
  Award,
  CreditCard,
  Receipt,
  Droplets,
  Library,
  Wrench,
  Bell,
  Printer,
  ShieldCheck,
  Clock,
  MapPin,
  ChevronLeft,
  ChevronRight,
  Search,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Flame,
  Phone,
  Mail,
  Send,
  Trash2,
  Calculator,
  Pin,
  FileBadge2,
  ExternalLink,
  Sparkles,
  BadgePercent,
} from 'lucide-react';
import { ExamRecord, FeeTransaction, NoticeItem, SchoolSettings, Student } from '@/types';
import {
  AttendanceStatus,
  calculateBangladeshGrade,
  ExamRoutineSlot,
} from '@/components/academics/academics-store';
import { ScannableQrCode } from '@/components/ui/ScannableQrCode';
import { buildVerifyUrl } from '@/lib/qr-code';
import {
  AnonymousBloodGroupStat,
  ScholarAttendanceSummary,
  ScholarCalendarEvent,
  ScholarExamResultSheet,
  ScholarFeeSummary,
  ScholarLeaveRequest,
  ScholarSubjectItem,
  ScholarUpcomingExam,
} from './scholar-data';

// ============================================================================
// 1. MY SUBJECTS & FACULTY (STRICT CLASS-ONLY, TEACHER NAME ONLY)
// ============================================================================
export const ScholarSubjectsTab: React.FC<{
  scholar: Student;
  subjects: ScholarSubjectItem[];
  currentSession: string;
}> = ({ scholar, subjects, currentSession }) => {
  const [search, setSearch] = useState('');
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return subjects;
    return subjects.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.code.toLowerCase().includes(q) ||
        s.teacherName.toLowerCase().includes(q)
    );
  }, [subjects, search]);

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="glass-panel rounded-3xl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-black text-[var(--text-main)] flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-sky-500" />
            <span>My Subjects &amp; Faculty</span>
          </h2>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            Class {scholar.class} ({scholar.section}) • {scholar.medium || 'Standard'} • Session{' '}
            {currentSession}
          </p>
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter subject or teacher..."
            className="w-full pl-9 pr-3.5 py-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-xs text-[var(--text-main)] focus:outline-none focus:ring-1 focus:ring-[var(--primary)]"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="glass-panel rounded-3xl p-10 text-center text-xs text-[var(--text-muted)]">
          No subjects mapped for Class {scholar.class} yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((sub) => (
            <div
              key={sub.id}
              className="glass-panel rounded-3xl p-5 space-y-3 hover:border-[var(--primary)] transition-colors"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-black bg-sky-500/15 text-sky-600 dark:text-sky-300 border border-sky-400/30">
                  {sub.code}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[9.5px] font-bold border ${
                    sub.type === 'Compulsory'
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-400/30'
                      : sub.type === 'Practical'
                      ? 'bg-violet-500/15 text-violet-700 dark:text-violet-300 border-violet-400/30'
                      : 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-400/30'
                  }`}
                >
                  {sub.type}
                </span>
              </div>

              <div>
                <h3 className="text-sm font-black text-[var(--text-main)]">{sub.name}</h3>
                <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
                  Subject Teacher:{' '}
                  <span className="font-bold text-[var(--text-main)]">{sub.teacherName}</span>
                </p>
              </div>

              <div className="pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                <span>
                  Full Marks:{' '}
                  <strong className="font-mono text-[var(--text-main)]">{sub.fullMarks}</strong>
                </span>
                <span>
                  Pass Marks:{' '}
                  <strong className="font-mono text-emerald-600 dark:text-emerald-400">
                    {sub.passMarks}
                  </strong>
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 2. EXAM ROUTINE & 1-CLICK QR ADMIT CARD
// ============================================================================
export const ScholarRoutineTab: React.FC<{
  scholar: Student;
  exams: ExamRecord[];
  routinesByExam: Record<string, ExamRoutineSlot[]>;
  upcomingExams: ScholarUpcomingExam[];
  onOpenAdmitCard: (exam: ExamRecord | null, slots: ExamRoutineSlot[]) => void;
}> = ({ scholar, exams, routinesByExam, upcomingExams, onOpenAdmitCard }) => {
  const [selectedExamId, setSelectedExamId] = useState<string>(exams[0]?.id || '');

  const activeExam = useMemo(
    () => exams.find((e) => e.id === selectedExamId) || exams[0] || null,
    [exams, selectedExamId]
  );
  const activeSlots = activeExam ? routinesByExam[activeExam.id] || [] : [];

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="glass-panel rounded-3xl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-black text-[var(--text-main)] flex items-center gap-2">
            <Calendar className="w-5 h-5 text-indigo-500" />
            <span>Exam Routine &amp; Admit Card</span>
          </h2>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            Published examination schedule for Class {scholar.class} ({scholar.section})
          </p>
        </div>

        <button
          type="button"
          onClick={() => onOpenAdmitCard(activeExam, activeSlots)}
          className="px-4 py-2.5 rounded-full bg-gradient-to-r from-emerald-600 to-teal-500 hover:brightness-110 text-white text-xs font-black flex items-center gap-1.5 shadow-md transition-all"
        >
          <FileBadge2 className="w-4 h-4" />
          <span>Open QR Admit Card</span>
        </button>
      </div>

      {/* Exam Switcher Pills */}
      {exams.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {exams.map((ex) => {
            const isSelected = activeExam?.id === ex.id;
            return (
              <button
                key={ex.id}
                type="button"
                onClick={() => setSelectedExamId(ex.id)}
                className={`px-4 py-2 rounded-full text-xs font-bold transition-all border ${
                  isSelected
                    ? 'bg-[var(--primary)] text-white border-transparent shadow-sm'
                    : 'glass-panel text-[var(--text-main)] hover:border-[var(--primary)]'
                }`}
              >
                {ex.name} ({ex.status})
              </button>
            );
          })}
        </div>
      )}

      {/* Routine Table */}
      <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-black text-[var(--text-main)]">
            {activeExam ? `${activeExam.name} Timetable` : 'Scheduled Papers'}
          </h3>
          <span className="text-[11px] font-mono text-[var(--text-muted)]">
            {activeSlots.length} paper(s) scheduled
          </span>
        </div>

        {activeSlots.length === 0 ? (
          <div className="py-10 text-center space-y-2">
            <Calendar className="w-8 h-8 text-[var(--text-muted)] mx-auto opacity-50" />
            <p className="text-xs text-[var(--text-muted)]">
              No exam timetable slots published for this exam yet. You can still preview your
              official Admit Card above.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {activeSlots.map((slot) => (
              <div
                key={slot.id}
                className="p-4 rounded-2xl bg-black/[0.025] dark:bg-white/[0.04] border border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-start gap-3">
                  <div className="px-3 py-2 rounded-2xl bg-indigo-500/15 border border-indigo-400/30 text-center min-w-[82px]">
                    <p className="text-[10px] font-mono font-black text-indigo-600 dark:text-indigo-300">
                      {slot.date}
                    </p>
                    <p className="text-[9.5px] text-[var(--text-muted)] mt-0.5">
                      {slot.shift || 'Morning'}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-black text-[var(--text-main)]">
                      {slot.subjectName}{' '}
                      <span className="font-mono text-[10.5px] text-[var(--text-muted)]">
                        ({slot.subjectCode})
                      </span>
                    </p>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[var(--text-muted)] mt-1">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3 h-3 text-amber-500" />
                        {slot.timeSlot}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-sky-500" />
                        Room {slot.room}
                        {slot.building ? ` • ${slot.building}` : ''}
                      </span>
                      {slot.seatRange && (
                        <span className="font-mono text-[10px]">Seat: {slot.seatRange}</span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-end sm:self-center">
                  {slot.paperType && (
                    <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-sky-500/10 text-sky-700 dark:text-sky-300 border border-sky-400/30">
                      {slot.paperType}
                    </span>
                  )}
                  <span className="px-2.5 py-1 rounded-full text-[10px] font-mono font-black bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-400/30">
                    {slot.fullMarks} Marks
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Upcoming Exam Countdown Strip */}
      {upcomingExams.length > 0 && (
        <div className="glass-panel rounded-3xl p-5 space-y-3">
          <h3 className="text-xs font-black uppercase tracking-wider text-[var(--text-muted)]">
            Upcoming Countdown ({upcomingExams.length})
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {upcomingExams.slice(0, 3).map((up) => (
              <div
                key={`${up.examId}-${up.subjectCode}-${up.date}`}
                className="p-3.5 rounded-2xl bg-gradient-to-br from-amber-500/10 to-orange-500/5 border border-amber-400/30 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-xs font-black text-[var(--text-main)] truncate">
                    {up.subjectName}
                  </p>
                  <p className="text-[10.5px] text-[var(--text-muted)] truncate">
                    {up.date} • Room {up.room}
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-amber-500 text-slate-950 text-[10px] font-black flex-shrink-0">
                  {up.daysUntil === 0 ? 'TODAY' : `${up.daysUntil}d left`}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 3. INTERACTIVE DAILY ATTENDANCE CALENDAR & ACADEMIC CALENDAR
// ============================================================================
export const ScholarAttendanceTab: React.FC<{
  scholar: Student;
  attendance: ScholarAttendanceSummary;
  calendarEvents: ScholarCalendarEvent[];
  currentSession: string;
}> = ({ scholar, attendance, calendarEvents, currentSession }) => {
  const [cursorDate, setCursorDate] = useState<Date>(() => {
    if (attendance.dailyEntries.length > 0) {
      const latest = new Date(`${attendance.dailyEntries[0].date}T00:00:00`);
      if (!Number.isNaN(latest.getTime())) return new Date(latest.getFullYear(), latest.getMonth(), 1);
    }
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  const year = cursorDate.getFullYear();
  const monthIdx = cursorDate.getMonth();
  const monthLabel = cursorDate.toLocaleString('en-US', { month: 'long', year: 'numeric' });
  const daysInMonth = new Date(year, monthIdx + 1, 0).getDate();
  const firstWeekday = new Date(year, monthIdx, 1).getDay();

  const eventsByDate = useMemo(() => {
    const map = new Map<string, ScholarCalendarEvent[]>();
    calendarEvents.forEach((ev) => {
      if (!ev.date) return;
      const list = map.get(ev.date) || [];
      list.push(ev);
      map.set(ev.date, list);
    });
    return map;
  }, [calendarEvents]);

  const statusPillStyle = (status?: AttendanceStatus) => {
    if (status === 'Present')
      return 'bg-emerald-500/20 border-emerald-500/50 text-emerald-700 dark:text-emerald-300 font-black';
    if (status === 'Absent')
      return 'bg-rose-500/20 border-rose-500/50 text-rose-700 dark:text-rose-300 font-black';
    if (status === 'Late')
      return 'bg-amber-500/20 border-amber-500/50 text-amber-700 dark:text-amber-300 font-black';
    if (status === 'Excused')
      return 'bg-sky-500/20 border-sky-500/50 text-sky-700 dark:text-sky-300 font-black';
    return 'bg-black/[0.02] dark:bg-white/[0.03] border-[var(--border-subtle)] text-[var(--text-main)]';
  };

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Top Attendance Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="glass-panel rounded-3xl p-4 col-span-2 lg:col-span-1">
          <p className="text-[10.5px] font-bold text-[var(--text-muted)]">Overall Rate</p>
          <p className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-0.5">
            {attendance.hasRecords ? `${attendance.averagePercent}%` : '—'}
          </p>
          <p className="text-[10px] text-[var(--text-muted)] mt-0.5">Session {currentSession}</p>
        </div>
        <div className="glass-panel rounded-3xl p-4">
          <p className="text-[10.5px] font-bold text-emerald-600 dark:text-emerald-400">Present</p>
          <p className="text-2xl font-black text-[var(--text-main)] mt-0.5">
            {attendance.presentCount}
          </p>
          <p className="text-[10px] text-[var(--text-muted)]">Recorded days</p>
        </div>
        <div className="glass-panel rounded-3xl p-4">
          <p className="text-[10.5px] font-bold text-rose-600 dark:text-rose-400">Absent</p>
          <p className="text-2xl font-black text-[var(--text-main)] mt-0.5">
            {attendance.absentCount}
          </p>
          <p className="text-[10px] text-[var(--text-muted)]">Missed days</p>
        </div>
        <div className="glass-panel rounded-3xl p-4">
          <p className="text-[10.5px] font-bold text-amber-600 dark:text-amber-400">Late / Excused</p>
          <p className="text-2xl font-black text-[var(--text-main)] mt-0.5">
            {attendance.lateCount + attendance.excusedCount}
          </p>
          <p className="text-[10px] text-[var(--text-muted)]">
            {attendance.lateCount}L • {attendance.excusedCount}E
          </p>
        </div>
        <div className="glass-panel rounded-3xl p-4">
          <p className="text-[10.5px] font-bold text-sky-600 dark:text-sky-400 flex items-center gap-1">
            <Flame className="w-3.5 h-3.5 text-amber-500" />
            <span>Streak</span>
          </p>
          <p className="text-2xl font-black text-[var(--text-main)] mt-0.5">
            {attendance.currentStreak}d
          </p>
          <p className="text-[10px] text-[var(--text-muted)]">Consecutive</p>
        </div>
      </div>

      {/* Calendar Heatmap + Academic Events */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.4fr_1fr] gap-5">
        <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-black text-[var(--text-main)] flex items-center gap-2">
                <CalendarCheck className="w-4 h-4 text-emerald-500" />
                <span>Daily Attendance &amp; Academic Calendar</span>
              </h3>
              <p className="text-[11px] text-[var(--text-muted)]">
                Personal attendance for {scholar.name} (Class {scholar.class})
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setCursorDate(new Date(year, monthIdx - 1, 1))}
                className="w-8 h-8 rounded-full glass-pill flex items-center justify-center text-[var(--text-main)]"
                aria-label="Previous month"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="px-3 text-xs font-black text-[var(--text-main)] min-w-[120px] text-center">
                {monthLabel}
              </span>
              <button
                type="button"
                onClick={() => setCursorDate(new Date(year, monthIdx + 1, 1))}
                className="w-8 h-8 rounded-full glass-pill flex items-center justify-center text-[var(--text-main)]"
                aria-label="Next month"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1.5 text-center text-[10px] font-black uppercase text-[var(--text-muted)]">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d} className="py-1">
                {d}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {Array.from({ length: firstWeekday }).map((_, i) => (
              <div key={`empty-${i}`} className="h-11 rounded-xl" />
            ))}
            {Array.from({ length: daysInMonth }).map((_, idx) => {
              const dayNum = idx + 1;
              const iso = `${year}-${String(monthIdx + 1).padStart(2, '0')}-${String(dayNum).padStart(
                2,
                '0'
              )}`;
              const status = attendance.dailyMap[iso];
              const dayEvents = eventsByDate.get(iso) || [];
              return (
                <div
                  key={iso}
                  title={
                    [
                      status ? `Attendance: ${status}` : null,
                      ...dayEvents.map((e) => e.title),
                    ]
                      .filter(Boolean)
                      .join(' • ') || iso
                  }
                  className={`h-11 rounded-xl border p-1 flex flex-col items-center justify-center relative text-xs ${statusPillStyle(
                    status
                  )}`}
                >
                  <span>{dayNum}</span>
                  {status && (
                    <span className="text-[8px] uppercase leading-none opacity-85 mt-0.5">
                      {status.slice(0, 1)}
                    </span>
                  )}
                  {dayEvents.length > 0 && (
                    <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-indigo-500" />
                  )}
                </div>
              );
            })}
          </div>

          {/* Legend */}
          <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[var(--border-subtle)] text-[10.5px] text-[var(--text-muted)]">
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Present
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500" /> Absent
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> Late
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-sky-500" /> Excused
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-indigo-500" /> Exam / Event
            </span>
          </div>
        </div>

        {/* Academic Calendar Events + Monthly Trend */}
        <div className="space-y-5">
          <div className="glass-panel rounded-3xl p-5 space-y-3">
            <h3 className="text-sm font-black text-[var(--text-main)] flex items-center gap-2">
              <Calendar className="w-4 h-4 text-indigo-500" />
              <span>Academic Calendar &amp; Holidays</span>
            </h3>
            {calendarEvents.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)] py-4 text-center">
                Scheduled exams and holidays will appear here automatically.
              </p>
            ) : (
              <div className="space-y-2 max-h-60 overflow-y-auto ios-scroll pr-1">
                {calendarEvents.slice(0, 8).map((ev) => (
                  <div
                    key={ev.id}
                    className="p-3 rounded-2xl bg-black/[0.025] dark:bg-white/[0.04] border border-[var(--border-subtle)] flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-[var(--text-main)] truncate">{ev.title}</p>
                      <p className="text-[10.5px] text-[var(--text-muted)] truncate">
                        {ev.subtitle}
                      </p>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[9.5px] font-mono font-bold flex-shrink-0 ${
                        ev.type === 'exam'
                          ? 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-300'
                          : ev.type === 'holiday'
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : 'bg-sky-500/15 text-sky-700 dark:text-sky-300'
                      }`}
                    >
                      {ev.date}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="glass-panel rounded-3xl p-5 space-y-3">
            <h3 className="text-sm font-black text-[var(--text-main)]">Monthly Attendance Trend</h3>
            {attendance.monthlyBreakdown.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)] py-3 text-center">
                Monthly percentages appear once daily attendance is marked.
              </p>
            ) : (
              <div className="space-y-2.5">
                {attendance.monthlyBreakdown.map((m) => (
                  <div key={m.month} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-[var(--text-main)]">{m.month}</span>
                      <span className="font-mono font-black text-emerald-600 dark:text-emerald-400">
                        {m.percentage}%
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400"
                        style={{ width: `${Math.min(100, m.percentage)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 4. RESULTS & OFFICIAL NCTB 5.00 MARKSHEET (SELF-ONLY + VERIFY QR)
// ============================================================================
export const ScholarResultsTab: React.FC<{
  scholar: Student;
  resultSheets: ScholarExamResultSheet[];
  schoolCode: string;
  schoolName: string;
}> = ({ scholar, resultSheets, schoolCode, schoolName }) => {
  const [selectedExamId, setSelectedExamId] = useState<string>(resultSheets[0]?.examId || '');

  const activeSheet = useMemo(
    () => resultSheets.find((s) => s.examId === selectedExamId) || resultSheets[0] || null,
    [resultSheets, selectedExamId]
  );

  const verifyUrl = buildVerifyUrl({
    type: 'student',
    schoolCode,
    ref: scholar.admissionNo,
  });

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="glass-panel rounded-3xl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-black text-[var(--text-main)] flex items-center gap-2">
            <Award className="w-5 h-5 text-violet-500" />
            <span>My Academic Results &amp; Transcript</span>
          </h2>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            {scholar.name} • ID {scholar.admissionNo} • Roll #{scholar.roll} • Class {scholar.class} (
            {scholar.section})
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {activeSheet && (
            <span className="px-3.5 py-1.5 rounded-full text-xs font-black bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-400/35">
              GPA {activeSheet.gpa} / 5.00 ({activeSheet.grade})
            </span>
          )}
          <button
            type="button"
            onClick={() => window.print()}
            className="px-4 py-2 rounded-full text-xs font-bold bg-[var(--primary)] text-white flex items-center gap-1.5 shadow-sm no-print"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print Marksheet</span>
          </button>
        </div>
      </div>

      {resultSheets.length > 1 && (
        <div className="flex flex-wrap gap-2 no-print">
          {resultSheets.map((sh) => (
            <button
              key={sh.examId}
              type="button"
              onClick={() => setSelectedExamId(sh.examId)}
              className={`px-4 py-2 rounded-full text-xs font-bold border transition-all ${
                activeSheet?.examId === sh.examId
                  ? 'bg-violet-600 text-white border-transparent shadow-sm'
                  : 'glass-panel text-[var(--text-main)]'
              }`}
            >
              {sh.examName}
            </button>
          ))}
        </div>
      )}

      {!activeSheet ? (
        <div className="glass-panel rounded-3xl p-10 text-center space-y-2">
          <Award className="w-9 h-9 text-violet-400 mx-auto opacity-60" />
          <p className="text-sm font-black text-[var(--text-main)]">No Published Results Yet</p>
          <p className="text-xs text-[var(--text-muted)] max-w-md mx-auto">
            Your subject-wise marks and official NCTB 5.00 GPA transcript will appear here
            automatically once published by your school.
          </p>
        </div>
      ) : (
        <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-5">
          {/* Transcript Header + Verified QR */}
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[var(--border-subtle)]">
            <div className="space-y-1">
              <p className="text-[10.5px] font-black uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                {schoolName} • {activeSheet.term}
              </p>
              <h3 className="text-base font-black text-[var(--text-main)]">
                {activeSheet.examName}
              </h3>
              <div className="flex flex-wrap items-center gap-2 text-xs pt-1">
                <span className="px-2.5 py-0.5 rounded-full bg-sky-500/15 text-sky-700 dark:text-sky-300 font-bold">
                  Total: {activeSheet.totalObtained} / {activeSheet.totalFull} (
                  {activeSheet.percentage}%)
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-full font-black ${
                    activeSheet.passed
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                      : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                  }`}
                >
                  {activeSheet.passed ? 'PASSED' : 'NEEDS IMPROVEMENT'}
                </span>
              </div>
            </div>

            <div className="p-2 rounded-2xl bg-white border border-slate-200 flex items-center gap-2.5">
              <ScannableQrCode value={verifyUrl} size={62} />
              <div className="pr-1 text-[10px] text-slate-600">
                <p className="font-black text-slate-900">QR Verified</p>
                <p className="font-mono">{scholar.admissionNo}</p>
                <p className="text-[9px] text-emerald-700 font-bold">NCTB 5.00</p>
              </div>
            </div>
          </div>

          {/* Subject Rows */}
          <div className="space-y-2.5">
            {activeSheet.rows.map((row) => (
              <div
                key={row.subjectId}
                className="p-3.5 rounded-2xl bg-black/[0.025] dark:bg-white/[0.04] border border-[var(--border-subtle)] space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div>
                    <p className="font-black text-[var(--text-main)]">{row.name}</p>
                    <p className="text-[10.5px] text-[var(--text-muted)]">
                      {row.code} • Teacher: {row.teacherName}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-black text-[var(--text-main)]">
                      {row.obtainedMarks} / {row.fullMarks}
                    </span>
                    <span className="font-mono text-[10.5px] text-[var(--text-muted)]">
                      GP {row.gpa.toFixed(1)}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-black border ${
                        row.passed
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-400/35'
                          : 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-400/35'
                      }`}
                    >
                      {row.grade}
                    </span>
                  </div>
                </div>
                <div className="h-1.5 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      row.passed
                        ? 'bg-gradient-to-r from-sky-500 to-violet-500'
                        : 'bg-gradient-to-r from-rose-500 to-orange-500'
                    }`}
                    style={{ width: `${Math.min(100, row.percentage)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 5. FEES, WAIVERS & PRINTABLE QR MONEY RECEIPTS (SELF-ONLY)
// ============================================================================
export const ScholarFeesTab: React.FC<{
  feeSummary: ScholarFeeSummary;
  initialSection: 'fees' | 'receipts';
  onSelectReceipt: (tx: FeeTransaction) => void;
}> = ({ feeSummary, initialSection, onSelectReceipt }) => {
  const [search, setSearch] = useState('');
  const filteredTx = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return feeSummary.transactions;
    return feeSummary.transactions.filter(
      (tx) =>
        tx.receiptNo.toLowerCase().includes(q) ||
        tx.feeType.toLowerCase().includes(q) ||
        tx.mode.toLowerCase().includes(q) ||
        tx.date.toLowerCase().includes(q)
    );
  }, [feeSummary.transactions, search]);

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Fee Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-panel rounded-3xl p-5">
          <p className="text-[11px] font-bold text-[var(--text-muted)] uppercase">
            Total Session Fee
          </p>
          <p className="text-2xl font-black text-[var(--text-main)] mt-1">
            ৳{feeSummary.totalFee.toLocaleString()}
          </p>
          <p className="text-[10.5px] text-[var(--text-muted)] mt-0.5">{feeSummary.statusLabel}</p>
        </div>

        <div className="glass-panel rounded-3xl p-5 border-emerald-400/30">
          <p className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 uppercase">
            Total Paid
          </p>
          <p className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1">
            ৳{feeSummary.paidAmount.toLocaleString()}
          </p>
          <p className="text-[10.5px] text-[var(--text-muted)] mt-0.5">
            {feeSummary.hasBilledFees ? `${feeSummary.paidPercent}% cleared` : 'No dues billed'}
          </p>
        </div>

        <div className="glass-panel rounded-3xl p-5 border-rose-400/30">
          <p className="text-[11px] font-bold text-rose-600 dark:text-rose-400 uppercase">
            Due Balance
          </p>
          <p className="text-2xl font-black text-rose-600 dark:text-rose-400 mt-1">
            ৳{feeSummary.balance.toLocaleString()}
          </p>
          <p className="text-[10.5px] text-[var(--text-muted)] mt-0.5">
            {feeSummary.balance > 0 ? 'Payable at school accounts desk' : 'Zero due balance'}
          </p>
        </div>

        <div className="glass-panel rounded-3xl p-5 border-amber-400/30">
          <p className="text-[11px] font-bold text-amber-600 dark:text-amber-400 uppercase flex items-center gap-1">
            <BadgePercent className="w-3.5 h-3.5" />
            <span>Waiver / Grant</span>
          </p>
          <p className="text-2xl font-black text-amber-600 dark:text-amber-400 mt-1">
            ৳{feeSummary.waiverAmount.toLocaleString()}
          </p>
          <p className="text-[10.5px] text-[var(--text-muted)] mt-0.5">
            {feeSummary.waiverAmount > 0 ? 'Applied scholarship/waiver' : 'Standard fee tier'}
          </p>
        </div>
      </div>

      {/* Fee Head Breakdown (emphasized when in Fees & Waivers mode) */}
      {initialSection === 'fees' && (
        <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-3">
          <h3 className="text-sm font-black text-[var(--text-main)] flex items-center gap-2">
            <CreditCard className="w-4 h-4 text-[var(--primary)]" />
            <span>My Fee Structure &amp; Waiver Breakdown</span>
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="p-3.5 rounded-2xl bg-black/[0.025] dark:bg-white/[0.04] border border-[var(--border-subtle)] flex items-center justify-between">
              <span className="text-[var(--text-muted)] font-semibold">Admission &amp; Session</span>
              <span className="font-mono font-black text-[var(--text-main)]">
                ৳{feeSummary.admissionFee.toLocaleString()}
              </span>
            </div>
            <div className="p-3.5 rounded-2xl bg-black/[0.025] dark:bg-white/[0.04] border border-[var(--border-subtle)] flex items-center justify-between">
              <span className="text-[var(--text-muted)] font-semibold">Tuition Fee</span>
              <span className="font-mono font-black text-[var(--text-main)]">
                ৳{feeSummary.tuitionFee.toLocaleString()}
              </span>
            </div>
            <div className="p-3.5 rounded-2xl bg-black/[0.025] dark:bg-white/[0.04] border border-[var(--border-subtle)] flex items-center justify-between">
              <span className="text-[var(--text-muted)] font-semibold">Lab / Exam / Others</span>
              <span className="font-mono font-black text-[var(--text-main)]">
                ৳{feeSummary.othersFee.toLocaleString()}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Clickable Official QR Money Receipts */}
      <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-black text-[var(--text-main)] flex items-center gap-2">
            <Receipt className="w-4 h-4 text-emerald-500" />
            <span>Official Money Receipts ({filteredTx.length})</span>
          </h3>
          <div className="relative w-full sm:w-60">
            <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search receipt no or month..."
              className="w-full pl-9 pr-3 py-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-xs text-[var(--text-main)] focus:outline-none focus:ring-1 focus:ring-[var(--primary)]"
            />
          </div>
        </div>

        {filteredTx.length === 0 ? (
          <p className="text-xs text-[var(--text-muted)] py-8 text-center">
            No money receipts recorded yet for this session.
          </p>
        ) : (
          <div className="space-y-2.5 text-xs">
            {filteredTx.map((tx) => (
              <div
                key={tx.id}
                className="p-4 rounded-2xl bg-black/[0.025] dark:bg-white/[0.04] border border-[var(--border-subtle)] hover:border-[var(--primary)] transition-colors flex flex-wrap items-center justify-between gap-3"
              >
                <div>
                  <p className="font-black text-[var(--text-main)]">{tx.feeType}</p>
                  <p className="text-[10.5px] font-mono text-[var(--text-muted)] mt-0.5">
                    Receipt: {tx.receiptNo} • {tx.date} • {tx.mode} • {tx.month}
                  </p>
                </div>
                <div className="flex items-center gap-2.5">
                  <span className="text-sm font-mono font-black text-emerald-600 dark:text-emerald-400">
                    ৳{tx.paid.toLocaleString()}
                  </span>
                  <button
                    type="button"
                    onClick={() => onSelectReceipt(tx)}
                    className="px-3 py-1.5 rounded-full bg-[var(--primary)] text-white text-[11px] font-bold flex items-center gap-1 hover:brightness-110 transition-all"
                  >
                    <Printer className="w-3 h-3" />
                    <span>QR Receipt</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

// ============================================================================
// 6. PRIVACY-SAFE CAMPUS BLOOD SEARCH (ANONYMOUS COUNTS ONLY — ZERO LEAKAGE)
// ============================================================================
export const ScholarBloodSearchTab: React.FC<{
  scholar: Student;
  bloodStats: AnonymousBloodGroupStat[];
  schoolSettings: SchoolSettings;
  schoolName: string;
}> = ({ scholar, bloodStats, schoolSettings, schoolName }) => {
  const [selectedGroup, setSelectedGroup] = useState<string>('ALL');

  const activeList = useMemo(
    () =>
      selectedGroup === 'ALL'
        ? bloodStats
        : bloodStats.filter((b) => b.group === selectedGroup),
    [bloodStats, selectedGroup]
  );

  const totalRegistered = bloodStats.reduce((sum, b) => sum + b.count, 0);

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="glass-panel rounded-3xl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-black text-[var(--text-main)] flex items-center gap-2">
            <Droplets className="w-5 h-5 text-rose-500" />
            <span>Campus Blood Availability &amp; Emergency Desk</span>
          </h2>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            Privacy-protected anonymous campus blood group registry for medical emergencies
          </p>
        </div>

        <div className="px-4 py-2 rounded-2xl bg-rose-500/15 border border-rose-400/35 text-xs font-black text-rose-700 dark:text-rose-300">
          My Blood Group: <span className="font-mono text-sm ml-1">{scholar.bloodGroup || 'Not Set'}</span>
        </div>
      </div>

      {/* Privacy Notice */}
      <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-400/30 flex items-start gap-3 text-xs">
        <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0 mt-0.5" />
        <p className="text-[var(--text-main)] leading-relaxed">
          <strong>Student Privacy Protected:</strong> To safeguard personal privacy, individual
          student/staff names and phone numbers are never shown here. Only anonymous group
          availability is displayed — contact the official <strong>{schoolName}</strong> Emergency
          Desk below for verified donor coordination.
        </p>
      </div>

      {/* Group Filter Pills */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setSelectedGroup('ALL')}
          className={`px-3.5 py-1.5 rounded-full text-xs font-black border transition-all ${
            selectedGroup === 'ALL'
              ? 'bg-rose-600 text-white border-transparent'
              : 'glass-panel text-[var(--text-main)]'
          }`}
        >
          All Groups ({totalRegistered})
        </button>
        {bloodStats.map((b) => (
          <button
            key={b.group}
            type="button"
            onClick={() => setSelectedGroup(b.group)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-mono font-black border transition-all ${
              selectedGroup === b.group
                ? 'bg-rose-600 text-white border-transparent'
                : 'glass-panel text-[var(--text-main)]'
            }`}
          >
            {b.group}
          </button>
        ))}
      </div>

      {/* Anonymous Blood Group Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
        {activeList.map((stat) => (
          <div
            key={stat.group}
            className={`glass-panel rounded-3xl p-5 text-center space-y-2 ${
              stat.isOwnGroup ? 'ring-2 ring-rose-500/60' : ''
            }`}
          >
            <div className="w-12 h-12 rounded-2xl bg-rose-500/15 border border-rose-400/35 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto font-mono text-base font-black">
              {stat.group}
            </div>
            <p className="text-2xl font-black text-[var(--text-main)]">{stat.count}</p>
            <p className="text-[10.5px] text-[var(--text-muted)]">
              {stat.count === 1 ? 'Registered Donor' : 'Registered Donors'}
            </p>
            {stat.isOwnGroup && (
              <span className="inline-block px-2 py-0.5 rounded-full bg-rose-500 text-white text-[9px] font-black uppercase">
                Your Group
              </span>
            )}
          </div>
        ))}
      </div>

      {/* Official School Medical / Emergency Desk */}
      <div className="glass-panel rounded-3xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-rose-400/30">
        <div>
          <p className="text-[10.5px] font-black uppercase tracking-wider text-rose-600 dark:text-rose-400">
            Official Campus Coordination
          </p>
          <h3 className="text-base font-black text-[var(--text-main)] mt-0.5">
            {schoolName} — Medical &amp; Emergency Desk
          </h3>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            {schoolSettings.address || 'Campus Administrative Office'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {schoolSettings.phone && (
            <a
              href={`tel:${schoolSettings.phone}`}
              className="px-4 py-2.5 rounded-full bg-rose-600 hover:bg-rose-500 text-white text-xs font-black flex items-center gap-1.5 shadow-sm transition-colors"
            >
              <Phone className="w-3.5 h-3.5" />
              <span>Call {schoolSettings.phone}</span>
            </a>
          )}
          {schoolSettings.email && (
            <a
              href={`mailto:${schoolSettings.email}?subject=Emergency%20Blood%20Request`}
              className="px-4 py-2.5 rounded-full glass-pill text-xs font-bold text-[var(--text-main)] flex items-center gap-1.5"
            >
              <Mail className="w-3.5 h-3.5 text-sky-500" />
              <span>Email Office</span>
            </a>
          )}
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 7. DIGITAL LIBRARY & STUDY HUB (CLASS-SCOPED NCTB RESOURCES)
// ============================================================================
export const ScholarLibraryTab: React.FC<{
  scholar: Student;
  subjects: ScholarSubjectItem[];
  schoolCode: string;
}> = ({ scholar, subjects, schoolCode }) => {
  const storageKey = `aurora-scholar-study-progress::${schoolCode}::${scholar.admissionNo}`;
  const [completedIds, setCompletedIds] = useState<string[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const raw = localStorage.getItem(storageKey);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  const toggleReady = (id: string) => {
    setCompletedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try {
        localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const progressPct =
    subjects.length > 0 ? Math.round((completedIds.length / subjects.length) * 100) : 0;

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="glass-panel rounded-3xl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-black text-[var(--text-main)] flex items-center gap-2">
            <Library className="w-5 h-5 text-teal-500" />
            <span>Digital Library &amp; Study Shelf</span>
          </h2>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            Personal NCTB syllabus checklist &amp; textbooks for Class {scholar.class}
          </p>
        </div>
        <a
          href="https://nctb.gov.bd"
          target="_blank"
          rel="noopener noreferrer"
          className="px-4 py-2 rounded-full bg-teal-600 hover:bg-teal-500 text-white text-xs font-black flex items-center gap-1.5 shadow-sm transition-colors"
        >
          <span>Official NCTB e-Books</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>

      {/* Personal Revision Progress */}
      <div className="glass-panel rounded-3xl p-5 space-y-2.5">
        <div className="flex items-center justify-between text-xs">
          <span className="font-black text-[var(--text-main)]">
            My Exam Revision Readiness ({completedIds.length}/{subjects.length} subjects)
          </span>
          <span className="font-mono font-black text-teal-600 dark:text-teal-400">
            {progressPct}%
          </span>
        </div>
        <div className="h-2.5 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-teal-500 to-emerald-400 transition-all"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {subjects.map((sub) => {
          const done = completedIds.includes(sub.id);
          return (
            <div
              key={sub.id}
              className={`glass-panel rounded-3xl p-5 flex flex-col justify-between gap-4 border transition-all ${
                done ? 'border-emerald-400/50 bg-emerald-500/[0.04]' : ''
              }`}
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono font-black px-2 py-0.5 rounded-full bg-teal-500/15 text-teal-700 dark:text-teal-300">
                    {sub.code}
                  </span>
                  <span className="text-[10px] text-[var(--text-muted)]">
                    Class {scholar.class}
                  </span>
                </div>
                <h3 className="text-sm font-black text-[var(--text-main)]">
                  {sub.name} — Textbook &amp; Guide
                </h3>
                <p className="text-[11px] text-[var(--text-muted)]">
                  Board syllabus • Full {sub.fullMarks} Marks • Instructor: {sub.teacherName}
                </p>
              </div>

              <button
                type="button"
                onClick={() => toggleReady(sub.id)}
                className={`w-full py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border transition-colors ${
                  done
                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-400/40'
                    : 'bg-black/[0.03] dark:bg-white/[0.05] text-[var(--text-main)] border-[var(--border-subtle)] hover:border-[var(--primary)]'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{done ? 'Revision Complete' : 'Mark Revision Ready'}</span>
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ============================================================================
// 8. UTILITIES HUB: ONLINE LEAVE APPLICATION + NCTB 5.00 GPA CALCULATOR
// ============================================================================
export const ScholarUtilitiesTab: React.FC<{
  scholar: Student;
  subjects: ScholarSubjectItem[];
  leaves: ScholarLeaveRequest[];
  onAddLeave: (item: ScholarLeaveRequest) => void;
  onDeleteLeave: (id: string) => void;
}> = ({ scholar, subjects, leaves, onAddLeave, onDeleteLeave }) => {
  const [utilSubTab, setUtilSubTab] = useState<'leave' | 'gpa'>('leave');

  // Leave form state
  const [category, setCategory] = useState<ScholarLeaveRequest['category']>('Sick Leave');
  const [fromDate, setFromDate] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [toDate, setToDate] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [reason, setReason] = useState<string>('');
  const [guardianName, setGuardianName] = useState<string>(
    scholar.guardianName || scholar.fatherName || ''
  );
  const [leaveSavedMsg, setLeaveSavedMsg] = useState<string>('');

  // GPA Calculator state
  const calcSubjects = useMemo(
    () =>
      subjects.length > 0
        ? subjects
        : [
            { id: 'c1', code: 'BNG', name: 'Bengali', type: 'Compulsory' as const, fullMarks: 100, passMarks: 33, teacherName: '' },
            { id: 'c2', code: 'ENG', name: 'English', type: 'Compulsory' as const, fullMarks: 100, passMarks: 33, teacherName: '' },
            { id: 'c3', code: 'MTH', name: 'Mathematics', type: 'Compulsory' as const, fullMarks: 100, passMarks: 33, teacherName: '' },
            { id: 'c4', code: 'SCI', name: 'Science', type: 'Compulsory' as const, fullMarks: 100, passMarks: 33, teacherName: '' },
          ],
    [subjects]
  );

  const [simMarks, setSimMarks] = useState<Record<string, number>>(() => {
    const initial: Record<string, number> = {};
    calcSubjects.forEach((s) => {
      initial[s.id] = 82;
    });
    return initial;
  });

  const simSummary = useMemo(() => {
    let gpaSum = 0;
    let failed = false;
    calcSubjects.forEach((s) => {
      const m = Number(simMarks[s.id] ?? 80);
      const res = calculateBangladeshGrade(m, s.fullMarks);
      if (!res.passed) failed = true;
      gpaSum += res.gpa;
    });
    const avg = failed ? 0 : calcSubjects.length > 0 ? gpaSum / calcSubjects.length : 0;
    const grade = failed
      ? 'F'
      : avg >= 5
      ? 'A+'
      : avg >= 4
      ? 'A'
      : avg >= 3.5
      ? 'A-'
      : avg >= 3
      ? 'B'
      : avg >= 2
      ? 'C'
      : 'D';
    return { gpa: avg.toFixed(2), grade, failed };
  }, [calcSubjects, simMarks]);

  const handleSubmitLeave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason.trim()) return;
    const start = new Date(`${fromDate}T00:00:00`);
    const end = new Date(`${toDate}T00:00:00`);
    const days =
      !Number.isNaN(start.getTime()) && !Number.isNaN(end.getTime()) && end >= start
        ? Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1
        : 1;

    const newItem: ScholarLeaveRequest = {
      id: `lv-${Date.now()}`,
      category,
      fromDate,
      toDate: end >= start ? toDate : fromDate,
      days,
      reason: reason.trim(),
      guardianName: guardianName.trim() || 'Guardian',
      status: 'Submitted',
      createdAt: new Date().toLocaleDateString(),
    };
    onAddLeave(newItem);
    setReason('');
    setLeaveSavedMsg('Leave application saved to your personal portal log.');
    setTimeout(() => setLeaveSavedMsg(''), 3500);
  };

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="glass-panel rounded-3xl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-black text-[var(--text-main)] flex items-center gap-2">
            <Wrench className="w-5 h-5 text-cyan-500" />
            <span>Student Utilities &amp; Applications</span>
          </h2>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            Personal leave application tracker and Bangladesh NCTB 5.00 Target GPA simulator
          </p>
        </div>

        <div className="glass-pill p-1 rounded-2xl flex items-center gap-1">
          <button
            type="button"
            onClick={() => setUtilSubTab('leave')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
              utilSubTab === 'leave'
                ? 'bg-[var(--primary)] text-white shadow-sm'
                : 'text-[var(--text-muted)]'
            }`}
          >
            Leave Application
          </button>
          <button
            type="button"
            onClick={() => setUtilSubTab('gpa')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ${
              utilSubTab === 'gpa'
                ? 'bg-violet-600 text-white shadow-sm'
                : 'text-[var(--text-muted)]'
            }`}
          >
            <Calculator className="w-3.5 h-3.5" />
            <span>NCTB GPA Calculator</span>
          </button>
        </div>
      </div>

      {utilSubTab === 'leave' ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Leave Request Form */}
          <form onSubmit={handleSubmitLeave} className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
            <h3 className="text-sm font-black text-[var(--text-main)]">New Leave Application</h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block text-[11px] font-bold text-[var(--text-muted)] mb-1">
                  Leave Type
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ScholarLeaveRequest['category'])}
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)]"
                >
                  <option value="Sick Leave">Sick Leave</option>
                  <option value="Family Emergency">Family Emergency</option>
                  <option value="Academic / Competition">Academic / Competition</option>
                  <option value="Personal">Personal</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-[var(--text-muted)] mb-1">
                  Guardian Name
                </label>
                <input
                  type="text"
                  value={guardianName}
                  onChange={(e) => setGuardianName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-[var(--text-muted)] mb-1">
                  From Date
                </label>
                <input
                  type="date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-[var(--text-muted)] mb-1">
                  To Date
                </label>
                <input
                  type="date"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)]"
                />
              </div>
            </div>

            <div className="text-xs">
              <label className="block text-[11px] font-bold text-[var(--text-muted)] mb-1">
                Reason for Leave
              </label>
              <textarea
                rows={3}
                required
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Briefly explain the reason for absence..."
                className="w-full px-3.5 py-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] resize-none"
              />
            </div>

            {leaveSavedMsg && (
              <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                <span>{leaveSavedMsg}</span>
              </p>
            )}

            <button
              type="submit"
              className="w-full py-2.5 px-4 rounded-2xl bg-[var(--primary)] text-white text-xs font-black flex items-center justify-center gap-1.5 shadow-sm hover:brightness-110 transition-all"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Submit Leave Request</span>
            </button>
          </form>

          {/* My Leave History */}
          <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-3.5">
            <h3 className="text-sm font-black text-[var(--text-main)]">
              My Leave History ({leaves.length})
            </h3>
            {leaves.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)] py-8 text-center">
                You haven&apos;t submitted any leave applications yet.
              </p>
            ) : (
              <div className="space-y-2.5 text-xs">
                {leaves.map((lv) => (
                  <div
                    key={lv.id}
                    className="p-3.5 rounded-2xl bg-black/[0.025] dark:bg-white/[0.04] border border-[var(--border-subtle)] space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-black text-[var(--text-main)]">
                        {lv.category} ({lv.days}d)
                      </span>
                      <div className="flex items-center gap-1.5">
                        <span className="px-2 py-0.5 rounded-full text-[9.5px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-400/30">
                          {lv.status}
                        </span>
                        <button
                          type="button"
                          onClick={() => onDeleteLeave(lv.id)}
                          className="p-1 text-rose-500 hover:bg-rose-500/10 rounded-lg"
                          title="Cancel Application"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <p className="text-[11px] font-mono text-[var(--text-muted)]">
                      {lv.fromDate} → {lv.toDate} • Guardian: {lv.guardianName}
                    </p>
                    <p className="text-[11px] text-[var(--text-main)]">{lv.reason}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Interactive NCTB 5.00 Target GPA Calculator */
        <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-2xl bg-gradient-to-r from-violet-600/15 via-sky-500/10 to-emerald-500/10 border border-violet-400/30">
            <div>
              <p className="text-[10.5px] font-black uppercase tracking-wider text-violet-600 dark:text-violet-300 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Projected NCTB 5.00 Result</span>
              </p>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                Adjust expected marks below to estimate your target GPA
              </p>
            </div>
            <div className="flex items-center gap-3">
              <div className="text-right">
                <p className="text-2xl font-mono font-black text-[var(--text-main)]">
                  GPA {simSummary.gpa}
                </p>
                <p className="text-[10.5px] font-bold text-emerald-600 dark:text-emerald-400">
                  {simSummary.failed ? '1+ Subject Below Pass' : 'Passed All Subjects'}
                </p>
              </div>
              <span
                className={`w-12 h-12 rounded-2xl flex items-center justify-center text-lg font-black ${
                  simSummary.failed
                    ? 'bg-rose-500 text-white'
                    : 'bg-gradient-to-br from-emerald-500 to-teal-500 text-white'
                }`}
              >
                {simSummary.grade}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {calcSubjects.map((sub) => {
              const val = simMarks[sub.id] ?? 80;
              const g = calculateBangladeshGrade(val, sub.fullMarks);
              return (
                <div
                  key={sub.id}
                  className="p-3.5 rounded-2xl bg-black/[0.025] dark:bg-white/[0.04] border border-[var(--border-subtle)] space-y-2"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-[var(--text-main)]">{sub.name}</span>
                    <span className="font-mono font-black text-[var(--text-main)]">
                      {val}/{sub.fullMarks}{' '}
                      <span
                        className={`ml-1 px-1.5 py-0.5 rounded-md text-[10px] ${
                          g.passed
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                            : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                        }`}
                      >
                        {g.grade}
                      </span>
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={sub.fullMarks}
                    value={val}
                    onChange={(e) =>
                      setSimMarks((prev) => ({ ...prev, [sub.id]: Number(e.target.value) }))
                    }
                    className="w-full accent-violet-500"
                  />
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 9. CAMPUS NOTICES (STRICTLY STUDENT / PARENT / ALL FILTERED)
// ============================================================================
export const ScholarNoticesTab: React.FC<{
  notices: NoticeItem[];
  onMarkRead: (id: string) => void;
}> = ({ notices, onMarkRead }) => {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'unread' | 'pinned'>('all');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return notices.filter((n) => {
      if (filter === 'unread' && n.isRead) return false;
      if (filter === 'pinned' && !n.isPinned) return false;
      if (!q) return true;
      return (
        n.title.toLowerCase().includes(q) ||
        n.content.toLowerCase().includes(q) ||
        (n.category || '').toLowerCase().includes(q)
      );
    });
  }, [notices, search, filter]);

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="glass-panel rounded-3xl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-black text-[var(--text-main)] flex items-center gap-2">
            <Bell className="w-5 h-5 text-sky-500" />
            <span>Campus Notices &amp; Circulars</span>
          </h2>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            Official announcements published for Students &amp; Parents
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(['all', 'unread', 'pinned'] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`px-3 py-1.5 rounded-full text-xs font-bold capitalize border transition-all ${
                filter === f
                  ? 'bg-[var(--primary)] text-white border-transparent'
                  : 'glass-pill text-[var(--text-main)]'
              }`}
            >
              {f}
            </button>
          ))}
          <div className="relative w-48 sm:w-56">
            <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search notices..."
              className="w-full pl-8 pr-3 py-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-xs text-[var(--text-main)]"
            />
          </div>
        </div>
      </div>

      <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-3">
        {filtered.length === 0 ? (
          <p className="text-xs text-[var(--text-muted)] py-8 text-center">
            No matching student or parent notices right now.
          </p>
        ) : (
          filtered.map((n) => (
            <div
              key={n.id}
              onClick={() => onMarkRead(n.id)}
              className={`p-4 rounded-2xl border cursor-pointer transition-colors ${
                !n.isRead
                  ? 'bg-sky-500/[0.08] border-sky-400/40'
                  : 'bg-black/[0.025] dark:bg-white/[0.04] border-[var(--border-subtle)]'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-black text-[var(--text-main)] flex items-center gap-1.5">
                  {n.isPinned && <Pin className="w-3.5 h-3.5 text-amber-500" />}
                  {!n.isRead ? (
                    <AlertCircle className="w-3.5 h-3.5 text-sky-500" />
                  ) : (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                  )}
                  <span>{n.title}</span>
                </p>
                <div className="flex items-center gap-1.5">
                  {n.category && (
                    <span className="px-2 py-0.5 rounded-full text-[9.5px] font-bold bg-sky-500/15 text-sky-700 dark:text-sky-300">
                      {n.category}
                    </span>
                  )}
                  <span className="text-[10px] font-mono text-[var(--text-muted)]">{n.date}</span>
                </div>
              </div>
              <p className="text-[11.5px] text-[var(--text-muted)] mt-2 leading-relaxed">
                {n.content}
              </p>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
