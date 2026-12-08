'use client';

import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Award,
  FileSpreadsheet,
  Loader2,
  Printer,
  Search,
  Trophy,
} from 'lucide-react';
import { ExamRecord, SchoolSettings, Student } from '@/types';
import { loadAdminConfig } from '@/components/settings/admin-store';
import {
  ClassSubjectMap,
  CurriculumSubject,
  MarksLedger,
  calculateBangladeshGrade,
  calculateOverallResult,
  getStudentMarksForExam,
} from './academics-store';
import { GlassSelect } from '@/components/ui/GlassSelect';
import {
  ReportCardPrintModal,
  TranscriptOverall,
  TranscriptSubjectRow,
} from './ReportCardPrintModal';
import { exportMarksSheetExcel } from '@/lib/marks-excel';

interface MarksResultsTabProps {
  mode: 'marks' | 'results';
  exams: ExamRecord[];
  subjects: CurriculumSubject[];
  classSubjectMap: ClassSubjectMap;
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
  classSubjectMap,
  students,
  marksLedger,
  schoolSettings,
  currentSession,
  onUpdateMarks,
}) => {
  const adminCfg = useMemo(() => loadAdminConfig(), []);

  const mediumOptions = useMemo(() => {
    const fromCfg = (adminCfg.mediums || []).filter(Boolean);
    const fromStudents = students.map((s) => s.medium || 'Bangla Medium').filter(Boolean);
    return ['All Mediums', ...Array.from(new Set([...fromCfg, ...fromStudents]))];
  }, [adminCfg.mediums, students]);

  const classOptions = useMemo(() => {
    const names = Array.from(
      new Set([
        ...adminCfg.classes.map((c) => c.name),
        ...Object.keys(classSubjectMap),
        ...students.map((s) => `Class ${s.class}`),
      ])
    );
    return ['All Classes', ...names];
  }, [adminCfg.classes, classSubjectMap, students]);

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

  const [selectedExamId, setSelectedExamId] = useState<string>(exams[0]?.id || 'ex-1');
  const [selectedMedium, setSelectedMedium] = useState<string>('All Mediums');
  const [selectedClass, setSelectedClass] = useState<string>('All Classes');
  const [selectedSection, setSelectedSection] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [savedToast, setSavedToast] = useState(false);
  const [exportingExcel, setExportingExcel] = useState(false);

  // Report Card Modal state
  const [reportModalData, setReportModalData] = useState<{
    student: Student;
    subjectScores: TranscriptSubjectRow[];
    overall: TranscriptOverall;
    rank: number;
  } | null>(null);

  const selectedExam = exams.find((e) => e.id === selectedExamId) || exams[0];

  // Auto-sync displayed subjects from Class-Subject Map when a specific class is picked
  const displaySubjects = useMemo(() => {
    if (selectedClass !== 'All Classes') {
      const mappedIds = classSubjectMap[selectedClass];
      if (Array.isArray(mappedIds) && mappedIds.length > 0) {
        const matched = subjects.filter((s) => mappedIds.includes(s.id));
        if (matched.length > 0) return matched;
      }
    }
    return subjects.slice(0, 6);
  }, [selectedClass, classSubjectMap, subjects]);

  const subjectIds = useMemo(() => displaySubjects.map((s) => s.id), [displaySubjects]);

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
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
      const qMatch =
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.roll.toLowerCase().includes(q) ||
        s.admissionNo.toLowerCase().includes(q);
      return medMatch && clsMatch && secMatch && qMatch;
    });
  }, [students, selectedMedium, selectedClass, selectedSection, searchQuery]);

  const filterSummary = useMemo(() => {
    const parts = [selectedMedium, selectedClass];
    if (selectedSection !== 'All') parts.push(`Section ${selectedSection}`);
    return parts.join(' • ');
  }, [selectedMedium, selectedClass, selectedSection]);

  const handleMarkChange = (student: Student, subjectId: string, fullMarks: number, rawVal: string) => {
    const num = Math.max(0, Math.min(fullMarks, parseInt(rawVal, 10) || 0));
    const key = `${selectedExamId}::${student.id}`;
    const existing = getStudentMarksForExam(marksLedger, selectedExamId, student, subjectIds);
    onUpdateMarks({
      ...marksLedger,
      [key]: { ...existing, [subjectId]: num },
    });
  };

  const handleSaveAndPublish = () => {
    const nextLedger: MarksLedger = { ...marksLedger };
    filteredStudents.forEach((student) => {
      const key = `${selectedExamId}::${student.id}`;
      nextLedger[key] = getStudentMarksForExam(marksLedger, selectedExamId, student, subjectIds);
    });
    onUpdateMarks(nextLedger);
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2600);
  };

  const computedRows = useMemo(() => {
    const rows = filteredStudents.map((student) => {
      const scoreMap = getStudentMarksForExam(marksLedger, selectedExamId, student, subjectIds);
      const subjectScores: TranscriptSubjectRow[] = displaySubjects.map((sub) => {
        const obtained = scoreMap[sub.id] ?? 0;
        const g = calculateBangladeshGrade(obtained, sub.fullMarks);
        return { subject: sub, obtained, ...g };
      });
      const overall = calculateOverallResult(
        subjectScores.map((s) => ({ marks: s.obtained, fullMarks: s.subject.fullMarks }))
      );
      return { student, scoreMap, subjectScores, overall };
    });

    const sorted = [...rows].sort((a, b) => {
      if (a.overall.passed !== b.overall.passed) return a.overall.passed ? -1 : 1;
      if (b.overall.gpa !== a.overall.gpa) return b.overall.gpa - a.overall.gpa;
      return b.overall.totalObtained - a.overall.totalObtained;
    });

    const rankByStudentId = new Map<string, number>();
    sorted.forEach((item, idx) => rankByStudentId.set(item.student.id, idx + 1));

    return { rows, sorted, rankByStudentId };
  }, [filteredStudents, marksLedger, selectedExamId, subjectIds, displaySubjects]);

  const handleDownloadExcel = async () => {
    setExportingExcel(true);
    try {
      const exportRows = (mode === 'results' ? computedRows.sorted : computedRows.rows).map(
        (r) => ({
          rank: computedRows.rankByStudentId.get(r.student.id) || 1,
          student: r.student,
          subjectScores: r.subjectScores,
          overall: r.overall,
        })
      );
      await exportMarksSheetExcel({
        schoolSettings,
        currentSession,
        examName: selectedExam?.name || 'Examination',
        filterSummary,
        subjects: displaySubjects,
        rows: exportRows,
      });
    } finally {
      setExportingExcel(false);
    }
  };

  const handlePrintMarksPdf = () => {
    const printBranding = adminCfg.printBranding;
    const win = window.open('', '_blank', 'width=1120,height=860');
    if (!win) {
      window.print();
      return;
    }

    const esc = (v: unknown) =>
      String(v ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');

    const schoolName = schoolSettings.schoolName || 'Aurora Pathshala';
    const schoolAddress = schoolSettings.address || 'Dhaka, Bangladesh';
    const schoolEiin = schoolSettings.eiin || '134521';
    const examName = selectedExam?.name || 'Examination';
    const issuedOn = new Date().toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });

    const list = mode === 'results' ? computedRows.sorted : computedRows.rows;
    const totalStudents = list.length;
    const passCount = list.filter((r) => r.overall.passed).length;
    const passRate = totalStudents > 0 ? Math.round((passCount / totalStudents) * 100) : 0;
    const aPlusCount = list.filter((r) => r.overall.grade === 'A+').length;
    const avgGpa =
      totalStudents > 0
        ? (list.reduce((sum, r) => sum + r.overall.gpa, 0) / totalStudents).toFixed(2)
        : '0.00';

    const logoHtml =
      printBranding.showLogoOnDocs && schoolSettings.schoolLogoUrl
        ? `<img src="${esc(schoolSettings.schoolLogoUrl)}" class="logo" alt="${esc(schoolName)}" />`
        : `<div class="monogram">${esc(schoolName.slice(0, 2).toUpperCase())}</div>`;

    const sigHtml =
      printBranding.autoIncludeSignature && printBranding.signatureUrl
        ? `<img src="${esc(printBranding.signatureUrl)}" class="sig-img" alt="Signature" />`
        : `<div class="sig-script">${esc(printBranding.principalName || 'Principal')}</div>`;

    const subjectThHtml = displaySubjects
      .map(
        (s) =>
          `<th class="num">${esc(s.name)}<br/><span>/${s.fullMarks}</span></th>`
      )
      .join('');

    const rowsHtml = list
      .map((row, idx) => {
        const rank = computedRows.rankByStudentId.get(row.student.id) || idx + 1;
        const stMedium = row.student.medium || 'Bangla Medium';
        const scoreCells = row.subjectScores
          .map((sc) => {
            const cls = !sc.passed ? 'sc-fail' : sc.grade === 'A+' ? 'sc-aplus' : '';
            return `<td class="num mono ${cls}">${sc.obtained}</td>`;
          })
          .join('');
        const gradeCls = !row.overall.passed
          ? 'g-fail'
          : row.overall.grade === 'A+'
            ? 'g-aplus'
            : 'g-pass';
        return `<tr class="${idx % 2 === 1 ? 'alt' : ''}">
          <td class="num mono fw-rank">#${rank}</td>
          <td class="num mono fw-roll">${esc(row.student.roll)}</td>
          <td>
            <div class="st-name">${esc(row.student.name)}</div>
            <div class="st-sub">Class ${esc(row.student.class)} (${esc(row.student.section)}) • ${esc(stMedium)}</div>
          </td>
          ${scoreCells}
          <td class="num mono fw-b">${row.overall.totalObtained}<span class="muted">/${row.overall.totalFull}</span></td>
          <td class="num mono fw-pct">${row.overall.percentage}%</td>
          <td class="num"><span class="pill ${gradeCls}">${row.overall.gpa.toFixed(2)} (${esc(row.overall.grade)})</span></td>
        </tr>`;
      })
      .join('');

    const avgRowHtml =
      totalStudents > 0
        ? `<tfoot><tr>
            <td colspan="3">CLASS AVERAGE (${totalStudents} Students)</td>
            ${displaySubjects
              .map((_, sIdx) => {
                const avg = Math.round(
                  list.reduce((sum, r) => sum + (r.subjectScores[sIdx]?.obtained || 0), 0) /
                    totalStudents
                );
                return `<td class="num mono">${avg}</td>`;
              })
              .join('')}
            <td class="num mono">${Math.round(
              list.reduce((sum, r) => sum + r.overall.totalObtained, 0) / totalStudents
            )}</td>
            <td class="num mono">${(
              list.reduce((sum, r) => sum + r.overall.percentage, 0) / totalStudents
            ).toFixed(1)}%</td>
            <td class="num mono">GPA ${avgGpa}</td>
          </tr></tfoot>`
        : '';

    win.document.write(`<!DOCTYPE html>
<html><head><meta charset="utf-8" /><title>${esc(examName)} Marks Sheet — ${esc(schoolName)}</title>
<style>
  @page { size: A4 landscape; margin: 0; }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
  html, body { margin: 0; padding: 0; background: #ffffff; color: #0f172a; font-family: 'Segoe UI', system-ui, sans-serif; }
  .sheet { width: 297mm; min-height: 210mm; margin: 0 auto; padding: 10mm 12mm; display: flex; flex-direction: column; justify-content: space-between; }
  .hero { position: relative; border-radius: 14px; overflow: hidden; background: linear-gradient(135deg, #031f1e 0%, #073b3a 55%, #0a4f55 100%); color: #fff; padding: 13px 18px; margin-bottom: 11px; }
  .accent { position: absolute; top: 0; left: 0; right: 0; height: 4px; background: linear-gradient(90deg, #34d399, #2dd4bf, #fbbf24); }
  .hero-row { display: flex; justify-content: space-between; align-items: center; gap: 12px; }
  .brand { display: flex; align-items: center; gap: 11px; }
  .logo { width: 42px; height: 42px; border-radius: 11px; object-fit: cover; border: 2px solid rgba(52,211,153,0.55); background: #fff; }
  .monogram { width: 42px; height: 42px; border-radius: 11px; background: linear-gradient(135deg, #10b981, #06b6d4); display: flex; align-items: center; justify-content: center; font-weight: 900; font-size: 15px; color: #022c22; }
  h1 { margin: 0; font-size: 16px; font-weight: 900; }
  .meta { margin: 2px 0 0; font-size: 9.5px; color: #a7f3d0; }
  .tag { display: inline-block; padding: 2px 10px; border-radius: 999px; background: rgba(251,191,36,0.2); border: 1px solid rgba(251,191,36,0.5); color: #fde68a; font-size: 8.5px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.08em; }
  .doc-title { font-size: 13px; font-weight: 900; margin-top: 4px; }
  .doc-sub { font-size: 9px; color: #cbd5e1; font-family: monospace; }
  .kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 9px; margin-bottom: 11px; }
  .kpi { border-radius: 11px; padding: 8px 12px; border: 1px solid #cbd5e1; background: #f8fafc; }
  .kpi-l { font-size: 8px; font-weight: 800; text-transform: uppercase; color: #475569; }
  .kpi-v { font-size: 15px; font-weight: 900; font-family: monospace; margin-top: 2px; }
  .tbl-wrap { border: 1px solid #cbd5e1; border-radius: 12px; overflow: hidden; }
  table { width: 100%; border-collapse: collapse; font-size: 9.5px; }
  thead tr { background: linear-gradient(90deg, #063837, #0a4e53); color: #fff; }
  th { padding: 7px 6px; font-weight: 800; text-transform: uppercase; border-bottom: 2px solid #14b8a6; font-size: 8.5px; }
  th span { font-size: 7.5px; color: #a7f3d0; font-weight: 600; }
  td { padding: 6.5px 6px; border-bottom: 1px solid #e2e8f0; vertical-align: middle; }
  tr.alt td { background: #f8fafc; }
  tfoot tr { background: linear-gradient(90deg, #ecfdf5, #f0f9ff); }
  tfoot td { padding: 7.5px 6px; font-weight: 900; border-top: 2px solid #0f766e; border-bottom: none; color: #064e3b; }
  .num { text-align: center; white-space: nowrap; }
  .mono { font-family: ui-monospace, SFMono-Regular, monospace; }
  .fw-rank { font-weight: 900; color: #b45309; }
  .fw-roll { font-weight: 800; color: #0f766e; }
  .fw-b { font-weight: 900; color: #0f172a; }
  .fw-pct { font-weight: 800; color: #0369a1; }
  .muted { font-size: 8px; color: #64748b; font-weight: 600; }
  .st-name { font-weight: 800; color: #0f172a; font-size: 9.8px; }
  .st-sub { font-size: 8px; color: #64748b; }
  .sc-fail { background: #ffe4e6 !important; color: #be123c; font-weight: 900; }
  .sc-aplus { background: #ecfdf5 !important; color: #047857; font-weight: 800; }
  .pill { display: inline-block; padding: 2px 8px; border-radius: 999px; font-family: monospace; font-weight: 900; font-size: 8.8px; white-space: nowrap; }
  .g-aplus { background: #dcfce7; color: #166534; }
  .g-pass { background: #e0f2fe; color: #0369a1; }
  .g-fail { background: #ffe4e6; color: #be123c; }
  .foot { margin-top: 16px; display: flex; justify-content: space-between; align-items: flex-end; padding: 0 12px; }
  .sig { text-align: center; min-width: 180px; }
  .sig-img { max-height: 34px; max-width: 130px; object-fit: contain; margin: 0 auto 3px; display: block; }
  .sig-script { font-family: Georgia, serif; font-style: italic; font-size: 13px; color: #0f766e; margin-bottom: 3px; }
  .sig-line { border-top: 1.5px solid #334155; padding-top: 4px; font-size: 10px; font-weight: 800; }
  .bar { margin-top: 10px; padding-top: 6px; border-top: 1px dashed #cbd5e1; display: flex; justify-content: space-between; font-size: 8px; color: #64748b; font-weight: 600; }
</style></head><body>
  <div class="sheet">
    <div>
      <div class="hero">
        <div class="accent"></div>
        <div class="hero-row">
          <div class="brand">
            ${logoHtml}
            <div>
              <h1>${esc(schoolName)}</h1>
              <p class="meta">${esc(schoolAddress)} • EIIN: ${esc(schoolEiin)}</p>
            </div>
          </div>
          <div style="text-align:right;">
            <span class="tag">NCTB 5.00 GPA Tabulation Sheet</span>
            <div class="doc-title">${esc(examName)} — Session ${esc(currentSession)}</div>
            <div class="doc-sub">${esc(filterSummary)} • Printed ${issuedOn}</div>
          </div>
        </div>
      </div>

      <div class="kpis">
        <div class="kpi" style="background:#ecfdf5;border-color:#6ee7b7;"><div class="kpi-l">Pass Rate</div><div class="kpi-v" style="color:#047857;">${passRate}% (${passCount}/${totalStudents})</div></div>
        <div class="kpi" style="background:#fffbeb;border-color:#fcd34d;"><div class="kpi-l">A+ Achievers</div><div class="kpi-v" style="color:#b45309;">${aPlusCount}</div></div>
        <div class="kpi" style="background:#f0f9ff;border-color:#7dd3fc;"><div class="kpi-l">Average GPA</div><div class="kpi-v" style="color:#0369a1;">${avgGpa} / 5.00</div></div>
        <div class="kpi"><div class="kpi-l">Subjects &amp; Scale</div><div class="kpi-v" style="color:#0f172a;">${displaySubjects.length} Subjects</div></div>
      </div>

      <div class="tbl-wrap">
        <table>
          <thead>
            <tr>
              <th class="num">Merit</th>
              <th class="num">Roll</th>
              <th style="text-align:left;">Student Name &amp; Class</th>
              ${subjectThHtml}
              <th class="num">Total</th>
              <th class="num">%</th>
              <th class="num">GPA &amp; Grade</th>
            </tr>
          </thead>
          <tbody>
            ${
              rowsHtml ||
              `<tr><td colspan="${displaySubjects.length + 6}" style="text-align:center;padding:18px;color:#64748b;">No students match the selected Medium, Class &amp; Section.</td></tr>`
            }
          </tbody>
          ${avgRowHtml}
        </table>
      </div>
    </div>

    <div>
      <div class="foot">
        <div class="sig">
          <div class="sig-script" style="color:#475569;">Verified</div>
          <div class="sig-line">Examination Controller / Class Teacher</div>
        </div>
        <div class="sig">
          ${sigHtml}
          <div class="sig-line">${esc(printBranding.principalName || 'Principal & Head of Institution')}</div>
        </div>
      </div>
      <div class="bar">
        <span>AURORA PATHSHALA OS • OFFICIAL MARKS &amp; TABULATION REGISTER</span>
        <span>${esc(filterSummary)} • ${totalStudents} STUDENTS • ${issuedOn}</span>
      </div>
    </div>
  </div>
  <script>window.onload = () => { setTimeout(() => window.print(), 180); };</script>
</body></html>`);
    win.document.close();
  };

  // Shared Filter Bar for BOTH Marks Entry & Class Result
  const FilterStrip = (
    <div className="flex flex-wrap items-center gap-2.5 pt-3 border-t border-[var(--border-subtle)]">
      <div className="relative flex-1 min-w-[175px] max-w-xs">
        <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search student, roll, ID..."
          className="w-full pl-9 pr-3.5 py-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-xs text-[var(--text-main)] focus:outline-none focus:ring-1 focus:ring-[var(--primary)]"
        />
      </div>

      <div className="min-w-[145px]">
        <GlassSelect
          value={selectedMedium}
          onChange={setSelectedMedium}
          options={mediumOptions}
          className="w-full px-3.5 py-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] text-xs font-bold"
          ariaLabel="Filter by medium"
        />
      </div>

      <div className="min-w-[135px]">
        <GlassSelect
          value={selectedClass}
          onChange={setSelectedClass}
          options={classOptions}
          className="w-full px-3.5 py-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] text-xs font-bold"
          ariaLabel="Filter by class"
        />
      </div>

      <div className="min-w-[125px]">
        <GlassSelect
          value={selectedSection}
          onChange={setSelectedSection}
          options={sectionOptions}
          className="w-full px-3.5 py-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] text-xs font-bold"
          ariaLabel="Filter by section"
        />
      </div>

      <div className="min-w-[195px]">
        <GlassSelect
          value={selectedExamId}
          onChange={setSelectedExamId}
          options={exams.map((ex) => ({ value: ex.id, label: ex.name }))}
          className="w-full px-3.5 py-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] text-xs font-bold"
          ariaLabel="Select examination"
        />
      </div>
    </div>
  );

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
                  Class Merit List &amp; Tabulation Sheet
                </h3>
                <p className="text-xs text-[var(--text-muted)]">
                  {displaySubjects.length} mapped subjects • {filterSummary} • NCTB 5.00 GPA
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                disabled={exportingExcel}
                onClick={() => void handleDownloadExcel()}
                className="px-4 py-2 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-md transition-all disabled:opacity-60"
              >
                {exportingExcel ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                )}
                <span>{exportingExcel ? 'Exporting...' : 'Download Excel (.xlsx)'}</span>
              </button>

              <button
                type="button"
                onClick={handlePrintMarksPdf}
                className="px-4 py-2 rounded-full bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white text-xs font-bold flex items-center gap-1.5 shadow-md transition-all"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Tabulation PDF</span>
              </button>
            </div>
          </div>

          {FilterStrip}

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
                {computedRows.sorted.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-[var(--text-muted)]">
                      No students match the selected Medium, Class &amp; Section.
                    </td>
                  </tr>
                ) : (
                  computedRows.sorted.map((row, idx) => {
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
                                Class {row.student.class} ({row.student.section}) • Roll {row.student.roll} •{' '}
                                {row.student.medium || 'Bangla Medium'}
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
                            onClick={() =>
                              setReportModalData({
                                student: row.student,
                                subjectScores: row.subjectScores,
                                overall: row.overall,
                                rank,
                              })
                            }
                            className="px-3.5 py-1.5 rounded-full bg-[var(--primary)]/15 text-[var(--primary)] hover:bg-[var(--primary)] hover:text-white font-bold text-[11px] inline-flex items-center gap-1.5 transition-all"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            <span>Report Card</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* FUTURISTIC MULTI-COLOR REPORT CARD MODAL */}
        <ReportCardPrintModal
          isOpen={Boolean(reportModalData)}
          exam={selectedExam || null}
          student={reportModalData?.student || null}
          subjectScores={reportModalData?.subjectScores || []}
          overall={reportModalData?.overall || null}
          meritRank={reportModalData?.rank || 1}
          schoolSettings={schoolSettings}
          currentSession={currentSession}
          onClose={() => setReportModalData(null)}
        />
      </div>
    );
  }

  // LIVE MARKS ENTRY VIEW
  return (
    <div className="space-y-6 animate-fade-in">
      <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-center text-emerald-400 flex-shrink-0">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-[var(--text-main)]">
                Live Marks Entry &amp; NCTB 5.00 GPA Calculator
              </h3>
              <p className="text-xs text-[var(--text-muted)]">
                Synced with Subjects &amp; Map ({displaySubjects.length} subjects • {filterSummary} •{' '}
                {computedRows.rows.length} student{computedRows.rows.length === 1 ? '' : 's'})
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={exportingExcel}
              onClick={() => void handleDownloadExcel()}
              className="px-4 py-2 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-md transition-all disabled:opacity-60"
            >
              {exportingExcel ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <FileSpreadsheet className="w-3.5 h-3.5" />
              )}
              <span>{exportingExcel ? 'Exporting...' : 'Download Excel (.xlsx)'}</span>
            </button>

            <button
              type="button"
              onClick={handlePrintMarksPdf}
              className="px-4 py-2 rounded-full border border-sky-400/40 bg-sky-500/15 text-sky-500 hover:bg-sky-500 hover:text-white text-xs font-bold flex items-center gap-1.5 transition-all"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print PDF</span>
            </button>

            <button
              type="button"
              onClick={handleSaveAndPublish}
              className="px-5 py-2 rounded-full bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white text-xs font-bold shadow-md transition-all"
            >
              Save &amp; Publish Marks
            </button>
          </div>
        </div>

        {FilterStrip}
      </div>

      {savedToast && (
        <p className="text-xs font-bold text-emerald-400 flex items-center gap-1.5 px-2">
          <CheckCircle2 className="w-4 h-4" />
          <span>Marks saved &amp; synced with Class Merit List ({filterSummary})!</span>
        </p>
      )}

      <div className="glass-panel rounded-3xl p-5 sm:p-6">
        <div className="overflow-x-auto max-h-[520px] overflow-y-auto ios-scroll">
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
              {computedRows.rows.length === 0 ? (
                <tr>
                  <td
                    colSpan={displaySubjects.length + 3}
                    className="py-12 text-center text-[var(--text-muted)]"
                  >
                    No students match <strong>{filterSummary}</strong>. Adjust filters above to enter marks.
                  </td>
                </tr>
              ) : (
                computedRows.rows.map((row) => (
                  <tr key={row.student.id} className="hover:bg-black/5 dark:hover:bg-white/[0.03]">
                    <td className="py-3.5 px-3">
                      <div className="flex items-center gap-2.5">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={row.student.photoUrl} alt={row.student.name} className="w-8 h-8 rounded-full object-cover" />
                        <div>
                          <p className="font-bold text-[var(--text-main)]">{row.student.name}</p>
                          <p className="text-[10px] font-mono text-[var(--text-muted)]">
                            Class {row.student.class} ({row.student.section}) • Roll {row.student.roll} •{' '}
                            {row.student.medium || 'Bangla Medium'}
                          </p>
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
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
