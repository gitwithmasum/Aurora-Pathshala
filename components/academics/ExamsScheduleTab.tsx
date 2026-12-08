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
  Building2,
  UserCheck,
  Edit3,
  AlertTriangle,
  X,
  Users,
  Lock,
} from 'lucide-react';
import { ExamRecord, SchoolSettings, Student } from '@/types';
import { useAcademic } from '@/lib/academic-context';
import { isFullAdminRole } from '@/lib/rbac';
import { loadAdminConfig } from '@/components/settings/admin-store';
import { loadStaffList } from '@/components/staff/staff-store';
import { CurriculumSubject, ExamPaperType, ExamRoutineSlot } from './academics-store';
import { GlassSelect } from '@/components/ui/GlassSelect';
import { GlassDatePicker } from '@/components/ui/GlassDatePicker';
import { AdmitCardPrintModal } from './AdmitCardPrintModal';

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

const WEEKDAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const PAPER_TYPES: ExamPaperType[] = ['Written + MCQ', 'Written', 'MCQ', 'Practical'];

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
  const { currentUser } = useAcademic();
  const canManageExams = isFullAdminRole(currentUser.role);
  const adminCfg = useMemo(() => loadAdminConfig(), []);
  const staffTeachers = useMemo(() => loadStaffList().map((s) => s.name), []);

  const classOptions = useMemo(
    () => ['All Classes', ...Array.from(new Set(adminCfg.classes.map((c) => c.name)))],
    [adminCfg.classes]
  );

  const mediumOptions = useMemo(
    () => ['All Mediums', ...adminCfg.mediums],
    [adminCfg.mediums]
  );

  const [selectedExamId, setSelectedExamId] = useState<string>(exams[0]?.id || '');
  const [admitModalOpen, setAdmitModalOpen] = useState<boolean>(false);

  // Add Exam form
  const [examName, setExamName] = useState('');
  const [examClass, setExamClass] = useState('All Classes');
  const [examMedium, setExamMedium] = useState('All Mediums');
  const [examStart, setExamStart] = useState(() => new Date().toISOString().slice(0, 10));
  const [examEnd, setExamEnd] = useState(() => new Date().toISOString().slice(0, 10));

  // Add / Edit Routine Slot form
  const [editingSlotId, setEditingSlotId] = useState<string | null>(null);
  const [slotSubjectId, setSlotSubjectId] = useState<string>(subjects[0]?.id || '');
  const [slotDate, setSlotDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [slotTime, setSlotTime] = useState('10:00 AM – 01:00 PM');
  const [slotShift, setSlotShift] = useState<'Morning' | 'Day'>('Morning');
  const [slotBuilding, setSlotBuilding] = useState('Main Academic Building');
  const [slotRoom, setSlotRoom] = useState('Hall 101');
  const [slotSeatRange, setSlotSeatRange] = useState('Roll 001–045');
  const [slotInvigilator, setSlotInvigilator] = useState(staffTeachers[0] || 'Md. Karim');
  const [slotPaperType, setSlotPaperType] = useState<ExamPaperType>('Written + MCQ');
  const [slotMarks, setSlotMarks] = useState('100');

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

  // Smart Holiday, Room Double-Booking & Invigilator Conflict Detection
  const scheduleWarnings = useMemo(() => {
    const warnings: string[] = [];
    if (slotDate) {
      const dt = new Date(`${slotDate}T00:00:00`);
      const dayName = WEEKDAY_NAMES[dt.getDay()];
      const holiday = adminCfg.holidays.find((h) => h.date === slotDate);
      if (holiday) {
        warnings.push(`Holiday Alert: ${holiday.title} (${holiday.type}) falls on ${slotDate}.`);
      } else if (adminCfg.weekendDays.includes(dayName)) {
        warnings.push(`Weekend Notice: ${slotDate} is a configured off-day (${dayName}).`);
      }
    }

    const othersSameTime = activeSlots.filter(
      (s) =>
        s.id !== editingSlotId &&
        s.date === slotDate &&
        s.timeSlot.trim().toLowerCase() === slotTime.trim().toLowerCase()
    );

    if (othersSameTime.length > 0) {
      const roomClash = othersSameTime.find(
        (s) =>
          (s.building || '').trim().toLowerCase() === slotBuilding.trim().toLowerCase() &&
          s.room.trim().toLowerCase() === slotRoom.trim().toLowerCase()
      );
      if (roomClash) {
        warnings.push(
          `Room Conflict: "${slotBuilding} • ${slotRoom}" already booked for ${roomClash.subjectName} at this time.`
        );
      }

      const teacherClash = othersSameTime.find(
        (s) => s.invigilator && s.invigilator === slotInvigilator
      );
      if (teacherClash) {
        warnings.push(
          `Invigilator Conflict: ${slotInvigilator} is already assigned to ${teacherClash.subjectName} (${teacherClash.room}).`
        );
      }
    }

    return warnings;
  }, [
    slotDate,
    slotTime,
    slotBuilding,
    slotRoom,
    slotInvigilator,
    activeSlots,
    editingSlotId,
    adminCfg.holidays,
    adminCfg.weekendDays,
  ]);

  const handleAddExam = (e: React.FormEvent) => {
    e.preventDefault();
    if (!examName.trim()) return;
    const item: ExamRecord = {
      id: `ex-${Date.now()}`,
      name: examName.trim(),
      academicSession: currentSession,
      className: examClass,
      medium: examMedium,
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

  const resetSlotForm = () => {
    setEditingSlotId(null);
    setSlotBuilding('Main Academic Building');
    setSlotRoom('Hall 101');
    setSlotSeatRange('Roll 001–045');
    setSlotPaperType('Written + MCQ');
    setSlotMarks('100');
  };

  const handleStartEditSlot = (slot: ExamRoutineSlot) => {
    setEditingSlotId(slot.id);
    const matchedSub = subjects.find(
      (s) => s.code === slot.subjectCode || s.name === slot.subjectName
    );
    if (matchedSub) setSlotSubjectId(matchedSub.id);
    setSlotDate(slot.date);
    setSlotTime(slot.timeSlot);
    setSlotShift(slot.shift || 'Morning');
    setSlotBuilding(slot.building || 'Main Academic Building');
    setSlotRoom(slot.room);
    setSlotSeatRange(slot.seatRange || 'Roll 001–045');
    setSlotInvigilator(slot.invigilator || staffTeachers[0] || 'Md. Karim');
    setSlotPaperType(slot.paperType || 'Written + MCQ');
    setSlotMarks(String(slot.fullMarks));
  };

  const handleSaveSlot = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedExam) return;
    const sub = subjects.find((s) => s.id === slotSubjectId) || subjects[0];
    if (!sub) return;
    const fullMarks = Math.max(10, Math.min(200, parseInt(slotMarks, 10) || sub.fullMarks));

    const payload: ExamRoutineSlot = {
      id: editingSlotId || `rt-${Date.now()}`,
      examId: selectedExam.id,
      subjectName: sub.name,
      subjectCode: sub.code,
      date: slotDate,
      timeSlot: slotTime.trim() || '10:00 AM – 01:00 PM',
      building: slotBuilding.trim() || 'Main Academic Building',
      room: slotRoom.trim() || 'Hall 101',
      shift: slotShift,
      seatRange: slotSeatRange.trim() || 'All Enrolled',
      invigilator: slotInvigilator || undefined,
      paperType: slotPaperType,
      fullMarks,
    };

    if (editingSlotId) {
      onUpdateRoutines(routines.map((r) => (r.id === editingSlotId ? payload : r)));
      resetSlotForm();
    } else {
      onUpdateRoutines([...routines, payload]);
    }
  };

  const handleDeleteSlot = (id: string) => {
    onUpdateRoutines(routines.filter((r) => r.id !== id));
    if (editingSlotId === id) resetSlotForm();
  };

  const handlePrintRoutine = () => {
    if (!selectedExam) return;
    const printBranding = loadAdminConfig().printBranding;
    const win = window.open('', '_blank', 'width=940,height=980');
    if (!win) {
      window.print();
      return;
    }

    const logoHtml =
      printBranding.showLogoOnDocs && schoolSettings.schoolLogoUrl
        ? `<img src="${schoolSettings.schoolLogoUrl}" style="width:60px;height:60px;border-radius:50%;object-fit:cover;background:#fff;padding:2px;border:2px solid rgba(56,189,248,0.7);" />`
        : `<div style="width:58px;height:58px;border-radius:50%;background:linear-gradient(135deg,#10b981,#06b6d4);color:#fff;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:20px;">${schoolSettings.schoolName.slice(0, 2).toUpperCase()}</div>`;

    const sigHtml =
      printBranding.autoIncludeSignature && printBranding.signatureUrl
        ? `<img src="${printBranding.signatureUrl}" style="max-height:46px;max-width:145px;object-fit:contain;margin:0 auto 4px;display:block;" />`
        : `<div style="height:36px;"></div>`;

    const rowsHtml = activeSlots
      .map(
        (s, idx) => `
      <tr style="background:${idx % 2 === 0 ? '#ffffff' : '#f0fdfa'};">
        <td style="text-align:center;"><span style="display:inline-block;width:22px;height:22px;line-height:22px;border-radius:50%;background:#e0f2fe;color:#0369a1;font-weight:800;font-size:10px;">${idx + 1}</span></td>
        <td style="font-family:monospace;font-weight:800;color:#0f766e;">${s.date}<div style="font-size:9.5px;color:#b45309;font-family:system-ui;">${s.timeSlot} (${s.shift || 'Morning'})</div></td>
        <td><strong style="color:#0f172a;">${s.subjectName}</strong> <span style="padding:1px 6px;border-radius:999px;background:#e0f2fe;color:#0284c7;font-family:monospace;font-size:9.5px;font-weight:800;">${s.subjectCode}</span><div style="font-size:9.5px;color:#64748b;margin-top:2px;">${s.paperType || 'Written + MCQ'}</div></td>
        <td><strong style="color:#7c3aed;">${s.building || 'Main Building'}</strong><div style="font-size:10px;color:#0f766e;font-weight:700;">${s.room} • ${s.seatRange || 'All Rolls'}</div></td>
        <td style="font-weight:700;color:#334155;">${s.invigilator || 'TBA'}</td>
        <td style="text-align:right;font-family:monospace;font-weight:800;color:#047857;">${s.fullMarks}</td>
      </tr>`
      )
      .join('');

    win.document.write(`<!DOCTYPE html>
<html><head><meta charset="utf-8" /><title>${selectedExam.name} — Official Routine & Duty Roster</title>
<style>
  @page { size: A4; margin: 10mm; }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
  body { font-family: system-ui, -apple-system, sans-serif; color:#0f172a; margin:0; padding:16px; background:#f8fafc; }
  .sheet { max-width:780px; margin:0 auto; border-radius:22px; overflow:hidden; background:#fff; border:1.5px solid #0ea5a4; }
  .hero { background:linear-gradient(135deg,#042428,#0a4d54,#0c4a6e); color:#fff; padding:20px 26px; display:flex; align-items:center; justify-content:space-between; gap:16px; }
  .line { height:4px; background:linear-gradient(90deg,#10b981,#06b6d4,#6366f1,#f59e0b); }
  .body { padding:22px 26px; }
  table { width:100%; border-collapse:collapse; font-size:11.5px; border-radius:14px; overflow:hidden; border:1px solid #cbd5e1; }
  thead th { background:linear-gradient(90deg,#063d3a,#0c4a6e); color:#fff; padding:9px 10px; text-align:left; font-size:9.5px; text-transform:uppercase; }
  tbody td { padding:9px 10px; border-bottom:1px solid #e2e8f0; vertical-align:top; }
  .foot { display:flex; justify-content:space-between; align-items:flex-end; margin-top:42px; padding-top:14px; border-top:1.5px dashed #cbd5e1; }
  .sig { text-align:center; min-width:185px; }
  .sig-line { border-top:1.5px solid #0f172a; padding-top:5px; font-weight:800; font-size:12px; }
  @media print { body { padding:0; background:#fff; } }
</style></head><body>
  <div class="sheet">
    <div class="hero">
      <div style="display:flex;align-items:center;gap:14px;">${logoHtml}<div><h1 style="margin:0;font-size:20px;font-weight:900;">${schoolSettings.schoolName}</h1><p style="margin:3px 0 0;font-size:10.5px;color:#a7f3d0;">${schoolSettings.address} • EIIN: ${schoolSettings.eiin || '134521'}</p></div></div>
      <div style="text-align:right;"><span style="display:inline-block;padding:4px 12px;border-radius:999px;background:linear-gradient(90deg,#10b981,#06b6d4);color:#042428;font-size:10px;font-weight:900;text-transform:uppercase;">Official Exam Routine & Seat Plan</span><div style="font-size:13.5px;font-weight:900;margin-top:6px;">${selectedExam.name}</div><div style="font-size:10px;color:#7dd3fc;font-family:monospace;">${selectedExam.className} • ${selectedExam.medium || 'All Mediums'} • Session ${currentSession}</div></div>
    </div>
    <div class="line"></div>
    <div class="body">
      <table>
        <thead><tr><th style="text-align:center;">#</th><th>Date & Time</th><th>Subject & Type</th><th>Building, Room & Seat Plan</th><th>Invigilator</th><th style="text-align:right;">Marks</th></tr></thead>
        <tbody>${rowsHtml || '<tr><td colspan="6" style="text-align:center;padding:18px;">No routine slots added yet.</td></tr>'}</tbody>
      </table>
      <div class="foot">
        <div style="font-size:10.5px;color:#64748b;max-width:320px;">${printBranding.receiptFooter}</div>
        <div class="sig">${sigHtml}<div class="sig-line">${printBranding.principalName}</div><div style="font-size:10px;color:#64748b;">${printBranding.principalTitle}</div></div>
      </div>
    </div>
  </div>
  <script>window.onload = () => { window.print(); };</script>
</body></html>`);
    win.document.close();
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start animate-fade-in">
      {/* LEFT (4 cols): INSTITUTIONAL EXAMS LIST & CREATOR */}
      <div className="xl:col-span-4 glass-panel rounded-3xl p-5 sm:p-6 space-y-5">
        <div className="flex items-center gap-2.5 pb-3 border-b border-[var(--border-subtle)]">
          <div className="w-8 h-8 rounded-full bg-amber-500/15 border border-amber-400/30 flex items-center justify-center text-amber-400">
            <Award className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-black text-[var(--text-main)]">Institutional Examinations</h3>
            <p className="text-[11px] text-[var(--text-muted)]">Select an exam to manage its routine & halls</p>
          </div>
        </div>

        {/* Add Exam Form (Admin/Principal Only) */}
        {canManageExams ? (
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
            <div className="grid grid-cols-2 gap-2">
              <GlassSelect
                value={examClass}
                onChange={setExamClass}
                options={classOptions}
                className="w-full px-2.5 py-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] font-semibold text-[11px]"
                ariaLabel="Target class"
              />
              <GlassSelect
                value={examMedium}
                onChange={setExamMedium}
                options={mediumOptions}
                className="w-full px-2.5 py-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] font-semibold text-[11px]"
                ariaLabel="Target medium"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black flex items-center justify-center gap-1 transition-all"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create Examination</span>
            </button>
          </form>
        ) : (
          <div className="px-3.5 py-2.5 rounded-2xl border border-amber-400/35 bg-amber-500/10 text-amber-700 dark:text-amber-300 text-xs font-bold flex items-center gap-2">
            <Lock className="w-3.5 h-3.5 flex-shrink-0" />
            <span>Official Exam Schedules are managed by Principal / Exam Controller.</span>
          </div>
        )}

        {/* Exams List */}
        <div className="space-y-3 max-h-[450px] overflow-y-auto ios-scroll pr-1.5">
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
                onClick={() => {
                  setSelectedExamId(ex.id);
                  resetSlotForm();
                }}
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
                    disabled={!canManageExams}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (canManageExams) handleCycleStatus(ex.id);
                    }}
                    className={`text-[9.5px] font-bold px-2.5 py-0.5 rounded-full border flex-shrink-0 disabled:cursor-default ${statusStyle}`}
                    title={canManageExams ? 'Click to cycle Upcoming / Ongoing / Completed' : ex.status}
                  >
                    {ex.status}
                  </button>
                </div>

                <div className="flex items-center justify-between gap-2 flex-wrap text-[10.5px] text-[var(--text-muted)]">
                  <span>
                    {ex.className}
                    {ex.medium && ex.medium !== 'All Mediums' ? ` • ${ex.medium}` : ''}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-cyan-400">
                      {ex.startDate} → {ex.endDate}
                    </span>
                    {canManageExams && exams.length > 1 && (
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

      {/* RIGHT (8 cols): EXAM TIMETABLE, BUILDING/ROOM, SEAT PLAN & INVIGILATOR BUILDER */}
      <div className="xl:col-span-8 glass-panel rounded-3xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[var(--border-subtle)]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-sky-500/15 border border-sky-400/30 flex items-center justify-center text-sky-400">
              <CalendarDays className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-black text-[var(--text-main)]">
                {selectedExam ? selectedExam.name : 'Exam Routine'} — Timetable & Seat Plan
              </h3>
              <p className="text-[11px] text-[var(--text-muted)]">
                {activeSlots.length} scheduled papers • Building, Room, Seat Range & Invigilator Duty
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => selectedExam && setAdmitModalOpen(true)}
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

        {/* SPACIOUS 3-ROW ADD / EDIT ROUTINE SLOT BUILDER (Admin/Principal Only) */}
        {canManageExams && (
        <form
          onSubmit={handleSaveSlot}
          className={`p-4 rounded-2xl border space-y-3 text-xs transition-all ${
            editingSlotId
              ? 'border-cyan-400/60 bg-cyan-500/5 shadow-[0_0_20px_rgba(34,211,238,0.12)]'
              : 'border-[var(--border-subtle)] bg-[var(--bg-card)]'
          }`}
        >
          {editingSlotId && (
            <div className="flex items-center justify-between pb-1.5 border-b border-cyan-400/20 text-[11px]">
              <span className="font-bold text-cyan-400">Editing Scheduled Exam Paper</span>
              <button
                type="button"
                onClick={resetSlotForm}
                className="text-[var(--text-muted)] hover:text-rose-400 inline-flex items-center gap-1 font-bold"
              >
                <X className="w-3.5 h-3.5" />
                <span>Cancel Edit</span>
              </button>
            </div>
          )}

          {/* Row 1: Subject + Date + Time + Shift */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
            <GlassSelect
              value={slotSubjectId}
              onChange={(val) => {
                setSlotSubjectId(val);
                const found = subjects.find((s) => s.id === val);
                if (found && !editingSlotId) setSlotMarks(String(found.fullMarks));
              }}
              options={subjects.map((sub) => ({
                value: sub.id,
                label: `${sub.name} (${sub.code})`,
              }))}
              className="sm:col-span-4 px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] font-semibold"
              ariaLabel="Select subject"
            />
            <GlassDatePicker
              value={slotDate}
              onChange={setSlotDate}
              className="sm:col-span-3 px-2.5 py-2 rounded-xl border border-[var(--border-subtle)] bg-transparent text-[11px] font-semibold"
              ariaLabel="Exam paper date"
            />
            <input
              type="text"
              value={slotTime}
              onChange={(e) => setSlotTime(e.target.value)}
              placeholder="10:00 AM – 01:00 PM"
              className="sm:col-span-3 px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-transparent text-[var(--text-main)] text-[11px] font-semibold focus:outline-none focus:ring-1 focus:ring-sky-400"
            />
            <GlassSelect
              value={slotShift}
              onChange={(val) => setSlotShift(val as 'Morning' | 'Day')}
              options={['Morning', 'Day']}
              className="sm:col-span-2 px-2.5 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] font-semibold text-[11px]"
              ariaLabel="Exam shift"
            />
          </div>

          {/* Row 2: Building / Block + Room / Hall No. + Seat / Roll Range */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
            <input
              type="text"
              value={slotBuilding}
              onChange={(e) => setSlotBuilding(e.target.value)}
              placeholder="Building / Block (e.g. Main Building)"
              className="sm:col-span-5 px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-transparent text-[var(--text-main)] focus:outline-none focus:ring-1 focus:ring-violet-400"
            />
            <input
              type="text"
              value={slotRoom}
              onChange={(e) => setSlotRoom(e.target.value)}
              placeholder="Room / Hall No. (e.g. Room 204)"
              className="sm:col-span-3 px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-transparent text-violet-400 font-bold focus:outline-none focus:ring-1 focus:ring-violet-400"
            />
            <input
              type="text"
              value={slotSeatRange}
              onChange={(e) => setSlotSeatRange(e.target.value)}
              placeholder="Seat Range (e.g. Roll 001–045)"
              className="sm:col-span-4 px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-transparent text-cyan-400 font-mono font-semibold focus:outline-none focus:ring-1 focus:ring-cyan-400"
            />
          </div>

          {/* Row 3: Invigilator Teacher + Paper Type + Full Marks + Submit */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center">
            <GlassSelect
              value={slotInvigilator}
              onChange={setSlotInvigilator}
              options={staffTeachers.length > 0 ? staffTeachers : ['Md. Karim']}
              className="sm:col-span-4 px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] font-semibold text-[11px]"
              ariaLabel="Assign invigilator teacher"
            />
            <GlassSelect
              value={slotPaperType}
              onChange={(val) => setSlotPaperType(val as ExamPaperType)}
              options={PAPER_TYPES}
              className="sm:col-span-3 px-2.5 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] font-semibold text-[11px]"
              ariaLabel="Paper format"
            />
            <div className="sm:col-span-2 flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-[var(--border-subtle)]">
              <span className="text-[10px] text-[var(--text-muted)]">Marks:</span>
              <input
                type="number"
                min={10}
                max={200}
                value={slotMarks}
                onChange={(e) => setSlotMarks(e.target.value)}
                className="w-full bg-transparent text-emerald-400 font-mono font-bold text-right focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="sm:col-span-3 py-2 px-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-white font-bold flex items-center justify-center gap-1 transition-all shadow-sm"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{editingSlotId ? 'Update Slot' : 'Add Paper'}</span>
            </button>
          </div>

          {/* Smart Conflict & Holiday Alerts */}
          {scheduleWarnings.length > 0 && (
            <div className="space-y-1.5 pt-1">
              {scheduleWarnings.map((warn, idx) => (
                <div
                  key={idx}
                  className={`px-3 py-2 rounded-xl border text-[11px] font-bold flex items-center gap-2 ${
                    warn.includes('Conflict')
                      ? 'bg-rose-500/10 border-rose-500/35 text-rose-400'
                      : 'bg-amber-500/10 border-amber-500/35 text-amber-400'
                  }`}
                >
                  <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0" />
                  <span>{warn}</span>
                </div>
              ))}
            </div>
          )}
        </form>
        )}

        {/* ROUTINE SLOTS LIST */}
        <div className="space-y-3 max-h-[440px] overflow-y-auto ios-scroll pr-1.5">
          {activeSlots.length === 0 ? (
            <div className="py-12 text-center text-xs text-[var(--text-muted)] border border-dashed border-[var(--border-subtle)] rounded-2xl">
              No exam papers scheduled for this examination yet. Use the form above to add papers.
            </div>
          ) : (
            activeSlots.map((slot) => (
              <div
                key={slot.id}
                className={`p-4 rounded-2xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs ${
                  editingSlotId === slot.id
                    ? 'border-cyan-400/60 bg-cyan-500/5'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-card)] hover:border-sky-400/40'
                }`}
              >
                <div className="space-y-2 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono font-bold text-[10px] px-2 py-0.5 rounded-full bg-sky-500/15 text-sky-400">
                      {slot.subjectCode}
                    </span>
                    <h4 className="font-black text-[var(--text-main)]">{slot.subjectName}</h4>
                    <span className="text-[9.5px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400">
                      {slot.paperType || 'Written + MCQ'}
                    </span>
                    {slot.shift && (
                      <span className="text-[9.5px] font-bold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-400">
                        {slot.shift}
                      </span>
                    )}
                  </div>

                  {/* Date, Time, Building, Room, Seat Range & Invigilator */}
                  <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-[11px] text-[var(--text-muted)]">
                    <span className="font-mono text-emerald-400 font-bold">{slot.date}</span>
                    <span className="inline-flex items-center gap-1 text-amber-400/90 font-semibold">
                      <Clock className="w-3 h-3" />
                      <span>{slot.timeSlot}</span>
                    </span>
                    <span className="inline-flex items-center gap-1 text-violet-400 font-semibold">
                      <Building2 className="w-3 h-3" />
                      <span>{slot.building || 'Main Building'}</span>
                    </span>
                    <span className="inline-flex items-center gap-1 text-cyan-400 font-bold">
                      <MapPin className="w-3 h-3" />
                      <span>{slot.room}</span>
                    </span>
                    {slot.seatRange && (
                      <span className="inline-flex items-center gap-1 font-mono text-[10.5px] text-[var(--text-main)]">
                        <Users className="w-3 h-3 text-sky-400" />
                        <span>{slot.seatRange}</span>
                      </span>
                    )}
                    {slot.invigilator && (
                      <span className="inline-flex items-center gap-1 text-[10.5px] text-amber-300">
                        <UserCheck className="w-3 h-3" />
                        <span>{slot.invigilator}</span>
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 self-end sm:self-center flex-shrink-0">
                  <span className="text-[10.5px] font-mono font-bold px-2.5 py-1 rounded-full bg-black/5 dark:bg-white/5 text-emerald-400 mr-1">
                    {slot.fullMarks} Marks
                  </span>
                  {canManageExams && (
                    <>
                      <button
                        type="button"
                        onClick={() => handleStartEditSlot(slot)}
                        className="p-1.5 rounded-full text-[var(--text-muted)] hover:text-cyan-400 hover:bg-cyan-500/10 transition-all"
                        title="Edit exam paper slot"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteSlot(slot.id)}
                        className="p-1.5 rounded-full text-[var(--text-muted)] hover:text-rose-400 hover:bg-rose-500/10 transition-all"
                        title="Delete exam paper slot"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* FUTURISTIC MULTI-COLOR ADMIT CARD MODAL */}
      <AdmitCardPrintModal
        isOpen={admitModalOpen}
        exam={selectedExam}
        slots={activeSlots}
        students={students}
        schoolSettings={schoolSettings}
        currentSession={currentSession}
        onClose={() => setAdmitModalOpen(false)}
      />
    </div>
  );
};
