'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Briefcase, CreditCard, FileSpreadsheet, ShieldCheck, UserPlus } from 'lucide-react';
import { sampleStaffList } from '@/lib/data/initial-data';
import { StaffLeaveBalance, StaffMember } from '@/types';
import { useAcademic } from '@/lib/academic-context';
import { isFullAdminRole } from '@/lib/rbac';
import { onCloudModuleSync } from '@/lib/supabase/cloud-sync';
import {
  MonthlyPayrollRecord,
  PAYROLL_MONTHS,
  PayrollLedgerMap,
  generateNextEmployeeId,
  getPayrollKey,
  getPayrollRecordForStaff,
  loadPayrollLedger,
  loadStaffList,
  savePayrollLedger,
  saveStaffList,
} from './staff-store';
import { StaffDirectoryTab } from './StaffDirectoryTab';
import { SalaryPayrollTab } from './SalaryPayrollTab';
import { SalaryReportTab } from './SalaryReportTab';
import { StaffFormModal } from './StaffFormModal';
import { StaffIdCardModal, StaffPayslipModal } from './StaffPrintModals';

type StaffTabKey = 'directory' | 'payroll' | 'report';

function viewToTab(view: string): StaffTabKey {
  if (view === 'salary-management') return 'payroll';
  if (view === 'salary-report') return 'report';
  return 'directory';
}

function tabToView(tab: StaffTabKey): string {
  if (tab === 'payroll') return 'salary-management';
  if (tab === 'report') return 'salary-report';
  return 'staff-management';
}

export const StaffManagementView: React.FC = () => {
  const { schoolSettings, currentSession, activeView, setActiveView, currentUser } = useAcademic();
  const canManageStaffRecords = isFullAdminRole(currentUser.role);

  const [staffMembers, setStaffMembers] = useState<StaffMember[]>(sampleStaffList);
  const [payrollLedger, setPayrollLedger] = useState<PayrollLedgerMap>({});
  const [hydrated, setHydrated] = useState(false);

  const [selectedMonth, setSelectedMonth] = useState<string>(() => {
    const now = new Date();
    const monthName = PAYROLL_MONTHS[now.getMonth()] || 'April';
    return `${monthName} ${now.getFullYear()}`;
  });

  const [formOpen, setFormOpen] = useState(false);
  const [editingStaff, setEditingStaff] = useState<StaffMember | null>(null);
  const [idCardStaff, setIdCardStaff] = useState<StaffMember | null>(null);
  const [payslipStaff, setPayslipStaff] = useState<StaffMember | null>(null);

  const activeTab: StaffTabKey = viewToTab(activeView);

  // Hydrate persisted staff & payroll on client mount + live <300ms Cloud Realtime sync
  useEffect(() => {
    setStaffMembers(loadStaffList());
    setPayrollLedger(loadPayrollLedger());
    setHydrated(true);
    return onCloudModuleSync(['staff', 'payroll'], () => {
      setStaffMembers(loadStaffList());
      setPayrollLedger(loadPayrollLedger());
    });
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    saveStaffList(staffMembers);
  }, [staffMembers, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    savePayrollLedger(payrollLedger);
  }, [payrollLedger, hydrated]);

  const activeCount = useMemo(
    () => staffMembers.filter((s) => s.status === 'Active').length,
    [staffMembers]
  );

  const onLeaveCount = useMemo(
    () => staffMembers.filter((s) => s.status === 'On Leave').length,
    [staffMembers]
  );

  const handleSaveStaff = (staff: StaffMember) => {
    if (!canManageStaffRecords) return;
    setStaffMembers((prev) => {
      const exists = prev.some((s) => s.id === staff.id);
      return exists ? prev.map((s) => (s.id === staff.id ? staff : s)) : [staff, ...prev];
    });
  };

  const handleDeleteStaff = (id: string) => {
    if (!canManageStaffRecords) return;
    setStaffMembers((prev) => (prev.length <= 1 ? prev : prev.filter((s) => s.id !== id)));
  };

  const handleUpdateLeave = (staffId: string, nextLeaves: StaffLeaveBalance) => {
    if (!canManageStaffRecords) return;
    setStaffMembers((prev) =>
      prev.map((s) => (s.id === staffId ? { ...s, leaves: nextLeaves } : s))
    );
  };

  const handleUpdatePayrollRecord = (staffId: string, patch: Partial<MonthlyPayrollRecord>) => {
    const staff = staffMembers.find((s) => s.id === staffId);
    if (!staff) return;
    setPayrollLedger((prev) => {
      const key = getPayrollKey(selectedMonth, staffId);
      const current = getPayrollRecordForStaff(prev, selectedMonth, staff);
      return { ...prev, [key]: { ...current, ...patch } };
    });
  };

  const handleDisburseAllPending = () => {
    const today = new Date().toISOString().slice(0, 10);
    setPayrollLedger((prev) => {
      const next = { ...prev };
      staffMembers.forEach((st) => {
        const key = getPayrollKey(selectedMonth, st.id);
        const current = getPayrollRecordForStaff(prev, selectedMonth, st);
        if (current.status !== 'Paid') {
          next[key] = { ...current, status: 'Paid', paidDate: today };
        }
      });
      return next;
    });
  };

  const payslipRecord = useMemo(
    () => (payslipStaff ? getPayrollRecordForStaff(payrollLedger, selectedMonth, payslipStaff) : null),
    [payslipStaff, payrollLedger, selectedMonth]
  );

  const tabs: {
    id: StaffTabKey;
    label: string;
    icon: React.ElementType;
    activeClass: string;
    iconClass: string;
  }[] = [
    {
      id: 'directory',
      label: 'Staff Management',
      icon: Briefcase,
      activeClass: 'bg-violet-500/15 text-violet-400 border-violet-400/40',
      iconClass: 'text-violet-400',
    },
    {
      id: 'payroll',
      label: 'Salary Management',
      icon: CreditCard,
      activeClass: 'bg-emerald-500/15 text-emerald-400 border-emerald-400/40',
      iconClass: 'text-emerald-400',
    },
    {
      id: 'report',
      label: 'Salary Report',
      icon: FileSpreadsheet,
      activeClass: 'bg-sky-500/15 text-sky-400 border-sky-400/40',
      iconClass: 'text-sky-400',
    },
  ];

  return (
    <div className="w-full space-y-6 animate-fade-in">
      {/* TOP HEADER + iOS SEGMENTED TAB BAR (SYNCED WITH SIDEBAR) */}
      <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-full bg-gradient-to-tr from-violet-500/20 via-emerald-500/20 to-sky-500/20 border border-violet-400/30 flex items-center justify-center text-violet-400 flex-shrink-0 shadow-sm">
              <Briefcase className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h2 className="text-base sm:text-lg font-black text-[var(--text-main)] tracking-tight">
                  Staff & Payroll Hub
                </h2>
                <span className="text-[10.5px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400">
                  {activeCount} Active
                </span>
                {onLeaveCount > 0 && (
                  <span className="text-[10.5px] font-bold px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-400">
                    {onLeaveCount} On Leave
                  </span>
                )}
              </div>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                Faculty profiles, leave balances, monthly BDT payroll & official payslips — Session {currentSession}
              </p>
            </div>
          </div>

          {canManageStaffRecords ? (
            <button
              type="button"
              onClick={() => {
                setEditingStaff(null);
                setFormOpen(true);
              }}
              className="px-4 py-2 rounded-full bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white text-xs font-bold flex items-center gap-1.5 shadow-lg transition-all self-start md:self-center"
            >
              <UserPlus className="w-4 h-4" />
              <span>Add Staff</span>
            </button>
          ) : (
            <span className="px-3.5 py-2 rounded-full border border-emerald-400/30 bg-emerald-500/10 text-emerald-500 text-[11px] font-bold inline-flex items-center gap-1.5 self-start md:self-center">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Payroll &amp; Read-Only Directory</span>
            </span>
          )}
        </div>

        {/* iOS Segmented Capsule Tabs */}
        <div className="flex items-center gap-1.5 p-1.5 rounded-full bg-black/10 dark:bg-white/[0.04] border border-[var(--border-subtle)] overflow-x-auto ios-scroll">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveView(tabToView(tab.id))}
                className={`flex-1 min-w-max px-4 py-2 rounded-full text-xs font-bold transition-all flex items-center justify-center gap-2 border ${
                  isActive
                    ? `${tab.activeClass} shadow-sm`
                    : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-black/5 dark:hover:bg-white/5'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? tab.iconClass : 'opacity-75'}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ACTIVE TAB VIEW */}
      {activeTab === 'directory' && (
        <StaffDirectoryTab
          staffMembers={staffMembers}
          canManageStaffRecords={canManageStaffRecords}
          onEditStaff={(st) => {
            if (!canManageStaffRecords) return;
            setEditingStaff(st);
            setFormOpen(true);
          }}
          onDeleteStaff={handleDeleteStaff}
          onUpdateLeave={handleUpdateLeave}
          onOpenIdCard={(st) => setIdCardStaff(st)}
          onOpenPayslip={(st) => setPayslipStaff(st)}
        />
      )}

      {activeTab === 'payroll' && (
        <SalaryPayrollTab
          staffMembers={staffMembers}
          payrollLedger={payrollLedger}
          selectedMonth={selectedMonth}
          onChangeMonth={setSelectedMonth}
          onUpdateRecord={handleUpdatePayrollRecord}
          onDisburseAllPending={handleDisburseAllPending}
          onOpenPayslip={(st) => setPayslipStaff(st)}
        />
      )}

      {activeTab === 'report' && (
        <SalaryReportTab
          staffMembers={staffMembers}
          payrollLedger={payrollLedger}
          selectedMonth={selectedMonth}
          onChangeMonth={setSelectedMonth}
          schoolSettings={schoolSettings}
        />
      )}

      {/* MODALS */}
      {canManageStaffRecords && (
        <StaffFormModal
          isOpen={formOpen}
          editingStaff={editingStaff}
          suggestedEmpId={generateNextEmployeeId(staffMembers)}
          onClose={() => {
            setFormOpen(false);
            setEditingStaff(null);
          }}
          onSave={handleSaveStaff}
        />
      )}

      <StaffIdCardModal
        staff={idCardStaff}
        schoolSettings={schoolSettings}
        currentSession={currentSession}
        onClose={() => setIdCardStaff(null)}
      />

      <StaffPayslipModal
        staff={payslipStaff}
        record={payslipRecord}
        monthLabel={selectedMonth}
        schoolSettings={schoolSettings}
        onClose={() => setPayslipStaff(null)}
      />
    </div>
  );
};
