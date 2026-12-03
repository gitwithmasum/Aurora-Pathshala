'use client';

import { Student } from '@/types';

export type EnquiryStatus = 'New' | 'Follow-Up' | 'Interview' | 'Admitted' | 'Closed';

export interface AdmissionEnquiry {
  id: string;
  studentName: string;
  parentName: string;
  phone: string;
  targetClass: string;
  medium: string;
  previousSchool?: string;
  source: 'Walk-in' | 'Website' | 'Referral' | 'Social Media' | 'Phone Call';
  followUpDate: string;
  status: EnquiryStatus;
  notes?: string;
  createdAt: string;
}

export type ConductType = 'Achievement' | 'Merit' | 'Advisory' | 'Warning';

export interface StudentConductNote {
  id: string;
  date: string;
  type: ConductType;
  title: string;
  detail: string;
  recordedBy: string;
}

export interface StudentDocumentRecord {
  id: string;
  title: string;
  category: 'Identity' | 'Academic' | 'Guardian' | 'Medical';
  verified: boolean;
  uploadedAt?: string;
  fileName?: string;
  fileUrl?: string;
}

export interface StudentsMetaBundle {
  enquiries: AdmissionEnquiry[];
  conductLogs: Record<string, StudentConductNote[]>;
  documents: Record<string, StudentDocumentRecord[]>;
}

export const STUDENTS_META_STORAGE_KEY = 'aurora-pathshala-students-meta-v1';

export const DEFAULT_ENQUIRIES: AdmissionEnquiry[] = [
  {
    id: 'enq-01',
    studentName: 'Nafisa Tabassum',
    parentName: 'Engr. Tariqul Islam',
    phone: '01711-556677',
    targetClass: 'Class 9',
    medium: 'English Version',
    previousSchool: 'Viqarunnisa Noon School',
    source: 'Referral',
    followUpDate: '2026-12-08',
    status: 'Interview',
    notes: 'Interested in Science group; campus tour completed.',
    createdAt: '2026-12-01',
  },
  {
    id: 'enq-02',
    studentName: 'Mahir Labib',
    parentName: 'Dr. Shahriar Kabir',
    phone: '01819-443322',
    targetClass: 'Class 6',
    medium: 'Bangla Medium',
    previousSchool: 'Udayan Primary School',
    source: 'Walk-in',
    followUpDate: '2026-12-06',
    status: 'Follow-Up',
    notes: 'Asked about transport availability from Mirpur 10.',
    createdAt: '2026-12-02',
  },
  {
    id: 'enq-03',
    studentName: 'Zara Chowdhury',
    parentName: 'Mrs. Farzana Chowdhury',
    phone: '01912-887766',
    targetClass: 'Class 8',
    medium: 'English Medium',
    previousSchool: 'Scholastica Uttara',
    source: 'Website',
    followUpDate: '2026-12-10',
    status: 'New',
    notes: 'Submitted online admission prospectus request.',
    createdAt: '2026-12-03',
  },
];

export const DEFAULT_CONDUCT_LOGS: Record<string, StudentConductNote[]> = {
  'std-002': [
    {
      id: 'cnd-1',
      date: '2026-11-18',
      type: 'Achievement',
      title: '1st Prize — Inter-School Science Fair',
      detail: 'Presented an IoT Smart Irrigation prototype representing Class 10 Science.',
      recordedBy: 'Mr. Rahman (Physics)',
    },
    {
      id: 'cnd-2',
      date: '2026-10-05',
      type: 'Merit',
      title: '95%+ Consistent Attendance Award',
      detail: 'Maintained zero unexcused absences across the first two quarters.',
      recordedBy: 'Md. Karim (Class Teacher)',
    },
  ],
  'std-001': [
    {
      id: 'cnd-3',
      date: '2026-11-12',
      type: 'Achievement',
      title: 'Debate Club Best Speaker',
      detail: 'Led the English Parliamentary Debate team to regional finals.',
      recordedBy: 'Mrs. Farhana (English)',
    },
  ],
};

export function createDefaultDocumentsForStudent(studentId: string): StudentDocumentRecord[] {
  return [
    {
      id: `${studentId}-doc-1`,
      title: 'Digital Birth Registration Certificate',
      category: 'Identity',
      verified: true,
      uploadedAt: '2026-01-12',
      fileName: 'birth_cert_verified.pdf',
    },
    {
      id: `${studentId}-doc-2`,
      title: 'Recent Passport-Size Photographs (2 Copies)',
      category: 'Identity',
      verified: true,
      uploadedAt: '2026-01-12',
      fileName: 'student_photo.jpg',
    },
    {
      id: `${studentId}-doc-3`,
      title: 'Guardian National ID (NID) Photocopy',
      category: 'Guardian',
      verified: true,
      uploadedAt: '2026-01-14',
      fileName: 'guardian_nid.pdf',
    },
    {
      id: `${studentId}-doc-4`,
      title: 'Previous School Transfer Certificate (TC)',
      category: 'Academic',
      verified: false,
    },
    {
      id: `${studentId}-doc-5`,
      title: 'Blood Group & Medical Clearance Slip',
      category: 'Medical',
      verified: false,
    },
  ];
}

export function getDefaultStudentsMeta(): StudentsMetaBundle {
  return {
    enquiries: DEFAULT_ENQUIRIES,
    conductLogs: DEFAULT_CONDUCT_LOGS,
    documents: {},
  };
}

export function loadStudentsMeta(): StudentsMetaBundle {
  const defaults = getDefaultStudentsMeta();
  if (typeof window === 'undefined') return defaults;
  try {
    const raw = localStorage.getItem(STUDENTS_META_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    return {
      enquiries: Array.isArray(parsed.enquiries) ? parsed.enquiries : defaults.enquiries,
      conductLogs:
        parsed.conductLogs && typeof parsed.conductLogs === 'object'
          ? parsed.conductLogs
          : defaults.conductLogs,
      documents:
        parsed.documents && typeof parsed.documents === 'object' ? parsed.documents : {},
    };
  } catch {
    return defaults;
  }
}

export function saveStudentsMeta(bundle: StudentsMetaBundle): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STUDENTS_META_STORAGE_KEY, JSON.stringify(bundle));
  } catch {
    // ignore storage quota errors
  }
}

export function calculateAgeFromDob(dob: string): string {
  if (!dob) return '—';
  const birth = new Date(dob);
  if (Number.isNaN(birth.getTime())) return '—';
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
    age -= 1;
  }
  return age >= 0 ? `${age} yrs` : '—';
}

export function computeStudentAcademicStats(student: Student): {
  avgMarks: number;
  gpa: string;
  letterGrade: string;
  avgAttendance: number;
} {
  const subjects = student.assignedSubjects || [];
  const scored = subjects.filter((s) => typeof s.obtainedMarks === 'number');
  const avgMarks =
    scored.length > 0
      ? Math.round(
          scored.reduce((acc, s) => acc + ((s.obtainedMarks || 0) / (s.maxMarks || 100)) * 100, 0) /
            scored.length
        )
      : 0;

  const toGpa = (pct: number) => {
    if (pct >= 80) return 5.0;
    if (pct >= 70) return 4.0;
    if (pct >= 60) return 3.5;
    if (pct >= 50) return 3.0;
    if (pct >= 40) return 2.0;
    if (pct >= 33) return 1.0;
    return 0.0;
  };

  const gpaNum =
    scored.length > 0
      ? scored.reduce(
          (acc, s) => acc + toGpa(((s.obtainedMarks || 0) / (s.maxMarks || 100)) * 100),
          0
        ) / scored.length
      : 0;

  const letterGrade =
    gpaNum >= 5.0
      ? 'A+'
      : gpaNum >= 4.0
      ? 'A'
      : gpaNum >= 3.5
      ? 'A-'
      : gpaNum >= 3.0
      ? 'B'
      : gpaNum >= 2.0
      ? 'C'
      : gpaNum >= 1.0
      ? 'D'
      : 'F';

  const att = student.attendanceMonthly || [];
  const avgAttendance =
    att.length > 0
      ? Math.round(att.reduce((sum, item) => sum + item.percentage, 0) / att.length)
      : 0;

  return {
    avgMarks,
    gpa: gpaNum.toFixed(2),
    letterGrade,
    avgAttendance,
  };
}

export function compressImageFileToDataUrl(file: File, maxDim = 420): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let { width, height } = img;
        if (width > height && width > maxDim) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else if (height > maxDim) {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = () => reject(new Error('Image load failed'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('File read failed'));
    reader.readAsDataURL(file);
  });
}

export function getStatusPillStyle(status: Student['status']): string {
  switch (status) {
    case 'Active':
      return 'bg-emerald-500/15 text-emerald-400 border-emerald-400/30';
    case 'Passed Out':
      return 'bg-sky-500/15 text-sky-400 border-sky-400/30';
    case 'Archived':
      return 'bg-amber-500/15 text-amber-400 border-amber-400/30';
    case 'Suspended':
      return 'bg-rose-500/15 text-rose-400 border-rose-400/30';
    default:
      return 'bg-slate-500/15 text-slate-400 border-slate-400/30';
  }
}

export function getNextClassValue(currentClass: string): string {
  const num = parseInt(currentClass.replace(/\D/g, ''), 10);
  if (!Number.isNaN(num)) {
    if (num >= 12) return 'Passed Out';
    return String(num + 1);
  }
  return currentClass;
}
