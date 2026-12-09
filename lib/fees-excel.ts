'use client';

import type ExcelJS from 'exceljs';
import { FeeTransaction, SchoolSettings, Student } from '@/types';

export interface FeePaymentExcelEntry {
  student: Student;
  tx: FeeTransaction;
}

export interface ExportFeePaymentsExcelParams {
  schoolSettings: SchoolSettings;
  currentSession: string;
  filterSummary: string;
  entries: FeePaymentExcelEntry[];
}

const BORDER_THIN: Partial<ExcelJS.Borders> = {
  top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
  left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
  bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
  right: { style: 'thin', color: { argb: 'FFCBD5E1' } },
};

function getChannelFill(mode: string): { bg: string; fg: string } {
  if (mode === 'bKash' || mode.includes('bKash')) return { bg: 'FFFCE7F3', fg: 'FFBE185D' };
  if (mode === 'Nagad') return { bg: 'FFFFEDD5', fg: 'FFC2410C' };
  if (mode === 'Bank') return { bg: 'FFE0F2FE', fg: 'FF0369A1' };
  if (mode === 'SSLCommerz' || mode === 'Online') return { bg: 'FFEDE9FE', fg: 'FF6D28D9' };
  if (mode === 'Rocket') return { bg: 'FFFAE8FF', fg: 'FF86198F' };
  return { bg: 'FFDCFCE7', fg: 'FF166534' };
}

export async function exportFeePaymentsExcel(params: ExportFeePaymentsExcelParams): Promise<void> {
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

  const totalCollected = params.entries.reduce((sum, e) => sum + (e.tx.paid || 0), 0);
  const cashTotal = params.entries
    .filter((e) => e.tx.mode === 'Cash')
    .reduce((sum, e) => sum + (e.tx.paid || 0), 0);
  const digitalTotal = Math.max(0, totalCollected - cashTotal);
  const waiverTotal = params.entries.reduce((sum, e) => sum + (e.tx.discount || 0), 0);
  const fineTotal = params.entries.reduce((sum, e) => sum + (e.tx.lateFine || 0), 0);

  wb.creator = `${schoolName} — Aurora Pathshala OS`;
  wb.created = new Date();

  // =========================================================================
  // SHEET 1: FEE PAYMENTS LEDGER
  // =========================================================================
  const ws = wb.addWorksheet('Fee Payments Ledger', {
    views: [{ state: 'frozen', ySplit: 6 }],
    pageSetup: { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 },
  });

  const headers = [
    'SL',
    'Receipt No',
    'Date',
    'Admission ID',
    'Student Name',
    'Class & Sec',
    'Medium',
    'Fee Head',
    'Month / Term',
    'Channel',
    'Trx / Ref ID',
    'Waiver (৳)',
    'Fine (৳)',
    'Paid (BDT)',
    'Collected By',
    'Status',
  ];
  const totalCols = headers.length;

  // Row 1: Royal Emerald Header Banner
  ws.mergeCells(1, 1, 1, totalCols);
  const r1 = ws.getCell(1, 1);
  r1.value = `${schoolName.toUpperCase()} — INSTITUTIONAL FEE PAYMENTS LEDGER`;
  r1.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF042F2E' } };
  r1.font = { name: 'Calibri', size: 15, bold: true, color: { argb: 'FFFFFFFF' } };
  r1.alignment = { horizontal: 'left', vertical: 'middle', indent: 1 };
  ws.getRow(1).height = 30;

  // Row 2: Metadata
  ws.mergeCells(2, 1, 2, totalCols);
  const r2 = ws.getCell(2, 1);
  r2.value = `${schoolAddress} • EIIN: ${schoolEiin} • Session ${params.currentSession} • Filters: ${params.filterSummary} • Printed: ${generatedLabel}`;
  r2.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F766E' } };
  r2.font = { name: 'Calibri', size: 10, italic: true, color: { argb: 'FFCCFBF1' } };
  r2.alignment = { horizontal: 'left', vertical: 'middle', indent: 1 };
  ws.getRow(2).height = 20;

  // Row 3: KPI Summary Bar
  ws.mergeCells(3, 1, 3, totalCols);
  const r3 = ws.getCell(3, 1);
  r3.value = `SUMMARY: Receipts: ${params.entries.length}   |   Total Collected: ৳${totalCollected.toLocaleString()}   |   Cash: ৳${cashTotal.toLocaleString()}   |   Digital / MFS / Bank: ৳${digitalTotal.toLocaleString()}   |   Waivers: ৳${waiverTotal.toLocaleString()}   |   Late Fines: ৳${fineTotal.toLocaleString()}`;
  r3.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFECFDF5' } };
  r3.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF065F46' } };
  r3.alignment = { horizontal: 'left', vertical: 'middle', indent: 1 };
  r3.border = BORDER_THIN;
  ws.getRow(3).height = 22;

  ws.getRow(4).height = 6;
  ws.getRow(5).height = 6;

  // Row 6: Table Header
  const hRow = ws.getRow(6);
  hRow.height = 26;
  headers.forEach((h, idx) => {
    const c = hRow.getCell(idx + 1);
    c.value = h;
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF064E3B' } };
    c.font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: 'FFFFFFFF' } };
    c.alignment = {
      horizontal: idx === 4 || idx === 7 ? 'left' : idx >= 11 && idx <= 13 ? 'right' : 'center',
      vertical: 'middle',
    };
    c.border = BORDER_THIN;
  });

  // Rows
  params.entries.forEach(({ student, tx }, idx) => {
    const row = ws.getRow(7 + idx);
    row.height = 21;
    const zebraFill: ExcelJS.Fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: idx % 2 === 1 ? 'FFF8FAFC' : 'FFFFFFFF' },
    };

    const vals = [
      idx + 1,
      tx.receiptNo,
      tx.date,
      student.admissionNo,
      student.name,
      `Class ${student.class} (${student.section})`,
      student.medium || 'Bangla Medium',
      tx.feeType,
      tx.month || '—',
      tx.mode,
      tx.referenceNo || '—',
      tx.discount || 0,
      tx.lateFine || 0,
      tx.paid || 0,
      tx.collectedBy || 'Accounts Desk',
      tx.status || 'Paid',
    ];

    vals.forEach((val, cIdx) => {
      const c = row.getCell(cIdx + 1);
      c.value = val;
      c.border = BORDER_THIN;
      c.fill = zebraFill;
      c.alignment = {
        horizontal: cIdx === 4 || cIdx === 7 ? 'left' : cIdx >= 11 && cIdx <= 13 ? 'right' : 'center',
        vertical: 'middle',
      };
      c.font = {
        name: 'Calibri',
        size: 10,
        bold: cIdx === 1 || cIdx === 4 || cIdx === 13,
        color: {
          argb:
            cIdx === 1
              ? 'FF0F766E'
              : cIdx === 13
                ? 'FF047857'
                : cIdx === 11 && Number(val) > 0
                  ? 'FF0369A1'
                  : cIdx === 12 && Number(val) > 0
                    ? 'FFBE123C'
                    : 'FF0F172A',
        },
      };

      if (cIdx >= 11 && cIdx <= 13) {
        c.numFmt = '"৳"#,##0';
      }
      if (cIdx === 9) {
        const ch = getChannelFill(String(val));
        c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: ch.bg } };
        c.font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: ch.fg } };
      }
      if (cIdx === 15) {
        c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFDCFCE7' } };
        c.font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: 'FF166534' } };
      }
    });
  });

  // Grand Total Row
  const fIdx = 7 + params.entries.length;
  const fRow = ws.getRow(fIdx);
  fRow.height = 24;
  ws.mergeCells(fIdx, 1, fIdx, 11);
  const fLbl = fRow.getCell(1);
  fLbl.value = `GRAND TOTAL (${params.entries.length} Verified Receipts)`;
  fLbl.font = { name: 'Calibri', size: 10.5, bold: true, color: { argb: 'FF064E3B' } };
  fLbl.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD1FAE5' } };
  fLbl.alignment = { horizontal: 'left', vertical: 'middle', indent: 1 };
  fLbl.border = BORDER_THIN;

  const totals = [waiverTotal, fineTotal, totalCollected];
  totals.forEach((v, idx) => {
    const c = fRow.getCell(12 + idx);
    c.value = v;
    c.numFmt = '"৳"#,##0';
    c.font = { name: 'Calibri', size: 10.5, bold: true, color: { argb: 'FF064E3B' } };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD1FAE5' } };
    c.alignment = { horizontal: 'right', vertical: 'middle' };
    c.border = BORDER_THIN;
  });
  ws.mergeCells(fIdx, 15, fIdx, 16);
  const fRight = fRow.getCell(15);
  fRight.value = 'AUDITED';
  fRight.font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: 'FF064E3B' } };
  fRight.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD1FAE5' } };
  fRight.alignment = { horizontal: 'center', vertical: 'middle' };
  fRight.border = BORDER_THIN;

  [6, 17, 12, 13, 24, 15, 16, 22, 13, 13, 16, 11, 10, 14, 18, 11].forEach((w, idx) => {
    ws.getColumn(idx + 1).width = w;
  });

  // =========================================================================
  // SHEET 2: CHANNEL & CLASS COLLECTION SUMMARY
  // =========================================================================
  const wsSum = wb.addWorksheet('Channel & Class Summary');
  wsSum.mergeCells(1, 1, 1, 5);
  const s1 = wsSum.getCell(1, 1);
  s1.value = `${schoolName.toUpperCase()} — COLLECTION SUMMARY BY CHANNEL & CLASS`;
  s1.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF042F2E' } };
  s1.font = { name: 'Calibri', size: 13, bold: true, color: { argb: 'FFFFFFFF' } };
  s1.alignment = { horizontal: 'left', vertical: 'middle', indent: 1 };
  wsSum.getRow(1).height = 26;

  // Channel table
  const chHead = wsSum.getRow(3);
  chHead.height = 23;
  ['Payment Channel', 'Receipts Count', 'Total Collected (BDT)', 'Share %', 'Status'].forEach(
    (h, idx) => {
      const c = chHead.getCell(idx + 1);
      c.value = h;
      c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF064E3B' } };
      c.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
      c.alignment = { horizontal: idx === 0 ? 'left' : 'center', vertical: 'middle' };
      c.border = BORDER_THIN;
    }
  );

  const byChannel = new Map<string, { count: number; amount: number }>();
  params.entries.forEach(({ tx }) => {
    const k = tx.mode || 'Cash';
    const cur = byChannel.get(k) || { count: 0, amount: 0 };
    cur.count += 1;
    cur.amount += tx.paid || 0;
    byChannel.set(k, cur);
  });

  let curRow = 4;
  Array.from(byChannel.entries()).forEach(([mode, stats]) => {
    const r = wsSum.getRow(curRow);
    r.height = 20;
    const pct = totalCollected > 0 ? `${Math.round((stats.amount / totalCollected) * 100)}%` : '0%';
    [mode, stats.count, stats.amount, pct, 'Verified'].forEach((v, idx) => {
      const c = r.getCell(idx + 1);
      c.value = v;
      c.border = BORDER_THIN;
      c.alignment = { horizontal: idx === 0 ? 'left' : idx === 2 ? 'right' : 'center', vertical: 'middle' };
      c.font = { name: 'Calibri', size: 10, bold: idx === 0 || idx === 2, color: { argb: 'FF0F172A' } };
      if (idx === 2) c.numFmt = '"৳"#,##0';
    });
    curRow += 1;
  });

  // Class Breakdown below
  curRow += 2;
  const clsHead = wsSum.getRow(curRow);
  clsHead.height = 23;
  ['Class', 'Receipts Count', 'Total Collected (BDT)', 'Share %', 'Session'].forEach((h, idx) => {
    const c = clsHead.getCell(idx + 1);
    c.value = h;
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F766E' } };
    c.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
    c.alignment = { horizontal: idx === 0 ? 'left' : 'center', vertical: 'middle' };
    c.border = BORDER_THIN;
  });
  curRow += 1;

  const byClass = new Map<string, { count: number; amount: number }>();
  params.entries.forEach(({ student, tx }) => {
    const k = `Class ${student.class}`;
    const cur = byClass.get(k) || { count: 0, amount: 0 };
    cur.count += 1;
    cur.amount += tx.paid || 0;
    byClass.set(k, cur);
  });

  Array.from(byClass.entries()).forEach(([cls, stats]) => {
    const r = wsSum.getRow(curRow);
    r.height = 20;
    const pct = totalCollected > 0 ? `${Math.round((stats.amount / totalCollected) * 100)}%` : '0%';
    [cls, stats.count, stats.amount, pct, params.currentSession].forEach((v, idx) => {
      const c = r.getCell(idx + 1);
      c.value = v;
      c.border = BORDER_THIN;
      c.alignment = { horizontal: idx === 0 ? 'left' : idx === 2 ? 'right' : 'center', vertical: 'middle' };
      c.font = { name: 'Calibri', size: 10, bold: idx === 0 || idx === 2, color: { argb: 'FF0F172A' } };
      if (idx === 2) c.numFmt = '"৳"#,##0';
    });
    curRow += 1;
  });

  [24, 16, 22, 12, 16].forEach((w, idx) => {
    wsSum.getColumn(idx + 1).width = w;
  });

  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const dateTag = new Date().toISOString().split('T')[0];
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${schoolName.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}-fee-payments-${dateTag}.xlsx`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
