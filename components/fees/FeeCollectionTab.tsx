'use client';

import React, { useMemo, useState } from 'react';
import {
  Zap,
  Search,
  Download,
  Printer,
  MessageSquare,
  AlertTriangle,
  X,
  CheckCircle2,
  Receipt,
  Edit3,
  Trash2,
  FileSpreadsheet,
  Loader2,
  List,
  LayoutGrid,
  Rows3,
} from 'lucide-react';
import { FeePaymentMode, FeeTransaction, Student } from '@/types';
import { useAcademic } from '@/lib/academic-context';
import { useAuth } from '@/lib/auth-context';
import { getRoleBadgeLabel } from '@/lib/rbac';
import { GlassSelect } from '@/components/ui/GlassSelect';
import { GlassDatePicker } from '@/components/ui/GlassDatePicker';
import { loadAdminConfig } from '@/components/settings/admin-store';
import {
  FEE_MONTH_OPTIONS,
  FeeReversalRecord,
  getPaymentModeBadgeStyle,
} from '@/components/fees/fees-store';
import { openWhatsAppReceipt, printThermalPosSlip } from '@/lib/fee-receipt-pos';
import { exportFeePaymentsExcel } from '@/lib/fees-excel';

interface Props {
  canReverseFees?: boolean;
  onOpenCollect: (student: Student, allowSwitch: boolean) => void;
  onOpenReceipt: (student: Student, tx: FeeTransaction) => void;
  onEditTransaction?: (
    student: Student,
    originalTx: FeeTransaction,
    updatedTx: FeeTransaction
  ) => void;
  onReverseTransaction: (student: Student, tx: FeeTransaction, record: FeeReversalRecord) => void;
}

const EDIT_PAYMENT_MODES: FeePaymentMode[] = [
  'Cash',
  'bKash',
  'Nagad',
  'Bank',
  'Rocket',
  'SSLCommerz',
  'Online',
];

interface EnrichedTransaction {
  student: Student;
  tx: FeeTransaction;
}

const PILL_TRIGGER_CLASS =
  'w-full px-3 py-1.5 rounded-full border border-[var(--border-subtle)]/80 bg-[var(--bg-card)]/70 hover:border-[var(--primary)]/40 text-[var(--text-main)] text-xs font-medium transition-colors';

export const FeeCollectionTab: React.FC<Props> = ({
  canReverseFees = true,
  onOpenCollect,
  onOpenReceipt,
  onEditTransaction,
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
  const [viewMode, setViewMode] = useState<'table' | 'pods' | 'grid'>('table');
  const [exportingExcel, setExportingExcel] = useState(false);

  // Edit payment modal state (Admin / Accountant only)
  const [editingTarget, setEditingTarget] = useState<EnrichedTransaction | null>(null);
  const [editFeeType, setEditFeeType] = useState('');
  const [editMonth, setEditMonth] = useState('');
  const [editDate, setEditDate] = useState('');
  const [editMode, setEditMode] = useState<FeePaymentMode>('Cash');
  const [editRefNo, setEditRefNo] = useState('');
  const [editPaid, setEditPaid] = useState('0');
  const [editDiscount, setEditDiscount] = useState('0');
  const [editLateFine, setEditLateFine] = useState('0');
  const [editRemarks, setEditRemarks] = useState('');

  // Reversal / Audited Delete confirmation modal state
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

  const handleExportExcel = async () => {
    setExportingExcel(true);
    try {
      const filterParts = [
        modeFilter,
        classFilter,
        dateFilter ? `Date ${dateFilter}` : 'All Dates',
      ];
      await exportFeePaymentsExcel({
        schoolSettings,
        currentSession,
        filterSummary: filterParts.join(' • '),
        entries: filteredTransactions,
      });
    } finally {
      setExportingExcel(false);
    }
  };

  const openEditModal = (entry: EnrichedTransaction) => {
    setEditingTarget(entry);
    setEditFeeType(entry.tx.feeType || 'Tuition Fee');
    setEditMonth(entry.tx.month || FEE_MONTH_OPTIONS[0]);
    setEditDate(entry.tx.date || new Date().toISOString().split('T')[0]);
    setEditMode(entry.tx.mode || 'Cash');
    setEditRefNo(entry.tx.referenceNo || '');
    setEditPaid(String(entry.tx.paid ?? 0));
    setEditDiscount(String(entry.tx.discount ?? 0));
    setEditLateFine(String(entry.tx.lateFine ?? 0));
    setEditRemarks(entry.tx.remarks || '');
  };

  const handleConfirmEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTarget || !onEditTransaction) return;
    const paidNum = Math.max(0, parseInt(editPaid, 10) || 0);
    const discNum = Math.max(0, parseInt(editDiscount, 10) || 0);
    const fineNum = Math.max(0, parseInt(editLateFine, 10) || 0);
    const grossAmount = Math.max(0, paidNum + discNum - fineNum);

    const updatedTx: FeeTransaction = {
      ...editingTarget.tx,
      feeType: editFeeType.trim() || editingTarget.tx.feeType,
      month: editMonth,
      date: editDate || editingTarget.tx.date,
      mode: editMode,
      referenceNo: editRefNo.trim() || undefined,
      paid: paidNum,
      amount: grossAmount,
      discount: discNum > 0 ? discNum : undefined,
      lateFine: fineNum > 0 ? fineNum : undefined,
      remarks: editRemarks.trim() || undefined,
    };
    onEditTransaction(editingTarget.student, editingTarget.tx, updatedTx);
    setEditingTarget(null);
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
    <div className="space-y-4 animate-fade-in">
      {/* Unified Minimalist POS Collect + Ledger Filter Dock */}
      <div className="glass-panel rounded-2xl divide-y divide-[var(--border-subtle)]/50">
        {/* Row 1: Minimal POS Quick Collect */}
        <div className="px-4 py-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Zap className="w-3.5 h-3.5 text-[var(--primary)]" />
              <span className="text-xs font-bold tracking-tight text-[var(--text-main)]">
                Quick Collect
              </span>
              <span className="text-[11px] text-[var(--text-muted)]">
                • {posFilteredStudents.length} student{posFilteredStudents.length === 1 ? '' : 's'}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2 items-center">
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
                <div className="px-3 py-1.5 rounded-full border border-rose-400/30 bg-rose-500/10 text-rose-400 text-xs font-medium">
                  No students in this group
                </div>
              )}
            </div>
            <div className="lg:col-span-2">
              <button
                type="button"
                disabled={posFilteredStudents.length === 0}
                onClick={() => onOpenCollect(pickedStudent, true)}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-full font-semibold text-xs bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white shadow-sm transition-all whitespace-nowrap disabled:opacity-50"
              >
                <Zap className="w-3.5 h-3.5 fill-white" />
                <span>Collect Fee</span>
              </button>
            </div>
          </div>
        </div>

        {/* Row 2: Minimal Segmented Filter & Export Strip */}
        <div className="px-4 py-3 flex flex-col xl:flex-row xl:items-center justify-between gap-2.5">
          {/* Segmented Channel Tabs (No Scrollbar) */}
          <div className="inline-flex items-center flex-wrap gap-0.5 p-0.5 rounded-full bg-[var(--bg-card)]/60 border border-[var(--border-subtle)]/70 self-start">
            {quickModePills.map((pill) => {
              const active = modeFilter === pill;
              return (
                <button
                  key={pill}
                  type="button"
                  onClick={() => setModeFilter(pill)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap transition-all ${
                    active
                      ? 'bg-[var(--primary)] text-white shadow-sm'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
                  }`}
                >
                  {pill === 'All Modes' ? 'All' : pill}
                </button>
              );
            })}
          </div>

          {/* Search, Class, Date & Compact Exports */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[160px] sm:flex-none sm:w-48">
              <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search receipt, student..."
                className="w-full pl-8 pr-3 py-1.5 rounded-full border border-[var(--border-subtle)]/80 bg-[var(--bg-card)]/70 text-xs text-[var(--text-main)] placeholder:text-[var(--text-muted)]/75 focus:outline-none focus:ring-1 focus:ring-[var(--primary)] transition-colors"
              />
            </div>

            <div className="w-[122px]">
              <GlassSelect
                value={classFilter}
                onChange={setClassFilter}
                options={classOptions}
                className={PILL_TRIGGER_CLASS}
                ariaLabel="Filter payments by class"
              />
            </div>

            <div className="w-[138px]">
              <GlassDatePicker
                value={dateFilter}
                onChange={setDateFilter}
                allowClear
                placeholder="Date"
                className={PILL_TRIGGER_CLASS}
                ariaLabel="Filter payments by date"
              />
            </div>

            <span className="hidden sm:inline-block h-5 w-px bg-[var(--border-subtle)]/60" />

            <button
              type="button"
              disabled={exportingExcel}
              onClick={() => void handleExportExcel()}
              title="Download styled 2-sheet Excel (.xlsx)"
              className="px-3 py-1.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 hover:bg-emerald-500 hover:text-white text-[11px] font-semibold inline-flex items-center gap-1.5 transition-all disabled:opacity-60"
            >
              {exportingExcel ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <FileSpreadsheet className="w-3.5 h-3.5" />
              )}
              <span>{exportingExcel ? 'Exporting...' : 'Excel'}</span>
            </button>

            <button
              type="button"
              onClick={handleExportCsv}
              title="Download CSV"
              className="px-2.5 py-1.5 rounded-full border border-[var(--border-subtle)]/80 bg-[var(--bg-card)]/70 text-[var(--text-muted)] hover:text-[var(--text-main)] hover:border-[var(--primary)]/40 text-[11px] font-semibold inline-flex items-center gap-1 transition-all"
            >
              <Download className="w-3 h-3" />
              <span>CSV</span>
            </button>
          </div>
        </div>
      </div>

      {/* Institutional Payments Ledger */}
      <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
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
                Verified receipts across all classes • A4 PDF, 80mm POS Slip, WhatsApp, Edit &amp; Audited Delete
              </p>
            </div>
          </div>

          {/* Table / Pods / Grid View Switcher */}
          <div className="inline-flex items-center p-1 rounded-full bg-black/10 dark:bg-white/[0.04] border border-[var(--border-subtle)] text-[11px] font-bold self-start sm:self-center">
            {(
              [
                { id: 'table' as const, label: 'Table', icon: List },
                { id: 'pods' as const, label: 'Pods', icon: Rows3 },
                { id: 'grid' as const, label: 'Grid', icon: LayoutGrid },
              ] as const
            ).map((v) => {
              const Icon = v.icon;
              const active = viewMode === v.id;
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setViewMode(v.id)}
                  className={`px-3 py-1 rounded-full inline-flex items-center gap-1 transition-all ${
                    active
                      ? 'bg-[var(--primary)] text-white shadow-sm'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{v.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {filteredTransactions.length === 0 ? (
          <div className="py-12 text-center text-xs text-[var(--text-muted)]">
            No fee transactions match your current filters.
          </div>
        ) : viewMode === 'table' ? (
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
                {filteredTransactions.map(({ student, tx }) => (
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
                        {canReverseFees && onEditTransaction && (
                          <button
                            type="button"
                            onClick={() => openEditModal({ student, tx })}
                            className="w-7 h-7 rounded-full inline-flex items-center justify-center bg-violet-500/15 text-violet-400 border border-violet-400/35 hover:bg-violet-500 hover:text-white transition-all"
                            title="Edit Payment Details"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {canReverseFees && (
                          <button
                            type="button"
                            onClick={() => setReversingTarget({ student, tx })}
                            className="w-7 h-7 rounded-full inline-flex items-center justify-center bg-rose-500/15 text-rose-400 border border-rose-400/35 hover:bg-rose-500 hover:text-white transition-all"
                            title="Audited Delete / Void Payment"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : viewMode === 'pods' ? (
          /* PODS VIEW — Wide Airy Horizontal Receipt Pods */
          <div className="space-y-3">
            {filteredTransactions.map(({ student, tx }) => (
              <div
                key={`${student.id}-${tx.id}`}
                className="p-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)]/80 hover:border-[var(--primary)]/50 transition-all flex flex-col lg:flex-row lg:items-center justify-between gap-3.5"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={student.photoUrl}
                    alt={student.name}
                    className="w-11 h-11 rounded-full object-cover ring-2 ring-emerald-400/30 flex-shrink-0"
                  />
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono font-black text-xs text-[var(--primary)]">
                        {tx.receiptNo}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[9.5px] font-bold border ${getPaymentModeBadgeStyle(
                          tx.mode
                        )}`}
                      >
                        {tx.mode}
                      </span>
                      <span className="text-[10.5px] font-mono text-[var(--text-muted)]">
                        {tx.date}
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm font-black text-[var(--text-main)] truncate">
                      {student.name}{' '}
                      <span className="font-semibold text-[11px] text-[var(--text-muted)]">
                        • {student.admissionNo} • Class {student.class} ({student.section})
                      </span>
                    </p>
                    <p className="text-[11px] text-[var(--text-muted)] truncate">
                      <strong className="text-[var(--text-main)]">{tx.feeType}</strong> • {tx.month}
                      {tx.referenceNo ? ` • Ref: ${tx.referenceNo}` : ''}
                      {tx.discount ? ` • Waiver −৳${tx.discount.toLocaleString()}` : ''}
                      {tx.lateFine ? ` • Fine +৳${tx.lateFine.toLocaleString()}` : ''}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between lg:justify-end gap-3 flex-shrink-0">
                  <div className="text-left lg:text-right">
                    <span className="font-mono font-black text-base text-emerald-500 block">
                      ৳{tx.paid.toLocaleString()}
                    </span>
                    <span className="text-[9.5px] font-bold text-emerald-500/80">
                      <CheckCircle2 className="w-2.5 h-2.5 inline mr-0.5" />
                      Verified
                    </span>
                  </div>

                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onOpenReceipt(student, tx)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[11px] font-bold bg-sky-500/15 text-sky-400 border border-sky-400/35 hover:bg-sky-500 hover:text-white transition-all"
                    >
                      <Printer className="w-3 h-3" />
                      <span>Receipt</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handlePrintPosRow(student, tx)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[11px] font-bold bg-amber-500/15 text-amber-500 border border-amber-400/35 hover:bg-amber-500 hover:text-slate-950 transition-all"
                    >
                      <Receipt className="w-3 h-3" />
                      <span>POS</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleWhatsAppReceipt(student, tx)}
                      className="w-7 h-7 rounded-full inline-flex items-center justify-center bg-emerald-500/15 text-emerald-400 border border-emerald-400/35 hover:bg-emerald-500 hover:text-white transition-all"
                      title="WhatsApp Receipt"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                    </button>
                    {canReverseFees && onEditTransaction && (
                      <button
                        type="button"
                        onClick={() => openEditModal({ student, tx })}
                        className="w-7 h-7 rounded-full inline-flex items-center justify-center bg-violet-500/15 text-violet-400 border border-violet-400/35 hover:bg-violet-500 hover:text-white transition-all"
                        title="Edit Payment"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {canReverseFees && (
                      <button
                        type="button"
                        onClick={() => setReversingTarget({ student, tx })}
                        className="w-7 h-7 rounded-full inline-flex items-center justify-center bg-rose-500/15 text-rose-400 border border-rose-400/35 hover:bg-rose-500 hover:text-white transition-all"
                        title="Audited Delete / Void"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          /* GRID VIEW — 3-Column Futuristic Receipt Cards */
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredTransactions.map(({ student, tx }) => (
              <div
                key={`${student.id}-${tx.id}`}
                className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)]/85 hover:border-[var(--primary)]/50 transition-all overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="h-1 w-full bg-gradient-to-r from-emerald-400 via-teal-400 to-sky-400" />
                  <div className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="font-mono font-black text-xs text-[var(--primary)] block">
                          {tx.receiptNo}
                        </span>
                        <span className="text-[10px] font-mono text-[var(--text-muted)]">
                          {tx.date}
                        </span>
                      </div>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${getPaymentModeBadgeStyle(
                          tx.mode
                        )}`}
                      >
                        {tx.mode}
                      </span>
                    </div>

                    <div className="flex items-center gap-2.5">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={student.photoUrl}
                        alt={student.name}
                        className="w-9 h-9 rounded-full object-cover ring-2 ring-emerald-400/25 flex-shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-black text-[var(--text-main)] truncate">
                          {student.name}
                        </p>
                        <p className="text-[10px] text-[var(--text-muted)] truncate">
                          {student.admissionNo} • Class {student.class} ({student.section})
                        </p>
                      </div>
                    </div>

                    <div className="p-3 rounded-2xl bg-black/[0.03] dark:bg-white/[0.04] border border-[var(--border-subtle)] flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[11px] font-bold text-[var(--text-main)] truncate">
                          {tx.feeType}
                        </p>
                        <p className="text-[10px] text-[var(--text-muted)] truncate">
                          {tx.month}
                          {tx.referenceNo ? ` • ${tx.referenceNo}` : ''}
                        </p>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <span className="font-mono font-black text-base text-emerald-500 block">
                          ৳{tx.paid.toLocaleString()}
                        </span>
                        <span className="text-[9px] font-bold text-emerald-500/80">✓ Verified</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="px-4 py-3 border-t border-[var(--border-subtle)] flex items-center justify-between gap-1.5 bg-black/[0.015] dark:bg-white/[0.02]">
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onOpenReceipt(student, tx)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10.5px] font-bold bg-sky-500/15 text-sky-400 border border-sky-400/35 hover:bg-sky-500 hover:text-white transition-all"
                    >
                      <Printer className="w-3 h-3" />
                      <span>Receipt</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handlePrintPosRow(student, tx)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10.5px] font-bold bg-amber-500/15 text-amber-500 border border-amber-400/35 hover:bg-amber-500 hover:text-slate-950 transition-all"
                    >
                      <Receipt className="w-3 h-3" />
                      <span>POS</span>
                    </button>
                  </div>

                  <div className="inline-flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleWhatsAppReceipt(student, tx)}
                      className="w-7 h-7 rounded-full inline-flex items-center justify-center bg-emerald-500/15 text-emerald-400 border border-emerald-400/35 hover:bg-emerald-500 hover:text-white transition-all"
                      title="WhatsApp Receipt"
                    >
                      <MessageSquare className="w-3 h-3" />
                    </button>
                    {canReverseFees && onEditTransaction && (
                      <button
                        type="button"
                        onClick={() => openEditModal({ student, tx })}
                        className="w-7 h-7 rounded-full inline-flex items-center justify-center bg-violet-500/15 text-violet-400 border border-violet-400/35 hover:bg-violet-500 hover:text-white transition-all"
                        title="Edit Payment"
                      >
                        <Edit3 className="w-3 h-3" />
                      </button>
                    )}
                    {canReverseFees && (
                      <button
                        type="button"
                        onClick={() => setReversingTarget({ student, tx })}
                        className="w-7 h-7 rounded-full inline-flex items-center justify-center bg-rose-500/15 text-rose-400 border border-rose-400/35 hover:bg-rose-500 hover:text-white transition-all"
                        title="Audited Delete / Void"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Edit Fee Payment Modal (Admin / Accountant only) */}
      {canReverseFees && editingTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 animate-fade-in">
          <div className="glass-panel w-full max-w-lg rounded-3xl p-6 border border-violet-400/35 shadow-2xl space-y-5 relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-violet-400/45 to-transparent pointer-events-none" />

            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-violet-500/15 border border-violet-400/35 text-violet-400 flex items-center justify-center">
                  <Edit3 className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-black text-[var(--text-main)]">
                    Edit Fee Payment Receipt
                  </h3>
                  <p className="text-xs text-[var(--text-muted)]">
                    {editingTarget.tx.receiptNo} • {editingTarget.student.name} (
                    {editingTarget.student.admissionNo})
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingTarget(null)}
                className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-black/10 dark:hover:bg-white/10 text-[var(--text-muted)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmEdit} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[var(--text-muted)] mb-1">
                    Fee Head / Particulars *
                  </label>
                  <input
                    type="text"
                    required
                    value={editFeeType}
                    onChange={(e) => setEditFeeType(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] font-semibold focus:outline-none focus:ring-1 focus:ring-violet-400"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[var(--text-muted)] mb-1">
                    Billing Month / Term
                  </label>
                  <GlassSelect
                    value={editMonth}
                    onChange={setEditMonth}
                    options={
                      FEE_MONTH_OPTIONS.includes(editMonth)
                        ? FEE_MONTH_OPTIONS
                        : [editMonth, ...FEE_MONTH_OPTIONS]
                    }
                    className={PILL_TRIGGER_CLASS}
                    ariaLabel="Edit billing month"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[var(--text-muted)] mb-1">
                    Payment Channel
                  </label>
                  <GlassSelect
                    value={editMode}
                    onChange={(v) => setEditMode(v as FeePaymentMode)}
                    options={EDIT_PAYMENT_MODES}
                    className={PILL_TRIGGER_CLASS}
                    ariaLabel="Edit payment channel"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[var(--text-muted)] mb-1">
                    Payment Date
                  </label>
                  <GlassDatePicker
                    value={editDate}
                    onChange={setEditDate}
                    className={PILL_TRIGGER_CLASS}
                    ariaLabel="Edit payment date"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block font-bold text-emerald-500 mb-1">Paid (৳) *</label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={editPaid}
                    onChange={(e) => setEditPaid(e.target.value)}
                    className="w-full px-3 py-2 rounded-full border border-emerald-400/40 bg-[var(--bg-card)] text-emerald-500 font-mono font-black focus:outline-none focus:ring-1 focus:ring-emerald-400"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[var(--text-muted)] mb-1">Waiver (৳)</label>
                  <input
                    type="number"
                    min={0}
                    value={editDiscount}
                    onChange={(e) => setEditDiscount(e.target.value)}
                    className="w-full px-3 py-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] font-mono font-bold focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[var(--text-muted)] mb-1">Fine (৳)</label>
                  <input
                    type="number"
                    min={0}
                    value={editLateFine}
                    onChange={(e) => setEditLateFine(e.target.value)}
                    className="w-full px-3 py-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] font-mono font-bold focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[var(--text-muted)] mb-1">
                    Reference / Trx ID
                  </label>
                  <input
                    type="text"
                    value={editRefNo}
                    onChange={(e) => setEditRefNo(e.target.value)}
                    placeholder="Optional bKash/Bank Trx ID"
                    className="w-full px-3.5 py-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] font-mono focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[var(--text-muted)] mb-1">Remarks</label>
                  <input
                    type="text"
                    value={editRemarks}
                    onChange={(e) => setEditRemarks(e.target.value)}
                    placeholder="Optional counter note"
                    className="w-full px-3.5 py-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] focus:outline-none"
                  />
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-violet-500/10 border border-violet-400/25 text-[11px] text-[var(--text-main)]">
                Saving automatically recalculates{' '}
                <strong>{editingTarget.student.name}</strong>&apos;s session paid total and
                remaining due balance.
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setEditingTarget(null)}
                  className="px-4 py-2 rounded-full font-bold border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-muted)] hover:text-[var(--text-main)]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full font-bold bg-violet-500 hover:bg-violet-600 text-white shadow-lg transition-all"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Save Changes</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Audited Delete / Payment Reversal Confirmation Sheet */}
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
                    Audited Delete / Void Payment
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
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Confirm Delete</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
