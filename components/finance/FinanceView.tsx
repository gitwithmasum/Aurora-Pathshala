'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  DollarSign,
  TrendingUp,
  Plus,
  ArrowUpRight,
  ArrowDownRight,
  FileSpreadsheet,
  Receipt,
} from 'lucide-react';
import { useAcademic } from '@/lib/academic-context';
import { onCloudModuleSync } from '@/lib/supabase/cloud-sync';
import {
  CategoryBudget,
  DEFAULT_BUDGETS,
  DEFAULT_TRANSACTIONS,
  FinanceTransaction,
  generateVoucherRef,
  loadCategoryBudgets,
  loadFinanceTransactions,
  saveCategoryBudgets,
  saveFinanceTransactions,
} from './finance-store';
import {
  PAYROLL_MONTHS,
  computeNetPayable,
  getPayrollRecordForStaff,
  loadPayrollLedger,
  loadStaffList,
} from '@/components/staff/staff-store';
import { ExpensesVouchersTab } from './ExpensesVouchersTab';
import { FinancialReportsTab } from './FinancialReportsTab';
import { IncomeExpenseTab } from './IncomeExpenseTab';
import { VoucherModal } from './VoucherModal';
import { VoucherPrintModal } from './VoucherPrintModal';

type FinanceTabKey = 'expenses' | 'reports' | 'comparison';

function viewToTab(view: string): FinanceTabKey {
  if (view === 'financial-reports') return 'reports';
  if (view === 'income-vs-expense') return 'comparison';
  return 'expenses';
}

function tabToView(tab: FinanceTabKey): string {
  if (tab === 'reports') return 'financial-reports';
  if (tab === 'comparison') return 'income-vs-expense';
  return 'expenses';
}

export const FinanceView: React.FC = () => {
  const { currentSession, schoolSettings, activeView, setActiveView } = useAcademic();

  const [transactions, setTransactions] = useState<FinanceTransaction[]>(DEFAULT_TRANSACTIONS);
  const [budgets, setBudgets] = useState<CategoryBudget[]>(DEFAULT_BUDGETS);
  const [hydrated, setHydrated] = useState(false);

  const [voucherModalOpen, setVoucherModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<FinanceTransaction | null>(null);
  const [printTx, setPrintTx] = useState<FinanceTransaction | null>(null);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);

  const activeTab: FinanceTabKey = viewToTab(activeView);

  useEffect(() => {
    setTransactions(loadFinanceTransactions());
    setBudgets(loadCategoryBudgets());
    setHydrated(true);
    return onCloudModuleSync(['finance', 'budgets'], () => {
      setTransactions(loadFinanceTransactions());
      setBudgets(loadCategoryBudgets());
    });
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    saveFinanceTransactions(transactions);
  }, [transactions, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    saveCategoryBudgets(budgets);
  }, [budgets, hydrated]);

  const totals = useMemo(() => {
    const income = transactions
      .filter((t) => t.type === 'income' && t.status !== 'Rejected')
      .reduce((acc, t) => acc + t.amount, 0);
    const expense = transactions
      .filter((t) => t.type === 'expense' && t.status !== 'Rejected')
      .reduce((acc, t) => acc + t.amount, 0);
    const surplus = income - expense;
    const margin = income > 0 ? Math.round((surplus / income) * 100) : 0;
    return { income, expense, surplus, margin };
  }, [transactions]);

  const handleSaveTx = (tx: FinanceTransaction) => {
    setTransactions((prev) => {
      const exists = prev.some((item) => item.id === tx.id);
      return exists ? prev.map((item) => (item.id === tx.id ? tx : item)) : [tx, ...prev];
    });
  };

  const handleDeleteTx = (id: string) => {
    setTransactions((prev) => prev.filter((item) => item.id !== id));
  };

  const handleToggleApproval = (id: string) => {
    setTransactions((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, status: item.status === 'Approved' ? 'Pending' : 'Approved' }
          : item
      )
    );
  };

  const handleUpdateBudget = (category: string, nextLimit: number) => {
    setBudgets((prev) =>
      prev.map((b) => (b.category === category ? { ...b, monthlyLimit: nextLimit } : b))
    );
  };

  const handleSyncPayroll = () => {
    const now = new Date();
    const monthLabel = `${PAYROLL_MONTHS[now.getMonth()] || 'April'} ${now.getFullYear()}`;
    const staffList = loadStaffList();
    const ledger = loadPayrollLedger();

    let paidTotal = 0;
    let paidCount = 0;
    staffList.forEach((st) => {
      const rec = getPayrollRecordForStaff(ledger, monthLabel, st);
      if (rec.status === 'Paid') {
        paidTotal += computeNetPayable(st, rec);
        paidCount += 1;
      }
    });

    if (paidTotal <= 0) {
      setSyncNotice(`No disbursed (Paid) staff salaries found for ${monthLabel} yet.`);
      setTimeout(() => setSyncNotice(null), 3500);
      return;
    }

    const syncId = `tx-payroll-${monthLabel.toLowerCase().replace(/\s+/g, '-')}`;
    const syncedVoucher: FinanceTransaction = {
      id: syncId,
      ref: `VCH-SAL-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}`,
      title: `Staff Payroll Sync (${monthLabel} — ${paidCount} Paid)`,
      type: 'expense',
      category: 'Payroll',
      amount: paidTotal,
      date: now.toISOString().slice(0, 10),
      paymentMode: 'Bank',
      status: 'Approved',
      payeeOrSource: `${paidCount} Disbursed Staff Members`,
      notes: `Auto-synced from Staff & Payroll Hub for ${monthLabel}.`,
      isSystemDerived: true,
    };

    setTransactions((prev) => {
      const exists = prev.some((t) => t.id === syncId);
      return exists
        ? prev.map((t) => (t.id === syncId ? syncedVoucher : t))
        : [syncedVoucher, ...prev];
    });

    setSyncNotice(`Synced ৳${paidTotal.toLocaleString()} (${paidCount} paid staff) from Staff Payroll into Cashbook!`);
    setTimeout(() => setSyncNotice(null), 3500);
  };

  const tabs: {
    id: FinanceTabKey;
    label: string;
    icon: React.ElementType;
    activeClass: string;
    iconClass: string;
  }[] = [
    {
      id: 'expenses',
      label: 'Expenses & Vouchers',
      icon: Receipt,
      activeClass: 'bg-rose-500/15 text-rose-400 border-rose-400/40',
      iconClass: 'text-rose-400',
    },
    {
      id: 'reports',
      label: 'Financial Reports',
      icon: FileSpreadsheet,
      activeClass: 'bg-sky-500/15 text-sky-400 border-sky-400/40',
      iconClass: 'text-sky-400',
    },
    {
      id: 'comparison',
      label: 'Income vs Expense',
      icon: TrendingUp,
      activeClass: 'bg-emerald-500/15 text-emerald-400 border-emerald-400/40',
      iconClass: 'text-emerald-400',
    },
  ];

  return (
    <div className="w-full space-y-6 animate-fade-in">
      {/* TOP HEADER + iOS SEGMENTED TAB BAR */}
      <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-full bg-gradient-to-tr from-emerald-500/20 via-teal-500/20 to-rose-500/20 border border-emerald-400/30 flex items-center justify-center text-emerald-400 flex-shrink-0 shadow-sm">
              <DollarSign className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h2 className="text-base sm:text-lg font-black text-[var(--text-main)] tracking-tight">
                  Finance & Institutional Ledger
                </h2>
                <span className="text-[10.5px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400">
                  Session {currentSession}
                </span>
              </div>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                Auditable vouchers, category budgets, treasury balances & cash flow analytics (BDT ৳)
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setEditingTx(null);
              setVoucherModalOpen(true);
            }}
            className="px-4 py-2 rounded-full bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white text-xs font-bold flex items-center gap-1.5 shadow-lg transition-all self-start md:self-center"
          >
            <Plus className="w-4 h-4" />
            <span>New Voucher</span>
          </button>
        </div>

        {/* iOS Segmented Capsule Tabs */}
        <div className="flex items-center gap-1.5 p-1.5 rounded-full bg-black/10 dark:bg-white/[0.04] border border-[var(--border-subtle)] overflow-x-auto ios-scroll">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveView(tabToView(tab.id))}
                className={`flex-1 min-w-max px-4 py-2 rounded-full text-xs font-bold transition-all flex items-center justify-center gap-2 border ${
                  isActive
                    ? `${tab.activeClass} shadow-sm`
                    : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-black/5 dark:hover:bg-white/5'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? tab.iconClass : 'opacity-75'}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3 SPACIOUS OVERVIEW KPI CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="glass-panel rounded-3xl p-5 sm:p-6 border border-emerald-500/25 bg-emerald-500/[0.04] space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-emerald-400">Total Institutional Revenue</span>
            <div className="w-8 h-8 rounded-full bg-emerald-500/15 flex items-center justify-center text-emerald-400">
              <ArrowUpRight className="w-4 h-4" />
            </div>
          </div>
          <h3 className="text-2xl sm:text-3xl font-black font-mono text-emerald-400">
            ৳{totals.income.toLocaleString()}
          </h3>
          <p className="text-[11px] text-[var(--text-muted)]">
            Reconciled tuition fees, admissions & other campus revenue
          </p>
        </div>

        <div className="glass-panel rounded-3xl p-5 sm:p-6 border border-rose-500/25 bg-rose-500/[0.04] space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-rose-400">Total Operating Expenses</span>
            <div className="w-8 h-8 rounded-full bg-rose-500/15 flex items-center justify-center text-rose-400">
              <ArrowDownRight className="w-4 h-4" />
            </div>
          </div>
          <h3 className="text-2xl sm:text-3xl font-black font-mono text-rose-400">
            ৳{totals.expense.toLocaleString()}
          </h3>
          <p className="text-[11px] text-[var(--text-muted)]">
            Salaries, utilities, labs, library & campus maintenance
          </p>
        </div>

        <div className="glass-panel rounded-3xl p-5 sm:p-6 border border-cyan-500/25 bg-cyan-500/[0.04] space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-cyan-400">Net Operating Surplus</span>
            <span className="text-[10.5px] font-mono font-black px-2.5 py-0.5 rounded-full bg-cyan-500/15 text-cyan-400">
              {totals.margin}% Margin
            </span>
          </div>
          <h3 className="text-2xl sm:text-3xl font-black font-mono text-cyan-400">
            {totals.surplus >= 0 ? '' : '-'}৳{Math.abs(totals.surplus).toLocaleString()}
          </h3>
          <p className="text-[11px] text-[var(--text-muted)]">
            Net fiscal balance across Bank, Cash, bKash & Nagad
          </p>
        </div>
      </div>

      {/* ACTIVE TAB WORKSPACE */}
      {activeTab === 'expenses' && (
        <ExpensesVouchersTab
          transactions={transactions}
          onEditTx={(tx) => {
            setEditingTx(tx);
            setVoucherModalOpen(true);
          }}
          onDeleteTx={handleDeleteTx}
          onToggleApproval={handleToggleApproval}
          onPrintTx={(tx) => setPrintTx(tx)}
          onSyncPayroll={handleSyncPayroll}
          syncNotice={syncNotice}
        />
      )}

      {activeTab === 'reports' && (
        <FinancialReportsTab
          transactions={transactions}
          budgets={budgets}
          schoolSettings={schoolSettings}
          currentSession={currentSession}
          onUpdateBudget={handleUpdateBudget}
        />
      )}

      {activeTab === 'comparison' && (
        <IncomeExpenseTab transactions={transactions} currentSession={currentSession} />
      )}

      {/* MODALS */}
      <VoucherModal
        isOpen={voucherModalOpen}
        editingTx={editingTx}
        suggestedExpenseRef={generateVoucherRef('expense', transactions)}
        suggestedIncomeRef={generateVoucherRef('income', transactions)}
        onClose={() => {
          setVoucherModalOpen(false);
          setEditingTx(null);
        }}
        onSave={handleSaveTx}
      />

      <VoucherPrintModal
        tx={printTx}
        schoolSettings={schoolSettings}
        currentSession={currentSession}
        onClose={() => setPrintTx(null)}
      />
    </div>
  );
};
