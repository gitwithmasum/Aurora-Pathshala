'use client';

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

function autoSizeSheet(
  XLSX: typeof import('xlsx'),
  rows: Record<string, unknown>[],
  emptyFallbackHeaders: string[]
) {
  if (rows.length === 0) {
    const emptyObj: Record<string, string> = {};
    emptyFallbackHeaders.forEach((h) => {
      emptyObj[h] = '';
    });
    const ws = XLSX.utils.json_to_sheet([emptyObj]);
    ws['!cols'] = emptyFallbackHeaders.map((h) => ({ wch: Math.max(14, h.length + 4) }));
    return ws;
  }

  const ws = XLSX.utils.json_to_sheet(rows);
  const headers = Object.keys(rows[0]);
  ws['!cols'] = headers.map((h) => {
    let maxLen = h.length;
    for (let i = 0; i < Math.min(rows.length, 200); i += 1) {
      const val = rows[i][h];
      const str = val === null || val === undefined ? '' : String(val);
      if (str.length > maxLen) maxLen = str.length;
    }
    return { wch: Math.min(48, Math.max(12, maxLen + 3)) };
  });
  return ws;
}

/**
 * Generates and downloads a single native multi-sheet Excel Workbook (.xlsx)
 * containing EVERY Sidebar module in Aurora Pathshala (16 structured worksheets).
 * Dynamically imports `xlsx` on demand so initial page load has 0 KB overhead.
 */
async function buildMasterWorkbook(params: MasterExcelParams) {
  const XLSX = await import('xlsx');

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

  // 1. Students Directory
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

  // 2. Admission Enquiries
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

  // 3. Fee Transactions (flattened across all students)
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

  // 4. Fee Reversals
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

  // 5. Fee Structures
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

  // 6. Attendance Records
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

  // 7. Exams & Schedule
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

  // 8. Marks Ledger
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

  // 9. Subjects & Curriculum
  const subjectRows = academics.subjects.map((sub) => ({
    'Subject Code': sub.code,
    'Subject Name': sub.name,
    Type: sub.type,
    'Full Marks': sub.fullMarks,
    'Pass Marks': sub.passMarks,
    'Assigned Teacher': sub.teacher,
  }));

  // 10. Staff Directory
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

  // 11. Staff Payroll Ledger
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

  // 12. Finance Cashbook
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

  // 13. Category Budgets
  const budgetRows = budgets.map((b) => ({
    Category: b.category,
    'Monthly Budget Limit (BDT)': b.monthlyLimit,
  }));

  // 14. Notice Board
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

  // 15. Audit Logs
  const auditRows = params.adminConfig.auditLogs.map((log) => ({
    Timestamp: log.timestamp,
    Category: log.category,
    Severity: log.severity.toUpperCase(),
    Action: log.action,
    Detail: log.detail,
    Actor: log.actor,
    Role: log.role,
  }));

  // 0. Executive Summary Sheet
  const totalBilled = params.students.reduce((s, st) => s + st.fees.totalFee, 0);
  const totalCollected = params.students.reduce((s, st) => s + st.fees.paidAmount, 0);
  const totalDue = params.students.reduce((s, st) => s + st.fees.balance, 0);
  const summaryRows = [
    { Field: 'School Name', Value: params.schoolName },
    { Field: 'School Code', Value: params.schoolCode },
    { Field: 'EIIN', Value: params.schoolSettings.eiin || '134521' },
    { Field: 'Education Board', Value: params.schoolSettings.board || 'Dhaka Board' },
    { Field: 'Active Session', Value: params.currentSession },
    { Field: 'All Sessions', Value: params.sessions.join(', ') },
    { Field: 'Exported At', Value: new Date().toLocaleString() },
    { Field: '--- MODULE RECORD COUNTS ---', Value: '' },
    { Field: 'Total Students', Value: studentRows.length },
    { Field: 'Admission Enquiries', Value: enquiryRows.length },
    { Field: 'Fee Receipts', Value: feeTxRows.length },
    { Field: 'Fee Reversals', Value: reversalRows.length },
    { Field: 'Fee Structures', Value: feeStructureRows.length },
    { Field: 'Attendance Entries', Value: attendanceRows.length },
    { Field: 'Exam Routine Slots', Value: examRows.length },
    { Field: 'Marks Ledger Entries', Value: marksRows.length },
    { Field: 'Curriculum Subjects', Value: subjectRows.length },
    { Field: 'Faculty & Staff', Value: staffRows.length },
    { Field: 'Payroll Records', Value: payrollRows.length },
    { Field: 'Finance Vouchers', Value: financeRows.length },
    { Field: 'Category Budgets', Value: budgetRows.length },
    { Field: 'Notices & Circulars', Value: noticeRows.length },
    { Field: 'Audit Log Events', Value: auditRows.length },
    { Field: '--- FINANCIAL SUMMARY (BDT) ---', Value: '' },
    { Field: 'Total Session Billed (BDT)', Value: totalBilled },
    { Field: 'Total Fee Collected (BDT)', Value: totalCollected },
    { Field: 'Total Outstanding Due (BDT)', Value: totalDue },
  ];

  const wb = XLSX.utils.book_new();
  const sheets: { name: string; rows: Record<string, unknown>[]; emptyHeaders: string[] }[] = [
    { name: 'Summary', rows: summaryRows, emptyHeaders: ['Field', 'Value'] },
    { name: 'Students', rows: studentRows, emptyHeaders: ['Admission No', 'Full Name', 'Class'] },
    { name: 'Enquiries', rows: enquiryRows, emptyHeaders: ['Student Name', 'Parent Name', 'Phone'] },
    { name: 'Fee Receipts', rows: feeTxRows, emptyHeaders: ['Receipt No', 'Date', 'Student Name', 'Paid Amount (BDT)'] },
    { name: 'Fee Reversals', rows: reversalRows, emptyHeaders: ['Receipt No', 'Student Name', 'Reason'] },
    { name: 'Fee Structure', rows: feeStructureRows, emptyHeaders: ['Class', 'Medium', 'Monthly Tuition (BDT)'] },
    { name: 'Attendance', rows: attendanceRows, emptyHeaders: ['Date', 'Scope', 'Person Name', 'Status'] },
    { name: 'Exams Schedule', rows: examRows, emptyHeaders: ['Exam', 'Subject', 'Date', 'Room'] },
    { name: 'Marks Ledger', rows: marksRows, emptyHeaders: ['Exam', 'Student Name', 'Subject', 'Obtained Marks'] },
    { name: 'Subjects', rows: subjectRows, emptyHeaders: ['Subject Code', 'Subject Name', 'Assigned Teacher'] },
    { name: 'Staff Directory', rows: staffRows, emptyHeaders: ['Employee ID', 'Full Name', 'Designation', 'Net Salary (BDT)'] },
    { name: 'Payroll Ledger', rows: payrollRows, emptyHeaders: ['Month', 'Staff Name', 'Net Payable (BDT)', 'Status'] },
    { name: 'Finance Cashbook', rows: financeRows, emptyHeaders: ['Voucher Ref', 'Date', 'Type', 'Amount (BDT)'] },
    { name: 'Budgets', rows: budgetRows, emptyHeaders: ['Category', 'Monthly Budget Limit (BDT)'] },
    { name: 'Notice Board', rows: noticeRows, emptyHeaders: ['Date', 'Title', 'Target Role'] },
    { name: 'Audit Logs', rows: auditRows, emptyHeaders: ['Timestamp', 'Category', 'Action', 'Actor'] },
  ];

  let totalRows = 0;
  sheets.forEach((s) => {
    totalRows += s.rows.length;
    const ws = autoSizeSheet(XLSX, s.rows, s.emptyHeaders);
    XLSX.utils.book_append_sheet(wb, ws, s.name);
  });

  const today = new Date().toISOString().slice(0, 10);
  const safeCode = (params.schoolCode || 'school').toLowerCase().replace(/[^a-z0-9]/g, '');
  const filename = `aurora-master-all-modules-${safeCode}-${today}.xlsx`;

  return { XLSX, wb, filename, sheetCount: sheets.length, totalRows };
}

/**
 * Downloads the 16-sheet Master Excel Workbook (.xlsx) directly to the device.
 */
export async function exportMasterAllModulesExcel(
  params: MasterExcelParams
): Promise<{ filename: string; sheetCount: number; totalRows: number }> {
  const { XLSX, wb, filename, sheetCount, totalRows } = await buildMasterWorkbook(params);
  XLSX.writeFile(wb, filename);
  return { filename, sheetCount, totalRows };
}

/**
 * Generates an in-memory binary .xlsx Blob of all 16 Sidebar module sheets
 * for direct upload to Google Drive (opens seamlessly in Google Sheets / Drive Viewer).
 */
export async function generateMasterAllModulesExcelBlob(
  params: MasterExcelParams
): Promise<{ blob: Blob; filename: string; sheetCount: number; totalRows: number }> {
  const { XLSX, wb, filename, sheetCount, totalRows } = await buildMasterWorkbook(params);
  const arrayBuf = XLSX.write(wb, { bookType: 'xlsx', type: 'array' }) as ArrayBuffer;
  const blob = new Blob([arrayBuf], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  return { blob, filename, sheetCount, totalRows };
}
