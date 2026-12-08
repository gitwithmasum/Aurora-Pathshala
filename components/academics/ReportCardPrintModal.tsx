'use client';

import React, { useMemo } from 'react';
import { X, Award } from 'lucide-react';
import { ExamRecord, SchoolSettings, Student } from '@/types';
import { useAuth } from '@/lib/auth-context';
import { CurriculumSubject } from './academics-store';
import { ExecutiveReportCard, ExecutiveReportRow } from './ExecutiveReportCard';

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
  const { activeSchool } = useAuth();

  const reportRows = useMemo<ExecutiveReportRow[]>(
    () =>
      subjectScores.map((sc) => ({
        id: sc.subject.id,
        code: sc.subject.code,
        name: sc.subject.name,
        fullMarks: sc.subject.fullMarks,
        passMarks: sc.subject.passMarks,
        obtainedMarks: sc.obtained,
        gpa: sc.gpa,
        grade: sc.grade,
        passed: sc.passed,
      })),
    [subjectScores]
  );

  if (!isOpen || !exam || !student || !overall) return null;

  const schoolCode = activeSchool?.schoolCode || 'DVPS';
  const schoolName = schoolSettings.schoolName || activeSchool?.schoolName || 'Aurora Pathshala';

  const attendancePct =
    student.attendanceMonthly.length > 0
      ? Math.round(
          student.attendanceMonthly.reduce((sum, m) => sum + m.percentage, 0) /
            student.attendanceMonthly.length
        )
      : 0;

  const handleShareWhatsApp = () => {
    const subjectLines = subjectScores
      .map((sc) => `• ${sc.subject.name}: ${sc.obtained}/${sc.subject.fullMarks} (${sc.grade})`)
      .join('\n');
    const text = `🎓 *${schoolName}* — Official Report Card\n📋 *${exam.name}* (Session ${currentSession})\n\n👤 *${student.name}* (Class ${student.class}, Sec ${student.section}, Roll #${student.roll})\n\n${subjectLines}\n\n🏆 *Total:* ${overall.totalObtained}/${overall.totalFull} (${overall.percentage}%)\n⭐ *GPA:* ${overall.gpa.toFixed(2)} (${overall.grade}) | *Class Rank:* #${meritRank}\n📅 *Attendance:* ${attendancePct}%`;
    const digits = student.contact.replace(/\D/g, '');
    const base = digits ? `https://wa.me/88${digits}?text=` : 'https://wa.me/?text=';
    window.open(`${base}${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-5 bg-slate-950/75 backdrop-blur-md overflow-y-auto">
      <div className="w-full max-w-4xl my-auto rounded-[28px] overflow-hidden bg-[var(--bg-card)] border border-[var(--border-subtle)] shadow-2xl">
        {/* Modal Header */}
        <div className="px-5 py-3.5 bg-slate-900 text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-black">
            <Award className="w-4 h-4 text-amber-400" />
            <span>
              Executive Report Card — {student.name} ({exam.name})
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
            aria-label="Close Report Card Modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Shared Executive Report Card (6 Color Themes + Clean Zero-URL Print + WhatsApp Share) */}
        <div className="p-4 sm:p-6 max-h-[84vh] overflow-y-auto ios-scroll">
          <ExecutiveReportCard
            schoolSettings={schoolSettings}
            schoolCode={schoolCode}
            schoolName={schoolName}
            currentSession={currentSession}
            examTitle={exam.name}
            student={student}
            rows={reportRows}
            hasPublishedMarks={subjectScores.length > 0}
            totalObtained={overall.totalObtained}
            totalFull={overall.totalFull}
            percentage={overall.percentage}
            gpaText={overall.gpa.toFixed(2)}
            overallGrade={overall.grade}
            passed={overall.passed}
            meritRank={meritRank}
            attendance={{
              totalDays: student.attendanceMonthly.length * 22,
              presentDays: Math.round((student.attendanceMonthly.length * 22 * attendancePct) / 100),
              absentDays: Math.max(
                0,
                student.attendanceMonthly.length * 22 -
                  Math.round((student.attendanceMonthly.length * 22 * attendancePct) / 100)
              ),
              percentage: attendancePct,
            }}
            onShareWhatsApp={handleShareWhatsApp}
          />
        </div>
      </div>
    </div>
  );
};
