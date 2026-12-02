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
  } = useAcademic();

  const [feesState, setFeesState] = useState<FeesModuleState>(getDefaultFeesState);
  const [hydrated, setHydrated] = useState(false);

  const [activeTab, setActiveTab] = useState<FeeTabKey>(
    VIEW_TO_TAB[activeView] || 'collection'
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
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    saveFeesState(feesState);
  }, [feesState, hydrated]);

  // Two-way sync with Sidebar activeView
  useEffect(() => {
    const mapped = VIEW_TO_TAB[activeView];
    if (mapped) {
      setActiveTab(mapped);
    }
    if (activeView === 'quick-fee-collect') {
      setCollectTarget({ student: selectedStudent, allowSwitch: true });
    }
  }, [activeView, selectedStudent]);

  const handleTabSwitch = (tab: FeeTabKey) => {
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
    setFeesState((prev) => ({
      ...prev,
      structures: prev.structures.filter((s) => s.id !== id),
    }));
  };

  const tabs: {
    key: FeeTabKey;
    label: string;
    icon: React.ElementType;
    badge?: number;
  }[] = [
    { key: 'collection', label: 'Fee Collection', icon: CreditCard },
    {
      key: 'defaulters',
      label: 'Defaulters & Reminders',
      icon: MessageSquare,
      badge: kpis.defaultersCount,
    },
    { key: 'structures', label: 'Fee Structure', icon: Layers },
    {
      key: 'reversals',
      label: 'Reversal Logs',
      icon: RotateCcw,
      badge: feesState.reversals.length,
    },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header & Quick Collect CTA */}
      <div className="glass-panel rounded-3xl p-5 sm:p-6 relative overflow-hidden flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/25 to-transparent pointer-events-none" />
        <div>
          <h2 className="text-lg sm:text-xl font-black text-[var(--text-main)] flex items-center gap-2.5 tracking-tight">
            <Receipt className="w-5 h-5 text-[var(--primary)]" />
            <span>Fee &amp; Billing Command Center</span>
          </h2>
          <p className="text-xs text-[var(--text-muted)] font-medium mt-0.5">
            Academic Session {currentSession} • Multi-Head POS Counter, Digital Receipts &amp; Audited Reversals
          </p>
        </div>

        <button
          type="button"
          onClick={() => setCollectTarget({ student: selectedStudent, allowSwitch: true })}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full text-xs font-extrabold bg-gradient-to-r from-emerald-600 to-teal-500 text-white shadow-lg shadow-emerald-600/25 hover:brightness-110 transition-all"
        >
          <Zap className="w-4 h-4 fill-white" />
          <span>Quick Fee Collect</span>
        </button>
      </div>

      {/* 4-Card Live KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="glass-panel rounded-3xl p-5 flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Total Collected
            </p>
            <p className="text-2xl font-black font-mono text-emerald-500 mt-1">
              ৳{kpis.totalPaid.toLocaleString()}
            </p>
            <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
              of ৳{kpis.totalFee.toLocaleString()} billed
            </p>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center">
            <Wallet className="w-5 h-5" />
          </div>
        </div>

        <div className="glass-panel rounded-3xl p-5 flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Pending Dues
            </p>
            <p className="text-2xl font-black font-mono text-rose-500 mt-1">
              ৳{kpis.totalDue.toLocaleString()}
            </p>
            <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
              {kpis.defaultersCount} active defaulters
            </p>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-rose-500/15 text-rose-500 flex items-center justify-center">
            <AlertCircle className="w-5 h-5" />
          </div>
        </div>

        <div className="glass-panel rounded-3xl p-5 flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Collection Rate
            </p>
            <p className="text-2xl font-black font-mono text-[var(--primary)] mt-1">
              {kpis.collectionRate}%
            </p>
            <div className="w-28 h-1.5 rounded-full bg-black/10 dark:bg-white/10 mt-1.5 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[var(--primary)] to-emerald-400"
                style={{ width: `${kpis.collectionRate}%` }}
              />
            </div>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-[var(--primary)]/15 text-[var(--primary)] flex items-center justify-center">
            <TrendingUp className="w-5 h-5" />
          </div>
        </div>

        <div className="glass-panel rounded-3xl p-5 flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Digital / MFS Share
            </p>
            <p className="text-2xl font-black font-mono text-sky-500 mt-1">
              ৳{kpis.digitalCollected.toLocaleString()}
            </p>
            <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
              {kpis.digitalPct}% via bKash, Nagad &amp; Bank
            </p>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-sky-500/15 text-sky-500 flex items-center justify-center">
            <Smartphone className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Minimalist Pill Navigation Bar (4 Clean Synced Tabs) */}
      <div className="glass-panel rounded-full p-1.5 flex items-center gap-1 overflow-x-auto ios-scroll">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => handleTabSwitch(tab.key)}
              className={`flex-1 min-w-fit inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full text-xs font-bold transition-all whitespace-nowrap ${
                isActive
                  ? 'bg-gradient-to-r from-[var(--primary)] to-teal-500 text-white shadow-md'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-black/5 dark:hover:bg-white/5'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
              {typeof tab.badge === 'number' && tab.badge > 0 && (
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                    isActive
                      ? 'bg-white/20 text-white'
                      : 'bg-[var(--badge-bg)] text-[var(--primary)]'
                  }`}
                >
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Active Tab Content */}
      {activeTab === 'collection' && (
        <FeeCollectionTab
          onOpenCollect={(student, allowSwitch) => setCollectTarget({ student, allowSwitch })}
          onOpenReceipt={(student, tx) => setReceiptTarget({ student, tx })}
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

      {activeTab === 'structures' && (
        <FeeStructureTab
          structures={feesState.structures}
          onSaveStructure={handleSaveStructure}
          onDeleteStructure={handleDeleteStructure}
        />
      )}

      {activeTab === 'reversals' && <ReversalLogTab reversals={feesState.reversals} />}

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
