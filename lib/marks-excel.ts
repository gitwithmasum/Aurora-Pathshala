'use client';

import type ExcelJS from 'exceljs';
import { SchoolSettings, Student } from '@/types';
import { CurriculumSubject } from '@/components/academics/academics-store';
import {
  TranscriptOverall,
  TranscriptSubjectRow,
} from '@/components/academics/ReportCardPrintModal';

export interface MarksExportRow {
  rank: number;
  student: Student;
  subjectScores: TranscriptSubjectRow[];
  overall: TranscriptOverall;
}

export interface ExportMarksExcelParams {
  schoolSettings: SchoolSettings;
  currentSession: string;
  examName: string;
  filterSummary: string;
  subjects: CurriculumSubject[];
  rows: MarksExportRow[];
}

const BORDER_THIN: Partial<ExcelJS.Borders> = {
  top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
  left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
  bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
  right: { style: 'thin', color: { argb: 'FFCBD5E1' } },
};

export async function exportMarksSheetExcel(params: ExportMarksExcelParams): Promise<void> {
  const ExcelJSModule = await import('exceljs');
  const Excel = ExcelJSModule.default || ExcelJSModule;
  const wb = new Excel.Workbook();

  const schoolName = params.schoolSettings.schoolName || 'Aurora Pathshala';
  const schoolAddress = params.schoolSettings.address || 'Dhaka, Bangladesh';
  const schoolEiin = params.schoolSettings.eiin || '134521';
  const generatedLabel = new Date().toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  const totalStudents = params.rows.length;
  const passCount = params.rows.filter((r) => r.overall.passed).length;
  const passRate = totalStudents > 0 ? Math.round((passCount / totalStudents) * 100) : 0;
  const aPlusCount = params.rows.filter((r) => r.overall.grade === 'A+').length;
  const avgGpa =
    totalStudents > 0
      ? (params.rows.reduce((sum, r) => sum + r.overall.gpa, 0) / totalStudents).toFixed(2)
      : '0.00';
  const highestScore = params.rows.reduce(
    (max, r) => Math.max(max, r.overall.totalObtained),
    0
  );

  wb.creator = `${schoolName} — Aurora Pathshala OS`;
  wb.created = new Date();

  // =========================================================================
  // SHEET 1: MARKS & NCTB 5.00 TABULATION SHEET
  // =========================================================================
  const ws = wb.addWorksheet('Marks & Tabulation', {
    views: [{ state: 'frozen', xSplit: 3, ySplit: 6 }],
    pageSetup: { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 },
  });

  const leftHeaders = ['Merit', 'Roll', 'Student Name', 'Class & Sec', 'Medium'];
  const subjectHeaders = params.subjects.map((s) => `${s.name}\n(/${s.fullMarks})`);
  const rightHeaders = ['Total', '%', 'GPA (5.00)', 'Grade', 'Result'];
  const allHeaders = [...leftHeaders, ...subjectHeaders, ...rightHeaders];
  const totalCols = Math.max(10, allHeaders.length);

  // Row 1: Royal Emerald Hero Title
  ws.mergeCells(1, 1, 1, totalCols);
  const titleCell = ws.getCell(1, 1);
  titleCell.value = `${schoolName.toUpperCase()} — ${params.examName.toUpperCase()} MARKS & TABULATION SHEET`;
  titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF042F2E' } };
  titleCell.font = { name: 'Calibri', size: 15, bold: true, color: { argb: 'FFFFFFFF' } };
  titleCell.alignment = { horizontal: 'left', vertical: 'middle', indent: 1 };
  ws.getRow(1).height = 30;

  // Row 2: Subtitle Metadata
  ws.mergeCells(2, 1, 2, totalCols);
  const subCell = ws.getCell(2, 1);
  subCell.value = `${schoolAddress} • EIIN: ${schoolEiin} • Session ${params.currentSession} • Filter: ${params.filterSummary} • NCTB 5.00 GPA Scale • Printed: ${generatedLabel}`;
  subCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F766E' } };
  subCell.font = { name: 'Calibri', size: 10, italic: true, color: { argb: 'FFCCFBF1' } };
  subCell.alignment = { horizontal: 'left', vertical: 'middle', indent: 1 };
  ws.getRow(2).height = 20;

  // Row 3: KPI Summary Strip
  ws.mergeCells(3, 1, 3, totalCols);
  const kpiCell = ws.getCell(3, 1);
  kpiCell.value = `SUMMARY: Students: ${totalStudents}   |   Pass Rate: ${passRate}% (${passCount}/${totalStudents})   |   A+ Achievers: ${aPlusCount}   |   Avg GPA: ${avgGpa}   |   Highest Total: ${highestScore}`;
  kpiCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFECFDF5' } };
  kpiCell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF065F46' } };
  kpiCell.alignment = { horizontal: 'left', vertical: 'middle', indent: 1 };
  kpiCell.border = BORDER_THIN;
  ws.getRow(3).height = 22;

  ws.getRow(4).height = 6;
  ws.getRow(5).height = 6;

  // Row 6: Table Header
  const headRow = ws.getRow(6);
  headRow.height = 30;
  allHeaders.forEach((h, idx) => {
    const cell = headRow.getCell(idx + 1);
    cell.value = h;
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF064E3B' } };
    cell.font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.alignment = {
      horizontal: idx === 2 ? 'left' : 'center',
      vertical: 'middle',
      wrapText: true,
    };
    cell.border = BORDER_THIN;
  });

  // Student Rows
  params.rows.forEach((row, rIdx) => {
    const xlRow = ws.getRow(7 + rIdx);
    xlRow.height = 22;
    const zebraFill: ExcelJS.Fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: rIdx % 2 === 1 ? 'FFF8FAFC' : 'FFFFFFFF' },
    };

    const stMedium = row.student.medium || 'Bangla Medium';
    const fixedVals = [
      row.rank,
      row.student.roll,
      `${row.student.name} (${row.student.admissionNo})`,
      `Class ${row.student.class} (${row.student.section})`,
      stMedium,
    ];

    fixedVals.forEach((v, idx) => {
      const c = xlRow.getCell(idx + 1);
      c.value = v;
      c.alignment = { horizontal: idx === 2 ? 'left' : 'center', vertical: 'middle' };
      c.fill = zebraFill;
      c.border = BORDER_THIN;
      c.font = {
        name: 'Calibri',
        size: 10,
        bold: idx <= 2,
        color: { argb: idx === 0 ? 'FFB45309' : idx === 1 ? 'FF0F766E' : 'FF0F172A' },
      };
    });

    // Subject Marks Cells
    row.subjectScores.forEach((sc, sIdx) => {
      const c = xlRow.getCell(6 + sIdx);
      c.value = sc.obtained;
      c.alignment = { horizontal: 'center', vertical: 'middle' };
      c.border = BORDER_THIN;
      if (!sc.passed) {
        c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFE4E6' } };
        c.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFBE123C' } };
      } else if (sc.grade === 'A+') {
        c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFECFDF5' } };
        c.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF047857' } };
      } else {
        c.fill = zebraFill;
        c.font = { name: 'Calibri', size: 10, color: { argb: 'FF0F172A' } };
      }
    });

    // Right Summary Cells
    const rightBase = 6 + params.subjects.length;
    const summaryCols: { val: string | number; color: string; bg?: string }[] = [
      { val: `${row.overall.totalObtained}/${row.overall.totalFull}`, color: 'FF0F172A' },
      { val: `${row.overall.percentage}%`, color: 'FF0369A1' },
      {
        val: row.overall.gpa.toFixed(2),
        color: row.overall.passed ? 'FF047857' : 'FFBE123C',
        bg: row.overall.passed ? 'FFDCFCE7' : 'FFFFE4E6',
      },
      {
        val: row.overall.grade,
        color:
          row.overall.grade === 'A+'
            ? 'FF065F46'
            : row.overall.passed
              ? 'FF0F766E'
              : 'FFBE123C',
        bg:
          row.overall.grade === 'A+'
            ? 'FFD1FAE5'
            : row.overall.passed
              ? 'FFF0FDFA'
              : 'FFFFE4E6',
      },
      {
        val: row.overall.passed ? 'PASSED' : 'FAILED',
        color: row.overall.passed ? 'FF166534' : 'FFBE123C',
        bg: row.overall.passed ? 'FFDCFCE7' : 'FFFFE4E6',
      },
    ];

    summaryCols.forEach((sc, idx) => {
      const c = xlRow.getCell(rightBase + idx);
      c.value = sc.val;
      c.alignment = { horizontal: 'center', vertical: 'middle' };
      c.border = BORDER_THIN;
      c.fill = sc.bg
        ? { type: 'pattern', pattern: 'solid', fgColor: { argb: sc.bg } }
        : zebraFill;
      c.font = { name: 'Calibri', size: 10, bold: true, color: { argb: sc.color } };
    });
  });

  // Footer: Subject Average Row
  if (totalStudents > 0) {
    const avgIdx = 7 + totalStudents;
    const avgRow = ws.getRow(avgIdx);
    avgRow.height = 24;
    ws.mergeCells(avgIdx, 1, avgIdx, 5);
    const lbl = avgRow.getCell(1);
    lbl.value = `CLASS / GROUP AVERAGE (${totalStudents} Students)`;
    lbl.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF064E3B' } };
    lbl.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD1FAE5' } };
    lbl.alignment = { horizontal: 'left', vertical: 'middle', indent: 1 };
    lbl.border = BORDER_THIN;

    params.subjects.forEach((_, sIdx) => {
      const avgMark = Math.round(
        params.rows.reduce((sum, r) => sum + (r.subjectScores[sIdx]?.obtained || 0), 0) /
          totalStudents
      );
      const c = avgRow.getCell(6 + sIdx);
      c.value = avgMark;
      c.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF064E3B' } };
      c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD1FAE5' } };
      c.alignment = { horizontal: 'center', vertical: 'middle' };
      c.border = BORDER_THIN;
    });

    const rightBase = 6 + params.subjects.length;
    const avgTotal = Math.round(
      params.rows.reduce((sum, r) => sum + r.overall.totalObtained, 0) / totalStudents
    );
    const avgPct = (
      params.rows.reduce((sum, r) => sum + r.overall.percentage, 0) / totalStudents
    ).toFixed(1);

    [avgTotal, `${avgPct}%`, avgGpa, `${passRate}%`, 'AVG'].forEach((v, idx) => {
      const c = avgRow.getCell(rightBase + idx);
      c.value = v;
      c.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF064E3B' } };
      c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD1FAE5' } };
      c.alignment = { horizontal: 'center', vertical: 'middle' };
      c.border = BORDER_THIN;
    });
  }

  // Column widths
  ws.getColumn(1).width = 8;
  ws.getColumn(2).width = 10;
  ws.getColumn(3).width = 30;
  ws.getColumn(4).width = 16;
  ws.getColumn(5).width = 16;
  params.subjects.forEach((_, idx) => {
    ws.getColumn(6 + idx).width = 13;
  });
  const rb = 6 + params.subjects.length;
  ws.getColumn(rb).width = 12;
  ws.getColumn(rb + 1).width = 9;
  ws.getColumn(rb + 2).width = 11;
  ws.getColumn(rb + 3).width = 9;
  ws.getColumn(rb + 4).width = 11;

  // =========================================================================
  // SHEET 2: SUBJECT-WISE PERFORMANCE ANALYTICS
  // =========================================================================
  const wsSub = wb.addWorksheet('Subject Analytics', {
    views: [{ state: 'frozen', ySplit: 4 }],
  });

  wsSub.mergeCells(1, 1, 1, 9);
  const sTitle = wsSub.getCell(1, 1);
  sTitle.value = `${schoolName.toUpperCase()} — SUBJECT-WISE PERFORMANCE ANALYTICS (${params.examName})`;
  sTitle.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF042F2E' } };
  sTitle.font = { name: 'Calibri', size: 13, bold: true, color: { argb: 'FFFFFFFF' } };
  sTitle.alignment = { horizontal: 'left', vertical: 'middle', indent: 1 };
  wsSub.getRow(1).height = 26;

  wsSub.mergeCells(2, 1, 2, 9);
  const sSub = wsSub.getCell(2, 1);
  sSub.value = `Session ${params.currentSession} • Filter: ${params.filterSummary} • ${totalStudents} Students`;
  sSub.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F766E' } };
  sSub.font = { name: 'Calibri', size: 10, italic: true, color: { argb: 'FFCCFBF1' } };
  sSub.alignment = { horizontal: 'left', vertical: 'middle', indent: 1 };
  wsSub.getRow(2).height = 19;

  const subHead = wsSub.getRow(4);
  subHead.height = 24;
  [
    'Subject',
    'Code',
    'Full Marks',
    'Pass Marks',
    'Highest',
    'Lowest',
    'Average',
    'Passed / Failed',
    'Pass Rate %',
  ].forEach((h, idx) => {
    const c = subHead.getCell(idx + 1);
    c.value = h;
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF064E3B' } };
    c.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
    c.alignment = { horizontal: idx === 0 ? 'left' : 'center', vertical: 'middle' };
    c.border = BORDER_THIN;
  });

  params.subjects.forEach((sub, sIdx) => {
    const scores = params.rows.map((r) => r.subjectScores[sIdx]).filter(Boolean);
    const nums = scores.map((s) => s.obtained);
    const highest = nums.length > 0 ? Math.max(...nums) : 0;
    const lowest = nums.length > 0 ? Math.min(...nums) : 0;
    const avg = nums.length > 0 ? (nums.reduce((a, b) => a + b, 0) / nums.length).toFixed(1) : '0.0';
    const passed = scores.filter((s) => s.passed).length;
    const failed = scores.length - passed;
    const pRate = scores.length > 0 ? Math.round((passed / scores.length) * 100) : 0;

    const r = wsSub.getRow(5 + sIdx);
    r.height = 21;
    [
      sub.name,
      sub.code,
      sub.fullMarks,
      sub.passMarks,
      highest,
      lowest,
      avg,
      `${passed} / ${failed}`,
      `${pRate}%`,
    ].forEach((v, cIdx) => {
      const c = r.getCell(cIdx + 1);
      c.value = v;
      c.alignment = { horizontal: cIdx === 0 ? 'left' : 'center', vertical: 'middle' };
      c.border = BORDER_THIN;
      c.font = {
        name: 'Calibri',
        size: 10,
        bold: cIdx === 0 || cIdx === 8,
        color: {
          argb:
            cIdx === 8
              ? pRate >= 80
                ? 'FF166534'
                : pRate >= 60
                  ? 'FFB45309'
                  : 'FFBE123C'
              : 'FF0F172A',
        },
      };
    });
  });

  [24, 12, 11, 11, 10, 10, 10, 16, 13].forEach((w, idx) => {
    wsSub.getColumn(idx + 1).width = w;
  });

  // Trigger Download
  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const slug = `${params.examName}-${params.filterSummary}`
    .replace(/[^a-z0-9]+/gi, '-')
    .replace(/^-|-$/g, '')
    .toLowerCase();
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${schoolName.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}-marks-${slug || 'sheet'}.xlsx`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
