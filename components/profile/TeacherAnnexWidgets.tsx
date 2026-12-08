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
} from 'lucide-react';
import { Student } from '@/types';
import { loadAcademicsBundle } from '@/components/academics/academics-store';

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
  schoolName: string;
  assignedClasses: string[];
  assignedSubjects: string[];
}> = ({ teacherKey, teacherName, schoolName, assignedClasses, assignedSubjects }) => {
  const storageKey = `aurora-teacher-lesson-diary-v1::${teacherKey}`;
  const [entries, setEntries] = useState<LessonDiaryEntry[]>([]);
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [className, setClassName] = useState(assignedClasses[0] || 'Class 10 (A)');
  const [subject, setSubject] = useState(assignedSubjects[0] || 'Mathematics');
  const [topic, setTopic] = useState('');
  const [homework, setHomework] = useState('');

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
    if (!topic.trim()) return;
    const item: LessonDiaryEntry = {
      id: `ld-${Date.now()}`,
      date,
      className: className.trim() || 'Class',
      subject: subject.trim() || 'Subject',
      topic: topic.trim(),
      homework: homework.trim(),
    };
    persist([item, ...entries]);
    setTopic('');
    setHomework('');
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
    <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-black text-[var(--text-main)] flex items-center gap-2">
            <NotebookPen className="w-4 h-4 text-emerald-500" />
            <span>Daily Lesson Plan &amp; Class Diary ({entries.length})</span>
          </h3>
          <p className="text-[11px] text-[var(--text-muted)]">
            Track daily chapters covered and homework assigned for your classes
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
          className="px-3 py-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)]"
        />
        <input
          type="text"
          value={className}
          onChange={(e) => setClassName(e.target.value)}
          placeholder="Class (e.g., Class 10 A)"
          className="px-3 py-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)]"
        />
        <input
          type="text"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="Subject"
          className="px-3 py-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)]"
        />
        <input
          type="text"
          required
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          placeholder="Chapter / Topic taught..."
          className="px-3 py-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)]"
        />
        <input
          type="text"
          value={homework}
          onChange={(e) => setHomework(e.target.value)}
          placeholder="Homework / Exercise assigned (optional)"
          className="sm:col-span-2 lg:col-span-3 px-3 py-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)]"
        />
        <button
          type="submit"
          className="py-2 px-4 rounded-2xl bg-[var(--primary)] text-white font-black flex items-center justify-center gap-1.5 hover:brightness-110 transition-all"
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
                onClick={() => persist(entries.filter((x) => x.id !== item.id))}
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
  );
};
