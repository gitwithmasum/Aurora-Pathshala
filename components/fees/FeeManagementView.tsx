'use client';

import React, { useState } from 'react';
import { Receipt, Zap, MessageSquare, Trash2, CheckCircle2, AlertTriangle, ArrowRight } from 'lucide-react';
import { useAcademic } from '@/lib/academic-context';
import { QuickFeeCollectModal } from '@/components/fees/QuickFeeCollectModal';

export const FeeManagementView: React.FC = () => {
  const { students, currentSession, selectedStudent } = useAcademic();
  const [activeTab, setActiveTab] = useState<'structures' | 'collection' | 'defaulters' | 'reversals'>('collection');
  const [showCollectModal, setShowCollectModal] = useState(false);

  // Fee Defaulters list (Students with balance > 0)
  const defaulters = students.filter((s) => s.fees.balance > 0);

  const [reversalLog, setReversalLog] = useState([
    {
      id: 'rev-01',
      receiptNo: 'RCP-2027-099',
      studentName: 'Tanvir Ahmed',
      amount: 1000,
      reason: 'Incorrect bank deposit slip entry reversed by Chief Accountant',
      reversedBy: 'Admin (Super Administrator)',
      date: '2027-02-14',
    },
  ]);

  const handleSendWhatsAppReminder = (studentName: string, phone: string, due: number) => {
    alert(
      `WhatsApp Notification Sent to Guardian of ${studentName} (${phone}):\n\n"Dear Guardian, Please note that BDT ৳${due.toLocaleString()} is pending for Dream Valley Public School tuition. Kindly clear the dues before the deadline."`
    );
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header and Sub-tabs */}
      <div className="glass-panel rounded-3xl p-5 sm:p-7 relative overflow-hidden flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/25 to-transparent pointer-events-none" />
        <div>
          <h2 className="text-lg sm:text-xl font-black text-[var(--text-main)] flex items-center gap-2.5 tracking-tight">
            <Receipt className="w-5 h-5 text-[var(--primary)]" />
            <span>Fee & Financial Management</span>
          </h2>
          <p className="text-xs text-[var(--text-muted)] font-medium mt-0.5">
            Academic Session {currentSession} • Auditable Ledger & Real-time Due Collection
          </p>
        </div>

        {/* Tab Buttons */}
        <div className="flex items-center space-x-1.5 p-1.5 rounded-2xl bg-black/10 dark:bg-white/5 border border-[var(--border-subtle)] text-xs font-bold">
          <button
            onClick={() => setActiveTab('collection')}
            className={`px-3.5 py-1.5 rounded-xl transition-all ${
              activeTab === 'collection'
                ? 'bg-gradient-to-r from-[var(--primary)] to-teal-500 text-white shadow-md'
                : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
            }`}
          >
            Fee Collection
          </button>
          <button
            onClick={() => setActiveTab('defaulters')}
            className={`px-3.5 py-1.5 rounded-xl transition-all ${
              activeTab === 'defaulters'
                ? 'bg-gradient-to-r from-[var(--primary)] to-teal-500 text-white shadow-md'
                : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
            }`}
          >
            Defaulters ({defaulters.length})
          </button>
          <button
            onClick={() => setActiveTab('structures')}
            className={`px-3.5 py-1.5 rounded-xl transition-all ${
              activeTab === 'structures'
                ? 'bg-gradient-to-r from-[var(--primary)] to-teal-500 text-white shadow-md'
                : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
            }`}
          >
            Fee Structure
          </button>
          <button
            onClick={() => setActiveTab('reversals')}
            className={`px-3.5 py-1.5 rounded-xl transition-all ${
              activeTab === 'reversals'
                ? 'bg-gradient-to-r from-[var(--primary)] to-teal-500 text-white shadow-md'
                : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
            }`}
          >
            Reversal Logs
          </button>
        </div>
      </div>

      {/* TAB 1: Fee Collection */}
      {activeTab === 'collection' && (
        <div className="space-y-6">
          <div className="glass-panel rounded-3xl p-5 sm:p-6 flex items-center justify-between">
            <div>
              <h3 className="font-extrabold text-base text-[var(--text-main)]">Quick Fee Collection Counter</h3>
              <p className="text-xs text-[var(--text-muted)]">Select active student or enter receipt to record payment</p>
            </div>
            <button
              onClick={() => setShowCollectModal(true)}
              className="flex items-center space-x-2 px-5 py-2.5 rounded-2xl font-bold text-xs bg-gradient-to-r from-emerald-600 to-teal-500 text-white shadow-lg shadow-emerald-600/30"
            >
              <Zap className="w-4 h-4 fill-white" />
              <span>Collect Fee for {selectedStudent.name} (Due: ৳{selectedStudent.fees.balance})</span>
            </button>
          </div>

          {/* Recent Collections Table */}
          <div className="glass-panel rounded-3xl p-5 sm:p-6">
            <h3 className="font-bold text-sm text-[var(--text-main)] mb-3">All Institutional Fee Payments</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)] font-bold uppercase text-[10px]">
                    <th className="py-2.5 px-3">Receipt No</th>
                    <th className="py-2.5 px-3">Student Name</th>
                    <th className="py-2.5 px-3">Fee Head</th>
                    <th className="py-2.5 px-3">Amount (৳)</th>
                    <th className="py-2.5 px-3">Mode</th>
                    <th className="py-2.5 px-3">Date</th>
                    <th className="py-2.5 px-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {students.flatMap((s) => s.feeTransactions).map((tx) => (
                    <tr key={tx.id} className="hover:bg-black/5 dark:hover:bg-white/5">
                      <td className="py-2.5 px-3 font-mono font-bold text-[var(--primary)]">{tx.receiptNo}</td>
                      <td className="py-2.5 px-3 font-semibold text-[var(--text-main)]">{selectedStudent.name}</td>
                      <td className="py-2.5 px-3 text-[var(--text-main)]">{tx.feeType} ({tx.month})</td>
                      <td className="py-2.5 px-3 font-black text-emerald-600 dark:text-emerald-400">৳{tx.paid.toLocaleString()}</td>
                      <td className="py-2.5 px-3">
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-blue-500/15 text-blue-600">
                          {tx.mode}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-[var(--text-muted)]">{tx.date}</td>
                      <td className="py-2.5 px-3 text-right">
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-600 border border-emerald-500/30">
                          Verified
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Fee Defaulters */}
      {activeTab === 'defaulters' && (
        <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[var(--border-subtle)]">
            <div>
              <h3 className="font-extrabold text-base text-[var(--text-main)]">Outstanding Fee Defaulters List</h3>
              <p className="text-xs text-[var(--text-muted)]">Students with overdue balances exceeding grace period</p>
            </div>
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-rose-500/10 text-rose-500 border border-rose-500/20">
              Total Outstanding: ৳{defaulters.reduce((acc, s) => acc + s.fees.balance, 0).toLocaleString()}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)] font-bold uppercase text-[10px]">
                  <th className="py-2.5 px-3">Student</th>
                  <th className="py-2.5 px-3">Class & Sec</th>
                  <th className="py-2.5 px-3">Total Fee</th>
                  <th className="py-2.5 px-3">Paid</th>
                  <th className="py-2.5 px-3 font-black text-rose-500">Due Amount</th>
                  <th className="py-2.5 px-3">Guardian Phone</th>
                  <th className="py-2.5 px-3 text-right">Reminder Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {defaulters.map((s) => (
                  <tr key={s.id} className="hover:bg-black/5 dark:hover:bg-white/5">
                    <td className="py-2.5 px-3 font-bold text-[var(--text-main)]">{s.name} ({s.admissionNo})</td>
                    <td className="py-2.5 px-3">Class {s.class} ({s.section})</td>
                    <td className="py-2.5 px-3">৳{s.fees.totalFee.toLocaleString()}</td>
                    <td className="py-2.5 px-3 text-emerald-600">৳{s.fees.paidAmount.toLocaleString()}</td>
                    <td className="py-2.5 px-3 font-black text-rose-500">৳{s.fees.balance.toLocaleString()}</td>
                    <td className="py-2.5 px-3 font-mono">{s.contact}</td>
                    <td className="py-2.5 px-3 text-right">
                      <button
                        onClick={() => handleSendWhatsAppReminder(s.name, s.contact, s.fees.balance)}
                        className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/20 transition-all border border-emerald-500/30"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>Send WhatsApp</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: Fee Structures */}
      {activeTab === 'structures' && (
        <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
          <h3 className="font-extrabold text-base text-[var(--text-main)]">Institutional Fee Structure Matrix (Session {currentSession})</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            {[
              { class: 'Class 6 - 8 (Junior Section)', admission: 500, tuition: 3500, exam: 1000, lab: 500 },
              { class: 'Class 9 - 10 (Secondary SSC)', admission: 500, tuition: 5000, exam: 1500, lab: 1000 },
              { class: 'Class 11 - 12 (Higher Secondary)', admission: 800, tuition: 6500, exam: 2000, lab: 1500 },
            ].map((st, i) => (
              <div key={i} className="p-4 rounded-2xl bg-black/5 dark:bg-white/5 border border-[var(--border-subtle)] space-y-2">
                <h4 className="font-bold text-sm text-[var(--primary)]">{st.class}</h4>
                <div className="flex justify-between border-b pb-1">
                  <span className="text-[var(--text-muted)]">Admission Fee:</span>
                  <span className="font-semibold text-[var(--text-main)]">৳{st.admission}</span>
                </div>
                <div className="flex justify-between border-b pb-1">
                  <span className="text-[var(--text-muted)]">Monthly Tuition Fee:</span>
                  <span className="font-semibold text-[var(--text-main)]">৳{st.tuition}</span>
                </div>
                <div className="flex justify-between border-b pb-1">
                  <span className="text-[var(--text-muted)]">Examination Fee:</span>
                  <span className="font-semibold text-[var(--text-main)]">৳{st.exam}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--text-muted)]">Laboratory Fee:</span>
                  <span className="font-semibold text-[var(--text-main)]">৳{st.lab}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: Reversal Logs (Audited) */}
      {activeTab === 'reversals' && (
        <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center space-x-2 text-amber-500">
            <AlertTriangle className="w-5 h-5" />
            <h3 className="font-extrabold text-base text-[var(--text-main)]">Audited Payment Reversal Trail</h3>
          </div>
          <p className="text-xs text-[var(--text-muted)]">
            Rule 7: Ordinary users cannot silently delete completed payments. Every adjustment is logged with audit signature.
          </p>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)] font-bold uppercase text-[10px]">
                  <th className="py-2.5 px-3">Receipt No</th>
                  <th className="py-2.5 px-3">Student Name</th>
                  <th className="py-2.5 px-3">Reversed Amount</th>
                  <th className="py-2.5 px-3">Reason / Justification</th>
                  <th className="py-2.5 px-3">Authorized By</th>
                  <th className="py-2.5 px-3 text-right">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {reversalLog.map((r) => (
                  <tr key={r.id} className="hover:bg-black/5 dark:hover:bg-white/5">
                    <td className="py-2.5 px-3 font-mono font-bold text-rose-500">{r.receiptNo}</td>
                    <td className="py-2.5 px-3 font-semibold text-[var(--text-main)]">{r.studentName}</td>
                    <td className="py-2.5 px-3 font-bold text-rose-500">৳{r.amount.toLocaleString()}</td>
                    <td className="py-2.5 px-3 text-[var(--text-muted)]">{r.reason}</td>
                    <td className="py-2.5 px-3 font-semibold text-emerald-600">{r.reversedBy}</td>
                    <td className="py-2.5 px-3 text-right text-[var(--text-muted)]">{r.date}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* QUICK FEE COLLECT MODAL */}
      <QuickFeeCollectModal
        student={selectedStudent}
        isOpen={showCollectModal}
        onClose={() => setShowCollectModal(false)}
      />
    </div>
  );
};
