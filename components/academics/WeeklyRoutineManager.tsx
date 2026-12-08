'use client';

import React, { useMemo, useState } from 'react';
import {
  CalendarDays,
  Clock,
  MapPin,
  Plus,
  Trash2,
  Edit3,
  Printer,
  AlertTriangle,
  UserCheck,
  X,
  Check,
  Download,
  Cloud,
} from 'lucide-react';
import { SchoolSettings } from '@/types';
import { useAcademic } from '@/lib/academic-context';
import { isFullAdminRole } from '@/lib/rbac';
import { loadAdminConfig } from '@/components/settings/admin-store';
import { loadStaffList } from '@/components/staff/staff-store';
import { GlassSelect } from '@/components/ui/GlassSelect';
import { GlassTimePicker } from '@/components/ui/GlassTimePicker';
import { flushPendingCloudSnapshots } from '@/lib/supabase/cloud-sync';
import { downloadWeeklyRoutinePdf, mapWeeklySlotsForPdf } from '@/lib/routine-pdf';
import {
  CurriculumSubject,
  ROUTINE_DAYS,
  ROUTINE_PERIOD_PRESETS,
  RoutineDay,
  WeeklyClassRoutineSlot,
  getTodayRoutineDay,
  matchesTeacherRoutineSlot,
} from './academics-store';

const CUSTOM_OPT = '__custom__';
const GLASS_FIELD_CLS =
  'w-full px-3.5 py-2.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] text-xs font-semibold';
const FILTER_PILL_CLS =
  'px-3.5 py-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] text-xs font-semibold min-w-[140px]';

interface WeeklyRoutineManagerProps {
  weeklyRoutines: WeeklyClassRoutineSlot[];
  subjects: CurriculumSubject[];
  schoolSettings: SchoolSettings;
  currentSession: string;
  onUpdateWeeklyRoutines: (next: WeeklyClassRoutineSlot[]) => void;
}

function escHtml(val?: string | number | null): string {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export const WeeklyRoutineManager: React.FC<WeeklyRoutineManagerProps> = ({
  weeklyRoutines,
  subjects,
  schoolSettings,
  currentSession,
  onUpdateWeeklyRoutines,
}) => {
  const { currentUser, students } = useAcademic();
  const isAdmin = isFullAdminRole(currentUser.role);
  const adminCfg = useMemo(() => loadAdminConfig(), []);
  const staffList = useMemo(() => loadStaffList(), []);

  const classSuggestions = useMemo(() => {
    const set = new Set<string>(adminCfg.classes.map((c) => c.name));
    students.forEach((st) => {
      if (st.class) {
        set.add(st.section ? `Class ${st.class} (${st.section})` : `Class ${st.class}`);
      }
    });
    weeklyRoutines.forEach((r) => set.add(r.className));
    if (set.size === 0) {
      ['Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10'].forEach((c) => set.add(c));
    }
    return Array.from(set);
  }, [adminCfg.classes, students, weeklyRoutines]);

  const subjectSuggestions = useMemo(() => {
    const set = new Set<string>();
    subjects.forEach((s) => s.name && set.add(s.name));
    weeklyRoutines.forEach((r) => r.subject && set.add(r.subject));
    if (set.size === 0) {
      ['Bengali', 'English', 'Mathematics', 'Physics', 'Chemistry', 'ICT & Computing'].forEach(
        (s) => set.add(s)
      );
    }
    return Array.from(set);
  }, [subjects, weeklyRoutines]);

  const teacherSuggestions = useMemo(() => {
    const set = new Set<string>();
    staffList.forEach((s) => set.add(s.name));
    subjects.forEach((s) => {
      if (s.teacher) set.add(s.teacher);
    });
    weeklyRoutines.forEach((r) => {
      if (r.teacherName) set.add(r.teacherName);
    });
    if (currentUser.name) set.add(currentUser.name);
    return Array.from(set);
  }, [staffList, subjects, weeklyRoutines, currentUser.name]);

  const todayDay = useMemo(() => getTodayRoutineDay(), []);
  const [selectedDay, setSelectedDay] = useState<RoutineDay | 'All'>(todayDay);
  const [classFilter, setClassFilter] = useState<string>('All');
  const [teacherFilter, setTeacherFilter] = useState<string>('All');
  const [onlyMine, setOnlyMine] = useState<boolean>(!isAdmin);

  // Builder form state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [day, setDay] = useState<RoutineDay>(todayDay);
  const [periodLabel, setPeriodLabel] = useState<string>(ROUTINE_PERIOD_PRESETS[0].label);
  const [startTime, setStartTime] = useState<string>(ROUTINE_PERIOD_PRESETS[0].startTime);
  const [endTime, setEndTime] = useState<string>(ROUTINE_PERIOD_PRESETS[0].endTime);
  const [className, setClassName] = useState<string>(classSuggestions[0] || 'Class 10');
  const [customClassName, setCustomClassName] = useState<string>('');
  const [subjectName, setSubjectName] = useState<string>(subjectSuggestions[0] || 'Mathematics');
  const [customSubjectName, setCustomSubjectName] = useState<string>('');
  const [teacherName, setTeacherName] = useState<string>(
    isAdmin ? teacherSuggestions[0] || 'Md. Karim' : currentUser.name
  );
  const [customTeacherName, setCustomTeacherName] = useState<string>('');
  const [room, setRoom] = useState<string>('Room 201');
  const [toast, setToast] = useState<string | null>(null);
  const [downloadingPdf, setDownloadingPdf] = useState<boolean>(false);
  const [syncingNow, setSyncingNow] = useState<boolean>(false);

  const resolvedClassInput = (className === CUSTOM_OPT ? customClassName : className).trim();
  const resolvedSubjectInput = (subjectName === CUSTOM_OPT ? customSubjectName : subjectName).trim();
  const resolvedTeacherInput = (
    isAdmin ? (teacherName === CUSTOM_OPT ? customTeacherName : teacherName) : currentUser.name
  ).trim();

  const handlePresetChange = (label: string) => {
    setPeriodLabel(label);
  };

  // Smart Double-Booking Conflict Warning (Teacher / Room / Class)
  const conflictWarnings = useMemo(() => {
    const warnings: string[] = [];
    const sameSlot = weeklyRoutines.filter(
      (s) =>
        s.id !== editingId &&
        s.day === day &&
        s.periodLabel.trim().toLowerCase() === periodLabel.trim().toLowerCase()
    );
    if (sameSlot.length === 0) return warnings;

    const effTeacher = resolvedTeacherInput;
    const teacherClash = sameSlot.find(
      (s) => s.teacherName.trim().toLowerCase() === effTeacher.trim().toLowerCase()
    );
    if (teacherClash) {
      warnings.push(
        `Teacher Clash: ${effTeacher} is already assigned to ${teacherClash.className} (${teacherClash.subject}) on ${day} ${periodLabel}.`
      );
    }

    const classClash = sameSlot.find(
      (s) => s.className.trim().toLowerCase() === resolvedClassInput.toLowerCase()
    );
    if (classClash) {
      warnings.push(
        `Class Clash: ${resolvedClassInput} already has ${classClash.subject} (${classClash.teacherName}) on ${day} ${periodLabel}.`
      );
    }

    if (room.trim()) {
      const roomClash = sameSlot.find(
        (s) => (s.room || '').trim().toLowerCase() === room.trim().toLowerCase()
      );
      if (roomClash) {
        warnings.push(
          `Room Clash: ${room} is already booked for ${roomClash.className} on ${day} ${periodLabel}.`
        );
      }
    }
    return warnings;
  }, [weeklyRoutines, editingId, day, periodLabel, resolvedTeacherInput, resolvedClassInput, room]);

  const filteredSlots = useMemo(() => {
    return weeklyRoutines
      .filter((s) => {
        if (selectedDay !== 'All' && s.day !== selectedDay) return false;
        if (classFilter !== 'All' && s.className !== classFilter) return false;
        if (teacherFilter !== 'All' && s.teacherName !== teacherFilter) return false;
        if (onlyMine && !matchesTeacherRoutineSlot(s, currentUser.name, currentUser.email)) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        const dayDiff = ROUTINE_DAYS.indexOf(a.day) - ROUTINE_DAYS.indexOf(b.day);
        if (dayDiff !== 0) return dayDiff;
        return a.periodLabel.localeCompare(b.periodLabel, undefined, { numeric: true });
      });
  }, [weeklyRoutines, selectedDay, classFilter, teacherFilter, onlyMine, currentUser.name, currentUser.email]);

  const resetForm = () => {
    setEditingId(null);
    setDay(selectedDay === 'All' ? todayDay : selectedDay);
    setPeriodLabel(ROUTINE_PERIOD_PRESETS[0].label);
    setStartTime(ROUTINE_PERIOD_PRESETS[0].startTime);
    setEndTime(ROUTINE_PERIOD_PRESETS[0].endTime);
    setRoom('Room 201');
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!resolvedClassInput || !resolvedSubjectInput) return;
    const assignedTeacher = resolvedTeacherInput || 'Faculty';
    const matchedStaff = staffList.find(
      (st) => st.name.trim().toLowerCase() === assignedTeacher.toLowerCase()
    );

    const slot: WeeklyClassRoutineSlot = {
      id: editingId || `wr-${isAdmin ? 'adm' : 't'}-${Date.now()}`,
      day,
      periodLabel: periodLabel.trim() || '1st Period',
      startTime: startTime.trim() || '08:30 AM',
      endTime: endTime.trim() || '09:15 AM',
      className: resolvedClassInput,
      subject: resolvedSubjectInput,
      teacherName: assignedTeacher,
      teacherEmail: isAdmin ? matchedStaff?.email || undefined : currentUser.email,
      room: room.trim() || undefined,
      source: isAdmin ? 'admin' : 'teacher',
    };

    const next = editingId
      ? weeklyRoutines.map((r) => (r.id === editingId ? slot : r))
      : [...weeklyRoutines, slot];

    onUpdateWeeklyRoutines(next);
    window.setTimeout(() => {
      void flushPendingCloudSnapshots();
    }, 60);
    setSelectedDay(day);
    setToast(
      editingId
        ? `Updated ${day} • ${slot.periodLabel} (${slot.className})`
        : isAdmin
        ? `Published official ${day} • ${slot.periodLabel} to Teacher & Student portals!`
        : `Added ${day} • ${slot.periodLabel} to your personal routine!`
    );
    window.setTimeout(() => setToast(null), 3200);
    resetForm();
  };

  const handleEdit = (slot: WeeklyClassRoutineSlot) => {
    setEditingId(slot.id);
    setDay(slot.day);
    setPeriodLabel(slot.periodLabel);
    setStartTime(slot.startTime);
    setEndTime(slot.endTime);
    if (classSuggestions.includes(slot.className)) {
      setClassName(slot.className);
      setCustomClassName('');
    } else {
      setClassName(CUSTOM_OPT);
      setCustomClassName(slot.className);
    }
    if (subjectSuggestions.includes(slot.subject)) {
      setSubjectName(slot.subject);
      setCustomSubjectName('');
    } else {
      setSubjectName(CUSTOM_OPT);
      setCustomSubjectName(slot.subject);
    }
    if (teacherSuggestions.includes(slot.teacherName)) {
      setTeacherName(slot.teacherName);
      setCustomTeacherName('');
    } else {
      setTeacherName(CUSTOM_OPT);
      setCustomTeacherName(slot.teacherName);
    }
    setRoom(slot.room || '');
  };

  const handleDelete = (id: string) => {
    onUpdateWeeklyRoutines(weeklyRoutines.filter((s) => s.id !== id));
    window.setTimeout(() => {
      void flushPendingCloudSnapshots();
    }, 60);
    if (editingId === id) resetForm();
  };

  const handleSaveAndSyncNow = async () => {
    setSyncingNow(true);
    onUpdateWeeklyRoutines([...weeklyRoutines]);
    await new Promise((r) => setTimeout(r, 80));
    await flushPendingCloudSnapshots();
    setSyncingNow(false);
    setToast('Master Weekly Routine saved & synced live to Teacher and Student Portals!');
    window.setTimeout(() => setToast(null), 3000);
  };

  const handleDownloadPdf = async () => {
    setDownloadingPdf(true);
    try {
      const scopeLabel =
        classFilter !== 'All'
          ? classFilter
          : teacherFilter !== 'All'
          ? teacherFilter
          : isAdmin
          ? 'All Classes'
          : currentUser.name;
      await downloadWeeklyRoutinePdf({
        mode: isAdmin ? 'admin' : 'teacher',
        title: isAdmin ? 'MASTER WEEKLY CLASS ROUTINE' : 'FACULTY WEEKLY TEACHING ROUTINE',
        subtitle: scopeLabel,
        schoolSettings,
        currentSession,
        slots: mapWeeklySlotsForPdf(filteredSlots),
        daysOrder: selectedDay === 'All' ? ROUTINE_DAYS : [selectedDay],
        fileName: `${isAdmin ? 'Master-Routine' : 'Faculty-Routine'}-${scopeLabel}-${currentSession}`,
      });
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handlePrintMasterRoutine = () => {
    if (typeof window === 'undefined') return;
    const daysToPrint = selectedDay === 'All' ? ROUTINE_DAYS : [selectedDay];
    const sections = daysToPrint
      .map((d) => {
        const items = filteredSlots.filter((s) => s.day === d);
        if (items.length === 0) return '';
        const rows = items
          .map(
            (s, i) => `
          <tr style="background:${i % 2 === 1 ? '#f8fafc' : '#fff'};border-top:1px solid #e2e8f0;">
            <td style="padding:7px 10px;font-weight:700;">${escHtml(s.periodLabel)}</td>
            <td style="padding:7px 10px;font-family:ui-monospace,monospace;">${escHtml(s.startTime)} – ${escHtml(s.endTime)}</td>
            <td style="padding:7px 10px;font-weight:700;">${escHtml(s.className)}</td>
            <td style="padding:7px 10px;">${escHtml(s.subject)}</td>
            <td style="padding:7px 10px;font-weight:600;">${escHtml(s.teacherName)}</td>
            <td style="padding:7px 10px;color:#475569;">${escHtml(s.room || '—')}</td>
          </tr>`
          )
          .join('');
        return `
          <h3 style="margin:14px 0 6px;font-size:12.5px;font-weight:900;color:#063D3A;text-transform:uppercase;letter-spacing:0.06em;">${escHtml(d)} (${items.length})</h3>
          <table style="width:100%;border-collapse:collapse;font-size:11px;border:1px solid #cbd5e1;">
            <thead><tr style="background:#063D3A;color:#fff;"><th style="padding:7px 10px;text-align:left;">Period</th><th style="padding:7px 10px;text-align:left;">Time</th><th style="padding:7px 10px;text-align:left;">Class</th><th style="padding:7px 10px;text-align:left;">Subject</th><th style="padding:7px 10px;text-align:left;">Teacher</th><th style="padding:7px 10px;text-align:left;">Room</th></tr></thead>
            <tbody>${rows}</tbody>
          </table>`;
      })
      .filter(Boolean)
      .join('');

    const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${escHtml(schoolSettings.schoolName)} — Weekly Class Routine</title>
  <style>
    @page { size: A4 portrait; margin: 0; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    body { margin: 0; padding: 15mm 14mm; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #0f172a; }
  </style>
</head>
<body>
  <div style="max-width:740px;margin:0 auto;border:1.5px solid #cbd5e1;border-radius:16px;overflow:hidden;">
    <div style="background:#063D3A;color:#fff;padding:18px 22px;border-bottom:4px solid #f59e0b;">
      <h1 style="margin:0;font-size:19px;font-weight:900;text-transform:uppercase;">${escHtml(schoolSettings.schoolName)}</h1>
      <p style="margin:4px 0 0;font-size:12px;color:#fcd34d;font-weight:700;">Master Weekly Class Routine • Session ${escHtml(currentSession)}</p>
    </div>
    <div style="padding:14px 22px 22px;">${sections || '<p style="text-align:center;color:#64748b;padding:24px;">No periods scheduled.</p>'}</div>
  </div>
  <script>window.onload=function(){setTimeout(function(){window.print();},250);};</script>
</body>
</html>`;
    const popup = window.open('', '_blank', 'width=860,height=920');
    if (popup) {
      popup.document.open();
      popup.document.write(html);
      popup.document.close();
    }
  };

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Header + Filters */}
      <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-black text-[var(--text-main)] flex items-center gap-2">
              <CalendarDays className="w-5 h-5 text-sky-500" />
              <span>
                {isAdmin
                  ? 'Master Weekly Class Routine (Admin Sync)'
                  : 'Weekly Class Timetable & Personal Schedule'}
              </span>
            </h3>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              {isAdmin
                ? 'Schedule day-by-day periods for classes & teachers — syncs live to Teacher Portal & Student Portal'
                : 'Official campus timetable synced from Admin + manage your own day-by-day class slots'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-1 rounded-full text-[10.5px] font-bold bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border border-emerald-400/30 inline-flex items-center gap-1">
              <Cloud className="w-3 h-3" />
              <span>Auto-Saved</span>
            </span>
            {!isAdmin && (
              <button
                type="button"
                onClick={() => setOnlyMine((p) => !p)}
                className={`px-3.5 py-2 rounded-full text-xs font-bold border transition-all ${
                  onlyMine
                    ? 'bg-emerald-600 text-white border-transparent shadow-sm'
                    : 'glass-pill text-[var(--text-main)]'
                }`}
              >
                {onlyMine ? 'Showing: My Classes' : 'Showing: All Classes'}
              </button>
            )}
            <button
              type="button"
              onClick={() => void handleSaveAndSyncNow()}
              disabled={syncingNow}
              className="px-3.5 py-2 rounded-full glass-pill text-xs font-bold text-[var(--text-main)] hover:border-emerald-400 flex items-center gap-1.5 disabled:opacity-50"
            >
              <Check className="w-3.5 h-3.5 text-emerald-500" />
              <span>{syncingNow ? 'Syncing...' : 'Save & Sync'}</span>
            </button>
            <button
              type="button"
              onClick={() => void handleDownloadPdf()}
              disabled={downloadingPdf}
              className="px-4 py-2 rounded-full bg-gradient-to-r from-emerald-600 to-teal-500 hover:brightness-110 text-white text-xs font-black shadow-md flex items-center gap-1.5 disabled:opacity-50 transition-all"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{downloadingPdf ? 'Generating...' : 'Download PDF'}</span>
            </button>
            <button
              type="button"
              onClick={handlePrintMasterRoutine}
              className="px-4 py-2 rounded-full glass-pill text-xs font-bold text-[var(--text-main)] hover:border-[var(--primary)] flex items-center gap-1.5"
            >
              <Printer className="w-3.5 h-3.5 text-sky-500" />
              <span>Print A4</span>
            </button>
          </div>
        </div>

        {/* Day Pills + Class / Teacher Filter */}
        <div className="flex flex-wrap items-center justify-between gap-3">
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
              All Week ({weeklyRoutines.length})
            </button>
            {ROUTINE_DAYS.map((d) => {
              const cnt = weeklyRoutines.filter((s) => s.day === d).length;
              const isToday = d === todayDay;
              const active = selectedDay === d;
              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => {
                    setSelectedDay(d);
                    if (!editingId) setDay(d);
                  }}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-all flex items-center gap-1.5 ${
                    active
                      ? 'bg-[var(--primary)] text-white border-transparent shadow-sm'
                      : isToday
                      ? 'border-emerald-400/50 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                      : 'glass-pill text-[var(--text-main)]'
                  }`}
                >
                  <span>{d.slice(0, 3)}</span>
                  {cnt > 0 && <span className="text-[10px] font-mono opacity-80">{cnt}</span>}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <GlassSelect
              value={classFilter}
              onChange={setClassFilter}
              options={[
                { value: 'All', label: 'All Classes' },
                ...classSuggestions.map((c) => ({ value: c, label: c })),
              ]}
              className={FILTER_PILL_CLS}
              ariaLabel="Filter routine by class"
            />
            {isAdmin && (
              <GlassSelect
                value={teacherFilter}
                onChange={setTeacherFilter}
                options={[
                  { value: 'All', label: 'All Teachers' },
                  ...teacherSuggestions.map((t) => ({ value: t, label: t })),
                ]}
                className={FILTER_PILL_CLS}
                ariaLabel="Filter routine by teacher"
              />
            )}
          </div>
        </div>
      </div>

      {/* Add / Edit Class Period Form */}
      <form
        onSubmit={handleSave}
        className="glass-panel rounded-3xl p-5 sm:p-6 space-y-3.5 text-xs"
      >
        <div className="flex items-center justify-between gap-2">
          <h4 className="text-sm font-black text-[var(--text-main)] flex items-center gap-2">
            <Plus className="w-4 h-4 text-[var(--primary)]" />
            <span>
              {editingId
                ? 'Edit Class Period'
                : isAdmin
                ? 'Assign Official Class Period (Syncs to Teacher & Student Portals)'
                : 'Add Manual Class Period to My Routine'}
            </span>
          </h4>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs font-bold text-rose-500 hover:underline flex items-center gap-1"
            >
              <X className="w-3.5 h-3.5" />
              <span>Cancel</span>
            </button>
          )}
        </div>

        {toast && (
          <div className="px-3.5 py-2 rounded-2xl bg-emerald-500/12 border border-emerald-400/35 text-emerald-700 dark:text-emerald-300 font-bold flex items-center gap-2">
            <Check className="w-3.5 h-3.5" />
            <span>{toast}</span>
          </div>
        )}

        {conflictWarnings.length > 0 && (
          <div className="p-3 rounded-2xl bg-amber-500/12 border border-amber-400/40 text-amber-700 dark:text-amber-200 space-y-1">
            {conflictWarnings.map((w) => (
              <p key={w} className="font-bold flex items-center gap-1.5 text-[11px]">
                <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0 text-amber-500" />
                <span>{w}</span>
              </p>
            ))}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          <GlassSelect
            value={day}
            onChange={(v) => setDay(v as RoutineDay)}
            options={ROUTINE_DAYS}
            className={GLASS_FIELD_CLS}
            ariaLabel="Day of week"
          />

          <GlassSelect
            value={periodLabel}
            onChange={handlePresetChange}
            options={ROUTINE_PERIOD_PRESETS.map((p) => p.label)}
            className={GLASS_FIELD_CLS}
            ariaLabel="Period"
          />

          <GlassTimePicker
            label="Start"
            value={startTime}
            onChange={setStartTime}
            className={GLASS_FIELD_CLS}
            ariaLabel="Class start time"
          />

          <GlassTimePicker
            label="End"
            value={endTime}
            onChange={setEndTime}
            className={GLASS_FIELD_CLS}
            ariaLabel="Class end time"
          />

          <div className="space-y-1.5">
            <GlassSelect
              value={className}
              onChange={setClassName}
              options={[
                ...classSuggestions.map((c) => ({ value: c, label: c })),
                { value: CUSTOM_OPT, label: '+ Type Custom Class...' },
              ]}
              className={GLASS_FIELD_CLS}
              placeholder="Select Class..."
              ariaLabel="Select class"
            />
            {className === CUSTOM_OPT && (
              <input
                type="text"
                required
                value={customClassName}
                onChange={(e) => setCustomClassName(e.target.value)}
                placeholder="Type class (e.g. Class 10 A)"
                className={GLASS_FIELD_CLS}
              />
            )}
          </div>

          <div className="space-y-1.5">
            <GlassSelect
              value={subjectName}
              onChange={setSubjectName}
              options={[
                ...subjectSuggestions.map((s) => ({ value: s, label: s })),
                { value: CUSTOM_OPT, label: '+ Type Custom Subject...' },
              ]}
              className={GLASS_FIELD_CLS}
              placeholder="Select Subject..."
              ariaLabel="Select subject"
            />
            {subjectName === CUSTOM_OPT && (
              <input
                type="text"
                required
                value={customSubjectName}
                onChange={(e) => setCustomSubjectName(e.target.value)}
                placeholder="Type subject..."
                className={GLASS_FIELD_CLS}
              />
            )}
          </div>

          {isAdmin ? (
            <div className="space-y-1.5">
              <GlassSelect
                value={teacherName}
                onChange={setTeacherName}
                options={[
                  ...teacherSuggestions.map((t) => ({ value: t, label: t })),
                  { value: CUSTOM_OPT, label: '+ Type Custom Teacher...' },
                ]}
                className={GLASS_FIELD_CLS}
                placeholder="Select Teacher..."
                ariaLabel="Assigned Teacher"
              />
              {teacherName === CUSTOM_OPT && (
                <input
                  type="text"
                  required
                  value={customTeacherName}
                  onChange={(e) => setCustomTeacherName(e.target.value)}
                  placeholder="Type teacher name..."
                  className={GLASS_FIELD_CLS}
                />
              )}
            </div>
          ) : (
            <div className="px-3.5 py-2.5 rounded-full border border-[var(--border-subtle)] bg-black/[0.03] dark:bg-white/[0.04] text-[var(--text-muted)] font-semibold flex items-center gap-1.5 truncate">
              <UserCheck className="w-3.5 h-3.5 text-emerald-500 flex-shrink-0" />
              <span className="truncate">{currentUser.name}</span>
            </div>
          )}

          <div className="flex gap-2">
            <input
              type="text"
              value={room}
              onChange={(e) => setRoom(e.target.value)}
              placeholder="Room 201"
              className={`flex-1 min-w-0 ${GLASS_FIELD_CLS}`}
            />
            <button
              type="submit"
              className="px-4 py-2.5 rounded-full bg-gradient-to-r from-[var(--primary)] to-sky-600 hover:brightness-110 text-white font-black flex items-center justify-center gap-1.5 shadow-md flex-shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{editingId ? 'Save' : 'Add'}</span>
            </button>
          </div>
        </div>
      </form>

      {/* Scheduled Periods List */}
      <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-3.5">
        <h4 className="text-sm font-black text-[var(--text-main)]">
          Scheduled Class Periods ({filteredSlots.length})
        </h4>
        {filteredSlots.length === 0 ? (
          <div className="p-8 rounded-2xl border border-dashed border-[var(--border-strong)] text-center space-y-1">
            <CalendarDays className="w-7 h-7 text-sky-500/70 mx-auto" />
            <p className="text-xs font-bold text-[var(--text-main)]">
              No periods scheduled for {selectedDay === 'All' ? 'these filters' : selectedDay} yet
            </p>
            <p className="text-[11px] text-[var(--text-muted)]">
              Use the form above to add periods by day and time slot.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {filteredSlots.map((slot) => {
              const canModify =
                isAdmin ||
                (slot.source === 'teacher' &&
                  matchesTeacherRoutineSlot(slot, currentUser.name, currentUser.email));
              return (
                <div
                  key={slot.id}
                  className="p-4 rounded-2xl bg-black/[0.025] dark:bg-white/[0.04] border border-[var(--border-subtle)] flex items-start justify-between gap-3 text-xs"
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
                        {slot.source === 'admin' ? 'Official' : 'Teacher Added'}
                      </span>
                    </div>
                    <p className="font-black text-[var(--text-main)] text-[13px]">
                      {slot.className} • {slot.subject}
                    </p>
                    <p className="text-[11px] text-[var(--text-muted)] flex flex-wrap items-center gap-2">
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
                    <p className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                      <UserCheck className="w-3 h-3" />
                      <span>{slot.teacherName}</span>
                    </p>
                  </div>

                  {canModify && (
                    <div className="flex items-center gap-1 flex-shrink-0">
                      <button
                        type="button"
                        onClick={() => handleEdit(slot)}
                        className="p-1.5 text-sky-500 hover:bg-sky-500/10 rounded-lg"
                        title="Edit slot"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(slot.id)}
                        className="p-1.5 text-rose-500 hover:bg-rose-500/10 rounded-lg"
                        title="Delete slot"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
