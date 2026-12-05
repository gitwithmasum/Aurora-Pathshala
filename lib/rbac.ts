import { UserRole } from '@/types';

const FULL_ADMIN_ROLES = new Set<UserRole>(['super_admin', 'school_admin', 'principal']);

const TEACHER_ALLOWED_VIEWS = new Set<string>([
  'dashboard',
  'all-students',
  'student-profile',
  'session-report',
  'attendance',
  'attendance-report',
  'exams',
  'exam-schedule',
  'marks-entry',
  'class-result',
  'subjects',
  'class-subject-map',
  'notices',
  'my-profile',
  'password-change',
]);

const ACCOUNTANT_ALLOWED_VIEWS = new Set<string>([
  'dashboard',
  'all-students',
  'student-profile',
  'session-report',
  'fee-collection',
  'quick-fee-collect',
  'whatsapp-reminder',
  'fee-structure',
  'fee-deletion-log',
  'expenses',
  'financial-reports',
  'income-vs-expense',
  'staff-management',
  'salary-management',
  'salary-report',
  'notices',
  'my-profile',
  'password-change',
]);

const RECEPTIONIST_ALLOWED_VIEWS = new Set<string>([
  'dashboard',
  'all-students',
  'new-admission',
  'student-profile',
  'admission-enquiry',
  'session-report',
  'fee-collection',
  'quick-fee-collect',
  'whatsapp-reminder',
  'notices',
  'my-profile',
  'password-change',
]);

const BASIC_STAFF_ALLOWED_VIEWS = new Set<string>([
  'dashboard',
  'all-students',
  'student-profile',
  'notices',
  'my-profile',
  'password-change',
]);

export function isFullAdminRole(role: UserRole): boolean {
  return FULL_ADMIN_ROLES.has(role);
}

/**
 * Authoritative RBAC check for every module & navigation view across
 * Sidebar (Pods & Grid), MobileBottomNav, Header, and Main Router.
 */
export function canAccessView(role: UserRole, viewId: string): boolean {
  if (FULL_ADMIN_ROLES.has(role)) return true;
  if (role === 'teacher') return TEACHER_ALLOWED_VIEWS.has(viewId);
  if (role === 'accountant') return ACCOUNTANT_ALLOWED_VIEWS.has(viewId);
  if (role === 'receptionist') return RECEPTIONIST_ALLOWED_VIEWS.has(viewId);
  if (role === 'librarian' || role === 'transport_manager') {
    return BASIC_STAFF_ALLOWED_VIEWS.has(viewId);
  }
  if (role === 'student' || role === 'parent') {
    return viewId === 'my-profile' || viewId === 'password-change';
  }
  return viewId === 'dashboard' || viewId === 'my-profile';
}

export function getRoleBadgeLabel(role: UserRole): string {
  switch (role) {
    case 'super_admin':
      return 'Super Admin';
    case 'school_admin':
      return 'School Admin';
    case 'principal':
      return 'Principal';
    case 'accountant':
      return 'Accountant';
    case 'teacher':
      return 'Teacher';
    case 'receptionist':
      return 'Front Desk';
    case 'librarian':
      return 'Librarian';
    case 'transport_manager':
      return 'Transport';
    case 'parent':
      return 'Guardian';
    case 'student':
      return 'Student';
    default:
      return 'Staff';
  }
}

export function getRoleAccessSummary(role: UserRole): string {
  switch (role) {
    case 'super_admin':
    case 'school_admin':
    case 'principal':
      return 'Full Institutional Control (All Modules)';
    case 'teacher':
      return 'Academics, Attendance, Exams, Marks, Students & Notices';
    case 'accountant':
      return 'Fee Collection, Defaulters, Finance Cashbook, Payroll & Reports';
    case 'receptionist':
      return 'Admissions, Enquiry CRM, Student Directory & Front-Desk Fee Counter';
    default:
      return 'Campus Directory, Notices & Aurora Annex';
  }
}
