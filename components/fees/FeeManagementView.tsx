'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Receipt,
  CreditCard,
  MessageSquare,
  Layers,
  RotateCcw,
  Wallet,
  AlertCircle,
  TrendingUp,
  Smartphone,
  Zap,
} from 'lucide-react';
import { FeeTransaction, Student } from '@/types';
import { useAcademic } from '@/lib/academic-context';
import { useAuth } from '@/lib/auth-context';
import { canAccessView } from '@/lib/rbac';
import { onCloudModuleSync } from '@/lib/supabase/cloud-sync';
import { insertFeeReversalRow } from '@/lib/supabase/row-sync';
import {
  FeeReversalRecord,
  FeeStructureItem,
  FeesModuleState,
  getDefaultFeesState,
  loadFeesState,
  saveFeesState,
} from '@/components/fees/fees-store';
import { QuickFeeCollectModal } from '@/components/fees/QuickFeeCollectModal';
import { ReceiptPrintModal } from '@/components/fees/ReceiptPrintModal';
import { ChallanPrintModal } from '@/components/fees/ChallanPrintModal';
import { FeeCollectionTab } from '@/components/fees/FeeCollectionTab';
import { DefaultersTab } from '@/components/fees/DefaultersTab';
import { FeeStructureTab } from '@/components/fees/FeeStructureTab';
import { ReversalLogTab } from '@/components/fees/ReversalLogTab';

type FeeTabKey = 'collection' | 'defaulters' | 'structures' | 'reversals';

const VIEW_TO_TAB: Record<string, FeeTabKey> = {
  'fee-collection': 'collection',
  'quick-fee-collect': 'collection',
  'whatsapp-reminder': 'defaulters',
  'fee-structure': 'structures',
  'fee-deletion-log': 'reversals',
};

const TAB_TO_VIEW: Record<FeeTabKey, string> = {
  collection: 'fee-collection',
  defaulters: 'whatsapp-reminder',
  structures: 'fee-structure',
  reversals: 'fee-deletion-log',
};

export const FeeManagementView: React.FC = () => {
  const {
    students,
    currentSession,
    selectedStudent,
    updateStudent,
    activeView,
    setActiveView,
    currentUser,
  } = useAcademic();
  const { activeSchool, isDemoMode } = useAuth();

  const canManageStructures = canAccessView(currentUser.role, 'fee-structure');
  const canManageReversals = canAccessView(currentUser.role, 'fee-deletion-log');

  const [feesState, setFeesState] = useState<FeesModuleState>(getDefaultFeesState);
  const [hydrated, setHydrated] = useState(false);

  const initialTab = VIEW_TO_TAB[activeView] || 'collection';
  const [activeTab, setActiveTab] = useState<FeeTabKey>(
    canAccessView(currentUser.role, TAB_TO_VIEW[initialTab]) ? initialTab : 'collection'
  );

  // Modals state
  const [collectTarget, setCollectTarget] = useState<{
    student: Student;
    allowSwitch: boolean;
  } | null>(null);
  const [receiptTarget, setReceiptTarget] = useState<{
    student: Student;
    tx: FeeTransaction;
  } | null>(null);
  const [challanStudents, setChallanStudents] = useState<Student[]>([]);

  useEffect(() => {
    setFeesState(loadFeesState());
    setHydrated(true);
    return onCloudModuleSync('fees', () => setFeesState(loadFeesState()));
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    saveFeesState(feesState);
  }, [feesState, hydrated]);

  // Two-way sync with Sidebar activeView (enforcing strict RBAC per tab)
  useEffect(() => {
    const mapped = VIEW_TO_TAB[activeView];
    if (mapped) {
      if (canAccessView(currentUser.role, TAB_TO_VIEW[mapped])) {
        setActiveTab(mapped);
      } else {
        setActiveTab('collection');
      }
    }
    if (activeView === 'quick-fee-collect' && (selectedStudent || students[0])) {
      setCollectTarget({ student: selectedStudent || students[0], allowSwitch: true });
    }
  }, [activeView, selectedStudent, students, currentUser.role]);

  const handleTabSwitch = (tab: FeeTabKey) => {
    if (!canAccessView(currentUser.role, TAB_TO_VIEW[tab])) return;
    setActiveTab(tab);
    setActiveView(TAB_TO_VIEW[tab]);
  };

  // Live Institutional Fee KPIs
  const kpis = useMemo(() => {
    let totalFee = 0;
    let totalPaid = 0;
    let totalDue = 0;
    let defaultersCount = 0;
    let digitalCollected = 0;
    let totalTxAmount = 0;

    for (const s of students) {
      totalFee += s.fees.totalFee;
      totalPaid += s.fees.paidAmount;
      totalDue += s.fees.balance;
      if (s.fees.balance > 0) defaultersCount += 1;
      for (const tx of s.feeTransactions) {
        totalTxAmount += tx.paid;
        if (tx.mode !== 'Cash') {
          digitalCollected += tx.paid;
        }
      }
    }

    const collectionRate = totalFee > 0 ? Math.round((totalPaid / totalFee) * 100) : 100;
    const digitalPct =
      totalTxAmount > 0 ? Math.round((digitalCollected / totalTxAmount) * 100) : 0;

    return {
      totalFee,
      totalPaid,
      totalDue,
      defaultersCount,
      collectionRate,
      digitalCollected,
      digitalPct,
    };
  }, [students]);

  // Handlers
  const handleReverseTransaction = (
    student: Student,
    tx: FeeTransaction,
    record: FeeReversalRecord
  ) => {
    if (!canManageReversals) return;
    const updatedTransactions = student.feeTransactions.filter((t) => t.id !== tx.id);
    const newPaidAmount = Math.max(0, student.fees.paidAmount - tx.paid);
    const newBalance = Math.max(0, student.fees.totalFee - newPaidAmount);

    updateStudent({
      ...student,
      fees: {
        ...student.fees,
        paidAmount: newPaidAmount,
        balance: newBalance,
      },
      feeTransactions: updatedTransactions,
    });

    setFeesState((prev) => ({
      ...prev,
      reversals: [record, ...prev.reversals],
    }));

    if (!isDemoMode && activeSchool?.schoolId) {
      void insertFeeReversalRow(activeSchool.schoolId, record);
    }
  };

  const handleEditTransaction = (
    student: Student,
    originalTx: FeeTransaction,
    updatedTx: FeeTransaction
  ) => {
    if (!canManageReversals) return;
    const deltaPaid = (updatedTx.paid || 0) - (originalTx.paid || 0);
    const newPaidAmount = Math.max(0, student.fees.paidAmount + deltaPaid);
    const updatedTotalFee = Math.max(student.fees.totalFee, newPaidAmount);
    const newBalance = Math.max(0, updatedTotalFee - newPaidAmount);

    const updatedTransactions = student.feeTransactions.map((t) =>
      t.id === originalTx.id ? { ...updatedTx, balance: newBalance } : t
    );

    updateStudent({
      ...student,
      fees: {
        ...student.fees,
        totalFee: updatedTotalFee,
        paidAmount: newPaidAmount,
        balance: newBalance,
      },
      feeTransactions: updatedTransactions,
    });
  };

  const handleRecordReminder = (studentId: string) => {
    const nowLabel = new Date().toLocaleTimeString('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
    });
    setFeesState((prev) => {
      const existing = prev.reminderHistory[studentId];
      return {
        ...prev,
        reminderHistory: {
          ...prev.reminderHistory,
          [studentId]: {
            lastSentAt: nowLabel,
            count: (existing?.count || 0) + 1,
            channel: 'WhatsApp',
          },
        },
      };
    });
  };

  const handleSaveStructure = (item: FeeStructureItem) => {
    if (!canManageStructures) return;
    setFeesState((prev) => {
      const exists = prev.structures.some((s) => s.id === item.id);
      return {
        ...prev,
        structures: exists
          ? prev.structures.map((s) => (s.id === item.id ? item : s))
          : [...prev.structures, item],
      };
    });
  };

  const handleDeleteStructure = (id: string) => {
    if (!canManageStructures) return;
    setFeesState((prev) => ({
      ...prev,
      structures: prev.structures.filter((s) => s.id !== id),
    }));
  };

  const allTabs: {
    key: FeeTabKey;
    label: string;
    icon: React.ElementType;
    activeClass: string;
    iconClass: string;
    badge?: number;
  }[] = [
    {
      key: 'collection',
      label: 'Fee Collection',
      icon: CreditCard,
      activeClass: 'bg-emerald-500/15 text-emerald-400 border-emerald-400/40',
      iconClass: 'text-emerald-400',
    },
    {
      key: 'defaulters',
      label: 'Defaulters & Reminders',
      icon: MessageSquare,
      activeClass: 'bg-rose-500/15 text-rose-400 border-rose-400/40',
      iconClass: 'text-rose-400',
      badge: kpis.defaultersCount,
    },
    {
      key: 'structures',
      label: 'Fee Structure',
      icon: Layers,
      activeClass: 'bg-sky-500/15 text-sky-400 border-sky-400/40',
      iconClass: 'text-sky-400',
    },
    {
      key: 'reversals',
      label: 'Reversal Logs',
      icon: RotateCcw,
      activeClass: 'bg-amber-500/15 text-amber-400 border-amber-400/40',
      iconClass: 'text-amber-400',
      badge: feesState.reversals.length,
    },
  ];

  const tabs = allTabs.filter((tab) => canAccessView(currentUser.role, TAB_TO_VIEW[tab.key]));

  return (
    <div className="w-full space-y-6 animate-fade-in">
      {/* TOP HEADER + iOS SEGMENTED CAPSULE BAR */}
      <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-5 relative overflow-hidden">
        <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/25 to-transparent pointer-events-none" />

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-full bg-gradient-to-tr from-emerald-500/20 via-teal-500/20 to-sky-500/20 border border-emerald-400/30 flex items-center justify-center text-emerald-400 flex-shrink-0 shadow-sm">
              <Receipt className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h2 className="text-base sm:text-lg font-black text-[var(--text-main)] tracking-tight">
                  Fee &amp; Billing Command Center
                </h2>
                <span className="text-[10.5px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400">
                  Session {currentSession}
                </span>
                <span className="text-[10.5px] font-bold px-2.5 py-0.5 rounded-full bg-sky-500/15 text-sky-400">
                  BDT ৳ Ledger
                </span>
              </div>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                Multi-head POS counter, dual-copy receipts, WhatsApp reminders &amp; audited reversals
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setCollectTarget({ student: selectedStudent, allowSwitch: true })}
            className="px-4 py-2 rounded-full bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white text-xs font-bold flex items-center gap-1.5 shadow-lg transition-all self-start md:self-center"
          >
            <Zap className="w-3.5 h-3.5 fill-white" />
            <span>Quick Fee Collect</span>
          </button>
        </div>

        {/* iOS Segmented Capsule Tabs */}
        <div className="flex items-center gap-1.5 p-1.5 rounded-full bg-black/10 dark:bg-white/[0.04] border border-[var(--border-subtle)] overflow-x-auto ios-scroll">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => handleTabSwitch(tab.key)}
                className={`flex-1 min-w-max px-4 py-2 rounded-full text-xs font-bold transition-all flex items-center justify-center gap-2 border ${
                  isActive
                    ? `${tab.activeClass} shadow-sm`
                    : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-black/5 dark:hover:bg-white/5'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? tab.iconClass : 'opacity-75'}`} />
                <span>{tab.label}</span>
                {typeof tab.badge === 'number' && tab.badge > 0 && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-black ${
                      isActive
                        ? 'bg-white/15 text-current'
                        : 'bg-black/10 dark:bg-white/10 text-[var(--text-muted)]'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* 4 SPACIOUS iOS TINTED KPI CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        <div className="glass-panel rounded-3xl p-5 sm:p-6 border border-emerald-500/25 bg-emerald-500/[0.04] space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-emerald-400">Total Collected</span>
            <div className="w-8 h-8 rounded-full bg-emerald-500/15 flex items-center justify-center text-emerald-400">
              <Wallet className="w-4 h-4" />
            </div>
          </div>
          <h3 className="text-2xl sm:text-3xl font-black font-mono text-emerald-400">
            ৳{kpis.totalPaid.toLocaleString()}
          </h3>
          <p className="text-[11px] text-[var(--text-muted)]">
            of ৳{kpis.totalFee.toLocaleString()} billed this session
          </p>
        </div>

        <div className="glass-panel rounded-3xl p-5 sm:p-6 border border-rose-500/25 bg-rose-500/[0.04] space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-rose-400">Pending Dues</span>
            <div className="w-8 h-8 rounded-full bg-rose-500/15 flex items-center justify-center text-rose-400">
              <AlertCircle className="w-4 h-4" />
            </div>
          </div>
          <h3 className="text-2xl sm:text-3xl font-black font-mono text-rose-400">
            ৳{kpis.totalDue.toLocaleString()}
          </h3>
          <p className="text-[11px] text-[var(--text-muted)]">
            {kpis.defaultersCount} active students with dues
          </p>
        </div>

        <div className="glass-panel rounded-3xl p-5 sm:p-6 border border-cyan-500/25 bg-cyan-500/[0.04] space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-cyan-400">Collection Rate</span>
            <div className="w-8 h-8 rounded-full bg-cyan-500/15 flex items-center justify-center text-cyan-400">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <h3 className="text-2xl sm:text-3xl font-black font-mono text-cyan-400">
            {kpis.collectionRate}%
          </h3>
          <div className="w-full h-1.5 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-emerald-400 transition-all duration-500"
              style={{ width: `${kpis.collectionRate}%` }}
            />
          </div>
        </div>

        <div className="glass-panel rounded-3xl p-5 sm:p-6 border border-sky-500/25 bg-sky-500/[0.04] space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-sky-400">Digital / MFS Share</span>
            <div className="w-8 h-8 rounded-full bg-sky-500/15 flex items-center justify-center text-sky-400">
              <Smartphone className="w-4 h-4" />
            </div>
          </div>
          <h3 className="text-2xl sm:text-3xl font-black font-mono text-sky-400">
            ৳{kpis.digitalCollected.toLocaleString()}
          </h3>
          <p className="text-[11px] text-[var(--text-muted)]">
            {kpis.digitalPct}% via bKash, Nagad &amp; Bank
          </p>
        </div>
      </div>

      {/* ACTIVE TAB WORKSPACE */}
      {activeTab === 'collection' && (
        <FeeCollectionTab
          canReverseFees={canManageReversals}
          onOpenCollect={(student, allowSwitch) => setCollectTarget({ student, allowSwitch })}
          onOpenReceipt={(student, tx) => setReceiptTarget({ student, tx })}
          onEditTransaction={handleEditTransaction}
          onReverseTransaction={handleReverseTransaction}
        />
      )}

      {activeTab === 'defaulters' && (
        <DefaultersTab
          reminderHistory={feesState.reminderHistory}
          onRecordReminder={handleRecordReminder}
          onOpenCollect={(student) => setCollectTarget({ student, allowSwitch: false })}
          onOpenChallan={(list) => setChallanStudents(list)}
        />
      )}

      {activeTab === 'structures' && canManageStructures && (
        <FeeStructureTab
          structures={feesState.structures}
          onSaveStructure={handleSaveStructure}
          onDeleteStructure={handleDeleteStructure}
        />
      )}

      {activeTab === 'reversals' && canManageReversals && (
        <ReversalLogTab reversals={feesState.reversals} />
      )}

      {/* Smart POS Collection Modal */}
      {collectTarget && (
        <QuickFeeCollectModal
          student={collectTarget.student}
          isOpen={true}
          allowStudentSwitch={collectTarget.allowSwitch}
          structures={feesState.structures}
          onClose={() => {
            setCollectTarget(null);
            if (activeView === 'quick-fee-collect') {
              setActiveView('fee-collection');
            }
          }}
          onReceiptReady={(student, tx) => setReceiptTarget({ student, tx })}
        />
      )}

      {/* Futuristic Multi-Color Money Receipt PDF Modal */}
      <ReceiptPrintModal
        isOpen={Boolean(receiptTarget)}
        student={receiptTarget?.student || null}
        transaction={receiptTarget?.tx || null}
        onClose={() => setReceiptTarget(null)}
      />

      {/* Futuristic Multi-Color Fee Challan / Due Notice PDF Modal */}
      <ChallanPrintModal
        isOpen={challanStudents.length > 0}
        students={challanStudents}
        onClose={() => setChallanStudents([])}
      />
    </div>
  );
};
