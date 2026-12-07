'use client';

import {
  ExamRecord,
  FeeTransaction,
  NoticeItem,
  SchoolSettings,
  Student,
  UserProfile,
} from '@/types';
import {
  AcademicsBundle,
  AttendanceStatus,
  calculateBangladeshGrade,
  calculateOverallResult,
  CurriculumSubject,
  ExamRoutineSlot,
} from '@/components/academics/academics-store';

export interface ScholarSubjectItem {
  id: string;
  code: string;
  name: string;
  type: 'Compulsory' | 'Optional' | 'Practical';
  fullMarks: number;
  passMarks: number;
  teacherName: string; // Strictly display name only — zero private HR/phone/email
}

export interface ScholarDailyAttendanceEntry {
  date: string; // YYYY-MM-DD
  status: AttendanceStatus;
}

export interface MonthlyAttendancePoint {
  month: string;
  percentage: number;
}

export interface ScholarAttendanceSummary {
  dailyEntries: ScholarDailyAttendanceEntry[];
  dailyMap: Record<string, AttendanceStatus>;
  monthlyBreakdown: MonthlyAttendancePoint[];
  presentCount: number;
  absentCount: number;
  lateCount: number;
  excusedCount: number;
  totalTrackedDays: number;
  averagePercent: number;
  hasRecords: boolean;
  currentStreak: number;
}

export interface ScholarExamMarkRow {
  subjectId: string;
  code: string;
  name: string;
  teacherName: string;
  obtainedMarks: number;
  fullMarks: number;
  passMarks: number;
  percentage: number;
  grade: string;
  gpa: number;
  passed: boolean;
}

export interface ScholarExamResultSheet {
  examId: string;
  examName: string;
  term: string;
  dateLabel: string;
  rows: ScholarExamMarkRow[];
  totalObtained: number;
  totalFull: number;
  percentage: number;
  gpa: string;
  grade: string;
  passed: boolean;
}

export interface ScholarUpcomingExam {
  examId: string;
  examName: string;
  subjectName: string;
  subjectCode: string;
  date: string;
  timeSlot: string;
  room: string;
  building?: string;
  shift?: string;
  seatRange?: string;
  paperType?: string;
  daysUntil: number;
}

export interface ScholarFeeSummary {
  totalFee: number;
  paidAmount: number;
  balance: number;
  admissionFee: number;
  tuitionFee: number;
  othersFee: number;
  waiverAmount: number;
  hasBilledFees: boolean;
  paidPercent: number;
  statusLabel: string;
  transactions: FeeTransaction[];
}

export interface AnonymousBloodGroupStat {
  group: string;
  count: number;
  isOwnGroup: boolean;
}

export interface ScholarLeaveRequest {
  id: string;
  category: 'Sick Leave' | 'Family Emergency' | 'Academic / Competition' | 'Personal';
  fromDate: string;
  toDate: string;
  days: number;
  reason: string;
  guardianName: string;
  status: 'Submitted' | 'Under Review' | 'Approved';
  createdAt: string;
}

export interface ScholarCalendarEvent {
  id: string;
  date: string;
  title: string;
  type: 'exam' | 'notice' | 'holiday';
  subtitle: string;
}

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'] as const;

export function normalizeAdmissionKey(value?: string | null): string {
  return (value || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
}

/**
 * Strictly resolves ONLY the logged-in student's own record.
 * Never falls back to another student's record (zero cross-student leakage).
 */
export function resolveOwnScholarRecord(params: {
  students: Student[];
  linkedAdmissionNo?: string | null;
  currentUser: UserProfile;
  schoolSettings: SchoolSettings;
  currentSession: string;
}): { scholar: Student; isLinkedRecord: boolean } {
  const { students, linkedAdmissionNo, currentUser, schoolSettings, currentSession } = params;
  const rawAdm = (linkedAdmissionNo || '').trim().toUpperCase();
  const normAdm = normalizeAdmissionKey(rawAdm);

  if (rawAdm) {
    // 1. Exact admission number match
    const exact = students.find((s) => (s.admissionNo || '').trim().toUpperCase() === rawAdm);
    if (exact) return { scholar: exact, isLinkedRecord: true };

    // 2. Normalized alphanumeric match (handles ADM-342 vs ADM342)
    if (normAdm) {
      const normalized = students.find((s) => normalizeAdmissionKey(s.admissionNo) === normAdm);
      if (normalized) return { scholar: normalized, isLinkedRecord: true };
    }
  }

  // 3. Strict non-alias personal email match (only if real email, never synthetic alias)
  const userEmail = (currentUser.email || '').trim().toLowerCase();
  if (userEmail && !userEmail.endsWith('@student.aurorapathshala.local')) {
    const byEmail = students.find(
      (s) => (s.email || '').trim().toLowerCase() === userEmail
    );
    if (byEmail) return { scholar: byEmail, isLinkedRecord: true };
  }

  // Safe self-synthesized profile (zero other-student data ever exposed)
  return {
    isLinkedRecord: false,
    scholar: {
      id: currentUser.id || 'scholar-self',
      admissionNo: rawAdm || 'SCHOLAR',
      name: currentUser.name || 'Student Scholar',
      photoUrl:
        currentUser.avatarUrl ||
        'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=400&q=80',
      fatherName: 'Registered Guardian',
      motherName: 'Registered Guardian',
      guardianName: 'Registered Guardian',
      contact: 'On File at School Office',
      email: currentUser.email,
      dateOfBirth: 'On File',
      gender: 'Other',
      bloodGroup: 'Not Set',
      address: schoolSettings.address || 'Campus Records',
      status: 'Active',
      academicSession: currentSession,
      medium: 'Bangla Medium',
      shift: 'Morning',
      class: '—',
      section: '—',
      roll: '—',
      admissionDate: new Date().toISOString().split('T')[0],
      fees: {
        totalFee: 0,
        paidAmount: 0,
        balance: 0,
        admissionFee: 0,
        tuitionFee: 0,
        others: 0,
        currency: '৳',
      },
      assignedSubjects: [],
      feeTransactions: [],
      attendanceMonthly: [],
    },
  };
}

/**
 * Strictly filters campus circulars to student/parent/all audiences.
 * Internal Staff, Teacher, Admin, Accountant, HR notices are NEVER exposed.
 */
export function filterStudentNotices(notices: NoticeItem[]): NoticeItem[] {
  return notices
    .filter((n) => {
      if (n.isArchived) return false;
      const role = (n.targetRole || 'All').trim().toLowerCase();
      if (
        role.includes('staff') ||
        role.includes('teacher') ||
        role.includes('admin') ||
        role.includes('accountant') ||
        role.includes('faculty')
      ) {
        return false;
      }
      return (
        role === 'all' ||
        role.includes('student') ||
        role.includes('parent') ||
        role.includes('guardian') ||
        role.includes('scholar')
      );
    })
    .sort((a, b) => {
      if (a.isPinned && !b.isPinned) return -1;
      if (!a.isPinned && b.isPinned) return 1;
      return (b.date || '').localeCompare(a.date || '');
    });
}

/**
 * Matches whether an exam's classLabel applies to this student's class.
 */
function examMatchesStudentClass(examClassLabel: string | undefined, studentClass: string): boolean {
  const label = (examClassLabel || '').trim().toLowerCase();
  const sCls = (studentClass || '').trim().toLowerCase();
  if (!label || label === 'all' || label.includes('all class')) return true;
  if (!sCls || sCls === '—') return true;
  const cleanLabel = label.replace(/^class\s+/i, '').trim();
  const cleanStu = sCls.replace(/^class\s+/i, '').trim();
  return cleanLabel === cleanStu || label.includes(`class ${cleanStu}`) || cleanLabel.includes(cleanStu);
}

/**
 * Resolves ONLY the subjects belonging to this student's class (with teacher display name only).
 */
export function buildScholarSubjects(
  scholar: Student,
  academics: AcademicsBundle
): ScholarSubjectItem[] {
  const byId = new Map<string, CurriculumSubject>();
  (academics.subjects || []).forEach((s) => byId.set(s.id, s));

  const classKey = (scholar.class || '').trim();
  const mappedIds =
    academics.classSubjectMap?.[classKey] ||
    academics.classSubjectMap?.[`Class ${classKey}`] ||
    [];

  if (mappedIds.length > 0) {
    const resolved = mappedIds
      .map((id) => byId.get(id))
      .filter((s): s is CurriculumSubject => Boolean(s))
      .map((s) => ({
        id: s.id,
        code: s.code,
        name: s.name,
        type: s.type,
        fullMarks: s.fullMarks,
        passMarks: s.passMarks,
        teacherName: s.teacher || 'Assigned Faculty',
      }));
    if (resolved.length > 0) return resolved;
  }

  if (scholar.assignedSubjects && scholar.assignedSubjects.length > 0) {
    return scholar.assignedSubjects.map((sub) => ({
      id: sub.id,
      code: sub.code,
      name: sub.name,
      type: 'Compulsory' as const,
      fullMarks: sub.maxMarks || 100,
      passMarks: Math.round((sub.maxMarks || 100) * 0.33),
      teacherName: sub.teacher || 'Assigned Faculty',
    }));
  }

  return (academics.subjects || []).map((s) => ({
    id: s.id,
    code: s.code,
    name: s.name,
    type: s.type,
    fullMarks: s.fullMarks,
    passMarks: s.passMarks,
    teacherName: s.teacher || 'Assigned Faculty',
  }));
}

/**
 * Builds STRICT self-only daily & monthly attendance analytics from BOTH
 * live `academics.attendance` (filtered strictly to `::student::${scholar.id}`)
 * and `scholar.attendanceMonthly`.
 */
export function buildScholarAttendanceReport(
  scholar: Student,
  academics: AcademicsBundle
): ScholarAttendanceSummary {
  const dailyMap: Record<string, AttendanceStatus> = {};
  const suffix = `::student::${scholar.id}`;

  Object.entries(academics.attendance || {}).forEach(([key, status]) => {
    if (key.endsWith(suffix)) {
      const datePart = key.slice(0, key.length - suffix.length);
      if (/^\d{4}-\d{2}-\d{2}$/.test(datePart)) {
        dailyMap[datePart] = status;
      }
    }
  });

  const dailyEntries: ScholarDailyAttendanceEntry[] = Object.entries(dailyMap)
    .map(([date, status]) => ({ date, status }))
    .sort((a, b) => b.date.localeCompare(a.date));

  let presentCount = 0;
  let absentCount = 0;
  let lateCount = 0;
  let excusedCount = 0;

  dailyEntries.forEach((e) => {
    if (e.status === 'Present') presentCount++;
    else if (e.status === 'Absent') absentCount++;
    else if (e.status === 'Late') lateCount++;
    else if (e.status === 'Excused') excusedCount++;
  });

  // Compute current consecutive Present/Late streak
  let currentStreak = 0;
  for (const entry of dailyEntries) {
    if (entry.status === 'Present' || entry.status === 'Late') {
      currentStreak++;
    } else if (entry.status === 'Absent') {
      break;
    }
  }

  // Group daily records by Month if present, otherwise use scholar.attendanceMonthly
  let monthlyBreakdown: MonthlyAttendancePoint[] = [...(scholar.attendanceMonthly || [])];
  if (dailyEntries.length > 0) {
    const monthBuckets = new Map<string, { present: number; total: number }>();
    dailyEntries.forEach((entry) => {
      const d = new Date(`${entry.date}T00:00:00`);
      const label = Number.isNaN(d.getTime())
        ? entry.date.slice(0, 7)
        : d.toLocaleString('en-US', { month: 'short', year: 'numeric' });
      const cur = monthBuckets.get(label) || { present: 0, total: 0 };
      cur.total += 1;
      if (entry.status === 'Present' || entry.status === 'Late' || entry.status === 'Excused') {
        cur.present += 1;
      }
      monthBuckets.set(label, cur);
    });
    const derivedMonthly: MonthlyAttendancePoint[] = Array.from(monthBuckets.entries()).map(
      ([month, stats]) => ({
        month,
        percentage: stats.total > 0 ? Math.round((stats.present / stats.total) * 100) : 0,
      })
    );
    if (derivedMonthly.length > 0) {
      monthlyBreakdown = derivedMonthly;
    }
  }

  const totalTrackedDays = dailyEntries.length;
  let averagePercent = 0;
  let hasRecords = false;

  if (totalTrackedDays > 0) {
    hasRecords = true;
    averagePercent = Math.round(((presentCount + lateCount + excusedCount) / totalTrackedDays) * 100);
  } else if (monthlyBreakdown.length > 0) {
    hasRecords = true;
    averagePercent = Math.round(
      monthlyBreakdown.reduce((sum, item) => sum + item.percentage, 0) / monthlyBreakdown.length
    );
  }

  return {
    dailyEntries,
    dailyMap,
    monthlyBreakdown,
    presentCount,
    absentCount,
    lateCount,
    excusedCount,
    totalTrackedDays,
    averagePercent,
    hasRecords,
    currentStreak,
  };
}

/**
 * Resolves ONLY exams & routine slots relevant to this student's class.
 */
export function buildScholarExamRoutines(
  scholar: Student,
  academics: AcademicsBundle
): {
  exams: ExamRecord[];
  routinesByExam: Record<string, ExamRoutineSlot[]>;
  upcomingExams: ScholarUpcomingExam[];
  nextExam: ScholarUpcomingExam | null;
} {
  const exams = (academics.exams || []).filter((ex) =>
    examMatchesStudentClass(ex.className, scholar.class)
  );
  const allowedExamIds = new Set(exams.map((e) => e.id));
  const examNameById = new Map(exams.map((e) => [e.id, e.name]));

  const routinesByExam: Record<string, ExamRoutineSlot[]> = {};
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const upcomingExams: ScholarUpcomingExam[] = [];

  (academics.examRoutines || []).forEach((slot) => {
    if (!allowedExamIds.has(slot.examId)) return;
    if (!routinesByExam[slot.examId]) routinesByExam[slot.examId] = [];
    routinesByExam[slot.examId].push(slot);

    const parsed = new Date(`${slot.date}T00:00:00`);
    if (!Number.isNaN(parsed.getTime())) {
      const diffDays = Math.ceil((parsed.getTime() - todayStart.getTime()) / (1000 * 60 * 60 * 24));
      if (diffDays >= 0) {
        upcomingExams.push({
          examId: slot.examId,
          examName: examNameById.get(slot.examId) || 'Scheduled Exam',
          subjectName: slot.subjectName,
          subjectCode: slot.subjectCode,
          date: slot.date,
          timeSlot: slot.timeSlot,
          room: slot.room,
          building: slot.building,
          shift: slot.shift,
          seatRange: slot.seatRange,
          paperType: slot.paperType,
          daysUntil: diffDays,
        });
      }
    }
  });

  Object.values(routinesByExam).forEach((slots) =>
    slots.sort((a, b) => (a.date || '').localeCompare(b.date || ''))
  );

  upcomingExams.sort((a, b) => a.daysUntil - b.daysUntil || a.date.localeCompare(b.date));

  return {
    exams,
    routinesByExam,
    upcomingExams,
    nextExam: upcomingExams[0] || null,
  };
}

/**
 * Builds STRICT self-only exam marksheets from BOTH `academics.marks[${examId}::${scholar.id}]`
 * and fallback `scholar.assignedSubjects`. Never reads or reveals any other student's marks.
 */
export function buildScholarExamResults(
  scholar: Student,
  academics: AcademicsBundle,
  subjects: ScholarSubjectItem[]
): ScholarExamResultSheet[] {
  const subjectMap = new Map<string, ScholarSubjectItem>();
  subjects.forEach((s) => subjectMap.set(s.id, s));
  (academics.subjects || []).forEach((s) => {
    if (!subjectMap.has(s.id)) {
      subjectMap.set(s.id, {
        id: s.id,
        code: s.code,
        name: s.name,
        type: s.type,
        fullMarks: s.fullMarks,
        passMarks: s.passMarks,
        teacherName: s.teacher || 'Assigned Faculty',
      });
    }
  });

  const sheets: ScholarExamResultSheet[] = [];
  const relevantExams = (academics.exams || []).filter((ex) =>
    examMatchesStudentClass(ex.className, scholar.class)
  );

  relevantExams.forEach((ex) => {
    const ledgerScores = academics.marks?.[`${ex.id}::${scholar.id}`];
    if (!ledgerScores || Object.keys(ledgerScores).length === 0) return;

    const rows: ScholarExamMarkRow[] = Object.entries(ledgerScores).map(([subId, obtained]) => {
      const sub = subjectMap.get(subId);
      const fullMarks = sub?.fullMarks || 100;
      const passMarks = sub?.passMarks || 33;
      const numObtained = Number(obtained || 0);
      const gradeRes = calculateBangladeshGrade(numObtained, fullMarks);
      return {
        subjectId: subId,
        code: sub?.code || subId.toUpperCase(),
        name: sub?.name || subId,
        teacherName: sub?.teacherName || 'Assigned Faculty',
        obtainedMarks: numObtained,
        fullMarks,
        passMarks,
        percentage: fullMarks > 0 ? Math.round((numObtained / fullMarks) * 100) : 0,
        grade: gradeRes.grade,
        gpa: gradeRes.gpa,
        passed: gradeRes.passed && numObtained >= passMarks,
      };
    });

    const overall = calculateOverallResult(
      rows.map((r) => ({ marks: r.obtainedMarks, fullMarks: r.fullMarks }))
    );

    sheets.push({
      examId: ex.id,
      examName: ex.name,
      term: ex.status || 'Published Exam',
      dateLabel: ex.startDate || scholar.academicSession,
      rows,
      totalObtained: overall.totalObtained,
      totalFull: overall.totalFull,
      percentage: overall.percentage,
      gpa: overall.gpa.toFixed(2),
      grade: overall.grade,
      passed: overall.passed,
    });
  });

  // Fallback to student's embedded subject results if ledger has no entries yet
  if (sheets.length === 0 && (scholar.assignedSubjects || []).length > 0) {
    const graded = scholar.assignedSubjects.filter(
      (s) => typeof s.obtainedMarks === 'number' || typeof s.percentage === 'number'
    );
    if (graded.length > 0) {
      const rows: ScholarExamMarkRow[] = graded.map((sub) => {
        const fullMarks = sub.maxMarks || 100;
        const obtained =
          typeof sub.obtainedMarks === 'number'
            ? sub.obtainedMarks
            : Math.round(((sub.percentage || 0) / 100) * fullMarks);
        const gradeRes = calculateBangladeshGrade(obtained, fullMarks);
        return {
          subjectId: sub.id,
          code: sub.code,
          name: sub.name,
          teacherName: sub.teacher || 'Assigned Faculty',
          obtainedMarks: obtained,
          fullMarks,
          passMarks: Math.round(fullMarks * 0.33),
          percentage: fullMarks > 0 ? Math.round((obtained / fullMarks) * 100) : 0,
          grade: sub.grade || gradeRes.grade,
          gpa: gradeRes.gpa,
          passed: gradeRes.passed,
        };
      });
      const overall = calculateOverallResult(
        rows.map((r) => ({ marks: r.obtainedMarks, fullMarks: r.fullMarks }))
      );
      sheets.push({
        examId: 'session-summary',
        examName: `Session ${scholar.academicSession} Assessment`,
        term: 'Published Transcript',
        dateLabel: scholar.academicSession,
        rows,
        totalObtained: overall.totalObtained,
        totalFull: overall.totalFull,
        percentage: overall.percentage,
        gpa: overall.gpa.toFixed(2),
        grade: overall.grade,
        passed: overall.passed,
      });
    }
  }

  return sheets;
}

/**
 * Strict self-only fee & waiver breakdown (fixes 0/0 -> 100% Paid misleading state).
 */
export function buildScholarFeeSummary(scholar: Student): ScholarFeeSummary {
  const totalFee = Number(scholar.fees?.totalFee || 0);
  const paidAmount = Number(scholar.fees?.paidAmount || 0);
  const balance = Number(scholar.fees?.balance || 0);
  const admissionFee = Number(scholar.fees?.admissionFee || 0);
  const tuitionFee = Number(scholar.fees?.tuitionFee || 0);
  const othersFee = Number(scholar.fees?.others || 0);

  const componentSum = admissionFee + tuitionFee + othersFee;
  const waiverAmount = componentSum > totalFee && totalFee > 0 ? componentSum - totalFee : 0;
  const hasBilledFees = totalFee > 0 || paidAmount > 0 || balance > 0;
  const paidPercent =
    totalFee > 0 ? Math.min(100, Math.round((paidAmount / totalFee) * 100)) : 0;

  let statusLabel = 'No Fee Billed Yet';
  if (hasBilledFees) {
    if (balance <= 0) statusLabel = 'All Dues Cleared';
    else if (paidAmount > 0) statusLabel = 'Partially Paid';
    else statusLabel = 'Payment Pending';
  }

  const transactions = [...(scholar.feeTransactions || [])].sort((a, b) =>
    (b.date || '').localeCompare(a.date || '')
  );

  return {
    totalFee,
    paidAmount,
    balance,
    admissionFee,
    tuitionFee,
    othersFee,
    waiverAmount,
    hasBilledFees,
    paidPercent,
    statusLabel,
    transactions,
  };
}

/**
 * PRIVACY-SAFE Campus Blood Availability:
 * Returns ONLY anonymous aggregate counts per blood group.
 * ZERO student names, ZERO staff names, ZERO personal phone numbers ever exposed!
 */
export function buildAnonymousBloodCounts(
  students: Student[],
  ownBloodGroup?: string
): AnonymousBloodGroupStat[] {
  const counts = new Map<string, number>();
  BLOOD_GROUPS.forEach((g) => counts.set(g, 0));

  students.forEach((s) => {
    const bg = (s.bloodGroup || '').trim().toUpperCase().replace(/\s+/g, '');
    if (counts.has(bg)) {
      counts.set(bg, (counts.get(bg) || 0) + 1);
    }
  });

  const ownNorm = (ownBloodGroup || '').trim().toUpperCase().replace(/\s+/g, '');
  return BLOOD_GROUPS.map((group) => ({
    group,
    count: counts.get(group) || 0,
    isOwnGroup: ownNorm === group,
  }));
}

/**
 * Builds public Academic Calendar events strictly from this student's class exams
 * and student/parent-filtered notices.
 */
export function buildScholarCalendarEvents(
  upcomingExams: ScholarUpcomingExam[],
  studentNotices: NoticeItem[]
): ScholarCalendarEvent[] {
  const events: ScholarCalendarEvent[] = [];

  upcomingExams.forEach((ex) => {
    events.push({
      id: `ex-${ex.examId}-${ex.subjectCode}-${ex.date}`,
      date: ex.date,
      title: `${ex.subjectName} (${ex.examName})`,
      type: 'exam',
      subtitle: `${ex.timeSlot} • Room ${ex.room}`,
    });
  });

  studentNotices.forEach((n) => {
    const lower = `${n.title} ${n.category || ''}`.toLowerCase();
    const isHoliday =
      lower.includes('holiday') ||
      lower.includes('vacation') ||
      lower.includes('eid') ||
      lower.includes('closed');
    events.push({
      id: `not-${n.id}`,
      date: n.date,
      title: n.title,
      type: isHoliday ? 'holiday' : 'notice',
      subtitle: n.category || 'Campus Circular',
    });
  });

  return events.sort((a, b) => (a.date || '').localeCompare(b.date || ''));
}

/**
 * Strictly per-student scoped Leave Applications storage (zero cross-student visibility).
 */
function getLeaveStorageKey(schoolCode: string, admissionNo: string): string {
  const sCode = (schoolCode || 'SCHOOL').trim().toUpperCase();
  const adm = normalizeAdmissionKey(admissionNo) || 'SELF';
  return `aurora-scholar-leaves-v1::${sCode}::${adm}`;
}

export function loadScholarLeaves(schoolCode: string, admissionNo: string): ScholarLeaveRequest[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(getLeaveStorageKey(schoolCode, admissionNo));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ScholarLeaveRequest[]) : [];
  } catch {
    return [];
  }
}

export function saveScholarLeaves(
  schoolCode: string,
  admissionNo: string,
  items: ScholarLeaveRequest[]
): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(getLeaveStorageKey(schoolCode, admissionNo), JSON.stringify(items));
  } catch {
    // ignore quota errors
  }
}
