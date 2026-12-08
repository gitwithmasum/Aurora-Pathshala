'use client';

import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Users,
  Briefcase,
  MessageSquare,
  AlertTriangle,
} from 'lucide-react';
import { SchoolSettings, StaffMember, Student } from '@/types';
import { useAcademic } from '@/lib/academic-context';
import { isFullAdminRole } from '@/lib/rbac';
import { loadAdminConfig } from '@/components/settings/admin-store';
import { loadStaffList } from '@/components/staff/staff-store';
import { AttendanceLedger, AttendanceStatus } from './academics-store';
import { AttendanceReportStudio } from './AttendanceReportStudio';
import { GlassSelect } from '@/components/ui/GlassSelect';
import { GlassDatePicker } from '@/components/ui/GlassDatePicker';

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
  const { currentUser } = useAcademic();
  const canManageStaffAttendance = isFullAdminRole(currentUser.role);
  const adminCfg = useMemo(() => loadAdminConfig(), []);
  const staffList = useMemo<StaffMember[]>(() => loadStaffList(), []);

  const [scope, setScope] = useState<'student' | 'staff'>('student');
  const effectiveScope: 'student' | 'staff' = canManageStaffAttendance ? scope : 'student';
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [selectedMedium, setSelectedMedium] = useState<string>('All Mediums');
  const [selectedClass, setSelectedClass] = useState<string>('All Classes');
  const [selectedSection, setSelectedSection] = useState<string>('All');
  const [savedToast, setSavedToast] = useState(false);

  const mediumOptions = useMemo(() => {
    const fromCfg = (adminCfg.mediums || []).filter(Boolean);
    const fromStudents = students.map((s) => s.medium || 'Bangla Medium').filter(Boolean);
    return ['All Mediums', ...Array.from(new Set([...fromCfg, ...fromStudents]))];
  }, [adminCfg.mediums, students]);

  const classOptions = useMemo(
    () => [
      'All Classes',
      ...Array.from(
        new Set([...adminCfg.classes.map((c) => c.name), ...students.map((s) => `Class ${s.class}`)])
      ),
    ],
    [adminCfg.classes, students]
  );

  const sectionOptions = useMemo(() => {
    const secs = Array.from(new Set(students.map((s) => s.section).filter(Boolean))).sort();
    return [
      { value: 'All', label: 'All Sections' },
      ...(secs.length > 0 ? secs : ['A', 'B', 'C']).map((sec) => ({
        value: sec,
        label: `Section ${sec}`,
      })),
    ];
  }, [students]);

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
      const stMedium = s.medium || 'Bangla Medium';
      const medMatch =
        selectedMedium === 'All Mediums' ||
        stMedium.toLowerCase() === selectedMedium.toLowerCase();
      const clsMatch =
        selectedClass === 'All Classes' ||
        selectedClass.toLowerCase() === `class ${s.class}`.toLowerCase() ||
        selectedClass === s.class;
      const secMatch = selectedSection === 'All' || s.section === selectedSection;
      return medMatch && clsMatch && secMatch;
    });
  }, [students, selectedMedium, selectedClass, selectedSection]);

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
    if (effectiveScope === 'student') {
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
    // Commit all currently displayed roll-call statuses (including default 'Present') to the ledger
    const next: AttendanceLedger = { ...attendance };
    if (effectiveScope === 'student') {
      activeStudents.forEach((s) => {
        const key = `${selectedDate}::student::${s.id}`;
        if (!next[key]) next[key] = 'Present';
      });
    } else {
      staffList.forEach((st) => {
        const key = `${selectedDate}::staff::${st.id}`;
        if (!next[key]) next[key] = 'Present';
      });
    }
    onUpdateAttendance(next);
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2400);
  };

  const handleSendAbsentAlert = (student: Student) => {
    const msg = `📢 *${schoolSettings.schoolName}* — Attendance Alert\n\nDear Guardian, your child *${student.name}* (Class ${student.class}, Roll ${student.roll}) was marked *Absent* on ${selectedDate}. Please contact the class teacher if this was an emergency.`;
    const digits = student.contact.replace(/\D/g, '');
    window.open(`https://wa.me/88${digits}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
  };

  const liveCounts = useMemo(() => {
    const ids = effectiveScope === 'student' ? activeStudents.map((s) => s.id) : staffList.map((s) => s.id);
    const counts = { Present: 0, Absent: 0, Late: 0, Excused: 0 };
    ids.forEach((id) => {
      const st = getStatus(effectiveScope, id);
      counts[st] += 1;
    });
    const total = ids.length;
    const rate = total > 0 ? Math.round(((counts.Present + counts.Late) / total) * 100) : 0;
    return { ...counts, total, rate };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [effectiveScope, activeStudents, staffList, attendance, selectedDate]);

  if (mode === 'report') {
    return (
      <AttendanceReportStudio
        students={students}
        staffList={staffList}
        attendance={attendance}
        adminCfg={adminCfg}
        schoolSettings={schoolSettings}
        currentSession={currentSession}
        canManageStaffAttendance={canManageStaffAttendance}
      />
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
                  effectiveScope === 'student'
                    ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-400/40'
                    : 'text-[var(--text-muted)]'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>Students</span>
              </button>
              {canManageStaffAttendance && (
                <button
                  type="button"
                  onClick={() => setScope('staff')}
                  className={`px-3.5 py-1.5 rounded-full font-bold flex items-center gap-1.5 transition-all ${
                    effectiveScope === 'staff'
                      ? 'bg-violet-500/20 text-violet-400 border border-violet-400/40'
                      : 'text-[var(--text-muted)]'
                  }`}
                >
                  <Briefcase className="w-3.5 h-3.5" />
                  <span>Staff</span>
                </button>
              )}
            </div>

            <GlassDatePicker
              value={selectedDate}
              onChange={setSelectedDate}
              className="px-3.5 py-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-xs font-bold min-w-[155px]"
              ariaLabel="Select attendance date"
            />

            {effectiveScope === 'student' && (
              <>
                <GlassSelect
                  value={selectedMedium}
                  onChange={setSelectedMedium}
                  options={mediumOptions}
                  className="px-3.5 py-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] font-semibold min-w-[145px]"
                  ariaLabel="Filter by medium"
                />

                <GlassSelect
                  value={selectedClass}
                  onChange={setSelectedClass}
                  options={classOptions}
                  className="px-3.5 py-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] font-semibold min-w-[135px]"
                  ariaLabel="Filter by class"
                />

                <GlassSelect
                  value={selectedSection}
                  onChange={setSelectedSection}
                  options={sectionOptions}
                  className="px-3.5 py-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] font-semibold min-w-[130px]"
                  ariaLabel="Filter by section"
                />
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
                <th className="py-3 px-3">{effectiveScope === 'student' ? 'Roll & ID' : 'Emp ID'}</th>
                <th className="py-3 px-3">{effectiveScope === 'student' ? 'Student' : 'Staff Member'}</th>
                <th className="py-3 px-3">{effectiveScope === 'student' ? 'Class / Section' : 'Department'}</th>
                <th className="py-3 px-3 text-right">Attendance Toggle</th>
                {effectiveScope === 'student' && <th className="py-3 px-3 text-right">Alert</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {effectiveScope === 'student'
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
