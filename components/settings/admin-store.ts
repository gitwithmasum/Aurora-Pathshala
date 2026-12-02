'use client';

export type AdminRoleKey = 'super_admin' | 'principal' | 'accountant' | 'teacher' | 'receptionist';

export type PermissionKey =
  | 'studentAdmission'
  | 'feeCollection'
  | 'feeDeletion'
  | 'marksPublish'
  | 'attendanceManage'
  | 'payrollAccess'
  | 'brandingSettings'
  | 'backupExport';

export interface RoleConfig {
  key: AdminRoleKey;
  label: string;
  subtitle: string;
  accentClass: string;
  locked?: boolean;
  permissions: Record<PermissionKey, boolean>;
}

export interface ClassShiftConfig {
  id: string;
  name: string;
  shift: 'Morning' | 'Day';
  sections: string[];
  capacityPerSection: number;
}

export interface HolidayRecord {
  id: string;
  title: string;
  date: string;
  type: 'Govt' | 'Religious' | 'School';
}

export interface PrintBrandingConfig {
  principalName: string;
  principalTitle: string;
  signatureUrl: string;
  receiptPrefix: string;
  receiptFooter: string;
  showLogoOnDocs: boolean;
  showWatermark: boolean;
  autoIncludeSignature: boolean;
}

export interface PaymentGatewayConfig {
  bkashEnabled: boolean;
  bkashMerchant: string;
  bkashMode: 'Sandbox' | 'Live';
  nagadEnabled: boolean;
  nagadMerchant: string;
  nagadMode: 'Sandbox' | 'Live';
  sslEnabled: boolean;
  sslStoreId: string;
  sslMode: 'Sandbox' | 'Live';
  smsFeeReminder: boolean;
  smsAbsentAlert: boolean;
  smsResultAlert: boolean;
  whatsappEnabled: boolean;
  feeReminderTemplate: string;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actor: string;
  role: string;
  category: 'Security' | 'Finance' | 'Settings' | 'Academic';
  severity: 'success' | 'info' | 'warning' | 'critical';
  action: string;
  detail: string;
}

export interface AdminConfigBundle {
  roles: RoleConfig[];
  classes: ClassShiftConfig[];
  weekendDays: string[];
  holidays: HolidayRecord[];
  printBranding: PrintBrandingConfig;
  gateways: PaymentGatewayConfig;
  auditLogs: AuditLogEntry[];
}

export const ADMIN_CONFIG_STORAGE_KEY = 'aurora-pathshala-admin-config-v1';

export const PERMISSION_DEFINITIONS: {
  key: PermissionKey;
  label: string;
  description: string;
  tone?: 'danger' | 'normal';
}[] = [
  {
    key: 'studentAdmission',
    label: 'Student Admissions & Edit',
    description: 'Enroll new students, update profiles, and manage promotions',
  },
  {
    key: 'feeCollection',
    label: 'Fee Collection & Receipts',
    description: 'Accept tuition/exam fees and print verified receipts',
  },
  {
    key: 'feeDeletion',
    label: 'Fee Waiver & Voucher Deletion',
    description: 'Delete fee entries or grant institutional waivers (audited)',
    tone: 'danger',
  },
  {
    key: 'marksPublish',
    label: 'Marks Entry & Result Publish',
    description: 'Enter exam scores, calculate GPA, and publish tabulation sheets',
  },
  {
    key: 'attendanceManage',
    label: 'Daily Attendance Control',
    description: 'Record student & staff roll-call and generate monthly reports',
  },
  {
    key: 'payrollAccess',
    label: 'Staff Directory & Payroll',
    description: 'View faculty salaries, allowances, and monthly disbursements',
  },
  {
    key: 'brandingSettings',
    label: 'School Identity & System Settings',
    description: 'Edit school logo, hero banner, academic sessions, and gateways',
  },
  {
    key: 'backupExport',
    label: 'Data Backup & CSV Export',
    description: 'Download full JSON snapshots and restore system configuration',
  },
];

export const DEFAULT_ROLES: RoleConfig[] = [
  {
    key: 'super_admin',
    label: 'Super Admin',
    subtitle: 'Full institutional authority',
    accentClass: 'text-emerald-400',
    locked: true,
    permissions: {
      studentAdmission: true,
      feeCollection: true,
      feeDeletion: true,
      marksPublish: true,
      attendanceManage: true,
      payrollAccess: true,
      brandingSettings: true,
      backupExport: true,
    },
  },
  {
    key: 'principal',
    label: 'Principal',
    subtitle: 'Academic & campus leadership',
    accentClass: 'text-sky-400',
    permissions: {
      studentAdmission: true,
      feeCollection: true,
      feeDeletion: true,
      marksPublish: true,
      attendanceManage: true,
      payrollAccess: true,
      brandingSettings: true,
      backupExport: false,
    },
  },
  {
    key: 'accountant',
    label: 'Accountant',
    subtitle: 'Fees, ledger & payroll desk',
    accentClass: 'text-amber-400',
    permissions: {
      studentAdmission: false,
      feeCollection: true,
      feeDeletion: false,
      marksPublish: false,
      attendanceManage: false,
      payrollAccess: true,
      brandingSettings: false,
      backupExport: true,
    },
  },
  {
    key: 'teacher',
    label: 'Class Teacher',
    subtitle: 'Attendance & gradebook access',
    accentClass: 'text-violet-400',
    permissions: {
      studentAdmission: false,
      feeCollection: false,
      feeDeletion: false,
      marksPublish: true,
      attendanceManage: true,
      payrollAccess: false,
      brandingSettings: false,
      backupExport: false,
    },
  },
  {
    key: 'receptionist',
    label: 'Receptionist',
    subtitle: 'Front desk & enquiries',
    accentClass: 'text-cyan-400',
    permissions: {
      studentAdmission: true,
      feeCollection: true,
      feeDeletion: false,
      marksPublish: false,
      attendanceManage: false,
      payrollAccess: false,
      brandingSettings: false,
      backupExport: false,
    },
  },
];

export const DEFAULT_CLASSES: ClassShiftConfig[] = [
  { id: 'cls-6', name: 'Class 6', shift: 'Morning', sections: ['A', 'B'], capacityPerSection: 45 },
  { id: 'cls-7', name: 'Class 7', shift: 'Morning', sections: ['A', 'B'], capacityPerSection: 45 },
  { id: 'cls-8', name: 'Class 8 (JSC)', shift: 'Morning', sections: ['A', 'B', 'C'], capacityPerSection: 45 },
  { id: 'cls-9', name: 'Class 9', shift: 'Day', sections: ['Science', 'Commerce', 'Arts'], capacityPerSection: 40 },
  { id: 'cls-10', name: 'Class 10 (SSC)', shift: 'Day', sections: ['Science', 'Commerce', 'Arts'], capacityPerSection: 40 },
];

export const DEFAULT_WEEKEND_DAYS: string[] = ['Fri', 'Sat'];

export const DEFAULT_HOLIDAYS: HolidayRecord[] = [
  { id: 'hol-1', title: 'International Mother Language Day', date: '2026-02-21', type: 'Govt' },
  { id: 'hol-2', title: 'Independence & National Day', date: '2026-03-26', type: 'Govt' },
  { id: 'hol-3', title: 'Eid-ul-Fitr & Spring Break', date: '2026-03-30', type: 'Religious' },
  { id: 'hol-4', title: 'Victory Day (Bijoy Dibosh)', date: '2026-12-16', type: 'Govt' },
  { id: 'hol-5', title: 'Annual Winter Vacation', date: '2026-12-24', type: 'School' },
];

export const DEFAULT_PRINT_BRANDING: PrintBrandingConfig = {
  principalName: 'Prof. Mahfuzur Rahman',
  principalTitle: 'Principal & Head of Institution',
  signatureUrl: '',
  receiptPrefix: 'RCP-',
  receiptFooter: 'Computer-generated official receipt. Valid without physical stamp.',
  showLogoOnDocs: true,
  showWatermark: true,
  autoIncludeSignature: true,
};

export const DEFAULT_GATEWAYS: PaymentGatewayConfig = {
  bkashEnabled: true,
  bkashMerchant: '01712-345678',
  bkashMode: 'Sandbox',
  nagadEnabled: true,
  nagadMerchant: '01812-345678',
  nagadMode: 'Sandbox',
  sslEnabled: false,
  sslStoreId: 'aurora_pathshala_live',
  sslMode: 'Sandbox',
  smsFeeReminder: true,
  smsAbsentAlert: true,
  smsResultAlert: false,
  whatsappEnabled: true,
  feeReminderTemplate:
    'Dear Guardian, tuition fee of ৳{amount} for {student_name} (Session {session}) is due. Pay via bKash/Nagad or school counter.',
};

export const DEFAULT_AUDIT_LOGS: AuditLogEntry[] = [
  {
    id: 'aud-1',
    timestamp: 'Today, 09:42 AM',
    actor: 'Admin',
    role: 'Super Admin',
    category: 'Settings',
    severity: 'success',
    action: 'Academic Session Auto-Sync Enabled',
    detail: 'Enabled automatic Bangladesh academic cycle generation with custom overrides.',
  },
  {
    id: 'aud-2',
    timestamp: 'Today, 09:15 AM',
    actor: 'Admin',
    role: 'Super Admin',
    category: 'Security',
    severity: 'info',
    action: 'Role Access Matrix Verified',
    detail: 'Confirmed Accountant role restricted from Fee Deletion without Principal approval.',
  },
  {
    id: 'aud-3',
    timestamp: 'Yesterday, 04:20 PM',
    actor: 'Accounts Desk',
    role: 'Accountant',
    category: 'Finance',
    severity: 'warning',
    action: 'Fee Receipt RCP-2027-010 Issued',
    detail: 'Collected ৳6,500 full session fee for Afiya Jahan (ADM001) via Bank.',
  },
  {
    id: 'aud-4',
    timestamp: 'Yesterday, 01:05 PM',
    actor: 'Mr. Hasan',
    role: 'Class Teacher',
    category: 'Academic',
    severity: 'info',
    action: 'Class 10 Attendance Finalized',
    detail: 'Marked daily attendance for Section A (95.4% present).',
  },
];

export function getDefaultAdminConfig(): AdminConfigBundle {
  return {
    roles: DEFAULT_ROLES,
    classes: DEFAULT_CLASSES,
    weekendDays: DEFAULT_WEEKEND_DAYS,
    holidays: DEFAULT_HOLIDAYS,
    printBranding: DEFAULT_PRINT_BRANDING,
    gateways: DEFAULT_GATEWAYS,
    auditLogs: DEFAULT_AUDIT_LOGS,
  };
}

export function loadAdminConfig(): AdminConfigBundle {
  const defaults = getDefaultAdminConfig();
  if (typeof window === 'undefined') return defaults;
  try {
    const raw = localStorage.getItem(ADMIN_CONFIG_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    return {
      roles: Array.isArray(parsed.roles) && parsed.roles.length > 0 ? parsed.roles : defaults.roles,
      classes: Array.isArray(parsed.classes) && parsed.classes.length > 0 ? parsed.classes : defaults.classes,
      weekendDays: Array.isArray(parsed.weekendDays) ? parsed.weekendDays : defaults.weekendDays,
      holidays: Array.isArray(parsed.holidays) ? parsed.holidays : defaults.holidays,
      printBranding: { ...defaults.printBranding, ...(parsed.printBranding || {}) },
      gateways: { ...defaults.gateways, ...(parsed.gateways || {}) },
      auditLogs: Array.isArray(parsed.auditLogs) && parsed.auditLogs.length > 0 ? parsed.auditLogs : defaults.auditLogs,
    };
  } catch {
    return defaults;
  }
}

export function saveAdminConfig(config: AdminConfigBundle): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(ADMIN_CONFIG_STORAGE_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage quota errors
  }
}

export function formatNowTimestamp(): string {
  try {
    return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return 'Just now';
  }
}

// Resize & compress uploaded images cleanly so localStorage never overflows
export function compressImageFile(
  file: File,
  maxWidth: number,
  maxHeight: number,
  quality = 0.85,
  preserveTransparency = false
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.onload = () => {
      const img = new window.Image();
      img.onerror = () => reject(new Error('Invalid image file'));
      img.onload = () => {
        let { width, height } = img;
        const ratio = Math.min(maxWidth / width, maxHeight / height, 1);
        width = Math.round(width * ratio);
        height = Math.round(height * ratio);

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const mime = preserveTransparency ? 'image/png' : 'image/jpeg';
        resolve(canvas.toDataURL(mime, quality));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}
