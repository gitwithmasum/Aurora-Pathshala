'use client';

import { FeePaymentMode, Student } from '@/types';
import { loadAdminConfig } from '@/components/settings/admin-store';
import { notifyLocalModuleWrite } from '@/lib/supabase/cloud-sync';

export interface FeeStructureItem {
  id: string;
  className: string; // e.g. "Class 10"
  medium: string; // e.g. "Bangla Medium", "English Version"
  admissionFee: number;
  tuitionFee: number;
  examFee: number;
  labFee: number;
  transportFee: number;
  ictFee: number;
  lateFinePerDay: number;
  dueDayOfMonth: number;
  siblingDiscountPct: number;
}

export interface FeeReversalRecord {
  id: string;
  receiptNo: string;
  studentId: string;
  studentName: string;
  admissionNo: string;
  classLabel: string;
  amount: number;
  originalMode: FeePaymentMode;
  originalDate: string;
  reason: string;
  authorizedBy: string;
  reversedAt: string;
}

export interface ReminderHistoryEntry {
  lastSentAt: string;
  count: number;
  channel: 'WhatsApp' | 'SMS';
}

export interface FeesModuleState {
  structures: FeeStructureItem[];
  reversals: FeeReversalRecord[];
  reminderHistory: Record<string, ReminderHistoryEntry>;
}

export const FEES_STORAGE_KEY = 'aurora-pathshala-fees-v1';

export const DEFAULT_FEE_STRUCTURES: FeeStructureItem[] = [
  {
    id: 'fs-c6-bm',
    className: 'Class 6',
    medium: 'Bangla Medium',
    admissionFee: 5000,
    tuitionFee: 2200,
    examFee: 1000,
    labFee: 300,
    transportFee: 1200,
    ictFee: 350,
    lateFinePerDay: 20,
    dueDayOfMonth: 10,
    siblingDiscountPct: 10,
  },
  {
    id: 'fs-c7-bm',
    className: 'Class 7',
    medium: 'Bangla Medium',
    admissionFee: 5000,
    tuitionFee: 2400,
    examFee: 1000,
    labFee: 350,
    transportFee: 1200,
    ictFee: 350,
    lateFinePerDay: 20,
    dueDayOfMonth: 10,
    siblingDiscountPct: 10,
  },
  {
    id: 'fs-c8-ev',
    className: 'Class 8',
    medium: 'English Version',
    admissionFee: 6500,
    tuitionFee: 3200,
    examFee: 1200,
    labFee: 500,
    transportFee: 1400,
    ictFee: 450,
    lateFinePerDay: 25,
    dueDayOfMonth: 10,
    siblingDiscountPct: 10,
  },
  {
    id: 'fs-c9-bm',
    className: 'Class 9',
    medium: 'Bangla Medium',
    admissionFee: 7000,
    tuitionFee: 3500,
    examFee: 1500,
    labFee: 800,
    transportFee: 1500,
    ictFee: 500,
    lateFinePerDay: 30,
    dueDayOfMonth: 10,
    siblingDiscountPct: 15,
  },
  {
    id: 'fs-c10-ev',
    className: 'Class 10',
    medium: 'English Version',
    admissionFee: 8000,
    tuitionFee: 4200,
    examFee: 1800,
    labFee: 1000,
    transportFee: 1500,
    ictFee: 600,
    lateFinePerDay: 30,
    dueDayOfMonth: 10,
    siblingDiscountPct: 15,
  },
];

export const DEFAULT_REVERSALS: FeeReversalRecord[] = [
  {
    id: 'rev-01',
    receiptNo: 'RCP-2027-099',
    studentId: 'stu-03',
    studentName: 'Tanvir Ahmed',
    admissionNo: 'ADM003',
    classLabel: 'Class 9 (B)',
    amount: 1000,
    originalMode: 'Bank',
    originalDate: '2027-02-12',
    reason: 'Incorrect bank deposit slip entry reversed by Chief Accountant',
    authorizedBy: 'Prof. Mahfuzur Rahman (Principal)',
    reversedAt: '2027-02-14 11:30 AM',
  },
];

export function getDefaultFeesState(): FeesModuleState {
  return {
    structures: DEFAULT_FEE_STRUCTURES,
    reversals: DEFAULT_REVERSALS,
    reminderHistory: {},
  };
}

export function loadFeesState(): FeesModuleState {
  const defaults = getDefaultFeesState();
  if (typeof window === 'undefined') return defaults;
  try {
    const raw = localStorage.getItem(FEES_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    return {
      structures:
        Array.isArray(parsed.structures) && parsed.structures.length > 0
          ? parsed.structures
          : defaults.structures,
      reversals: Array.isArray(parsed.reversals) ? parsed.reversals : defaults.reversals,
      reminderHistory:
        parsed.reminderHistory && typeof parsed.reminderHistory === 'object'
          ? parsed.reminderHistory
          : {},
    };
  } catch {
    return defaults;
  }
}

export function saveFeesState(state: FeesModuleState): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(FEES_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
  notifyLocalModuleWrite('fees', state);
}

export function normalizeClassMatch(rawClass: string): string {
  const cleaned = rawClass.trim().toLowerCase();
  if (cleaned.startsWith('class ')) return cleaned;
  if (/^\d+$/.test(cleaned)) return `class ${cleaned}`;
  return cleaned;
}

export function findFeeStructureForStudent(
  structures: FeeStructureItem[],
  student: Student
): FeeStructureItem | undefined {
  const target = normalizeClassMatch(student.class);
  return (
    structures.find((s) => normalizeClassMatch(s.className) === target) || structures[0]
  );
}

export function formatBDPhoneForWhatsApp(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('880')) return digits;
  if (digits.startsWith('0')) return `88${digits}`;
  return `880${digits}`;
}

export function buildFeeReminderMessage(params: {
  studentName: string;
  admissionNo: string;
  classLabel: string;
  dueAmount: number;
  schoolName: string;
  dueDateLabel?: string;
}): string {
  const adminCfg = loadAdminConfig();
  const template =
    adminCfg.gateways.feeReminderTemplate ||
    'Assalamu Alaikum! Dear Guardian of {student}, tuition fee of BDT {amount} is due at {school}. Please pay via bKash/Nagad or school office before {due_date}.';

  const dueDateStr = params.dueDateLabel || 'the 10th of this month';
  const filled = template
    .replace(/\{student\}/gi, `${params.studentName} (${params.admissionNo}, ${params.classLabel})`)
    .replace(/\{amount\}/gi, `৳${params.dueAmount.toLocaleString()}`)
    .replace(/\{school\}/gi, params.schoolName)
    .replace(/\{due_date\}/gi, dueDateStr);

  const gatewayInfo: string[] = [];
  if (adminCfg.gateways.bkashEnabled && adminCfg.gateways.bkashMerchant) {
    gatewayInfo.push(`bKash: ${adminCfg.gateways.bkashMerchant}`);
  }
  if (adminCfg.gateways.nagadEnabled && adminCfg.gateways.nagadMerchant) {
    gatewayInfo.push(`Nagad: ${adminCfg.gateways.nagadMerchant}`);
  }

  return gatewayInfo.length > 0 ? `${filled}\n\nPayment Channels: ${gatewayInfo.join(' | ')}` : filled;
}

export function numberToWordsBDT(num: number): string {
  const n = Math.floor(Math.abs(num));
  if (n === 0) return 'Zero Taka Only';

  const ones = [
    '',
    'One',
    'Two',
    'Three',
    'Four',
    'Five',
    'Six',
    'Seven',
    'Eight',
    'Nine',
    'Ten',
    'Eleven',
    'Twelve',
    'Thirteen',
    'Fourteen',
    'Fifteen',
    'Sixteen',
    'Seventeen',
    'Eighteen',
    'Nineteen',
  ];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  const twoDigits = (v: number): string => {
    if (v < 20) return ones[v];
    return `${tens[Math.floor(v / 10)]}${v % 10 ? ' ' + ones[v % 10] : ''}`;
  };

  const threeDigits = (v: number): string => {
    const h = Math.floor(v / 100);
    const rem = v % 100;
    return `${h ? ones[h] + ' Hundred' : ''}${h && rem ? ' ' : ''}${rem ? twoDigits(rem) : ''}`;
  };

  const parts: string[] = [];
  const crore = Math.floor(n / 10000000);
  const lakh = Math.floor((n % 10000000) / 100000);
  const thousand = Math.floor((n % 100000) / 1000);
  const rest = n % 1000;

  if (crore) parts.push(`${twoDigits(crore)} Crore`);
  if (lakh) parts.push(`${twoDigits(lakh)} Lakh`);
  if (thousand) parts.push(`${twoDigits(thousand)} Thousand`);
  if (rest) parts.push(threeDigits(rest));

  return `${parts.join(' ')} Taka Only`;
}

export function getPaymentModeBadgeStyle(mode: FeePaymentMode): string {
  switch (mode) {
    case 'bKash':
      return 'bg-pink-500/15 text-pink-600 dark:text-pink-400 border-pink-500/30';
    case 'Nagad':
      return 'bg-orange-500/15 text-orange-600 dark:text-orange-400 border-orange-500/30';
    case 'Rocket':
      return 'bg-purple-500/15 text-purple-600 dark:text-purple-400 border-purple-500/30';
    case 'SSLCommerz':
    case 'Online':
      return 'bg-sky-500/15 text-sky-600 dark:text-sky-400 border-sky-500/30';
    case 'Bank':
      return 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 border-indigo-500/30';
    case 'MFS (bKash/Nagad)':
      return 'bg-fuchsia-500/15 text-fuchsia-600 dark:text-fuchsia-400 border-fuchsia-500/30';
    default:
      return 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30';
  }
}

export function getPaymentModePrintColors(mode: FeePaymentMode): { bg: string; fg: string; border: string } {
  switch (mode) {
    case 'bKash':
      return { bg: '#fdf2f8', fg: '#be185d', border: '#fbcfe8' };
    case 'Nagad':
      return { bg: '#fff7ed', fg: '#c2410c', border: '#fed7aa' };
    case 'Rocket':
      return { bg: '#faf5ff', fg: '#7e22ce', border: '#e9d5ff' };
    case 'SSLCommerz':
    case 'Online':
      return { bg: '#f0f9ff', fg: '#0369a1', border: '#bae6fd' };
    case 'Bank':
      return { bg: '#eef2ff', fg: '#4338ca', border: '#c7d2fe' };
    default:
      return { bg: '#ecfdf5', fg: '#047857', border: '#a7f3d0' };
  }
}

export const FEE_MONTH_OPTIONS: string[] = [
  'January 2026',
  'February 2026',
  'March 2026',
  'April 2026',
  'May 2026',
  'June 2026',
  'July 2026',
  'August 2026',
  'September 2026',
  'October 2026',
  'November 2026',
  'December 2026',
  'January 2027',
  'February 2027',
  'March 2027',
  'April 2027',
  'May 2027',
  'June 2027',
  'Session 2026-27',
];
