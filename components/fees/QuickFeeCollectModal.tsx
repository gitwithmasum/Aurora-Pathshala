'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  X,
  CheckCircle2,
  Zap,
  Plus,
  Trash2,
  Percent,
  Printer,
  MessageSquare,
  Hash,
  Mail,
  Receipt,
  Search,
  Loader2,
  ExternalLink,
} from 'lucide-react';
import { FeeLineItem, FeePaymentMode, FeeTransaction, Student } from '@/types';
import { useAcademic } from '@/lib/academic-context';
import { useAuth } from '@/lib/auth-context';
import { GlassSelect } from '@/components/ui/GlassSelect';
import { GlassDatePicker } from '@/components/ui/GlassDatePicker';
import { loadAdminConfig } from '@/components/settings/admin-store';
import {
  FEE_MONTH_OPTIONS,
  FeeStructureItem,
  findFeeStructureForStudent,
  loadFeesState,
} from '@/components/fees/fees-store';
import {
  openMailtoReceipt,
  openWhatsAppReceipt,
  printThermalPosSlip,
  sendReceiptEmailCloud,
} from '@/lib/fee-receipt-pos';

interface Props {
  student: Student;
  isOpen: boolean;
  onClose: () => void;
  allowStudentSwitch?: boolean;
  structures?: FeeStructureItem[];
  onReceiptReady?: (student: Student, tx: FeeTransaction) => void;
}

const PAYMENT_MODES: FeePaymentMode[] = [
  'Cash',
  'bKash',
  'Nagad',
  'Bank',
  'Rocket',
  'SSLCommerz',
];

const PILL_TRIGGER_CLASS =
  'w-full px-3.5 py-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] text-xs font-semibold';

export const QuickFeeCollectModal: React.FC<Props> = ({
  student,
  isOpen,
  onClose,
  allowStudentSwitch = false,
  structures: externalStructures,
  onReceiptReady,
}) => {
  const { students, updateStudent, currentUser, schoolSettings, currentSession } = useAcademic();
  const { activeSchool, isDemoMode } = useAuth();
  const adminCfg = useMemo(() => loadAdminConfig(), []);

  // Smart Student Finder filters (Medium + Class + Section + Search)
  const [filterMedium, setFilterMedium] = useState<string>('All Mediums');
  const [filterClass, setFilterClass] = useState<string>('All Classes');
  const [filterSection, setFilterSection] = useState<string>('All');
  const [studentSearch, setStudentSearch] = useState<string>('');
  const [selectedStudentId, setSelectedStudentId] = useState<string>(student.id);

  // Email Receipt delivery state on completed payment
  const [receiptEmailInput, setReceiptEmailInput] = useState<string>('');
  const [emailSending, setEmailSending] = useState<boolean>(false);
  const [emailStatus, setEmailStatus] = useState<{
    type: 'success' | 'error';
    text: string;
    fallbackMailto?: boolean;
  } | null>(null);

  const mediumOptions = useMemo(() => {
    const fromCfg = (adminCfg.mediums || []).filter(Boolean);
    const fromStudents = students.map((s) => s.medium || 'Bangla Medium').filter(Boolean);
    return ['All Mediums', ...Array.from(new Set([...fromCfg, ...fromStudents]))];
  }, [adminCfg.mediums, students]);

  const classOptions = useMemo(() => {
    const fromCfg = adminCfg.classes.map((c) => c.name);
    const fromStudents = students.map((s) => `Class ${s.class}`);
    return ['All Classes', ...Array.from(new Set([...fromCfg, ...fromStudents]))];
  }, [adminCfg.classes, students]);

  const sectionOptions = useMemo(() => {
    const secs = Array.from(new Set(students.map((s) => s.section).filter(Boolean))).sort();
    return [
      { value: 'All', label: 'All Sec' },
      ...(secs.length > 0 ? secs : ['A', 'B', 'C']).map((sec) => ({
        value: sec,
        label: `Sec ${sec}`,
      })),
    ];
  }, [students]);

  const filteredStudents = useMemo(() => {
    if (!allowStudentSwitch) return [student];
    const q = studentSearch.trim().toLowerCase();
    return students.filter((s) => {
      const stMed = s.medium || 'Bangla Medium';
      const medOk =
        filterMedium === 'All Mediums' || stMed.toLowerCase() === filterMedium.toLowerCase();
      const clsOk =
        filterClass === 'All Classes' ||
        filterClass.toLowerCase() === `class ${s.class}`.toLowerCase() ||
        filterClass === s.class;
      const secOk = filterSection === 'All' || s.section === filterSection;
      const qOk =
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.admissionNo.toLowerCase().includes(q) ||
        s.roll.toLowerCase().includes(q) ||
        s.contact.toLowerCase().includes(q);
      return medOk && clsOk && secOk && qOk;
    });
  }, [allowStudentSwitch, student, students, filterMedium, filterClass, filterSection, studentSearch]);

  // Keep selected student synced inside filtered list
  useEffect(() => {
    if (!allowStudentSwitch || filteredStudents.length === 0) return;
    if (!filteredStudents.some((s) => s.id === selectedStudentId)) {
      setSelectedStudentId(filteredStudents[0].id);
    }
  }, [allowStudentSwitch, filteredStudents, selectedStudentId]);

  const activeStudent = useMemo(() => {
    if (!allowStudentSwitch) return student;
    return (
      filteredStudents.find((s) => s.id === selectedStudentId) ||
      filteredStudents[0] ||
      students.find((s) => s.id === selectedStudentId) ||
      student
    );
  }, [allowStudentSwitch, filteredStudents, selectedStudentId, student, students]);

  const feeStructures = useMemo(
    () => externalStructures || loadFeesState().structures,
    [externalStructures]
  );

  const matchedStructure = useMemo(
    () => findFeeStructureForStudent(feeStructures, activeStudent),
    [feeStructures, activeStudent]
  );

  const [month, setMonth] = useState<string>('May 2027');
  const [collectionDate, setCollectionDate] = useState<string>(
    new Date().toISOString().split('T')[0]
  );
  const [cartItems, setCartItems] = useState<FeeLineItem[]>([
    { head: 'Tuition Fee', amount: Math.min(student.fees.balance || 1000, 1500) },
  ]);
  const [customHead, setCustomHead] = useState<string>('');
  const [discountType, setDiscountType] = useState<'fixed' | 'percent'>('fixed');
  const [discountValue, setDiscountValue] = useState<number>(0);
  const [lateFine, setLateFine] = useState<number>(0);
  const [paymentMode, setPaymentMode] = useState<FeePaymentMode>('Cash');
  const [referenceNo, setReferenceNo] = useState<string>('');
  const [remarks, setRemarks] = useState<string>('');

  const [completedTx, setCompletedTx] = useState<{
    student: Student;
    tx: FeeTransaction;
  } | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setCompletedTx(null);
      setEmailStatus(null);
      return;
    }
    setSelectedStudentId(student.id);
    setFilterMedium('All Mediums');
    setFilterClass('All Classes');
    setFilterSection('All');
    setStudentSearch('');
  }, [isOpen, student.id]);

  useEffect(() => {
    if (!isOpen) return;
    const defaultTuition = matchedStructure?.tuitionFee || 1500;
    const suggested =
      activeStudent.fees.balance > 0
        ? Math.min(activeStudent.fees.balance, defaultTuition)
        : defaultTuition;
    setCartItems([{ head: 'Tuition Fee', amount: suggested }]);
    setDiscountValue(0);
    setLateFine(0);
    setReferenceNo('');
    setRemarks('');
  }, [activeStudent.id, isOpen, matchedStructure?.tuitionFee, activeStudent.fees.balance]);

  if (!isOpen) return null;

  const grossTotal = cartItems.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
  const computedDiscount =
    discountType === 'percent'
      ? Math.round((grossTotal * Math.min(100, Math.max(0, discountValue))) / 100)
      : Math.min(grossTotal, Math.max(0, discountValue));
  const netPayable = Math.max(0, grossTotal - computedDiscount + Math.max(0, lateFine));

  const quickPresets: { head: string; amount: number }[] = [
    { head: 'Tuition Fee', amount: matchedStructure?.tuitionFee ?? 2500 },
    { head: 'Exam Fee', amount: matchedStructure?.examFee ?? 1200 },
    { head: 'Laboratory Fee', amount: matchedStructure?.labFee ?? 500 },
    { head: 'Transport Fee', amount: matchedStructure?.transportFee ?? 1200 },
    { head: 'ICT Fee', amount: matchedStructure?.ictFee ?? 400 },
    { head: 'Admission Fee', amount: matchedStructure?.admissionFee ?? 5000 },
  ];

  const handleAddPreset = (head: string, presetAmount: number) => {
    if (cartItems.some((i) => i.head === head)) return;
    setCartItems((prev) => [...prev, { head, amount: presetAmount }]);
  };

  const handleAddCustomHead = () => {
    const trimmed = customHead.trim();
    if (!trimmed) return;
    setCartItems((prev) => [...prev, { head: trimmed, amount: 500 }]);
    setCustomHead('');
  };

  const handleUpdateItemAmount = (index: number, amount: number) => {
    setCartItems((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, amount: Math.max(0, amount) } : item))
    );
  };

  const handleRemoveItem = (index: number) => {
    if (cartItems.length <= 1) return;
    setCartItems((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (netPayable <= 0) {
      alert('Please enter a valid collection amount greater than ৳0.');
      return;
    }

    const adminCfg = loadAdminConfig();
    const prefix = (adminCfg.printBranding.receiptPrefix || 'RCP').replace(/-+$/, '') || 'RCP';
    const year = new Date().getFullYear();
    const receiptNo = `${prefix}-${year}-${Math.floor(1000 + Math.random() * 9000)}`;

    const combinedFeeType =
      cartItems.length === 1
        ? cartItems[0].head
        : `${cartItems[0].head} +${cartItems.length - 1} more`;

    const newPaidTotal = activeStudent.fees.paidAmount + netPayable;
    const updatedTotalFee = Math.max(activeStudent.fees.totalFee, newPaidTotal);
    const newBalance = Math.max(0, updatedTotalFee - newPaidTotal);

    const newTx: FeeTransaction = {
      id: `tx-${Date.now()}`,
      receiptNo,
      feeType: combinedFeeType,
      month,
      amount: grossTotal,
      paid: netPayable,
      balance: newBalance,
      date: collectionDate,
      mode: paymentMode,
      status: 'Paid',
      discount: computedDiscount > 0 ? computedDiscount : undefined,
      lateFine: lateFine > 0 ? lateFine : undefined,
      referenceNo: referenceNo.trim() || undefined,
      remarks: remarks.trim() || undefined,
      items: cartItems.filter((i) => i.amount > 0),
      collectedBy: currentUser.name,
    };

    const updatedStudent: Student = {
      ...activeStudent,
      fees: {
        ...activeStudent.fees,
        totalFee: updatedTotalFee,
        paidAmount: newPaidTotal,
        balance: newBalance,
      },
      feeTransactions: [newTx, ...activeStudent.feeTransactions],
    };

    updateStudent(updatedStudent);
    setReceiptEmailInput(updatedStudent.email || '');
    setEmailStatus(null);
    setCompletedTx({ student: updatedStudent, tx: newTx });
  };

  const getCompletedDispatchCtx = () => {
    if (!completedTx) return null;
    return {
      student: completedTx.student,
      transaction: completedTx.tx,
      schoolSettings,
      currentSession,
      schoolCode: activeSchool?.schoolCode || 'DVPS',
      schoolId: !isDemoMode ? activeSchool?.schoolId : undefined,
    };
  };

  const handleWhatsAppCompleted = () => {
    const ctx = getCompletedDispatchCtx();
    if (!ctx) return;
    openWhatsAppReceipt(ctx);
  };

  const handlePrintPosCompleted = () => {
    const ctx = getCompletedDispatchCtx();
    if (!ctx) return;
    printThermalPosSlip(ctx);
  };

  const handleSendEmailCompleted = async () => {
    const ctx = getCompletedDispatchCtx();
    if (!ctx) return;
    const email = receiptEmailInput.trim();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setEmailStatus({ type: 'error', text: 'Enter a valid student/guardian email address.' });
      return;
    }
    setEmailSending(true);
    setEmailStatus(null);
    try {
      const res = await sendReceiptEmailCloud(ctx, email);
      if (res.ok) {
        setEmailStatus({
          type: 'success',
          text: res.message || `Official receipt sent to ${email}!`,
        });
      } else {
        setEmailStatus({
          type: 'error',
          text: res.error || 'Could not send email automatically.',
          fallbackMailto: res.fallbackMailto,
        });
      }
    } catch {
      setEmailStatus({
        type: 'error',
        text: 'Network error while emailing receipt.',
        fallbackMailto: true,
      });
    } finally {
      setEmailSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 animate-fade-in">
      <div className="glass-panel w-full max-w-2xl max-h-[92vh] rounded-3xl border border-[var(--border-subtle)] shadow-2xl flex flex-col overflow-hidden relative">
        <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/25 to-transparent pointer-events-none" />

        {/* Header */}
        <div className="px-6 py-4 border-b border-[var(--border-subtle)] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-emerald-400 flex items-center justify-center">
              <Zap className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-black text-[var(--text-main)]">
                Smart Fee Collection Counter
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Multi-head POS billing • Waiver/Fine • Instant Verified Receipt
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-black/10 dark:hover:bg-white/10 text-[var(--text-muted)]"
            aria-label="Close fee collection modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Success View */}
        {completedTx ? (
          <div className="p-8 text-center space-y-5">
            <div className="w-16 h-16 rounded-full bg-emerald-500/15 border border-emerald-400/35 text-emerald-400 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <div>
              <h3 className="text-lg font-black text-[var(--text-main)]">
                Payment Collected &amp; Ledger Updated!
              </h3>
              <p className="text-xs text-[var(--text-muted)] mt-1">
                Receipt <strong className="font-mono text-[var(--primary)]">{completedTx.tx.receiptNo}</strong> issued for{' '}
                <strong className="text-[var(--text-main)]">{completedTx.student.name}</strong> —{' '}
                <strong className="text-emerald-400 font-mono">৳{completedTx.tx.paid.toLocaleString()}</strong> ({completedTx.tx.mode})
              </p>
            </div>

            <div className="max-w-sm mx-auto grid grid-cols-2 gap-3 text-xs">
              <div className="p-3.5 rounded-2xl bg-emerald-500/[0.06] border border-emerald-500/25">
                <span className="text-[10px] uppercase font-bold text-emerald-400 block">
                  Total Paid Now
                </span>
                <span className="font-mono font-black text-emerald-400 text-base">
                  ৳{completedTx.student.fees.paidAmount.toLocaleString()}
                </span>
              </div>
              <div className="p-3.5 rounded-2xl bg-rose-500/[0.06] border border-rose-500/25">
                <span className="text-[10px] uppercase font-bold text-rose-400 block">
                  Remaining Due
                </span>
                <span className="font-mono font-black text-rose-400 text-base">
                  ৳{completedTx.student.fees.balance.toLocaleString()}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={handlePrintPosCompleted}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-black bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-md transition-all"
              >
                <Receipt className="w-3.5 h-3.5" />
                <span>Print 80mm POS Slip</span>
              </button>

              {onReceiptReady && (
                <button
                  type="button"
                  onClick={() => {
                    const pair = completedTx;
                    onClose();
                    onReceiptReady(pair.student, pair.tx);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-bold bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white shadow-lg transition-all"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>A4 / POS Receipt</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleWhatsAppCompleted}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-bold bg-emerald-500/15 text-emerald-500 border border-emerald-400/35 hover:bg-emerald-500 hover:text-white transition-all"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>WhatsApp Receipt</span>
              </button>
            </div>

            {/* Instant Email Receipt Bar */}
            <div className="max-w-md mx-auto p-3.5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] space-y-2.5 text-left">
              <label className="text-[10.5px] font-extrabold uppercase tracking-wider text-[var(--text-muted)] flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-sky-400" />
                <span>Send Official Receipt Copy to Student / Guardian Email</span>
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="email"
                  value={receiptEmailInput}
                  onChange={(e) => setReceiptEmailInput(e.target.value)}
                  placeholder="guardian@example.com"
                  className="flex-1 px-3.5 py-2 rounded-full border border-[var(--border-subtle)] bg-black/[0.03] dark:bg-white/[0.04] text-xs text-[var(--text-main)] focus:outline-none focus:ring-1 focus:ring-sky-400"
                />
                <button
                  type="button"
                  disabled={emailSending}
                  onClick={() => void handleSendEmailCompleted()}
                  className="px-4 py-2 rounded-full text-xs font-bold bg-sky-500 hover:bg-sky-600 text-white inline-flex items-center gap-1.5 shadow-sm disabled:opacity-60 whitespace-nowrap"
                >
                  {emailSending ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Mail className="w-3.5 h-3.5" />
                  )}
                  <span>{emailSending ? 'Sending...' : 'Email'}</span>
                </button>
              </div>
              {emailStatus && (
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <span
                    className={`font-bold ${
                      emailStatus.type === 'success' ? 'text-emerald-500' : 'text-rose-400'
                    }`}
                  >
                    {emailStatus.text}
                  </span>
                  {emailStatus.fallbackMailto && (
                    <button
                      type="button"
                      onClick={() => {
                        const ctx = getCompletedDispatchCtx();
                        if (ctx) openMailtoReceipt(ctx, receiptEmailInput);
                      }}
                      className="inline-flex items-center gap-1 text-sky-400 hover:underline font-bold"
                    >
                      <span>Open Email App</span>
                      <ExternalLink className="w-3 h-3" />
                    </button>
                  )}
                </div>
              )}
            </div>

            <div>
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2 rounded-full text-xs font-bold border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-muted)] hover:text-[var(--text-main)]"
              >
                Done &amp; Close
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
            <div className="p-6 overflow-y-auto ios-scroll flex-1 space-y-5 text-xs">
              {/* Student Picker + Smart Medium/Class/Section Finder + Summary Pod */}
              <div className="space-y-3">
                {allowStudentSwitch && (
                  <div className="p-3.5 rounded-2xl bg-black/[0.025] dark:bg-white/[0.03] border border-[var(--border-subtle)] space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-[10.5px] font-extrabold uppercase tracking-wider text-[var(--text-muted)]">
                        Smart Student Finder (Medium • Class • Section)
                      </label>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-500/15 text-emerald-500">
                        {filteredStudents.length} matched
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <GlassSelect
                        value={filterMedium}
                        onChange={setFilterMedium}
                        options={mediumOptions}
                        className={PILL_TRIGGER_CLASS}
                        ariaLabel="Filter students by medium"
                      />
                      <GlassSelect
                        value={filterClass}
                        onChange={setFilterClass}
                        options={classOptions}
                        className={PILL_TRIGGER_CLASS}
                        ariaLabel="Filter students by class"
                      />
                      <GlassSelect
                        value={filterSection}
                        onChange={setFilterSection}
                        options={sectionOptions}
                        className={PILL_TRIGGER_CLASS}
                        ariaLabel="Filter students by section"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                      <div className="relative sm:col-span-5">
                        <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="text"
                          value={studentSearch}
                          onChange={(e) => setStudentSearch(e.target.value)}
                          placeholder="Search name, roll, ID..."
                          className="w-full pl-9 pr-3 py-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-xs text-[var(--text-main)] focus:outline-none focus:ring-1 focus:ring-[var(--primary)]"
                        />
                      </div>
                      <div className="sm:col-span-7">
                        {filteredStudents.length > 0 ? (
                          <GlassSelect
                            value={activeStudent.id}
                            onChange={setSelectedStudentId}
                            options={filteredStudents.map((s) => ({
                              value: s.id,
                              label: `${s.name} (#${s.roll}) — Class ${s.class}(${s.section}) • Due ৳${s.fees.balance.toLocaleString()}`,
                            }))}
                            className={PILL_TRIGGER_CLASS}
                            ariaLabel="Select student for fee collection"
                          />
                        ) : (
                          <div className="px-3.5 py-2 rounded-full border border-rose-400/35 bg-rose-500/10 text-rose-400 text-[11px] font-bold">
                            No students match these filters
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                <div className="p-4 rounded-2xl bg-[var(--bg-card)]/70 border border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={activeStudent.photoUrl}
                      alt={activeStudent.name}
                      className="w-11 h-11 rounded-full object-cover ring-2 ring-emerald-400/35 flex-shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-extrabold text-sm text-[var(--text-main)] truncate">
                          {activeStudent.name}
                        </p>
                        <span className="px-2 py-0.5 rounded-full text-[9.5px] font-bold bg-sky-500/15 text-sky-400 border border-sky-400/30">
                          {activeStudent.medium || 'Bangla Medium'}
                        </span>
                      </div>
                      <p className="text-[11px] text-[var(--text-muted)]">
                        ID: <span className="font-mono font-bold text-[var(--primary)]">{activeStudent.admissionNo}</span> • Class{' '}
                        {activeStudent.class} ({activeStudent.section}) • Roll {activeStudent.roll}
                      </p>
                      <p className="text-[10px] text-[var(--text-muted)] truncate">
                        {activeStudent.contact}
                        {activeStudent.email ? ` • ${activeStudent.email}` : ''}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4 text-right">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-[var(--text-muted)] block">
                        Paid
                      </span>
                      <span className="font-mono font-bold text-emerald-400">
                        ৳{activeStudent.fees.paidAmount.toLocaleString()}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-[var(--text-muted)] block">
                        Current Due
                      </span>
                      <span className="font-mono font-black text-base text-rose-400">
                        ৳{activeStudent.fees.balance.toLocaleString()}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Month & Date Row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] mb-1.5">
                    Billing Month / Term
                  </label>
                  <GlassSelect
                    value={month}
                    onChange={setMonth}
                    options={FEE_MONTH_OPTIONS}
                    className={PILL_TRIGGER_CLASS}
                    ariaLabel="Select billing month"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] mb-1.5">
                    Collection Date
                  </label>
                  <GlassDatePicker
                    value={collectionDate}
                    onChange={setCollectionDate}
                    className={PILL_TRIGGER_CLASS}
                    ariaLabel="Select collection date"
                  />
                </div>
              </div>

              {/* Multi-Head Fee Cart */}
              <div className="space-y-3 p-4 rounded-2xl bg-[var(--bg-card)]/50 border border-[var(--border-subtle)]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--text-main)]">
                    Multi-Head Fee Cart ({cartItems.length})
                  </span>
                  {matchedStructure && (
                    <span className="text-[10.5px] font-bold px-2.5 py-0.5 rounded-full bg-sky-500/15 text-sky-400">
                      {matchedStructure.className} • {matchedStructure.medium}
                    </span>
                  )}
                </div>

                {/* Quick Add Presets */}
                <div className="flex flex-wrap gap-1.5">
                  {quickPresets.map((preset) => {
                    const added = cartItems.some((c) => c.head === preset.head);
                    return (
                      <button
                        key={preset.head}
                        type="button"
                        disabled={added}
                        onClick={() => handleAddPreset(preset.head, preset.amount)}
                        className={`px-3 py-1 rounded-full text-[11px] font-bold border transition-all ${
                          added
                            ? 'bg-emerald-500/15 text-emerald-400 border-emerald-400/30 cursor-default'
                            : 'bg-[var(--bg-card)] border-[var(--border-subtle)] text-[var(--text-muted)] hover:border-[var(--primary)] hover:text-[var(--text-main)]'
                        }`}
                      >
                        {added ? '✓ ' : '+ '}
                        {preset.head} (৳{preset.amount.toLocaleString()})
                      </button>
                    );
                  })}
                </div>

                {/* Cart Line Items */}
                <div className="space-y-2">
                  {cartItems.map((item, idx) => (
                    <div
                      key={`${item.head}-${idx}`}
                      className="flex items-center gap-2.5 px-3.5 py-2 rounded-full bg-[var(--bg-card)] border border-[var(--border-subtle)]"
                    >
                      <span className="flex-1 font-bold text-[var(--text-main)]">{item.head}</span>
                      <div className="flex items-center gap-1.5">
                        <span className="text-[var(--text-muted)] font-bold">৳</span>
                        <input
                          type="number"
                          min={0}
                          value={item.amount}
                          onChange={(e) => handleUpdateItemAmount(idx, Number(e.target.value))}
                          className="w-24 px-3 py-1 rounded-full border border-[var(--border-subtle)] bg-black/5 dark:bg-white/5 text-right font-mono font-extrabold text-[var(--text-main)] focus:outline-none focus:ring-1 focus:ring-[var(--primary)]"
                        />
                      </div>
                      {cartItems.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveItem(idx)}
                          className="w-7 h-7 rounded-full inline-flex items-center justify-center text-rose-400 hover:bg-rose-500/15 transition-colors"
                          aria-label={`Remove ${item.head}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                {/* Add Custom Fee Head */}
                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="text"
                    value={customHead}
                    onChange={(e) => setCustomHead(e.target.value)}
                    placeholder="Add custom fee head (e.g. Sports, Library, ID Card)..."
                    className="flex-1 px-3.5 py-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-xs text-[var(--text-main)] focus:outline-none focus:ring-1 focus:ring-[var(--primary)]"
                  />
                  <button
                    type="button"
                    onClick={handleAddCustomHead}
                    className="inline-flex items-center gap-1 px-3.5 py-2 rounded-full text-xs font-bold bg-sky-500/15 text-sky-400 border border-sky-400/35 hover:bg-sky-500 hover:text-white transition-all"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add</span>
                  </button>
                </div>
              </div>

              {/* Waiver & Late Fine */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl bg-emerald-500/[0.05] border border-emerald-500/25 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-bold text-emerald-400 flex items-center gap-1">
                      <Percent className="w-3.5 h-3.5" />
                      <span>Scholarship / Waiver</span>
                    </label>
                    <div className="flex items-center rounded-full bg-black/15 dark:bg-white/10 p-0.5 text-[10px] font-bold">
                      <button
                        type="button"
                        onClick={() => setDiscountType('fixed')}
                        className={`px-2.5 py-0.5 rounded-full transition-all ${
                          discountType === 'fixed'
                            ? 'bg-emerald-500 text-white'
                            : 'text-[var(--text-muted)]'
                        }`}
                      >
                        ৳
                      </button>
                      <button
                        type="button"
                        onClick={() => setDiscountType('percent')}
                        className={`px-2.5 py-0.5 rounded-full transition-all ${
                          discountType === 'percent'
                            ? 'bg-emerald-500 text-white'
                            : 'text-[var(--text-muted)]'
                        }`}
                      >
                        %
                      </button>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={0}
                      max={discountType === 'percent' ? 100 : grossTotal}
                      value={discountValue}
                      onChange={(e) => setDiscountValue(Number(e.target.value))}
                      className="flex-1 px-3.5 py-1.5 rounded-full border border-emerald-400/30 bg-[var(--bg-card)] font-mono font-bold text-[var(--text-main)] focus:outline-none focus:ring-1 focus:ring-emerald-400"
                    />
                    {matchedStructure && matchedStructure.siblingDiscountPct > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setDiscountType('percent');
                          setDiscountValue(matchedStructure.siblingDiscountPct);
                        }}
                        className="px-3 py-1.5 rounded-full text-[10.5px] font-bold bg-emerald-500/15 border border-emerald-400/30 text-emerald-400 hover:bg-emerald-500 hover:text-white transition-all whitespace-nowrap"
                      >
                        {matchedStructure.siblingDiscountPct}%
                      </button>
                    )}
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-rose-500/[0.05] border border-rose-500/25 space-y-2.5">
                  <label className="block text-[11px] font-bold text-rose-400">
                    Late Payment Fine (BDT ৳)
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={0}
                      value={lateFine}
                      onChange={(e) => setLateFine(Number(e.target.value))}
                      className="flex-1 px-3.5 py-1.5 rounded-full border border-rose-400/30 bg-[var(--bg-card)] font-mono font-bold text-[var(--text-main)] focus:outline-none focus:ring-1 focus:ring-rose-400"
                    />
                    {matchedStructure && matchedStructure.lateFinePerDay > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          setLateFine((prev) => prev + matchedStructure.lateFinePerDay * 5)
                        }
                        className="px-3 py-1.5 rounded-full text-[10.5px] font-bold bg-rose-500/15 border border-rose-400/30 text-rose-400 hover:bg-rose-500 hover:text-white transition-all whitespace-nowrap"
                      >
                        +5d (৳{matchedStructure.lateFinePerDay * 5})
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Payment Mode & Reference */}
              <div className="space-y-3">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  Payment Channel
                </label>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  {PAYMENT_MODES.map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setPaymentMode(mode)}
                      className={`py-2 px-2 rounded-full border text-xs font-bold transition-all ${
                        paymentMode === mode
                          ? 'bg-[var(--primary)] text-white border-[var(--primary)] shadow-sm'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-muted)] hover:text-[var(--text-main)]'
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-[var(--text-muted)] mb-1.5 flex items-center gap-1">
                      <Hash className="w-3 h-3" />
                      <span>Trx ID / Bank Slip / Ref No</span>
                    </label>
                    <input
                      type="text"
                      value={referenceNo}
                      onChange={(e) => setReferenceNo(e.target.value)}
                      placeholder={paymentMode === 'Cash' ? 'e.g. COUNTER-01' : 'e.g. BK9X24K89L'}
                      className="w-full px-3.5 py-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] font-mono text-xs text-[var(--text-main)] focus:outline-none focus:ring-1 focus:ring-[var(--primary)]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-[var(--text-muted)] mb-1.5">
                      Remarks (Optional)
                    </label>
                    <input
                      type="text"
                      value={remarks}
                      onChange={(e) => setRemarks(e.target.value)}
                      placeholder="e.g. Paid by Father / Merit waiver"
                      className="w-full px-3.5 py-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-xs text-[var(--text-main)] focus:outline-none focus:ring-1 focus:ring-[var(--primary)]"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Footer Total & Confirm */}
            <div className="px-6 py-4 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-4 text-xs">
                <div>
                  <span className="text-[10px] uppercase font-bold text-[var(--text-muted)] block">
                    Subtotal
                  </span>
                  <span className="font-mono font-bold text-[var(--text-main)]">
                    ৳{grossTotal.toLocaleString()}
                  </span>
                </div>
                {computedDiscount > 0 && (
                  <div>
                    <span className="text-[10px] uppercase font-bold text-emerald-400 block">
                      Waiver
                    </span>
                    <span className="font-mono font-bold text-emerald-400">
                      −৳{computedDiscount.toLocaleString()}
                    </span>
                  </div>
                )}
                {lateFine > 0 && (
                  <div>
                    <span className="text-[10px] uppercase font-bold text-rose-400 block">
                      Fine
                    </span>
                    <span className="font-mono font-bold text-rose-400">
                      +৳{lateFine.toLocaleString()}
                    </span>
                  </div>
                )}
                <div className="pl-3 border-l border-[var(--border-subtle)]">
                  <span className="text-[10px] uppercase font-bold text-[var(--primary)] block">
                    Net Payable
                  </span>
                  <span className="font-mono font-black text-lg text-[var(--text-main)]">
                    ৳{netPayable.toLocaleString()}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-full text-xs font-bold border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-muted)] hover:text-[var(--text-main)]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full text-xs font-bold bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white shadow-lg transition-all"
                >
                  <Zap className="w-3.5 h-3.5 fill-white" />
                  <span>Collect ৳{netPayable.toLocaleString()}</span>
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
