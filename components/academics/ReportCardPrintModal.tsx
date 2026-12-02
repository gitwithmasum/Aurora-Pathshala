'use client';

import React, { useMemo } from 'react';
import { X, Printer, Share2, Trophy, Award } from 'lucide-react';
import { ExamRecord, SchoolSettings, Student } from '@/types';
import { loadAdminConfig } from '@/components/settings/admin-store';
import { CurriculumSubject } from './academics-store';

export interface TranscriptSubjectRow {
  subject: CurriculumSubject;
  obtained: number;
  grade: string;
  gpa: number;
  passed: boolean;
}

export interface TranscriptOverall {
  totalObtained: number;
  totalFull: number;
  percentage: number;
  gpa: number;
  grade: string;
  passed: boolean;
}

interface ReportCardPrintModalProps {
  isOpen: boolean;
  exam: ExamRecord | null;
  student: Student | null;
  subjectScores: TranscriptSubjectRow[];
  overall: TranscriptOverall | null;
  meritRank: number;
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

function getRemark(pct: number, passed: boolean): string {
  if (!passed) return 'Needs Special Attention';
  if (pct >= 85) return 'Outstanding Academic Performance';
  if (pct >= 75) return 'Excellent Progress — Keep It Up';
  if (pct >= 60) return 'Good Effort — Can Aim Higher';
  return 'Satisfactory — Regular Practice Recommended';
}

function getSubjectRemark(grade: string): string {
  if (grade === 'A+') return 'Excellent';
  if (grade === 'A' || grade === 'A-') return 'Very Good';
  if (grade === 'B') return 'Good';
  if (grade === 'C' || grade === 'D') return 'Pass';
  return 'Fail';
}

export const ReportCardPrintModal: React.FC<ReportCardPrintModalProps> = ({
  isOpen,
  exam,
  student,
  subjectScores,
  overall,
  meritRank,
  schoolSettings,
  currentSession,
  onClose,
}) => {
  const printBranding = useMemo(() => loadAdminConfig().printBranding, []);

  if (!isOpen || !exam || !student || !overall) return null;

  const attendanceAvg =
    student.attendanceMonthly.length > 0
      ? Math.round(
          student.attendanceMonthly.reduce((sum, m) => sum + m.percentage, 0) /
            student.attendanceMonthly.length
        )
      : 94;

  const serialNo = `TRC-${exam.id.replace(/[^a-zA-Z0-9]/g, '').toUpperCase()}-${student.roll}`;
  const issuedDate = new Date().toISOString().slice(0, 10);
  const teacherRemark = getRemark(overall.percentage, overall.passed);

  const handleShareWhatsApp = () => {
    const subjectLines = subjectScores
      .map((sc) => `• ${sc.subject.name}: ${sc.obtained}/${sc.subject.fullMarks} (${sc.grade})`)
      .join('\n');
    const text = `🎓 *${schoolSettings.schoolName}* — Academic Result\n📋 *${exam.name}* (Session ${currentSession})\n\n👤 *${student.name}* (Class ${student.class}, Sec ${student.section}, Roll ${student.roll})\n\n${subjectLines}\n\n🏆 *Total:* ${overall.totalObtained}/${overall.totalFull} (${overall.percentage}%)\n⭐ *GPA:* ${overall.gpa.toFixed(2)} (${overall.grade}) | *Merit Position:* #${meritRank}\n📅 *Attendance:* ${attendanceAvg}%`;
    const digits = student.contact.replace(/\D/g, '');
    const base = digits ? `https://wa.me/88${digits}?text=` : 'https://wa.me/?text=';
    window.open(`${base}${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
  };

  const handlePrintPdf = () => {
    const win = window.open('', '_blank', 'width=920,height=1060');
    if (!win) {
      window.print();
      return;
    }

    const logoHtml =
      printBranding.showLogoOnDocs && schoolSettings.schoolLogoUrl
        ? `<img src="${schoolSettings.schoolLogoUrl}" style="width:66px;height:66px;border-radius:50%;object-fit:cover;background:#fff;padding:3px;border:2px solid rgba(56,189,248,0.75);" />`
        : `<div style="width:64px;height:64px;border-radius:50%;background:linear-gradient(135deg,#10b981,#06b6d4);color:#fff;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:22px;border:2px solid rgba(255,255,255,0.45);">${esc(
            schoolSettings.schoolName.slice(0, 2).toUpperCase()
          )}</div>`;

    const sigHtml =
      printBranding.autoIncludeSignature && printBranding.signatureUrl
        ? `<img src="${printBranding.signatureUrl}" style="max-height:46px;max-width:145px;object-fit:contain;margin:0 auto 4px;display:block;" />`
        : `<div style="height:36px;"></div>`;

    const subjectRows = subjectScores
      .map((sc, idx) => {
        const badgeBg =
          sc.grade === 'A+'
            ? '#dcfce7;color:#15803d;'
            : sc.grade === 'A' || sc.grade === 'A-'
            ? '#e0f2fe;color:#0369a1;'
            : sc.passed
            ? '#fef3c7;color:#b45309;'
            : '#ffe4e6;color:#be123c;';
        return `
      <tr style="background:${idx % 2 === 0 ? '#ffffff' : '#f0fdfa'};">
        <td style="font-family:monospace;color:#0284c7;font-weight:800;">${esc(sc.subject.code)}</td>
        <td><strong style="color:#0f172a;">${esc(sc.subject.name)}</strong> <span style="font-size:9.5px;color:#64748b;">(${esc(
          sc.subject.type
        )})</span></td>
        <td style="text-align:center;font-family:monospace;color:#475569;">${sc.subject.fullMarks}</td>
        <td style="text-align:center;font-family:monospace;font-weight:900;color:${
          sc.passed ? '#0f766e' : '#be123c'
        };">${sc.obtained}</td>
        <td style="text-align:center;"><span style="display:inline-block;padding:2px 10px;border-radius:999px;font-weight:900;font-size:10.5px;background:${badgeBg}">${esc(
          sc.grade
        )}</span></td>
        <td style="text-align:center;font-family:monospace;font-weight:900;color:#0f172a;">${sc.gpa.toFixed(
          2
        )}</td>
        <td style="color:#475569;font-size:10.5px;font-weight:600;">${getSubjectRemark(sc.grade)}</td>
      </tr>`;
      })
      .join('');

    win.document.write(`<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Academic Transcript — ${esc(student.name)} (${esc(exam.name)})</title>
  <style>
    @page { size: A4; margin: 10mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    body { font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; color: #0f172a; margin: 0; padding: 14px; background: #f8fafc; }
    .sheet { max-width: 770px; margin: 0 auto; border-radius: 24px; overflow: hidden; background: #ffffff; border: 1.5px solid #0ea5a4; box-shadow: 0 22px 50px rgba(6, 61, 58, 0.14); }
    .hero { background: linear-gradient(135deg, #042428 0%, #0a4d54 55%, #0c4a6e 100%); color: #ffffff; padding: 22px 26px; display: flex; align-items: center; justify-content: space-between; gap: 18px; }
    .line { height: 4px; background: linear-gradient(90deg, #10b981, #06b6d4, #8b5cf6, #f59e0b); }
    .body { padding: 20px 26px 24px; }
    .stu { display: flex; align-items: center; justify-content: space-between; gap: 18px; padding: 15px 18px; border-radius: 16px; background: linear-gradient(135deg, #f0fdfa 0%, #eff6ff 100%); border: 1px solid #99f6e4; margin-bottom: 16px; }
    .stu-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 7px 22px; flex: 1; font-size: 11.5px; }
    .lbl { color: #475569; font-weight: 600; }
    .photo { width: 78px; height: 78px; border-radius: 18px; object-fit: cover; border: 3px solid #14b8a6; }
    .merit-chip { display: inline-block; margin-top: 5px; padding: 2px 10px; border-radius: 999px; background: linear-gradient(90deg, #fbbf24, #f59e0b); color: #0f172a; font-size: 9.5px; font-weight: 900; }
    table { width: 100%; border-collapse: collapse; font-size: 11.5px; border-radius: 14px; overflow: hidden; border: 1px solid #cbd5e1; margin-bottom: 16px; }
    thead th { background: linear-gradient(90deg, #063d3a, #0c4a6e); color: #ffffff; padding: 9px 10px; text-align: left; font-size: 9.5px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.05em; }
    tbody td { padding: 8px 10px; border-bottom: 1px solid #e2e8f0; }
    .kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 14px; }
    .kpi { padding: 10px 12px; border-radius: 14px; text-align: center; border: 1px solid #e2e8f0; }
    .scale { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 6px; padding: 9px 14px; border-radius: 12px; background: #f8fafc; border: 1px solid #e2e8f0; font-size: 9.5px; color: #475569; font-family: monospace; margin-bottom: 14px; }
    .remark { padding: 10px 14px; border-radius: 12px; background: #f0fdfa; border: 1px solid #99f6e4; border-left: 4px solid #10b981; font-size: 11px; color: #065f46; margin-bottom: 22px; }
    .footer { display: flex; justify-content: space-between; align-items: flex-end; gap: 16px; padding-top: 12px; border-top: 1.5px dashed #cbd5e1; }
    .sig { text-align: center; min-width: 170px; }
    .sig-line { border-top: 1.5px solid #0f172a; padding-top: 5px; font-size: 11.5px; font-weight: 800; }
    .verify { text-align: center; padding: 6px 12px; border-radius: 10px; background: #f0fdfa; border: 1px solid #99f6e4; font-size: 9.5px; font-family: monospace; color: #0f766e; }
    @media print { body { padding: 0; background: #fff; } .sheet { box-shadow: none; } }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="hero">
      <div style="display:flex;align-items:center;gap:14px;">
        ${logoHtml}
        <div>
          <h1 style="margin:0;font-size:21px;font-weight:900;">${esc(schoolSettings.schoolName)}</h1>
          <p style="margin:3px 0 0;font-size:11px;color:#a7f3d0;font-weight:600;">${esc(schoolSettings.tagline || 'Learn • Grow • Achieve')}</p>
          <p style="margin:4px 0 0;font-size:10px;color:#cbd5e1;font-family:monospace;">${esc(schoolSettings.address)} • EIIN: ${esc(schoolSettings.eiin || '134521')} • ${esc(schoolSettings.board || 'Dhaka Board')}</p>
        </div>
      </div>
      <div style="text-align:right;">
        <span style="display:inline-block;padding:5px 14px;border-radius:999px;background:linear-gradient(90deg,#10b981,#06b6d4);color:#042428;font-size:10px;font-weight:900;letter-spacing:0.08em;text-transform:uppercase;">Academic Transcript</span>
        <div style="font-size:14px;font-weight:900;margin-top:7px;">${esc(exam.name)}</div>
        <div style="font-size:10px;font-family:monospace;color:#7dd3fc;margin-top:2px;">Ref: ${esc(serialNo)} • Session ${esc(currentSession)}</div>
      </div>
    </div>
    <div class="line"></div>

    <div class="body">
      <div class="stu">
        <div class="stu-grid">
          <div><span class="lbl">Student Name:</span> <strong style="color:#0f172a;font-size:12.5px;">${esc(student.name)}</strong></div>
          <div><span class="lbl">Admission ID:</span> <strong style="color:#0284c7;font-family:monospace;">${esc(student.admissionNo)}</strong></div>
          <div><span class="lbl">Class & Section:</span> <strong style="color:#7c3aed;">Class ${esc(student.class)} (Sec ${esc(student.section)})</strong></div>
          <div><span class="lbl">Roll Number:</span> <strong style="color:#0f766e;font-family:monospace;">#${esc(student.roll)}</strong></div>
          <div><span class="lbl">Father's Name:</span> <strong>${esc(student.fatherName)}</strong></div>
          <div><span class="lbl">Mother's Name:</span> <strong>${esc(student.motherName)}</strong></div>
          <div><span class="lbl">Attendance Rate:</span> <strong style="color:#047857;font-family:monospace;">${attendanceAvg}%</strong></div>
          <div><span class="lbl">Result Status:</span> <strong style="color:${overall.passed ? '#047857' : '#be123c'};">${overall.passed ? '✓ PASSED & PROMOTED' : '✗ NEEDS IMPROVEMENT'}</strong></div>
        </div>
        <div style="text-align:center;">
          <img class="photo" src="${student.photoUrl}" alt="${esc(student.name)}" />
          <div><span class="merit-chip">★ MERIT #${meritRank}</span></div>
        </div>
      </div>

      <table>
        <thead>
          <tr>
            <th>Code</th>
            <th>Subject</th>
            <th style="text-align:center;">Full</th>
            <th style="text-align:center;">Obtained</th>
            <th style="text-align:center;">Grade</th>
            <th style="text-align:center;">GP (5.00)</th>
            <th>Remarks</th>
          </tr>
        </thead>
        <tbody>${subjectRows}</tbody>
      </table>

      <div class="kpis">
        <div class="kpi" style="background:#f0fdfa;border-color:#99f6e4;"><div style="font-size:9.5px;color:#0f766e;font-weight:800;">TOTAL MARKS</div><div style="font-size:17px;font-weight:900;font-family:monospace;color:#0f172a;margin-top:2px;">${overall.totalObtained}/${overall.totalFull}</div></div>
        <div class="kpi" style="background:#eff6ff;border-color:#bfdbfe;"><div style="font-size:9.5px;color:#0284c7;font-weight:800;">PERCENTAGE</div><div style="font-size:17px;font-weight:900;font-family:monospace;color:#0369a1;margin-top:2px;">${overall.percentage}%</div></div>
        <div class="kpi" style="background:#ecfdf5;border-color:#a7f3d0;"><div style="font-size:9.5px;color:#047857;font-weight:800;">FINAL GPA</div><div style="font-size:17px;font-weight:900;font-family:monospace;color:#047857;margin-top:2px;">${overall.gpa.toFixed(2)}</div></div>
        <div class="kpi" style="background:#fffbeb;border-color:#fde68a;"><div style="font-size:9.5px;color:#b45309;font-weight:800;">GRADE / MERIT</div><div style="font-size:17px;font-weight:900;color:#b45309;margin-top:2px;">${esc(overall.grade)} (#${meritRank})</div></div>
      </div>

      <div class="scale">
        <span><strong>NCTB 5.00 Scale:</strong></span>
        <span style="color:#047857;font-weight:700;">A+ 80–100 (5.00)</span>
        <span style="color:#0284c7;font-weight:700;">A 70–79 (4.00)</span>
        <span>A- 60–69 (3.50)</span>
        <span>B 50–59 (3.00)</span>
        <span>C 40–49 (2.00)</span>
        <span>D 33–39 (1.00)</span>
        <span style="color:#be123c;font-weight:700;">F &lt;33 (0.00)</span>
      </div>

      <div class="remark">
        <strong>Class Teacher&apos;s Assessment:</strong> ${esc(teacherRemark)}
      </div>

      <div class="footer">
        <div class="sig">
          <div style="height:36px;"></div>
          <div class="sig-line">Class Teacher</div>
          <div style="font-size:9.5px;color:#64748b;">Prepared & Verified</div>
        </div>
        <div class="verify">
          <div style="font-weight:900;color:#047857;">VERIFIED TRANSCRIPT</div>
          <div>${esc(serialNo)}</div>
          <div style="color:#64748b;">Issued: ${esc(issuedDate)}</div>
        </div>
        <div class="sig">
          ${sigHtml}
          <div class="sig-line">${esc(printBranding.principalName)}</div>
          <div style="font-size:9.5px;color:#64748b;">${esc(printBranding.principalTitle)}</div>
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
        {/* Modal Top Controls */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-black text-[var(--text-main)] flex items-center gap-2">
              <Award className="w-5 h-5 text-emerald-400" />
              <span>Official Report Card & Transcript Preview</span>
            </h3>
            <p className="text-xs text-[var(--text-muted)]">
              {student.name} • {exam.name} • NCTB 5.00 GPA Scale
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleShareWhatsApp}
              className="px-3.5 py-2 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-emerald-400 hover:bg-emerald-500 hover:text-white text-xs font-bold flex items-center gap-1.5 transition-all"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>Share WhatsApp</span>
            </button>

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
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* LIVE MULTI-COLOR TRANSCRIPT PREVIEW */}
        <div className="bg-white text-slate-900 rounded-3xl overflow-hidden border-2 border-teal-500 shadow-2xl">
          <div className="bg-gradient-to-r from-[#042428] via-[#0A4D54] to-[#0C4A6E] text-white px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-cyan-300/60 bg-white/10 flex items-center justify-center font-black text-xl flex-shrink-0">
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
                  {schoolSettings.address} • EIIN: {schoolSettings.eiin || '134521'}
                </p>
              </div>
            </div>

            <div className="sm:text-right">
              <span className="inline-block px-3.5 py-1 rounded-full bg-gradient-to-r from-emerald-400 to-cyan-400 text-slate-950 text-[10px] font-black uppercase tracking-wider">
                Academic Transcript
              </span>
              <p className="text-sm font-black mt-1.5">{exam.name}</p>
              <p className="text-[10px] font-mono text-sky-300">
                Ref: {serialNo} • Session {currentSession}
              </p>
            </div>
          </div>

          <div className="h-1 bg-gradient-to-r from-emerald-500 via-cyan-400 via-violet-500 to-amber-400" />

          <div className="p-6 space-y-5 text-xs">
            {/* Student Summary */}
            <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-teal-50 to-sky-50 border border-teal-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 flex-1 w-full">
                <div><span className="text-slate-500 font-semibold">Student:</span> <strong className="text-slate-900 font-black ml-1">{student.name}</strong></div>
                <div><span className="text-slate-500 font-semibold">Admission ID:</span> <strong className="text-sky-600 font-mono ml-1">{student.admissionNo}</strong></div>
                <div><span className="text-slate-500 font-semibold">Class & Section:</span> <strong className="text-violet-700 ml-1">Class {student.class} (Sec {student.section})</strong></div>
                <div><span className="text-slate-500 font-semibold">Roll Number:</span> <strong className="text-teal-700 font-mono font-black ml-1">#{student.roll}</strong></div>
                <div><span className="text-slate-500 font-semibold">Father&apos;s Name:</span> <strong className="ml-1">{student.fatherName}</strong></div>
                <div><span className="text-slate-500 font-semibold">Attendance:</span> <strong className="text-emerald-700 font-mono ml-1">{attendanceAvg}%</strong></div>
              </div>

              <div className="text-center flex-shrink-0 self-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={student.photoUrl}
                  alt={student.name}
                  className="w-18 h-18 w-[72px] h-[72px] rounded-2xl object-cover ring-2 ring-teal-500 shadow-md mx-auto"
                />
                <span className="inline-flex items-center gap-1 mt-1.5 px-2.5 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[9.5px] font-black">
                  <Trophy className="w-2.5 h-2.5" /> MERIT #{meritRank}
                </span>
              </div>
            </div>

            {/* Subject Scores Table */}
            <div className="overflow-x-auto rounded-2xl border border-slate-200">
              <table className="w-full text-left text-[11.5px]">
                <thead>
                  <tr className="bg-gradient-to-r from-[#063D3A] to-[#0C4A6E] text-white text-[10px] uppercase">
                    <th className="py-2.5 px-3">Code</th>
                    <th className="py-2.5 px-3">Subject</th>
                    <th className="py-2.5 px-3 text-center">Full</th>
                    <th className="py-2.5 px-3 text-center">Obtained</th>
                    <th className="py-2.5 px-3 text-center">Grade</th>
                    <th className="py-2.5 px-3 text-center">GP (5.00)</th>
                    <th className="py-2.5 px-3">Remarks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {subjectScores.map((sc, idx) => (
                    <tr key={sc.subject.id} className={idx % 2 === 0 ? 'bg-white' : 'bg-teal-50/50'}>
                      <td className="py-2.5 px-3 font-mono font-bold text-sky-700">{sc.subject.code}</td>
                      <td className="py-2.5 px-3 font-bold text-slate-900">{sc.subject.name}</td>
                      <td className="py-2.5 px-3 text-center font-mono text-slate-600">{sc.subject.fullMarks}</td>
                      <td className={`py-2.5 px-3 text-center font-mono font-black ${sc.passed ? 'text-teal-700' : 'text-rose-600'}`}>
                        {sc.obtained}
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        <span
                          className={`px-2.5 py-0.5 rounded-full font-black text-[10.5px] ${
                            sc.grade === 'A+'
                              ? 'bg-emerald-100 text-emerald-700'
                              : sc.grade === 'A' || sc.grade === 'A-'
                              ? 'bg-sky-100 text-sky-700'
                              : sc.passed
                              ? 'bg-amber-100 text-amber-700'
                              : 'bg-rose-100 text-rose-700'
                          }`}
                        >
                          {sc.grade}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-center font-mono font-black text-slate-900">
                        {sc.gpa.toFixed(2)}
                      </td>
                      <td className="py-2.5 px-3 text-slate-600 font-medium">{getSubjectRemark(sc.grade)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* KPI Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
              <div className="p-3 rounded-2xl bg-teal-50 border border-teal-200">
                <span className="text-[9.5px] font-black text-teal-700 uppercase">Total Marks</span>
                <p className="text-base font-black font-mono text-slate-900 mt-0.5">
                  {overall.totalObtained}/{overall.totalFull}
                </p>
              </div>
              <div className="p-3 rounded-2xl bg-sky-50 border border-sky-200">
                <span className="text-[9.5px] font-black text-sky-700 uppercase">Percentage</span>
                <p className="text-base font-black font-mono text-sky-700 mt-0.5">{overall.percentage}%</p>
              </div>
              <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200">
                <span className="text-[9.5px] font-black text-emerald-700 uppercase">Final GPA</span>
                <p className="text-base font-black font-mono text-emerald-700 mt-0.5">{overall.gpa.toFixed(2)}</p>
              </div>
              <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200">
                <span className="text-[9.5px] font-black text-amber-700 uppercase">Grade / Merit</span>
                <p className="text-base font-black text-amber-700 mt-0.5">
                  {overall.grade} (#{meritRank})
                </p>
              </div>
            </div>

            {/* Grading Scale + Assessment */}
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-2 text-[9.5px] font-mono text-slate-600">
              <strong className="text-slate-800">NCTB 5.00 Scale:</strong>
              <span className="text-emerald-700 font-bold">A+ 80–100 (5.00)</span>
              <span className="text-sky-700 font-bold">A 70–79 (4.00)</span>
              <span>A- 60–69 (3.50)</span>
              <span>B 50–59 (3.00)</span>
              <span>C 40–49 (2.00)</span>
              <span>D 33–39 (1.00)</span>
              <span className="text-rose-600 font-bold">F &lt;33 (0.00)</span>
            </div>

            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 border-l-4 border-l-emerald-500 text-[11px] text-emerald-900">
              <strong>Class Teacher&apos;s Assessment:</strong> {teacherRemark}
            </div>

            {/* Footer */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pt-3 border-t border-dashed border-slate-300">
              <div className="text-center min-w-[145px]">
                <div className="h-9" />
                <div className="border-t border-slate-700 pt-1">
                  <p className="text-[11px] font-black text-slate-900">Class Teacher</p>
                  <p className="text-[9.5px] text-slate-500">Prepared & Verified</p>
                </div>
              </div>
              <div className="px-4 py-2 rounded-xl bg-teal-50 border border-teal-200 text-center font-mono text-[9.5px] text-teal-800">
                <p className="font-black text-emerald-700">VERIFIED TRANSCRIPT</p>
                <p>{serialNo}</p>
              </div>
              <div className="text-center min-w-[165px]">
                {printBranding.autoIncludeSignature && printBranding.signatureUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={printBranding.signatureUrl} alt="" className="h-10 mx-auto object-contain mb-1" />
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
