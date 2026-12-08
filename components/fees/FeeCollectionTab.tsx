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
import { useAuth } from '@/lib/auth-context';
import { getRoleBadgeLabel } from '@/lib/rbac';
import { GlassSelect } from '@/components/ui/GlassSelect';
import { GlassDatePicker } from '@/components/ui/GlassDatePicker';
import { loadAdminConfig } from '@/components/settings/admin-store';
import {
  FeeReversalRecord,
  getPaymentModeBadgeStyle,
} from '@/components/fees/fees-store';
import { openWhatsAppReceipt, printThermalPosSlip } from '@/lib/fee-receipt-pos';

interface Props {
  canReverseFees?: boolean;
  onOpenCollect: (student: Student, allowSwitch: boolean) => void;
  onOpenReceipt: (student: Student, tx: FeeTransaction) => void;
  onReverseTransaction: (student: Student, tx: FeeTransaction, record: FeeReversalRecord) => void;
}

interface EnrichedTransaction {
  student: Student;
  tx: FeeTransaction;
}

const PILL_TRIGGER_CLASS =
  'w-full px-3.5 py-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] text-xs font-semibold';

export const FeeCollectionTab: React.FC<Props> = ({
  canReverseFees = true,
  onOpenCollect,
  onOpenReceipt,
  onReverseTransaction,
}) => {
  const { students, selectedStudent, currentUser, schoolSettings, currentSession } = useAcademic();
  const { activeSchool } = useAuth();
  const adminCfg = useMemo(() => loadAdminConfig(), []);

  // Smart POS Bar filters: Medium + Class + Section
  const [posMedium, setPosMedium] = useState<string>('All Mediums');
  const [posClass, setPosClass] = useState<string>('All Classes');
  const [posSection, setPosSection] = useState<string>('All');
  const [quickStudentId, setQuickStudentId] = useState<string>(selectedStudent.id);
  const [searchQuery, setSearchQuery] = useState('');
  const [classFilter, setClassFilter] = useState('All Classes');
  const [modeFilter, setModeFilter] = useState('All Modes');
  const [dateFilter, setDateFilter] = useState('');

  // Reversal confirmation modal state
  const [reversingTarget, setReversingTarget] = useState<EnrichedTransaction | null>(null);
  const [reverseReason, setReverseReason] = useState('');
  const [authorizedBy, setAuthorizedBy] = useState(
    `${currentUser.name} (${getRoleBadgeLabel(currentUser.role)})`
  );

  const posMediumOptions = useMemo(() => {
    const fromCfg = (adminCfg.mediums || []).filter(Boolean);
    const fromStudents = students.map((s) => s.medium || 'Bangla Medium').filter(Boolean);
    return ['All Mediums', ...Array.from(new Set([...fromCfg, ...fromStudents]))];
  }, [adminCfg.mediums, students]);

  const posSectionOptions = useMemo(() => {
    const secs = Array.from(new Set(students.map((s) => s.section).filter(Boolean))).sort();
    return [
      { value: 'All', label: 'All Sec' },
      ...(secs.length > 0 ? secs : ['A', 'B', 'C']).map((sec) => ({
        value: sec,
        label: `Sec ${sec}`,
      })),
    ];
  }, [students]);

  const posFilteredStudents = useMemo(() => {
    return students.filter((s) => {
      const stMed = s.medium || 'Bangla Medium';
      const medOk = posMedium === 'All Mediums' || stMed.toLowerCase() === posMedium.toLowerCase();
      const clsOk =
        posClass === 'All Classes' ||
        posClass.toLowerCase() === `class ${s.class}`.toLowerCase() ||
        posClass === s.class;
      const secOk = posSection === 'All' || s.section === posSection;
      return medOk && clsOk && secOk;
    });
  }, [students, posMedium, posClass, posSection]);

  const pickedStudent = useMemo(
    () =>
      posFilteredStudents.find((s) => s.id === quickStudentId) ||
      posFilteredStudents[0] ||
      selectedStudent,
    [posFilteredStudents, quickStudentId, selectedStudent]
  );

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

  const quickModePills = ['All Modes', 'Cash', 'bKash', 'Nagad', 'Bank', 'SSLCommerz'];

  const filteredTransactions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allTransactions.filter(({ student, tx }) => {
      if (classFilter !== 'All Classes' && `Class ${student.class}` !== classFilter) return false;
      if (modeFilter !== 'All Modes') {
        if (modeFilter === 'bKash' && tx.mode !== 'bKash' && tx.mode !== 'MFS (bKash/Nagad)') return false;
        if (modeFilter === 'Nagad' && tx.mode !== 'Nagad' && tx.mode !== 'MFS (bKash/Nagad)') return false;
        if (modeFilter !== 'bKash' && modeFilter !== 'Nagad' && tx.mode !== modeFilter) return false;
      }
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
    openWhatsAppReceipt({
      student,
      transaction: tx,
      schoolSettings,
      currentSession,
      schoolCode: activeSchool?.schoolCode || 'DVPS',
    });
  };

  const handlePrintPosRow = (student: Student, tx: FeeTransaction) => {
    printThermalPosSlip({
      student,
      transaction: tx,
      schoolSettings,
      currentSession,
      schoolCode: activeSchool?.schoolCode || 'DVPS',
    });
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
    <div className="space-y-6 animate-fade-in">
      {/* iOS POS Quick Collection Bar with Medium + Class + Section Finder */}
      <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-emerald-400 flex items-center justify-center flex-shrink-0">
              <Zap className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-black text-sm sm:text-base text-[var(--text-main)]">
                POS Fee Collection Counter
              </h3>
              <p className="text-xs text-[var(--text-muted)]">
                Filter by Medium, Class &amp; Section • Multi-head billing • 80mm POS Slip, WhatsApp &amp; Email
              </p>
            </div>
          </div>

          <span className="px-3 py-1 rounded-full text-[11px] font-mono font-bold bg-emerald-500/15 text-emerald-500 border border-emerald-400/30 self-start lg:self-center">
            {posFilteredStudents.length} student{posFilteredStudents.length === 1 ? '' : 's'} ready
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5 items-center">
          <div className="lg:col-span-2">
            <GlassSelect
              value={posMedium}
              onChange={setPosMedium}
              options={posMediumOptions}
              className={PILL_TRIGGER_CLASS}
              ariaLabel="Filter POS counter by medium"
            />
          </div>
          <div className="lg:col-span-2">
            <GlassSelect
              value={posClass}
              onChange={setPosClass}
              options={classOptions}
              className={PILL_TRIGGER_CLASS}
              ariaLabel="Filter POS counter by class"
            />
          </div>
          <div className="lg:col-span-2">
            <GlassSelect
              value={posSection}
              onChange={setPosSection}
              options={posSectionOptions}
              className={PILL_TRIGGER_CLASS}
              ariaLabel="Filter POS counter by section"
            />
          </div>
          <div className="lg:col-span-4">
            {posFilteredStudents.length > 0 ? (
              <GlassSelect
                value={pickedStudent.id}
                onChange={setQuickStudentId}
                options={posFilteredStudents.map((s) => ({
                  value: s.id,
                  label: `${s.name} (#${s.roll}) • Due ৳${s.fees.balance.toLocaleString()}`,
                }))}
                className={PILL_TRIGGER_CLASS}
                ariaLabel="Pick student for quick fee collection"
              />
            ) : (
              <div className="px-3.5 py-2 rounded-full border border-rose-400/35 bg-rose-500/10 text-rose-400 text-xs font-bold">
                No students in this group
              </div>
            )}
          </div>
          <div className="lg:col-span-2">
            <button
              type="button"
              disabled={posFilteredStudents.length === 0}
              onClick={() => onOpenCollect(pickedStudent, true)}
              className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full font-bold text-xs bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white shadow-lg transition-all whitespace-nowrap disabled:opacity-50"
            >
              <Zap className="w-3.5 h-3.5 fill-white" />
              <span>Collect Fee</span>
            </button>
          </div>
        </div>
      </div>

      {/* Airy iOS Filter & Search Capsule Bar */}
      <div className="glass-panel rounded-3xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5">
          {/* Channel Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto ios-scroll pb-0.5">
            {quickModePills.map((pill) => {
              const active = modeFilter === pill;
              return (
                <button
                  key={pill}
                  type="button"
                  onClick={() => setModeFilter(pill)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap border transition-all ${
                    active
                      ? 'bg-[var(--primary)] text-white border-[var(--primary)] shadow-sm'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-muted)] hover:text-[var(--text-main)]'
                  }`}
                >
                  {pill === 'All Modes' ? 'All Payments' : pill}
                </button>
              );
            })}
          </div>

          {/* Search, Class, Date & CSV */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 min-w-[180px] sm:w-52">
              <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Receipt, student, Trx ID..."
                className="w-full pl-9 pr-3.5 py-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-xs text-[var(--text-main)] focus:outline-none focus:ring-1 focus:ring-[var(--primary)]"
              />
            </div>

            <div className="min-w-[130px]">
              <GlassSelect
                value={classFilter}
                onChange={setClassFilter}
                options={classOptions}
                className={PILL_TRIGGER_CLASS}
                ariaLabel="Filter payments by class"
              />
            </div>

            <div className="min-w-[155px]">
              <GlassDatePicker
                value={dateFilter}
                onChange={setDateFilter}
                allowClear
                placeholder="Filter date"
                className={PILL_TRIGGER_CLASS}
                ariaLabel="Filter payments by date"
              />
            </div>

            <button
              type="button"
              onClick={handleExportCsv}
              className="px-3.5 py-2 rounded-full bg-sky-500/15 border border-sky-400/35 text-sky-400 hover:bg-sky-500 hover:text-white text-xs font-bold inline-flex items-center gap-1.5 transition-all"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>
      </div>

      {/* Institutional Payments Ledger */}
      <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-[var(--primary)]/15 text-[var(--primary)] flex items-center justify-center">
              <Receipt className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-black text-sm sm:text-base text-[var(--text-main)] flex items-center gap-2">
                <span>All Institutional Fee Payments</span>
                <span className="px-2.5 py-0.5 rounded-full text-[10.5px] font-mono font-bold bg-emerald-500/15 text-emerald-400">
                  {filteredTransactions.length}
                </span>
              </h3>
              <p className="text-[11px] text-[var(--text-muted)]">
                Verified receipts across all classes • Dual-copy PDF, WhatsApp share &amp; audited reversal
              </p>
            </div>
          </div>
        </div>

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
            <tbody className="divide-y divide-[var(--border-subtle)]/70">
              {filteredTransactions.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-[var(--text-muted)]">
                    No fee transactions match your current filters.
                  </td>
                </tr>
              ) : (
                filteredTransactions.map(({ student, tx }) => (
                  <tr
                    key={`${student.id}-${tx.id}`}
                    className="hover:bg-black/[0.03] dark:hover:bg-white/[0.03] transition-colors"
                  >
                    <td className="py-3.5 px-3">
                      <span className="font-mono font-extrabold text-[var(--primary)] block">
                        {tx.receiptNo}
                      </span>
                      {tx.referenceNo && (
                        <span className="text-[10px] font-mono text-[var(--text-muted)]">
                          Ref: {tx.referenceNo}
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-3">
                      <p className="font-bold text-[var(--text-main)]">{student.name}</p>
                      <p className="text-[10.5px] text-[var(--text-muted)]">
                        {student.admissionNo} • Class {student.class} ({student.section})
                      </p>
                    </td>
                    <td className="py-3.5 px-3">
                      <p className="font-semibold text-[var(--text-main)]">{tx.feeType}</p>
                      <p className="text-[10.5px] text-[var(--text-muted)]">
                        {tx.month}
                        {tx.discount ? ` • Waiver −৳${tx.discount.toLocaleString()}` : ''}
                        {tx.lateFine ? ` • Fine +৳${tx.lateFine.toLocaleString()}` : ''}
                      </p>
                    </td>
                    <td className="py-3.5 px-3">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${getPaymentModeBadgeStyle(
                          tx.mode
                        )}`}
                      >
                        {tx.mode}
                      </span>
                    </td>
                    <td className="py-3.5 px-3 text-[var(--text-muted)] font-mono">{tx.date}</td>
                    <td className="py-3.5 px-3 text-right">
                      <span className="font-mono font-black text-emerald-400">
                        ৳{tx.paid.toLocaleString()}
                      </span>
                      <span className="block text-[9.5px] text-emerald-400/80 font-bold">
                        <CheckCircle2 className="w-2.5 h-2.5 inline mr-0.5" />
                        Verified
                      </span>
                    </td>
                    <td className="py-3.5 px-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onOpenReceipt(student, tx)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[11px] font-bold bg-sky-500/15 text-sky-400 border border-sky-400/35 hover:bg-sky-500 hover:text-white transition-all"
                          title="Preview A4 Receipt, POS Slip & Email"
                        >
                          <Printer className="w-3 h-3" />
                          <span>Receipt</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handlePrintPosRow(student, tx)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[11px] font-bold bg-amber-500/15 text-amber-500 border border-amber-400/35 hover:bg-amber-500 hover:text-slate-950 transition-all"
                          title="Instant 80mm Thermal POS Slip Print"
                        >
                          <Receipt className="w-3 h-3" />
                          <span>POS</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleWhatsAppReceipt(student, tx)}
                          className="w-7 h-7 rounded-full inline-flex items-center justify-center bg-emerald-500/15 text-emerald-400 border border-emerald-400/35 hover:bg-emerald-500 hover:text-white transition-all"
                          title="Share receipt on WhatsApp"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                        </button>
                        {canReverseFees && (
                          <button
                            type="button"
                            onClick={() => setReversingTarget({ student, tx })}
                            className="w-7 h-7 rounded-full inline-flex items-center justify-center bg-rose-500/15 text-rose-400 border border-rose-400/35 hover:bg-rose-500 hover:text-white transition-all"
                            title="Audited Reversal / Void Payment"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Audited Payment Reversal Confirmation Sheet */}
      {canReverseFees && reversingTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 animate-fade-in">
          <div className="glass-panel w-full max-w-md rounded-3xl p-6 border border-rose-400/30 shadow-2xl space-y-5 relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-rose-400/40 to-transparent pointer-events-none" />

            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-rose-500/15 border border-rose-400/30 text-rose-400 flex items-center justify-center">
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
                className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-black/10 dark:hover:bg-white/10 text-[var(--text-muted)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-400/25 text-xs text-[var(--text-main)]">
              Reversing this payment restores{' '}
              <strong className="text-rose-400 font-mono">
                ৳{reversingTarget.tx.paid.toLocaleString()}
              </strong>{' '}
              back to <strong>{reversingTarget.student.name}</strong>&apos;s balance and logs an
              immutable record in <strong>Reversal Logs</strong>.
            </div>

            <form onSubmit={handleConfirmReversal} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-[var(--text-muted)] mb-1.5">
                  Reason / Audit Justification *
                </label>
                <textarea
                  rows={3}
                  required
                  value={reverseReason}
                  onChange={(e) => setReverseReason(e.target.value)}
                  placeholder="e.g. Duplicate bKash entry / Wrong student account credited..."
                  className="w-full px-4 py-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] focus:outline-none focus:ring-1 focus:ring-rose-400"
                />
              </div>

              <div>
                <label className="block font-bold text-[var(--text-muted)] mb-1.5">
                  Authorized By
                </label>
                <input
                  type="text"
                  value={authorizedBy}
                  onChange={(e) => setAuthorizedBy(e.target.value)}
                  className="w-full px-4 py-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] focus:outline-none focus:ring-1 focus:ring-rose-400"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setReversingTarget(null)}
                  className="px-4 py-2 rounded-full font-bold border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-muted)] hover:text-[var(--text-main)]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full font-bold bg-rose-500 hover:bg-rose-600 text-white shadow-lg shadow-rose-500/25 transition-all"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Confirm Reversal</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
