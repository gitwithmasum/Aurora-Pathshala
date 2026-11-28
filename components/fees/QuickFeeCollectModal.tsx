'use client';

import React, { useState } from 'react';
import { X, CheckCircle2, Zap } from 'lucide-react';
import { Student, FeeTransaction } from '@/types';
import { useAcademic } from '@/lib/academic-context';

interface Props {
  student: Student;
  isOpen: boolean;
  onClose: () => void;
}

export const QuickFeeCollectModal: React.FC<Props> = ({ student, isOpen, onClose }) => {
  const { updateStudent } = useAcademic();
  const [feeType, setFeeType] = useState('Tuition Fee');
  const [month, setMonth] = useState('May 2027');
  const [amount, setAmount] = useState<number>(student.fees.balance > 1000 ? 1000 : student.fees.balance);
  const [paymentMode, setPaymentMode] = useState<'Cash' | 'Bank' | 'Online' | 'MFS (bKash/Nagad)'>('Cash');
  const [isSuccess, setIsSuccess] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (amount <= 0) {
      alert('Please enter a valid amount.');
      return;
    }

    const receiptNo = `RCP-2027-${Math.floor(100 + Math.random() * 900)}`;
    const newTx: FeeTransaction = {
      id: `tx-${Date.now()}`,
      receiptNo,
      feeType,
      month,
      amount,
      paid: amount,
      balance: Math.max(0, student.fees.balance - amount),
      date: new Date().toISOString().split('T')[0],
      mode: paymentMode,
      status: 'Paid',
    };

    const newPaidTotal = student.fees.paidAmount + amount;
    const newBalance = Math.max(0, student.fees.totalFee - newPaidTotal);

    const updatedStudent: Student = {
      ...student,
      fees: {
        ...student.fees,
        paidAmount: newPaidTotal,
        balance: newBalance,
      },
      feeTransactions: [newTx, ...student.feeTransactions],
    };

    updateStudent(updatedStudent);
    setIsSuccess(true);
    setTimeout(() => {
      setIsSuccess(false);
      onClose();
    }, 1200);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
      <div className="glass-panel w-full max-w-md rounded-3xl p-6 shadow-2xl border border-[var(--border-subtle)] relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-full hover:bg-black/10 dark:hover:bg-white/10 text-[var(--text-muted)]"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center space-x-2.5 mb-4">
          <div className="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
            <Zap className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[var(--text-main)]">Quick Fee Collection</h2>
            <p className="text-xs text-[var(--text-muted)]">Instant payment entry with receipt</p>
          </div>
        </div>

        {isSuccess ? (
          <div className="text-center py-8 space-y-3">
            <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto animate-bounce" />
            <h3 className="text-base font-bold text-[var(--text-main)]">Payment Collected Successfully!</h3>
            <p className="text-xs text-[var(--text-muted)]">Receipt generated and student balance updated.</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            {/* Student Summary Banner */}
            <div className="p-3 rounded-2xl bg-[var(--badge-bg)] border border-[var(--border-subtle)] flex items-center justify-between">
              <div>
                <p className="font-bold text-[var(--text-main)]">{student.name}</p>
                <p className="text-[10px] text-[var(--text-muted)]">
                  ID: {student.admissionNo} • Class {student.class} ({student.section})
                </p>
              </div>
              <div className="text-right">
                <span className="text-[10px] text-[var(--text-muted)] block">Current Due</span>
                <span className="font-extrabold text-sm text-rose-500">৳{student.fees.balance.toLocaleString()}</span>
              </div>
            </div>

            <div>
              <label className="block font-semibold mb-1 text-[var(--text-main)]">Fee Head</label>
              <select
                value={feeType}
                onChange={(e) => setFeeType(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] focus:ring-2 focus:ring-[var(--primary)]"
              >
                <option value="Tuition Fee">Tuition Fee</option>
                <option value="Admission Fee">Admission Fee</option>
                <option value="Exam Fee">Exam Fee</option>
                <option value="Transport Fee">Transport Fee</option>
                <option value="Laboratory Fee">Laboratory Fee</option>
                <option value="Others">Others</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold mb-1 text-[var(--text-main)]">Month / Term</label>
              <input
                type="text"
                value={month}
                onChange={(e) => setMonth(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] focus:ring-2 focus:ring-[var(--primary)]"
                placeholder="e.g. May 2027"
              />
            </div>

            <div>
              <label className="block font-semibold mb-1 text-[var(--text-main)]">Collection Amount (BDT ৳)</label>
              <input
                type="number"
                value={amount}
                onChange={(e) => setAmount(Number(e.target.value))}
                max={student.fees.balance}
                className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] font-bold text-sm focus:ring-2 focus:ring-[var(--primary)]"
              />
            </div>

            <div>
              <label className="block font-semibold mb-1 text-[var(--text-main)]">Payment Mode</label>
              <div className="grid grid-cols-2 gap-2">
                {(['Cash', 'Bank', 'Online', 'MFS (bKash/Nagad)'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setPaymentMode(mode)}
                    className={`py-2 px-3 rounded-xl border text-xs font-semibold transition-all ${
                      paymentMode === mode
                        ? 'bg-[var(--primary)] text-white border-[var(--primary)] shadow-sm'
                        : 'border-[var(--border-subtle)] text-[var(--text-main)] hover:bg-black/5 dark:hover:bg-white/10'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-2 flex items-center justify-end space-x-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl border border-[var(--border-subtle)] text-[var(--text-muted)] hover:bg-black/5 dark:hover:bg-white/10"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg shadow-emerald-600/30 transition-all flex items-center space-x-1.5"
              >
                <Zap className="w-3.5 h-3.5" />
                <span>Confirm & Collect ৳{amount.toLocaleString()}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
