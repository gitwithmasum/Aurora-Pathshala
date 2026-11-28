'use client';

import React, { useState } from 'react';
import { CalendarCheck, Award, BookOpen, CheckCircle, XCircle, Clock, AlertCircle } from 'lucide-react';
import { useAcademic } from '@/lib/academic-context';
import { sampleExamsList } from '@/lib/data/initial-data';

export const AcademicsView: React.FC = () => {
  const { students, currentSession } = useAcademic();
  const [activeTab, setActiveTab] = useState<'attendance' | 'marks' | 'exams'>('attendance');

  // Attendance state
  const [attendanceDate, setAttendanceDate] = useState(new Date().toISOString().split('T')[0]);
  const [selectedClass, setSelectedClass] = useState('10');
  const [selectedSection, setSelectedSection] = useState('A');
  const [attendanceRecords, setAttendanceRecords] = useState<Record<string, 'Present' | 'Absent' | 'Late' | 'Excused'>>({
    'std-002': 'Present', // Raj Kumar
    'std-001': 'Present',
    'std-003': 'Late',
  });

  const handleMarkAllPresent = () => {
    const updated: Record<string, 'Present'> = {};
    students.forEach((s) => {
      updated[s.id] = 'Present';
    });
    setAttendanceRecords(updated);
  };

  const setStudentStatus = (id: string, status: 'Present' | 'Absent' | 'Late' | 'Excused') => {
    setAttendanceRecords((prev) => ({ ...prev, [id]: status }));
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header and Subtabs */}
      <div className="glass-panel rounded-3xl p-5 sm:p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <h2 className="text-lg sm:text-xl font-black text-[var(--text-main)] flex items-center gap-2">
            <CalendarCheck className="w-5 h-5 text-[var(--primary)]" />
            <span>Academics & Attendance Hub</span>
          </h2>
          <p className="text-xs text-[var(--text-muted)]">
            Session {currentSession} • Student & Staff Daily Attendance, Exams & Result Entry
          </p>
        </div>

        <div className="flex items-center space-x-1.5 p-1 rounded-2xl bg-black/5 dark:bg-white/5 border border-[var(--border-subtle)] text-xs font-semibold">
          <button
            onClick={() => setActiveTab('attendance')}
            className={`px-3 py-1.5 rounded-xl transition-all ${
              activeTab === 'attendance'
                ? 'bg-[var(--primary)] text-white shadow-md'
                : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
            }`}
          >
            Daily Attendance
          </button>
          <button
            onClick={() => setActiveTab('marks')}
            className={`px-3 py-1.5 rounded-xl transition-all ${
              activeTab === 'marks'
                ? 'bg-[var(--primary)] text-white shadow-md'
                : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
            }`}
          >
            Marks Entry
          </button>
          <button
            onClick={() => setActiveTab('exams')}
            className={`px-3 py-1.5 rounded-xl transition-all ${
              activeTab === 'exams'
                ? 'bg-[var(--primary)] text-white shadow-md'
                : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
            }`}
          >
            Exam Schedules
          </button>
        </div>
      </div>

      {/* TAB 1: Attendance Marking */}
      {activeTab === 'attendance' && (
        <div className="space-y-4">
          {/* Controls Bar */}
          <div className="glass-panel rounded-3xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-3">
              <div>
                <label className="block text-[10px] font-bold text-[var(--text-muted)] uppercase mb-1">Date</label>
                <input
                  type="date"
                  value={attendanceDate}
                  onChange={(e) => setAttendanceDate(e.target.value)}
                  className="px-3 py-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] font-semibold"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-[var(--text-muted)] uppercase mb-1">Class</label>
                <select
                  value={selectedClass}
                  onChange={(e) => setSelectedClass(e.target.value)}
                  className="px-3 py-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] font-semibold"
                >
                  {['6', '7', '8', '9', '10', '11', '12'].map((c) => (
                    <option key={c} value={c}>Class {c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-bold text-[var(--text-muted)] uppercase mb-1">Section</label>
                <select
                  value={selectedSection}
                  onChange={(e) => setSelectedSection(e.target.value)}
                  className="px-3 py-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] font-semibold"
                >
                  {['A', 'B', 'C'].map((s) => (
                    <option key={s} value={s}>Section {s}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-center space-x-2">
              <button
                onClick={handleMarkAllPresent}
                className="px-3.5 py-2 rounded-xl font-bold bg-emerald-500/15 text-emerald-600 hover:bg-emerald-500/25 border border-emerald-500/30 transition-all flex items-center space-x-1"
              >
                <CheckCircle className="w-3.5 h-3.5" />
                <span>Mark All Present</span>
              </button>
              <button
                onClick={() => alert(`Attendance saved for Class ${selectedClass} (${selectedSection}) on ${attendanceDate}!`)}
                className="px-4 py-2 rounded-xl font-bold bg-[var(--primary)] text-white hover:bg-[var(--primary-hover)] shadow-md transition-all"
              >
                Save Attendance
              </button>
            </div>
          </div>

          {/* Students Attendance Table */}
          <div className="glass-panel rounded-3xl p-5 sm:p-6">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)] font-bold uppercase text-[10px]">
                    <th className="py-2.5 px-3">Roll</th>
                    <th className="py-2.5 px-3">Student</th>
                    <th className="py-2.5 px-3">Admission ID</th>
                    <th className="py-2.5 px-3 text-center">Status</th>
                    <th className="py-2.5 px-3 text-right">Toggle Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {students.map((std) => {
                    const currentStatus = attendanceRecords[std.id] || 'Present';
                    return (
                      <tr key={std.id} className="hover:bg-black/5 dark:hover:bg-white/5 transition-colors">
                        <td className="py-2.5 px-3 font-mono font-bold">{std.roll}</td>
                        <td className="py-2.5 px-3">
                          <div className="flex items-center space-x-2.5">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={std.photoUrl} alt={std.name} className="w-7 h-7 rounded-lg object-cover" />
                            <span className="font-bold text-[var(--text-main)]">{std.name}</span>
                          </div>
                        </td>
                        <td className="py-2.5 px-3 font-mono text-[var(--primary)]">{std.admissionNo}</td>
                        <td className="py-2.5 px-3 text-center">
                          <span
                            className={`inline-block px-3 py-1 rounded-full text-[10px] font-bold ${
                              currentStatus === 'Present'
                                ? 'bg-emerald-500/15 text-emerald-600 border border-emerald-500/30'
                                : currentStatus === 'Absent'
                                ? 'bg-rose-500/15 text-rose-500 border border-rose-500/30'
                                : 'bg-amber-500/15 text-amber-500 border border-amber-500/30'
                            }`}
                          >
                            {currentStatus}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <div className="inline-flex rounded-xl p-0.5 bg-black/5 dark:bg-white/5 border border-[var(--border-subtle)]">
                            {(['Present', 'Absent', 'Late', 'Excused'] as const).map((st) => (
                              <button
                                key={st}
                                onClick={() => setStudentStatus(std.id, st)}
                                className={`px-2 py-1 rounded-lg text-[10px] font-bold transition-all ${
                                  currentStatus === st
                                    ? st === 'Present'
                                      ? 'bg-emerald-600 text-white'
                                      : st === 'Absent'
                                      ? 'bg-rose-600 text-white'
                                      : 'bg-amber-600 text-white'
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
      )}

      {/* TAB 2: Marks Entry */}
      {activeTab === 'marks' && (
        <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4 text-xs">
          <div className="flex items-center justify-between pb-3 border-b border-[var(--border-subtle)]">
            <h3 className="font-extrabold text-base text-[var(--text-main)]">
              Terminal Examination Marks Entry (Class 10)
            </h3>
            <span className="px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-600 font-bold">
              Automatic GPA & Grading
            </span>
          </div>

          <p className="text-[var(--text-muted)]">
            Enter marks out of 100. Percentage, Grade (A+, A, B, etc.) and GPA calculate automatically.
          </p>

          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)] font-bold uppercase text-[10px]">
                  <th className="py-2.5 px-3">Student Name</th>
                  <th className="py-2.5 px-3">Bengali</th>
                  <th className="py-2.5 px-3">English</th>
                  <th className="py-2.5 px-3">Mathematics</th>
                  <th className="py-2.5 px-3">Physics</th>
                  <th className="py-2.5 px-3">Chemistry</th>
                  <th className="py-2.5 px-3 text-right">Result GPA</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {students.map((s) => (
                  <tr key={s.id} className="hover:bg-black/5 dark:hover:bg-white/5">
                    <td className="py-2.5 px-3 font-bold text-[var(--text-main)]">{s.name}</td>
                    <td className="py-2.5 px-3">
                      <input type="number" defaultValue={92} className="w-16 px-2 py-1 rounded border bg-[var(--bg-card)] font-bold text-center" />
                    </td>
                    <td className="py-2.5 px-3">
                      <input type="number" defaultValue={85} className="w-16 px-2 py-1 rounded border bg-[var(--bg-card)] font-bold text-center" />
                    </td>
                    <td className="py-2.5 px-3">
                      <input type="number" defaultValue={90} className="w-16 px-2 py-1 rounded border bg-[var(--bg-card)] font-bold text-center" />
                    </td>
                    <td className="py-2.5 px-3">
                      <input type="number" defaultValue={88} className="w-16 px-2 py-1 rounded border bg-[var(--bg-card)] font-bold text-center" />
                    </td>
                    <td className="py-2.5 px-3">
                      <input type="number" defaultValue={87} className="w-16 px-2 py-1 rounded border bg-[var(--bg-card)] font-bold text-center" />
                    </td>
                    <td className="py-2.5 px-3 text-right font-black text-emerald-600 dark:text-emerald-400">
                      5.00 (A+)
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex justify-end pt-3">
            <button
              onClick={() => alert('Examination marks committed and published to gradebook.')}
              className="px-5 py-2 rounded-xl font-bold bg-[var(--primary)] text-white hover:bg-[var(--primary-hover)] shadow-md"
            >
              Save & Process Results
            </button>
          </div>
        </div>
      )}

      {/* TAB 3: Exam Schedules */}
      {activeTab === 'exams' && (
        <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
          <h3 className="font-extrabold text-base text-[var(--text-main)]">Institutional Examination Timetables</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {sampleExamsList.map((ex) => (
              <div key={ex.id} className="p-4 rounded-2xl bg-black/5 dark:bg-white/5 border border-[var(--border-subtle)] space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-sm text-[var(--text-main)]">{ex.name}</h4>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-500">{ex.status}</span>
                </div>
                <p className="text-[var(--text-muted)]">Target Class: {ex.className}</p>
                <div className="p-2 rounded-xl bg-black/5 dark:bg-white/5 font-mono text-[11px] text-[var(--primary)] font-semibold">
                  {ex.startDate} → {ex.endDate}
                </div>
                <button
                  onClick={() => alert(`Timetable opened for ${ex.name}`)}
                  className="w-full py-1.5 rounded-xl border border-[var(--border-subtle)] font-semibold hover:bg-black/5 dark:hover:bg-white/10"
                >
                  View Daily Schedule
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
