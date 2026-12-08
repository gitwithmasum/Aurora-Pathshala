'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Calendar,
  CalendarCheck,
  Printer,
  ShieldCheck,
  Clock,
  MapPin,
  ChevronLeft,
  ChevronRight,
  Search,
  CheckCircle2,
  Flame,
  FileBadge2,
  Download,
  Copy,
  Check,
  TrendingUp,
  Sparkles,
  StickyNote,
  Target,
  AlertTriangle,
  Send,
  Plus,
  Minus,
  ClipboardCheck,
  Award,
} from 'lucide-react';
import { ExamRecord, SchoolSettings, Student } from '@/types';
import {
  AttendanceStatus,
  ExamRoutineSlot,
  ROUTINE_DAYS,
  RoutineDay,
  WeeklyClassRoutineSlot,
  loadAcademicsBundle,
} from '@/components/academics/academics-store';
import { onCloudModuleSync } from '@/lib/supabase/cloud-sync';
import { downloadWeeklyRoutinePdf, RoutinePdfSlot } from '@/lib/routine-pdf';
import {
  ExecutiveReportCard,
  ExecutiveReportRow,
} from '@/components/academics/ExecutiveReportCard';
import {
  normalizeAdmissionKey,
  ScholarAttendanceSummary,
  ScholarCalendarEvent,
  ScholarExamResultSheet,
  ScholarSubjectItem,
  ScholarUpcomingExam,
} from './scholar-data';

function escHtml(val?: string | number | null): string {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// ============================================================================
// 1. MY SUBJECTS (FILTERS + TOTAL MARKS + CHAPTER PROGRESS + PERSONAL NOTES)
// ============================================================================
interface SubjectPersonalMeta {
  completedChapters: number;
  totalChapters: number;
  targetMarks: number;
  note: string;
}

export const ScholarSubjectsTab: React.FC<{
  scholar: Student;
  subjects: ScholarSubjectItem[];
  schoolCode: string;
  currentSession: string;
}> = ({ scholar, subjects, schoolCode, currentSession }) => {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'All' | 'Compulsory' | 'Optional' | 'Practical'>(
    'All'
  );
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const storageKey = `aurora-scholar-subject-meta-v1::${(schoolCode || 'SCHOOL')
    .trim()
    .toUpperCase()}::${normalizeAdmissionKey(scholar.admissionNo) || 'SELF'}`;

  const [metaMap, setMetaMap] = useState<Record<string, SubjectPersonalMeta>>({});

  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          setMetaMap(parsed as Record<string, SubjectPersonalMeta>);
          return;
        }
      }
      setMetaMap({});
    } catch {
      setMetaMap({});
    }
  }, [storageKey]);

  const updateMeta = (subId: string, fullMarks: number, patch: Partial<SubjectPersonalMeta>) => {
    setMetaMap((prev) => {
      const cur: SubjectPersonalMeta = prev[subId] || {
        completedChapters: 0,
        totalChapters: 10,
        targetMarks: Math.round(fullMarks * 0.85),
        note: '',
      };
      const nextItem: SubjectPersonalMeta = { ...cur, ...patch };
      nextItem.totalChapters = Math.max(1, Math.min(40, nextItem.totalChapters));
      nextItem.completedChapters = Math.max(
        0,
        Math.min(nextItem.totalChapters, nextItem.completedChapters)
      );
      nextItem.targetMarks = Math.max(0, Math.min(fullMarks, nextItem.targetMarks));
      const next = { ...prev, [subId]: nextItem };
      try {
        localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const summary = useMemo(() => {
    const totalFullMarks = subjects.reduce((sum, s) => sum + (s.fullMarks || 0), 0);
    const compulsory = subjects.filter((s) => s.type === 'Compulsory').length;
    const optional = subjects.filter((s) => s.type === 'Optional').length;
    const practical = subjects.filter((s) => s.type === 'Practical').length;
    return { totalFullMarks, compulsory, optional, practical };
  }, [subjects]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return subjects.filter((s) => {
      if (typeFilter !== 'All' && s.type !== typeFilter) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.code.toLowerCase().includes(q) ||
        s.teacherName.toLowerCase().includes(q)
      );
    });
  }, [subjects, search, typeFilter]);

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Header + Summary Stats + Search */}
      <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-black text-[var(--text-main)] flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-sky-500" />
              <span>My Subjects &amp; Study Tracker</span>
            </h2>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              Class {scholar.class} ({scholar.section}) • {subjects.length} Subjects •{' '}
              <strong className="text-[var(--text-main)]">{summary.totalFullMarks} Total Marks</strong>{' '}
              • Session {currentSession}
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

        {/* Category Filter Chips */}
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { key: 'All', count: subjects.length },
              { key: 'Compulsory', count: summary.compulsory },
              { key: 'Optional', count: summary.optional },
              { key: 'Practical', count: summary.practical },
            ] as const
          ).map((chip) => (
            <button
              key={chip.key}
              type="button"
              onClick={() => setTypeFilter(chip.key)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition-all ${
                typeFilter === chip.key
                  ? 'bg-[var(--primary)] text-white border-transparent shadow-sm'
                  : 'glass-pill text-[var(--text-main)]'
              }`}
            >
              {chip.key} ({chip.count})
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="glass-panel rounded-3xl p-10 text-center text-xs text-[var(--text-muted)]">
          No matching subjects found for Class {scholar.class}.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((sub) => {
            const m: SubjectPersonalMeta = metaMap[sub.id] || {
              completedChapters: 0,
              totalChapters: 10,
              targetMarks: Math.round(sub.fullMarks * 0.85),
              note: '',
            };
            const chapterPct = Math.round((m.completedChapters / m.totalChapters) * 100);
            const isOpen = expandedId === sub.id;

            return (
              <div
                key={sub.id}
                className="glass-panel rounded-3xl p-5 flex flex-col justify-between gap-3.5 hover:border-[var(--primary)] transition-colors"
              >
                <div className="space-y-3">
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
                      Teacher:{' '}
                      <span className="font-bold text-[var(--text-main)]">{sub.teacherName}</span>
                    </p>
                  </div>

                  {/* Chapter Progress Bar + +/- Controls */}
                  <div className="p-3 rounded-2xl bg-black/[0.025] dark:bg-white/[0.04] border border-[var(--border-subtle)] space-y-2">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-bold text-[var(--text-muted)]">Chapters Revised</span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            updateMeta(sub.id, sub.fullMarks, {
                              completedChapters: m.completedChapters - 1,
                            })
                          }
                          className="w-5 h-5 rounded-md bg-black/10 dark:bg-white/10 flex items-center justify-center text-[var(--text-main)] hover:bg-[var(--primary)] hover:text-white transition-colors"
                          aria-label="Decrease chapters"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="font-mono font-black text-[var(--text-main)] min-w-[42px] text-center">
                          {m.completedChapters}/{m.totalChapters}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            updateMeta(sub.id, sub.fullMarks, {
                              completedChapters: m.completedChapters + 1,
                            })
                          }
                          className="w-5 h-5 rounded-md bg-black/10 dark:bg-white/10 flex items-center justify-center text-[var(--text-main)] hover:bg-[var(--primary)] hover:text-white transition-colors"
                          aria-label="Increase chapters"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                    <div className="h-1.5 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-sky-500 to-emerald-400 transition-all"
                        style={{ width: `${chapterPct}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Footer Marks + Expand Personal Target & Note */}
                <div className="space-y-2.5">
                  <div className="pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                    <span>
                      Full: <strong className="font-mono text-[var(--text-main)]">{sub.fullMarks}</strong> • Pass:{' '}
                      <strong className="font-mono text-emerald-600 dark:text-emerald-400">
                        {sub.passMarks}
                      </strong>
                    </span>
                    <span className="font-mono font-bold text-amber-600 dark:text-amber-300 flex items-center gap-1">
                      <Target className="w-3 h-3" />
                      {m.targetMarks}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => setExpandedId(isOpen ? null : sub.id)}
                    className="w-full py-1.5 px-3 rounded-xl text-[11px] font-bold bg-black/[0.03] dark:bg-white/[0.05] border border-[var(--border-subtle)] hover:border-[var(--primary)] text-[var(--text-main)] flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <StickyNote className="w-3.5 h-3.5 text-amber-500" />
                    <span>
                      {isOpen
                        ? 'Hide Study Note & Target'
                        : m.note
                        ? 'Edit My Study Note'
                        : 'Add Target & Study Note'}
                    </span>
                  </button>

                  {isOpen && (
                    <div className="p-3 rounded-2xl bg-amber-500/[0.06] border border-amber-400/30 space-y-2.5 text-xs">
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[10px] font-bold text-[var(--text-muted)] mb-0.5">
                            Target Marks
                          </label>
                          <input
                            type="number"
                            min={0}
                            max={sub.fullMarks}
                            value={m.targetMarks}
                            onChange={(e) =>
                              updateMeta(sub.id, sub.fullMarks, {
                                targetMarks: Number(e.target.value),
                              })
                            }
                            className="w-full px-2.5 py-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-xs font-mono text-[var(--text-main)]"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-[var(--text-muted)] mb-0.5">
                            Total Chapters
                          </label>
                          <input
                            type="number"
                            min={1}
                            max={40}
                            value={m.totalChapters}
                            onChange={(e) =>
                              updateMeta(sub.id, sub.fullMarks, {
                                totalChapters: Number(e.target.value),
                              })
                            }
                            className="w-full px-2.5 py-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-xs font-mono text-[var(--text-main)]"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-[var(--text-muted)] mb-0.5">
                          Personal Formula / Important Note
                        </label>
                        <textarea
                          rows={2}
                          value={m.note}
                          onChange={(e) =>
                            updateMeta(sub.id, sub.fullMarks, { note: e.target.value })
                          }
                          placeholder="Key formulas, weak chapters, or exam reminders..."
                          className="w-full px-2.5 py-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-xs text-[var(--text-main)] resize-none"
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 2. ROUTINE & ADMIT CARD (WEEKLY CLASS ROUTINE + EXAM ROUTINE + .ICS + CHECKLIST)
// ============================================================================
const WEEK_DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Saturday'] as const;
const PERIOD_SLOTS = [
  { period: '1st Period', time: '08:30 AM – 09:15 AM' },
  { period: '2nd Period', time: '09:15 AM – 10:00 AM' },
  { period: '3rd Period', time: '10:00 AM – 10:45 AM' },
  { period: 'Tiffin Break', time: '10:45 AM – 11:15 AM', isBreak: true },
  { period: '4th Period', time: '11:15 AM – 12:00 PM' },
  { period: '5th Period', time: '12:00 PM – 12:45 PM' },
  { period: '6th Period', time: '12:45 PM – 01:30 PM' },
];

const EXAM_ESSENTIALS = [
  { id: 'admit', label: 'Printed QR Exam Admit Card' },
  { id: 'smartid', label: 'Student Smart ID Card' },
  { id: 'pens', label: '2+ Black/Blue Ballpoint Pens & Pencil' },
  { id: 'calc', label: 'Approved Calculator & Geometry Box' },
  { id: 'water', label: 'Transparent Water Bottle' },
];

export const ScholarRoutineTab: React.FC<{
  scholar: Student;
  subjects: ScholarSubjectItem[];
  exams: ExamRecord[];
  routinesByExam: Record<string, ExamRoutineSlot[]>;
  weeklyRoutines?: WeeklyClassRoutineSlot[];
  upcomingExams: ScholarUpcomingExam[];
  schoolSettings?: SchoolSettings;
  schoolName: string;
  schoolCode: string;
  currentSession: string;
  onOpenAdmitCard: (exam: ExamRecord | null, slots: ExamRoutineSlot[]) => void;
}> = ({
  scholar,
  subjects,
  exams,
  routinesByExam,
  weeklyRoutines,
  upcomingExams,
  schoolSettings,
  schoolName,
  schoolCode,
  currentSession,
  onOpenAdmitCard,
}) => {
  const [routineMode, setRoutineMode] = useState<'exam' | 'weekly'>('exam');
  const [selectedExamId, setSelectedExamId] = useState<string>(exams[0]?.id || '');
  const [downloadingWeeklyPdf, setDownloadingWeeklyPdf] = useState<boolean>(false);

  const todayName = useMemo(() => {
    const dayIdx = new Date().getDay(); // 0 = Sunday, 6 = Saturday
    if (dayIdx === 6) return 'Saturday';
    return WEEK_DAYS[dayIdx] || 'Sunday';
  }, []);
  const [selectedDay, setSelectedDay] = useState<string>(todayName);
  const [liveWeeklySlots, setLiveWeeklySlots] = useState<WeeklyClassRoutineSlot[]>([]);

  useEffect(() => {
    const syncWeekly = () => {
      const b = loadAcademicsBundle();
      setLiveWeeklySlots(b.weeklyRoutines || []);
    };
    syncWeekly();
    return onCloudModuleSync('academics', syncWeekly);
  }, []);

  const effectiveWeeklySlots =
    weeklyRoutines && weeklyRoutines.length > 0 ? weeklyRoutines : liveWeeklySlots;

  const officialClassSlotsForSelectedDay = useMemo(() => {
    const normClass = (scholar.class || '').trim().toLowerCase();
    return effectiveWeeklySlots
      .filter((slot) => {
        if (slot.day !== selectedDay) return false;
        const sc = slot.className.trim().toLowerCase();
        return (
          sc === normClass ||
          sc === `class ${normClass}` ||
          sc.startsWith(`class ${normClass} `) ||
          sc.startsWith(`class ${normClass}(`) ||
          sc.startsWith(`${normClass} `) ||
          sc.startsWith(`${normClass}(`)
        );
      })
      .sort((a, b) => a.periodLabel.localeCompare(b.periodLabel, undefined, { numeric: true }));
  }, [effectiveWeeklySlots, scholar.class, selectedDay]);

  const checklistKey = `aurora-scholar-exam-checklist::${(schoolCode || 'SCHOOL')
    .trim()
    .toUpperCase()}::${normalizeAdmissionKey(scholar.admissionNo) || 'SELF'}`;
  const [checkedEssentials, setCheckedEssentials] = useState<string[]>([]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(checklistKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setCheckedEssentials(parsed as string[]);
      }
    } catch {
      // ignore
    }
  }, [checklistKey]);

  const toggleEssential = (id: string) => {
    setCheckedEssentials((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try {
        localStorage.setItem(checklistKey, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const activeExam = useMemo(
    () => exams.find((e) => e.id === selectedExamId) || exams[0] || null,
    [exams, selectedExamId]
  );
  const activeSlots = activeExam ? routinesByExam[activeExam.id] || [] : [];

  // Deterministic Sun-Thu Weekly Class Timetable derived strictly from THIS student's own subjects
  const weeklySchedule = useMemo(() => {
    const pool = subjects.length > 0 ? subjects : [];
    const schedule: Record<string, { period: string; time: string; isBreak?: boolean; subject?: ScholarSubjectItem }[]> = {};
    WEEK_DAYS.forEach((day, dIdx) => {
      let pCount = 0;
      schedule[day] = PERIOD_SLOTS.map((slot) => {
        if (slot.isBreak) return { ...slot };
        const sub = pool.length > 0 ? pool[(dIdx * 2 + pCount) % pool.length] : undefined;
        pCount++;
        return { ...slot, subject: sub };
      });
    });
    return schedule;
  }, [subjects]);

  // Download RFC-5545 .ics calendar file for mobile/Google/Apple calendar reminders
  const handleDownloadIcs = () => {
    if (activeSlots.length === 0) return;
    const lines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      `PRODID:-//${schoolName}//Exam Schedule//EN`,
    ];
    activeSlots.forEach((slot) => {
      const cleanDate = (slot.date || '').replace(/[^0-9]/g, '');
      if (cleanDate.length !== 8) return;
      lines.push(
        'BEGIN:VEVENT',
        `UID:${slot.id}@school-schedule`,
        `DTSTART;VALUE=DATE:${cleanDate}`,
        `DTEND;VALUE=DATE:${cleanDate}`,
        `SUMMARY:${slot.subjectName} (${activeExam?.name || 'Exam'})`,
        `LOCATION:Room ${slot.room}${slot.building ? `, ${slot.building}` : ''}`,
        `DESCRIPTION:Time: ${slot.timeSlot} | Code: ${slot.subjectCode} | Full Marks: ${slot.fullMarks}`,
        'END:VEVENT'
      );
    });
    lines.push('END:VCALENDAR');
    const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(activeExam?.name || 'exam_routine').replace(/[^a-zA-Z0-9]+/g, '_')}.ics`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Clean Zero-URL Print Exam Routine
  const handlePrintRoutine = () => {
    if (typeof window === 'undefined') return;
    const rowsHtml =
      activeSlots.length === 0
        ? `<tr><td colspan="5" style="padding:18px;text-align:center;color:#64748b;">No exam schedule slots published yet.</td></tr>`
        : activeSlots
            .map(
              (s, i) => `
          <tr style="background:${i % 2 === 1 ? '#f8fafc' : '#ffffff'};border-top:1px solid #e2e8f0;">
            <td style="padding:9px 12px;font-family:ui-monospace,monospace;font-weight:700;">${escHtml(s.date)}</td>
            <td style="padding:9px 12px;font-weight:800;">${escHtml(s.subjectName)} (${escHtml(s.subjectCode)})</td>
            <td style="padding:9px 12px;">${escHtml(s.timeSlot)}</td>
            <td style="padding:9px 12px;">Room ${escHtml(s.room)}${s.building ? ` (${escHtml(s.building)})` : ''}</td>
            <td style="padding:9px 12px;text-align:right;font-family:ui-monospace,monospace;font-weight:800;">${escHtml(s.fullMarks)}</td>
          </tr>`
            )
            .join('');

    const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${escHtml(schoolName)} — Exam Routine</title>
  <style>
    @page { size: A4 portrait; margin: 0; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    body { margin: 0; padding: 15mm 14mm; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #0f172a; }
  </style>
</head>
<body>
  <div style="max-width:740px;margin:0 auto;border:1.5px solid #cbd5e1;border-radius:18px;overflow:hidden;">
    <div style="background:#063D3A;color:#fff;padding:18px 22px;border-bottom:4px solid #f59e0b;">
      <h1 style="margin:0;font-size:20px;font-weight:900;text-transform:uppercase;">${escHtml(schoolName)}</h1>
      <p style="margin:4px 0 0;font-size:12px;color:#fcd34d;font-weight:700;">${escHtml(
        activeExam?.name || 'Examination Routine'
      )} • Class ${escHtml(scholar.class)} (${escHtml(scholar.section)}) • Session ${escHtml(
      currentSession
    )}</p>
    </div>
    <div style="padding:18px 22px;">
      <table style="width:100%;border-collapse:collapse;font-size:12px;border:1px solid #cbd5e1;">
        <thead>
          <tr style="background:#063D3A;color:#fff;">
            <th style="padding:9px 12px;text-align:left;">Date</th>
            <th style="padding:9px 12px;text-align:left;">Subject</th>
            <th style="padding:9px 12px;text-align:left;">Time</th>
            <th style="padding:9px 12px;text-align:left;">Room</th>
            <th style="padding:9px 12px;text-align:right;">Marks</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
    </div>
  </div>
  <script>window.onload=function(){setTimeout(function(){window.print();},250);};</script>
</body>
</html>`;
    const popup = window.open('', '_blank', 'width=840,height=900');
    if (popup) {
      popup.document.open();
      popup.document.write(html);
      popup.document.close();
    }
  };

  const handleDownloadWeeklyRoutinePdf = async () => {
    setDownloadingWeeklyPdf(true);
    try {
      const normClass = (scholar.class || '').trim().toLowerCase();
      const matchesOwnClass = (cls: string) => {
        const sc = cls.trim().toLowerCase();
        return (
          sc === normClass ||
          sc === `class ${normClass}` ||
          sc.startsWith(`class ${normClass} `) ||
          sc.startsWith(`class ${normClass}(`) ||
          sc.startsWith(`${normClass} `) ||
          sc.startsWith(`${normClass}(`)
        );
      };

      const pdfSlots: RoutinePdfSlot[] = [];
      for (const day of ROUTINE_DAYS) {
        const officialForDay = effectiveWeeklySlots
          .filter((s) => s.day === day && matchesOwnClass(s.className))
          .sort((a, b) => a.periodLabel.localeCompare(b.periodLabel, undefined, { numeric: true }));

        if (officialForDay.length > 0) {
          officialForDay.forEach((s) => {
            pdfSlots.push({
              day,
              periodLabel: s.periodLabel,
              timeRange: `${s.startTime} - ${s.endTime}`,
              subject: s.subject,
              teacherName: s.teacherName,
              room: s.room || '—',
            });
          });
        } else if (day !== 'Saturday') {
          const fallbackForDay = (weeklySchedule[day] || []).filter((x) => !x.isBreak);
          fallbackForDay.forEach((slot) => {
            pdfSlots.push({
              day: day as RoutineDay,
              periodLabel: slot.period,
              timeRange: slot.time,
              subject: slot.subject ? slot.subject.name : 'General Study / Homeroom',
              teacherName: slot.subject ? slot.subject.teacherName : 'Class Teacher',
              room: `Class ${scholar.class} (${scholar.section})`,
            });
          });
        }
      }

      await downloadWeeklyRoutinePdf({
        mode: 'student',
        title: `CLASS ${scholar.class} (${scholar.section}) WEEKLY ROUTINE`,
        subtitle: `${scholar.name} (${scholar.admissionNo})`,
        schoolSettings: schoolSettings || { schoolName },
        schoolNameOverride: schoolName,
        currentSession,
        slots: pdfSlots,
        fileName: `Class-${scholar.class}-Weekly-Routine-${currentSession}`,
      });
    } finally {
      setDownloadingWeeklyPdf(false);
    }
  };

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Header + Mode Switcher + Actions */}
      <div className="glass-panel rounded-3xl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-black text-[var(--text-main)] flex items-center gap-2">
            <Calendar className="w-5 h-5 text-indigo-500" />
            <span>Class &amp; Exam Routine + Admit Card</span>
          </h2>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            Class {scholar.class} ({scholar.section}) • {scholar.shift || 'Morning'} Shift
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="glass-pill p-1 rounded-2xl flex items-center gap-1">
            <button
              type="button"
              onClick={() => setRoutineMode('exam')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                routineMode === 'exam'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-[var(--text-muted)]'
              }`}
            >
              Exam Routine
            </button>
            <button
              type="button"
              onClick={() => setRoutineMode('weekly')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                routineMode === 'weekly'
                  ? 'bg-sky-600 text-white shadow-sm'
                  : 'text-[var(--text-muted)]'
              }`}
            >
              Weekly Class Routine
            </button>
          </div>

          <button
            type="button"
            onClick={() => onOpenAdmitCard(activeExam, activeSlots)}
            className="px-4 py-2 rounded-full bg-gradient-to-r from-emerald-600 to-teal-500 hover:brightness-110 text-white text-xs font-black flex items-center gap-1.5 shadow-md transition-all"
          >
            <FileBadge2 className="w-4 h-4" />
            <span>QR Admit Card</span>
          </button>
        </div>
      </div>

      {routineMode === 'weekly' ? (
        /* WEEKLY CLASS ROUTINE (SUN - THU, TODAY AUTO-HIGHLIGHTED) */
        <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-black text-[var(--text-main)]">
                Weekly Class Timetable (Sun – Sat)
              </h3>
              <p className="text-[11px] text-[var(--text-muted)]">
                Live synced with school office • Download full week as A4 PDF
              </p>
            </div>
            <button
              type="button"
              onClick={() => void handleDownloadWeeklyRoutinePdf()}
              disabled={downloadingWeeklyPdf}
              className="px-3.5 py-1.5 rounded-full bg-gradient-to-r from-emerald-600 to-teal-500 hover:brightness-110 text-white text-xs font-black shadow-sm flex items-center gap-1.5 disabled:opacity-50 transition-all"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{downloadingWeeklyPdf ? 'Generating PDF...' : 'Download Routine PDF'}</span>
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5">
              {WEEK_DAYS.map((day) => {
                const isToday = day === todayName;
                const isSelected = day === selectedDay;
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => setSelectedDay(day)}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-all ${
                      isSelected
                        ? 'bg-[var(--primary)] text-white border-transparent shadow-sm'
                        : isToday
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-400/40'
                        : 'glass-pill text-[var(--text-main)]'
                    }`}
                  >
                    {day.slice(0, 3)}
                    {isToday ? ' • Today' : ''}
                  </button>
                );
              })}
          </div>

          <div className="space-y-2.5">
            {officialClassSlotsForSelectedDay.length > 0 ? (
              officialClassSlotsForSelectedDay.map((slot) => (
                <div
                  key={slot.id}
                  className="p-3.5 rounded-2xl bg-black/[0.025] dark:bg-white/[0.04] border border-emerald-400/30 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3">
                    <span className="px-3 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-400/35 text-[11px] font-mono font-black text-emerald-700 dark:text-emerald-300 min-w-[92px] text-center">
                      {slot.periodLabel}
                    </span>
                    <div>
                      <p className="text-xs font-black text-[var(--text-main)] flex flex-wrap items-center gap-1.5">
                        <span>{slot.subject}</span>
                        <span className="px-2 py-0.5 rounded-full text-[9.5px] font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                          Official Schedule
                        </span>
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)]">
                        Instructor: {slot.teacherName}
                        {slot.room ? ` • ${slot.room}` : ''}
                      </p>
                    </div>
                  </div>
                  <span className="text-[11px] font-mono font-bold text-[var(--text-muted)] flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-emerald-500" />
                    {slot.startTime} – {slot.endTime}
                  </span>
                </div>
              ))
            ) : (
              (weeklySchedule[selectedDay] || []).map((slot) =>
                slot.isBreak ? (
                  <div
                    key={slot.period}
                    className="py-2.5 px-4 rounded-2xl bg-amber-500/10 border border-amber-400/30 text-center text-xs font-black text-amber-700 dark:text-amber-300"
                  >
                    ☕ {slot.period} • {slot.time}
                  </div>
                ) : (
                  <div
                    key={slot.period}
                    className="p-3.5 rounded-2xl bg-black/[0.025] dark:bg-white/[0.04] border border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3">
                      <span className="px-3 py-1.5 rounded-xl bg-sky-500/15 border border-sky-400/30 text-[11px] font-mono font-black text-sky-700 dark:text-sky-300 min-w-[92px] text-center">
                        {slot.period}
                      </span>
                      <div>
                        <p className="text-xs font-black text-[var(--text-main)]">
                          {slot.subject ? slot.subject.name : 'General Study / Homeroom'}
                          {slot.subject && (
                            <span className="font-mono text-[10.5px] text-[var(--text-muted)] ml-1.5">
                              ({slot.subject.code})
                            </span>
                          )}
                        </p>
                        <p className="text-[11px] text-[var(--text-muted)]">
                          {slot.subject ? `Instructor: ${slot.subject.teacherName}` : 'Class Activity'}
                        </p>
                      </div>
                    </div>
                    <span className="text-[11px] font-mono font-bold text-[var(--text-muted)] flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-sky-500" />
                      {slot.time}
                    </span>
                  </div>
                )
              )
            )}
          </div>
        </div>
      ) : (
        /* EXAM ROUTINE + .ICS EXPORT + PRINT + CHECKLIST */
        <div className="space-y-5">
          {exams.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                {exams.map((ex) => (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() => setSelectedExamId(ex.id)}
                    className={`px-4 py-2 rounded-full text-xs font-bold transition-all border ${
                      activeExam?.id === ex.id
                        ? 'bg-[var(--primary)] text-white border-transparent shadow-sm'
                        : 'glass-panel text-[var(--text-main)] hover:border-[var(--primary)]'
                    }`}
                  >
                    {ex.name} ({ex.status})
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {activeSlots.length > 0 && (
                  <button
                    type="button"
                    onClick={handleDownloadIcs}
                    className="px-3.5 py-1.5 rounded-full glass-pill text-xs font-bold text-[var(--text-main)] hover:border-[var(--primary)] flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5 text-sky-500" />
                    <span>Add to Calendar (.ics)</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={handlePrintRoutine}
                  className="px-3.5 py-1.5 rounded-full glass-pill text-xs font-bold text-[var(--text-main)] hover:border-[var(--primary)] flex items-center gap-1.5"
                >
                  <Printer className="w-3.5 h-3.5 text-emerald-500" />
                  <span>Print Routine</span>
                </button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-[1.55fr_1fr] gap-5">
            {/* Exam Timetable */}
            <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-black text-[var(--text-main)]">
                  {activeExam ? `${activeExam.name} Timetable` : 'Scheduled Papers'}
                </h3>
                <span className="text-[11px] font-mono text-[var(--text-muted)]">
                  {activeSlots.length} paper(s)
                </span>
              </div>

              {activeSlots.length === 0 ? (
                <div className="py-10 text-center space-y-2">
                  <Calendar className="w-8 h-8 text-[var(--text-muted)] mx-auto opacity-50" />
                  <p className="text-xs text-[var(--text-muted)]">
                    No exam timetable slots published for this exam yet. You can still preview your
                    QR Admit Card above.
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
                          </div>
                        </div>
                      </div>

                      <span className="px-2.5 py-1 rounded-full text-[10px] font-mono font-black bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-400/30 self-end sm:self-center">
                        {slot.fullMarks} Marks
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Right: Exam Day Essentials Checklist + Upcoming Countdown */}
            <div className="space-y-5">
              <div className="glass-panel rounded-3xl p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-black text-[var(--text-main)] flex items-center gap-2">
                    <ClipboardCheck className="w-4 h-4 text-emerald-500" />
                    <span>Exam Day Checklist</span>
                  </h3>
                  <span className="text-[10.5px] font-mono font-bold text-emerald-600 dark:text-emerald-400">
                    {checkedEssentials.length}/{EXAM_ESSENTIALS.length} ready
                  </span>
                </div>

                <div className="space-y-2">
                  {EXAM_ESSENTIALS.map((item) => {
                    const checked = checkedEssentials.includes(item.id);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => toggleEssential(item.id)}
                        className={`w-full p-2.5 rounded-2xl border text-left text-xs flex items-center gap-2.5 transition-colors ${
                          checked
                            ? 'bg-emerald-500/10 border-emerald-400/40 text-emerald-700 dark:text-emerald-300'
                            : 'bg-black/[0.02] dark:bg-white/[0.03] border-[var(--border-subtle)] text-[var(--text-main)]'
                        }`}
                      >
                        <span
                          className={`w-5 h-5 rounded-lg border flex items-center justify-center flex-shrink-0 ${
                            checked
                              ? 'bg-emerald-500 border-emerald-500 text-white'
                              : 'border-[var(--border-subtle)] bg-[var(--bg-card)]'
                          }`}
                        >
                          {checked && <CheckCircle2 className="w-3.5 h-3.5" />}
                        </span>
                        <span className={`font-bold ${checked ? 'line-through opacity-80' : ''}`}>
                          {item.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {upcomingExams.length > 0 && (
                <div className="glass-panel rounded-3xl p-5 space-y-2.5">
                  <h3 className="text-xs font-black uppercase tracking-wider text-[var(--text-muted)]">
                    Upcoming Countdown
                  </h3>
                  {upcomingExams.slice(0, 3).map((up) => (
                    <div
                      key={`${up.examId}-${up.subjectCode}-${up.date}`}
                      className="p-3 rounded-2xl bg-amber-500/10 border border-amber-400/30 flex items-center justify-between gap-2"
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
                        {up.daysUntil === 0 ? 'TODAY' : `${up.daysUntil}d`}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 3. ATTENDANCE & CALENDAR (80% SAFE-ZONE + DAY INSPECTOR + CLEAN PRINT + LEAVE)
// ============================================================================
export const ScholarAttendanceTab: React.FC<{
  scholar: Student;
  attendance: ScholarAttendanceSummary;
  calendarEvents: ScholarCalendarEvent[];
  schoolName: string;
  currentSession: string;
  onApplyLeave: () => void;
}> = ({ scholar, attendance, calendarEvents, schoolName, currentSession, onApplyLeave }) => {
  const [cursorDate, setCursorDate] = useState<Date>(() => {
    if (attendance.dailyEntries.length > 0) {
      const latest = new Date(`${attendance.dailyEntries[0].date}T00:00:00`);
      if (!Number.isNaN(latest.getTime()))
        return new Date(latest.getFullYear(), latest.getMonth(), 1);
    }
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  const [selectedIso, setSelectedIso] = useState<string>(
    attendance.dailyEntries[0]?.date || new Date().toISOString().slice(0, 10)
  );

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

  // 80% Exam Eligibility Safe-Zone Math
  const safeZone = useMemo(() => {
    const target = 0.8;
    const total = attendance.totalTrackedDays;
    const attended = attendance.presentCount + attendance.lateCount + attendance.excusedCount;
    if (total === 0) {
      return {
        state: 'pending' as const,
        message: 'Daily attendance tracking will calculate your 80% exam eligibility safe-zone automatically.',
      };
    }
    const pct = attended / total;
    if (pct >= target) {
      const canMiss = Math.max(0, Math.floor(attended / target - total));
      return {
        state: 'safe' as const,
        message:
          canMiss > 0
            ? `Safe Zone (${attendance.averagePercent}%)! You have a buffer of ${canMiss} day(s) while staying ≥80% eligible for exams.`
            : `Exactly on the 80% threshold (${attendance.averagePercent}%). Keep attending regularly to build a safe cushion.`,
      };
    }
    const needConsecutive = Math.max(1, Math.ceil((target * total - attended) / (1 - target)));
    return {
      state: 'warning' as const,
      message: `Currently at ${attendance.averagePercent}% (below 80%). Attend the next ${needConsecutive} consecutive class day(s) to re-enter the exam eligibility safe-zone.`,
    };
  }, [attendance]);

  const handlePrintAttendanceSummary = () => {
    if (typeof window === 'undefined') return;
    const monthRowsHtml =
      attendance.monthlyBreakdown.length === 0
        ? `<tr><td colspan="2" style="padding:14px;text-align:center;color:#64748b;">No monthly records yet.</td></tr>`
        : attendance.monthlyBreakdown
            .map(
              (m, i) => `
          <tr style="background:${i % 2 === 1 ? '#f8fafc' : '#ffffff'};border-top:1px solid #e2e8f0;">
            <td style="padding:9px 14px;font-weight:700;">${escHtml(m.month)}</td>
            <td style="padding:9px 14px;text-align:right;font-family:ui-monospace,monospace;font-weight:900;color:#047857;">${escHtml(m.percentage)}%</td>
          </tr>`
            )
            .join('');

    const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${escHtml(schoolName)} — Attendance Summary</title>
  <style>
    @page { size: A4 portrait; margin: 0; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    body { margin: 0; padding: 15mm 14mm; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #0f172a; }
  </style>
</head>
<body>
  <div style="max-width:700px;margin:0 auto;border:1.5px solid #cbd5e1;border-radius:18px;overflow:hidden;">
    <div style="background:#063D3A;color:#fff;padding:18px 22px;border-bottom:4px solid #f59e0b;">
      <h1 style="margin:0;font-size:20px;font-weight:900;text-transform:uppercase;">${escHtml(schoolName)}</h1>
      <p style="margin:4px 0 0;font-size:12px;color:#fcd34d;font-weight:700;">Official Student Attendance Summary • Session ${escHtml(
        currentSession
      )}</p>
    </div>
    <div style="padding:20px 22px;">
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;font-size:12px;background:#f8fafc;padding:14px;border-radius:12px;border:1px solid #e2e8f0;margin-bottom:16px;">
        <div><strong>Student:</strong> ${escHtml(scholar.name)}</div>
        <div><strong>Student ID:</strong> ${escHtml(scholar.admissionNo)}</div>
        <div><strong>Class:</strong> ${escHtml(scholar.class)} (${escHtml(scholar.section)})</div>
        <div><strong>Overall Rate:</strong> ${attendance.hasRecords ? `${attendance.averagePercent}%` : '—'}</div>
      </div>
      <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px;text-align:center;margin-bottom:18px;">
        <div style="padding:10px;border-radius:10px;background:#ecfdf5;border:1px solid #a7f3d0;"><div style="font-size:18px;font-weight:900;color:#047857;">${attendance.presentCount}</div><div style="font-size:10px;font-weight:700;">Present</div></div>
        <div style="padding:10px;border-radius:10px;background:#fff1f2;border:1px solid #fecdd3;"><div style="font-size:18px;font-weight:900;color:#be123c;">${attendance.absentCount}</div><div style="font-size:10px;font-weight:700;">Absent</div></div>
        <div style="padding:10px;border-radius:10px;background:#fffbeb;border:1px solid #fde68a;"><div style="font-size:18px;font-weight:900;color:#b45309;">${attendance.lateCount}</div><div style="font-size:10px;font-weight:700;">Late</div></div>
        <div style="padding:10px;border-radius:10px;background:#f0f9ff;border:1px solid #bae6fd;"><div style="font-size:18px;font-weight:900;color:#0369a1;">${attendance.excusedCount}</div><div style="font-size:10px;font-weight:700;">Excused</div></div>
      </div>
      <table style="width:100%;border-collapse:collapse;font-size:12px;border:1px solid #cbd5e1;">
        <thead><tr style="background:#063D3A;color:#fff;"><th style="padding:9px 14px;text-align:left;">Month</th><th style="padding:9px 14px;text-align:right;">Attendance %</th></tr></thead>
        <tbody>${monthRowsHtml}</tbody>
      </table>
    </div>
  </div>
  <script>window.onload=function(){setTimeout(function(){window.print();},250);};</script>
</body>
</html>`;
    const popup = window.open('', '_blank', 'width=820,height=900');
    if (popup) {
      popup.document.open();
      popup.document.write(html);
      popup.document.close();
    }
  };

  const statusPillStyle = (status?: AttendanceStatus, isSelected = false) => {
    const ring = isSelected ? 'ring-2 ring-[var(--primary)] ring-offset-1' : '';
    if (status === 'Present')
      return `bg-emerald-500/20 border-emerald-500/50 text-emerald-700 dark:text-emerald-300 font-black ${ring}`;
    if (status === 'Absent')
      return `bg-rose-500/20 border-rose-500/50 text-rose-700 dark:text-rose-300 font-black ${ring}`;
    if (status === 'Late')
      return `bg-amber-500/20 border-amber-500/50 text-amber-700 dark:text-amber-300 font-black ${ring}`;
    if (status === 'Excused')
      return `bg-sky-500/20 border-sky-500/50 text-sky-700 dark:text-sky-300 font-black ${ring}`;
    return `bg-black/[0.02] dark:bg-white/[0.03] border-[var(--border-subtle)] text-[var(--text-main)] ${ring}`;
  };

  const selectedDayStatus = attendance.dailyMap[selectedIso];
  const selectedDayEvents = eventsByDate.get(selectedIso) || [];

  return (
    <div className="space-y-5 animate-fade-in">
      {/* 80% Exam Eligibility Safe-Zone Banner + Print & Leave Shortcuts */}
      <div
        className={`glass-panel rounded-3xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3 border ${
          safeZone.state === 'safe'
            ? 'border-emerald-400/40 bg-emerald-500/[0.06]'
            : safeZone.state === 'warning'
            ? 'border-rose-400/45 bg-rose-500/[0.07]'
            : ''
        }`}
      >
        <div className="flex items-start gap-3 text-xs">
          {safeZone.state === 'warning' ? (
            <AlertTriangle className="w-5 h-5 text-rose-500 flex-shrink-0 mt-0.5" />
          ) : (
            <ShieldCheck className="w-5 h-5 text-emerald-500 flex-shrink-0 mt-0.5" />
          )}
          <div>
            <p className="font-black text-[var(--text-main)]">
              80% Exam Eligibility Safe-Zone Indicator
            </p>
            <p className="text-[11.5px] text-[var(--text-muted)] mt-0.5">{safeZone.message}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
          <button
            type="button"
            onClick={handlePrintAttendanceSummary}
            className="px-3.5 py-2 rounded-full glass-pill text-xs font-bold text-[var(--text-main)] hover:border-[var(--primary)] flex items-center gap-1.5"
          >
            <Printer className="w-3.5 h-3.5 text-emerald-500" />
            <span>Print Summary</span>
          </button>
          <button
            type="button"
            onClick={onApplyLeave}
            className="px-3.5 py-2 rounded-full bg-[var(--primary)] text-white text-xs font-black flex items-center gap-1.5 shadow-sm hover:brightness-110 transition-all"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Apply for Leave</span>
          </button>
        </div>
      </div>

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

      {/* Calendar Heatmap + Day Inspector + Academic Events */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.4fr_1fr] gap-5">
        <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-black text-[var(--text-main)] flex items-center gap-2">
                <CalendarCheck className="w-4 h-4 text-emerald-500" />
                <span>Interactive Daily Attendance Calendar</span>
              </h3>
              <p className="text-[11px] text-[var(--text-muted)]">
                Tap any date to inspect attendance status &amp; campus events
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
              const iso = `${year}-${String(monthIdx + 1).padStart(2, '0')}-${String(
                dayNum
              ).padStart(2, '0')}`;
              const status = attendance.dailyMap[iso];
              const dayEvents = eventsByDate.get(iso) || [];
              const isSelected = selectedIso === iso;
              return (
                <button
                  key={iso}
                  type="button"
                  onClick={() => setSelectedIso(iso)}
                  className={`h-11 rounded-xl border p-1 flex flex-col items-center justify-center relative text-xs transition-all hover:scale-[1.03] ${statusPillStyle(
                    status,
                    isSelected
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
                </button>
              );
            })}
          </div>

          {/* Interactive Selected Day Inspector */}
          <div className="p-3.5 rounded-2xl bg-black/[0.03] dark:bg-white/[0.04] border border-[var(--border-subtle)] space-y-2 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono font-black text-[var(--text-main)]">
                Selected Date: {selectedIso}
              </span>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[10px] font-black ${
                  selectedDayStatus === 'Present'
                    ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                    : selectedDayStatus === 'Absent'
                    ? 'bg-rose-500/20 text-rose-700 dark:text-rose-300'
                    : selectedDayStatus === 'Late'
                    ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300'
                    : selectedDayStatus === 'Excused'
                    ? 'bg-sky-500/20 text-sky-700 dark:text-sky-300'
                    : 'bg-slate-500/15 text-[var(--text-muted)]'
                }`}
              >
                {selectedDayStatus ? `Status: ${selectedDayStatus}` : 'No Attendance Marked'}
              </span>
            </div>
            {selectedDayEvents.length > 0 ? (
              <div className="space-y-1">
                {selectedDayEvents.map((ev) => (
                  <p key={ev.id} className="text-[11px] text-[var(--text-main)]">
                    • <strong>{ev.title}</strong> —{' '}
                    <span className="text-[var(--text-muted)]">{ev.subtitle}</span>
                  </p>
                ))}
              </div>
            ) : (
              <p className="text-[11px] text-[var(--text-muted)]">
                No exams or special notices scheduled on this date.
              </p>
            )}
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
// 4. RESULTS & MARKSHEET (EXECUTIVE REPORT CARD + EXAM COMPARISON + NEXT-GRADE GAP)
// ============================================================================
function getNextGradeGap(
  obtained: number,
  fullMarks: number
): { nextGrade: string; marksNeeded: number } | null {
  const thresholds = [
    { pct: 33, grade: 'D' },
    { pct: 40, grade: 'C' },
    { pct: 50, grade: 'B' },
    { pct: 60, grade: 'A-' },
    { pct: 70, grade: 'A' },
    { pct: 80, grade: 'A+' },
  ];
  const curPct = fullMarks > 0 ? (obtained / fullMarks) * 100 : 0;
  for (const t of thresholds) {
    if (curPct < t.pct) {
      const targetMarks = Math.ceil((t.pct / 100) * fullMarks);
      return { nextGrade: t.grade, marksNeeded: Math.max(1, targetMarks - obtained) };
    }
  }
  return null; // Already A+
}

export const ScholarResultsTab: React.FC<{
  scholar: Student;
  resultSheets: ScholarExamResultSheet[];
  subjects: ScholarSubjectItem[];
  exams: ExamRecord[];
  attendance: ScholarAttendanceSummary;
  schoolSettings: SchoolSettings;
  schoolCode: string;
  schoolName: string;
  currentSession: string;
}> = ({
  scholar,
  resultSheets,
  subjects,
  exams,
  attendance,
  schoolSettings,
  schoolCode,
  schoolName,
  currentSession,
}) => {
  const [selectedExamId, setSelectedExamId] = useState<string>(
    resultSheets[0]?.examId || exams[0]?.id || 'default'
  );
  const [copiedSummary, setCopiedSummary] = useState(false);

  const examOptions = useMemo(() => {
    const map = new Map<string, string>();
    resultSheets.forEach((sh) => map.set(sh.examId, sh.examName));
    exams.forEach((ex) => {
      if (!map.has(ex.id)) map.set(ex.id, ex.name);
    });
    if (map.size === 0) {
      map.set('default', `Session ${currentSession} Examination`);
    }
    return Array.from(map.entries()).map(([id, label]) => ({ id, label }));
  }, [resultSheets, exams, currentSession]);

  const activeSheet = useMemo(
    () => resultSheets.find((s) => s.examId === selectedExamId) || null,
    [resultSheets, selectedExamId]
  );

  const activeExamLabel = useMemo(() => {
    const opt = examOptions.find((o) => o.id === selectedExamId) || examOptions[0];
    return opt?.label || `Session ${currentSession} Examination`;
  }, [examOptions, selectedExamId, currentSession]);

  const reportRows: ExecutiveReportRow[] = useMemo(() => {
    if (activeSheet) {
      return activeSheet.rows.map((r) => ({
        id: r.subjectId,
        code: r.code,
        name: r.name,
        fullMarks: r.fullMarks,
        passMarks: r.passMarks,
        obtainedMarks: r.obtainedMarks,
        gpa: r.gpa,
        grade: r.grade,
        passed: r.passed,
      }));
    }
    return subjects.map((sub) => ({
      id: sub.id,
      code: sub.code,
      name: sub.name,
      fullMarks: sub.fullMarks,
      passMarks: sub.passMarks,
      obtainedMarks: null,
      gpa: null,
      grade: '—',
      passed: null,
    }));
  }, [activeSheet, subjects]);

  // "Next Grade" Smart Gap Insights
  const nextGradeInsights = useMemo(() => {
    if (!activeSheet) return { aPlusCount: 0, opportunities: [] as { name: string; obtained: number; full: number; grade: string; nextGrade: string; needed: number }[] };
    let aPlusCount = 0;
    const opportunities: { name: string; obtained: number; full: number; grade: string; nextGrade: string; needed: number }[] = [];
    activeSheet.rows.forEach((r) => {
      const gap = getNextGradeGap(r.obtainedMarks, r.fullMarks);
      if (!gap) {
        aPlusCount++;
      } else {
        opportunities.push({
          name: r.name,
          obtained: r.obtainedMarks,
          full: r.fullMarks,
          grade: r.grade,
          nextGrade: gap.nextGrade,
          needed: gap.marksNeeded,
        });
      }
    });
    opportunities.sort((a, b) => a.needed - b.needed);
    return { aPlusCount, opportunities };
  }, [activeSheet]);

  // Multi-exam GPA delta
  const examDelta = useMemo(() => {
    if (resultSheets.length < 2) return null;
    const latest = Number(resultSheets[0].gpa);
    const prev = Number(resultSheets[1].gpa);
    const diff = Number((latest - prev).toFixed(2));
    return { latestName: resultSheets[0].examName, prevName: resultSheets[1].examName, diff };
  }, [resultSheets]);

  const handleCopySummary = async () => {
    const lines = [
      `${schoolName} — Academic Result Summary`,
      `Student: ${scholar.name} (${scholar.admissionNo}) | Class ${scholar.class} (${scholar.section}) | Roll #${scholar.roll}`,
      `Exam: ${activeSheet ? activeSheet.examName : activeExamLabel} | Session ${currentSession}`,
    ];
    if (activeSheet) {
      lines.push(
        `Total: ${activeSheet.totalObtained}/${activeSheet.totalFull} (${activeSheet.percentage}%) | GPA: ${activeSheet.gpa}/5.00 (${activeSheet.grade})`,
        '',
        ...activeSheet.rows.map(
          (r) => `• ${r.name}: ${r.obtainedMarks}/${r.fullMarks} (${r.grade})`
        )
      );
    } else {
      lines.push('Status: Awaiting published grades.');
    }
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopiedSummary(true);
      setTimeout(() => setCopiedSummary(false), 2500);
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Executive Double-Bordered 6-Theme Report Card + Copy Summary Action */}
      <ExecutiveReportCard
        schoolSettings={schoolSettings}
        schoolCode={schoolCode}
        schoolName={schoolName}
        currentSession={currentSession}
        examTitle={activeSheet ? activeSheet.examName : activeExamLabel}
        student={scholar}
        rows={reportRows}
        hasPublishedMarks={Boolean(activeSheet)}
        totalObtained={activeSheet?.totalObtained ?? 0}
        totalFull={activeSheet?.totalFull ?? 0}
        percentage={activeSheet?.percentage ?? 0}
        gpaText={activeSheet?.gpa ?? '0.00'}
        overallGrade={activeSheet?.grade ?? '—'}
        passed={activeSheet?.passed ?? false}
        attendance={{
          totalDays: attendance.totalTrackedDays,
          presentDays: attendance.presentCount,
          absentDays: attendance.absentCount,
          percentage: attendance.averagePercent,
        }}
        examOptions={examOptions}
        selectedExamId={selectedExamId}
        onSelectExam={setSelectedExamId}
        extraToolbarActions={
          <button
            type="button"
            onClick={() => void handleCopySummary()}
            className="px-3.5 py-2.5 rounded-2xl text-xs font-bold glass-pill text-[var(--text-main)] hover:border-[var(--primary)] flex items-center gap-1.5 transition-colors"
          >
            {copiedSummary ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-500" />
                <span className="text-emerald-600 dark:text-emerald-400">Copied!</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-sky-500" />
                <span>Copy Summary</span>
              </>
            )}
          </button>
        }
      />

      {/* Smart Academic Insights Row: Multi-Exam Progress Comparison + "Next Grade" Gap Analyzer */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 no-print">
        {/* Multi-Exam Progress Comparison */}
        <div className="glass-panel rounded-3xl p-5 space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-black text-[var(--text-main)] flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-violet-500" />
              <span>Exam-to-Exam Progress</span>
            </h3>
            {examDelta && (
              <span
                className={`px-2.5 py-0.5 rounded-full text-[10px] font-black ${
                  examDelta.diff >= 0
                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                    : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                }`}
              >
                {examDelta.diff >= 0 ? `+${examDelta.diff}` : examDelta.diff} GPA
              </span>
            )}
          </div>

          {resultSheets.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)] py-5 text-center">
              As multiple term exams are graded, your GPA growth comparison chart will appear here.
            </p>
          ) : (
            <div className="space-y-2.5">
              {resultSheets.map((sh) => {
                const gpaPct = Math.min(100, Math.round((Number(sh.gpa) / 5) * 100));
                return (
                  <div
                    key={sh.examId}
                    className="p-3 rounded-2xl bg-black/[0.025] dark:bg-white/[0.04] border border-[var(--border-subtle)] space-y-1.5"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-[var(--text-main)] truncate">
                        {sh.examName}
                      </span>
                      <span className="font-mono font-black text-violet-600 dark:text-violet-300">
                        GPA {sh.gpa} ({sh.percentage}%)
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-violet-500 to-sky-400"
                        style={{ width: `${gpaPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* "Next Grade" Smart Gap Insights */}
        <div className="glass-panel rounded-3xl p-5 space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-black text-[var(--text-main)] flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-500" />
              <span>&ldquo;Next Grade&rdquo; Improvement Insights</span>
            </h3>
            {activeSheet && (
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                {nextGradeInsights.aPlusCount} A+ Subject(s)
              </span>
            )}
          </div>

          {!activeSheet ? (
            <p className="text-xs text-[var(--text-muted)] py-5 text-center">
              Once your marks are published, we&apos;ll automatically pinpoint which subjects are
              just a few marks away from the next NCTB grade!
            </p>
          ) : nextGradeInsights.opportunities.length === 0 ? (
            <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-400/35 text-xs text-emerald-700 dark:text-emerald-300 font-bold flex items-center gap-2">
              <Award className="w-5 h-5 flex-shrink-0" />
              <span>Outstanding! You achieved A+ (80%+) in every single graded subject!</span>
            </div>
          ) : (
            <div className="space-y-2">
              {nextGradeInsights.opportunities.slice(0, 4).map((opp) => (
                <div
                  key={opp.name}
                  className="p-3 rounded-2xl bg-amber-500/[0.07] border border-amber-400/30 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-black text-[var(--text-main)] truncate">
                      {opp.name}{' '}
                      <span className="font-mono text-[10.5px] text-[var(--text-muted)]">
                        ({opp.obtained}/{opp.full} • {opp.grade})
                      </span>
                    </p>
                    <p className="text-[11px] text-amber-700 dark:text-amber-300 font-semibold mt-0.5">
                      Just +{opp.needed} more mark(s) to reach{' '}
                      <strong className="font-black">{opp.nextGrade}</strong>!
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-amber-500 text-slate-950 text-[10px] font-black flex-shrink-0">
                    +{opp.needed} → {opp.nextGrade}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
