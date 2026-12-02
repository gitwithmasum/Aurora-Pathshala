'use client';

import React, { useMemo, useState } from 'react';
import { X, Printer, CheckCircle2, ShieldCheck } from 'lucide-react';
import { ExamRecord, SchoolSettings, Student } from '@/types';
import { loadAdminConfig } from '@/components/settings/admin-store';
import { ExamRoutineSlot } from './academics-store';
import { GlassSelect } from '@/components/ui/GlassSelect';

interface AdmitCardPrintModalProps {
  isOpen: boolean;
  exam: ExamRecord | null;
  slots: ExamRoutineSlot[];
  students: Student[];
  schoolSettings: SchoolSettings;
  currentSession: string;
  onClose: () => void;
}

function esc(val: string): string {
  return val
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function getDayShort(iso: string): string {
  try {
    const dt = new Date(`${iso}T00:00:00`);
    if (Number.isNaN(dt.getTime())) return '';
    return dt.toLocaleDateString('en-US', { weekday: 'short' });
  } catch {
    return '';
  }
}

export const AdmitCardPrintModal: React.FC<AdmitCardPrintModalProps> = ({
  isOpen,
  exam,
  slots,
  students,
  schoolSettings,
  currentSession,
  onClose,
}) => {
  const printBranding = useMemo(() => loadAdminConfig().printBranding, []);
  const [selectedStudentId, setSelectedStudentId] = useState<string>(students[0]?.id || '');

  const student = useMemo(
    () => students.find((s) => s.id === selectedStudentId) || students[0] || null,
    [students, selectedStudentId]
  );

  if (!isOpen || !exam || !student) return null;

  const serialNo = `ADM-${exam.id.replace(/[^a-zA-Z0-9]/g, '').toUpperCase()}-${student.roll}`;
  const issuedDate = new Date().toISOString().slice(0, 10);
  const primaryBuilding = slots[0]?.building || 'Main Academic Building';
  const primaryRoom = slots[0]?.room || 'Hall 101';
  const primarySeatRange = slots[0]?.seatRange || 'All Rolls';
  const totalExamMarks = slots.reduce((sum, s) => sum + s.fullMarks, 0);

  const handlePrintPdf = () => {
    const win = window.open('', '_blank', 'width=900,height=1050');
    if (!win) {
      window.print();
      return;
    }

    const logoHtml =
      printBranding.showLogoOnDocs && schoolSettings.schoolLogoUrl
        ? `<img src="${schoolSettings.schoolLogoUrl}" alt="Logo" style="width:66px;height:66px;border-radius:50%;object-fit:cover;background:#fff;padding:3px;border:2px solid rgba(56,189,248,0.7);box-shadow:0 6px 18px rgba(0,0,0,0.35);" />`
        : `<div style="width:64px;height:64px;border-radius:50%;background:linear-gradient(135deg,#10b981,#06b6d4);color:#fff;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:22px;border:2px solid rgba(255,255,255,0.45);">${esc(
            schoolSettings.schoolName.slice(0, 2).toUpperCase()
          )}</div>`;

    const sigHtml =
      printBranding.autoIncludeSignature && printBranding.signatureUrl
        ? `<img src="${printBranding.signatureUrl}" alt="Principal Signature" style="max-height:46px;max-width:145px;object-fit:contain;margin:0 auto 4px;display:block;" />`
        : `<div style="height:36px;"></div>`;

    const rowsHtml =
      slots.length > 0
        ? slots
            .map(
              (s, i) => `
          <tr style="background:${i % 2 === 0 ? '#ffffff' : '#f0fdfa'};">
            <td style="text-align:center;"><span style="display:inline-block;width:22px;height:22px;line-height:22px;border-radius:50%;background:#e0f2fe;color:#0369a1;font-weight:800;font-size:10.5px;">${
              i + 1
            }</span></td>
            <td style="font-family:monospace;font-weight:800;color:#0f766e;">${esc(
              s.date
            )} <span style="color:#64748b;font-weight:600;">(${getDayShort(s.date)})</span></td>
            <td><strong style="color:#0f172a;">${esc(
              s.subjectName
            )}</strong> <span style="display:inline-block;margin-left:5px;padding:1px 7px;border-radius:999px;background:#e0f2fe;color:#0284c7;font-family:monospace;font-size:9.5px;font-weight:800;">${esc(
                s.subjectCode
              )}</span>${
                s.paperType
                  ? `<div style="font-size:9px;color:#047857;font-weight:700;margin-top:2px;">${esc(s.paperType)}</div>`
                  : ''
              }</td>
            <td style="color:#b45309;font-weight:700;font-size:11px;">${esc(s.timeSlot)}</td>
            <td><span style="display:inline-block;padding:2px 8px;border-radius:999px;background:#f3e8ff;color:#7c3aed;font-weight:700;font-size:10px;">${esc(
              s.room
            )}</span><div style="font-size:9px;color:#475569;font-weight:600;margin-top:2px;">${esc(
              s.building || 'Main Building'
            )}</div></td>
            <td style="text-align:center;font-family:monospace;font-weight:800;color:#047857;">${
              s.fullMarks
            }</td>
            <td style="text-align:center;color:#94a3b8;font-size:10px;"></td>
          </tr>`
            )
            .join('')
        : `<tr><td colspan="7" style="text-align:center;padding:18px;color:#64748b;">No exam slots scheduled yet.</td></tr>`;

    win.document.write(`<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Admit Card — ${esc(student.name)} (${esc(exam.name)})</title>
  <style>
    @page { size: A4; margin: 10mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    body { font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; color: #0f172a; margin: 0; padding: 14px; background: #f8fafc; }
    .card { max-width: 760px; margin: 0 auto; border-radius: 24px; overflow: hidden; background: #ffffff; border: 1.5px solid #0ea5a4; box-shadow: 0 22px 50px rgba(6, 61, 58, 0.14); }
    .hero { background: linear-gradient(135deg, #042428 0%, #0a4d54 55%, #0c4a6e 100%); color: #ffffff; padding: 22px 26px; display: flex; align-items: center; justify-content: space-between; gap: 18px; position: relative; }
    .hero-line { height: 4px; background: linear-gradient(90deg, #10b981, #06b6d4, #6366f1, #f59e0b); }
    .school-left { display: flex; align-items: center; gap: 14px; }
    .school-title { margin: 0; font-size: 21px; font-weight: 900; letter-spacing: -0.02em; color: #ffffff; }
    .school-sub { margin: 3px 0 0; font-size: 11px; color: #a7f3d0; font-weight: 600; }
    .school-meta { margin: 5px 0 0; font-size: 10px; color: #cbd5e1; font-family: monospace; }
    .hero-right { text-align: right; }
    .admit-pill { display: inline-block; padding: 5px 14px; border-radius: 999px; background: linear-gradient(90deg, #10b981, #06b6d4); color: #042428; font-size: 10.5px; font-weight: 900; letter-spacing: 0.08em; text-transform: uppercase; }
    .exam-title { font-size: 14px; font-weight: 900; color: #ffffff; margin-top: 7px; }
    .serial { font-size: 10px; font-family: monospace; color: #7dd3fc; margin-top: 3px; }
    .body { padding: 22px 26px 24px; }
    .stu-panel { display: flex; align-items: center; justify-content: space-between; gap: 20px; padding: 16px 20px; border-radius: 18px; background: linear-gradient(135deg, #f0fdfa 0%, #eff6ff 100%); border: 1px solid #99f6e4; margin-bottom: 18px; }
    .stu-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px 22px; flex: 1; font-size: 11.5px; }
    .lbl { color: #475569; font-weight: 600; }
    .v-name { color: #0f172a; font-weight: 900; font-size: 13px; }
    .v-sky { color: #0284c7; font-weight: 800; font-family: monospace; }
    .v-violet { color: #7c3aed; font-weight: 800; }
    .v-teal { color: #0f766e; font-weight: 900; font-family: monospace; }
    .v-rose { color: #e11d48; font-weight: 900; }
    .v-emerald { color: #047857; font-weight: 800; }
    .photo-box { text-align: center; flex-shrink: 0; }
    .photo { width: 84px; height: 84px; border-radius: 20px; object-fit: cover; border: 3px solid #14b8a6; box-shadow: 0 8px 20px rgba(15, 118, 110, 0.25); }
    .verified-chip { display: inline-block; margin-top: 6px; padding: 2px 9px; border-radius: 999px; background: #dcfce7; color: #15803d; font-size: 9.5px; font-weight: 800; border: 1px solid #86efac; }
    .sec-title { font-size: 11px; font-weight: 900; text-transform: uppercase; letter-spacing: 0.08em; color: #0f766e; margin: 0 0 8px; display: flex; justify-content: space-between; align-items: center; }
    table { width: 100%; border-collapse: collapse; font-size: 11.5px; border-radius: 14px; overflow: hidden; border: 1px solid #cbd5e1; margin-bottom: 16px; }
    thead th { background: linear-gradient(90deg, #063d3a, #0c4a6e); color: #ffffff; padding: 9px 10px; text-align: left; font-size: 10px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.05em; }
    tbody td { padding: 8.5px 10px; border-bottom: 1px solid #e2e8f0; }
    .rules { padding: 12px 16px; border-radius: 14px; background: #fffbeb; border: 1px solid #fde68a; border-left: 4px solid #f59e0b; font-size: 10.5px; color: #78350f; margin-bottom: 22px; }
    .rules strong { color: #b45309; display: block; margin-bottom: 4px; font-size: 11px; }
    .rules ul { margin: 0; padding-left: 16px; line-height: 1.55; }
    .footer { display: flex; justify-content: space-between; align-items: flex-end; gap: 16px; padding-top: 14px; border-top: 1.5px dashed #cbd5e1; }
    .sig { text-align: center; min-width: 175px; }
    .sig-line { border-top: 1.5px solid #0f172a; padding-top: 5px; font-size: 11.5px; font-weight: 800; color: #0f172a; }
    .sig-role { font-size: 9.5px; color: #64748b; }
    .verify-box { text-align: center; padding: 7px 14px; border-radius: 12px; background: #f0fdfa; border: 1px solid #99f6e4; font-size: 9.5px; color: #0f766e; font-family: monospace; }
    @media print { body { padding: 0; background: #fff; } .card { box-shadow: none; } }
  </style>
</head>
<body>
  <div class="card">
    <div class="hero">
      <div class="school-left">
        ${logoHtml}
        <div>
          <h1 class="school-title">${esc(schoolSettings.schoolName)}</h1>
          <p class="school-sub">${esc(schoolSettings.tagline || 'Learn • Grow • Achieve')}</p>
          <p class="school-meta">${esc(schoolSettings.address)} • EIIN: ${esc(schoolSettings.eiin || '134521')} • ${esc(schoolSettings.board || 'Dhaka Board')}</p>
        </div>
      </div>
      <div class="hero-right">
        <span class="admit-pill">Official Exam Admit Card</span>
        <div class="exam-title">${esc(exam.name)}</div>
        <div class="serial">Serial: ${esc(serialNo)} • Session ${esc(currentSession)}</div>
      </div>
    </div>
    <div class="hero-line"></div>

    <div class="body">
      <div class="stu-panel">
        <div class="stu-grid">
          <div><span class="lbl">Student Name:</span> <span class="v-name">${esc(student.name)}</span></div>
          <div><span class="lbl">Admission ID:</span> <span class="v-sky">${esc(student.admissionNo)}</span></div>
          <div><span class="lbl">Class & Section:</span> <span class="v-violet">Class ${esc(student.class)} (Sec ${esc(student.section)})</span></div>
          <div><span class="lbl">Roll Number:</span> <span class="v-teal">#${esc(student.roll)}</span></div>
          <div><span class="lbl">Father's Name:</span> <strong style="color:#1e293b;">${esc(student.fatherName)}</strong></div>
          <div><span class="lbl">Mother's Name:</span> <strong style="color:#1e293b;">${esc(student.motherName)}</strong></div>
          <div><span class="lbl">Date of Birth:</span> <strong style="font-family:monospace;color:#334155;">${esc(student.dateOfBirth)}</strong></div>
          <div><span class="lbl">Blood Group:</span> <span class="v-rose">${esc(student.bloodGroup || 'B+')}</span> &nbsp;|&nbsp; <span class="lbl">Phone:</span> <span class="v-sky">${esc(student.contact)}</span></div>
          <div><span class="lbl">Exam Center:</span> <strong style="color:#0f766e;">${esc(primaryBuilding)} (${esc(primaryRoom)})</strong></div>
          <div><span class="lbl">Seat Plan:</span> <span class="v-teal">${esc(primarySeatRange)}</span> &nbsp;|&nbsp; <span class="v-emerald">✓ Eligible</span></div>
        </div>
        <div class="photo-box">
          <img class="photo" src="${student.photoUrl}" alt="${esc(student.name)}" />
          <div><span class="verified-chip">✓ EXAM ELIGIBLE</span></div>
        </div>
      </div>

      <div class="sec-title">
        <span>Examination Timetable & Seat Schedule</span>
        <span style="font-family:monospace;color:#0284c7;">${slots.length} Papers • Total ${totalExamMarks} Marks</span>
      </div>

      <table>
        <thead>
          <tr>
            <th style="text-align:center;">#</th>
            <th>Date & Day</th>
            <th>Subject & Code</th>
            <th>Time Slot</th>
            <th>Hall / Room</th>
            <th style="text-align:center;">Marks</th>
            <th style="text-align:center;">Invigilator</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>

      <div class="rules">
        <strong>Important Examination Guidelines & Reporting Rules</strong>
        <ul>
          <li>Students must report to the examination hall at least <strong>20 minutes</strong> prior to the scheduled start time.</li>
          <li>Carrying this <strong>Official Admit Card</strong> along with the Student ID Card is mandatory on every exam day.</li>
          <li>Smartwatches, mobile phones, or unauthorized electronic gadgets are strictly prohibited inside the exam room.</li>
          <li>Ensure the room invigilator signs the rightmost column during each paper for attendance validation.</li>
        </ul>
      </div>

      <div class="footer">
        <div class="sig">
          <div style="height:36px;"></div>
          <div class="sig-line">Class Teacher</div>
          <div class="sig-role">Verified Candidate</div>
        </div>

        <div class="verify-box">
          <div style="font-weight:900;color:#047857;">DIGITALLY VERIFIED</div>
          <div>${esc(serialNo)}</div>
          <div style="color:#64748b;">Issued: ${esc(issuedDate)}</div>
        </div>

        <div class="sig">
          ${sigHtml}
          <div class="sig-line">${esc(printBranding.principalName)}</div>
          <div class="sig-role">${esc(printBranding.principalTitle)}</div>
        </div>
      </div>
    </div>
  </div>
  <script>window.onload = () => { window.print(); };</script>
</body>
</html>`);
    win.document.close();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/70 backdrop-blur-md animate-fade-in">
      <div className="w-full max-w-4xl max-h-[92vh] overflow-y-auto ios-scroll glass-floating rounded-[32px] p-5 sm:p-7 space-y-5 border border-[var(--border-strong)] shadow-2xl">
        {/* Top Controls */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-black text-[var(--text-main)] flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-cyan-400" />
              <span>Futuristic Exam Admit Card Preview</span>
            </h3>
            <p className="text-xs text-[var(--text-muted)]">
              Select any student and save a color-accurate PDF with School Logo & Principal Signature
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <GlassSelect
              value={student.id}
              onChange={setSelectedStudentId}
              options={students.map((s) => ({
                value: s.id,
                label: `${s.name} (Roll ${s.roll})`,
              }))}
              className="px-3.5 py-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] text-xs font-bold min-w-[200px]"
              ariaLabel="Select student for admit card"
            />

            <button
              type="button"
              onClick={handlePrintPdf}
              className="px-4 py-2 rounded-full bg-gradient-to-r from-emerald-500 to-cyan-500 hover:brightness-110 text-slate-950 text-xs font-black flex items-center gap-1.5 shadow-lg transition-all"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print / Save PDF</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-full glass-pill flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-main)]"
              aria-label="Close admit card preview"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* LIVE FUTURISTIC MULTI-COLOR ADMIT CARD PREVIEW */}
        <div className="bg-white text-slate-900 rounded-3xl overflow-hidden border-2 border-teal-500 shadow-2xl">
          {/* Futuristic Hero Header */}
          <div className="bg-gradient-to-r from-[#042428] via-[#0A4D54] to-[#0C4A6E] text-white px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-cyan-300/60 bg-white/10 flex items-center justify-center font-black text-xl flex-shrink-0 shadow-lg">
                {printBranding.showLogoOnDocs && schoolSettings.schoolLogoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={schoolSettings.schoolLogoUrl}
                    alt={schoolSettings.schoolName}
                    className="w-full h-full object-cover bg-white"
                  />
                ) : (
                  schoolSettings.schoolName.slice(0, 2).toUpperCase()
                )}
              </div>
              <div>
                <h4 className="text-xl font-black tracking-tight">{schoolSettings.schoolName}</h4>
                <p className="text-[11px] font-semibold text-emerald-200">{schoolSettings.tagline}</p>
                <p className="text-[10px] font-mono text-slate-300 mt-0.5">
                  {schoolSettings.address} • EIIN: {schoolSettings.eiin || '134521'} • {schoolSettings.board || 'Dhaka Board'}
                </p>
              </div>
            </div>

            <div className="sm:text-right">
              <span className="inline-block px-3.5 py-1 rounded-full bg-gradient-to-r from-emerald-400 to-cyan-400 text-slate-950 text-[10px] font-black uppercase tracking-wider">
                Official Exam Admit Card
              </span>
              <p className="text-sm font-black mt-1.5">{exam.name}</p>
              <p className="text-[10px] font-mono text-sky-300">
                Serial: {serialNo} • Session {currentSession}
              </p>
            </div>
          </div>

          {/* Neon Accent Divider */}
          <div className="h-1 bg-gradient-to-r from-emerald-500 via-cyan-400 via-indigo-500 to-amber-400" />

          {/* Card Body */}
          <div className="p-6 space-y-5 text-xs">
            {/* Student Identity Panel */}
            <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-teal-50 to-sky-50 border border-teal-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 flex-1 w-full">
                <div><span className="text-slate-500 font-semibold">Student Name:</span> <strong className="text-slate-900 font-black ml-1">{student.name}</strong></div>
                <div><span className="text-slate-500 font-semibold">Admission ID:</span> <strong className="text-sky-600 font-mono ml-1">{student.admissionNo}</strong></div>
                <div><span className="text-slate-500 font-semibold">Class & Section:</span> <strong className="text-violet-700 ml-1">Class {student.class} (Sec {student.section})</strong></div>
                <div><span className="text-slate-500 font-semibold">Roll Number:</span> <strong className="text-teal-700 font-mono font-black ml-1">#{student.roll}</strong></div>
                <div><span className="text-slate-500 font-semibold">Father&apos;s Name:</span> <strong className="text-slate-800 ml-1">{student.fatherName}</strong></div>
                <div><span className="text-slate-500 font-semibold">Mother&apos;s Name:</span> <strong className="text-slate-800 ml-1">{student.motherName}</strong></div>
                <div><span className="text-slate-500 font-semibold">Date of Birth:</span> <strong className="text-slate-700 font-mono ml-1">{student.dateOfBirth}</strong></div>
                <div>
                  <span className="text-slate-500 font-semibold">Blood Group:</span>{' '}
                  <strong className="text-rose-600 font-black">{student.bloodGroup || 'B+'}</strong>
                  <span className="mx-1.5 text-slate-300">|</span>
                  <strong className="text-sky-700 font-mono">{student.contact}</strong>
                </div>
                <div><span className="text-slate-500 font-semibold">Exam Center:</span> <strong className="text-teal-700 ml-1">{primaryBuilding} ({primaryRoom})</strong></div>
                <div className="flex items-center gap-1 flex-wrap">
                  <span className="text-slate-500 font-semibold">Seat Plan:</span>
                  <strong className="text-teal-700 font-mono">{primarySeatRange}</strong>
                  <span className="inline-flex items-center gap-0.5 text-emerald-700 font-bold ml-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Eligible
                  </span>
                </div>
              </div>

              <div className="text-center flex-shrink-0 self-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={student.photoUrl}
                  alt={student.name}
                  className="w-20 h-20 rounded-2xl object-cover ring-3 ring-teal-500 shadow-lg mx-auto"
                />
                <span className="inline-block mt-1.5 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 border border-emerald-300 text-[9.5px] font-black">
                  ✓ EXAM ELIGIBLE
                </span>
              </div>
            </div>

            {/* Schedule Header */}
            <div className="flex items-center justify-between text-[11px] font-black uppercase tracking-wider text-teal-800">
              <span>Examination Timetable & Seat Schedule</span>
              <span className="font-mono text-sky-700">
                {slots.length} Papers • Total {totalExamMarks} Marks
              </span>
            </div>

            {/* Colored Timetable */}
            <div className="overflow-x-auto rounded-2xl border border-slate-200">
              <table className="w-full text-left text-[11.5px]">
                <thead>
                  <tr className="bg-gradient-to-r from-[#063D3A] to-[#0C4A6E] text-white text-[10px] uppercase">
                    <th className="py-2.5 px-3 text-center">#</th>
                    <th className="py-2.5 px-3">Date & Day</th>
                    <th className="py-2.5 px-3">Subject & Code</th>
                    <th className="py-2.5 px-3">Time Slot</th>
                    <th className="py-2.5 px-3">Hall / Room</th>
                    <th className="py-2.5 px-3 text-center">Marks</th>
                    <th className="py-2.5 px-3 text-center">Invigilator</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {slots.map((s, idx) => (
                    <tr key={s.id} className={idx % 2 === 0 ? 'bg-white' : 'bg-teal-50/50'}>
                      <td className="py-2.5 px-3 text-center">
                        <span className="inline-flex w-5 h-5 items-center justify-center rounded-full bg-sky-100 text-sky-700 font-black text-[10px]">
                          {idx + 1}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 font-mono font-bold text-teal-700">
                        {s.date} <span className="text-slate-500 font-normal">({getDayShort(s.date)})</span>
                      </td>
                      <td className="py-2.5 px-3">
                        <strong className="text-slate-900">{s.subjectName}</strong>
                        <span className="ml-1.5 px-2 py-0.5 rounded-full bg-sky-100 text-sky-700 font-mono text-[9.5px] font-bold">
                          {s.subjectCode}
                        </span>
                        {s.paperType && (
                          <span className="block text-[9.5px] font-semibold text-emerald-700 mt-0.5">
                            {s.paperType}
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 font-bold text-amber-700">{s.timeSlot}</td>
                      <td className="py-2.5 px-3">
                        <span className="px-2 py-0.5 rounded-full bg-violet-100 text-violet-700 font-bold text-[10.5px]">
                          {s.room}
                        </span>
                        <span className="block text-[9.5px] text-slate-500 font-medium mt-0.5">
                          {s.building || 'Main Building'}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-center font-mono font-black text-emerald-700">
                        {s.fullMarks}
                      </td>
                      <td className="py-2.5 px-3 text-center text-slate-300 text-[10px]">—</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Exam Instructions Box */}
            <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 border-l-4 border-l-amber-500 text-[10.5px] text-amber-900 space-y-1">
              <p className="font-black text-amber-700">Important Examination Guidelines</p>
              <ul className="list-disc pl-4 space-y-0.5">
                <li>Report to the examination hall at least <strong>20 minutes</strong> prior to the scheduled time.</li>
                <li>Bring this <strong>Official Admit Card</strong> and Student ID Card on every examination day.</li>
                <li>Mobile phones, smartwatches, or unauthorized electronic devices are strictly prohibited.</li>
              </ul>
            </div>

            {/* 3-Column Verification Footer */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pt-4 border-t border-dashed border-slate-300">
              <div className="text-center min-w-[150px]">
                <div className="h-9" />
                <div className="border-t border-slate-700 pt-1">
                  <p className="text-[11px] font-black text-slate-900">Class Teacher</p>
                  <p className="text-[9.5px] text-slate-500">Verified Candidate</p>
                </div>
              </div>

              <div className="px-4 py-2 rounded-xl bg-teal-50 border border-teal-200 text-center font-mono text-[9.5px] text-teal-800">
                <p className="font-black text-emerald-700">DIGITALLY VERIFIED</p>
                <p>{serialNo}</p>
                <p className="text-slate-500">Issued: {issuedDate}</p>
              </div>

              <div className="text-center min-w-[165px]">
                {printBranding.autoIncludeSignature && printBranding.signatureUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={printBranding.signatureUrl}
                    alt="Principal Signature"
                    className="h-10 mx-auto object-contain mb-1"
                  />
                ) : (
                  <div className="h-9" />
                )}
                <div className="border-t border-slate-700 pt-1">
                  <p className="text-[11px] font-black text-slate-900">{printBranding.principalName}</p>
                  <p className="text-[9.5px] text-slate-500">{printBranding.principalTitle}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
