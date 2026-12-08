'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Users,
  CalendarCheck,
  Award,
  BookOpen,
  NotebookPen,
  Plus,
  Trash2,
  Printer,
  GraduationCap,
  CalendarDays,
  Clock,
  MapPin,
  Edit3,
  Check,
  X,
  ArrowDownRight,
  Download,
  Cloud,
  CalendarClock,
  Send,
} from 'lucide-react';
import { Student } from '@/types';
import { useAcademic } from '@/lib/academic-context';
import { loadAdminConfig } from '@/components/settings/admin-store';
import { GlassSelect } from '@/components/ui/GlassSelect';
import { GlassTimePicker } from '@/components/ui/GlassTimePicker';
import {
  ClassHomeworkEntry,
  FacultyLeaveRequest,
  FacultyLeaveType,
  ROUTINE_DAYS,
  ROUTINE_PERIOD_PRESETS,
  RoutineDay,
  WeeklyClassRoutineSlot,
  getTodayRoutineDay,
  loadAcademicsBundle,
  matchesTeacherRoutineSlot,
  saveAcademicsBundle,
} from '@/components/academics/academics-store';
import { flushPendingCloudSnapshots, onCloudModuleSync } from '@/lib/supabase/cloud-sync';
import { downloadWeeklyRoutinePdf, mapWeeklySlotsForPdf } from '@/lib/routine-pdf';

const CUSTOM_OPT = '__custom__';
const GLASS_FIELD_CLS =
  'w-full px-3.5 py-2.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] text-xs font-semibold';

interface LessonDiaryEntry {
  id: string;
  date: string;
  className: string;
  subject: string;
  topic: string;
  homework: string;
}

function escHtml(val?: string | number | null): string {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Academic-Only Faculty Pulse Strip shown inside Aurora Annex for Teachers & non-admin staff.
 * Strictly hides Fee Collection, Revenue, Pending Admin Approvals, Fee Desk & Backup Settings!
 */
export const TeacherAcademicPulseStrip: React.FC<{
  students: Student[];
  assignedClassesCount: number;
  assignedSubjectsCount: number;
  onNavigate: (view: string) => void;
}> = ({ students, assignedClassesCount, assignedSubjectsCount, onNavigate }) => {
  const academics = useMemo(() => loadAcademicsBundle(), []);
  const todayIso = useMemo(() => new Date().toISOString().slice(0, 10), []);

  const { activeCount, markedToday } = useMemo(() => {
    const active = students.filter((s) => s.status === 'Active');
    const marked = active.filter((st) => Boolean(academics.attendance?.[`${todayIso}::student::${st.id}`])).length;
    return { activeCount: active.length, markedToday: marked };
  }, [students, academics.attendance, todayIso]);

  return (
    <div className="space-y-3 no-print">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <button
          type="button"
          onClick={() => onNavigate('all-students')}
          className="glass-panel rounded-3xl p-4 text-left hover:border-sky-400/60 transition-colors"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10.5px] font-bold text-[var(--text-muted)]">Active Students</span>
            <Users className="w-4 h-4 text-sky-500" />
          </div>
          <p className="text-2xl font-black text-[var(--text-main)] mt-1">{activeCount}</p>
          <p className="text-[10px] text-[var(--text-muted)] mt-0.5">Academic directory</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('attendance')}
          className="glass-panel rounded-3xl p-4 text-left hover:border-emerald-400/60 transition-colors"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10.5px] font-bold text-[var(--text-muted)]">Today&apos;s Roll Call</span>
            <CalendarCheck className="w-4 h-4 text-emerald-500" />
          </div>
          <p className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1">
            {markedToday}/{activeCount}
          </p>
          <p className="text-[10px] text-[var(--text-muted)] mt-0.5">Marked today</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('subjects')}
          className="glass-panel rounded-3xl p-4 text-left hover:border-violet-400/60 transition-colors"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10.5px] font-bold text-[var(--text-muted)]">Teaching Load</span>
            <BookOpen className="w-4 h-4 text-violet-500" />
          </div>
          <p className="text-2xl font-black text-[var(--text-main)] mt-1">
            {assignedClassesCount} Cls • {assignedSubjectsCount} Sub
          </p>
          <p className="text-[10px] text-[var(--text-muted)] mt-0.5">Assigned curriculum</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('exams')}
          className="glass-panel rounded-3xl p-4 text-left hover:border-amber-400/60 transition-colors"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10.5px] font-bold text-[var(--text-muted)]">Active Exams</span>
            <Award className="w-4 h-4 text-amber-500" />
          </div>
          <p className="text-2xl font-black text-[var(--text-main)] mt-1">
            {(academics.exams || []).length}
          </p>
          <p className="text-[10px] text-[var(--text-muted)] mt-0.5">Grading &amp; routines</p>
        </button>
      </div>

      {/* Academic-Only Teacher Quick Dock */}
      <div className="glass-panel rounded-2xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="text-[10.5px] font-black uppercase tracking-wider text-[var(--text-muted)]">
          Faculty Quick Dock
        </span>
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { label: 'Daily Attendance', view: 'attendance', icon: CalendarCheck },
            { label: 'Marks Entry', view: 'marks-entry', icon: Award },
            { label: 'Class Result', view: 'class-result', icon: GraduationCap },
            { label: 'All Students', view: 'all-students', icon: Users },
          ].map((btn) => {
            const Icon = btn.icon;
            return (
              <button
                key={btn.view}
                type="button"
                onClick={() => onNavigate(btn.view)}
                className="px-3 py-1.5 rounded-full glass-pill text-[11px] font-bold text-[var(--text-main)] hover:border-[var(--primary)] flex items-center gap-1.5 transition-colors"
              >
                <Icon className="w-3.5 h-3.5 text-[var(--primary)]" />
                <span>{btn.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

/**
 * Daily Lesson Plan & Class Teaching Diary for Teachers (strictly per-teacher localStorage + clean A4 print).
 */
export const TeacherLessonDiaryPanel: React.FC<{
  teacherKey: string;
  teacherName: string;
  teacherEmail?: string;
  schoolName: string;
  assignedClasses: string[];
  assignedSubjects: string[];
}> = ({ teacherKey, teacherName, teacherEmail, schoolName, assignedClasses, assignedSubjects }) => {
  const { students, schoolSettings, currentSession } = useAcademic();
  const storageKey = `aurora-teacher-lesson-diary-v1::${teacherKey}`;
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [syncingRoutine, setSyncingRoutine] = useState(false);
  const [entries, setEntries] = useState<LessonDiaryEntry[]>([]);
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));

  // Live Curriculum Subjects & Campus Classes for GlassSelect dropdowns
  const [curriculumSubjects, setCurriculumSubjects] = useState<string[]>([]);
  const adminClasses = useMemo(() => loadAdminConfig().classes.map((c) => c.name), []);

  // Day-by-Day Weekly Class Routine (synced with AcademicsBundle + Cloud Sync)
  const todayDay = useMemo(() => getTodayRoutineDay(), []);
  const [selectedDay, setSelectedDay] = useState<RoutineDay | 'All'>(todayDay);
  const [allRoutineSlots, setAllRoutineSlots] = useState<WeeklyClassRoutineSlot[]>([]);
  const [editingSlotId, setEditingSlotId] = useState<string | null>(null);
  const [slotDay, setSlotDay] = useState<RoutineDay>(todayDay);
  const [slotPeriod, setSlotPeriod] = useState<string>(ROUTINE_PERIOD_PRESETS[0].label);
  const [slotStart, setSlotStart] = useState<string>(ROUTINE_PERIOD_PRESETS[0].startTime);
  const [slotEnd, setSlotEnd] = useState<string>(ROUTINE_PERIOD_PRESETS[0].endTime);
  const [slotClass, setSlotClass] = useState<string>(assignedClasses[0] || 'Class 10 (A)');
  const [slotCustomClass, setSlotCustomClass] = useState<string>('');
  const [slotSubject, setSlotSubject] = useState<string>(assignedSubjects[0] || 'Mathematics');
  const [slotCustomSubject, setSlotCustomSubject] = useState<string>('');
  const [slotRoom, setSlotRoom] = useState<string>('Room 201');
  const [routineNotice, setRoutineNotice] = useState<string | null>(null);

  // Lesson Diary form state (also broadcasts homework live to Student Portal!)
  const [className, setClassName] = useState(assignedClasses[0] || 'Class 10 (A)');
  const [customDiaryClass, setCustomDiaryClass] = useState('');
  const [subject, setSubject] = useState(assignedSubjects[0] || 'Mathematics');
  const [customDiarySubject, setCustomDiarySubject] = useState('');
  const [topic, setTopic] = useState('');
  const [homework, setHomework] = useState('');
  const [allClassHomework, setAllClassHomework] = useState<ClassHomeworkEntry[]>([]);

  // Faculty Leave Request state (synced live to Principal / Admin Approval Inbox!)
  const [allFacultyLeaves, setAllFacultyLeaves] = useState<FacultyLeaveRequest[]>([]);
  const [leaveType, setLeaveType] = useState<FacultyLeaveType>('Casual Leave');
  const [leaveFrom, setLeaveFrom] = useState(() => new Date().toISOString().slice(0, 10));
  const [leaveTo, setLeaveTo] = useState(() => new Date().toISOString().slice(0, 10));
  const [leaveReason, setLeaveReason] = useState('');
  const [leaveNotice, setLeaveNotice] = useState<string | null>(null);

  useEffect(() => {
    const syncRoutine = () => {
      const bundle = loadAcademicsBundle();
      setAllRoutineSlots(bundle.weeklyRoutines || []);
      setAllClassHomework(bundle.classHomework || []);
      setAllFacultyLeaves(bundle.facultyLeaves || []);
      setCurriculumSubjects((bundle.subjects || []).map((s) => s.name).filter(Boolean));
    };
    syncRoutine();
    return onCloudModuleSync('academics', syncRoutine);
  }, []);

  const classOptionsList = useMemo(() => {
    const set = new Set<string>();
    assignedClasses.forEach((c) => c && set.add(c));
    adminClasses.forEach((c) => c && set.add(c));
    students.forEach((st) => {
      if (st.class) {
        set.add(st.section ? `Class ${st.class} (${st.section})` : `Class ${st.class}`);
      }
    });
    allRoutineSlots.forEach((r) => r.className && set.add(r.className));
    if (set.size === 0) {
      ['Class 6 (A)', 'Class 7 (A)', 'Class 8 (A)', 'Class 9 (A)', 'Class 10 (A)'].forEach((c) =>
        set.add(c)
      );
    }
    return Array.from(set);
  }, [assignedClasses, adminClasses, students, allRoutineSlots]);

  const subjectOptionsList = useMemo(() => {
    const set = new Set<string>();
    curriculumSubjects.forEach((s) => s && set.add(s));
    assignedSubjects.forEach((s) => s && set.add(s));
    allRoutineSlots.forEach((r) => r.subject && set.add(r.subject));
    if (set.size === 0) {
      ['Bengali', 'English', 'Mathematics', 'Physics', 'Chemistry', 'ICT & Computing'].forEach(
        (s) => set.add(s)
      );
    }
    return Array.from(set);
  }, [curriculumSubjects, assignedSubjects, allRoutineSlots]);

  const classSelectOptions = useMemo(
    () => [
      ...classOptionsList.map((c) => ({ value: c, label: c })),
      { value: CUSTOM_OPT, label: '+ Type Custom Class...' },
    ],
    [classOptionsList]
  );

  const subjectSelectOptions = useMemo(
    () => [
      ...subjectOptionsList.map((s) => ({ value: s, label: s })),
      { value: CUSTOM_OPT, label: '+ Type Custom Subject...' },
    ],
    [subjectOptionsList]
  );

  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setEntries(parsed as LessonDiaryEntry[]);
      }
    } catch {
      // ignore
    }
  }, [storageKey]);

  const myRoutineSlots = useMemo(
    () =>
      allRoutineSlots
        .filter((slot) => matchesTeacherRoutineSlot(slot, teacherName, teacherEmail || teacherKey))
        .sort((a, b) => {
          const dayDiff = ROUTINE_DAYS.indexOf(a.day) - ROUTINE_DAYS.indexOf(b.day);
          if (dayDiff !== 0) return dayDiff;
          return a.periodLabel.localeCompare(b.periodLabel, undefined, { numeric: true });
        }),
    [allRoutineSlots, teacherName, teacherEmail, teacherKey]
  );

  const visibleRoutineSlots = useMemo(
    () =>
      selectedDay === 'All'
        ? myRoutineSlots
        : myRoutineSlots.filter((slot) => slot.day === selectedDay),
    [myRoutineSlots, selectedDay]
  );

  const saveRoutineList = (nextAll: WeeklyClassRoutineSlot[]) => {
    setAllRoutineSlots(nextAll);
    const bundle = loadAcademicsBundle();
    saveAcademicsBundle({ ...bundle, weeklyRoutines: nextAll });
    void flushPendingCloudSnapshots();
  };

  const handleManualSyncRoutine = async () => {
    setSyncingRoutine(true);
    const bundle = loadAcademicsBundle();
    saveAcademicsBundle({ ...bundle, weeklyRoutines: allRoutineSlots });
    await flushPendingCloudSnapshots();
    setSyncingRoutine(false);
    setRoutineNotice('Routine saved & synced live to Cloud!');
    window.setTimeout(() => setRoutineNotice(null), 2800);
  };

  const handleDownloadRoutinePdf = async () => {
    setDownloadingPdf(true);
    try {
      await downloadWeeklyRoutinePdf({
        mode: 'teacher',
        title: 'FACULTY WEEKLY TEACHING ROUTINE',
        subtitle: teacherName || 'Faculty Teacher',
        schoolSettings,
        schoolNameOverride: schoolName,
        currentSession,
        slots: mapWeeklySlotsForPdf(selectedDay === 'All' ? myRoutineSlots : visibleRoutineSlots),
        daysOrder: selectedDay === 'All' ? ROUTINE_DAYS : [selectedDay],
        fileName: `Faculty-Routine-${teacherName || 'Teacher'}-${currentSession}`,
      });
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handlePeriodChange = (label: string) => {
    setSlotPeriod(label);
  };

  const resetRoutineForm = () => {
    setEditingSlotId(null);
    setSlotDay(selectedDay === 'All' ? todayDay : selectedDay);
    setSlotPeriod(ROUTINE_PERIOD_PRESETS[0].label);
    setSlotStart(ROUTINE_PERIOD_PRESETS[0].startTime);
    setSlotEnd(ROUTINE_PERIOD_PRESETS[0].endTime);
    setSlotClass(classOptionsList[0] || 'Class 10 (A)');
    setSlotCustomClass('');
    setSlotSubject(subjectOptionsList[0] || 'Mathematics');
    setSlotCustomSubject('');
    setSlotRoom('Room 201');
  };

  const handleSaveRoutineSlot = (e: React.FormEvent) => {
    e.preventDefault();
    const resolvedClass = (slotClass === CUSTOM_OPT ? slotCustomClass : slotClass).trim();
    const resolvedSubject = (slotSubject === CUSTOM_OPT ? slotCustomSubject : slotSubject).trim();
    if (!resolvedClass || !resolvedSubject) return;

    const payload: WeeklyClassRoutineSlot = {
      id: editingSlotId || `wr-t-${Date.now()}`,
      day: slotDay,
      periodLabel: slotPeriod.trim() || '1st Period',
      startTime: slotStart.trim() || '08:30 AM',
      endTime: slotEnd.trim() || '09:15 AM',
      className: resolvedClass,
      subject: resolvedSubject,
      teacherName: teacherName.trim() || 'Faculty Teacher',
      teacherEmail: (teacherEmail || teacherKey || '').trim(),
      room: slotRoom.trim() || undefined,
      source: 'teacher',
    };

    const nextAll = editingSlotId
      ? allRoutineSlots.map((s) => (s.id === editingSlotId ? payload : s))
      : [...allRoutineSlots, payload];

    saveRoutineList(nextAll);
    setSelectedDay(slotDay);
    setRoutineNotice(
      editingSlotId
        ? `Updated ${slotDay} • ${payload.periodLabel} (${payload.className})`
        : `Added ${slotDay} • ${payload.periodLabel} (${payload.className} — ${payload.subject})`
    );
    window.setTimeout(() => setRoutineNotice(null), 3200);
    resetRoutineForm();
  };

  const handleEditRoutineSlot = (slot: WeeklyClassRoutineSlot) => {
    setEditingSlotId(slot.id);
    setSlotDay(slot.day);
    setSlotPeriod(slot.periodLabel);
    setSlotStart(slot.startTime);
    setSlotEnd(slot.endTime);
    if (classOptionsList.includes(slot.className)) {
      setSlotClass(slot.className);
      setSlotCustomClass('');
    } else {
      setSlotClass(CUSTOM_OPT);
      setSlotCustomClass(slot.className);
    }
    if (subjectOptionsList.includes(slot.subject)) {
      setSlotSubject(slot.subject);
      setSlotCustomSubject('');
    } else {
      setSlotSubject(CUSTOM_OPT);
      setSlotCustomSubject(slot.subject);
    }
    setSlotRoom(slot.room || '');
  };

  const handleDeleteRoutineSlot = (id: string) => {
    saveRoutineList(allRoutineSlots.filter((s) => s.id !== id));
    if (editingSlotId === id) resetRoutineForm();
  };

  const handlePrefillLessonFromSlot = (slot: WeeklyClassRoutineSlot) => {
    if (classOptionsList.includes(slot.className)) {
      setClassName(slot.className);
      setCustomDiaryClass('');
    } else {
      setClassName(CUSTOM_OPT);
      setCustomDiaryClass(slot.className);
    }
    if (subjectOptionsList.includes(slot.subject)) {
      setSubject(slot.subject);
      setCustomDiarySubject('');
    } else {
      setSubject(CUSTOM_OPT);
      setCustomDiarySubject(slot.subject);
    }
    setDate(new Date().toISOString().slice(0, 10));
    setRoutineNotice(`Lesson Diary pre-filled for ${slot.className} • ${slot.subject}`);
    window.setTimeout(() => setRoutineNotice(null), 2800);
  };

  const handlePrintRoutine = () => {
    if (typeof window === 'undefined') return;
    const groupedHtml = ROUTINE_DAYS.map((day) => {
      const items = myRoutineSlots.filter((s) => s.day === day);
      if (items.length === 0) return '';
      const rows = items
        .map(
          (s, i) => `
          <tr style="background:${i % 2 === 1 ? '#f8fafc' : '#fff'};border-top:1px solid #e2e8f0;">
            <td style="padding:7px 10px;font-weight:700;">${escHtml(s.periodLabel)}</td>
            <td style="padding:7px 10px;font-family:ui-monospace,monospace;">${escHtml(s.startTime)} – ${escHtml(s.endTime)}</td>
            <td style="padding:7px 10px;font-weight:700;">${escHtml(s.className)}</td>
            <td style="padding:7px 10px;">${escHtml(s.subject)}</td>
            <td style="padding:7px 10px;color:#475569;">${escHtml(s.room || '—')}</td>
            <td style="padding:7px 10px;font-size:10px;font-weight:700;color:${s.source === 'admin' ? '#047857' : '#0369a1'};">${s.source === 'admin' ? 'Official' : 'Self'}</td>
          </tr>`
        )
        .join('');
      return `
        <h3 style="margin:14px 0 6px;font-size:12.5px;font-weight:900;color:#063D3A;text-transform:uppercase;letter-spacing:0.06em;">${escHtml(day)} (${items.length})</h3>
        <table style="width:100%;border-collapse:collapse;font-size:11.5px;border:1px solid #cbd5e1;">
          <thead><tr style="background:#063D3A;color:#fff;"><th style="padding:7px 10px;text-align:left;">Period</th><th style="padding:7px 10px;text-align:left;">Time</th><th style="padding:7px 10px;text-align:left;">Class</th><th style="padding:7px 10px;text-align:left;">Subject</th><th style="padding:7px 10px;text-align:left;">Room</th><th style="padding:7px 10px;text-align:left;">Type</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>`;
    })
      .filter(Boolean)
      .join('');

    const bodyContent =
      groupedHtml ||
      `<p style="padding:20px;text-align:center;color:#64748b;font-size:12px;">No weekly classes scheduled yet.</p>`;

    const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${escHtml(schoolName)} — Weekly Teaching Routine</title>
  <style>
    @page { size: A4 portrait; margin: 0; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    body { margin: 0; padding: 15mm 14mm; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #0f172a; }
  </style>
</head>
<body>
  <div style="max-width:740px;margin:0 auto;border:1.5px solid #cbd5e1;border-radius:16px;overflow:hidden;">
    <div style="background:#063D3A;color:#fff;padding:18px 22px;border-bottom:4px solid #f59e0b;">
      <h1 style="margin:0;font-size:19px;font-weight:900;text-transform:uppercase;">${escHtml(schoolName)}</h1>
      <p style="margin:4px 0 0;font-size:12px;color:#fcd34d;font-weight:700;">Faculty Weekly Class Routine (Sun – Sat) • ${escHtml(teacherName)}</p>
    </div>
    <div style="padding:14px 22px 22px;">${bodyContent}</div>
  </div>
  <script>window.onload=function(){setTimeout(function(){window.print();},250);};</script>
</body>
</html>`;
    const popup = window.open('', '_blank', 'width=840,height=920');
    if (popup) {
      popup.document.open();
      popup.document.write(html);
      popup.document.close();
    }
  };

  const myLeaves = useMemo(() => {
    const myEmail = (teacherEmail || teacherKey || '').trim().toLowerCase();
    const myName = (teacherName || '').trim().toLowerCase();
    return allFacultyLeaves.filter((lv) => {
      const le = (lv.teacherEmail || '').trim().toLowerCase();
      const ln = (lv.teacherName || '').trim().toLowerCase();
      if (myEmail && le && myEmail === le) return true;
      return Boolean(myName && ln && myName === ln);
    });
  }, [allFacultyLeaves, teacherEmail, teacherKey, teacherName]);

  const handleSubmitLeave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!leaveReason.trim()) return;
    const req: FacultyLeaveRequest = {
      id: `flv-${Date.now()}`,
      teacherName: teacherName.trim() || 'Faculty Teacher',
      teacherEmail: (teacherEmail || teacherKey || '').trim(),
      leaveType,
      fromDate: leaveFrom,
      toDate: leaveTo >= leaveFrom ? leaveTo : leaveFrom,
      reason: leaveReason.trim(),
      status: 'Pending',
      submittedAt: new Date().toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }),
    };
    const nextLeaves = [req, ...allFacultyLeaves];
    setAllFacultyLeaves(nextLeaves);
    const bundle = loadAcademicsBundle();
    saveAcademicsBundle({ ...bundle, facultyLeaves: nextLeaves });
    void flushPendingCloudSnapshots();
    setLeaveReason('');
    setLeaveNotice('Leave application submitted & sent live to Principal Approval Inbox!');
    window.setTimeout(() => setLeaveNotice(null), 3200);
  };

  const handleCancelLeave = (id: string) => {
    const nextLeaves = allFacultyLeaves.filter((l) => l.id !== id);
    setAllFacultyLeaves(nextLeaves);
    const bundle = loadAcademicsBundle();
    saveAcademicsBundle({ ...bundle, facultyLeaves: nextLeaves });
    void flushPendingCloudSnapshots();
  };

  const persist = (next: LessonDiaryEntry[]) => {
    setEntries(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const resolvedClass = (className === CUSTOM_OPT ? customDiaryClass : className).trim();
    const resolvedSubject = (subject === CUSTOM_OPT ? customDiarySubject : subject).trim();
    if (!topic.trim()) return;
    const entryId = `ld-${Date.now()}`;
    const item: LessonDiaryEntry = {
      id: entryId,
      date,
      className: resolvedClass || 'Class',
      subject: resolvedSubject || 'Subject',
      topic: topic.trim(),
      homework: homework.trim(),
    };
    persist([item, ...entries]);

    // Also broadcast to Cloud AcademicsBundle so students in this class see Homework live!
    const hwEntry: ClassHomeworkEntry = {
      id: entryId,
      date,
      className: item.className,
      subject: item.subject,
      topic: item.topic,
      homework: item.homework,
      teacherName: teacherName.trim() || 'Faculty Teacher',
      teacherEmail: (teacherEmail || teacherKey || '').trim(),
      createdAt: new Date().toISOString(),
    };
    const nextHw = [hwEntry, ...allClassHomework.filter((x) => x.id !== entryId)].slice(0, 120);
    setAllClassHomework(nextHw);
    const bundle = loadAcademicsBundle();
    saveAcademicsBundle({ ...bundle, classHomework: nextHw });
    void flushPendingCloudSnapshots();

    setTopic('');
    setHomework('');
  };

  const handleDeleteDiaryEntry = (id: string) => {
    persist(entries.filter((x) => x.id !== id));
    const nextHw = allClassHomework.filter((x) => x.id !== id);
    setAllClassHomework(nextHw);
    const bundle = loadAcademicsBundle();
    saveAcademicsBundle({ ...bundle, classHomework: nextHw });
    void flushPendingCloudSnapshots();
  };

  const handlePrintDiary = () => {
    if (typeof window === 'undefined') return;
    const rowsHtml =
      entries.length === 0
        ? `<tr><td colspan="5" style="padding:16px;text-align:center;color:#64748b;">No lesson logs recorded yet.</td></tr>`
        : entries
            .map(
              (r, i) => `
          <tr style="background:${i % 2 === 1 ? '#f8fafc' : '#fff'};border-top:1px solid #e2e8f0;">
            <td style="padding:8px 10px;font-family:ui-monospace,monospace;">${escHtml(r.date)}</td>
            <td style="padding:8px 10px;font-weight:700;">${escHtml(r.className)}</td>
            <td style="padding:8px 10px;font-weight:700;">${escHtml(r.subject)}</td>
            <td style="padding:8px 10px;">${escHtml(r.topic)}</td>
            <td style="padding:8px 10px;color:#475569;">${escHtml(r.homework || '—')}</td>
          </tr>`
            )
            .join('');

    const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${escHtml(schoolName)} — Faculty Teaching Diary</title>
  <style>
    @page { size: A4 portrait; margin: 0; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    body { margin: 0; padding: 15mm 14mm; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #0f172a; }
  </style>
</head>
<body>
  <div style="max-width:740px;margin:0 auto;border:1.5px solid #cbd5e1;border-radius:16px;overflow:hidden;">
    <div style="background:#063D3A;color:#fff;padding:18px 22px;border-bottom:4px solid #f59e0b;">
      <h1 style="margin:0;font-size:19px;font-weight:900;text-transform:uppercase;">${escHtml(schoolName)}</h1>
      <p style="margin:4px 0 0;font-size:12px;color:#fcd34d;font-weight:700;">Faculty Lesson Plan &amp; Daily Teaching Diary • ${escHtml(teacherName)}</p>
    </div>
    <div style="padding:18px 22px;">
      <table style="width:100%;border-collapse:collapse;font-size:11.5px;border:1px solid #cbd5e1;">
        <thead><tr style="background:#063D3A;color:#fff;"><th style="padding:8px 10px;text-align:left;">Date</th><th style="padding:8px 10px;text-align:left;">Class</th><th style="padding:8px 10px;text-align:left;">Subject</th><th style="padding:8px 10px;text-align:left;">Chapter / Topic Taught</th><th style="padding:8px 10px;text-align:left;">Homework</th></tr></thead>
        <tbody>${rowsHtml}</tbody>
      </table>
    </div>
  </div>
  <script>window.onload=function(){setTimeout(function(){window.print();},250);};</script>
</body>
</html>`;
    const popup = window.open('', '_blank', 'width=840,height=920');
    if (popup) {
      popup.document.open();
      popup.document.write(html);
      popup.document.close();
    }
  };

  return (
    <div className="space-y-5">
      {/* 1. DAY-BY-DAY TEACHER WEEKLY CLASS ROUTINE (Official Admin + Manual Teacher Builder) */}
      <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div>
            <h3 className="text-sm font-black text-[var(--text-main)] flex items-center gap-2">
              <CalendarDays className="w-4 h-4 text-sky-500" />
              <span>My Weekly Teaching Routine ({myRoutineSlots.length})</span>
            </h3>
            <p className="text-[11px] text-[var(--text-muted)]">
              View official school timetable &amp; manually schedule your day-by-day class periods
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border border-emerald-400/30 inline-flex items-center gap-1">
              <Cloud className="w-3 h-3" />
              <span>Auto-Saved</span>
            </span>
            <button
              type="button"
              onClick={() => void handleManualSyncRoutine()}
              disabled={syncingRoutine}
              className="px-3 py-1.5 rounded-full glass-pill text-xs font-bold text-[var(--text-main)] hover:border-emerald-400 flex items-center gap-1.5 disabled:opacity-50"
            >
              <Check className="w-3.5 h-3.5 text-emerald-500" />
              <span>{syncingRoutine ? 'Syncing...' : 'Save & Sync'}</span>
            </button>
            <button
              type="button"
              onClick={() => void handleDownloadRoutinePdf()}
              disabled={downloadingPdf}
              className="px-3.5 py-1.5 rounded-full bg-gradient-to-r from-emerald-600 to-teal-500 hover:brightness-110 text-white text-xs font-black shadow-sm flex items-center gap-1.5 disabled:opacity-50 transition-all"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{downloadingPdf ? 'Generating...' : 'Download PDF'}</span>
            </button>
            <button
              type="button"
              onClick={handlePrintRoutine}
              className="px-3.5 py-1.5 rounded-full glass-pill text-xs font-bold text-[var(--text-main)] hover:border-[var(--primary)] flex items-center gap-1.5"
            >
              <Printer className="w-3.5 h-3.5 text-sky-500" />
              <span>Print</span>
            </button>
          </div>
        </div>

        {/* Day Selector Pills (All Week + Sun..Thu, Sat with Today highlight & counts) */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedDay('All')}
            className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-all ${
              selectedDay === 'All'
                ? 'bg-[var(--primary)] text-white border-transparent shadow-sm'
                : 'glass-pill text-[var(--text-main)]'
            }`}
          >
            All Week ({myRoutineSlots.length})
          </button>
          {ROUTINE_DAYS.map((day) => {
            const count = myRoutineSlots.filter((s) => s.day === day).length;
            const isToday = day === todayDay;
            const active = selectedDay === day;
            return (
              <button
                key={day}
                type="button"
                onClick={() => {
                  setSelectedDay(day);
                  if (!editingSlotId) setSlotDay(day);
                }}
                className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-all flex items-center gap-1.5 ${
                  active
                    ? 'bg-[var(--primary)] text-white border-transparent shadow-sm'
                    : isToday
                    ? 'border-emerald-400/50 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                    : 'glass-pill text-[var(--text-main)]'
                }`}
              >
                <span>{day.slice(0, 3)}</span>
                {isToday && (
                  <span
                    className={`text-[9px] font-black uppercase px-1.5 py-0.2 rounded-full ${
                      active ? 'bg-white/20 text-white' : 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-300'
                    }`}
                  >
                    Today
                  </span>
                )}
                {count > 0 && (
                  <span
                    className={`text-[10px] font-mono font-black ${
                      active ? 'text-white/90' : 'text-[var(--text-muted)]'
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {routineNotice && (
          <div className="px-3.5 py-2 rounded-2xl bg-emerald-500/12 border border-emerald-400/35 text-emerald-700 dark:text-emerald-300 text-xs font-bold flex items-center gap-2">
            <Check className="w-3.5 h-3.5 flex-shrink-0" />
            <span>{routineNotice}</span>
          </div>
        )}

        {/* Manual Day-Wise Period Builder Form */}
        <form
          onSubmit={handleSaveRoutineSlot}
          className="p-3.5 rounded-2xl bg-black/[0.025] dark:bg-white/[0.03] border border-[var(--border-subtle)] space-y-2.5 text-xs"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-black uppercase tracking-wider text-[var(--text-muted)]">
              {editingSlotId ? 'Edit Scheduled Period' : 'Add Manual Class Period'}
            </p>
            {editingSlotId && (
              <button
                type="button"
                onClick={resetRoutineForm}
                className="text-[11px] font-bold text-rose-500 hover:underline flex items-center gap-1"
              >
                <X className="w-3 h-3" />
                <span>Cancel Edit</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            <GlassSelect
              value={slotDay}
              onChange={(v) => setSlotDay(v as RoutineDay)}
              options={ROUTINE_DAYS}
              className={GLASS_FIELD_CLS}
              ariaLabel="Select day of week"
            />

            <GlassSelect
              value={slotPeriod}
              onChange={handlePeriodChange}
              options={ROUTINE_PERIOD_PRESETS.map((p) => p.label)}
              className={GLASS_FIELD_CLS}
              ariaLabel="Select period"
            />

            <GlassTimePicker
              label="Start"
              value={slotStart}
              onChange={setSlotStart}
              className={GLASS_FIELD_CLS}
              ariaLabel="Class start time"
            />

            <GlassTimePicker
              label="End"
              value={slotEnd}
              onChange={setSlotEnd}
              className={GLASS_FIELD_CLS}
              ariaLabel="Class end time"
            />

            <div className="space-y-1.5">
              <GlassSelect
                value={slotClass}
                onChange={setSlotClass}
                options={classSelectOptions}
                className={GLASS_FIELD_CLS}
                placeholder="Select Class..."
                ariaLabel="Select class and section"
              />
              {slotClass === CUSTOM_OPT && (
                <input
                  type="text"
                  required
                  value={slotCustomClass}
                  onChange={(e) => setSlotCustomClass(e.target.value)}
                  placeholder="Type class (e.g. Class 10 B)"
                  className={GLASS_FIELD_CLS}
                />
              )}
            </div>

            <div className="space-y-1.5">
              <GlassSelect
                value={slotSubject}
                onChange={setSlotSubject}
                options={subjectSelectOptions}
                className={GLASS_FIELD_CLS}
                placeholder="Select Subject..."
                ariaLabel="Select subject"
              />
              {slotSubject === CUSTOM_OPT && (
                <input
                  type="text"
                  required
                  value={slotCustomSubject}
                  onChange={(e) => setSlotCustomSubject(e.target.value)}
                  placeholder="Type subject name..."
                  className={GLASS_FIELD_CLS}
                />
              )}
            </div>

            <input
              type="text"
              value={slotRoom}
              onChange={(e) => setSlotRoom(e.target.value)}
              placeholder="Room (e.g. Room 204)"
              className={GLASS_FIELD_CLS}
            />

            <button
              type="submit"
              className="py-2.5 px-4 rounded-full bg-gradient-to-r from-[var(--primary)] to-sky-600 hover:brightness-110 text-white font-black flex items-center justify-center gap-1.5 transition-all shadow-md"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{editingSlotId ? 'Update Slot' : 'Add to Routine'}</span>
            </button>
          </div>
        </form>

        {/* Scheduled Period Cards */}
        {visibleRoutineSlots.length === 0 ? (
          <div className="p-6 rounded-2xl border border-dashed border-[var(--border-strong)] text-center space-y-1">
            <CalendarDays className="w-6 h-6 text-sky-500/70 mx-auto" />
            <p className="text-xs font-bold text-[var(--text-main)]">
              No classes scheduled for {selectedDay === 'All' ? 'this week' : selectedDay} yet
            </p>
            <p className="text-[11px] text-[var(--text-muted)]">
              Add your class periods manually above, or view official classes published by Admin.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {visibleRoutineSlots.map((slot) => (
              <div
                key={slot.id}
                className="p-3.5 rounded-2xl bg-black/[0.025] dark:bg-white/[0.04] border border-[var(--border-subtle)] flex items-start justify-between gap-3 text-xs hover:border-[var(--primary)]/50 transition-colors"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-[var(--primary)]/15 text-[var(--primary)]">
                      {slot.day}
                    </span>
                    <span className="font-black text-[var(--text-main)]">{slot.periodLabel}</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[9.5px] font-bold border ${
                        slot.source === 'admin'
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-400/35'
                          : 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-400/35'
                      }`}
                    >
                      {slot.source === 'admin' ? 'Official • Admin' : 'My Routine'}
                    </span>
                  </div>
                  <p className="font-black text-[var(--text-main)] text-[13px]">
                    {slot.className} • {slot.subject}
                  </p>
                  <p className="text-[11px] text-[var(--text-muted)] flex flex-wrap items-center gap-2.5">
                    <span className="inline-flex items-center gap-1 font-mono">
                      <Clock className="w-3 h-3 text-sky-500" />
                      {slot.startTime} – {slot.endTime}
                    </span>
                    {slot.room && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-amber-500" />
                        {slot.room}
                      </span>
                    )}
                  </p>
                </div>

                <div className="flex flex-col items-end gap-1 flex-shrink-0">
                  <button
                    type="button"
                    onClick={() => handlePrefillLessonFromSlot(slot)}
                    className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-400/35 hover:bg-emerald-600 hover:text-white transition-colors flex items-center gap-1"
                    title="Fill Class & Subject into Lesson Diary below"
                  >
                    <ArrowDownRight className="w-3 h-3" />
                    <span>Log Lesson</span>
                  </button>
                  {slot.source === 'teacher' && (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleEditRoutineSlot(slot)}
                        className="p-1 text-sky-500 hover:bg-sky-500/10 rounded-lg"
                        title="Edit slot"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteRoutineSlot(slot.id)}
                        className="p-1 text-rose-500 hover:bg-rose-500/10 rounded-lg"
                        title="Delete slot"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 2. DAILY LESSON PLAN & CLASS DIARY */}
      <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-black text-[var(--text-main)] flex items-center gap-2">
            <NotebookPen className="w-4 h-4 text-emerald-500" />
            <span>Daily Lesson Plan &amp; Class Diary ({entries.length})</span>
          </h3>
          <p className="text-[11px] text-[var(--text-muted)]">
            Track daily chapters &amp; broadcast homework live to students in that class
          </p>
        </div>
        <button
          type="button"
          onClick={handlePrintDiary}
          className="px-3.5 py-1.5 rounded-full glass-pill text-xs font-bold text-[var(--text-main)] hover:border-[var(--primary)] flex items-center gap-1.5"
        >
          <Printer className="w-3.5 h-3.5 text-emerald-500" />
          <span>Print Diary</span>
        </button>
      </div>

      <form onSubmit={handleAdd} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className={GLASS_FIELD_CLS}
        />
        <div className="space-y-1.5">
          <GlassSelect
            value={className}
            onChange={setClassName}
            options={classSelectOptions}
            className={GLASS_FIELD_CLS}
            placeholder="Select Class..."
            ariaLabel="Lesson diary class"
          />
          {className === CUSTOM_OPT && (
            <input
              type="text"
              required
              value={customDiaryClass}
              onChange={(e) => setCustomDiaryClass(e.target.value)}
              placeholder="Type class (e.g. Class 10 A)"
              className={GLASS_FIELD_CLS}
            />
          )}
        </div>
        <div className="space-y-1.5">
          <GlassSelect
            value={subject}
            onChange={setSubject}
            options={subjectSelectOptions}
            className={GLASS_FIELD_CLS}
            placeholder="Select Subject..."
            ariaLabel="Lesson diary subject"
          />
          {subject === CUSTOM_OPT && (
            <input
              type="text"
              required
              value={customDiarySubject}
              onChange={(e) => setCustomDiarySubject(e.target.value)}
              placeholder="Type subject..."
              className={GLASS_FIELD_CLS}
            />
          )}
        </div>
        <input
          type="text"
          required
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          placeholder="Chapter / Topic taught..."
          className={GLASS_FIELD_CLS}
        />
        <input
          type="text"
          value={homework}
          onChange={(e) => setHomework(e.target.value)}
          placeholder="Homework / Exercise assigned (optional)"
          className={`sm:col-span-2 lg:col-span-3 ${GLASS_FIELD_CLS}`}
        />
        <button
          type="submit"
          className="py-2.5 px-4 rounded-full bg-[var(--primary)] text-white font-black flex items-center justify-center gap-1.5 hover:brightness-110 transition-all shadow-md"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Log Lesson</span>
        </button>
      </form>

      {entries.length === 0 ? (
        <p className="text-xs text-[var(--text-muted)] py-5 text-center">
          No lesson diary entries yet — record today&apos;s class topic above.
        </p>
      ) : (
        <div className="space-y-2 max-h-56 overflow-y-auto ios-scroll pr-1 text-xs">
          {entries.map((item) => (
            <div
              key={item.id}
              className="p-3 rounded-2xl bg-black/[0.025] dark:bg-white/[0.04] border border-[var(--border-subtle)] flex items-start justify-between gap-3"
            >
              <div className="min-w-0 space-y-0.5">
                <p className="font-black text-[var(--text-main)]">
                  {item.className} • {item.subject}{' '}
                  <span className="font-mono text-[10px] font-semibold text-[var(--text-muted)] ml-1">
                    ({item.date})
                  </span>
                </p>
                <p className="text-[11.5px] text-[var(--text-main)]">{item.topic}</p>
                {item.homework && (
                  <p className="text-[10.5px] text-emerald-600 dark:text-emerald-400">
                    HW: {item.homework}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => handleDeleteDiaryEntry(item.id)}
                className="p-1.5 text-rose-500 hover:bg-rose-500/10 rounded-lg flex-shrink-0"
                title="Delete entry"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
      </div>

      {/* 3. FACULTY LEAVE APPLICATION & PRINCIPAL APPROVAL TRACKER */}
      <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-black text-[var(--text-main)] flex items-center gap-2">
              <CalendarClock className="w-4 h-4 text-amber-500" />
              <span>Faculty Leave Application ({myLeaves.length})</span>
            </h3>
            <p className="text-[11px] text-[var(--text-muted)]">
              Submit leave requests directly to Principal / Admin Approval Inbox with real-time status
            </p>
          </div>
          <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-500/12 text-amber-700 dark:text-amber-300 border border-amber-400/35">
            {myLeaves.filter((l) => l.status === 'Pending').length} Pending
          </span>
        </div>

        {leaveNotice && (
          <div className="px-3.5 py-2 rounded-2xl bg-emerald-500/12 border border-emerald-400/35 text-emerald-700 dark:text-emerald-300 text-xs font-bold flex items-center gap-2">
            <Check className="w-3.5 h-3.5 flex-shrink-0" />
            <span>{leaveNotice}</span>
          </div>
        )}

        <form onSubmit={handleSubmitLeave} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
          <GlassSelect
            value={leaveType}
            onChange={(v) => setLeaveType(v as FacultyLeaveType)}
            options={['Casual Leave', 'Sick Leave', 'Academic Duty', 'Emergency Leave']}
            className={GLASS_FIELD_CLS}
            ariaLabel="Leave type"
          />
          <input
            type="date"
            value={leaveFrom}
            onChange={(e) => setLeaveFrom(e.target.value)}
            className={GLASS_FIELD_CLS}
            aria-label="Leave start date"
          />
          <input
            type="date"
            value={leaveTo}
            onChange={(e) => setLeaveTo(e.target.value)}
            className={GLASS_FIELD_CLS}
            aria-label="Leave end date"
          />
          <input
            type="text"
            required
            value={leaveReason}
            onChange={(e) => setLeaveReason(e.target.value)}
            placeholder="Reason for leave..."
            className={GLASS_FIELD_CLS}
          />
          <div className="sm:col-span-2 lg:col-span-4 flex justify-end">
            <button
              type="submit"
              className="px-5 py-2.5 rounded-full bg-gradient-to-r from-amber-500 to-orange-500 hover:brightness-110 text-white font-black flex items-center gap-1.5 shadow-md transition-all"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Submit Leave Request</span>
            </button>
          </div>
        </form>

        {myLeaves.length === 0 ? (
          <p className="text-xs text-[var(--text-muted)] py-4 text-center">
            No leave applications submitted yet.
          </p>
        ) : (
          <div className="space-y-2 max-h-52 overflow-y-auto ios-scroll pr-1 text-xs">
            {myLeaves.map((lv) => (
              <div
                key={lv.id}
                className="p-3.5 rounded-2xl bg-black/[0.025] dark:bg-white/[0.04] border border-[var(--border-subtle)] flex items-start justify-between gap-3"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-black text-[var(--text-main)]">{lv.leaveType}</span>
                    <span className="font-mono text-[10.5px] text-[var(--text-muted)]">
                      {lv.fromDate} → {lv.toDate}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[9.5px] font-bold border ${
                        lv.status === 'Approved'
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-400/35'
                          : lv.status === 'Declined'
                          ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-400/35'
                          : 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-400/35'
                      }`}
                    >
                      {lv.status}
                    </span>
                  </div>
                  <p className="text-[11.5px] text-[var(--text-main)]">{lv.reason}</p>
                  <p className="text-[10px] text-[var(--text-muted)]">
                    Submitted {lv.submittedAt}
                    {lv.reviewedBy ? ` • Reviewed by ${lv.reviewedBy}` : ''}
                    {lv.adminNote ? ` — "${lv.adminNote}"` : ''}
                  </p>
                </div>
                {lv.status === 'Pending' && (
                  <button
                    type="button"
                    onClick={() => handleCancelLeave(lv.id)}
                    className="p-1.5 text-rose-500 hover:bg-rose-500/10 rounded-lg flex-shrink-0"
                    title="Cancel pending request"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
