'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Wallet,
  Receipt,
  CreditCard,
  TrendingDown,
  FileSpreadsheet,
  Users,
  AlertCircle,
  Bell,
  ArrowRight,
  Zap,
  CheckCircle2,
  Briefcase,
  Sparkles,
} from 'lucide-react';
import { useAcademic } from '@/lib/academic-context';
import { onCloudModuleSync } from '@/lib/supabase/cloud-sync';
import { loadFinanceTransactions, FinanceTransaction } from '@/components/finance/finance-store';
import {
  computeNetPayable,
  getPayrollRecordForStaff,
  loadPayrollLedger,
  loadStaffList,
  PAYROLL_MONTHS,
  PayrollLedgerMap,
} from '@/components/staff/staff-store';
import { StaffMember } from '@/types';

function getGreeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Good Morning';
  if (h < 17) return 'Good Afternoon';
  return 'Good Evening';
}

export const AccountantDashboard: React.FC = () => {
  const {
    students,
    notices,
    schoolSettings,
    currentSession,
    currentUser,
    setActiveView,
    setSelectedStudent,
  } = useAcademic();

  const [transactions, setTransactions] = useState<FinanceTransaction[]>([]);
  const [staffMembers, setStaffMembers] = useState<StaffMember[]>([]);
  const [payrollLedger, setPayrollLedger] = useState<PayrollLedgerMap>({});

  const currentMonthLabel = useMemo(() => {
    const now = new Date();
    return `${PAYROLL_MONTHS[now.getMonth()] || 'April'} ${now.getFullYear()}`;
  }, []);

  useEffect(() => {
    const syncAll = () => {
      setTransactions(loadFinanceTransactions());
      setStaffMembers(loadStaffList());
      setPayrollLedger(loadPayrollLedger());
    };
    syncAll();
    return onCloudModuleSync(['finance', 'staff', 'payroll', 'fees', 'students'], syncAll);
  }, []);

  const feeStats = useMemo(() => {
    let totalFee = 0;
    let totalPaid = 0;
    let totalDue = 0;
    const defaulters: typeof students = [];
    for (const s of students) {
      if (s.status !== 'Active') continue;
      totalFee += s.fees.totalFee || 0;
      totalPaid += s.fees.paidAmount || 0;
      totalDue += s.fees.balance || 0;
      if (s.fees.balance > 0) defaulters.push(s);
    }
    defaulters.sort((a, b) => b.fees.balance - a.fees.balance);
    const rate = totalFee > 0 ? Math.round((totalPaid / totalFee) * 100) : 100;
    return { totalFee, totalPaid, totalDue, rate, defaulters };
  }, [students]);

  const financeStats = useMemo(() => {
    let expenses = 0;
    let otherIncome = 0;
    for (const tx of transactions) {
      if (tx.status === 'Rejected') continue;
      if (tx.type === 'expense') expenses += tx.amount || 0;
      else if (tx.category !== 'Fee Collection') otherIncome += tx.amount || 0;
    }
    const totalInflow = feeStats.totalPaid + otherIncome;
    const netSurplus = totalInflow - expenses;
    return { expenses, otherIncome, totalInflow, netSurplus };
  }, [transactions, feeStats.totalPaid]);

  const payrollStats = useMemo(() => {
    let totalNet = 0;
    let paidNet = 0;
    let pendingCount = 0;
    for (const st of staffMembers) {
      if (st.status === 'Resigned') continue;
      const rec = getPayrollRecordForStaff(payrollLedger, currentMonthLabel, st);
      const net = computeNetPayable(st, rec);
      totalNet += net;
      if (rec.status === 'Paid') paidNet += net;
      else pendingCount += 1;
    }
    const pct = totalNet > 0 ? Math.round((paidNet / totalNet) * 100) : 0;
    return { totalNet, paidNet, pendingNet: Math.max(0, totalNet - paidNet), pendingCount, pct };
  }, [staffMembers, payrollLedger, currentMonthLabel]);

  const activeNotices = useMemo(() => notices.filter((n) => !n.isArchived).slice(0, 4), [notices]);
  const recentVouchers = useMemo(() => transactions.slice(0, 5), [transactions]);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* 1. ROYAL EMERALD & GOLD ACCOUNTS HERO BANNER */}
      <div className="dark-card-preserve rounded-[30px] overflow-hidden border border-emerald-400/35 bg-gradient-to-br from-[#042322] via-[#063D3A] to-[#0A4D52] text-white shadow-xl relative">
        <div className="h-1.5 w-full bg-gradient-to-r from-amber-400 via-emerald-400 to-teal-300" />
        <div className="p-5 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-amber-400/20 text-amber-200 border border-amber-400/40 inline-flex items-center gap-1">
                <Sparkles className="w-3 h-3" />
                <span>Accountant &amp; Payroll Desk</span>
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-400/20 text-emerald-200 border border-emerald-300/35">
                Session {currentSession} • {currentMonthLabel}
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black tracking-tight">
              {getGreeting()}, {currentUser.name}
            </h1>
            <p className="text-xs text-emerald-100/85">
              {schoolSettings.schoolName} — Fee Collection, Vouchers, Ledger &amp; Monthly BDT Payroll
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 flex-shrink-0">
            <button
              type="button"
              onClick={() => setActiveView('quick-fee-collect')}
              className="px-4 py-2.5 rounded-full bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black flex items-center gap-1.5 shadow-md transition-colors"
            >
              <Zap className="w-4 h-4" />
              <span>Quick Collect Fee</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveView('salary-management')}
              className="px-4 py-2.5 rounded-full bg-white/15 hover:bg-white/20 text-white border border-white/25 text-xs font-black flex items-center gap-1.5 transition-colors"
            >
              <CreditCard className="w-4 h-4" />
              <span>Run Payroll</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveView('expenses')}
              className="px-4 py-2.5 rounded-full bg-white/10 hover:bg-white/15 text-white border border-white/20 text-xs font-bold flex items-center gap-1.5 transition-colors"
            >
              <TrendingDown className="w-4 h-4" />
              <span>Log Expense</span>
            </button>
          </div>
        </div>
      </div>

      {/* 2. 4 FINANCE & PAYROLL KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => setActiveView('fee-collection')}
          className="glass-panel rounded-3xl p-5 text-left border border-emerald-500/25 hover:border-emerald-400 transition-all space-y-2"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[var(--text-muted)]">Fee Collection</span>
            <span className="w-9 h-9 rounded-2xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center">
              <Wallet className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-black font-mono text-emerald-500">
            ৳{feeStats.totalPaid.toLocaleString()}
          </p>
          <p className="text-[11px] text-[var(--text-muted)]">
            {feeStats.rate}% of ৳{feeStats.totalFee.toLocaleString()} billed
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveView('whatsapp-reminder')}
          className="glass-panel rounded-3xl p-5 text-left border border-rose-500/25 hover:border-rose-400 transition-all space-y-2"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[var(--text-muted)]">Outstanding Dues</span>
            <span className="w-9 h-9 rounded-2xl bg-rose-500/15 text-rose-500 flex items-center justify-center">
              <AlertCircle className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-black font-mono text-rose-500">
            ৳{feeStats.totalDue.toLocaleString()}
          </p>
          <p className="text-[11px] text-[var(--text-muted)]">
            {feeStats.defaulters.length} students with pending balance
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveView('expenses')}
          className="glass-panel rounded-3xl p-5 text-left border border-amber-500/25 hover:border-amber-400 transition-all space-y-2"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[var(--text-muted)]">Recorded Expenses</span>
            <span className="w-9 h-9 rounded-2xl bg-amber-500/15 text-amber-500 flex items-center justify-center">
              <TrendingDown className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-black font-mono text-amber-500">
            ৳{financeStats.expenses.toLocaleString()}
          </p>
          <p className="text-[11px] text-[var(--text-muted)]">
            Net surplus: ৳{financeStats.netSurplus.toLocaleString()}
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveView('salary-management')}
          className="glass-panel rounded-3xl p-5 text-left border border-sky-500/25 hover:border-sky-400 transition-all space-y-2"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[var(--text-muted)]">
              Payroll ({currentMonthLabel.split(' ')[0]})
            </span>
            <span className="w-9 h-9 rounded-2xl bg-sky-500/15 text-sky-500 flex items-center justify-center">
              <Briefcase className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-black font-mono text-sky-500">{payrollStats.pct}% Paid</p>
          <p className="text-[11px] text-[var(--text-muted)]">
            {payrollStats.pendingCount} staff pending (৳{payrollStats.pendingNet.toLocaleString()})
          </p>
        </button>
      </div>

      {/* 3. QUICK FINANCE OPERATIONS LAUNCHER */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: 'Fee Desk', view: 'fee-collection', icon: Receipt, color: 'text-emerald-500' },
          { label: 'Due Reminders', view: 'whatsapp-reminder', icon: AlertCircle, color: 'text-rose-500' },
          { label: 'Expenses', view: 'expenses', icon: TrendingDown, color: 'text-amber-500' },
          { label: 'Financial Reports', view: 'financial-reports', icon: FileSpreadsheet, color: 'text-sky-500' },
          { label: 'Salary Payroll', view: 'salary-management', icon: CreditCard, color: 'text-violet-500' },
          { label: 'Students Ledger', view: 'all-students', icon: Users, color: 'text-teal-500' },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.view}
              type="button"
              onClick={() => setActiveView(item.view)}
              className="glass-panel rounded-2xl p-3.5 text-left hover:border-[var(--primary)] transition-all flex items-center justify-between gap-2"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Icon className={`w-4 h-4 flex-shrink-0 ${item.color}`} />
                <span className="text-xs font-bold text-[var(--text-main)] truncate">
                  {item.label}
                </span>
              </div>
              <ArrowRight className="w-3.5 h-3.5 text-[var(--text-muted)] flex-shrink-0" />
            </button>
          );
        })}
      </div>

      {/* 4. TOP FEE DEFAULTERS + RECENT VOUCHERS */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-black text-[var(--text-main)] flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-500" />
                <span>Priority Fee Dues Follow-Up</span>
              </h2>
              <p className="text-[11px] text-[var(--text-muted)]">
                Highest pending balances — click a student to collect fee or print challan
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveView('whatsapp-reminder')}
              className="text-[11px] font-bold text-[var(--primary)] hover:underline"
            >
              All Defaulters →
            </button>
          </div>

          {feeStats.defaulters.length === 0 ? (
            <div className="p-6 rounded-2xl border border-dashed border-emerald-400/35 bg-emerald-500/[0.04] text-center space-y-1">
              <CheckCircle2 className="w-7 h-7 text-emerald-500 mx-auto" />
              <p className="text-xs font-black text-[var(--text-main)]">Zero Pending Dues!</p>
            </div>
          ) : (
            <div className="space-y-2 text-xs max-h-64 overflow-y-auto ios-scroll pr-1">
              {feeStats.defaulters.slice(0, 6).map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => {
                    setSelectedStudent(st);
                    setActiveView('student-profile');
                  }}
                  className="w-full p-3 rounded-2xl bg-rose-500/[0.05] border border-rose-400/25 hover:border-rose-400 flex items-center justify-between gap-3 text-left transition-colors"
                >
                  <div className="min-w-0">
                    <p className="font-black text-[var(--text-main)] truncate">{st.name}</p>
                    <p className="text-[10.5px] font-mono text-[var(--text-muted)]">
                      Class {st.class} ({st.section}) • {st.admissionNo}
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-rose-600 text-white font-mono text-[10.5px] font-black flex-shrink-0">
                    ৳{st.fees.balance.toLocaleString()}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Recent Finance Vouchers */}
        <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-black text-[var(--text-main)] flex items-center gap-2">
                <FileSpreadsheet className="w-4 h-4 text-sky-500" />
                <span>Recent Vouchers &amp; Ledger Entries</span>
              </h2>
              <p className="text-[11px] text-[var(--text-muted)]">
                Latest campus income &amp; expense vouchers
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveView('expenses')}
              className="text-[11px] font-bold text-[var(--primary)] hover:underline"
            >
              Open Ledger →
            </button>
          </div>

          <div className="space-y-2 text-xs max-h-64 overflow-y-auto ios-scroll pr-1">
            {recentVouchers.map((tx) => (
              <div
                key={tx.id}
                className="p-3 rounded-2xl bg-black/[0.025] dark:bg-white/[0.04] border border-[var(--border-subtle)] flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="font-bold text-[var(--text-main)] truncate">{tx.title}</p>
                  <p className="text-[10.5px] font-mono text-[var(--text-muted)]">
                    {tx.ref} • {tx.date} • {tx.paymentMode}
                  </p>
                </div>
                <span
                  className={`font-mono font-black flex-shrink-0 ${
                    tx.type === 'income' ? 'text-emerald-500' : 'text-rose-500'
                  }`}
                >
                  {tx.type === 'income' ? '+' : '-'}৳{tx.amount.toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 5. CAMPUS CIRCULARS */}
      <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-black text-[var(--text-main)] flex items-center gap-2">
            <Bell className="w-4 h-4 text-amber-500" />
            <span>Campus Circulars &amp; Announcements</span>
          </h2>
          <button
            type="button"
            onClick={() => setActiveView('notices')}
            className="text-[11px] font-bold text-[var(--primary)] hover:underline"
          >
            Notice Board →
          </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
          {activeNotices.map((n) => (
            <button
              key={n.id}
              type="button"
              onClick={() => setActiveView('notices')}
              className="p-3 rounded-2xl bg-black/[0.025] dark:bg-white/[0.04] border border-[var(--border-subtle)] hover:border-[var(--primary)] text-left transition-colors"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="font-bold text-[var(--text-main)] truncate">{n.title}</p>
                <span className="text-[10px] font-mono text-[var(--text-muted)]">{n.date}</span>
              </div>
              <p className="text-[11px] text-[var(--text-muted)] line-clamp-1 mt-0.5">
                {n.content}
              </p>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
