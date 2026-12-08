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
} from 'lucide-react';
import { SchoolSettings } from '@/types';
import { useAcademic } from '@/lib/academic-context';
import { isFullAdminRole } from '@/lib/rbac';
import { loadAdminConfig } from '@/components/settings/admin-store';
import { loadStaffList } from '@/components/staff/staff-store';
import {
  CurriculumSubject,
  ROUTINE_DAYS,
  ROUTINE_PERIOD_PRESETS,
  RoutineDay,
  WeeklyClassRoutineSlot,
  getTodayRoutineDay,
  matchesTeacherRoutineSlot,
} from './academics-store';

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
  const { currentUser } = useAcademic();
  const isAdmin = isFullAdminRole(currentUser.role);
  const adminCfg = useMemo(() => loadAdminConfig(), []);
  const staffList = useMemo(() => loadStaffList(), []);

  const classSuggestions = useMemo(() => {
    const set = new Set<string>(adminCfg.classes.map((c) => c.name));
    weeklyRoutines.forEach((r) => set.add(r.className));
    if (set.size === 0) {
      ['Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10'].forEach((c) => set.add(c));
    }
    return Array.from(set);
  }, [adminCfg.classes, weeklyRoutines]);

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
  const [subjectName, setSubjectName] = useState<string>(subjects[0]?.name || 'Mathematics');
  const [teacherName, setTeacherName] = useState<string>(
    isAdmin ? teacherSuggestions[0] || 'Md. Karim' : currentUser.name
  );
  const [room, setRoom] = useState<string>('Room 201');
  const [toast, setToast] = useState<string | null>(null);

  const handlePresetChange = (label: string) => {
    setPeriodLabel(label);
    const preset = ROUTINE_PERIOD_PRESETS.find((p) => p.label === label);
    if (preset) {
      setStartTime(preset.startTime);
      setEndTime(preset.endTime);
    }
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

    const effTeacher = isAdmin ? teacherName : currentUser.name;
    const teacherClash = sameSlot.find(
      (s) => s.teacherName.trim().toLowerCase() === effTeacher.trim().toLowerCase()
    );
    if (teacherClash) {
      warnings.push(
        `Teacher Clash: ${effTeacher} is already assigned to ${teacherClash.className} (${teacherClash.subject}) on ${day} ${periodLabel}.`
      );
    }

    const classClash = sameSlot.find(
      (s) => s.className.trim().toLowerCase() === className.trim().toLowerCase()
    );
    if (classClash) {
      warnings.push(
        `Class Clash: ${className} already has ${classClash.subject} (${classClash.teacherName}) on ${day} ${periodLabel}.`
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
  }, [weeklyRoutines, editingId, day, periodLabel, isAdmin, teacherName, currentUser.name, className, room]);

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
    if (!className.trim() || !subjectName.trim()) return;
    const assignedTeacher = isAdmin ? teacherName.trim() || 'Faculty' : currentUser.name;
    const matchedStaff = staffList.find(
      (st) => st.name.trim().toLowerCase() === assignedTeacher.toLowerCase()
    );

    const slot: WeeklyClassRoutineSlot = {
      id: editingId || `wr-${isAdmin ? 'adm' : 't'}-${Date.now()}`,
      day,
      periodLabel: periodLabel.trim() || '1st Period',
      startTime: startTime.trim() || '08:30 AM',
      endTime: endTime.trim() || '09:15 AM',
      className: className.trim(),
      subject: subjectName.trim(),
      teacherName: assignedTeacher,
      teacherEmail: isAdmin ? matchedStaff?.email || undefined : currentUser.email,
      room: room.trim() || undefined,
      source: isAdmin ? 'admin' : 'teacher',
    };

    const next = editingId
      ? weeklyRoutines.map((r) => (r.id === editingId ? slot : r))
      : [...weeklyRoutines, slot];

    onUpdateWeeklyRoutines(next);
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
    setClassName(slot.className);
    setSubjectName(slot.subject);
    setTeacherName(slot.teacherName);
    setRoom(slot.room || '');
  };

  const handleDelete = (id: string) => {
    onUpdateWeeklyRoutines(weeklyRoutines.filter((s) => s.id !== id));
    if (editingId === id) resetForm();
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
              onClick={handlePrintMasterRoutine}
              className="px-4 py-2 rounded-full glass-pill text-xs font-bold text-[var(--text-main)] hover:border-[var(--primary)] flex items-center gap-1.5"
            >
              <Printer className="w-3.5 h-3.5 text-sky-500" />
              <span>Print A4 Routine</span>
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
            <select
              value={classFilter}
              onChange={(e) => setClassFilter(e.target.value)}
              className="px-3 py-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] font-semibold"
              aria-label="Filter routine by class"
            >
              <option value="All">All Classes</option>
              {classSuggestions.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            {isAdmin && (
              <select
                value={teacherFilter}
                onChange={(e) => setTeacherFilter(e.target.value)}
                className="px-3 py-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] font-semibold"
                aria-label="Filter routine by teacher"
              >
                <option value="All">All Teachers</option>
                {teacherSuggestions.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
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
          <select
            value={day}
            onChange={(e) => setDay(e.target.value as RoutineDay)}
            className="px-3.5 py-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] font-semibold"
            aria-label="Day of week"
          >
            {ROUTINE_DAYS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>

          <select
            value={periodLabel}
            onChange={(e) => handlePresetChange(e.target.value)}
            className="px-3.5 py-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] font-semibold"
            aria-label="Period"
          >
            {ROUTINE_PERIOD_PRESETS.map((p) => (
              <option key={p.label} value={p.label}>
                {p.label} ({p.startTime} – {p.endTime})
              </option>
            ))}
          </select>

          <input
            type="text"
            required
            value={startTime}
            onChange={(e) => setStartTime(e.target.value)}
            placeholder="Start Time (08:30 AM)"
            className="px-3.5 py-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] font-mono"
          />

          <input
            type="text"
            required
            value={endTime}
            onChange={(e) => setEndTime(e.target.value)}
            placeholder="End Time (09:15 AM)"
            className="px-3.5 py-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] font-mono"
          />

          <input
            type="text"
            required
            list="aurora-routine-classes"
            value={className}
            onChange={(e) => setClassName(e.target.value)}
            placeholder="Class & Section (e.g. Class 10)"
            className="px-3.5 py-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)]"
          />
          <datalist id="aurora-routine-classes">
            {classSuggestions.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>

          <input
            type="text"
            required
            list="aurora-routine-subjects"
            value={subjectName}
            onChange={(e) => setSubjectName(e.target.value)}
            placeholder="Subject (e.g. Mathematics)"
            className="px-3.5 py-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)]"
          />
          <datalist id="aurora-routine-subjects">
            {subjects.map((s) => (
              <option key={s.id} value={s.name} />
            ))}
          </datalist>

          {isAdmin ? (
            <>
              <input
                type="text"
                required
                list="aurora-routine-teachers"
                value={teacherName}
                onChange={(e) => setTeacherName(e.target.value)}
                placeholder="Assigned Teacher"
                className="px-3.5 py-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)]"
              />
              <datalist id="aurora-routine-teachers">
                {teacherSuggestions.map((t) => (
                  <option key={t} value={t} />
                ))}
              </datalist>
            </>
          ) : (
            <div className="px-3.5 py-2.5 rounded-2xl border border-[var(--border-subtle)] bg-black/[0.03] dark:bg-white/[0.04] text-[var(--text-muted)] font-semibold flex items-center gap-1.5 truncate">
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
              className="flex-1 min-w-0 px-3.5 py-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)]"
            />
            <button
              type="submit"
              className="px-4 py-2.5 rounded-2xl bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white font-black flex items-center justify-center gap-1.5 shadow-md flex-shrink-0"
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
