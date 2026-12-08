'use client';

import type ExcelJS from 'exceljs';
import { SchoolSettings } from '@/types';

export type AttendanceCellCode = 'P' | 'A' | 'L' | 'E' | 'OFF' | 'HOL' | '—';

export interface AttendanceDateColumn {
  date: string; // YYYY-MM-DD
  shortLabel: string; // e.g. "09 Dec" or "09"
  dayShort: string; // Sun, Mon, ...
  kind: 'working' | 'weekend' | 'holiday';
  holidayTitle?: string;
}

export interface AttendanceExportRow {
  id: string;
  code: string; // Roll / Emp ID
  secondaryId: string; // Admission No / Designation
  name: string;
  groupLabel: string; // Class 10 (A) or Department
  phone: string;
  cells: Record<string, AttendanceCellCode>;
  present: number;
  absent: number;
  late: number;
  excused: number;
  markedDays: number;
  rate: number | null; // null if 0 marked days
}

export interface DailyAttendanceSummaryPoint {
  date: string;
  dayShort: string;
  kind: 'working' | 'weekend' | 'holiday';
  holidayTitle?: string;
  present: number;
  absent: number;
  late: number;
  excused: number;
  markedCount: number;
  rate: number;
}

export interface ExportAttendanceExcelParams {
  schoolSettings: SchoolSettings;
  currentSession: string;
  scope: 'student' | 'staff';
  periodLabel: string;
  filterSummary: string;
  dateColumns: AttendanceDateColumn[];
  rows: AttendanceExportRow[];
  dailyPoints: DailyAttendanceSummaryPoint[];
  overallRate: number;
  totalPresent: number;
  totalAbsent: number;
  totalLate: number;
  atRiskCount: number;
}

const BORDER_THIN: Partial<ExcelJS.Borders> = {
  top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
  left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
  bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
  right: { style: 'thin', color: { argb: 'FFCBD5E1' } },
};

function styleStatusCell(cell: ExcelJS.Cell, code: AttendanceCellCode) {
  cell.alignment = { horizontal: 'center', vertical: 'middle' };
  cell.border = BORDER_THIN;
  if (code === 'P') {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFDCFCE7' } };
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF166534' } };
  } else if (code === 'A') {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFE4E6' } };
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFBE123C' } };
  } else if (code === 'L') {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEF3C7' } };
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFB45309' } };
  } else if (code === 'E') {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE0F2FE' } };
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF0369A1' } };
  } else if (code === 'OFF' || code === 'HOL') {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
    cell.font = { name: 'Calibri', size: 8.5, bold: true, color: { argb: 'FF64748B' } };
  } else {
    cell.font = { name: 'Calibri', size: 9.5, color: { argb: 'FF94A3B8' } };
  }
}

export async function exportAttendanceExcel(params: ExportAttendanceExcelParams): Promise<void> {
  const ExcelJSModule = await import('exceljs');
  const Excel = ExcelJSModule.default || ExcelJSModule;
  const wb = new Excel.Workbook();

  const schoolName = params.schoolSettings.schoolName || 'Aurora Pathshala';
  const schoolAddress = params.schoolSettings.address || 'Dhaka, Bangladesh';
  const schoolEiin = params.schoolSettings.eiin || '134521';
  const isStudent = params.scope === 'student';
  const generatedLabel = new Date().toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  wb.creator = `${schoolName} — Aurora Pathshala OS`;
  wb.created = new Date();

  // =========================================================================
  // SHEET 1: ATTENDANCE MATRIX (DAY-BY-DAY COLOR HEATMAP + SUMMARY)
  // =========================================================================
  const wsMatrix = wb.addWorksheet('Attendance Matrix', {
    views: [{ state: 'frozen', xSplit: 3, ySplit: 6 }],
    pageSetup: { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 },
  });

  const fixedLeftHeaders = [
    isStudent ? 'Roll' : 'Emp ID',
    isStudent ? 'Student Name' : 'Staff Name',
    isStudent ? 'Class & Section' : 'Department',
  ];
  const dateHeaders = params.dateColumns.map((d) => `${d.shortLabel}\n${d.dayShort}`);
  const summaryRightHeaders = ['Present', 'Absent', 'Late', 'Excused', 'Rate %'];
  const allHeaders = [...fixedLeftHeaders, ...dateHeaders, ...summaryRightHeaders];
  const totalCols = Math.max(8, allHeaders.length);

  // Row 1: Royal Emerald Hero Title Banner
  wsMatrix.mergeCells(1, 1, 1, totalCols);
  const titleCell = wsMatrix.getCell(1, 1);
  titleCell.value = `${schoolName.toUpperCase()} — ${isStudent ? 'STUDENT' : 'STAFF'} ATTENDANCE REPORT`;
  titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF042F2E' } };
  titleCell.font = { name: 'Calibri', size: 15, bold: true, color: { argb: 'FFFFFFFF' } };
  titleCell.alignment = { horizontal: 'left', vertical: 'middle', indent: 1 };
  wsMatrix.getRow(1).height = 30;

  // Row 2: Subtitle Metadata
  wsMatrix.mergeCells(2, 1, 2, totalCols);
  const subCell = wsMatrix.getCell(2, 1);
  subCell.value = `${schoolAddress} • EIIN: ${schoolEiin} • Session ${params.currentSession} • Period: ${params.periodLabel} • Filter: ${params.filterSummary} • Generated: ${generatedLabel}`;
  subCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F766E' } };
  subCell.font = { name: 'Calibri', size: 10, italic: true, color: { argb: 'FFCCFBF1' } };
  subCell.alignment = { horizontal: 'left', vertical: 'middle', indent: 1 };
  wsMatrix.getRow(2).height = 20;

  // Row 3: Legend + KPI Summary Strip
  wsMatrix.mergeCells(3, 1, 3, totalCols);
  const kpiCell = wsMatrix.getCell(3, 1);
  kpiCell.value = `SUMMARY: Overall Rate ${params.overallRate}%   |   Present: ${params.totalPresent}   |   Absent: ${params.totalAbsent}   |   Late: ${params.totalLate}   |   Below 80% Alert: ${params.atRiskCount}   |   Codes: P=Present, A=Absent, L=Late, E=Excused, OFF=Weekend, HOL=Holiday`;
  kpiCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFECFDF5' } };
  kpiCell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF065F46' } };
  kpiCell.alignment = { horizontal: 'left', vertical: 'middle', indent: 1 };
  kpiCell.border = BORDER_THIN;
  wsMatrix.getRow(3).height = 22;

  wsMatrix.getRow(4).height = 6;
  wsMatrix.getRow(5).height = 6;

  // Row 6: Table Header
  const headerRow = wsMatrix.getRow(6);
  headerRow.height = 28;
  allHeaders.forEach((h, idx) => {
    const cell = headerRow.getCell(idx + 1);
    cell.value = h;
    const isDateCol = idx >= 3 && idx < 3 + params.dateColumns.length;
    const colInfo = isDateCol ? params.dateColumns[idx - 3] : null;
    const bg =
      colInfo && colInfo.kind !== 'working' ? 'FF334155' : 'FF064E3B';
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bg } };
    cell.font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.alignment = {
      horizontal: idx === 1 ? 'left' : 'center',
      vertical: 'middle',
      wrapText: true,
    };
    cell.border = BORDER_THIN;
  });

  // Data Rows
  params.rows.forEach((row, rIdx) => {
    const xlRow = wsMatrix.getRow(7 + rIdx);
    xlRow.height = 21;
    const zebraFill: ExcelJS.Fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: rIdx % 2 === 1 ? 'FFF8FAFC' : 'FFFFFFFF' },
    };

    const c1 = xlRow.getCell(1);
    c1.value = row.code;
    c1.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF0F766E' } };
    c1.alignment = { horizontal: 'center', vertical: 'middle' };
    c1.fill = zebraFill;
    c1.border = BORDER_THIN;

    const c2 = xlRow.getCell(2);
    c2.value = row.secondaryId ? `${row.name} (${row.secondaryId})` : row.name;
    c2.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF0F172A' } };
    c2.alignment = { horizontal: 'left', vertical: 'middle' };
    c2.fill = zebraFill;
    c2.border = BORDER_THIN;

    const c3 = xlRow.getCell(3);
    c3.value = row.groupLabel;
    c3.font = { name: 'Calibri', size: 9.5, color: { argb: 'FF334155' } };
    c3.alignment = { horizontal: 'center', vertical: 'middle' };
    c3.fill = zebraFill;
    c3.border = BORDER_THIN;

    params.dateColumns.forEach((dCol, dIdx) => {
      const code = row.cells[dCol.date] || '—';
      const cell = xlRow.getCell(4 + dIdx);
      cell.value = code;
      styleStatusCell(cell, code);
    });

    const baseCol = 4 + params.dateColumns.length;
    const summaryVals: { val: string | number; color: string; bg?: string }[] = [
      { val: row.present, color: 'FF166534' },
      { val: row.absent, color: 'FFBE123C' },
      { val: row.late, color: 'FFB45309' },
      { val: row.excused, color: 'FF0369A1' },
      {
        val: row.rate !== null ? `${row.rate}%` : '—',
        color:
          row.rate === null
            ? 'FF64748B'
            : row.rate >= 85
              ? 'FF166534'
              : row.rate >= 75
                ? 'FFB45309'
                : 'FFBE123C',
        bg:
          row.rate === null
            ? 'FFF1F5F9'
            : row.rate >= 85
              ? 'FFDCFCE7'
              : row.rate >= 75
                ? 'FFFEF3C7'
                : 'FFFFE4E6',
      },
    ];

    summaryVals.forEach((sv, sIdx) => {
      const cell = xlRow.getCell(baseCol + sIdx);
      cell.value = sv.val;
      cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: sv.color } };
      cell.alignment = { horizontal: 'center', vertical: 'middle' };
      cell.fill = sv.bg
        ? { type: 'pattern', pattern: 'solid', fgColor: { argb: sv.bg } }
        : zebraFill;
      cell.border = BORDER_THIN;
    });
  });

  // Grand Total Row
  const footerIdx = 7 + params.rows.length;
  const footRow = wsMatrix.getRow(footerIdx);
  footRow.height = 24;
  wsMatrix.mergeCells(footerIdx, 1, footerIdx, 3 + params.dateColumns.length);
  const footLbl = footRow.getCell(1);
  footLbl.value = `TOTAL (${params.rows.length} ${isStudent ? 'Students' : 'Staff'} • ${params.dateColumns.length} Selected Day${params.dateColumns.length === 1 ? '' : 's'})`;
  footLbl.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF064E3B' } };
  footLbl.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD1FAE5' } };
  footLbl.alignment = { horizontal: 'left', vertical: 'middle', indent: 1 };
  footLbl.border = BORDER_THIN;

  const totalBase = 4 + params.dateColumns.length;
  const grandTotals = [
    params.totalPresent,
    params.totalAbsent,
    params.totalLate,
    params.rows.reduce((sum, r) => sum + r.excused, 0),
    `${params.overallRate}%`,
  ];
  grandTotals.forEach((v, idx) => {
    const c = footRow.getCell(totalBase + idx);
    c.value = v;
    c.font = { name: 'Calibri', size: 10.5, bold: true, color: { argb: 'FF064E3B' } };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD1FAE5' } };
    c.alignment = { horizontal: 'center', vertical: 'middle' };
    c.border = BORDER_THIN;
  });

  // Column widths
  wsMatrix.getColumn(1).width = 11;
  wsMatrix.getColumn(2).width = 30;
  wsMatrix.getColumn(3).width = 18;
  params.dateColumns.forEach((_, idx) => {
    wsMatrix.getColumn(4 + idx).width = params.dateColumns.length > 14 ? 7.5 : 10;
  });
  wsMatrix.getColumn(totalBase).width = 9;
  wsMatrix.getColumn(totalBase + 1).width = 9;
  wsMatrix.getColumn(totalBase + 2).width = 8;
  wsMatrix.getColumn(totalBase + 3).width = 9;
  wsMatrix.getColumn(totalBase + 4).width = 10;

  // =========================================================================
  // SHEET 2: DAILY BREAKDOWN
  // =========================================================================
  const wsDaily = wb.addWorksheet('Daily Breakdown', {
    views: [{ state: 'frozen', ySplit: 4 }],
  });

  wsDaily.mergeCells(1, 1, 1, 8);
  const dTitle = wsDaily.getCell(1, 1);
  dTitle.value = `${schoolName.toUpperCase()} — DAY-BY-DAY ATTENDANCE SUMMARY (${params.periodLabel})`;
  dTitle.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF042F2E' } };
  dTitle.font = { name: 'Calibri', size: 13, bold: true, color: { argb: 'FFFFFFFF' } };
  dTitle.alignment = { horizontal: 'left', vertical: 'middle', indent: 1 };
  wsDaily.getRow(1).height = 26;

  wsDaily.mergeCells(2, 1, 2, 8);
  const dSub = wsDaily.getCell(2, 1);
  dSub.value = `Session ${params.currentSession} • ${isStudent ? 'Students' : 'Staff'} • ${params.filterSummary}`;
  dSub.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F766E' } };
  dSub.font = { name: 'Calibri', size: 10, italic: true, color: { argb: 'FFCCFBF1' } };
  dSub.alignment = { horizontal: 'left', vertical: 'middle', indent: 1 };
  wsDaily.getRow(2).height = 19;

  const dailyHeaders = [
    'Date',
    'Day',
    'Calendar Status',
    'Present',
    'Absent',
    'Late',
    'Excused',
    'Attendance %',
  ];
  const dHead = wsDaily.getRow(4);
  dHead.height = 24;
  dailyHeaders.forEach((h, idx) => {
    const c = dHead.getCell(idx + 1);
    c.value = h;
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF064E3B' } };
    c.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
    c.alignment = { horizontal: 'center', vertical: 'middle' };
    c.border = BORDER_THIN;
  });

  params.dailyPoints.forEach((pt, idx) => {
    const r = wsDaily.getRow(5 + idx);
    r.height = 20;
    const statusLabel =
      pt.kind === 'holiday'
        ? `Holiday (${pt.holidayTitle || 'Off'})`
        : pt.kind === 'weekend'
          ? 'Weekly Off'
          : pt.markedCount > 0
            ? 'Marked'
            : 'Not Marked';
    const vals = [
      pt.date,
      pt.dayShort,
      statusLabel,
      pt.present,
      pt.absent,
      pt.late,
      pt.excused,
      pt.markedCount > 0 ? `${pt.rate}%` : '—',
    ];
    vals.forEach((v, cIdx) => {
      const c = r.getCell(cIdx + 1);
      c.value = v;
      c.alignment = { horizontal: cIdx === 2 ? 'left' : 'center', vertical: 'middle' };
      c.border = BORDER_THIN;
      c.font = {
        name: 'Calibri',
        size: 10,
        bold: cIdx === 0 || cIdx === 7,
        color: {
          argb:
            cIdx === 3
              ? 'FF166534'
              : cIdx === 4
                ? 'FFBE123C'
                : cIdx === 5
                  ? 'FFB45309'
                  : 'FF0F172A',
        },
      };
      if (pt.kind !== 'working') {
        c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
      }
    });
  });

  [14, 10, 24, 11, 11, 10, 11, 14].forEach((w, idx) => {
    wsDaily.getColumn(idx + 1).width = w;
  });

  // =========================================================================
  // SHEET 3: AT-RISK & ABSENTEES FOLLOW-UP LIST
  // =========================================================================
  const wsRisk = wb.addWorksheet('At-Risk & Absentees', {
    views: [{ state: 'frozen', ySplit: 4 }],
  });

  wsRisk.mergeCells(1, 1, 1, 8);
  const rTitle = wsRisk.getCell(1, 1);
  rTitle.value = `${schoolName.toUpperCase()} — ABSENTEES & BELOW-80% FOLLOW-UP LIST`;
  rTitle.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF881337' } };
  rTitle.font = { name: 'Calibri', size: 13, bold: true, color: { argb: 'FFFFFFFF' } };
  rTitle.alignment = { horizontal: 'left', vertical: 'middle', indent: 1 };
  wsRisk.getRow(1).height = 26;

  wsRisk.mergeCells(2, 1, 2, 8);
  const rSub = wsRisk.getCell(2, 1);
  rSub.value = `Period: ${params.periodLabel} • Anyone with Absences or Attendance < 80% for Guardian / HR Follow-Up`;
  rSub.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFBE123C' } };
  rSub.font = { name: 'Calibri', size: 10, italic: true, color: { argb: 'FFFFE4E6' } };
  rSub.alignment = { horizontal: 'left', vertical: 'middle', indent: 1 };
  wsRisk.getRow(2).height = 19;

  const riskHeaders = [
    isStudent ? 'Roll' : 'Emp ID',
    isStudent ? 'Student Name' : 'Staff Name',
    isStudent ? 'Class & Section' : 'Department',
    isStudent ? 'Guardian Phone' : 'Staff Phone',
    'Present',
    'Absent',
    'Attendance %',
    'Alert Level',
  ];
  const rHead = wsRisk.getRow(4);
  rHead.height = 24;
  riskHeaders.forEach((h, idx) => {
    const c = rHead.getCell(idx + 1);
    c.value = h;
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF9F1239' } };
    c.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
    c.alignment = { horizontal: 'center', vertical: 'middle' };
    c.border = BORDER_THIN;
  });

  const riskRows = params.rows.filter(
    (r) => r.absent > 0 || (r.rate !== null && r.rate < 80)
  );
  if (riskRows.length === 0) {
    wsRisk.mergeCells(5, 1, 5, 8);
    const emptyC = wsRisk.getCell(5, 1);
    emptyC.value = 'Excellent! No absentees or below-80% alerts found in this period.';
    emptyC.font = { name: 'Calibri', size: 10.5, bold: true, color: { argb: 'FF166534' } };
    emptyC.alignment = { horizontal: 'center', vertical: 'middle' };
    wsRisk.getRow(5).height = 26;
  } else {
    riskRows.forEach((row, idx) => {
      const r = wsRisk.getRow(5 + idx);
      r.height = 21;
      const level =
        row.rate !== null && row.rate < 70
          ? 'Critical (<70%)'
          : row.rate !== null && row.rate < 80
            ? 'Warning (<80%)'
            : 'Absentee Follow-Up';
      const vals = [
        row.code,
        row.name,
        row.groupLabel,
        row.phone || '—',
        row.present,
        row.absent,
        row.rate !== null ? `${row.rate}%` : '—',
        level,
      ];
      vals.forEach((v, cIdx) => {
        const c = r.getCell(cIdx + 1);
        c.value = v;
        c.alignment = { horizontal: cIdx === 1 ? 'left' : 'center', vertical: 'middle' };
        c.border = BORDER_THIN;
        c.font = {
          name: 'Calibri',
          size: 10,
          bold: cIdx === 1 || cIdx === 5 || cIdx === 6 || cIdx === 7,
          color: { argb: cIdx === 5 || cIdx === 7 ? 'FFBE123C' : 'FF0F172A' },
        };
      });
    });
  }

  [11, 26, 18, 17, 10, 10, 14, 20].forEach((w, idx) => {
    wsRisk.getColumn(idx + 1).width = w;
  });

  // Trigger Browser Download
  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const safeSlug = params.periodLabel.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase();
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${schoolName.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}-${params.scope}-attendance-${safeSlug || 'report'}.xlsx`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
