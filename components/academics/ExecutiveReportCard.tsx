'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Printer, Share2, ShieldCheck, ChevronDown } from 'lucide-react';
import { SchoolSettings, Student } from '@/types';
import { loadAdminConfig } from '@/components/settings/admin-store';
import { buildRealQrSvgString, buildVerifyUrl } from '@/lib/qr-code';
import { ScannableQrCode } from '@/components/ui/ScannableQrCode';

export interface ExecutiveReportRow {
  id: string;
  code: string;
  name: string;
  fullMarks: number;
  passMarks: number;
  obtainedMarks: number | null; // null = pending grading
  gpa: number | null;
  grade: string;
  passed: boolean | null;
}

export interface ExecutiveReportAttendance {
  totalDays: number;
  presentDays: number;
  absentDays: number;
  percentage: number;
}

export interface ExecutiveExamOption {
  id: string;
  label: string;
}

export interface ExecutiveReportCardProps {
  schoolSettings: SchoolSettings;
  schoolCode: string;
  schoolName: string;
  currentSession: string;
  examTitle: string;
  student: Student;
  rows: ExecutiveReportRow[];
  hasPublishedMarks: boolean;
  totalObtained: number;
  totalFull: number;
  percentage: number;
  gpaText: string;
  overallGrade: string;
  passed: boolean;
  meritRank?: number | null; // Shown in Admin Class Result; omitted in Student Portal for privacy
  attendance: ExecutiveReportAttendance;
  examOptions?: ExecutiveExamOption[];
  selectedExamId?: string;
  onSelectExam?: (id: string) => void;
  onShareWhatsApp?: () => void;
  extraToolbarActions?: React.ReactNode;
}

type ReportThemeKey = 'crimson' | 'navy' | 'emerald' | 'purple' | 'ocean' | 'obsidian';

interface ReportTheme {
  key: ReportThemeKey;
  label: string;
  primary: string;
  primaryDark: string;
  accent: string;
  tintBg: string;
  rowAlt: string;
}

const REPORT_THEMES: ReportTheme[] = [
  {
    key: 'purple',
    label: 'Royal Purple',
    primary: '#4C1D95',
    primaryDark: '#2E1065',
    accent: '#E8A838',
    tintBg: '#F5F3FF',
    rowAlt: '#FAF5FF',
  },
  {
    key: 'crimson',
    label: 'Imperial Crimson',
    primary: '#7D1234',
    primaryDark: '#4D0920',
    accent: '#E8A838',
    tintBg: '#FDF2F4',
    rowAlt: '#FFF5F7',
  },
  {
    key: 'navy',
    label: 'Midnight Navy',
    primary: '#102A63',
    primaryDark: '#09193D',
    accent: '#E8A838',
    tintBg: '#EFF6FF',
    rowAlt: '#F8FAFC',
  },
  {
    key: 'emerald',
    label: 'Royal Emerald',
    primary: '#063D3A',
    primaryDark: '#032624',
    accent: '#F59E0B',
    tintBg: '#ECFDF5',
    rowAlt: '#F0FDF9',
  },
  {
    key: 'ocean',
    label: 'Cyber Ocean',
    primary: '#0B5269',
    primaryDark: '#063342',
    accent: '#22D3EE',
    tintBg: '#ECFEFF',
    rowAlt: '#F0FDFA',
  },
  {
    key: 'obsidian',
    label: 'Obsidian Gold',
    primary: '#18181B',
    primaryDark: '#09090B',
    accent: '#F59E0B',
    tintBg: '#F4F4F5',
    rowAlt: '#FAFAFA',
  },
];

const REPORT_THEME_KEY = 'aurora-report-card-theme-v1';

const NCTB_SCALE = [
  { grade: 'A+', range: '80-100', gp: '5.0' },
  { grade: 'A', range: '70-79', gp: '4.0' },
  { grade: 'A-', range: '60-69', gp: '3.5' },
  { grade: 'B', range: '50-59', gp: '3.0' },
  { grade: 'C', range: '40-49', gp: '2.0' },
  { grade: 'D', range: '33-39', gp: '1.0' },
  { grade: 'F', range: 'Below 33', gp: '0.0', fail: true },
];

function esc(val?: string | number | null): string {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getStandingLabel(percentage: number, passed: boolean, hasPublished: boolean): string {
  if (!hasPublished) return 'AWAITING GRADES';
  if (!passed) return 'NEEDS IMPROVEMENT';
  if (percentage >= 80) return 'DISTINCTION • A+';
  if (percentage >= 70) return 'FIRST DIVISION';
  if (percentage >= 50) return 'SECOND DIVISION';
  return 'PASSED';
}

function getTeacherRemark(percentage: number, passed: boolean, hasPublished: boolean): string {
  if (!hasPublished) return 'Subject marks will be updated here once published by the examination desk.';
  if (!passed) return 'Requires additional focus and regular remedial practice in core subjects.';
  if (percentage >= 85) return 'Outstanding academic excellence and exemplary classroom dedication.';
  if (percentage >= 75) return 'Excellent performance across subjects — keep up the consistent effort.';
  if (percentage >= 60) return 'Good progress with strong potential to achieve top honors.';
  return 'Satisfactory progress — consistent daily revision is recommended.';
}

export const ExecutiveReportCard: React.FC<ExecutiveReportCardProps> = ({
  schoolSettings,
  schoolCode,
  schoolName,
  currentSession,
  examTitle,
  student,
  rows,
  hasPublishedMarks,
  totalObtained,
  totalFull,
  percentage,
  gpaText,
  overallGrade,
  passed,
  meritRank,
  attendance,
  examOptions,
  selectedExamId,
  onSelectExam,
  onShareWhatsApp,
  extraToolbarActions,
}) => {
  const [themeKey, setThemeKey] = useState<ReportThemeKey>('purple');

  useEffect(() => {
    try {
      const saved = localStorage.getItem(REPORT_THEME_KEY) as ReportThemeKey | null;
      if (saved && REPORT_THEMES.some((t) => t.key === saved)) {
        setThemeKey(saved);
      }
    } catch {
      // ignore
    }
  }, []);

  const selectTheme = (k: ReportThemeKey) => {
    setThemeKey(k);
    try {
      localStorage.setItem(REPORT_THEME_KEY, k);
    } catch {
      // ignore
    }
  };

  const activeTheme = useMemo(
    () => REPORT_THEMES.find((t) => t.key === themeKey) || REPORT_THEMES[0],
    [themeKey]
  );

  const printBranding = useMemo(() => loadAdminConfig().printBranding, []);
  const issueDate = useMemo(() => new Date().toLocaleDateString('en-GB').replace(/\//g, '-'), []);
  const standingLabel = getStandingLabel(percentage, passed, hasPublishedMarks);
  const teacherRemark = getTeacherRemark(percentage, passed, hasPublishedMarks);
  const classLine =
    student.class && student.class !== '—'
      ? `Class ${student.class}${student.section && student.section !== '—' ? ` — Section ${student.section}` : ''}`
      : '—';

  const verifyUrl = useMemo(
    () =>
      buildVerifyUrl({
        type: 'student',
        schoolCode,
        ref: student.admissionNo,
      }),
    [schoolCode, student.admissionNo]
  );

  /**
   * Dedicated clean A4 print window with `@page { margin: 0 }`
   * Completely removes browser Vercel URL, timestamp, page numbers & Aurora Pathshala title.
   */
  const handlePrintReportCard = () => {
    if (typeof window === 'undefined') return;
    const t = activeTheme;
    const qrSvg = buildRealQrSvgString(verifyUrl, 62, '#0f172a', '#ffffff');

    const logoHtml = schoolSettings.schoolLogoUrl
      ? `<div style="width:66px;height:66px;border-radius:50%;overflow:hidden;border:2.5px solid ${t.accent};background:#ffffff;flex-shrink:0;"><img src="${esc(
          schoolSettings.schoolLogoUrl
        )}" alt="${esc(schoolName)}" style="width:100%;height:100%;object-fit:cover;display:block;" /></div>`
      : `<div style="width:66px;height:66px;border-radius:50%;border:2.5px solid ${t.accent};background:#ffffff;color:${t.primary};display:flex;align-items:center;justify-content:center;font-family:Georgia,serif;font-size:28px;font-weight:900;flex-shrink:0;">${esc(
          schoolName.charAt(0).toUpperCase()
        )}</div>`;

    const sigHtml =
      printBranding.autoIncludeSignature && printBranding.signatureUrl
        ? `<img src="${esc(
            printBranding.signatureUrl
          )}" alt="Principal" style="height:26px;object-fit:contain;margin:0 auto 3px;display:block;" />`
        : `<div style="font-family:Georgia,serif;font-style:italic;font-size:12px;color:#334155;margin-bottom:3px;">${esc(
            printBranding.principalName || 'Principal'
          )}</div>`;

    const rowsHtml =
      rows.length === 0
        ? `<tr><td colspan="7" style="padding:18px;text-align:center;color:#64748b;font-style:italic;">Subject marks will appear here once published.</td></tr>`
        : rows
            .map(
              (r, i) => `
          <tr style="background:${i % 2 === 1 ? t.rowAlt : '#ffffff'};border-top:1px solid #e2e8f0;">
            <td style="padding:8px 10px;text-align:center;font-weight:700;color:#475569;">${i + 1}</td>
            <td style="padding:8px 10px;font-weight:800;color:#0f172a;">${esc(
              r.name
            )} <span style="font-size:10px;font-family:ui-monospace,monospace;color:#64748b;">(${esc(
                r.code
              )})</span></td>
            <td style="padding:8px 10px;text-align:center;font-family:ui-monospace,monospace;color:#334155;">${esc(
              r.fullMarks
            )}</td>
            <td style="padding:8px 10px;text-align:center;font-family:ui-monospace,monospace;color:#64748b;">${esc(
              r.passMarks
            )}</td>
            <td style="padding:8px 10px;text-align:center;font-family:ui-monospace,monospace;font-weight:900;color:#0f172a;">${
              r.obtainedMarks !== null ? esc(r.obtainedMarks) : '—'
            }</td>
            <td style="padding:8px 10px;text-align:center;font-family:ui-monospace,monospace;font-weight:800;color:#334155;">${
              r.gpa !== null ? r.gpa.toFixed(1) : '—'
            }</td>
            <td style="padding:8px 10px;text-align:center;font-weight:900;color:${
              r.passed === false ? '#be123c' : t.primary
            };">${esc(r.grade)}</td>
          </tr>`
            )
            .join('');

    const scalePillsHtml = NCTB_SCALE.map(
      (s) =>
        `<span style="display:inline-block;padding:3px 7px;border-radius:6px;font-size:9px;font-weight:800;border:1px solid ${
          s.fail ? '#fecdd3' : '#e2e8f0'
        };background:${s.fail ? '#fff1f2' : '#f8fafc'};color:${
          s.fail ? '#be123c' : '#334155'
        };">${s.grade} (${s.range})</span>`
    ).join(' ');

    const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${esc(schoolName)} — Report Card (${esc(student.name)})</title>
  <style>
    @page { size: A4 portrait; margin: 0; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    body {
      margin: 0;
      padding: 11mm;
      background: #ffffff;
      color: #0f172a;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    }
    .outer-frame {
      max-width: 760px;
      margin: 0 auto;
      border: 3px solid ${t.primary};
      padding: 5px;
      background: #ffffff;
    }
    .inner-frame {
      border: 2px solid ${t.accent};
      padding: 18px 22px 16px;
      background: #ffffff;
    }
  </style>
</head>
<body>
  <div class="outer-frame">
    <div class="inner-frame">
      <!-- School Header -->
      <div style="display:flex;align-items:center;justify-content:space-between;gap:14px;margin-bottom:14px;">
        ${logoHtml}
        <div style="flex:1;text-align:center;padding-right:10px;">
          <h1 style="margin:0;font-family:Georgia,'Times New Roman',serif;font-size:24px;font-weight:900;color:${t.primary};letter-spacing:0.3px;">${esc(
      schoolName
    )}</h1>
          <p style="margin:3px 0 0;font-size:11.5px;font-weight:700;color:#334155;">${esc(
            schoolSettings.address || 'Official Campus'
          )}</p>
          <p style="margin:2px 0 0;font-size:10.5px;color:#475569;">${
            schoolSettings.phone ? `Phone: ${esc(schoolSettings.phone)}` : ''
          }${schoolSettings.phone && schoolSettings.email ? ' | ' : ''}${
      schoolSettings.email ? `Email: ${esc(schoolSettings.email)}` : ''
    }${
      !schoolSettings.phone && !schoolSettings.email
        ? `EIIN: ${esc(schoolSettings.eiin || '—')} | ${esc(schoolSettings.board || 'Dhaka Board')}`
        : ''
    }</p>
        </div>
        <div style="padding:4px;border:1px solid #cbd5e1;border-radius:10px;background:#ffffff;flex-shrink:0;">
          ${qrSvg}
        </div>
      </div>

      <!-- Report Card Ribbon -->
      <div style="background:linear-gradient(135deg,${t.primary} 0%,${t.primaryDark} 100%);color:#ffffff;text-align:center;padding:9px 14px;border-top:2.5px solid ${t.accent};border-bottom:2.5px solid ${t.accent};margin-bottom:16px;">
        <div style="font-family:Georgia,'Times New Roman',serif;font-size:18px;font-weight:900;letter-spacing:3.5px;">REPORT CARD</div>
        <div style="font-size:11px;font-weight:700;color:#fde68a;margin-top:2px;">${esc(
          examTitle
        )} • Session ${esc(currentSession)}</div>
      </div>

      <!-- Student Details + Photo -->
      <div style="display:flex;align-items:center;justify-content:space-between;gap:16px;margin-bottom:16px;">
        <div style="flex:1;display:grid;grid-template-columns:1fr 1fr;gap:7px 20px;font-size:11.5px;">
          <div style="display:flex;justify-content:space-between;border-bottom:1px solid #e2e8f0;padding-bottom:4px;"><span style="color:#64748b;font-weight:600;">Student Name</span><strong style="text-transform:uppercase;">${esc(
            student.name
          )}</strong></div>
          <div style="display:flex;justify-content:space-between;border-bottom:1px solid #e2e8f0;padding-bottom:4px;"><span style="color:#64748b;font-weight:600;">Class</span><strong>${esc(
            classLine
          )}</strong></div>
          <div style="display:flex;justify-content:space-between;border-bottom:1px solid #e2e8f0;padding-bottom:4px;"><span style="color:#64748b;font-weight:600;">Admission No</span><strong style="font-family:ui-monospace,monospace;">${esc(
            student.admissionNo
          )}</strong></div>
          <div style="display:flex;justify-content:space-between;border-bottom:1px solid #e2e8f0;padding-bottom:4px;"><span style="color:#64748b;font-weight:600;">Roll No</span><strong style="font-family:ui-monospace,monospace;">#${esc(
            student.roll
          )}</strong></div>
          <div style="display:flex;justify-content:space-between;border-bottom:1px solid #e2e8f0;padding-bottom:4px;"><span style="color:#64748b;font-weight:600;">Father's Name</span><strong>${esc(
            student.fatherName
          )}</strong></div>
          <div style="display:flex;justify-content:space-between;border-bottom:1px solid #e2e8f0;padding-bottom:4px;"><span style="color:#64748b;font-weight:600;">Mother's Name</span><strong>${esc(
            student.motherName
          )}</strong></div>
          <div style="display:flex;justify-content:space-between;border-bottom:1px solid #e2e8f0;padding-bottom:4px;"><span style="color:#64748b;font-weight:600;">Date of Birth</span><strong style="font-family:ui-monospace,monospace;">${esc(
            student.dateOfBirth
          )}</strong></div>
          <div style="display:flex;justify-content:space-between;border-bottom:1px solid #e2e8f0;padding-bottom:4px;"><span style="color:#64748b;font-weight:600;">Session</span><strong style="font-family:ui-monospace,monospace;">${esc(
            currentSession
          )}</strong></div>
        </div>
        <div style="width:94px;height:108px;border:2px solid ${t.primary};padding:3px;border-radius:8px;background:#ffffff;flex-shrink:0;">
          <img src="${esc(student.photoUrl)}" alt="${esc(
      student.name
    )}" style="width:100%;height:100%;object-fit:cover;border-radius:4px;display:block;" />
        </div>
      </div>

      <!-- Statement of Marks -->
      <div style="margin-bottom:16px;">
        <div style="font-size:11px;font-weight:900;letter-spacing:0.8px;color:${t.primary};text-transform:uppercase;padding-bottom:4px;border-bottom:1.5px solid ${t.accent};margin-bottom:8px;">
          STATEMENT OF MARKS
        </div>
        <table style="width:100%;border-collapse:collapse;font-size:11.5px;border:1px solid #cbd5e1;">
          <thead>
            <tr style="background:${t.primary};color:#ffffff;">
              <th style="padding:8px 10px;width:36px;text-align:center;">#</th>
              <th style="padding:8px 10px;text-align:left;">SUBJECT</th>
              <th style="padding:8px 10px;text-align:center;">MAX</th>
              <th style="padding:8px 10px;text-align:center;">PASS</th>
              <th style="padding:8px 10px;text-align:center;">OBTAINED</th>
              <th style="padding:8px 10px;text-align:center;">GPA</th>
              <th style="padding:8px 10px;text-align:center;">GRADE</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml}
            <tr style="background:${t.tintBg};border-top:2px solid ${t.primary};font-weight:900;">
              <td colspan="2" style="padding:9px 10px;color:${t.primary};">Grand Total</td>
              <td style="padding:9px 10px;text-align:center;font-family:ui-monospace,monospace;">${
                hasPublishedMarks ? esc(totalFull) : '—'
              }</td>
              <td style="padding:9px 10px;text-align:center;">—</td>
              <td style="padding:9px 10px;text-align:center;font-family:ui-monospace,monospace;color:${t.primary};">${
                hasPublishedMarks ? esc(totalObtained) : '—'
              }</td>
              <td style="padding:9px 10px;text-align:center;font-family:ui-monospace,monospace;">${
                hasPublishedMarks ? esc(gpaText) : '—'
              }</td>
              <td style="padding:9px 10px;text-align:center;color:${t.primary};">${
                hasPublishedMarks ? esc(overallGrade) : '—'
              }</td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- 5 KPI Summary Boxes -->
      <div style="display:grid;grid-template-columns:repeat(5,1fr);gap:8px;margin-bottom:14px;">
        <div style="border:1.5px solid ${t.primary};border-radius:8px;padding:9px 6px;text-align:center;">
          <div style="font-size:14px;font-weight:900;font-family:ui-monospace,monospace;">${
            hasPublishedMarks ? `${esc(totalObtained)} / ${esc(totalFull)}` : '—'
          }</div>
          <div style="font-size:8.5px;font-weight:800;color:#64748b;margin-top:2px;">TOTAL MARKS</div>
        </div>
        <div style="border:1.5px solid ${t.primary};border-radius:8px;padding:9px 6px;text-align:center;">
          <div style="font-size:14px;font-weight:900;font-family:ui-monospace,monospace;">${
            hasPublishedMarks ? `${percentage.toFixed(1)}%` : '—'
          }</div>
          <div style="font-size:8.5px;font-weight:800;color:#64748b;margin-top:2px;">PERCENTAGE</div>
        </div>
        <div style="border:1.5px solid ${t.primary};border-radius:8px;padding:9px 6px;text-align:center;">
          <div style="font-size:14px;font-weight:900;font-family:ui-monospace,monospace;">${
            hasPublishedMarks ? esc(gpaText) : '—'
          }</div>
          <div style="font-size:8.5px;font-weight:800;color:#64748b;margin-top:2px;">GPA (5.00)</div>
        </div>
        <div style="border:1.5px solid ${t.primary};border-radius:8px;padding:9px 6px;text-align:center;">
          <div style="font-size:14px;font-weight:900;">${
            meritRank ? `#${esc(meritRank)}` : hasPublishedMarks ? esc(overallGrade) : '—'
          }</div>
          <div style="font-size:8.5px;font-weight:800;color:#64748b;margin-top:2px;">${
            meritRank ? 'CLASS RANK' : 'OVERALL GRADE'
          }</div>
        </div>
        <div style="background:${
          !hasPublishedMarks ? '#475569' : passed ? t.primary : '#be123c'
        };color:#ffffff;border-radius:8px;padding:9px 6px;text-align:center;display:flex;flex-direction:column;justify-content:center;">
          <div style="font-size:14px;font-weight:900;letter-spacing:0.8px;">${
            !hasPublishedMarks ? 'PENDING' : passed ? 'PASS' : 'FAIL'
          }</div>
          <div style="font-size:7.5px;font-weight:800;color:#fde68a;margin-top:2px;">${esc(
            standingLabel
          )}</div>
        </div>
      </div>

      <!-- Attendance + Grade Scale -->
      <div style="display:grid;grid-template-columns:1fr 1.2fr;gap:10px;margin-bottom:14px;">
        <div style="border:1px solid #cbd5e1;border-radius:8px;padding:10px 12px;">
          <div style="font-size:9.5px;font-weight:900;color:${t.primary};letter-spacing:0.6px;margin-bottom:6px;">ATTENDANCE</div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:4px 12px;font-size:10.5px;">
            <div>Total Days: <strong>${esc(attendance.totalDays)}</strong></div>
            <div>Present: <strong>${esc(attendance.presentDays)}</strong></div>
            <div>Absent: <strong>${esc(attendance.absentDays)}</strong></div>
            <div>Attendance: <strong>${esc(attendance.percentage)}%</strong></div>
          </div>
        </div>
        <div style="border:1px solid #cbd5e1;border-radius:8px;padding:10px 12px;">
          <div style="font-size:9.5px;font-weight:900;color:${t.primary};letter-spacing:0.6px;margin-bottom:6px;">GRADE SCALE (NCTB 5.00)</div>
          <div style="display:flex;flex-wrap:wrap;gap:4px;">${scalePillsHtml}</div>
        </div>
      </div>

      <!-- Remarks & 3 Signatures -->
      <div style="margin-bottom:18px;">
        <div style="font-size:9.5px;font-weight:900;color:${t.primary};letter-spacing:0.6px;">CLASS TEACHER'S REMARKS</div>
        <div style="font-size:11px;color:#334155;padding:6px 0;border-bottom:1px solid #cbd5e1;margin-top:3px;">${esc(
          teacherRemark
        )}</div>
      </div>

      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:24px;padding-top:20px;text-align:center;">
        <div>
          <div style="height:26px;"></div>
          <div style="border-top:1px solid #475569;padding-top:5px;font-size:10px;font-weight:800;color:#334155;">CLASS TEACHER</div>
        </div>
        <div>
          <div style="height:26px;"></div>
          <div style="border-top:1px solid #475569;padding-top:5px;font-size:10px;font-weight:800;color:#334155;">EXAM CONTROLLER</div>
        </div>
        <div>
          ${sigHtml}
          <div style="border-top:1px solid #475569;padding-top:5px;font-size:10px;font-weight:800;color:#334155;">PRINCIPAL</div>
        </div>
      </div>

      <!-- Clean Institutional Footer (Zero Vercel URL / Zero Aurora Pathshala) -->
      <div style="margin-top:14px;padding-top:8px;border-top:1px solid #e2e8f0;display:flex;justify-content:space-between;font-size:9px;color:#64748b;">
        <span>${esc(schoolName)} | ${esc(currentSession)} | This is a computer generated report card</span>
        <span>Date of Issue: ${esc(issueDate)}</span>
      </div>
    </div>
  </div>
  <script>window.onload = function(){ setTimeout(function(){ window.print(); }, 250); };</script>
</body>
</html>`;

    const popup = window.open('', '_blank', 'width=900,height=1040');
    if (popup) {
      popup.document.open();
      popup.document.write(html);
      popup.document.close();
    } else {
      window.print();
    }
  };

  return (
    <div className="space-y-4">
      {/* Top Executive Toolbar: Print Button + Exam Selector + 6 Dual-Tone Color Swatches */}
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handlePrintReportCard}
            style={{
              background: `linear-gradient(135deg, ${activeTheme.primary} 0%, ${activeTheme.primaryDark} 100%)`,
            }}
            className="px-4 py-2.5 rounded-2xl text-xs font-black text-white shadow-lg hover:brightness-110 active:scale-[0.98] flex items-center gap-2 transition-all"
          >
            <Printer className="w-4 h-4 text-amber-300" />
            <span>Print Report Card</span>
          </button>

          {onShareWhatsApp && (
            <button
              type="button"
              onClick={onShareWhatsApp}
              className="px-3.5 py-2.5 rounded-2xl text-xs font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-400/35 hover:bg-emerald-500 hover:text-white flex items-center gap-1.5 transition-colors"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>Share WhatsApp</span>
            </button>
          )}

          {examOptions && examOptions.length > 0 && onSelectExam && (
            <div className="relative">
              <select
                value={selectedExamId}
                onChange={(e) => onSelectExam(e.target.value)}
                aria-label="Select Exam"
                className="appearance-none pl-4 pr-9 py-2.5 rounded-2xl text-xs font-bold bg-[var(--bg-card)] text-[var(--text-main)] border border-[var(--border-subtle)] shadow-sm focus:outline-none focus:ring-1 focus:ring-[var(--primary)] cursor-pointer"
              >
                {examOptions.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-[var(--text-muted)] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          )}

          {extraToolbarActions}
        </div>

        {/* 6 Dual-Tone Colour Theme Swatches */}
        <div className="flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] shadow-sm">
          <span className="text-[11px] font-black text-[var(--text-muted)] mr-0.5">Colour:</span>
          {REPORT_THEMES.map((t) => {
            const isSelected = t.key === activeTheme.key;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => selectTheme(t.key)}
                title={t.label}
                aria-label={`Select ${t.label} Report Card theme`}
                className={`w-6 h-6 rounded-full p-[2px] transition-transform ${
                  isSelected
                    ? 'ring-2 ring-offset-2 ring-slate-900 dark:ring-white scale-110'
                    : 'hover:scale-110 opacity-85 hover:opacity-100'
                }`}
              >
                <span
                  className="block w-full h-full rounded-full border border-black/15"
                  style={{
                    background: `linear-gradient(135deg, ${t.primary} 52%, ${t.accent} 52%)`,
                  }}
                />
              </button>
            );
          })}
        </div>
      </div>

      {/* LIVE DOUBLE-BORDERED EXECUTIVE REPORT CARD CERTIFICATE */}
      <div
        className="max-w-[820px] mx-auto rounded-2xl p-1.5 shadow-2xl"
        style={{ backgroundColor: '#ffffff', border: `3px solid ${activeTheme.primary}` }}
      >
        <div
          className="rounded-xl p-4 sm:p-7 space-y-5"
          style={{
            backgroundColor: '#ffffff',
            color: '#0f172a',
            border: `2px solid ${activeTheme.accent}`,
          }}
        >
          {/* Top School Crest + Name + QR */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div
              className="w-16 h-16 rounded-full overflow-hidden flex items-center justify-center flex-shrink-0 shadow-sm"
              style={{ border: `2.5px solid ${activeTheme.accent}`, backgroundColor: '#ffffff' }}
            >
              {schoolSettings.schoolLogoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={schoolSettings.schoolLogoUrl}
                  alt={schoolName}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span
                  className="text-2xl font-serif font-black"
                  style={{ color: activeTheme.primary }}
                >
                  {schoolName.charAt(0).toUpperCase()}
                </span>
              )}
            </div>

            <div className="text-center flex-1 min-w-0">
              <h2
                className="text-xl sm:text-2xl font-serif font-black tracking-tight"
                style={{ color: activeTheme.primary }}
              >
                {schoolName}
              </h2>
              <p className="text-xs font-bold mt-0.5" style={{ color: '#334155' }}>
                {schoolSettings.address || 'Official Institutional Campus'}
              </p>
              <p className="text-[11px] mt-0.5" style={{ color: '#64748b' }}>
                {schoolSettings.phone && `Phone: ${schoolSettings.phone}`}
                {schoolSettings.phone && schoolSettings.email && ' | '}
                {schoolSettings.email && `Email: ${schoolSettings.email}`}
                {!schoolSettings.phone &&
                  !schoolSettings.email &&
                  `EIIN: ${schoolSettings.eiin || '—'} | ${schoolSettings.board || 'Dhaka Board'}`}
              </p>
            </div>

            <a
              href={verifyUrl}
              target="_blank"
              rel="noopener noreferrer"
              title="Scan or click to verify Report Card"
              className="hidden sm:flex flex-col items-center p-1.5 rounded-xl border bg-white flex-shrink-0 hover:scale-[1.03] transition-transform"
              style={{ borderColor: '#cbd5e1' }}
            >
              <ScannableQrCode value={verifyUrl} size={58} />
              <span
                className="text-[7.5px] font-mono font-black mt-0.5"
                style={{ color: '#475569' }}
              >
                VERIFY
              </span>
            </a>
          </div>

          {/* Full-Width Gold-Trimmed Report Card Ribbon */}
          <div
            className="py-2.5 px-4 text-center rounded-sm"
            style={{
              background: `linear-gradient(135deg, ${activeTheme.primary} 0%, ${activeTheme.primaryDark} 100%)`,
              borderTop: `2.5px solid ${activeTheme.accent}`,
              borderBottom: `2.5px solid ${activeTheme.accent}`,
              color: '#ffffff',
            }}
          >
            <p
              className="text-base sm:text-lg font-serif font-black tracking-[0.25em] uppercase"
              style={{ color: '#ffffff' }}
            >
              REPORT CARD
            </p>
            <p className="text-[11px] font-bold mt-0.5" style={{ color: '#fde68a' }}>
              {examTitle} • Session {currentSession}
            </p>
          </div>

          {/* Student Bio Matrix + Portrait Photo */}
          <div className="flex flex-col-reverse sm:flex-row items-center sm:items-stretch justify-between gap-4">
            <div className="flex-1 w-full grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-xs">
              {[
                { label: 'Student Name', value: student.name, upper: true },
                { label: 'Class', value: classLine },
                { label: 'Admission No', value: student.admissionNo, mono: true },
                { label: 'Roll No', value: `#${student.roll}`, mono: true },
                { label: "Father's Name", value: student.fatherName },
                { label: "Mother's Name", value: student.motherName },
                { label: 'Date of Birth', value: student.dateOfBirth, mono: true },
                { label: 'Session', value: currentSession, mono: true },
              ].map((item) => (
                <div
                  key={item.label}
                  className="flex items-center justify-between gap-2 pb-1 border-b"
                  style={{ borderColor: '#e2e8f0' }}
                >
                  <span className="text-[11px] font-semibold" style={{ color: '#64748b' }}>
                    {item.label}
                  </span>
                  <span
                    className={`font-black text-right truncate ${
                      item.upper ? 'uppercase' : ''
                    } ${item.mono ? 'font-mono' : ''}`}
                    style={{ color: '#0f172a' }}
                  >
                    {item.value}
                  </span>
                </div>
              ))}
            </div>

            <div
              className="w-[92px] h-[108px] rounded-lg p-1 flex-shrink-0 shadow-sm"
              style={{ border: `2px solid ${activeTheme.primary}`, backgroundColor: '#ffffff' }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={student.photoUrl}
                alt={student.name}
                className="w-full h-full object-cover rounded"
              />
            </div>
          </div>

          {/* Statement of Marks Table */}
          <div className="space-y-2">
            <p
              className="text-[11px] font-black uppercase tracking-wider pb-1 border-b-2"
              style={{ color: activeTheme.primary, borderColor: activeTheme.accent }}
            >
              STATEMENT OF MARKS
            </p>

            <div className="overflow-x-auto rounded-lg border" style={{ borderColor: '#cbd5e1' }}>
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr style={{ backgroundColor: activeTheme.primary, color: '#ffffff' }}>
                    <th className="py-2.5 px-2.5 text-center font-bold w-10">#</th>
                    <th className="py-2.5 px-3 text-left font-bold">SUBJECT</th>
                    <th className="py-2.5 px-2.5 text-center font-bold">MAX</th>
                    <th className="py-2.5 px-2.5 text-center font-bold">PASS</th>
                    <th className="py-2.5 px-2.5 text-center font-bold">OBTAINED</th>
                    <th className="py-2.5 px-2.5 text-center font-bold">GPA</th>
                    <th className="py-2.5 px-2.5 text-center font-bold">GRADE</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.length === 0 ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="py-6 px-4 text-center italic"
                        style={{ color: '#64748b' }}
                      >
                        Subject marks will appear here automatically once published by the school.
                      </td>
                    </tr>
                  ) : (
                    rows.map((r, idx) => (
                      <tr
                        key={r.id}
                        style={{
                          backgroundColor: idx % 2 === 1 ? activeTheme.rowAlt : '#ffffff',
                          borderTop: '1px solid #e2e8f0',
                        }}
                      >
                        <td
                          className="py-2 px-2.5 text-center font-bold"
                          style={{ color: '#475569' }}
                        >
                          {idx + 1}
                        </td>
                        <td className="py-2 px-3 font-extrabold" style={{ color: '#0f172a' }}>
                          {r.name}{' '}
                          <span
                            className="text-[10px] font-mono font-semibold"
                            style={{ color: '#64748b' }}
                          >
                            ({r.code})
                          </span>
                        </td>
                        <td
                          className="py-2 px-2.5 text-center font-mono"
                          style={{ color: '#334155' }}
                        >
                          {r.fullMarks}
                        </td>
                        <td
                          className="py-2 px-2.5 text-center font-mono"
                          style={{ color: '#64748b' }}
                        >
                          {r.passMarks}
                        </td>
                        <td
                          className="py-2 px-2.5 text-center font-mono font-black"
                          style={{ color: '#0f172a' }}
                        >
                          {r.obtainedMarks !== null ? r.obtainedMarks : '—'}
                        </td>
                        <td
                          className="py-2 px-2.5 text-center font-mono font-bold"
                          style={{ color: '#334155' }}
                        >
                          {r.gpa !== null ? r.gpa.toFixed(1) : '—'}
                        </td>
                        <td
                          className="py-2 px-2.5 text-center font-black"
                          style={{
                            color: r.passed === false ? '#be123c' : activeTheme.primary,
                          }}
                        >
                          {r.grade}
                        </td>
                      </tr>
                    ))
                  )}
                  <tr
                    style={{
                      backgroundColor: activeTheme.tintBg,
                      borderTop: `2px solid ${activeTheme.primary}`,
                    }}
                  >
                    <td
                      colSpan={2}
                      className="py-2.5 px-3 font-black"
                      style={{ color: activeTheme.primary }}
                    >
                      Grand Total
                    </td>
                    <td
                      className="py-2.5 px-2.5 text-center font-mono font-black"
                      style={{ color: '#0f172a' }}
                    >
                      {hasPublishedMarks ? totalFull : '—'}
                    </td>
                    <td className="py-2.5 px-2.5 text-center" style={{ color: '#64748b' }}>
                      —
                    </td>
                    <td
                      className="py-2.5 px-2.5 text-center font-mono font-black"
                      style={{ color: activeTheme.primary }}
                    >
                      {hasPublishedMarks ? totalObtained : '—'}
                    </td>
                    <td
                      className="py-2.5 px-2.5 text-center font-mono font-black"
                      style={{ color: '#0f172a' }}
                    >
                      {hasPublishedMarks ? gpaText : '—'}
                    </td>
                    <td
                      className="py-2.5 px-2.5 text-center font-black"
                      style={{ color: activeTheme.primary }}
                    >
                      {hasPublishedMarks ? overallGrade : '—'}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* 5 Executive KPI Summary Boxes */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            <div
              className="rounded-lg p-2.5 text-center border-2"
              style={{ borderColor: activeTheme.primary }}
            >
              <p className="text-sm font-mono font-black" style={{ color: '#0f172a' }}>
                {hasPublishedMarks ? `${totalObtained} / ${totalFull}` : '—'}
              </p>
              <p className="text-[9px] font-extrabold uppercase mt-0.5" style={{ color: '#64748b' }}>
                TOTAL MARKS
              </p>
            </div>

            <div
              className="rounded-lg p-2.5 text-center border-2"
              style={{ borderColor: activeTheme.primary }}
            >
              <p className="text-sm font-mono font-black" style={{ color: '#0f172a' }}>
                {hasPublishedMarks ? `${percentage.toFixed(1)}%` : '—'}
              </p>
              <p className="text-[9px] font-extrabold uppercase mt-0.5" style={{ color: '#64748b' }}>
                PERCENTAGE
              </p>
            </div>

            <div
              className="rounded-lg p-2.5 text-center border-2"
              style={{ borderColor: activeTheme.primary }}
            >
              <p className="text-sm font-mono font-black" style={{ color: '#0f172a' }}>
                {hasPublishedMarks ? gpaText : '—'}
              </p>
              <p className="text-[9px] font-extrabold uppercase mt-0.5" style={{ color: '#64748b' }}>
                GPA (5.00)
              </p>
            </div>

            <div
              className="rounded-lg p-2.5 text-center border-2"
              style={{ borderColor: activeTheme.primary }}
            >
              <p className="text-sm font-black" style={{ color: '#0f172a' }}>
                {meritRank ? `#${meritRank}` : hasPublishedMarks ? overallGrade : '—'}
              </p>
              <p className="text-[9px] font-extrabold uppercase mt-0.5" style={{ color: '#64748b' }}>
                {meritRank ? 'CLASS RANK' : 'OVERALL GRADE'}
              </p>
            </div>

            <div
              className="col-span-2 sm:col-span-1 rounded-lg p-2.5 text-center flex flex-col items-center justify-center"
              style={{
                backgroundColor: !hasPublishedMarks
                  ? '#475569'
                  : passed
                  ? activeTheme.primary
                  : '#be123c',
                color: '#ffffff',
              }}
            >
              <p className="text-sm font-black tracking-wider" style={{ color: '#ffffff' }}>
                {!hasPublishedMarks ? 'PENDING' : passed ? 'PASS' : 'FAIL'}
              </p>
              <p
                className="text-[8px] font-extrabold uppercase mt-0.5"
                style={{ color: '#fde68a' }}
              >
                {standingLabel}
              </p>
            </div>
          </div>

          {/* Attendance + NCTB Grade Scale */}
          <div className="grid grid-cols-1 sm:grid-cols-[1fr_1.25fr] gap-3">
            <div className="rounded-lg p-3 border" style={{ borderColor: '#cbd5e1' }}>
              <p
                className="text-[10px] font-black uppercase tracking-wider mb-1.5"
                style={{ color: activeTheme.primary }}
              >
                ATTENDANCE
              </p>
              <div className="grid grid-cols-2 gap-y-1 gap-x-3 text-[11px]" style={{ color: '#334155' }}>
                <p>
                  Total Days: <strong style={{ color: '#0f172a' }}>{attendance.totalDays}</strong>
                </p>
                <p>
                  Present: <strong style={{ color: '#0f172a' }}>{attendance.presentDays}</strong>
                </p>
                <p>
                  Absent: <strong style={{ color: '#0f172a' }}>{attendance.absentDays}</strong>
                </p>
                <p>
                  Attendance:{' '}
                  <strong style={{ color: '#0f172a' }}>{attendance.percentage}%</strong>
                </p>
              </div>
            </div>

            <div className="rounded-lg p-3 border" style={{ borderColor: '#cbd5e1' }}>
              <p
                className="text-[10px] font-black uppercase tracking-wider mb-1.5"
                style={{ color: activeTheme.primary }}
              >
                GRADE SCALE (NCTB 5.00)
              </p>
              <div className="flex flex-wrap gap-1.5">
                {NCTB_SCALE.map((s) => (
                  <span
                    key={s.grade}
                    className="px-2 py-0.5 rounded text-[9.5px] font-extrabold border"
                    style={{
                      backgroundColor: s.fail ? '#fff1f2' : '#f8fafc',
                      borderColor: s.fail ? '#fecdd3' : '#e2e8f0',
                      color: s.fail ? '#be123c' : '#334155',
                    }}
                  >
                    {s.grade} ({s.range})
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Class Teacher Remarks */}
          <div>
            <p
              className="text-[10px] font-black uppercase tracking-wider"
              style={{ color: activeTheme.primary }}
            >
              CLASS TEACHER&apos;S REMARKS
            </p>
            <p
              className="text-xs py-1.5 border-b mt-0.5"
              style={{ color: '#334155', borderColor: '#cbd5e1' }}
            >
              {teacherRemark}
            </p>
          </div>

          {/* 3 Official Signatures */}
          <div className="grid grid-cols-3 gap-4 sm:gap-8 pt-6 text-center">
            <div>
              <div className="h-6" />
              <div className="border-t pt-1" style={{ borderColor: '#475569' }}>
                <p className="text-[9.5px] font-extrabold" style={{ color: '#334155' }}>
                  CLASS TEACHER
                </p>
              </div>
            </div>
            <div>
              <div className="h-6" />
              <div className="border-t pt-1" style={{ borderColor: '#475569' }}>
                <p className="text-[9.5px] font-extrabold" style={{ color: '#334155' }}>
                  EXAM CONTROLLER
                </p>
              </div>
            </div>
            <div>
              {printBranding.autoIncludeSignature && printBranding.signatureUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={printBranding.signatureUrl}
                  alt="Principal Signature"
                  className="h-6 object-contain mx-auto mb-0.5"
                />
              ) : (
                <p
                  className="text-xs italic font-serif h-6 flex items-end justify-center pb-0.5"
                  style={{ color: '#334155' }}
                >
                  {printBranding.principalName || 'Principal'}
                </p>
              )}
              <div className="border-t pt-1" style={{ borderColor: '#475569' }}>
                <p className="text-[9.5px] font-extrabold" style={{ color: '#334155' }}>
                  PRINCIPAL
                </p>
              </div>
            </div>
          </div>

          {/* Clean Institutional Footer */}
          <div
            className="pt-2.5 border-t flex flex-wrap items-center justify-between gap-2 text-[9.5px]"
            style={{ borderColor: '#e2e8f0', color: '#64748b' }}
          >
            <span className="inline-flex items-center gap-1">
              <ShieldCheck className="w-3 h-3 text-emerald-600" />
              <span>
                {schoolName} | {currentSession} | This is a computer generated report card
              </span>
            </span>
            <span>Date of Issue: {issueDate}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
