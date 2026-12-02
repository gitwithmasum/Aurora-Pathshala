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
  const adminClasses = useMemo(() => loadAdminConfig().classes, []);
  const classOptions = useMemo(() => {
    const names = Array.from(
      new Set([
        ...adminClasses.map((c) => c.name),
        ...Object.keys(classSubjectMap),
      ])
    );
    return ['All Classes', ...names];
  }, [adminClasses, classSubjectMap]);

  const [selectedExamId, setSelectedExamId] = useState<string>(exams[0]?.id || 'ex-1');
  const [selectedClass, setSelectedClass] = useState<string>('All Classes');
  const [savedToast, setSavedToast] = useState(false);

  // Report Card Modal state
  const [reportModalData, setReportModalData] = useState<{
    student: Student;
    subjectScores: TranscriptSubjectRow[];
    overall: TranscriptOverall;
    rank: number;
  } | null>(null);

  const selectedExam = exams.find((e) => e.id === selectedExamId) || exams[0];

  // Auto-sync displayed subjects from Class-Subject Map when a specific class is picked!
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
    if (selectedClass === 'All Classes') return students;
    const matched = students.filter(
      (s) =>
        selectedClass.toLowerCase().includes(`class ${s.class}`.toLowerCase()) ||
        selectedClass === s.class
    );
    return matched.length > 0 ? matched : students;
  }, [students, selectedClass]);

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

    return { rows, sorted };
  }, [filteredStudents, marksLedger, selectedExamId, subjectIds, displaySubjects]);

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
                  {displaySubjects.length} mapped subjects • NCTB 5.00 GPA • Multi-color Transcript PDF & WhatsApp
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <GlassSelect
                value={selectedClass}
                onChange={setSelectedClass}
                options={classOptions}
                className="px-3.5 py-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] text-xs font-bold min-w-[140px]"
                ariaLabel="Filter by class"
              />

              <GlassSelect
                value={selectedExamId}
                onChange={setSelectedExamId}
                options={exams.map((ex) => ({ value: ex.id, label: ex.name }))}
                className="px-3.5 py-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] text-xs font-bold min-w-[195px]"
                ariaLabel="Select examination"
              />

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
                })}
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
              Synced with Subjects & Map ({displaySubjects.length} subjects for {selectedClass})
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <GlassSelect
            value={selectedClass}
            onChange={setSelectedClass}
            options={classOptions}
            className="px-3.5 py-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] text-xs font-bold min-w-[140px]"
            ariaLabel="Filter by class"
          />

          <GlassSelect
            value={selectedExamId}
            onChange={setSelectedExamId}
            options={exams.map((ex) => ({ value: ex.id, label: ex.name }))}
            className="px-3.5 py-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] text-xs font-bold min-w-[195px]"
            ariaLabel="Select examination"
          />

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
                        <p className="text-[10px] font-mono text-[var(--text-muted)]">
                          Class {row.student.class} • Roll {row.student.roll}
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
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
