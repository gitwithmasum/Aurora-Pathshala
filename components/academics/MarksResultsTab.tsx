'use client';

import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Award,
  Download,
  Printer,
  Trophy,
} from 'lucide-react';
import { ExamRecord, SchoolSettings, Student } from '@/types';
import { loadAdminConfig } from '@/components/settings/admin-store';
import {
  CurriculumSubject,
  MarksLedger,
  calculateBangladeshGrade,
  calculateOverallResult,
  getStudentMarksForExam,
} from './academics-store';

interface MarksResultsTabProps {
  mode: 'marks' | 'results';
  exams: ExamRecord[];
  subjects: CurriculumSubject[];
  students: Student[];
  marksLedger: MarksLedger;
  schoolSettings: SchoolSettings;
  currentSession: string;
  onUpdateMarks: (next: MarksLedger) => void;
}

export const MarksResultsTab: React.FC<MarksResultsTabProps> = ({
  mode,
  exams,
  subjects,
  students,
  marksLedger,
  schoolSettings,
  currentSession,
  onUpdateMarks,
}) => {
  const [selectedExamId, setSelectedExamId] = useState<string>(exams[0]?.id || 'ex-1');
  const [savedToast, setSavedToast] = useState(false);

  const selectedExam = exams.find((e) => e.id === selectedExamId) || exams[0];
  const displaySubjects = useMemo(() => subjects.slice(0, 6), [subjects]);
  const subjectIds = useMemo(() => displaySubjects.map((s) => s.id), [displaySubjects]);

  const handleMarkChange = (student: Student, subjectId: string, fullMarks: number, rawVal: string) => {
    const num = Math.max(0, Math.min(fullMarks, parseInt(rawVal, 10) || 0));
    const key = `${selectedExamId}::${student.id}`;
    const existing = getStudentMarksForExam(marksLedger, selectedExamId, student, subjectIds);
    onUpdateMarks({
      ...marksLedger,
      [key]: { ...existing, [subjectId]: num },
    });
  };

  const computedRows = useMemo(() => {
    const rows = students.map((student) => {
      const scoreMap = getStudentMarksForExam(marksLedger, selectedExamId, student, subjectIds);
      const subjectScores = displaySubjects.map((sub) => {
        const obtained = scoreMap[sub.id] ?? 0;
        const g = calculateBangladeshGrade(obtained, sub.fullMarks);
        return { subject: sub, obtained, ...g };
      });
      const overall = calculateOverallResult(
        subjectScores.map((s) => ({ marks: s.obtained, fullMarks: s.subject.fullMarks }))
      );
      return { student, scoreMap, subjectScores, overall };
    });

    // Rank by passed first, then GPA desc, then total obtained desc
    const sorted = [...rows].sort((a, b) => {
      if (a.overall.passed !== b.overall.passed) return a.overall.passed ? -1 : 1;
      if (b.overall.gpa !== a.overall.gpa) return b.overall.gpa - a.overall.gpa;
      return b.overall.totalObtained - a.overall.totalObtained;
    });

    const rankMap: Record<string, number> = {};
    sorted.forEach((r, idx) => {
      rankMap[r.student.id] = idx + 1;
    });

    return { rows, sorted, rankMap };
  }, [students, marksLedger, selectedExamId, subjectIds, displaySubjects]);

  const handleExportTabulationCSV = () => {
    const headers = [
      'Merit Rank',
      'Roll',
      'Student Name',
      'Class',
      ...displaySubjects.map((s) => `${s.name} (${s.fullMarks})`),
      'Total Obtained',
      'Percentage',
      'GPA (5.00)',
      'Grade',
    ];
    const csvRows = computedRows.sorted.map((r, idx) => [
      idx + 1,
      r.student.roll,
      `"${r.student.name}"`,
      `Class ${r.student.class}`,
      ...r.subjectScores.map((sc) => sc.obtained),
      r.overall.totalObtained,
      `${r.overall.percentage}%`,
      r.overall.gpa.toFixed(2),
      r.overall.grade,
    ]);
    const csv = [headers.join(','), ...csvRows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `aurora-pathshala-tabulation-${selectedExamId}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handlePrintReportCard = (row: (typeof computedRows.rows)[number], rank: number) => {
    const printBranding = loadAdminConfig().printBranding;
    const win = window.open('', '_blank', 'width=860,height=960');
    if (!win) {
      window.print();
      return;
    }

    const logo =
      printBranding.showLogoOnDocs && schoolSettings.schoolLogoUrl
        ? `<img src="${schoolSettings.schoolLogoUrl}" style="width:66px;height:66px;border-radius:50%;object-fit:cover;border:2px solid #087e83;" />`
        : `<div style="width:62px;height:62px;border-radius:50%;background:#087e83;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:20px;">${schoolSettings.schoolName.slice(0, 2).toUpperCase()}</div>`;

    const sig =
      printBranding.autoIncludeSignature && printBranding.signatureUrl
        ? `<img src="${printBranding.signatureUrl}" style="max-height:48px;max-width:150px;object-fit:contain;margin:0 auto 4px;" />`
        : `<div style="height:36px;"></div>`;

    const subjectRows = row.subjectScores
      .map(
        (sc) => `
      <tr>
        <td style="font-family:monospace;">${sc.subject.code}</td>
        <td><strong>${sc.subject.name}</strong></td>
        <td style="text-align:center;font-family:monospace;">${sc.subject.fullMarks}</td>
        <td style="text-align:center;font-family:monospace;font-weight:800;">${sc.obtained}</td>
        <td style="text-align:center;font-weight:800;color:${sc.passed ? '#047857' : '#be123c'};">${sc.grade}</td>
        <td style="text-align:center;font-family:monospace;font-weight:800;">${sc.gpa.toFixed(2)}</td>
      </tr>`
      )
      .join('');

    win.document.write(`<!DOCTYPE html>
<html><head><meta charset="utf-8" /><title>Transcript — ${row.student.name}</title>
<style>
  body { font-family: system-ui, -apple-system, sans-serif; color:#0f172a; padding:28px; }
  .sheet { max-width:740px; margin:0 auto; border:2px solid #087e83; border-radius:18px; padding:32px 36px; }
  .head { display:flex; align-items:center; justify-content:space-between; border-bottom:2px solid #087e83; padding-bottom:14px; margin-bottom:20px; }
  .stu { display:flex; justify-content:space-between; align-items:center; gap:16px; background:#f8fafc; padding:14px 18px; border-radius:12px; border:1px solid #e2e8f0; font-size:12px; margin-bottom:20px; }
  table { width:100%; border-collapse:collapse; font-size:12px; margin-bottom:20px; }
  th, td { border:1px solid #cbd5e1; padding:9px 10px; }
  th { background:#f1f5f9; font-weight:800; }
  .summary { display:grid; grid-template-columns:repeat(4,1fr); gap:10px; text-align:center; margin-bottom:24px; }
  .box { padding:10px; border-radius:12px; background:#ecfdf5; border:1px solid #a7f3d0; }
  .foot { display:flex; justify-content:space-between; align-items:flex-end; margin-top:44px; font-size:11.5px; }
  .sig { text-align:center; min-width:170px; }
  .sig-line { border-top:1px solid #334155; padding-top:5px; font-weight:800; }
  @media print { body { padding:0; } }
</style></head><body>
  <div class="sheet">
    <div class="head">
      <div style="display:flex;align-items:center;gap:14px;">${logo}<div><h1 style="margin:0;font-size:20px;">${schoolSettings.schoolName}</h1><p style="margin:3px 0 0;font-size:11px;color:#475569;">${schoolSettings.address} • EIIN: ${schoolSettings.eiin || '134521'}</p></div></div>
      <div style="text-align:right;"><span style="background:#e6f7f7;color:#087e83;padding:4px 12px;border-radius:999px;font-weight:800;font-size:10.5px;">ACADEMIC TRANSCRIPT</span><div style="font-weight:900;font-size:12.5px;margin-top:6px;">${selectedExam?.name || 'Examination'}</div><div style="font-size:10.5px;color:#64748b;">Session ${currentSession}</div></div>
    </div>
    <div class="stu">
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px 24px;flex:1;">
        <div><strong>Student Name:</strong> ${row.student.name}</div>
        <div><strong>Admission ID:</strong> ${row.student.admissionNo}</div>
        <div><strong>Class & Section:</strong> Class ${row.student.class} (${row.student.section})</div>
        <div><strong>Roll No:</strong> ${row.student.roll}</div>
        <div><strong>Father's Name:</strong> ${row.student.fatherName}</div>
        <div><strong>Merit Position:</strong> #${rank} in Class</div>
      </div>
      <img src="${row.student.photoUrl}" style="width:70px;height:70px;border-radius:14px;object-fit:cover;border:2px solid #087e83;" />
    </div>
    <table>
      <thead><tr><th>Code</th><th style="text-align:left;">Subject</th><th>Full Marks</th><th>Obtained</th><th>Grade</th><th>GP (5.00)</th></tr></thead>
      <tbody>${subjectRows}</tbody>
    </table>
    <div class="summary">
      <div class="box"><div style="font-size:10px;color:#475569;">TOTAL MARKS</div><div style="font-size:17px;font-weight:900;font-family:monospace;">${row.overall.totalObtained}/${row.overall.totalFull}</div></div>
      <div class="box"><div style="font-size:10px;color:#475569;">PERCENTAGE</div><div style="font-size:17px;font-weight:900;font-family:monospace;">${row.overall.percentage}%</div></div>
      <div class="box"><div style="font-size:10px;color:#475569;">FINAL GPA</div><div style="font-size:17px;font-weight:900;font-family:monospace;color:#047857;">${row.overall.gpa.toFixed(2)}</div></div>
      <div class="box"><div style="font-size:10px;color:#475569;">GRADE / MERIT</div><div style="font-size:17px;font-weight:900;color:#047857;">${row.overall.grade} (#${rank})</div></div>
    </div>
    <div class="foot">
      <div class="sig"><div style="height:36px;"></div><div class="sig-line">Class Teacher</div></div>
      <div class="sig">${sig}<div class="sig-line">${printBranding.principalName}</div><div style="font-size:10px;color:#64748b;">${printBranding.principalTitle}</div></div>
    </div>
  </div>
  <script>window.onload = () => { window.print(); };</script>
</body></html>`);
    win.document.close();
  };

  if (mode === 'results') {
    const passCount = computedRows.sorted.filter((r) => r.overall.passed).length;
    const passRate =
      computedRows.sorted.length > 0 ? Math.round((passCount / computedRows.sorted.length) * 100) : 0;
    const aPlusCount = computedRows.sorted.filter((r) => r.overall.grade === 'A+').length;
    const avgGpa =
      computedRows.sorted.length > 0
        ? (
            computedRows.sorted.reduce((sum, r) => sum + r.overall.gpa, 0) /
            computedRows.sorted.length
          ).toFixed(2)
        : '0.00';

    return (
      <div className="space-y-6 animate-fade-in">
        {/* Header & KPIs */}
        <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-amber-500/15 border border-amber-400/30 flex items-center justify-center text-amber-400 flex-shrink-0">
                <Trophy className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-[var(--text-main)]">
                  Class Merit List & Tabulation Sheet
                </h3>
                <p className="text-xs text-[var(--text-muted)]">
                  Auto-ranked on Bangladesh NCTB 5.00 GPA scale • Print official student transcripts
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <select
                value={selectedExamId}
                onChange={(e) => setSelectedExamId(e.target.value)}
                className="px-3.5 py-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] text-xs font-bold focus:outline-none"
              >
                {exams.map((ex) => (
                  <option key={ex.id} value={ex.id}>
                    {ex.name}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={handleExportTabulationCSV}
                className="px-4 py-2 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-emerald-400 hover:bg-emerald-500 hover:text-white text-xs font-bold flex items-center gap-1.5 transition-all"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Tabulation CSV</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 rounded-2xl border border-emerald-500/25 bg-emerald-500/5">
              <span className="text-[10.5px] font-bold text-emerald-400 block">Pass Rate</span>
              <p className="text-2xl font-black font-mono text-emerald-400 mt-1">{passRate}%</p>
            </div>
            <div className="p-4 rounded-2xl border border-amber-500/25 bg-amber-500/5">
              <span className="text-[10.5px] font-bold text-amber-400 block">A+ Achievers</span>
              <p className="text-2xl font-black font-mono text-amber-400 mt-1">{aPlusCount}</p>
            </div>
            <div className="p-4 rounded-2xl border border-cyan-500/25 bg-cyan-500/5">
              <span className="text-[10.5px] font-bold text-cyan-400 block">Class Average GPA</span>
              <p className="text-2xl font-black font-mono text-cyan-400 mt-1">{avgGpa}</p>
            </div>
            <div className="p-4 rounded-2xl border border-violet-500/25 bg-violet-500/5">
              <span className="text-[10.5px] font-bold text-violet-400 block">Top Score</span>
              <p className="text-2xl font-black font-mono text-violet-400 mt-1">
                {computedRows.sorted[0]?.overall.totalObtained || 0}
              </p>
            </div>
          </div>
        </div>

        {/* Merit List Table */}
        <div className="glass-panel rounded-3xl p-5 sm:p-6">
          <div className="overflow-x-auto max-h-[500px] overflow-y-auto ios-scroll">
            <table className="w-full text-left text-xs min-w-[820px]">
              <thead className="sticky top-0 z-10 bg-[var(--bg-card-solid)]">
                <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)] uppercase text-[10px] font-bold">
                  <th className="py-3 px-3">Merit</th>
                  <th className="py-3 px-3">Student</th>
                  <th className="py-3 px-3">Total Marks</th>
                  <th className="py-3 px-3">Percentage</th>
                  <th className="py-3 px-3">GPA (5.00)</th>
                  <th className="py-3 px-3">Grade</th>
                  <th className="py-3 px-3 text-right">Transcript</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {computedRows.sorted.map((row, idx) => {
                  const rank = idx + 1;
                  const rankBadge =
                    rank === 1
                      ? 'bg-amber-400 text-slate-950'
                      : rank === 2
                      ? 'bg-slate-300 text-slate-900'
                      : rank === 3
                      ? 'bg-orange-400 text-slate-950'
                      : 'bg-black/10 dark:bg-white/10 text-[var(--text-main)]';

                  return (
                    <tr key={row.student.id} className="hover:bg-black/5 dark:hover:bg-white/[0.03]">
                      <td className="py-3.5 px-3">
                        <span className={`inline-flex items-center justify-center w-7 h-7 rounded-full font-black text-xs ${rankBadge}`}>
                          {rank}
                        </span>
                      </td>
                      <td className="py-3.5 px-3">
                        <div className="flex items-center gap-3">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={row.student.photoUrl} alt={row.student.name} className="w-9 h-9 rounded-full object-cover" />
                          <div>
                            <p className="font-bold text-[var(--text-main)]">{row.student.name}</p>
                            <p className="text-[10px] font-mono text-cyan-400">
                              Class {row.student.class} ({row.student.section}) • Roll {row.student.roll}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-3 font-mono font-bold text-[var(--text-main)]">
                        {row.overall.totalObtained}{' '}
                        <span className="text-[10px] text-[var(--text-muted)]">/ {row.overall.totalFull}</span>
                      </td>
                      <td className="py-3.5 px-3 font-mono font-bold text-sky-400">
                        {row.overall.percentage}%
                      </td>
                      <td className="py-3.5 px-3 font-mono font-black text-sm text-emerald-400">
                        {row.overall.gpa.toFixed(2)}
                      </td>
                      <td className="py-3.5 px-3">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-black ${
                            row.overall.passed
                              ? 'bg-emerald-500/15 text-emerald-400'
                              : 'bg-rose-500/15 text-rose-400'
                          }`}
                        >
                          {row.overall.grade}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => handlePrintReportCard(row, rank)}
                          className="px-3.5 py-1.5 rounded-full bg-[var(--primary)]/15 text-[var(--primary)] hover:bg-[var(--primary)] hover:text-white font-bold text-[11px] inline-flex items-center gap-1.5 transition-all"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          <span>Report Card</span>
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

  // LIVE MARKS ENTRY VIEW
  return (
    <div className="space-y-6 animate-fade-in">
      <div className="glass-panel rounded-3xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-center text-emerald-400 flex-shrink-0">
            <Award className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-black text-[var(--text-main)]">
              Live Marks Entry & NCTB 5.00 GPA Calculator
            </h3>
            <p className="text-xs text-[var(--text-muted)]">
              Type marks out of 100 — Total, Grade (A+ to F) & GPA recalculate instantaneously
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={selectedExamId}
            onChange={(e) => setSelectedExamId(e.target.value)}
            className="px-3.5 py-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] text-xs font-bold focus:outline-none"
          >
            {exams.map((ex) => (
              <option key={ex.id} value={ex.id}>
                {ex.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => {
              setSavedToast(true);
              setTimeout(() => setSavedToast(false), 2400);
            }}
            className="px-5 py-2 rounded-full bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white text-xs font-bold shadow-md transition-all"
          >
            Save & Publish Marks
          </button>
        </div>
      </div>

      {savedToast && (
        <p className="text-xs font-bold text-emerald-400 flex items-center gap-1.5 px-2">
          <CheckCircle2 className="w-4 h-4" />
          <span>Marks saved & synced with Class Merit List!</span>
        </p>
      )}

      <div className="glass-panel rounded-3xl p-5 sm:p-6">
        <div className="overflow-x-auto max-h-[500px] overflow-y-auto ios-scroll">
          <table className="w-full text-left text-xs min-w-[900px]">
            <thead className="sticky top-0 z-10 bg-[var(--bg-card-solid)]">
              <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)] font-bold uppercase text-[10px]">
                <th className="py-3 px-3">Student</th>
                {displaySubjects.map((sub) => (
                  <th key={sub.id} className="py-3 px-2 text-center">
                    <span>{sub.name}</span>
                    <span className="block text-[9px] font-mono opacity-70">/{sub.fullMarks}</span>
                  </th>
                ))}
                <th className="py-3 px-3 text-right">Total</th>
                <th className="py-3 px-3 text-right text-emerald-400">Live GPA</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {computedRows.rows.map((row) => (
                <tr key={row.student.id} className="hover:bg-black/5 dark:hover:bg-white/[0.03]">
                  <td className="py-3.5 px-3">
                    <div className="flex items-center gap-2.5">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={row.student.photoUrl} alt={row.student.name} className="w-8 h-8 rounded-full object-cover" />
                      <div>
                        <p className="font-bold text-[var(--text-main)]">{row.student.name}</p>
                        <p className="text-[10px] font-mono text-[var(--text-muted)]">Roll {row.student.roll}</p>
                      </div>
                    </div>
                  </td>

                  {row.subjectScores.map((sc) => (
                    <td key={sc.subject.id} className="py-3 px-2 text-center">
                      <input
                        type="number"
                        min={0}
                        max={sc.subject.fullMarks}
                        value={sc.obtained}
                        onChange={(e) =>
                          handleMarkChange(row.student, sc.subject.id, sc.subject.fullMarks, e.target.value)
                        }
                        className={`w-16 px-2 py-1.5 rounded-xl border text-center font-mono font-bold focus:outline-none focus:ring-1 ${
                          sc.passed
                            ? 'border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] focus:ring-emerald-400'
                            : 'border-rose-500/50 bg-rose-500/10 text-rose-400 focus:ring-rose-400'
                        }`}
                      />
                    </td>
                  ))}

                  <td className="py-3.5 px-3 text-right font-mono font-bold text-[var(--text-main)]">
                    {row.overall.totalObtained}
                    <span className="block text-[10px] text-sky-400">{row.overall.percentage}%</span>
                  </td>

                  <td className="py-3.5 px-3 text-right">
                    <span
                      className={`inline-block px-3 py-1 rounded-full font-mono font-black text-xs ${
                        row.overall.passed
                          ? 'bg-emerald-500/15 text-emerald-400'
                          : 'bg-rose-500/15 text-rose-400'
                      }`}
                    >
                      {row.overall.gpa.toFixed(2)} ({row.overall.grade})
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
