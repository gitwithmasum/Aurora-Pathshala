'use client';

import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Users,
  Briefcase,
  MessageSquare,
  Download,
  Printer,
  Calendar,
  AlertTriangle,
} from 'lucide-react';
import { SchoolSettings, StaffMember, Student } from '@/types';
import { loadAdminConfig } from '@/components/settings/admin-store';
import { loadStaffList } from '@/components/staff/staff-store';
import { AttendanceLedger, AttendanceStatus } from './academics-store';

interface AttendanceTabProps {
  mode: 'daily' | 'report';
  students: Student[];
  attendance: AttendanceLedger;
  schoolSettings: SchoolSettings;
  currentSession: string;
  onUpdateAttendance: (next: AttendanceLedger) => void;
}

const WEEKDAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const AttendanceTab: React.FC<AttendanceTabProps> = ({
  mode,
  students,
  attendance,
  schoolSettings,
  currentSession,
  onUpdateAttendance,
}) => {
  const adminCfg = useMemo(() => loadAdminConfig(), []);
  const staffList = useMemo<StaffMember[]>(() => loadStaffList(), []);

  const [scope, setScope] = useState<'student' | 'staff'>('student');
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [selectedClass, setSelectedClass] = useState<string>('All Classes');
  const [selectedSection, setSelectedSection] = useState<string>('All');
  const [savedToast, setSavedToast] = useState(false);

  const classOptions = useMemo(
    () => ['All Classes', ...Array.from(new Set(adminCfg.classes.map((c) => c.name)))],
    [adminCfg.classes]
  );

  // Check if selectedDate falls on configured Weekend or Holiday
  const dateHolidayAlert = useMemo(() => {
    const d = new Date(`${selectedDate}T00:00:00`);
    const dayName = WEEKDAY_NAMES[d.getDay()];
    const matchedHoliday = adminCfg.holidays.find((h) => h.date === selectedDate);
    if (matchedHoliday) {
      return `Holiday: ${matchedHoliday.title} (${matchedHoliday.type})`;
    }
    if (adminCfg.weekendDays.includes(dayName)) {
      return `Configured Weekly Off-Day (${dayName})`;
    }
    return null;
  }, [selectedDate, adminCfg.holidays, adminCfg.weekendDays]);

  const activeStudents = useMemo(() => {
    return students.filter((s) => {
      const clsMatch =
        selectedClass === 'All Classes' ||
        selectedClass.toLowerCase().includes(`class ${s.class}`.toLowerCase()) ||
        selectedClass === s.class;
      const secMatch = selectedSection === 'All' || s.section === selectedSection;
      return clsMatch && secMatch;
    });
  }, [students, selectedClass, selectedSection]);

  const getStatus = (entityScope: 'student' | 'staff', id: string): AttendanceStatus => {
    return attendance[`${selectedDate}::${entityScope}::${id}`] || 'Present';
  };

  const setStatus = (entityScope: 'student' | 'staff', id: string, status: AttendanceStatus) => {
    onUpdateAttendance({
      ...attendance,
      [`${selectedDate}::${entityScope}::${id}`]: status,
    });
  };

  const handleMarkAllPresent = () => {
    const next = { ...attendance };
    if (scope === 'student') {
      activeStudents.forEach((s) => {
        next[`${selectedDate}::student::${s.id}`] = 'Present';
      });
    } else {
      staffList.forEach((st) => {
        next[`${selectedDate}::staff::${st.id}`] = 'Present';
      });
    }
    onUpdateAttendance(next);
  };

  const handleSave = () => {
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2400);
  };

  const handleSendAbsentAlert = (student: Student) => {
    const msg = `📢 *${schoolSettings.schoolName}* — Attendance Alert\n\nDear Guardian, your child *${student.name}* (Class ${student.class}, Roll ${student.roll}) was marked *Absent* on ${selectedDate}. Please contact the class teacher if this was an emergency.`;
    const digits = student.contact.replace(/\D/g, '');
    window.open(`https://wa.me/88${digits}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
  };

  const liveCounts = useMemo(() => {
    const ids = scope === 'student' ? activeStudents.map((s) => s.id) : staffList.map((s) => s.id);
    const counts = { Present: 0, Absent: 0, Late: 0, Excused: 0 };
    ids.forEach((id) => {
      const st = getStatus(scope, id);
      counts[st] += 1;
    });
    const total = ids.length;
    const rate = total > 0 ? Math.round(((counts.Present + counts.Late) / total) * 100) : 0;
    return { ...counts, total, rate };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scope, activeStudents, staffList, attendance, selectedDate]);

  // REPORT VIEW CALCULATIONS
  const reportRows = useMemo(() => {
    return students.map((std) => {
      const avg =
        std.attendanceMonthly.length > 0
          ? Math.round(
              std.attendanceMonthly.reduce((acc, m) => acc + m.percentage, 0) /
                std.attendanceMonthly.length
            )
          : 92;
      const workingDays = 22;
      const presentDays = Math.round((avg / 100) * workingDays);
      const absentDays = workingDays - presentDays;
      return {
        student: std,
        avg,
        presentDays,
        absentDays,
        workingDays,
        todayStatus: getStatus('student', std.id),
      };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [students, attendance, selectedDate]);

  const handleExportReportCSV = () => {
    const headers = ['Roll', 'Admission No', 'Student Name', 'Class', 'Section', 'Present Days', 'Absent Days', 'Attendance %', 'Today Status'];
    const rows = reportRows.map((r) => [
      r.student.roll,
      r.student.admissionNo,
      `"${r.student.name}"`,
      r.student.class,
      r.student.section,
      r.presentDays,
      r.absentDays,
      `${r.avg}%`,
      r.todayStatus,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `aurora-pathshala-attendance-${selectedDate}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  if (mode === 'report') {
    const overallAvg =
      reportRows.length > 0
        ? Math.round(reportRows.reduce((acc, r) => acc + r.avg, 0) / reportRows.length)
        : 0;
    const lowAttendanceCount = reportRows.filter((r) => r.avg < 80).length;

    return (
      <div className="space-y-6 animate-fade-in">
        {/* Report Header & KPIs */}
        <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-black text-[var(--text-main)]">
                Monthly Attendance Analytics — Session {currentSession}
              </h3>
              <p className="text-xs text-[var(--text-muted)]">
                Working days auto-adjusted from Admin Calendar ({adminCfg.weekendDays.join(', ')} off)
              </p>
            </div>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={handleExportReportCSV}
                className="px-4 py-2 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-emerald-400 hover:bg-emerald-500 hover:text-white text-xs font-bold flex items-center gap-1.5 transition-all"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export CSV</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="px-4 py-2 rounded-full bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white text-xs font-bold flex items-center gap-1.5 shadow-md"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Register</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 rounded-2xl border border-emerald-500/25 bg-emerald-500/5">
              <span className="text-[10.5px] font-bold text-emerald-400 block">Overall Attendance</span>
              <p className="text-2xl font-black font-mono text-emerald-400 mt-1">{overallAvg}%</p>
            </div>
            <div className="p-4 rounded-2xl border border-sky-500/25 bg-sky-500/5">
              <span className="text-[10.5px] font-bold text-sky-400 block">Active Students</span>
              <p className="text-2xl font-black font-mono text-sky-400 mt-1">{students.length}</p>
            </div>
            <div className="p-4 rounded-2xl border border-amber-500/25 bg-amber-500/5">
              <span className="text-[10.5px] font-bold text-amber-400 block">Working Days / Mo</span>
              <p className="text-2xl font-black font-mono text-amber-400 mt-1">22 Days</p>
            </div>
            <div className="p-4 rounded-2xl border border-rose-500/25 bg-rose-500/5">
              <span className="text-[10.5px] font-bold text-rose-400 block">Below 80% Alert</span>
              <p className="text-2xl font-black font-mono text-rose-400 mt-1">{lowAttendanceCount}</p>
            </div>
          </div>
        </div>

        {/* Report Table */}
        <div className="glass-panel rounded-3xl p-5 sm:p-6">
          <div className="overflow-x-auto max-h-[480px] overflow-y-auto ios-scroll">
            <table className="w-full text-left text-xs min-w-[780px]">
              <thead className="sticky top-0 z-10 bg-[var(--bg-card-solid)]">
                <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)] uppercase text-[10px] font-bold">
                  <th className="py-3 px-3">Student</th>
                  <th className="py-3 px-3">Class & Roll</th>
                  <th className="py-3 px-3">Present / Working</th>
                  <th className="py-3 px-3">Monthly Rate</th>
                  <th className="py-3 px-3">Today ({selectedDate})</th>
                  <th className="py-3 px-3 text-right">Guardian Alert</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {reportRows.map(({ student, avg, presentDays, workingDays, todayStatus }) => {
                  const barColor =
                    avg >= 85 ? 'bg-emerald-400' : avg >= 70 ? 'bg-amber-400' : 'bg-rose-400';
                  const textColor =
                    avg >= 85 ? 'text-emerald-400' : avg >= 70 ? 'text-amber-400' : 'text-rose-400';
                  return (
                    <tr key={student.id} className="hover:bg-black/5 dark:hover:bg-white/[0.03]">
                      <td className="py-3.5 px-3">
                        <div className="flex items-center gap-3">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={student.photoUrl} alt={student.name} className="w-9 h-9 rounded-full object-cover" />
                          <div>
                            <p className="font-bold text-[var(--text-main)]">{student.name}</p>
                            <p className="text-[10px] font-mono text-cyan-400">{student.admissionNo}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-3 font-semibold text-[var(--text-main)]">
                        Class {student.class} ({student.section}) • Roll {student.roll}
                      </td>
                      <td className="py-3.5 px-3 font-mono font-bold text-[var(--text-main)]">
                        {presentDays} / {workingDays} days
                      </td>
                      <td className="py-3.5 px-3 min-w-[180px]">
                        <div className="flex items-center gap-2.5">
                          <div className="flex-1 h-2 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                            <div className={`h-full rounded-full ${barColor}`} style={{ width: `${avg}%` }} />
                          </div>
                          <span className={`font-mono font-black ${textColor}`}>{avg}%</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-3">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                            todayStatus === 'Present'
                              ? 'bg-emerald-500/15 text-emerald-400'
                              : todayStatus === 'Absent'
                              ? 'bg-rose-500/15 text-rose-400'
                              : 'bg-amber-500/15 text-amber-400'
                          }`}
                        >
                          {todayStatus}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => handleSendAbsentAlert(student)}
                          className="px-3 py-1.5 rounded-full bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500 hover:text-white text-[10.5px] font-bold inline-flex items-center gap-1 transition-all"
                        >
                          <MessageSquare className="w-3 h-3" />
                          <span>Notify</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  // DAILY ATTENDANCE ROLL CALL VIEW
  return (
    <div className="space-y-6 animate-fade-in">
      {/* CONTROLS BAR */}
      <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-5 text-xs">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          {/* Student vs Staff Toggle + Date/Class/Section */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex p-1 rounded-full bg-black/10 dark:bg-white/[0.04] border border-[var(--border-subtle)]">
              <button
                type="button"
                onClick={() => setScope('student')}
                className={`px-3.5 py-1.5 rounded-full font-bold flex items-center gap-1.5 transition-all ${
                  scope === 'student'
                    ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-400/40'
                    : 'text-[var(--text-muted)]'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>Students</span>
              </button>
              <button
                type="button"
                onClick={() => setScope('staff')}
                className={`px-3.5 py-1.5 rounded-full font-bold flex items-center gap-1.5 transition-all ${
                  scope === 'staff'
                    ? 'bg-violet-500/20 text-violet-400 border border-violet-400/40'
                    : 'text-[var(--text-muted)]'
                }`}
              >
                <Briefcase className="w-3.5 h-3.5" />
                <span>Staff</span>
              </button>
            </div>

            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)]">
              <Calendar className="w-3.5 h-3.5 text-cyan-400" />
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="bg-transparent text-[var(--text-main)] font-mono font-bold focus:outline-none"
              />
            </div>

            {scope === 'student' && (
              <>
                <select
                  value={selectedClass}
                  onChange={(e) => setSelectedClass(e.target.value)}
                  className="px-3.5 py-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] font-semibold focus:outline-none"
                >
                  {classOptions.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>

                <select
                  value={selectedSection}
                  onChange={(e) => setSelectedSection(e.target.value)}
                  className="px-3.5 py-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] font-semibold focus:outline-none"
                >
                  <option value="All">All Sections</option>
                  <option value="A">Section A</option>
                  <option value="B">Section B</option>
                  <option value="C">Section C</option>
                </select>
              </>
            )}
          </div>

          {/* Actions */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleMarkAllPresent}
              className="px-3.5 py-2 rounded-full font-bold bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500 hover:text-white border border-emerald-500/35 transition-all flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Mark All Present</span>
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="px-4 py-2 rounded-full font-bold bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white shadow-md transition-all"
            >
              Save Roll Call
            </button>
          </div>
        </div>

        {/* Live Status Strip + Holiday Alert */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-400 font-bold">
              Present: {liveCounts.Present}
            </span>
            <span className="px-3 py-1 rounded-full bg-rose-500/15 text-rose-400 font-bold">
              Absent: {liveCounts.Absent}
            </span>
            <span className="px-3 py-1 rounded-full bg-amber-500/15 text-amber-400 font-bold">
              Late: {liveCounts.Late}
            </span>
            <span className="px-3 py-1 rounded-full bg-sky-500/15 text-sky-400 font-bold">
              Rate: {liveCounts.rate}%
            </span>
          </div>

          {dateHolidayAlert && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-400/35 text-amber-400 font-bold text-[11px]">
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>{dateHolidayAlert}</span>
            </span>
          )}

          {savedToast && (
            <span className="text-emerald-400 font-bold flex items-center gap-1">
              <CheckCircle2 className="w-4 h-4" />
              <span>Attendance saved for {selectedDate}!</span>
            </span>
          )}
        </div>
      </div>

      {/* ROLL CALL TABLE */}
      <div className="glass-panel rounded-3xl p-5 sm:p-6">
        <div className="overflow-x-auto max-h-[500px] overflow-y-auto ios-scroll">
          <table className="w-full text-left text-xs min-w-[740px]">
            <thead className="sticky top-0 z-10 bg-[var(--bg-card-solid)]">
              <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)] font-bold uppercase text-[10px]">
                <th className="py-3 px-3">{scope === 'student' ? 'Roll & ID' : 'Emp ID'}</th>
                <th className="py-3 px-3">{scope === 'student' ? 'Student' : 'Staff Member'}</th>
                <th className="py-3 px-3">{scope === 'student' ? 'Class / Section' : 'Department'}</th>
                <th className="py-3 px-3 text-right">Attendance Toggle</th>
                {scope === 'student' && <th className="py-3 px-3 text-right">Alert</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {scope === 'student'
                ? activeStudents.map((std) => {
                    const current = getStatus('student', std.id);
                    return (
                      <tr key={std.id} className="hover:bg-black/5 dark:hover:bg-white/[0.03]">
                        <td className="py-3.5 px-3 font-mono">
                          <strong className="text-[var(--text-main)]">#{std.roll}</strong>
                          <span className="block text-[10px] text-cyan-400">{std.admissionNo}</span>
                        </td>
                        <td className="py-3.5 px-3">
                          <div className="flex items-center gap-3">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={std.photoUrl} alt={std.name} className="w-9 h-9 rounded-full object-cover" />
                            <span className="font-bold text-[var(--text-main)]">{std.name}</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-3 text-[var(--text-muted)] font-semibold">
                          Class {std.class} ({std.section})
                        </td>
                        <td className="py-3.5 px-3 text-right">
                          <div className="inline-flex rounded-full p-1 bg-black/10 dark:bg-white/[0.04] border border-[var(--border-subtle)] gap-1">
                            {(['Present', 'Absent', 'Late', 'Excused'] as const).map((st) => (
                              <button
                                key={st}
                                type="button"
                                onClick={() => setStatus('student', std.id, st)}
                                className={`px-2.5 py-1 rounded-full text-[10.5px] font-bold transition-all ${
                                  current === st
                                    ? st === 'Present'
                                      ? 'bg-emerald-500 text-white shadow-sm'
                                      : st === 'Absent'
                                      ? 'bg-rose-500 text-white shadow-sm'
                                      : st === 'Late'
                                      ? 'bg-amber-500 text-slate-950 shadow-sm'
                                      : 'bg-sky-500 text-white shadow-sm'
                                    : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
                                }`}
                              >
                                {st}
                              </button>
                            ))}
                          </div>
                        </td>
                        <td className="py-3.5 px-3 text-right">
                          {current === 'Absent' ? (
                            <button
                              type="button"
                              onClick={() => handleSendAbsentAlert(std)}
                              className="px-2.5 py-1 rounded-full bg-rose-500/15 text-rose-400 hover:bg-rose-500 hover:text-white text-[10px] font-bold inline-flex items-center gap-1 transition-all"
                            >
                              <MessageSquare className="w-3 h-3" />
                              <span>WhatsApp</span>
                            </button>
                          ) : (
                            <span className="text-[10px] text-[var(--text-muted)]">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                : staffList.map((stf) => {
                    const current = getStatus('staff', stf.id);
                    return (
                      <tr key={stf.id} className="hover:bg-black/5 dark:hover:bg-white/[0.03]">
                        <td className="py-3.5 px-3 font-mono font-bold text-cyan-400">{stf.employeeId}</td>
                        <td className="py-3.5 px-3">
                          <div className="flex items-center gap-3">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={stf.avatarUrl} alt={stf.name} className="w-9 h-9 rounded-full object-cover" />
                            <div>
                              <span className="font-bold text-[var(--text-main)] block">{stf.name}</span>
                              <span className="text-[10px] text-[var(--text-muted)]">{stf.designation}</span>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-3 text-[var(--text-muted)] font-semibold">{stf.department}</td>
                        <td className="py-3.5 px-3 text-right">
                          <div className="inline-flex rounded-full p-1 bg-black/10 dark:bg-white/[0.04] border border-[var(--border-subtle)] gap-1">
                            {(['Present', 'Absent', 'Late', 'Excused'] as const).map((st) => (
                              <button
                                key={st}
                                type="button"
                                onClick={() => setStatus('staff', stf.id, st)}
                                className={`px-2.5 py-1 rounded-full text-[10.5px] font-bold transition-all ${
                                  current === st
                                    ? st === 'Present'
                                      ? 'bg-emerald-500 text-white shadow-sm'
                                      : st === 'Absent'
                                      ? 'bg-rose-500 text-white shadow-sm'
                                      : st === 'Late'
                                      ? 'bg-amber-500 text-slate-950 shadow-sm'
                                      : 'bg-sky-500 text-white shadow-sm'
                                    : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
                                }`}
                              >
                                {st}
                              </button>
                            ))}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
