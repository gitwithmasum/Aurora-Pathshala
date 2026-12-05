'use client';

import { StaffMember } from '@/types';
import { sampleStaffList } from '@/lib/data/initial-data';
import { notifyLocalModuleWrite } from '@/lib/supabase/cloud-sync';

export type PaymentStatus = 'Paid' | 'Pending' | 'Partial';
export type PayrollMode = 'Bank' | 'bKash' | 'Nagad' | 'Cash';

export interface MonthlyPayrollRecord {
  bonus: number;
  extraDeduction: number;
  status: PaymentStatus;
  paymentMode: PayrollMode;
  paidDate?: string;
}

// Keyed by `${monthKey}::${staffId}`, e.g. "April 2026::stf-001"
export type PayrollLedgerMap = Record<string, MonthlyPayrollRecord>;

export const STAFF_STORAGE_KEY = 'aurora-pathshala-staff-v1';
export const PAYROLL_STORAGE_KEY = 'aurora-pathshala-payroll-v1';

export const PAYROLL_MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export const STAFF_DEPARTMENTS = [
  'Science & Math',
  'Languages',
  'Humanities',
  'Commerce',
  'Accounts',
  'Administration',
  'ICT & Lab',
  'Support Staff',
];

export function loadStaffList(): StaffMember[] {
  if (typeof window === 'undefined') return sampleStaffList;
  try {
    const raw = localStorage.getItem(STAFF_STORAGE_KEY);
    if (!raw) return sampleStaffList;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : sampleStaffList;
  } catch {
    return sampleStaffList;
  }
}

export function saveStaffList(list: StaffMember[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STAFF_STORAGE_KEY, JSON.stringify(list));
  } catch {
    // Ignore quota errors
  }
  notifyLocalModuleWrite('staff', list);
}

export function loadPayrollLedger(): PayrollLedgerMap {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(PAYROLL_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function savePayrollLedger(ledger: PayrollLedgerMap): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(PAYROLL_STORAGE_KEY, JSON.stringify(ledger));
  } catch {
    // Ignore quota errors
  }
  notifyLocalModuleWrite('payroll', ledger);
}

export function getPayrollKey(monthLabel: string, staffId: string): string {
  return `${monthLabel}::${staffId}`;
}

export function getPayrollRecordForStaff(
  ledger: PayrollLedgerMap,
  monthLabel: string,
  staff: StaffMember
): MonthlyPayrollRecord {
  const existing = ledger[getPayrollKey(monthLabel, staff.id)];
  if (existing) return existing;
  return {
    bonus: 0,
    extraDeduction: 0,
    status: staff.id === 'stf-001' || staff.id === 'stf-003' ? 'Paid' : 'Pending',
    paymentMode: staff.paymentMethod || 'Bank',
    paidDate: staff.id === 'stf-001' || staff.id === 'stf-003' ? new Date().toISOString().slice(0, 10) : undefined,
  };
}

export function computeNetPayable(staff: StaffMember, record: MonthlyPayrollRecord): number {
  return Math.max(
    0,
    staff.basicSalary + staff.allowances + record.bonus - staff.deductions - record.extraDeduction
  );
}

export function generateNextEmployeeId(staffList: StaffMember[]): string {
  const nums = staffList
    .map((s) => {
      const m = s.employeeId.match(/\d+/);
      return m ? parseInt(m[0], 10) : 100;
    })
    .filter((n) => !Number.isNaN(n));
  const max = nums.length > 0 ? Math.max(...nums) : 100;
  return `EMP-${max + 1}`;
}
