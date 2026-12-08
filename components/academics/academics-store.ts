'use client';

import { ExamRecord, Student } from '@/types';
import { sampleExamsList } from '@/lib/data/initial-data';
import { notifyLocalModuleWrite } from '@/lib/supabase/cloud-sync';

export type AttendanceStatus = 'Present' | 'Absent' | 'Late' | 'Excused';

// Keyed by `${date}::${scope}::${entityId}` (scope = 'student' | 'staff')
export type AttendanceLedger = Record<string, AttendanceStatus>;

export type ExamPaperType = 'Written + MCQ' | 'Written' | 'MCQ' | 'Practical';

export type RoutineDay =
  | 'Sunday'
  | 'Monday'
  | 'Tuesday'
  | 'Wednesday'
  | 'Thursday'
  | 'Saturday';

export const ROUTINE_DAYS: RoutineDay[] = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Saturday',
];

export const ROUTINE_PERIOD_PRESETS: {
  label: string;
  startTime: string;
  endTime: string;
}[] = [
  { label: '1st Period', startTime: '08:30 AM', endTime: '09:15 AM' },
  { label: '2nd Period', startTime: '09:15 AM', endTime: '10:00 AM' },
  { label: '3rd Period', startTime: '10:00 AM', endTime: '10:45 AM' },
  { label: '4th Period', startTime: '11:15 AM', endTime: '12:00 PM' },
  { label: '5th Period', startTime: '12:00 PM', endTime: '12:45 PM' },
  { label: '6th Period', startTime: '12:45 PM', endTime: '01:30 PM' },
  { label: '7th Period', startTime: '01:30 PM', endTime: '02:15 PM' },
  { label: '8th Period', startTime: '02:15 PM', endTime: '03:00 PM' },
  { label: 'Lab / Practical', startTime: '02:00 PM', endTime: '03:30 PM' },
  { label: 'Extra Class', startTime: '03:00 PM', endTime: '04:00 PM' },
];

export interface WeeklyClassRoutineSlot {
  id: string;
  day: RoutineDay;
  periodLabel: string;
  startTime: string;
  endTime: string;
  className: string;
  subject: string;
  teacherName: string;
  teacherEmail?: string;
  room?: string;
  source: 'admin' | 'teacher';
  note?: string;
}

export interface ClassHomeworkEntry {
  id: string;
  date: string;
  dueDate?: string;
  className: string;
  subject: string;
  topic: string;
  homework: string;
  teacherName: string;
  teacherEmail?: string;
  createdAt: string;
}

export type FacultyLeaveType = 'Casual Leave' | 'Sick Leave' | 'Academic Duty' | 'Emergency Leave';
export type FacultyLeaveStatus = 'Pending' | 'Approved' | 'Declined';

export interface FacultyLeaveRequest {
  id: string;
  teacherName: string;
  teacherEmail: string;
  leaveType: FacultyLeaveType;
  fromDate: string;
  toDate: string;
  reason: string;
  status: FacultyLeaveStatus;
  submittedAt: string;
  reviewedBy?: string;
  reviewedAt?: string;
  adminNote?: string;
}

export function getTodayRoutineDay(): RoutineDay {
  const idx = new Date().getDay();
  const map: Record<number, RoutineDay> = {
    0: 'Sunday',
    1: 'Monday',
    2: 'Tuesday',
    3: 'Wednesday',
    4: 'Thursday',
    5: 'Sunday', // Friday weekend -> default preview to Sunday
    6: 'Saturday',
  };
  return map[idx] || 'Sunday';
}

export function matchesTeacherRoutineSlot(
  slot: WeeklyClassRoutineSlot,
  teacherName?: string,
  teacherEmail?: string
): boolean {
  const email = (teacherEmail || '').trim().toLowerCase();
  const slotEmail = (slot.teacherEmail || '').trim().toLowerCase();
  if (email && slotEmail && email === slotEmail) return true;
  const name = (teacherName || '').trim().toLowerCase();
  const slotName = (slot.teacherName || '').trim().toLowerCase();
  if (!name || !slotName) return false;
  return slotName === name || slotName.includes(name) || name.includes(slotName);
}

export interface ExamRoutineSlot {
  id: string;
  examId: string;
  subjectName: string;
  subjectCode: string;
  date: string;
  timeSlot: string;
  building?: string;
  room: string;
  shift?: 'Morning' | 'Day';
  seatRange?: string;
  invigilator?: string;
  paperType?: ExamPaperType;
  fullMarks: number;
}

export interface CurriculumSubject {
  id: string;
  code: string;
  name: string;
  type: 'Compulsory' | 'Optional' | 'Practical';
  fullMarks: number;
  passMarks: number;
  teacher: string;
}

// Keyed by className -> array of subject IDs
export type ClassSubjectMap = Record<string, string[]>;

// Keyed by `${examId}::${studentId}` -> { [subjectId]: obtainedMarks }
export type MarksLedger = Record<string, Record<string, number>>;

export interface AcademicsBundle {
  attendance: AttendanceLedger;
  exams: ExamRecord[];
  examRoutines: ExamRoutineSlot[];
  weeklyRoutines: WeeklyClassRoutineSlot[];
  classHomework: ClassHomeworkEntry[];
  facultyLeaves: FacultyLeaveRequest[];
  subjects: CurriculumSubject[];
  classSubjectMap: ClassSubjectMap;
  marks: MarksLedger;
}

export const ACADEMICS_STORAGE_KEY = 'aurora-pathshala-academics-v1';

// Official Bangladesh NCTB 5.00 GPA Scale
export function calculateBangladeshGrade(
  marks: number,
  fullMarks = 100
): { grade: string; gpa: number; passed: boolean } {
  const pct = fullMarks > 0 ? (marks / fullMarks) * 100 : 0;
  if (pct >= 80) return { grade: 'A+', gpa: 5.0, passed: true };
  if (pct >= 70) return { grade: 'A', gpa: 4.0, passed: true };
  if (pct >= 60) return { grade: 'A-', gpa: 3.5, passed: true };
  if (pct >= 50) return { grade: 'B', gpa: 3.0, passed: true };
  if (pct >= 40) return { grade: 'C', gpa: 2.0, passed: true };
  if (pct >= 33) return { grade: 'D', gpa: 1.0, passed: true };
  return { grade: 'F', gpa: 0.0, passed: false };
}

export function calculateOverallResult(
  subjectMarks: { marks: number; fullMarks: number }[]
): {
  totalObtained: number;
  totalFull: number;
  percentage: number;
  gpa: number;
  grade: string;
  passed: boolean;
} {
  if (subjectMarks.length === 0) {
    return { totalObtained: 0, totalFull: 0, percentage: 0, gpa: 0, grade: 'N/A', passed: false };
  }

  let totalObtained = 0;
  let totalFull = 0;
  let gpaSum = 0;
  let anyFailed = false;

  subjectMarks.forEach((item) => {
    totalObtained += item.marks;
    totalFull += item.fullMarks;
    const res = calculateBangladeshGrade(item.marks, item.fullMarks);
    if (!res.passed) anyFailed = true;
    gpaSum += res.gpa;
  });

  const percentage = totalFull > 0 ? Number(((totalObtained / totalFull) * 100).toFixed(1)) : 0;
  if (anyFailed) {
    return { totalObtained, totalFull, percentage, gpa: 0.0, grade: 'F', passed: false };
  }

  const avgGpa = Number((gpaSum / subjectMarks.length).toFixed(2));
  let grade = 'D';
  if (avgGpa >= 5.0) grade = 'A+';
  else if (avgGpa >= 4.0) grade = 'A';
  else if (avgGpa >= 3.5) grade = 'A-';
  else if (avgGpa >= 3.0) grade = 'B';
  else if (avgGpa >= 2.0) grade = 'C';

  return { totalObtained, totalFull, percentage, gpa: avgGpa, grade, passed: true };
}

export const DEFAULT_SUBJECTS: CurriculumSubject[] = [
  { id: 'sub-bng', code: 'BNG-101', name: 'Bengali', type: 'Compulsory', fullMarks: 100, passMarks: 33, teacher: 'Md. Karim' },
  { id: 'sub-eng', code: 'ENG-102', name: 'English', type: 'Compulsory', fullMarks: 100, passMarks: 33, teacher: 'Mrs. Farhana Akter' },
  { id: 'sub-mth', code: 'MTH-103', name: 'Mathematics', type: 'Compulsory', fullMarks: 100, passMarks: 33, teacher: 'Mr. Hasan Mahmud' },
  { id: 'sub-phy', code: 'PHY-104', name: 'Physics', type: 'Compulsory', fullMarks: 100, passMarks: 33, teacher: 'Mr. Hasan Mahmud' },
  { id: 'sub-chm', code: 'CHM-105', name: 'Chemistry', type: 'Compulsory', fullMarks: 100, passMarks: 33, teacher: 'Ms. Nusrat Jahan' },
  { id: 'sub-ict', code: 'ICT-106', name: 'ICT & Computing', type: 'Practical', fullMarks: 100, passMarks: 33, teacher: 'Ms. Nusrat Jahan' },
  { id: 'sub-soc', code: 'SOC-107', name: 'Bangladesh & Global Studies', type: 'Optional', fullMarks: 100, passMarks: 33, teacher: 'Md. Karim' },
];

export const DEFAULT_EXAM_ROUTINES: ExamRoutineSlot[] = [
  {
    id: 'rt-1',
    examId: 'ex-1',
    subjectName: 'Bengali',
    subjectCode: 'BNG-101',
    date: '2026-06-10',
    timeSlot: '10:00 AM – 01:00 PM',
    building: 'Main Academic Building',
    room: 'Hall 101',
    shift: 'Morning',
    seatRange: 'Roll 001–045',
    invigilator: 'Md. Karim',
    paperType: 'Written + MCQ',
    fullMarks: 100,
  },
  {
    id: 'rt-2',
    examId: 'ex-1',
    subjectName: 'English',
    subjectCode: 'ENG-102',
    date: '2026-06-12',
    timeSlot: '10:00 AM – 01:00 PM',
    building: 'Main Academic Building',
    room: 'Hall 101',
    shift: 'Morning',
    seatRange: 'Roll 001–045',
    invigilator: 'Mrs. Farhana Akter',
    paperType: 'Written',
    fullMarks: 100,
  },
  {
    id: 'rt-3',
    examId: 'ex-1',
    subjectName: 'Mathematics',
    subjectCode: 'MTH-103',
    date: '2026-06-15',
    timeSlot: '10:00 AM – 01:00 PM',
    building: 'Academic Block B',
    room: 'Room 204',
    shift: 'Morning',
    seatRange: 'Roll 001–045',
    invigilator: 'Mr. Hasan Mahmud',
    paperType: 'Written + MCQ',
    fullMarks: 100,
  },
  {
    id: 'rt-4',
    examId: 'ex-1',
    subjectName: 'Physics',
    subjectCode: 'PHY-104',
    date: '2026-06-18',
    timeSlot: '10:00 AM – 01:00 PM',
    building: 'Science Wing',
    room: 'Lab Block A',
    shift: 'Day',
    seatRange: 'Roll 001–030',
    invigilator: 'Ms. Nusrat Jahan',
    paperType: 'Practical',
    fullMarks: 100,
  },
  {
    id: 'rt-5',
    examId: 'ex-1',
    subjectName: 'Chemistry',
    subjectCode: 'CHM-105',
    date: '2026-06-21',
    timeSlot: '10:00 AM – 01:00 PM',
    building: 'Science Wing',
    room: 'Lab Block B',
    shift: 'Day',
    seatRange: 'Roll 001–030',
    invigilator: 'Ms. Nusrat Jahan',
    paperType: 'Written + MCQ',
    fullMarks: 100,
  },
  {
    id: 'rt-6',
    examId: 'ex-2',
    subjectName: 'Mathematics',
    subjectCode: 'MTH-103',
    date: '2026-09-05',
    timeSlot: '09:30 AM – 12:30 PM',
    building: 'Academic Block B',
    room: 'Room 204',
    shift: 'Morning',
    seatRange: 'Roll 001–045',
    invigilator: 'Mr. Hasan Mahmud',
    paperType: 'Written + MCQ',
    fullMarks: 100,
  },
  {
    id: 'rt-7',
    examId: 'ex-2',
    subjectName: 'English',
    subjectCode: 'ENG-102',
    date: '2026-09-08',
    timeSlot: '09:30 AM – 12:30 PM',
    building: 'Main Academic Building',
    room: 'Room 204',
    shift: 'Morning',
    seatRange: 'Roll 001–045',
    invigilator: 'Mrs. Farhana Akter',
    paperType: 'Written',
    fullMarks: 100,
  },
];

export const DEFAULT_CLASS_SUBJECT_MAP: ClassSubjectMap = {
  'Class 6': ['sub-bng', 'sub-eng', 'sub-mth', 'sub-ict', 'sub-soc'],
  'Class 7': ['sub-bng', 'sub-eng', 'sub-mth', 'sub-ict', 'sub-soc'],
  'Class 8 (JSC)': ['sub-bng', 'sub-eng', 'sub-mth', 'sub-ict', 'sub-soc'],
  'Class 9': ['sub-bng', 'sub-eng', 'sub-mth', 'sub-phy', 'sub-chm', 'sub-ict'],
  'Class 10 (SSC)': ['sub-bng', 'sub-eng', 'sub-mth', 'sub-phy', 'sub-chm', 'sub-ict'],
};

export const DEFAULT_MARKS: MarksLedger = {
  'ex-1::std-002': {
    'sub-bng': 92,
    'sub-eng': 85,
    'sub-mth': 90,
    'sub-phy': 88,
    'sub-chm': 87,
    'sub-ict': 94,
  },
  'ex-1::std-001': {
    'sub-bng': 95,
    'sub-eng': 91,
    'sub-mth': 96,
    'sub-phy': 92,
    'sub-chm': 90,
    'sub-ict': 97,
  },
  'ex-1::std-003': {
    'sub-bng': 78,
    'sub-eng': 74,
    'sub-mth': 82,
    'sub-phy': 76,
    'sub-chm': 71,
    'sub-ict': 85,
  },
};

export function getDefaultAcademicsBundle(): AcademicsBundle {
  return {
    attendance: {},
    exams: sampleExamsList,
    examRoutines: DEFAULT_EXAM_ROUTINES,
    weeklyRoutines: [],
    classHomework: [],
    facultyLeaves: [],
    subjects: DEFAULT_SUBJECTS,
    classSubjectMap: DEFAULT_CLASS_SUBJECT_MAP,
    marks: DEFAULT_MARKS,
  };
}

export function loadAcademicsBundle(): AcademicsBundle {
  const defaults = getDefaultAcademicsBundle();
  if (typeof window === 'undefined') return defaults;
  try {
    const raw = localStorage.getItem(ACADEMICS_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    return {
      attendance: parsed.attendance && typeof parsed.attendance === 'object' ? parsed.attendance : defaults.attendance,
      exams: Array.isArray(parsed.exams) && parsed.exams.length > 0 ? parsed.exams : defaults.exams,
      examRoutines: Array.isArray(parsed.examRoutines) ? parsed.examRoutines : defaults.examRoutines,
      weeklyRoutines: Array.isArray(parsed.weeklyRoutines) ? parsed.weeklyRoutines : defaults.weeklyRoutines,
      classHomework: Array.isArray(parsed.classHomework) ? parsed.classHomework : defaults.classHomework,
      facultyLeaves: Array.isArray(parsed.facultyLeaves) ? parsed.facultyLeaves : defaults.facultyLeaves,
      subjects: Array.isArray(parsed.subjects) && parsed.subjects.length > 0 ? parsed.subjects : defaults.subjects,
      classSubjectMap:
        parsed.classSubjectMap && typeof parsed.classSubjectMap === 'object'
          ? parsed.classSubjectMap
          : defaults.classSubjectMap,
      marks: parsed.marks && typeof parsed.marks === 'object' ? parsed.marks : defaults.marks,
    };
  } catch {
    return defaults;
  }
}

export function saveAcademicsBundle(bundle: AcademicsBundle): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(ACADEMICS_STORAGE_KEY, JSON.stringify(bundle));
  } catch {
    // Ignore storage quota errors
  }
  notifyLocalModuleWrite('academics', bundle);
}

export function getStudentMarksForExam(
  marksLedger: MarksLedger,
  examId: string,
  student: Student,
  subjectIds: string[]
): Record<string, number> {
  const key = `${examId}::${student.id}`;
  const stored = marksLedger[key] || {};
  const result: Record<string, number> = {};
  subjectIds.forEach((sid, idx) => {
    if (typeof stored[sid] === 'number') {
      result[sid] = stored[sid];
    } else {
      const seed = student.assignedSubjects?.[idx]?.obtainedMarks;
      result[sid] = typeof seed === 'number' ? seed : 80;
    }
  });
  return result;
}
