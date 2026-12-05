'use client';

import { notifyLocalModuleWrite } from '@/lib/supabase/cloud-sync';

export type TxType = 'income' | 'expense';
export type PaymentChannel = 'Bank' | 'Cash' | 'bKash' | 'Nagad';
export type ApprovalStatus = 'Approved' | 'Pending' | 'Rejected';

export interface FinanceTransaction {
  id: string;
  ref: string;
  title: string;
  type: TxType;
  category: string;
  amount: number;
  date: string;
  paymentMode: PaymentChannel;
  status: ApprovalStatus;
  payeeOrSource: string;
  notes?: string;
  receiptImageUrl?: string;
  isSystemDerived?: boolean;
}

export interface CategoryBudget {
  category: string;
  monthlyLimit: number;
}

export const FINANCE_STORAGE_KEY = 'aurora-pathshala-finance-v1';
export const BUDGETS_STORAGE_KEY = 'aurora-pathshala-budgets-v1';

export const EXPENSE_CATEGORIES = [
  'Payroll',
  'Utilities',
  'Lab Equipment',
  'Library',
  'Campus Maintenance',
  'Events & Sports',
  'Transport & Fuel',
  'Office Supplies',
];

export const INCOME_CATEGORIES = [
  'Fee Collection',
  'Admission & Forms',
  'Exam & Lab Fees',
  'Book & Uniform Sales',
  'Govt Grant / Donation',
  'Other Revenue',
];

export const DEFAULT_TRANSACTIONS: FinanceTransaction[] = [
  {
    id: 'tx-01',
    ref: 'INC-2026-101',
    title: 'Student Tuition Fees (Monthly Reconciled)',
    type: 'income',
    category: 'Fee Collection',
    amount: 1610000,
    date: '2026-04-10',
    paymentMode: 'Bank',
    status: 'Approved',
    payeeOrSource: 'Fee Collection Counter & Online',
    notes: 'Reconciled student tuition inflows without double counting.',
    isSystemDerived: true,
  },
  {
    id: 'tx-02',
    ref: 'INC-2026-102',
    title: 'New Admission & Enrollment Forms',
    type: 'income',
    category: 'Admission & Forms',
    amount: 185000,
    date: '2026-04-06',
    paymentMode: 'bKash',
    status: 'Approved',
    payeeOrSource: 'Admission Desk',
    notes: 'Session admission forms & enrollment processing fees.',
  },
  {
    id: 'tx-03',
    ref: 'VCH-2026-201',
    title: 'Staff Monthly Salary Disbursement',
    type: 'expense',
    category: 'Payroll',
    amount: 820000,
    date: '2026-04-01',
    paymentMode: 'Bank',
    status: 'Approved',
    payeeOrSource: 'Faculty & Admin Staff',
    notes: 'Direct bank credit & MFS payroll transfer for active staff.',
  },
  {
    id: 'tx-04',
    ref: 'VCH-2026-202',
    title: 'Science Laboratory Chemicals & Glassware',
    type: 'expense',
    category: 'Lab Equipment',
    amount: 45000,
    date: '2026-04-08',
    paymentMode: 'Bank',
    status: 'Approved',
    payeeOrSource: 'Dhaka Scientific Supplies Ltd.',
    notes: 'Physics & Chemistry practical lab replenishment for Class 9–10.',
  },
  {
    id: 'tx-05',
    ref: 'VCH-2026-203',
    title: 'Campus Fiber Internet, Electricity & Water',
    type: 'expense',
    category: 'Utilities',
    amount: 34500,
    date: '2026-04-12',
    paymentMode: 'Nagad',
    status: 'Approved',
    payeeOrSource: 'DESCO / WASA / ISP',
    notes: 'Monthly campus utility bills.',
  },
  {
    id: 'tx-06',
    ref: 'VCH-2026-204',
    title: 'Library New Curriculum Reference Books',
    type: 'expense',
    category: 'Library',
    amount: 38000,
    date: '2026-04-14',
    paymentMode: 'Cash',
    status: 'Approved',
    payeeOrSource: 'Nilkhet Academic Book House',
    notes: 'NCTB & English Version reference editions.',
  },
  {
    id: 'tx-07',
    ref: 'VCH-2026-205',
    title: 'Smart Classroom Projector & AC Servicing',
    type: 'expense',
    category: 'Campus Maintenance',
    amount: 26500,
    date: '2026-04-16',
    paymentMode: 'bKash',
    status: 'Pending',
    payeeOrSource: 'Metro Tech Services',
    notes: 'Awaiting Principal approval before final settlement.',
  },
];

export const DEFAULT_BUDGETS: CategoryBudget[] = [
  { category: 'Payroll', monthlyLimit: 900000 },
  { category: 'Utilities', monthlyLimit: 45000 },
  { category: 'Lab Equipment', monthlyLimit: 60000 },
  { category: 'Library', monthlyLimit: 40000 },
  { category: 'Campus Maintenance', monthlyLimit: 50000 },
  { category: 'Events & Sports', monthlyLimit: 35000 },
];

export function loadFinanceTransactions(): FinanceTransaction[] {
  if (typeof window === 'undefined') return DEFAULT_TRANSACTIONS;
  try {
    const raw = localStorage.getItem(FINANCE_STORAGE_KEY);
    if (!raw) return DEFAULT_TRANSACTIONS;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_TRANSACTIONS;
  } catch {
    return DEFAULT_TRANSACTIONS;
  }
}

export function saveFinanceTransactions(list: FinanceTransaction[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(FINANCE_STORAGE_KEY, JSON.stringify(list));
  } catch {
    // Ignore quota errors
  }
  notifyLocalModuleWrite('finance', list);
}

export function loadCategoryBudgets(): CategoryBudget[] {
  if (typeof window === 'undefined') return DEFAULT_BUDGETS;
  try {
    const raw = localStorage.getItem(BUDGETS_STORAGE_KEY);
    if (!raw) return DEFAULT_BUDGETS;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_BUDGETS;
  } catch {
    return DEFAULT_BUDGETS;
  }
}

export function saveCategoryBudgets(budgets: CategoryBudget[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(BUDGETS_STORAGE_KEY, JSON.stringify(budgets));
  } catch {
    // Ignore quota errors
  }
  notifyLocalModuleWrite('budgets', budgets);
}

export function generateVoucherRef(type: TxType, list: FinanceTransaction[]): string {
  const year = new Date().getFullYear();
  const prefix = type === 'income' ? `INC-${year}-` : `VCH-${year}-`;
  const maxNum = list.reduce((max, item) => {
    const match = item.ref.match(/(\d+)$/);
    const n = match ? parseInt(match[1], 10) : 100;
    return Math.max(max, Number.isNaN(n) ? 100 : n);
  }, 205);
  return `${prefix}${maxNum + 1}`;
}
