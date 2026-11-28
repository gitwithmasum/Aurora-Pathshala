'use client';

import React, { useState } from 'react';
import { DollarSign, TrendingUp, TrendingDown, Plus, FileText, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { useAcademic } from '@/lib/academic-context';

export const FinanceView: React.FC = () => {
  const { currentSession } = useAcademic();
  const [showAddVoucher, setShowAddVoucher] = useState(false);

  const transactions = [
    { id: 'tx-01', title: 'Student Tuition Fees (Monthly Total)', type: 'income', category: 'Fee Collection', amount: 1610000, date: '2027-05-10', ref: 'FEE-MAY-2027', isFeeDerived: true },
    { id: 'tx-02', title: 'Staff Monthly Salary Disbursement', type: 'expense', category: 'Payroll', amount: 820000, date: '2027-05-01', ref: 'VCH-SAL-0527' },
    { id: 'tx-03', title: 'Science Laboratory Chemicals & Glassware', type: 'expense', category: 'Lab Equipment', amount: 45000, date: '2027-05-08', ref: 'VCH-LAB-901' },
    { id: 'tx-04', title: 'Campus High-Speed Fiber Internet & Utilities', type: 'expense', category: 'Utilities', amount: 28500, date: '2027-05-12', ref: 'VCH-UTL-441' },
    { id: 'tx-05', title: 'Library New Curriculum Reference Books', type: 'expense', category: 'Library', amount: 35000, date: '2027-05-15', ref: 'VCH-LIB-102' },
  ];

  const totalIncome = transactions.filter((t) => t.type === 'income').reduce((acc, t) => acc + t.amount, 0);
  const totalExpense = transactions.filter((t) => t.type === 'expense').reduce((acc, t) => acc + t.amount, 0);
  const netSurplus = totalIncome - totalExpense;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="glass-panel rounded-3xl p-5 sm:p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <h2 className="text-lg sm:text-xl font-black text-[var(--text-main)] flex items-center gap-2">
            <DollarSign className="w-5 h-5 text-[var(--primary)]" />
            <span>School Finance & Cashbook</span>
          </h2>
          <p className="text-xs text-[var(--text-muted)]">
            Auditable Institutional General Ledger • Session {currentSession}
          </p>
        </div>

        <button
          onClick={() => alert('New voucher entry dialog opened.')}
          className="flex items-center space-x-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[var(--primary)] text-white hover:bg-[var(--primary-hover)] shadow-md"
        >
          <Plus className="w-4 h-4" />
          <span>Add Expense Voucher</span>
        </button>
      </div>

      {/* 3 Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="glass-panel rounded-3xl p-5 border border-emerald-500/20 bg-emerald-500/5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">Total Institutional Revenue</span>
            <ArrowUpRight className="w-4 h-4 text-emerald-500" />
          </div>
          <h3 className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-2">৳{totalIncome.toLocaleString()}</h3>
          <p className="text-[10px] text-[var(--text-muted)] mt-1">Includes reconciled student fee collections without double counting</p>
        </div>

        <div className="glass-panel rounded-3xl p-5 border border-rose-500/20 bg-rose-500/5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-rose-500">Total Operating Expenses</span>
            <ArrowDownRight className="w-4 h-4 text-rose-500" />
          </div>
          <h3 className="text-2xl font-black text-rose-500 mt-2">৳{totalExpense.toLocaleString()}</h3>
          <p className="text-[10px] text-[var(--text-muted)] mt-1">Salaries, utilities, maintenance, lab & library supplies</p>
        </div>

        <div className="glass-panel rounded-3xl p-5 border border-teal-500/20 bg-teal-500/5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-teal-600 dark:text-teal-400">Net Operating Surplus</span>
            <TrendingUp className="w-4 h-4 text-teal-500" />
          </div>
          <h3 className="text-2xl font-black text-teal-600 dark:text-teal-400 mt-2">৳{netSurplus.toLocaleString()}</h3>
          <p className="text-[10px] text-[var(--text-muted)] mt-1">Net fiscal balance for the current period</p>
        </div>
      </div>

      {/* Transactions Table */}
      <div className="glass-panel rounded-3xl p-5 sm:p-6">
        <h3 className="font-extrabold text-sm text-[var(--text-main)] mb-3">Institutional Transaction Vouchers</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)] font-bold uppercase text-[10px]">
                <th className="py-2.5 px-3">Voucher Ref</th>
                <th className="py-2.5 px-3">Description</th>
                <th className="py-2.5 px-3">Category</th>
                <th className="py-2.5 px-3">Date</th>
                <th className="py-2.5 px-3 text-right">Amount (৳)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {transactions.map((tx) => (
                <tr key={tx.id} className="hover:bg-black/5 dark:hover:bg-white/5">
                  <td className="py-2.5 px-3 font-mono font-bold text-[var(--primary)]">{tx.ref}</td>
                  <td className="py-2.5 px-3 font-medium text-[var(--text-main)]">{tx.title}</td>
                  <td className="py-2.5 px-3">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-black/5 dark:bg-white/5 border border-[var(--border-subtle)]">
                      {tx.category}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-[var(--text-muted)]">{tx.date}</td>
                  <td className={`py-2.5 px-3 text-right font-black ${
                    tx.type === 'income' ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'
                  }`}>
                    {tx.type === 'income' ? '+' : '-'}৳{tx.amount.toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
