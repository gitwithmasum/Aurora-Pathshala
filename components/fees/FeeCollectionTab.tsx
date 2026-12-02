'use client';

import React, { useMemo, useState } from 'react';
import {
  Zap,
  Search,
  Download,
  Printer,
  MessageSquare,
  RotateCcw,
  AlertTriangle,
  X,
  CheckCircle2,
  Receipt,
} from 'lucide-react';
import { FeeTransaction, Student } from '@/types';
import { useAcademic } from '@/lib/academic-context';
import { GlassSelect } from '@/components/ui/GlassSelect';
import { GlassDatePicker } from '@/components/ui/GlassDatePicker';
import {
  FeeReversalRecord,
  formatBDPhoneForWhatsApp,
  getPaymentModeBadgeStyle,
} from '@/components/fees/fees-store';

interface Props {
  onOpenCollect: (student: Student, allowSwitch: boolean) => void;
  onOpenReceipt: (student: Student, tx: FeeTransaction) => void;
  onReverseTransaction: (student: Student, tx: FeeTransaction, record: FeeReversalRecord) => void;
}

interface EnrichedTransaction {
  student: Student;
  tx: FeeTransaction;
}

export const FeeCollectionTab: React.FC<Props> = ({
  onOpenCollect,
  onOpenReceipt,
  onReverseTransaction,
}) => {
  const { students, selectedStudent, currentUser, schoolSettings } = useAcademic();

  const [quickStudentId, setQuickStudentId] = useState<string>(selectedStudent.id);
  const [searchQuery, setSearchQuery] = useState('');
  const [classFilter, setClassFilter] = useState('All Classes');
  const [modeFilter, setModeFilter] = useState('All Modes');
  const [dateFilter, setDateFilter] = useState('');

  // Reversal confirmation modal state
  const [reversingTarget, setReversingTarget] = useState<EnrichedTransaction | null>(null);
  const [reverseReason, setReverseReason] = useState('');
  const [authorizedBy, setAuthorizedBy] = useState(`${currentUser.name} (Super Administrator)`);

  const pickedStudent = useMemo(
    () => students.find((s) => s.id === quickStudentId) || selectedStudent,
    [quickStudentId, selectedStudent, students]
  );

  // Correctly pair each transaction with its owning student (fixes the old selectedStudent.name bug!)
  const allTransactions: EnrichedTransaction[] = useMemo(() => {
    const list: EnrichedTransaction[] = [];
    for (const s of students) {
      for (const tx of s.feeTransactions) {
        list.push({ student: s, tx });
      }
    }
    return list.sort((a, b) => (b.tx.date || '').localeCompare(a.tx.date || ''));
  }, [students]);

  const classOptions = useMemo(() => {
    const unique = Array.from(new Set(students.map((s) => `Class ${s.class}`))).sort();
    return ['All Classes', ...unique];
  }, [students]);

  const modeOptions = [
    'All Modes',
    'Cash',
    'bKash',
    'Nagad',
    'Bank',
    'Rocket',
    'SSLCommerz',
    'Online',
    'MFS (bKash/Nagad)',
  ];

  const filteredTransactions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allTransactions.filter(({ student, tx }) => {
      if (classFilter !== 'All Classes' && `Class ${student.class}` !== classFilter) return false;
      if (modeFilter !== 'All Modes' && tx.mode !== modeFilter) return false;
      if (dateFilter && tx.date !== dateFilter) return false;
      if (!q) return true;
      return (
        tx.receiptNo.toLowerCase().includes(q) ||
        student.name.toLowerCase().includes(q) ||
        student.admissionNo.toLowerCase().includes(q) ||
        tx.feeType.toLowerCase().includes(q) ||
        (tx.referenceNo || '').toLowerCase().includes(q)
      );
    });
  }, [allTransactions, classFilter, modeFilter, dateFilter, searchQuery]);

  const handleExportCsv = () => {
    const headers = [
      'Receipt No',
      'Date',
      'Admission ID',
      'Student Name',
      'Class',
      'Fee Head',
      'Month',
      'Payment Mode',
      'Reference No',
      'Paid (BDT)',
      'Status',
    ];
    const rows = filteredTransactions.map(({ student, tx }) => [
      tx.receiptNo,
      tx.date,
      student.admissionNo,
      `"${student.name.replace(/"/g, '""')}"`,
      `Class ${student.class} (${student.section})`,
      `"${tx.feeType.replace(/"/g, '""')}"`,
      `"${tx.month}"`,
      tx.mode,
      tx.referenceNo || '',
      tx.paid,
      tx.status,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `fee-collections-${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleWhatsAppReceipt = (student: Student, tx: FeeTransaction) => {
    const phone = formatBDPhoneForWhatsApp(student.contact);
    const msg = [
      `*${schoolSettings.schoolName}* — Money Receipt`,
      `Receipt No: *${tx.receiptNo}*`,
      `Student: ${student.name} (${student.admissionNo}, Class ${student.class})`,
      `Fee Head: ${tx.feeType} (${tx.month})`,
      `Paid: *৳${tx.paid.toLocaleString()}* via ${tx.mode}`,
      `Remaining Balance: ৳${student.fees.balance.toLocaleString()}`,
    ].join('\n');
    const url = phone
      ? `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`
      : `https://wa.me/?text=${encodeURIComponent(msg)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleConfirmReversal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reversingTarget) return;
    const trimmedReason = reverseReason.trim();
    if (trimmedReason.length < 5) {
      alert('Please enter an audit justification (at least 5 characters).');
      return;
    }
    const { student, tx } = reversingTarget;
    const record: FeeReversalRecord = {
      id: `rev-${Date.now()}`,
      receiptNo: tx.receiptNo,
      studentId: student.id,
      studentName: student.name,
      admissionNo: student.admissionNo,
      classLabel: `Class ${student.class} (${student.section})`,
      amount: tx.paid,
      originalMode: tx.mode,
      originalDate: tx.date,
      reason: trimmedReason,
      authorizedBy: authorizedBy.trim() || currentUser.name,
      reversedAt: new Date().toLocaleString('en-GB', {
        year: 'numeric',
        month: 'short',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      }),
    };
    onReverseTransaction(student, tx, record);
    setReversingTarget(null);
    setReverseReason('');
  };

  return (
    <div className="space-y-6">
      {/* POS Quick Collection Desk */}
      <div className="glass-panel rounded-3xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <h3 className="font-black text-base text-[var(--text-main)] flex items-center gap-2">
            <Zap className="w-4 h-4 text-emerald-500" />
            <span>POS Fee Collection Counter</span>
          </h3>
          <p className="text-xs text-[var(--text-muted)]">
            Choose any student to collect multi-head fees, apply waivers, and print instant receipts
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1 lg:max-w-xl justify-end">
          <div className="flex-1 min-w-[230px]">
            <GlassSelect
              value={pickedStudent.id}
              onChange={setQuickStudentId}
              options={students.map((s) => ({
                value: s.id,
                label: `${s.name} (${s.admissionNo}) • Due ৳${s.fees.balance.toLocaleString()}`,
              }))}
              ariaLabel="Pick student for quick fee collection"
              className="w-full"
            />
          </div>
          <button
            type="button"
            onClick={() => onOpenCollect(pickedStudent, true)}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full font-extrabold text-xs bg-gradient-to-r from-emerald-600 to-teal-500 text-white shadow-lg shadow-emerald-600/25 hover:brightness-110 transition-all whitespace-nowrap"
          >
            <Zap className="w-4 h-4 fill-white" />
            <span>Collect Fee</span>
          </button>
        </div>
      </div>

      {/* Institutional Payments Ledger */}
      <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-black text-sm sm:text-base text-[var(--text-main)] flex items-center gap-2">
              <Receipt className="w-4 h-4 text-[var(--primary)]" />
              <span>All Institutional Fee Payments</span>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[var(--badge-bg)] text-[var(--primary)] border border-[var(--border-subtle)]">
                {filteredTransactions.length}
              </span>
            </h3>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              Verified receipts across all classes • Print dual-copy PDF, share via WhatsApp, or run audited reversal
            </p>
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold border border-[var(--border-subtle)] bg-black/5 dark:bg-white/5 text-[var(--text-main)] hover:border-[var(--primary)] transition-all"
          >
            <Download className="w-3.5 h-3.5 text-[var(--primary)]" />
            <span>Export CSV</span>
          </button>
        </div>

        {/* Filter Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Receipt, student, ID, Trx ID..."
              className="w-full pl-9 pr-3.5 py-2.5 rounded-2xl border border-[var(--border-subtle)] bg-black/5 dark:bg-white/5 text-xs text-[var(--text-main)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
            />
          </div>

          <GlassSelect
            value={classFilter}
            onChange={setClassFilter}
            options={classOptions}
            ariaLabel="Filter payments by class"
          />

          <GlassSelect
            value={modeFilter}
            onChange={setModeFilter}
            options={modeOptions}
            ariaLabel="Filter payments by payment channel"
          />

          <div className="flex items-center gap-2">
            <div className="flex-1">
              <GlassDatePicker
                value={dateFilter}
                onChange={setDateFilter}
                placeholder="Filter by date"
                ariaLabel="Filter payments by date"
                className="w-full"
              />
            </div>
            {dateFilter && (
              <button
                type="button"
                onClick={() => setDateFilter('')}
                className="p-2 rounded-full border border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-rose-500"
                title="Clear date filter"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto ios-scroll">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)] font-bold uppercase text-[10px] tracking-wider">
                <th className="py-3 px-3">Receipt No</th>
                <th className="py-3 px-3">Student</th>
                <th className="py-3 px-3">Fee Head &amp; Term</th>
                <th className="py-3 px-3">Channel</th>
                <th className="py-3 px-3">Date</th>
                <th className="py-3 px-3 text-right">Amount (৳)</th>
                <th className="py-3 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {filteredTransactions.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-[var(--text-muted)]">
                    No fee transactions match your current filters.
                  </td>
                </tr>
              ) : (
                filteredTransactions.map(({ student, tx }) => (
                  <tr
                    key={`${student.id}-${tx.id}`}
                    className="hover:bg-black/[0.03] dark:hover:bg-white/[0.03] transition-colors"
                  >
                    <td className="py-3 px-3">
                      <span className="font-mono font-extrabold text-[var(--primary)] block">
                        {tx.receiptNo}
                      </span>
                      {tx.referenceNo && (
                        <span className="text-[10px] font-mono text-[var(--text-muted)]">
                          Ref: {tx.referenceNo}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-3">
                      <p className="font-bold text-[var(--text-main)]">{student.name}</p>
                      <p className="text-[10px] text-[var(--text-muted)]">
                        {student.admissionNo} • Class {student.class} ({student.section})
                      </p>
                    </td>
                    <td className="py-3 px-3">
                      <p className="font-semibold text-[var(--text-main)]">{tx.feeType}</p>
                      <p className="text-[10px] text-[var(--text-muted)]">
                        {tx.month}
                        {tx.discount ? ` • Waiver −৳${tx.discount.toLocaleString()}` : ''}
                        {tx.lateFine ? ` • Fine +৳${tx.lateFine.toLocaleString()}` : ''}
                      </p>
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border ${getPaymentModeBadgeStyle(
                          tx.mode
                        )}`}
                      >
                        {tx.mode}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-[var(--text-muted)] font-mono">{tx.date}</td>
                    <td className="py-3 px-3 text-right">
                      <span className="font-mono font-black text-emerald-600 dark:text-emerald-400">
                        ৳{tx.paid.toLocaleString()}
                      </span>
                      <span className="block text-[9.5px] text-emerald-600/80 dark:text-emerald-400/80 font-bold">
                        <CheckCircle2 className="w-2.5 h-2.5 inline mr-0.5" />
                        Verified
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onOpenReceipt(student, tx)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[11px] font-bold bg-[var(--primary)]/15 text-[var(--primary)] border border-[var(--primary)]/30 hover:bg-[var(--primary)]/25 transition-all"
                          title="Preview & Print Official Receipt PDF"
                        >
                          <Printer className="w-3 h-3" />
                          <span>Receipt</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleWhatsAppReceipt(student, tx)}
                          className="p-1.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 hover:bg-emerald-500/25 transition-all"
                          title="Share receipt on WhatsApp"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setReversingTarget({ student, tx })}
                          className="p-1.5 rounded-full bg-rose-500/10 text-rose-500 border border-rose-500/25 hover:bg-rose-500/20 transition-all"
                          title="Audited Reversal / Void Payment"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Audited Payment Reversal Confirmation Modal */}
      {reversingTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-md animate-fade-in">
          <div className="glass-panel w-full max-w-md rounded-3xl p-6 border border-rose-500/30 shadow-2xl space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-rose-500/15 text-rose-500 flex items-center justify-center">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-[var(--text-main)]">
                    Audited Payment Reversal
                  </h3>
                  <p className="text-xs text-[var(--text-muted)]">
                    Receipt {reversingTarget.tx.receiptNo} • ৳
                    {reversingTarget.tx.paid.toLocaleString()}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setReversingTarget(null)}
                className="p-1.5 rounded-full hover:bg-black/10 dark:hover:bg-white/10 text-[var(--text-muted)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-xs text-[var(--text-main)] space-y-1">
              <p>
                Reversing this payment will restore{' '}
                <strong className="text-rose-500 font-mono">
                  ৳{reversingTarget.tx.paid.toLocaleString()}
                </strong>{' '}
                back to <strong>{reversingTarget.student.name}</strong>&apos;s balance and record an
                immutable entry in <strong>Reversal Logs</strong>.
              </p>
            </div>

            <form onSubmit={handleConfirmReversal} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-[var(--text-main)] mb-1">
                  Reason / Audit Justification *
                </label>
                <textarea
                  rows={3}
                  required
                  value={reverseReason}
                  onChange={(e) => setReverseReason(e.target.value)}
                  placeholder="e.g. Duplicate bKash entry / Wrong student account credited..."
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-[var(--border-subtle)] bg-black/5 dark:bg-white/5 text-[var(--text-main)] focus:outline-none focus:ring-2 focus:ring-rose-500"
                />
              </div>

              <div>
                <label className="block font-bold text-[var(--text-main)] mb-1">
                  Authorized By
                </label>
                <input
                  type="text"
                  value={authorizedBy}
                  onChange={(e) => setAuthorizedBy(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-2xl border border-[var(--border-subtle)] bg-black/5 dark:bg-white/5 text-[var(--text-main)] focus:outline-none focus:ring-2 focus:ring-rose-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setReversingTarget(null)}
                  className="px-4 py-2 rounded-full font-bold border border-[var(--border-subtle)] text-[var(--text-muted)]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full font-extrabold bg-rose-600 hover:bg-rose-700 text-white shadow-lg shadow-rose-600/25"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Confirm &amp; Log Reversal</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
