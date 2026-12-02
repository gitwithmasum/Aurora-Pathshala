'use client';

import React, { useMemo, useState } from 'react';
import {
  Award,
  CalendarDays,
  Plus,
  Trash2,
  Printer,
  IdCard,
  Clock,
  MapPin,
} from 'lucide-react';
import { ExamRecord, SchoolSettings, Student } from '@/types';
import { loadAdminConfig } from '@/components/settings/admin-store';
import { CurriculumSubject, ExamRoutineSlot } from './academics-store';
import { GlassSelect } from '@/components/ui/GlassSelect';
import { GlassDatePicker } from '@/components/ui/GlassDatePicker';

interface ExamsScheduleTabProps {
  exams: ExamRecord[];
  routines: ExamRoutineSlot[];
  subjects: CurriculumSubject[];
  students: Student[];
  schoolSettings: SchoolSettings;
  currentSession: string;
  onUpdateExams: (next: ExamRecord[]) => void;
  onUpdateRoutines: (next: ExamRoutineSlot[]) => void;
}

export const ExamsScheduleTab: React.FC<ExamsScheduleTabProps> = ({
  exams,
  routines,
  subjects,
  students,
  schoolSettings,
  currentSession,
  onUpdateExams,
  onUpdateRoutines,
}) => {
  const [selectedExamId, setSelectedExamId] = useState<string>(exams[0]?.id || '');

  // Add Exam form
  const [examName, setExamName] = useState('');
  const [examClass, setExamClass] = useState('All Classes');
  const [examStart, setExamStart] = useState(() => new Date().toISOString().slice(0, 10));
  const [examEnd, setExamEnd] = useState(() => new Date().toISOString().slice(0, 10));

  // Add Routine Slot form
  const [slotSubjectId, setSlotSubjectId] = useState<string>(subjects[0]?.id || '');
  const [slotDate, setSlotDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [slotTime, setSlotTime] = useState('10:00 AM – 01:00 PM');
  const [slotRoom, setSlotRoom] = useState('Hall 101');

  const selectedExam = useMemo(
    () => exams.find((e) => e.id === selectedExamId) || exams[0] || null,
    [exams, selectedExamId]
  );

  const activeSlots = useMemo(
    () =>
      routines
        .filter((r) => r.examId === selectedExam?.id)
        .sort((a, b) => a.date.localeCompare(b.date)),
    [routines, selectedExam]
  );

  const handleAddExam = (e: React.FormEvent) => {
    e.preventDefault();
    if (!examName.trim()) return;
    const item: ExamRecord = {
      id: `ex-${Date.now()}`,
      name: examName.trim(),
      academicSession: currentSession,
      className: examClass,
      startDate: examStart,
      endDate: examEnd,
      status: 'Upcoming',
    };
    onUpdateExams([item, ...exams]);
    setSelectedExamId(item.id);
    setExamName('');
  };

  const handleCycleStatus = (id: string) => {
    const order: ExamRecord['status'][] = ['Upcoming', 'Ongoing', 'Completed'];
    onUpdateExams(
      exams.map((ex) => {
        if (ex.id !== id) return ex;
        const next = order[(order.indexOf(ex.status) + 1) % order.length];
        return { ...ex, status: next };
      })
    );
  };

  const handleDeleteExam = (id: string) => {
    if (exams.length <= 1) return;
    const next = exams.filter((e) => e.id !== id);
    onUpdateExams(next);
    if (selectedExamId === id) setSelectedExamId(next[0]?.id || '');
  };

  const handleAddSlot = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedExam) return;
    const sub = subjects.find((s) => s.id === slotSubjectId) || subjects[0];
    if (!sub) return;
    const slot: ExamRoutineSlot = {
      id: `rt-${Date.now()}`,
      examId: selectedExam.id,
      subjectName: sub.name,
      subjectCode: sub.code,
      date: slotDate,
      timeSlot: slotTime.trim() || '10:00 AM – 01:00 PM',
      room: slotRoom.trim() || 'Hall 101',
      fullMarks: sub.fullMarks,
    };
    onUpdateRoutines([...routines, slot]);
  };

  const handleDeleteSlot = (id: string) => {
    onUpdateRoutines(routines.filter((r) => r.id !== id));
  };

  const handlePrintRoutine = () => {
    if (!selectedExam) return;
    const printBranding = loadAdminConfig().printBranding;
    const win = window.open('', '_blank', 'width=860,height=920');
    if (!win) {
      window.print();
      return;
    }

    const rowsHtml = activeSlots
      .map(
        (s, idx) => `
      <tr>
        <td>${idx + 1}</td>
        <td style="font-family:monospace;">${s.date}</td>
        <td><strong>${s.subjectName}</strong> (${s.subjectCode})</td>
        <td>${s.timeSlot}</td>
        <td>${s.room}</td>
        <td style="text-align:right;font-family:monospace;">${s.fullMarks}</td>
      </tr>`
      )
      .join('');

    win.document.write(`<!DOCTYPE html>
<html><head><meta charset="utf-8" /><title>${selectedExam.name} — Routine</title>
<style>
  body { font-family: system-ui, -apple-system, sans-serif; color:#0f172a; padding:32px; }
  .head { text-align:center; border-bottom:2px solid #087e83; padding-bottom:14px; margin-bottom:20px; }
  table { width:100%; border-collapse:collapse; font-size:12px; margin-top:16px; }
  th, td { border:1px solid #cbd5e1; padding:10px; text-align:left; }
  th { background:#f1f5f9; font-weight:800; }
  .foot { display:flex; justify-content:flex-end; margin-top:46px; }
  .sig { text-align:center; min-width:190px; border-top:1px solid #334155; padding-top:6px; font-size:12px; }
</style></head><body>
  <div class="head">
    <h1 style="margin:0;font-size:22px;">${schoolSettings.schoolName}</h1>
    <p style="margin:4px 0 0;font-size:11.5px;color:#475569;">${schoolSettings.address} • EIIN: ${schoolSettings.eiin || '134521'} • Session ${currentSession}</p>
    <h2 style="margin:12px 0 2px;font-size:16px;color:#087e83;">${selectedExam.name} — Official Examination Routine</h2>
    <p style="margin:0;font-size:11.5px;color:#475569;">Target: ${selectedExam.className} • ${selectedExam.startDate} to ${selectedExam.endDate}</p>
  </div>
  <table>
    <thead><tr><th>#</th><th>Date</th><th>Subject</th><th>Time Slot</th><th>Room / Hall</th><th style="text-align:right;">Full Marks</th></tr></thead>
    <tbody>${rowsHtml || '<tr><td colspan="6" style="text-align:center;">No routine slots added yet.</td></tr>'}</tbody>
  </table>
  <div class="foot">
    <div class="sig"><strong>${printBranding.principalName}</strong><br/><span style="font-size:10px;color:#64748b;">${printBranding.principalTitle}</span></div>
  </div>
  <script>window.onload = () => { window.print(); };</script>
</body></html>`);
    win.document.close();
  };

  const handlePrintAdmitCard = () => {
    if (!selectedExam) return;
    const sampleStudent = students[0];
    if (!sampleStudent) return;
    const printBranding = loadAdminConfig().printBranding;
    const win = window.open('', '_blank', 'width=840,height=920');
    if (!win) {
      window.print();
      return;
    }

    const routineHtml = activeSlots
      .map(
        (s) =>
          `<tr><td>${s.date}</td><td><strong>${s.subjectName}</strong> (${s.subjectCode})</td><td>${s.timeSlot}</td><td>${s.room}</td></tr>`
      )
      .join('');

    win.document.write(`<!DOCTYPE html>
<html><head><meta charset="utf-8" /><title>Admit Card — ${sampleStudent.name}</title>
<style>
  body { font-family: system-ui, -apple-system, sans-serif; color:#0f172a; padding:32px; }
  .card { max-width:740px; margin:0 auto; border:2px solid #087e83; border-radius:18px; padding:28px 32px; }
  .head { display:flex; align-items:center; justify-content:space-between; border-bottom:1.5px solid #cbd5e1; padding-bottom:14px; margin-bottom:18px; }
  .stu { display:flex; align-items:center; justify-content:space-between; gap:20px; background:#f8fafc; padding:14px 18px; border-radius:12px; border:1px solid #e2e8f0; margin-bottom:18px; font-size:12px; }
  table { width:100%; border-collapse:collapse; font-size:11.5px; }
  th, td { border:1px solid #cbd5e1; padding:8px 10px; text-align:left; }
  th { background:#f1f5f9; }
  .foot { display:flex; justify-content:space-between; margin-top:42px; font-size:11px; }
  .sig { text-align:center; min-width:170px; border-top:1px solid #334155; padding-top:5px; }
</style></head><body>
  <div class="card">
    <div class="head">
      <div><h1 style="margin:0;font-size:20px;">${schoolSettings.schoolName}</h1><p style="margin:3px 0 0;font-size:11px;color:#475569;">EIIN: ${schoolSettings.eiin || '134521'} • Session ${currentSession}</p></div>
      <div style="text-align:right;"><span style="background:#e6f7f7;color:#087e83;padding:4px 12px;border-radius:999px;font-weight:800;font-size:11px;">EXAM ADMIT CARD</span><div style="font-weight:800;font-size:13px;margin-top:6px;">${selectedExam.name}</div></div>
    </div>
    <div class="stu">
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px 24px;flex:1;">
        <div><strong>Student:</strong> ${sampleStudent.name}</div>
        <div><strong>Admission No:</strong> ${sampleStudent.admissionNo}</div>
        <div><strong>Class & Section:</strong> Class ${sampleStudent.class} (${sampleStudent.section})</div>
        <div><strong>Roll Number:</strong> ${sampleStudent.roll}</div>
        <div><strong>Father's Name:</strong> ${sampleStudent.fatherName}</div>
        <div><strong>Status:</strong> Verified Eligible</div>
      </div>
      <img src="${sampleStudent.photoUrl}" style="width:74px;height:74px;border-radius:14px;object-fit:cover;border:2px solid #087e83;" />
    </div>
    <table>
      <thead><tr><th>Date</th><th>Subject</th><th>Time</th><th>Hall / Room</th></tr></thead>
      <tbody>${routineHtml || '<tr><td colspan="4" style="text-align:center;">Exam timetable slots will appear here.</td></tr>'}</tbody>
    </table>
    <div class="foot">
      <div class="sig"><strong>Class Teacher</strong></div>
      <div class="sig"><strong>${printBranding.principalName}</strong><br/><span style="font-size:10px;color:#64748b;">${printBranding.principalTitle}</span></div>
    </div>
  </div>
  <script>window.onload = () => { window.print(); };</script>
</body></html>`);
    win.document.close();
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start animate-fade-in">
      {/* LEFT (5 cols): INSTITUTIONAL EXAMS LIST & CREATOR */}
      <div className="xl:col-span-5 glass-panel rounded-3xl p-5 sm:p-6 space-y-5">
        <div className="flex items-center gap-2.5 pb-3 border-b border-[var(--border-subtle)]">
          <div className="w-8 h-8 rounded-full bg-amber-500/15 border border-amber-400/30 flex items-center justify-center text-amber-400">
            <Award className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-black text-[var(--text-main)]">Institutional Examinations</h3>
            <p className="text-[11px] text-[var(--text-muted)]">Select an exam to manage its daily routine</p>
          </div>
        </div>

        {/* Add Exam Form */}
        <form
          onSubmit={handleAddExam}
          className="p-3.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] space-y-2.5 text-xs"
        >
          <input
            type="text"
            value={examName}
            onChange={(e) => setExamName(e.target.value)}
            placeholder="Exam name (e.g. 1st Terminal Exam)"
            className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-transparent text-[var(--text-main)] font-semibold focus:outline-none focus:ring-1 focus:ring-amber-400"
          />
          <div className="grid grid-cols-2 gap-2">
            <GlassDatePicker
              value={examStart}
              onChange={setExamStart}
              className="w-full px-2.5 py-1.5 rounded-xl border border-[var(--border-subtle)] bg-transparent text-[11px] font-semibold"
              ariaLabel="Exam start date"
            />
            <GlassDatePicker
              value={examEnd}
              onChange={setExamEnd}
              className="w-full px-2.5 py-1.5 rounded-xl border border-[var(--border-subtle)] bg-transparent text-[11px] font-semibold"
              ariaLabel="Exam end date"
            />
          </div>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={examClass}
              onChange={(e) => setExamClass(e.target.value)}
              placeholder="Target class (e.g. All Classes)"
              className="flex-1 px-3 py-1.5 rounded-xl border border-[var(--border-subtle)] bg-transparent text-[var(--text-main)]"
            />
            <button
              type="submit"
              className="px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black flex items-center gap-1 transition-all"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add</span>
            </button>
          </div>
        </form>

        {/* Exams List */}
        <div className="space-y-3 max-h-[420px] overflow-y-auto ios-scroll pr-1.5">
          {exams.map((ex) => {
            const isSelected = selectedExam?.id === ex.id;
            const statusStyle =
              ex.status === 'Completed'
                ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                : ex.status === 'Ongoing'
                ? 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                : 'bg-sky-500/15 text-sky-400 border-sky-500/30';

            return (
              <div
                key={ex.id}
                onClick={() => setSelectedExamId(ex.id)}
                className={`p-4 rounded-2xl border cursor-pointer transition-all space-y-2 text-xs ${
                  isSelected
                    ? 'border-[var(--primary)] bg-[var(--primary)]/10 shadow-sm'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-card)] hover:border-[var(--primary)]/40'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <h4 className="font-black text-[var(--text-main)] leading-snug">{ex.name}</h4>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleCycleStatus(ex.id);
                    }}
                    className={`text-[9.5px] font-bold px-2.5 py-0.5 rounded-full border flex-shrink-0 ${statusStyle}`}
                    title="Click to cycle Upcoming / Ongoing / Completed"
                  >
                    {ex.status}
                  </button>
                </div>

                <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                  <span>{ex.className}</span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-cyan-400">
                      {ex.startDate} → {ex.endDate}
                    </span>
                    {exams.length > 1 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteExam(ex.id);
                        }}
                        className="text-[var(--text-muted)] hover:text-rose-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* RIGHT (7 cols): EXAM TIMETABLE / ROUTINE BUILDER + ADMIT CARD PRINT */}
      <div className="xl:col-span-7 glass-panel rounded-3xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[var(--border-subtle)]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-sky-500/15 border border-sky-400/30 flex items-center justify-center text-sky-400">
              <CalendarDays className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-black text-[var(--text-main)]">
                {selectedExam ? selectedExam.name : 'Exam Routine'} — Timetable
              </h3>
              <p className="text-[11px] text-[var(--text-muted)]">
                {activeSlots.length} scheduled papers • Print routine or student admit cards
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handlePrintAdmitCard}
              className="px-3.5 py-1.5 rounded-full bg-violet-500/15 border border-violet-400/35 text-violet-400 hover:bg-violet-500 hover:text-white text-xs font-bold flex items-center gap-1.5 transition-all"
            >
              <IdCard className="w-3.5 h-3.5" />
              <span>Admit Card PDF</span>
            </button>
            <button
              type="button"
              onClick={handlePrintRoutine}
              className="px-3.5 py-1.5 rounded-full bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white text-xs font-bold flex items-center gap-1.5 shadow-sm"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Routine</span>
            </button>
          </div>
        </div>

        {/* Add Routine Slot Form */}
        <form
          onSubmit={handleAddSlot}
          className="p-3.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] grid grid-cols-1 sm:grid-cols-12 gap-2.5 text-xs"
        >
          <GlassSelect
            value={slotSubjectId}
            onChange={setSlotSubjectId}
            options={subjects.map((sub) => ({
              value: sub.id,
              label: `${sub.name} (${sub.code})`,
            }))}
            className="sm:col-span-4 px-3 py-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] font-semibold"
            ariaLabel="Select subject"
          />
          <GlassDatePicker
            value={slotDate}
            onChange={setSlotDate}
            className="sm:col-span-3 px-2.5 py-1.5 rounded-xl border border-[var(--border-subtle)] bg-transparent text-[11px] font-semibold"
            ariaLabel="Exam paper date"
          />
          <input
            type="text"
            value={slotTime}
            onChange={(e) => setSlotTime(e.target.value)}
            placeholder="Time Slot"
            className="sm:col-span-3 px-2.5 py-1.5 rounded-xl border border-[var(--border-subtle)] bg-transparent text-[var(--text-main)] text-[11px]"
          />
          <button
            type="submit"
            className="sm:col-span-2 py-1.5 px-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-white font-bold flex items-center justify-center gap-1 transition-all"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add</span>
          </button>
        </form>

        {/* Routine Slots List */}
        <div className="space-y-2.5 max-h-[420px] overflow-y-auto ios-scroll pr-1.5">
          {activeSlots.length === 0 ? (
            <div className="py-12 text-center text-xs text-[var(--text-muted)] border border-dashed border-[var(--border-subtle)] rounded-2xl">
              No exam papers scheduled for this examination yet. Add subjects above.
            </div>
          ) : (
            activeSlots.map((slot) => (
              <div
                key={slot.id}
                className="p-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-[10.5px] px-2 py-0.5 rounded-full bg-sky-500/15 text-sky-400">
                      {slot.subjectCode}
                    </span>
                    <h4 className="font-black text-[var(--text-main)]">{slot.subjectName}</h4>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-[var(--text-muted)]">
                    <span className="font-mono text-emerald-400 font-semibold">{slot.date}</span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3 h-3 text-amber-400" />
                      <span>{slot.timeSlot}</span>
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-cyan-400" />
                      <span>{slot.room}</span>
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-3 self-end sm:self-center">
                  <span className="text-[10.5px] font-mono font-bold px-2.5 py-1 rounded-full bg-black/5 dark:bg-white/5 text-[var(--text-main)]">
                    {slot.fullMarks} Marks
                  </span>
                  <button
                    type="button"
                    onClick={() => handleDeleteSlot(slot.id)}
                    className="p-1.5 rounded-full text-[var(--text-muted)] hover:text-rose-400 hover:bg-rose-500/10 transition-all"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
