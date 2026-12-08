export type ThemeMode = 'white' | 'aurora' | 'ocean';

export type UserRole =
  | 'super_admin'
  | 'school_admin'
  | 'principal'
  | 'accountant'
  | 'teacher'
  | 'receptionist'
  | 'librarian'
  | 'transport_manager'
  | 'parent'
  | 'student';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatarUrl: string;
  phone?: string;
  status: 'online' | 'offline' | 'away';
}

export interface AcademicSession {
  id: string;
  name: string; // e.g. "2027-28"
  startDate: string;
  endDate: string;
  isCurrent: boolean;
}

export interface SchoolClass {
  id: string;
  name: string; // e.g. "Class 10"
  numericValue: number;
  capacity: number;
  classTeacher?: string;
}

export interface Section {
  id: string;
  classId: string;
  name: string; // e.g. "A"
  capacity: number;
}

export interface SubjectItem {
  id: string;
  code: string;
  name: string;
  teacher: string;
  maxMarks: number;
  obtainedMarks?: number;
  percentage?: number;
  grade?: string;
  status?: 'Excellent' | 'Good' | 'Average' | 'Needs Improvement';
}

export interface FeeLineItem {
  head: string;
  amount: number;
}

export type FeePaymentMode =
  | 'Cash'
  | 'Bank'
  | 'Online'
  | 'MFS (bKash/Nagad)'
  | 'bKash'
  | 'Nagad'
  | 'Rocket'
  | 'SSLCommerz';

export interface FeeTransaction {
  id: string;
  receiptNo: string;
  feeType: string;
  month: string;
  amount: number;
  paid: number;
  balance: number;
  date: string;
  mode: FeePaymentMode;
  status: 'Paid' | 'Partial' | 'Pending' | 'Reversed';
  remarks?: string;
  discount?: number;
  lateFine?: number;
  referenceNo?: string;
  items?: FeeLineItem[];
  collectedBy?: string;
}

export interface StudentFeeSummary {
  totalFee: number;
  paidAmount: number;
  balance: number;
  admissionFee: number;
  tuitionFee: number;
  others: number;
  currency: string; // e.g. "৳"
}

export interface Student {
  id: string;
  admissionNo: string; // e.g. "ADM002"
  formNo?: string;
  name: string;
  photoUrl: string;
  fatherName: string;
  fatherOccupation?: string;
  fatherPhone?: string;
  motherName: string;
  motherOccupation?: string;
  motherPhone?: string;
  guardianName: string;
  guardianRelation?: string;
  contact: string;
  altContact?: string;
  emergencyContact?: string;
  email?: string;
  dateOfBirth: string;
  gender: 'Male' | 'Female' | 'Other';
  bloodGroup?: string;
  religion?: string;
  nationality?: string;
  birthCertificateNo?: string;
  address: string;
  permanentAddress?: string;
  district?: string;
  division?: string;
  postalCode?: string;
  status: 'Active' | 'Archived' | 'Passed Out' | 'Suspended';
  academicSession: string; // "2027-28"
  medium?: string; // "Bangla Medium" | "English Version" | "English Medium"
  shift?: 'Morning' | 'Day';
  class: string; // "10"
  section: string; // "A"
  roll: string; // "024"
  admissionDate: string;
  previousSchool?: string;
  medicalNotes?: string;
  transportRoute?: string;
  houseOrClub?: string;
  scholarshipTag?: string;
  fees: StudentFeeSummary;
  assignedSubjects: SubjectItem[];
  feeTransactions: FeeTransaction[];
  attendanceMonthly: { month: string; percentage: number }[];
  remarks?: string;
}

export interface AttendanceRecord {
  id: string;
  studentId: string;
  studentName: string;
  roll: string;
  date: string;
  status: 'Present' | 'Absent' | 'Late' | 'Excused';
  remarks?: string;
}

export interface StaffLeaveBalance {
  casualTotal: number;
  casualUsed: number;
  sickTotal: number;
  sickUsed: number;
  annualTotal: number;
  annualUsed: number;
}

export interface StaffMember {
  id: string;
  employeeId: string;
  name: string;
  designation: string;
  staffRole?: string;
  portalRole?: UserRole;
  department: string;
  medium?: string;
  shift?: 'Morning' | 'Day';
  joiningDate: string;
  phone: string;
  email: string;
  qualification?: string;
  nidNo?: string;
  bloodGroup?: string;
  address?: string;
  paymentMethod?: 'Bank' | 'bKash' | 'Nagad' | 'Cash';
  accountNumber?: string;
  basicSalary: number;
  allowances: number;
  deductions: number;
  netSalary: number;
  status: 'Active' | 'On Leave' | 'Resigned';
  avatarUrl: string;
  leaves?: StaffLeaveBalance;
}

export interface ExamRecord {
  id: string;
  name: string;
  academicSession: string;
  className: string;
  medium?: string;
  startDate: string;
  endDate: string;
  status: 'Upcoming' | 'Ongoing' | 'Completed';
}

export type NoticeCategory = 'Academic' | 'Exam' | 'Holiday' | 'Fee' | 'Urgent' | 'General';
export type NoticeAudience = 'All' | 'Students' | 'Parents' | 'Teachers' | 'Staff';

export interface NoticeItem {
  id: string;
  title: string;
  date: string;
  validUntil?: string;
  targetRole: NoticeAudience | string;
  targetMedium?: string;
  targetClass?: string;
  category?: NoticeCategory;
  content: string;
  priority: 'High' | 'Normal' | 'Low';
  isPinned?: boolean;
  isArchived?: boolean;
  isRead?: boolean;
  views?: number;
  author?: string;
  attachmentUrl?: string;
  attachmentName?: string;
  attachmentType?: 'image' | 'pdf';
}

export interface SchoolSettings {
  schoolName: string;
  tagline: string;
  address: string;
  phone: string;
  email: string;
  website: string;
  establishedYear: string;
  eiin?: string;
  board?: string;
  currencySymbol: string;
  currencyName: string;
  currentSession: string;
  logoUrl?: string;
  schoolLogoUrl?: string;
  bannerUrl?: string;
  showDashboardBanner?: boolean;
}
