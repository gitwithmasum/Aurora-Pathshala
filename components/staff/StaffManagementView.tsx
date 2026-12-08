'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Briefcase,
  CheckCircle2,
  CreditCard,
  Edit3,
  FileSpreadsheet,
  KeyRound,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import { sampleStaffList } from '@/lib/data/initial-data';
import { StaffLeaveBalance, StaffMember, UserRole } from '@/types';
import { useAcademic } from '@/lib/academic-context';
import { useAuth } from '@/lib/auth-context';
import { getRoleBadgeLabel, isFullAdminRole } from '@/lib/rbac';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { onCloudModuleSync } from '@/lib/supabase/cloud-sync';
import { GlassSelect } from '@/components/ui/GlassSelect';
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

interface CloudPortalMember {
  membershipId: string;
  userId: string;
  fullName: string;
  email: string;
  role: UserRole;
  status: string;
  joinedAt: string;
  isCurrentUser: boolean;
}

interface CloudStaffInvite {
  inviteId: string;
  email: string;
  fullName: string;
  role: UserRole;
  designation: string;
  department: string;
  status: string;
}

type DeleteTarget =
  | { kind: 'directory'; staff: StaffMember }
  | { kind: 'portal'; member: CloudPortalMember }
  | { kind: 'invite'; invite: CloudStaffInvite };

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

const PORTAL_ROLE_OPTIONS = [
  { value: 'teacher', label: 'Teacher' },
  { value: 'accountant', label: 'Accountant' },
  { value: 'receptionist', label: 'Front Desk' },
  { value: 'principal', label: 'Principal' },
  { value: 'school_admin', label: 'School Admin' },
];

export const StaffManagementView: React.FC = () => {
  const { schoolSettings, currentSession, activeView, setActiveView, currentUser } = useAcademic();
  const { activeSchool, isDemoMode } = useAuth();
  const canManageStaffRecords = isFullAdminRole(currentUser.role);
  const isLiveCloudSchool = Boolean(!isDemoMode && activeSchool?.schoolId && !activeSchool.schoolId.startsWith('demo-'));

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
  const [prefillMember, setPrefillMember] = useState<{
    name: string;
    email: string;
    role: UserRole;
  } | null>(null);
  const [idCardStaff, setIdCardStaff] = useState<StaffMember | null>(null);
  const [payslipStaff, setPayslipStaff] = useState<StaffMember | null>(null);

  // Cloud portal accounts state (Admin/Principal only)
  const [portalMembers, setPortalMembers] = useState<CloudPortalMember[]>([]);
  const [pendingInvites, setPendingInvites] = useState<CloudStaffInvite[]>([]);
  const [portalLoading, setPortalLoading] = useState(false);
  const [portalBusyId, setPortalBusyId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [statusBanner, setStatusBanner] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const activeTab: StaffTabKey = viewToTab(activeView);

  const showBanner = useCallback((type: 'success' | 'error', text: string) => {
    setStatusBanner({ type, text });
    window.setTimeout(() => {
      setStatusBanner((prev) => (prev?.text === text ? null : prev));
    }, 5500);
  }, []);

  const getBearerToken = useCallback(async (): Promise<string | null> => {
    const sb = getSupabaseBrowserClient();
    if (!sb) return null;
    const { data } = await sb.auth.getSession();
    return data.session?.access_token || null;
  }, []);

  const fetchPortalAccounts = useCallback(async () => {
    if (!canManageStaffRecords || !isLiveCloudSchool || !activeSchool?.schoolId) {
      setPortalMembers([]);
      setPendingInvites([]);
      return;
    }
    setPortalLoading(true);
    try {
      const token = await getBearerToken();
      if (!token) return;
      const res = await fetch(
        `/api/staff/manage?schoolId=${encodeURIComponent(activeSchool.schoolId)}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const data = await res.json();
      if (res.ok && data?.ok) {
        setPortalMembers(Array.isArray(data.members) ? data.members : []);
        setPendingInvites(Array.isArray(data.invites) ? data.invites : []);
      }
    } catch {
      // Ignore network hiccup
    } finally {
      setPortalLoading(false);
    }
  }, [canManageStaffRecords, isLiveCloudSchool, activeSchool?.schoolId, getBearerToken]);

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
    void fetchPortalAccounts();
  }, [fetchPortalAccounts]);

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
    const isEdit = staffMembers.some((s) => s.id === staff.id);

    setStaffMembers((prev) => {
      const exists = prev.some((s) => s.id === staff.id);
      return exists ? prev.map((s) => (s.id === staff.id ? staff : s)) : [staff, ...prev];
    });

    // If editing an existing staff in live cloud mode, sync updated Portal Role & Name to Supabase
    if (isEdit && isLiveCloudSchool && activeSchool?.schoolId && staff.email && staff.portalRole) {
      void (async () => {
        try {
          const token = await getBearerToken();
          if (!token) return;
          const res = await fetch('/api/staff/manage', {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
              schoolId: activeSchool.schoolId,
              email: staff.email,
              role: staff.portalRole,
              fullName: staff.name,
            }),
          });
          const data = await res.json();
          if (!res.ok && data?.error) {
            showBanner('error', data.error);
          } else if (data?.updated) {
            showBanner(
              'success',
              `${staff.name} updated & live Cloud Portal role synced (${getRoleBadgeLabel(staff.portalRole!)}).`
            );
          }
          void fetchPortalAccounts();
        } catch {
          // Directory edit already succeeded locally/cloud
        }
      })();
    } else if (isLiveCloudSchool) {
      window.setTimeout(() => void fetchPortalAccounts(), 600);
    }
  };

  const handleConfirmDelete = async () => {
    if (!canManageStaffRecords || !deleteTarget) return;
    setIsDeleting(true);

    try {
      let targetEmail = '';
      let targetMembershipId = '';
      let targetInviteId = '';
      let targetName = '';

      if (deleteTarget.kind === 'directory') {
        targetEmail = (deleteTarget.staff.email || '').trim().toLowerCase();
        targetName = deleteTarget.staff.name;
      } else if (deleteTarget.kind === 'portal') {
        targetMembershipId = deleteTarget.member.membershipId;
        targetEmail = deleteTarget.member.email;
        targetName = deleteTarget.member.fullName;
      } else {
        targetInviteId = deleteTarget.invite.inviteId;
        targetEmail = deleteTarget.invite.email;
        targetName = deleteTarget.invite.fullName;
      }

      // 1. Revoke Cloud Portal membership & invites first (so server safety checks e.g. self/last-admin apply!)
      let cloudRevokedNote = '';
      if (isLiveCloudSchool && activeSchool?.schoolId && (targetMembershipId || targetInviteId || targetEmail)) {
        const token = await getBearerToken();
        if (token) {
          const res = await fetch('/api/staff/manage', {
            method: 'DELETE',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
              schoolId: activeSchool.schoolId,
              membershipId: targetMembershipId || undefined,
              inviteId: targetInviteId || undefined,
              email: targetEmail || undefined,
            }),
          });
          const data = await res.json();
          if (!res.ok) {
            showBanner('error', data?.error || 'Could not revoke cloud portal access.');
            setIsDeleting(false);
            return;
          }
          if ((data?.revokedMemberships || 0) > 0 || (data?.revokedInvites || 0) > 0) {
            cloudRevokedNote = ' & Cloud Portal login revoked';
          }
        }
      }

      // 2. Remove from Staff Directory (allows deleting ANY & ALL staff, even down to 0!)
      if (deleteTarget.kind === 'directory') {
        setStaffMembers((prev) => prev.filter((s) => s.id !== deleteTarget.staff.id));
      } else if (targetEmail) {
        setStaffMembers((prev) =>
          prev.filter((s) => (s.email || '').trim().toLowerCase() !== targetEmail)
        );
      }

      setDeleteTarget(null);
      showBanner('success', `${targetName} permanently deleted${cloudRevokedNote}.`);
      void fetchPortalAccounts();
    } catch (err) {
      showBanner('error', err instanceof Error ? err.message : 'Failed to delete staff member.');
    } finally {
      setIsDeleting(false);
    }
  };

  const handlePortalRoleChange = async (member: CloudPortalMember, nextRole: UserRole) => {
    if (!canManageStaffRecords || !isLiveCloudSchool || !activeSchool?.schoolId) return;
    if (member.role === nextRole) return;
    setPortalBusyId(member.membershipId);
    try {
      const token = await getBearerToken();
      if (!token) return;
      const res = await fetch('/api/staff/manage', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          schoolId: activeSchool.schoolId,
          membershipId: member.membershipId,
          role: nextRole,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showBanner('error', data?.error || 'Could not update portal role.');
        return;
      }

      // Keep local HR directory record synced if matched by email
      setStaffMembers((prev) =>
        prev.map((s) =>
          (s.email || '').trim().toLowerCase() === member.email
            ? { ...s, portalRole: nextRole }
            : s
        )
      );
      showBanner(
        'success',
        `${member.fullName}'s portal access changed to ${getRoleBadgeLabel(nextRole)}.`
      );
      void fetchPortalAccounts();
    } catch {
      showBanner('error', 'Network error while updating portal role.');
    } finally {
      setPortalBusyId(null);
    }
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

  const openAddStaffModal = () => {
    setEditingStaff(null);
    setPrefillMember(null);
    setFormOpen(true);
  };

  return (
    <div className="w-full space-y-6 animate-fade-in">
      {/* LIVE FEEDBACK TOAST BANNER */}
      {statusBanner && (
        <div
          className={`rounded-2xl px-4 py-3 text-xs font-bold flex items-center justify-between gap-3 border shadow-lg animate-fade-in ${
            statusBanner.type === 'success'
              ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-500'
              : 'bg-rose-500/15 border-rose-400/40 text-rose-400'
          }`}
        >
          <span className="flex items-center gap-2">
            {statusBanner.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 flex-shrink-0" />
            )}
            <span>{statusBanner.text}</span>
          </span>
          <button
            type="button"
            onClick={() => setStatusBanner(null)}
            className="opacity-70 hover:opacity-100"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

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
                  Staff &amp; Payroll Hub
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
                Faculty &amp; staff profiles, cloud portal roles, monthly BDT payroll &amp; payslips — Session{' '}
                {currentSession}
              </p>
            </div>
          </div>

          {canManageStaffRecords ? (
            <button
              type="button"
              onClick={openAddStaffModal}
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
        <div className="space-y-6">
          <StaffDirectoryTab
            staffMembers={staffMembers}
            canManageStaffRecords={canManageStaffRecords}
            onAddStaff={openAddStaffModal}
            onEditStaff={(st) => {
              if (!canManageStaffRecords) return;
              setPrefillMember(null);
              setEditingStaff(st);
              setFormOpen(true);
            }}
            onDeleteStaff={(st) => {
              if (!canManageStaffRecords) return;
              setDeleteTarget({ kind: 'directory', staff: st });
            }}
            onUpdateLeave={handleUpdateLeave}
            onOpenIdCard={(st) => setIdCardStaff(st)}
            onOpenPayslip={(st) => setPayslipStaff(st)}
          />

          {/* ADMIN/PRINCIPAL LIVE CLOUD PORTAL ACCOUNTS MANAGER (TEACHERS, ACCOUNTANTS, FRONT DESK, CO-ADMINS) */}
          {canManageStaffRecords && isLiveCloudSchool && (
            <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[var(--border-subtle)]">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-sky-500/15 border border-sky-400/30 flex items-center justify-center text-sky-400 flex-shrink-0">
                    <KeyRound className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-sm sm:text-base font-black text-[var(--text-main)]">
                        Active Cloud Portal Accounts (Teachers &amp; Staff)
                      </h3>
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-500/15 text-emerald-500 border border-emerald-400/30">
                        {portalMembers.length} Active
                      </span>
                      {pendingInvites.length > 0 && (
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-amber-500/15 text-amber-500 border border-amber-400/30">
                          {pendingInvites.length} Pending Invite
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-[var(--text-muted)]">
                      Manage, edit portal roles, or permanently remove any Teacher, Accountant, Front Desk, or Co-Admin login
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => void fetchPortalAccounts()}
                  disabled={portalLoading}
                  className="px-3.5 py-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-xs font-bold text-[var(--text-main)] hover:border-[var(--primary)] inline-flex items-center gap-1.5 self-start sm:self-center"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${portalLoading ? 'animate-spin' : ''}`} />
                  <span>Sync List</span>
                </button>
              </div>

              {portalLoading && portalMembers.length === 0 ? (
                <div className="py-8 text-center text-xs text-[var(--text-muted)] flex items-center justify-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-[var(--primary)]" />
                  <span>Loading cloud portal teachers &amp; staff...</span>
                </div>
              ) : portalMembers.length === 0 && pendingInvites.length === 0 ? (
                <div className="py-6 text-center text-xs text-[var(--text-muted)]">
                  No cloud portal staff accounts found for this school yet.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {portalMembers.map((m) => {
                    const matchedDir = staffMembers.find(
                      (s) => (s.email || '').trim().toLowerCase() === m.email
                    );
                    const normalizedRole: UserRole = PORTAL_ROLE_OPTIONS.some(
                      (o) => o.value === m.role
                    )
                      ? m.role
                      : 'teacher';
                    const isBusy = portalBusyId === m.membershipId;

                    return (
                      <div
                        key={m.membershipId}
                        className="p-3.5 sm:p-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] flex flex-col lg:flex-row lg:items-center justify-between gap-3"
                      >
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-xs sm:text-sm font-black text-[var(--text-main)] truncate">
                              {m.fullName}
                            </span>
                            <span className="px-2 py-0.5 rounded-full text-[9.5px] font-black bg-sky-500/15 text-sky-500 border border-sky-400/30">
                              {getRoleBadgeLabel(m.role)}
                            </span>
                            {m.isCurrentUser && (
                              <span className="px-2 py-0.5 rounded-full text-[9.5px] font-black bg-emerald-500/15 text-emerald-500 border border-emerald-400/30">
                                You (Active Admin)
                              </span>
                            )}
                            {matchedDir ? (
                              <span className="px-2 py-0.5 rounded-full text-[9.5px] font-bold bg-violet-500/10 text-violet-400 border border-violet-400/25">
                                {matchedDir.employeeId}
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded-full text-[9.5px] font-bold bg-amber-500/10 text-amber-500 border border-amber-400/25">
                                Portal Only (Not in Payroll)
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] font-mono text-[var(--text-muted)] truncate">
                            {m.email} {m.joinedAt ? `• Joined ${m.joinedAt}` : ''}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
                          {!m.isCurrentUser && (
                            <div className="w-36">
                              <GlassSelect
                                value={normalizedRole}
                                onChange={(val) =>
                                  void handlePortalRoleChange(m, val as UserRole)
                                }
                                options={PORTAL_ROLE_OPTIONS}
                                disabled={isBusy}
                                className="w-full px-3 py-1.5 rounded-full border border-[var(--border-subtle)] bg-black/[0.03] dark:bg-white/[0.04] text-[11px] font-bold text-[var(--text-main)]"
                                ariaLabel={`Change portal role for ${m.fullName}`}
                              />
                            </div>
                          )}

                          <button
                            type="button"
                            onClick={() => {
                              if (matchedDir) {
                                setPrefillMember(null);
                                setEditingStaff(matchedDir);
                              } else {
                                setEditingStaff(null);
                                setPrefillMember({
                                  name: m.fullName,
                                  email: m.email,
                                  role: m.role,
                                });
                              }
                              setFormOpen(true);
                            }}
                            className="px-3 py-1.5 rounded-full border border-[var(--border-subtle)] bg-black/[0.03] dark:bg-white/[0.04] hover:border-sky-400/50 text-[11px] font-bold text-[var(--text-main)] hover:text-sky-400 inline-flex items-center gap-1 transition-all"
                          >
                            <Edit3 className="w-3 h-3" />
                            <span>{matchedDir ? 'Edit Profile' : 'Add to Payroll'}</span>
                          </button>

                          {!m.isCurrentUser && (
                            <button
                              type="button"
                              onClick={() => setDeleteTarget({ kind: 'portal', member: m })}
                              className="px-3 py-1.5 rounded-full bg-rose-500/15 border border-rose-400/35 text-rose-500 hover:bg-rose-500 hover:text-white text-[11px] font-bold inline-flex items-center gap-1 transition-all"
                              title="Revoke cloud portal login & delete staff"
                            >
                              <Trash2 className="w-3 h-3" />
                              <span>Delete</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}

                  {pendingInvites.map((inv) => (
                    <div
                      key={inv.inviteId}
                      className="p-3.5 rounded-2xl border border-amber-400/30 bg-amber-500/[0.05] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-black text-[var(--text-main)]">
                            {inv.fullName}
                          </span>
                          <span className="px-2 py-0.5 rounded-full text-[9.5px] font-black bg-amber-500/15 text-amber-500 border border-amber-400/30">
                            Pending Invite • {getRoleBadgeLabel(inv.role)}
                          </span>
                        </div>
                        <p className="text-[11px] font-mono text-[var(--text-muted)] truncate">
                          {inv.email}
                          {inv.designation ? ` • ${inv.designation}` : ''}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget({ kind: 'invite', invite: inv })}
                        className="px-3 py-1.5 rounded-full bg-rose-500/15 border border-rose-400/35 text-rose-500 hover:bg-rose-500 hover:text-white text-[11px] font-bold inline-flex items-center gap-1 self-start sm:self-center transition-all"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>Revoke Invite</span>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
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

      {/* CONFIRM DELETE STAFF / REVOKE PORTAL MODAL */}
      {canManageStaffRecords && deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 animate-fade-in">
          <div className="glass-floating rounded-3xl w-full max-w-md p-6 border border-rose-400/35 shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-rose-500/15 border border-rose-400/35 text-rose-400 flex items-center justify-center flex-shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-[var(--text-main)]">
                    Delete Staff &amp; Revoke Access?
                  </h3>
                  <p className="text-xs text-[var(--text-muted)]">
                    {deleteTarget.kind === 'directory'
                      ? `${deleteTarget.staff.name} (${deleteTarget.staff.staffRole || deleteTarget.staff.designation})`
                      : deleteTarget.kind === 'portal'
                        ? `${deleteTarget.member.fullName} (${getRoleBadgeLabel(deleteTarget.member.role)})`
                        : `${deleteTarget.invite.fullName} (Pending Invite)`}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => !isDeleting && setDeleteTarget(null)}
                className="w-8 h-8 rounded-full flex items-center justify-center text-[var(--text-muted)] hover:bg-black/10 dark:hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-400/25 text-xs text-[var(--text-main)] space-y-1.5">
              <p>
                This will permanently remove this teacher / staff member from your{' '}
                <strong>Staff Directory &amp; Payroll</strong>
                {isLiveCloudSchool && (
                  <>
                    {' '}
                    and <strong>immediately revoke their Cloud Portal login</strong> for{' '}
                    <strong>{schoolSettings.schoolName || activeSchool?.schoolName}</strong>
                  </>
                )}
                .
              </p>
              {(deleteTarget.kind === 'directory'
                ? deleteTarget.staff.email
                : deleteTarget.kind === 'portal'
                  ? deleteTarget.member.email
                  : deleteTarget.invite.email) && (
                <p className="font-mono text-[11px] text-rose-400">
                  Account:{' '}
                  {deleteTarget.kind === 'directory'
                    ? deleteTarget.staff.email
                    : deleteTarget.kind === 'portal'
                      ? deleteTarget.member.email
                      : deleteTarget.invite.email}
                </p>
              )}
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-full text-xs font-bold border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-muted)] hover:text-[var(--text-main)]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => void handleConfirmDelete()}
                className="px-5 py-2 rounded-full text-xs font-bold bg-rose-500 hover:bg-rose-600 text-white shadow-lg shadow-rose-500/25 inline-flex items-center gap-1.5 disabled:opacity-60"
              >
                {isDeleting ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Trash2 className="w-3.5 h-3.5" />
                )}
                <span>{isDeleting ? 'Deleting...' : 'Confirm Delete'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODALS */}
      {canManageStaffRecords && (
        <StaffFormModal
          isOpen={formOpen}
          editingStaff={editingStaff}
          prefillMember={prefillMember}
          suggestedEmpId={generateNextEmployeeId(staffMembers)}
          onClose={() => {
            setFormOpen(false);
            setEditingStaff(null);
            setPrefillMember(null);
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
