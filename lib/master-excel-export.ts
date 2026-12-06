'use client';

import type ExcelJS from 'exceljs';
import { NoticeItem, SchoolSettings, StaffMember, Student } from '@/types';
import { AdminConfigBundle } from '@/components/settings/admin-store';
import { loadFeesState } from '@/components/fees/fees-store';
import { loadAcademicsBundle } from '@/components/academics/academics-store';
import { loadCategoryBudgets, loadFinanceTransactions } from '@/components/finance/finance-store';
import { loadPayrollLedger, loadStaffList } from '@/components/staff/staff-store';
import { loadStudentsMeta } from '@/components/students/students-store';

export interface MasterExcelParams {
  schoolCode: string;
  schoolName: string;
  currentSession: string;
  sessions: string[];
  schoolSettings: SchoolSettings;
  adminConfig: AdminConfigBundle;
  students: Student[];
  notices: NoticeItem[];
}

interface SheetTheme {
  tabColor: string;
  bannerBg: string;
  accentBar: string;
  headerBg: string;
  zebraBg: string;
}

const SHEET_THEMES: Record<string, SheetTheme> = {
  Summary: { tabColor: '063D3A', bannerBg: '063D3A', accentBar: 'F59E0B', headerBg: '065F56', zebraBg: 'F0FDF9' },
  Students: { tabColor: '0284C7', bannerBg: '06233B', accentBar: '38BDF8', headerBg: '0284C7', zebraBg: 'F0F7FF' },
  Enquiries: { tabColor: '2563EB', bannerBg: '0B1F44', accentBar: '60A5FA', headerBg: '2563EB', zebraBg: 'EFF6FF' },
  'Fee Receipts': { tabColor: '059669', bannerBg: '052E2B', accentBar: '10B981', headerBg: '059669', zebraBg: 'ECFDF5' },
  'Fee Reversals': { tabColor: 'E11D48', bannerBg: '3B0A1A', accentBar: 'FB7185', headerBg: 'BE123C', zebraBg: 'FFF1F2' },
  'Fee Structure': { tabColor: '0D9488', bannerBg: '042F2E', accentBar: '2DD4BF', headerBg: '0F766E', zebraBg: 'F0FDFA' },
  Attendance: { tabColor: '0891B2', bannerBg: '082F49', accentBar: '22D3EE', headerBg: '0E7490', zebraBg: 'ECFEFF' },
  'Exams Schedule': { tabColor: '4F46E5', bannerBg: '1E1B4B', accentBar: '818CF8', headerBg: '4338CA', zebraBg: 'EEF2FF' },
  'Marks Ledger': { tabColor: '7C3AED', bannerBg: '2E1065', accentBar: 'A78BFA', headerBg: '6D28D9', zebraBg: 'F5F3FF' },
  Subjects: { tabColor: '0369A1', bannerBg: '082F49', accentBar: '38BDF8', headerBg: '0369A1', zebraBg: 'F0F9FF' },
  'Staff Directory': { tabColor: '9333EA', bannerBg: '3B0764', accentBar: 'C084FC', headerBg: '7E22CE', zebraBg: 'FAF5FF' },
  'Payroll Ledger': { tabColor: '10B981', bannerBg: '064E3B', accentBar: '34D399', headerBg: '047857', zebraBg: 'ECFDF5' },
  'Finance Cashbook': { tabColor: 'D97706', bannerBg: '451A03', accentBar: 'FBBF24', headerBg: 'B45309', zebraBg: 'FFFBEB' },
  Budgets: { tabColor: 'EA580C', bannerBg: '431407', accentBar: 'FB923C', headerBg: 'C2410C', zebraBg: 'FFF7ED' },
  'Notice Board': { tabColor: '2563EB', bannerBg: '172554', accentBar: '60A5FA', headerBg: '1D4ED8', zebraBg: 'EFF6FF' },
  'Audit Logs': { tabColor: '475569', bannerBg: '0F172A', accentBar: '94A3B8', headerBg: '334155', zebraBg: 'F8FAFC' },
};

const HAIRLINE_BORDER: Partial<ExcelJS.Borders> = {
  top: { style: 'thin', color: { argb: 'CBD8EE' } },
  bottom: { style: 'thin', color: { argb: 'CBD8EE' } },
  left: { style: 'thin', color: { argb: 'CBD8EE' } },
  right: { style: 'thin', color: { argb: 'CBD8EE' } },
};

const EMU_PER_PX = 9525;
const SUMMARY_COL_WIDTH_CHARS = 22;
const SUMMARY_COL_PX = Math.floor(SUMMARY_COL_WIDTH_CHARS * 7 + 5); // 159px at 96 DPI

/** Exact user-approved Royal Emerald & Gold Summary header specification */
const EXCEL_HEADER_SPEC = {
  showAuroraLogo: false,
  showSchoolLogo: true,
  logoPosition: 'top-center' as const,
  logoShape: 'rounded' as const,
  logoSizePx: 90,
  logoGapPx: 7,
  logoOffsetXPx: 0,
  ringWidthPx: 4,
  ringColor: '#F59E0B',
  nameSizePt: 21,
  subSizePt: 9,
  nameColor: 'FFFFFF',
  subColor: 'FCD34D',
  metaColor: 'D1E7E5',
  showSubtitle: true,
  showMeta: true,
  bannerBg: '063D3A',
  accentColor: 'F59E0B',
  accentHeightPx: 6,
  padTopPx: 22,
  padBottomPx: 20,
};

function traceRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

/**
 * Loads the school logo (local path, Supabase HTTPS CDN, or Data URL including WebP),
 * center-crops it into a 3x Retina rounded-square frame with a 4px gold border ring (#F59E0B),
 * and returns an Excel-ready PNG Base64 payload.
 */
async function loadStyledSchoolLogoPng(
  src?: string | null,
  displaySizePx = EXCEL_HEADER_SPEC.logoSizePx,
  ringWidthPx = EXCEL_HEADER_SPEC.ringWidthPx,
  ringColor = EXCEL_HEADER_SPEC.ringColor
): Promise<{ base64: string; size: number } | null> {
  if (!src || typeof window === 'undefined') return null;

  try {
    const img = await new Promise<HTMLImageElement | null>((resolve) => {
      const el = new Image();
      el.crossOrigin = 'anonymous';
      el.onload = () => resolve(el);
      el.onerror = () => resolve(null);
      el.src = src;
    });

    if (!img || !img.naturalWidth || !img.naturalHeight) return null;

    // 3x Retina canvas for razor-sharp rendering in Excel & Google Sheets
    const scale = 3;
    const canvasSize = displaySizePx * scale;
    const ring = ringWidthPx * scale;
    const cornerRadius = Math.round(canvasSize * 0.18);

    const canvas = document.createElement('canvas');
    canvas.width = canvasSize;
    canvas.height = canvasSize;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    const innerX = ring;
    const innerY = ring;
    const innerSize = canvasSize - ring * 2;
    const innerRadius = Math.max(4, cornerRadius - ring * 0.65);

    // Rounded-square clip with cover crop (centered square from source image)
    ctx.save();
    traceRoundedRect(ctx, innerX, innerY, innerSize, innerSize, innerRadius);
    ctx.clip();

    // Subtle dark-teal backing in case logo has transparent corners
    ctx.fillStyle = `#${EXCEL_HEADER_SPEC.bannerBg}`;
    ctx.fillRect(innerX, innerY, innerSize, innerSize);

    const minSide = Math.min(img.naturalWidth, img.naturalHeight);
    const sx = (img.naturalWidth - minSide) / 2;
    const sy = (img.naturalHeight - minSide) / 2;
    ctx.drawImage(img, sx, sy, minSide, minSide, innerX, innerY, innerSize, innerSize);
    ctx.restore();

    // Crisp 4px (scaled) Gold Rounded-Square Ring
    if (ring > 0) {
      traceRoundedRect(
        ctx,
        ring / 2,
        ring / 2,
        canvasSize - ring,
        canvasSize - ring,
        cornerRadius - ring / 2
      );
      ctx.strokeStyle = ringColor;
      ctx.lineWidth = ring;
      ctx.stroke();
    }

    const dataUrl = canvas.toDataURL('image/png');
    const base64 = dataUrl.split(',')[1];
    if (!base64) return null;
    return { base64, size: displaySizePx };
  } catch {
    return null;
  }
}

function applySmartStatusStyle(cell: ExcelJS.Cell, header: string, rawVal: unknown) {
  const str = String(rawVal ?? '').trim();
  const upper = str.toUpperCase();
  const hLower = header.toLowerCase();

  // Positive / Healthy green badge
  if (
    ['ACTIVE', 'PAID', 'PRESENT', 'APPROVED', 'INCOME', 'YES', 'SUCCESS', 'ADMITTED'].includes(upper)
  ) {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'DCFCE7' } };
    cell.font = { name: 'Segoe UI', size: 10, bold: true, color: { argb: '047857' } };
    cell.alignment = { horizontal: 'center', vertical: 'middle' };
    return;
  }

  // Danger / Due / Alert rose badge
  if (
    ['ABSENT', 'REJECTED', 'REVERSED', 'EXPENSE', 'CRITICAL', 'RESIGNED', 'SUSPENDED'].includes(upper) ||
    (hLower.includes('due') && typeof rawVal === 'number' && rawVal > 0)
  ) {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE4E6' } };
    cell.font = { name: 'Segoe UI', size: 10, bold: true, color: { argb: 'BE123C' } };
    if (typeof rawVal !== 'number') {
      cell.alignment = { horizontal: 'center', vertical: 'middle' };
    }
    return;
  }

  // Warning / Pending amber badge
  if (
    ['PENDING', 'LATE', 'ON LEAVE', 'PARTIAL', 'WARNING', 'FOLLOW-UP', 'INTERVIEW', 'EXCUSED'].includes(
      upper
    )
  ) {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FEF3C7' } };
    cell.font = { name: 'Segoe UI', size: 10, bold: true, color: { argb: 'B45309' } };
    cell.alignment = { horizontal: 'center', vertical: 'middle' };
  }
}

function styleDataWorksheet(params: {
  wb: ExcelJS.Workbook;
  name: string;
  subtitle: string;
  schoolName: string;
  currentSession: string;
  rows: Record<string, unknown>[];
  emptyHeaders: string[];
  sumColumns?: string[];
  schoolImageId: number | null;
}) {
  const theme = SHEET_THEMES[params.name] || SHEET_THEMES.Summary;
  const ws = params.wb.addWorksheet(params.name, {
    properties: { tabColor: { argb: theme.tabColor } },
    views: [{ state: 'frozen', ySplit: 4, showGridLines: true }],
  });

  const headers = params.rows.length > 0 ? Object.keys(params.rows[0]) : params.emptyHeaders;
  const colCount = Math.max(headers.length, 4);

  // Row 1-2: Dark Futuristic Centered Title Banner (with Circular School Logo on left, zero Aurora logo)
  ws.mergeCells(1, 1, 2, colCount);
  const bannerCell = ws.getCell(1, 1);
  bannerCell.value = {
    richText: [
      {
        text: `${params.schoolName}  •  ${params.name.toUpperCase()}\n`,
        font: { name: 'Segoe UI', size: 14, bold: true, color: { argb: 'FFFFFF' } },
      },
      {
        text: `${params.subtitle}  |  Session ${params.currentSession}`,
        font: { name: 'Segoe UI', size: 9.5, color: { argb: '7DD3FC' } },
      },
    ],
  };
  bannerCell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
  bannerCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: theme.bannerBg } };
  ws.getRow(1).height = 25;
  ws.getRow(2).height = 23;

  // Crisp rounded-square gold-framed School Logo neatly positioned on top-left (exact EMU offset)
  if (params.schoolImageId !== null) {
    ws.addImage(params.schoolImageId, {
      tl: {
        nativeCol: 0,
        nativeColOff: 12 * EMU_PER_PX,
        nativeRow: 0,
        nativeRowOff: 10 * EMU_PER_PX,
      } as unknown as ExcelJS.Anchor,
      ext: { width: 42, height: 42 },
      editAs: 'oneCell',
    });
  }

  // Row 3: Thin Neon Accent Hairline Strip
  ws.mergeCells(3, 1, 3, colCount);
  const accentCell = ws.getCell(3, 1);
  accentCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: theme.accentBar } };
  ws.getRow(3).height = 4;

  // Row 4: Vibrant Colored Table Header
  const headerRow = ws.getRow(4);
  headerRow.height = 28;
  headers.forEach((h, idx) => {
    const c = headerRow.getCell(idx + 1);
    c.value = h;
    c.font = { name: 'Segoe UI', size: 10, bold: true, color: { argb: 'FFFFFF' } };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: theme.headerBg } };
    c.alignment = {
      vertical: 'middle',
      horizontal: h.includes('(BDT)') ? 'right' : 'left',
      wrapText: true,
    };
    c.border = {
      top: { style: 'thin', color: { argb: theme.bannerBg } },
      bottom: { style: 'medium', color: { argb: theme.accentBar } },
      left: { style: 'thin', color: { argb: 'FFFFFF' } },
      right: { style: 'thin', color: { argb: 'FFFFFF' } },
    };
  });

  // Auto-filter on header row
  ws.autoFilter = {
    from: { row: 4, column: 1 },
    to: { row: 4, column: headers.length },
  };

  // Rows 5+: Data rows with Zebra Striping, Currency Format & Smart Conditional Badges
  const colMaxLens = headers.map((h) => h.length + 3);
  const sums: Record<string, number> = {};
  (params.sumColumns || []).forEach((col) => {
    sums[col] = 0;
  });

  if (params.rows.length === 0) {
    const emptyRow = ws.getRow(5);
    emptyRow.height = 24;
    ws.mergeCells(5, 1, 5, headers.length);
    const ec = emptyRow.getCell(1);
    ec.value = 'No records recorded in this module yet.';
    ec.font = { name: 'Segoe UI', size: 10, italic: true, color: { argb: '64748B' } };
    ec.alignment = { horizontal: 'center', vertical: 'middle' };
    ec.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'F8FAFC' } };
  } else {
    params.rows.forEach((rowObj, rIdx) => {
      const excelRow = ws.getRow(5 + rIdx);
      excelRow.height = 22;
      const isZebra = rIdx % 2 === 1;

      headers.forEach((h, cIdx) => {
        const val = rowObj[h];
        const cell = excelRow.getCell(cIdx + 1);
        cell.value = (val ?? '') as ExcelJS.CellValue;
        cell.font = { name: 'Segoe UI', size: 10, color: { argb: '0F172A' } };
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: isZebra ? theme.zebraBg : 'FFFFFF' },
        };
        cell.border = HAIRLINE_BORDER;
        cell.alignment = {
          vertical: 'middle',
          horizontal: typeof val === 'number' ? 'right' : 'left',
        };

        if (h.includes('(BDT)') && typeof val === 'number') {
          cell.numFmt = '"৳"#,##0';
          cell.font = { name: 'Consolas', size: 10, bold: true, color: { argb: '0F172A' } };
        }

        if (params.sumColumns?.includes(h) && typeof val === 'number') {
          sums[h] += val;
        }

        applySmartStatusStyle(cell, h, val);

        const strLen = val === null || val === undefined ? 0 : String(val).length;
        if (strLen + 3 > colMaxLens[cIdx]) {
          colMaxLens[cIdx] = strLen + 3;
        }
      });
    });

    // Optional Grand Total Footer Row
    if (params.sumColumns && params.sumColumns.length > 0) {
      const totalRow = ws.getRow(5 + params.rows.length);
      totalRow.height = 26;
      headers.forEach((h, cIdx) => {
        const cell = totalRow.getCell(cIdx + 1);
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: '0F172A' } };
        cell.border = {
          top: { style: 'medium', color: { argb: theme.accentBar } },
          bottom: { style: 'medium', color: { argb: '0F172A' } },
        };
        if (cIdx === 0) {
          cell.value = `TOTAL (${params.rows.length} RECORDS)`;
          cell.font = { name: 'Segoe UI', size: 10, bold: true, color: { argb: 'FFFFFF' } };
          cell.alignment = { vertical: 'middle', horizontal: 'left' };
        } else if (params.sumColumns?.includes(h)) {
          cell.value = sums[h];
          cell.numFmt = '"৳"#,##0';
          cell.font = { name: 'Consolas', size: 10.5, bold: true, color: { argb: '5EEAD4' } };
          cell.alignment = { vertical: 'middle', horizontal: 'right' };
        }
      });
    }
  }

  // Smart column widths
  headers.forEach((_, idx) => {
    ws.getColumn(idx + 1).width = Math.min(46, Math.max(13, colMaxLens[idx]));
  });
}

async function buildStyledMasterWorkbook(params: MasterExcelParams) {
  const ExcelJSModule = await import('exceljs');
  const Excel = ExcelJSModule.default || ExcelJSModule;
  const wb = new Excel.Workbook();
  wb.creator = 'Aurora Pathshala OS';
  wb.created = new Date();
  wb.modified = new Date();
  wb.title = `${params.schoolName} — Master Institutional Workbook`;

  // Load 3x Retina rounded-square gold-framed School Logo only (no Aurora Pathshala logo)
  const schoolLogoPng = EXCEL_HEADER_SPEC.showSchoolLogo
    ? await loadStyledSchoolLogoPng(
        params.schoolSettings.schoolLogoUrl,
        EXCEL_HEADER_SPEC.logoSizePx,
        EXCEL_HEADER_SPEC.ringWidthPx,
        EXCEL_HEADER_SPEC.ringColor
      )
    : null;
  const schoolImageId = schoolLogoPng
    ? wb.addImage({ base64: schoolLogoPng.base64, extension: 'png' })
    : null;

  // Load all Sidebar module stores
  const fees = loadFeesState();
  const academics = loadAcademicsBundle();
  const financeTx = loadFinanceTransactions();
  const budgets = loadCategoryBudgets();
  const staffList: StaffMember[] = loadStaffList();
  const payrollLedger = loadPayrollLedger();
  const studentsMeta = loadStudentsMeta();

  const studentById = new Map<string, Student>();
  params.students.forEach((s) => studentById.set(s.id, s));

  const staffById = new Map<string, StaffMember>();
  staffList.forEach((st) => staffById.set(st.id, st));

  const examById = new Map<string, string>();
  academics.exams.forEach((ex) => examById.set(ex.id, ex.name));

  const subjectById = new Map<string, string>();
  academics.subjects.forEach((sub) => subjectById.set(sub.id, `${sub.code} - ${sub.name}`));

  // Prepare datasets for all 15 module tabs
  const studentRows = params.students.map((s) => ({
    'Admission No': s.admissionNo,
    'Full Name': s.name,
    Class: s.class,
    Section: s.section,
    Roll: s.roll,
    Session: s.academicSession,
    Medium: s.medium || 'Bangla Medium',
    Shift: s.shift || 'Morning',
    Gender: s.gender,
    'Date of Birth': s.dateOfBirth,
    'Blood Group': s.bloodGroup || '',
    'Father Name': s.fatherName,
    'Mother Name': s.motherName,
    Guardian: s.guardianName,
    Contact: s.contact,
    Email: s.email || '',
    Address: s.address,
    Status: s.status,
    'Total Fee (BDT)': s.fees.totalFee,
    'Paid Amount (BDT)': s.fees.paidAmount,
    'Due Balance (BDT)': s.fees.balance,
  }));

  const enquiryRows = studentsMeta.enquiries.map((e) => ({
    'Enquiry ID': e.id,
    'Student Name': e.studentName,
    'Parent Name': e.parentName,
    Phone: e.phone,
    'Target Class': e.targetClass,
    Medium: e.medium,
    'Previous School': e.previousSchool || '',
    Source: e.source,
    Status: e.status,
    'Follow-Up Date': e.followUpDate,
    'Created At': e.createdAt,
    Notes: e.notes || '',
  }));

  const feeTxRows: Record<string, unknown>[] = [];
  params.students.forEach((s) => {
    (s.feeTransactions || []).forEach((tx) => {
      feeTxRows.push({
        'Receipt No': tx.receiptNo,
        Date: tx.date,
        'Admission No': s.admissionNo,
        'Student Name': s.name,
        Class: `Class ${s.class} (${s.section})`,
        'Fee Type': tx.feeType,
        Month: tx.month,
        'Billed Amount (BDT)': tx.amount,
        'Paid Amount (BDT)': tx.paid,
        'Payment Mode': tx.mode,
        'Reference / Trx ID': tx.referenceNo || '',
        Status: tx.status,
        'Collected By': tx.collectedBy || 'Accounts Desk',
      });
    });
  });

  const reversalRows = fees.reversals.map((r) => ({
    'Receipt No': r.receiptNo,
    'Student Name': r.studentName,
    'Admission No': r.admissionNo,
    Class: r.classLabel,
    'Reversed Amount (BDT)': r.amount,
    'Original Mode': r.originalMode,
    'Original Date': r.originalDate,
    Reason: r.reason,
    'Authorized By': r.authorizedBy,
    'Reversed At': r.reversedAt,
  }));

  const feeStructureRows = fees.structures.map((fs) => ({
    Class: fs.className,
    Medium: fs.medium,
    'Admission Fee (BDT)': fs.admissionFee,
    'Monthly Tuition (BDT)': fs.tuitionFee,
    'Exam Fee (BDT)': fs.examFee,
    'Lab Fee (BDT)': fs.labFee,
    'Transport Fee (BDT)': fs.transportFee,
    'ICT Fee (BDT)': fs.ictFee,
    'Late Fine / Day (BDT)': fs.lateFinePerDay,
    'Due Day': fs.dueDayOfMonth,
    'Sibling Discount (%)': fs.siblingDiscountPct,
  }));

  const attendanceRows = Object.entries(academics.attendance).map(([key, status]) => {
    const [date = '', scope = '', entityId = ''] = key.split('::');
    const person =
      scope === 'staff'
        ? staffById.get(entityId)?.name || entityId
        : studentById.get(entityId)?.name || entityId;
    const classOrDept =
      scope === 'staff'
        ? staffById.get(entityId)?.department || ''
        : studentById.get(entityId)
        ? `Class ${studentById.get(entityId)!.class} (${studentById.get(entityId)!.section})`
        : '';
    return {
      Date: date,
      Scope: scope === 'staff' ? 'Staff' : 'Student',
      'Person Name': person,
      'Class / Dept': classOrDept,
      'Entity ID': entityId,
      Status: status,
    };
  });

  const examRows = academics.examRoutines.map((slot) => ({
    Exam: examById.get(slot.examId) || slot.examId,
    'Subject Code': slot.subjectCode,
    Subject: slot.subjectName,
    Date: slot.date,
    'Time Slot': slot.timeSlot,
    Building: slot.building || '',
    Room: slot.room,
    Shift: slot.shift || '',
    'Seat Range': slot.seatRange || '',
    Invigilator: slot.invigilator || '',
    'Paper Type': slot.paperType || '',
    'Full Marks': slot.fullMarks,
  }));

  const marksRows: Record<string, unknown>[] = [];
  Object.entries(academics.marks).forEach(([compoundKey, subjectScoreMap]) => {
    const [examId = '', studentId = ''] = compoundKey.split('::');
    const st = studentById.get(studentId);
    Object.entries(subjectScoreMap || {}).forEach(([subjectId, obtained]) => {
      marksRows.push({
        Exam: examById.get(examId) || examId,
        'Admission No': st?.admissionNo || studentId,
        'Student Name': st?.name || studentId,
        Class: st ? `Class ${st.class} (${st.section})` : '',
        Subject: subjectById.get(subjectId) || subjectId,
        'Obtained Marks': obtained,
      });
    });
  });

  const subjectRows = academics.subjects.map((sub) => ({
    'Subject Code': sub.code,
    'Subject Name': sub.name,
    Type: sub.type,
    'Full Marks': sub.fullMarks,
    'Pass Marks': sub.passMarks,
    'Assigned Teacher': sub.teacher,
  }));

  const staffRows = staffList.map((st) => ({
    'Employee ID': st.employeeId,
    'Full Name': st.name,
    Designation: st.designation,
    Department: st.department,
    Medium: st.medium || '',
    Shift: st.shift || '',
    'Joining Date': st.joiningDate,
    Status: st.status,
    Phone: st.phone,
    Email: st.email,
    Qualification: st.qualification || '',
    'Blood Group': st.bloodGroup || '',
    'Payment Method': st.paymentMethod || '',
    'Account / Wallet': st.accountNumber || '',
    'Basic Salary (BDT)': st.basicSalary,
    'Allowances (BDT)': st.allowances,
    'Deductions (BDT)': st.deductions,
    'Net Salary (BDT)': st.netSalary,
  }));

  const payrollRows = Object.entries(payrollLedger).map(([key, rec]) => {
    const [month = '', staffId = ''] = key.split('::');
    const st = staffById.get(staffId);
    const baseNet = st ? st.netSalary : 0;
    const finalPayable = Math.max(0, baseNet + (rec.bonus || 0) - (rec.extraDeduction || 0));
    return {
      Month: month,
      'Employee ID': st?.employeeId || staffId,
      'Staff Name': st?.name || staffId,
      Department: st?.department || '',
      'Base Net Salary (BDT)': baseNet,
      'Bonus (BDT)': rec.bonus || 0,
      'Extra Deduction (BDT)': rec.extraDeduction || 0,
      'Net Payable (BDT)': finalPayable,
      'Payment Mode': rec.paymentMode,
      Status: rec.status,
      'Paid Date': rec.paidDate || '',
    };
  });

  const financeRows = financeTx.map((tx) => ({
    'Voucher Ref': tx.ref,
    Date: tx.date,
    Type: tx.type.toUpperCase(),
    Category: tx.category,
    Title: tx.title,
    'Payee / Source': tx.payeeOrSource,
    'Payment Mode': tx.paymentMode,
    'Amount (BDT)': tx.amount,
    Status: tx.status,
    Notes: tx.notes || '',
  }));

  const budgetRows = budgets.map((b) => ({
    Category: b.category,
    'Monthly Budget Limit (BDT)': b.monthlyLimit,
  }));

  const noticeRows = params.notices.map((n) => ({
    Date: n.date,
    Title: n.title,
    Category: n.category || 'General',
    'Target Role': n.targetRole,
    Priority: n.priority || 'Normal',
    Pinned: n.isPinned ? 'Yes' : 'No',
    Archived: n.isArchived ? 'Yes' : 'No',
    Content: n.content,
  }));

  const auditRows = params.adminConfig.auditLogs.map((log) => ({
    Timestamp: log.timestamp,
    Category: log.category,
    Severity: log.severity.toUpperCase(),
    Action: log.action,
    Detail: log.detail,
    Actor: log.actor,
    Role: log.role,
  }));

  // =========================================================================
  // SHEET 1: EXECUTIVE DASHBOARD SUMMARY (ROYAL EMERALD & GOLD HEADER SPEC)
  // =========================================================================
  const summaryWs = wb.addWorksheet('Summary', {
    properties: { tabColor: { argb: EXCEL_HEADER_SPEC.bannerBg } },
    views: [{ showGridLines: false }],
  });

  // 6 identical columns (width 22 = 159px each) so col boundary C|D (col 3) is dead-center of A..F
  summaryWs.columns = Array.from({ length: 6 }, () => ({ width: SUMMARY_COL_WIDTH_CHARS }));

  const bannerFill: ExcelJS.Fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: EXCEL_HEADER_SPEC.bannerBg },
  };
  const pxToPt = (px: number) => Math.round(px * 0.75 * 100) / 100;

  // Row 1: Top Padding (22px = 16.5pt)
  summaryWs.mergeCells('A1:F1');
  summaryWs.getCell('A1').fill = bannerFill;
  summaryWs.getRow(1).height = pxToPt(EXCEL_HEADER_SPEC.padTopPx);

  // Row 2: Centered 90x90 Rounded-Square School Logo Stage (exact 90px = 67.5pt height)
  summaryWs.mergeCells('A2:F2');
  summaryWs.getCell('A2').fill = bannerFill;
  summaryWs.getRow(2).height =
    schoolImageId !== null ? pxToPt(EXCEL_HEADER_SPEC.logoSizePx) : pxToPt(8);

  if (schoolImageId !== null) {
    // Exact horizontal center across 6 equal 159px columns:
    // Center X = 3 * 159px = 477px. Left edge = 477 - 45 + offsetX = 432px.
    // Inside Column C (nativeCol = 2, starts at 318px), offset = 114px = 1,085,850 EMUs!
    const totalCenterPx = 3 * SUMMARY_COL_PX;
    const logoLeftPx =
      totalCenterPx - EXCEL_HEADER_SPEC.logoSizePx / 2 + EXCEL_HEADER_SPEC.logoOffsetXPx;
    const nativeCol = Math.max(0, Math.floor(logoLeftPx / SUMMARY_COL_PX));
    const offsetInColPx = Math.max(0, logoLeftPx - nativeCol * SUMMARY_COL_PX);

    summaryWs.addImage(schoolImageId, {
      tl: {
        nativeCol,
        nativeColOff: Math.round(offsetInColPx * EMU_PER_PX),
        nativeRow: 1, // 0-indexed Row 2 (right below exact 22px top padding)
        nativeRowOff: 0,
      } as unknown as ExcelJS.Anchor,
      ext: {
        width: EXCEL_HEADER_SPEC.logoSizePx,
        height: EXCEL_HEADER_SPEC.logoSizePx,
      },
      editAs: 'oneCell',
    });
  }

  // Row 3: Exact Gap Between Logo & School Name (7px = 5.25pt)
  summaryWs.mergeCells('A3:F3');
  summaryWs.getCell('A3').fill = bannerFill;
  summaryWs.getRow(3).height =
    schoolImageId !== null ? pxToPt(EXCEL_HEADER_SPEC.logoGapPx) : pxToPt(4);

  // Row 4: Centered School Name (21pt Bold White)
  summaryWs.mergeCells('A4:F4');
  const nameCell = summaryWs.getCell('A4');
  nameCell.value = params.schoolName.toUpperCase();
  nameCell.font = {
    name: 'Segoe UI',
    size: EXCEL_HEADER_SPEC.nameSizePt,
    bold: true,
    color: { argb: EXCEL_HEADER_SPEC.nameColor },
  };
  nameCell.alignment = { vertical: 'middle', horizontal: 'center' };
  nameCell.fill = bannerFill;
  summaryWs.getRow(4).height = 30;

  // Row 5: Centered Gold Subtitle (9pt Bold #FCD34D)
  summaryWs.mergeCells('A5:F5');
  const subCell = summaryWs.getCell('A5');
  subCell.value = EXCEL_HEADER_SPEC.showSubtitle
    ? 'MASTER INSTITUTIONAL BACKUP WORKBOOK  •  POWERED BY AURORA PATHSHALA'
    : '';
  subCell.font = {
    name: 'Segoe UI',
    size: EXCEL_HEADER_SPEC.subSizePt,
    bold: true,
    color: { argb: EXCEL_HEADER_SPEC.subColor },
  };
  subCell.alignment = { vertical: 'middle', horizontal: 'center' };
  subCell.fill = bannerFill;
  summaryWs.getRow(5).height = EXCEL_HEADER_SPEC.showSubtitle ? 17 : 4;

  // Row 6: Centered Institutional Metadata (EIIN / Board / Session / Export Timestamp)
  summaryWs.mergeCells('A6:F6');
  const metaCell = summaryWs.getCell('A6');
  metaCell.value = EXCEL_HEADER_SPEC.showMeta
    ? `School Code: ${params.schoolCode}  |  EIIN: ${params.schoolSettings.eiin || '134521'}  |  ${
        params.schoolSettings.board || 'Dhaka Board'
      }  |  Session ${params.currentSession}  |  Exported ${new Date().toLocaleDateString()}`
    : '';
  metaCell.font = {
    name: 'Segoe UI',
    size: 8.5,
    color: { argb: EXCEL_HEADER_SPEC.metaColor },
  };
  metaCell.alignment = { vertical: 'middle', horizontal: 'center' };
  metaCell.fill = bannerFill;
  summaryWs.getRow(6).height = EXCEL_HEADER_SPEC.showMeta ? 16 : 4;

  // Row 7: Bottom Padding (20px = 15pt)
  summaryWs.mergeCells('A7:F7');
  summaryWs.getCell('A7').fill = bannerFill;
  summaryWs.getRow(7).height = pxToPt(EXCEL_HEADER_SPEC.padBottomPx);

  // Row 8: Gold Accent Strip (6px = 4.5pt, #F59E0B)
  summaryWs.mergeCells('A8:F8');
  summaryWs.getCell('A8').fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: EXCEL_HEADER_SPEC.accentColor },
  };
  summaryWs.getRow(8).height = pxToPt(EXCEL_HEADER_SPEC.accentHeightPx);

  // Row 9: Clean Spacer before KPI Cards
  summaryWs.getRow(9).height = 10;

  // Rows 10-14: 6 Vibrant Executive KPI Hero Cards (2 rows x 3 cards)
  const totalBilled = params.students.reduce((s, st) => s + st.fees.totalFee, 0);
  const totalCollected = params.students.reduce((s, st) => s + st.fees.paidAmount, 0);
  const totalDue = params.students.reduce((s, st) => s + st.fees.balance, 0);

  const kpiCards: {
    rangeLabel: string;
    rangeVal: string;
    label: string;
    value: number;
    isMoney?: boolean;
    bg: string;
    fg: string;
    border: string;
  }[] = [
    {
      rangeLabel: 'A10:B10',
      rangeVal: 'A11:B11',
      label: 'TOTAL ENROLLED STUDENTS',
      value: studentRows.length,
      bg: 'E0F2FE',
      fg: '0369A1',
      border: '7DD3FC',
    },
    {
      rangeLabel: 'C10:D10',
      rangeVal: 'C11:D11',
      label: 'TOTAL FEE COLLECTED (BDT)',
      value: totalCollected,
      isMoney: true,
      bg: 'DCFCE7',
      fg: '047857',
      border: '86EFAC',
    },
    {
      rangeLabel: 'E10:F10',
      rangeVal: 'E11:F11',
      label: 'OUTSTANDING FEE DUE (BDT)',
      value: totalDue,
      isMoney: true,
      bg: 'FFE4E6',
      fg: 'BE123C',
      border: 'FDA4AF',
    },
    {
      rangeLabel: 'A13:B13',
      rangeVal: 'A14:B14',
      label: 'FACULTY & STAFF MEMBERS',
      value: staffRows.length,
      bg: 'EDE9FE',
      fg: '6D28D9',
      border: 'C4B5FD',
    },
    {
      rangeLabel: 'C13:D13',
      rangeVal: 'C14:D14',
      label: 'TOTAL SESSION BILLED (BDT)',
      value: totalBilled,
      isMoney: true,
      bg: 'E0E7FF',
      fg: '4338CA',
      border: 'A5B4FC',
    },
    {
      rangeLabel: 'E13:F13',
      rangeVal: 'E14:F14',
      label: 'ATTENDANCE & EXAM RECORDS',
      value: attendanceRows.length + examRows.length,
      bg: 'FEF3C7',
      fg: 'B45309',
      border: 'FCD34D',
    },
  ];

  summaryWs.getRow(10).height = 20;
  summaryWs.getRow(11).height = 30;
  summaryWs.getRow(12).height = 8;
  summaryWs.getRow(13).height = 20;
  summaryWs.getRow(14).height = 30;
  summaryWs.getRow(15).height = 12;

  kpiCards.forEach((card) => {
    summaryWs.mergeCells(card.rangeLabel);
    summaryWs.mergeCells(card.rangeVal);
    const lCell = summaryWs.getCell(card.rangeLabel.split(':')[0]);
    const vCell = summaryWs.getCell(card.rangeVal.split(':')[0]);

    lCell.value = card.label;
    lCell.font = { name: 'Segoe UI', size: 9, bold: true, color: { argb: card.fg } };
    lCell.alignment = { horizontal: 'center', vertical: 'bottom' };
    lCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: card.bg } };
    lCell.border = {
      top: { style: 'medium', color: { argb: card.border } },
      left: { style: 'thin', color: { argb: card.border } },
      right: { style: 'thin', color: { argb: card.border } },
    };

    vCell.value = card.value;
    if (card.isMoney) vCell.numFmt = '"৳"#,##0';
    vCell.font = { name: 'Consolas', size: 16, bold: true, color: { argb: card.fg } };
    vCell.alignment = { horizontal: 'center', vertical: 'top' };
    vCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: card.bg } };
    vCell.border = {
      bottom: { style: 'medium', color: { argb: card.border } },
      left: { style: 'thin', color: { argb: card.border } },
      right: { style: 'thin', color: { argb: card.border } },
    };
  });

  // Row 16: Module Index Table Header
  const modHeaderRow = summaryWs.getRow(16);
  modHeaderRow.height = 26;
  const modHeaders = ['SL', 'WORKSHEET / MODULE', 'RECORDS', 'CATEGORY', 'STATUS', 'INCLUDED DATA'];
  modHeaders.forEach((mh, i) => {
    const c = modHeaderRow.getCell(i + 1);
    c.value = mh;
    c.font = { name: 'Segoe UI', size: 10, bold: true, color: { argb: 'FFFFFF' } };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: '063D3A' } };
    c.border = {
      bottom: { style: 'medium', color: { argb: 'F59E0B' } },
    };
    c.alignment = { horizontal: i === 2 ? 'center' : 'left', vertical: 'middle' };
  });

  const moduleSheetsSpec: {
    name: string;
    subtitle: string;
    category: string;
    rows: Record<string, unknown>[];
    emptyHeaders: string[];
    sumColumns?: string[];
  }[] = [
    {
      name: 'Students',
      subtitle: 'Complete Student Directory & Fee Balances',
      category: 'Students',
      rows: studentRows,
      emptyHeaders: ['Admission No', 'Full Name', 'Class'],
      sumColumns: ['Total Fee (BDT)', 'Paid Amount (BDT)', 'Due Balance (BDT)'],
    },
    {
      name: 'Enquiries',
      subtitle: 'Admission Enquiries & Lead CRM Pipeline',
      category: 'Students',
      rows: enquiryRows,
      emptyHeaders: ['Student Name', 'Parent Name', 'Phone'],
    },
    {
      name: 'Fee Receipts',
      subtitle: 'Verified Institutional Fee Payments Ledger',
      category: 'Fees',
      rows: feeTxRows,
      emptyHeaders: ['Receipt No', 'Date', 'Student Name', 'Paid Amount (BDT)'],
      sumColumns: ['Billed Amount (BDT)', 'Paid Amount (BDT)'],
    },
    {
      name: 'Fee Reversals',
      subtitle: 'Audited Payment Reversal & Void Trail',
      category: 'Fees',
      rows: reversalRows,
      emptyHeaders: ['Receipt No', 'Student Name', 'Reason'],
      sumColumns: ['Reversed Amount (BDT)'],
    },
    {
      name: 'Fee Structure',
      subtitle: 'Class & Medium Fee Heads Matrix',
      category: 'Fees',
      rows: feeStructureRows,
      emptyHeaders: ['Class', 'Medium', 'Monthly Tuition (BDT)'],
    },
    {
      name: 'Attendance',
      subtitle: 'Student & Staff Daily Attendance Ledger',
      category: 'Academics',
      rows: attendanceRows,
      emptyHeaders: ['Date', 'Scope', 'Person Name', 'Status'],
    },
    {
      name: 'Exams Schedule',
      subtitle: 'Examination Timetable, Rooms & Invigilators',
      category: 'Academics',
      rows: examRows,
      emptyHeaders: ['Exam', 'Subject', 'Date', 'Room'],
    },
    {
      name: 'Marks Ledger',
      subtitle: 'Subject-Wise Marks Entry & Results Ledger',
      category: 'Academics',
      rows: marksRows,
      emptyHeaders: ['Exam', 'Student Name', 'Subject', 'Obtained Marks'],
    },
    {
      name: 'Subjects',
      subtitle: 'Curriculum Subject Bank & Assigned Teachers',
      category: 'Academics',
      rows: subjectRows,
      emptyHeaders: ['Subject Code', 'Subject Name', 'Assigned Teacher'],
    },
    {
      name: 'Staff Directory',
      subtitle: 'Faculty, Administration & Monthly Salary Matrix',
      category: 'Staff / Payroll',
      rows: staffRows,
      emptyHeaders: ['Employee ID', 'Full Name', 'Designation', 'Net Salary (BDT)'],
      sumColumns: ['Basic Salary (BDT)', 'Allowances (BDT)', 'Deductions (BDT)', 'Net Salary (BDT)'],
    },
    {
      name: 'Payroll Ledger',
      subtitle: 'Monthly Salary Disbursement History',
      category: 'Staff / Payroll',
      rows: payrollRows,
      emptyHeaders: ['Month', 'Staff Name', 'Net Payable (BDT)', 'Status'],
      sumColumns: ['Base Net Salary (BDT)', 'Bonus (BDT)', 'Extra Deduction (BDT)', 'Net Payable (BDT)'],
    },
    {
      name: 'Finance Cashbook',
      subtitle: 'Institutional Income & Expense Vouchers',
      category: 'Finance',
      rows: financeRows,
      emptyHeaders: ['Voucher Ref', 'Date', 'Type', 'Amount (BDT)'],
      sumColumns: ['Amount (BDT)'],
    },
    {
      name: 'Budgets',
      subtitle: 'Monthly Category Spending Budgets',
      category: 'Finance',
      rows: budgetRows,
      emptyHeaders: ['Category', 'Monthly Budget Limit (BDT)'],
      sumColumns: ['Monthly Budget Limit (BDT)'],
    },
    {
      name: 'Notice Board',
      subtitle: 'Official Circulars & Campus Announcements',
      category: 'Communication',
      rows: noticeRows,
      emptyHeaders: ['Date', 'Title', 'Target Role'],
    },
    {
      name: 'Audit Logs',
      subtitle: 'Security, Backup, Settings & Financial Audit Trail',
      category: 'Admin',
      rows: auditRows,
      emptyHeaders: ['Timestamp', 'Category', 'Action', 'Actor'],
    },
  ];

  let totalRows = 0;
  moduleSheetsSpec.forEach((spec, idx) => {
    totalRows += spec.rows.length;

    // Populate Summary Index Row (starts at row 17)
    const r = summaryWs.getRow(17 + idx);
    r.height = 22;
    const isZebra = idx % 2 === 1;
    const vals = [idx + 1, spec.name, spec.rows.length, spec.category, 'Synced', spec.subtitle];
    vals.forEach((v, cIdx) => {
      const c = r.getCell(cIdx + 1);
      c.value = v;
      c.font = {
        name: 'Segoe UI',
        size: 10,
        bold: cIdx === 1 || cIdx === 2,
        color: { argb: cIdx === 4 ? '047857' : '0F172A' },
      };
      c.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: cIdx === 4 ? 'DCFCE7' : isZebra ? 'F0F7FF' : 'FFFFFF' },
      };
      c.alignment = {
        horizontal: cIdx === 0 || cIdx === 2 || cIdx === 4 ? 'center' : 'left',
        vertical: 'middle',
      };
      c.border = HAIRLINE_BORDER;
    });

    // Build individual styled module worksheet
    styleDataWorksheet({
      wb,
      name: spec.name,
      subtitle: spec.subtitle,
      schoolName: params.schoolName,
      currentSession: params.currentSession,
      rows: spec.rows,
      emptyHeaders: spec.emptyHeaders,
      sumColumns: spec.sumColumns,
      schoolImageId,
    });
  });

  // Footer Branding Row on Summary Sheet
  const footRowNum = 17 + moduleSheetsSpec.length + 1;
  summaryWs.mergeCells(`A${footRowNum}:F${footRowNum}`);
  const footCell = summaryWs.getCell(`A${footRowNum}`);
  footCell.value = `${params.schoolName}  •  Official Institutional Master Record  •  16 Worksheets (${totalRows} Total Rows)`;
  footCell.font = { name: 'Segoe UI', size: 9.5, bold: true, color: { argb: 'FFFFFF' } };
  footCell.alignment = { horizontal: 'center', vertical: 'middle' };
  footCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: '041C2C' } };
  summaryWs.getRow(footRowNum).height = 24;

  const today = new Date().toISOString().slice(0, 10);
  const safeCode = (params.schoolCode || 'school').toLowerCase().replace(/[^a-z0-9]/g, '');
  const filename = `aurora-master-all-modules-${safeCode}-${today}.xlsx`;

  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });

  return {
    blob,
    filename,
    sheetCount: moduleSheetsSpec.length + 1,
    totalRows,
  };
}

/**
 * Generates and downloads a futuristic, colorful, dual-logo 16-sheet Excel Workbook (.xlsx).
 */
export async function exportMasterAllModulesExcel(
  params: MasterExcelParams
): Promise<{ filename: string; sheetCount: number; totalRows: number }> {
  const { blob, filename, sheetCount, totalRows } = await buildStyledMasterWorkbook(params);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  return { filename, sheetCount, totalRows };
}

/**
 * Generates the same futuristic dual-logo 16-sheet .xlsx Blob in memory for direct Google Drive upload.
 */
export async function generateMasterAllModulesExcelBlob(
  params: MasterExcelParams
): Promise<{ blob: Blob; filename: string; sheetCount: number; totalRows: number }> {
  return buildStyledMasterWorkbook(params);
}
